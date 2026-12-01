package server

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"net/http"
	"net/mail"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"creativeodyssey/db"
)

const sessionCookie = "co_session"

type userJSON struct {
	ID    uint   `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
}

func toJSON(u db.User) userJSON { return userJSON{ID: u.ID, Name: u.Name, Email: u.Email} }

type credentials struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (s *Server) signup(c *gin.Context) {
	if !s.limiter.allow("signup:" + c.ClientIP()) {
		errorJSON(c, http.StatusTooManyRequests, "Too many attempts. Please wait a few minutes and try again.")
		return
	}
	var req credentials
	if err := c.ShouldBindJSON(&req); err != nil {
		errorJSON(c, http.StatusBadRequest, "invalid JSON body")
		return
	}
	name := strings.TrimSpace(req.Name)
	email := normaliseEmail(req.Email)
	switch {
	case name == "" || utf8.RuneCountInString(name) > 60:
		errorJSON(c, http.StatusBadRequest, "Please give a name of up to 60 characters.")
		return
	case !validEmail(email):
		errorJSON(c, http.StatusBadRequest, "Please enter a valid email address.")
		return
	case len(req.Password) < 8 || len(req.Password) > 72: // bcrypt ignores bytes past 72
		errorJSON(c, http.StatusBadRequest, "Your password needs 8 to 72 characters.")
		return
	}

	var count int64
	if err := s.db.Model(&db.User{}).Where("email = ?", email).Count(&count).Error; err != nil {
		serverError(c, err)
		return
	}
	if count > 0 {
		errorJSON(c, http.StatusConflict, "An account with that email already exists. Try logging in.")
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		serverError(c, err)
		return
	}
	user := db.User{Name: name, Email: email, PasswordHash: string(hash)}
	if err := s.db.Create(&user).Error; err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "unique") {
			errorJSON(c, http.StatusConflict, "An account with that email already exists. Try logging in.")
			return
		}
		serverError(c, err)
		return
	}
	if err := s.startSession(c, user.ID); err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusCreated, gin.H{"user": toJSON(user)})
}

// A real hash to compare against when the email is unknown, so a wrong email
// takes as long as a wrong password and doesn't reveal which accounts exist.
var dummyHash, _ = bcrypt.GenerateFromPassword([]byte("not-a-real-password"), bcrypt.DefaultCost)

func (s *Server) login(c *gin.Context) {
	if !s.limiter.allow("login:" + c.ClientIP()) {
		errorJSON(c, http.StatusTooManyRequests, "Too many attempts. Please wait a few minutes and try again.")
		return
	}
	var req credentials
	if err := c.ShouldBindJSON(&req); err != nil {
		errorJSON(c, http.StatusBadRequest, "invalid JSON body")
		return
	}
	var user db.User
	err := s.db.Where("email = ?", normaliseEmail(req.Email)).First(&user).Error
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		serverError(c, err)
		return
	}
	hash := user.PasswordHash
	if hash == "" {
		hash = string(dummyHash)
	}
	if bcrypt.CompareHashAndPassword([]byte(hash), []byte(req.Password)) != nil || user.ID == 0 {
		errorJSON(c, http.StatusUnauthorized, "That email and password don't match an account.")
		return
	}
	if err := s.startSession(c, user.ID); err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": toJSON(user)})
}

func (s *Server) logout(c *gin.Context) {
	if token, err := c.Cookie(sessionCookie); err == nil && token != "" {
		if err := s.db.Delete(&db.Session{}, "token_hash = ?", hashToken(token)).Error; err != nil {
			serverError(c, err)
			return
		}
	}
	s.setCookie(c, "", -1)
	c.Status(http.StatusNoContent)
}

// me answers 200 with user=null when logged out, so public pages can ask
// without filling the console with 401s.
func (s *Server) me(c *gin.Context) {
	user, ok := s.currentUser(c)
	if !ok {
		c.JSON(http.StatusOK, gin.H{"user": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": toJSON(user)})
}

// requireUser aborts with 401 unless the request carries a valid session.
func (s *Server) requireUser(c *gin.Context) {
	user, ok := s.currentUser(c)
	if !ok {
		errorJSON(c, http.StatusUnauthorized, "Please log in to continue.")
		return
	}
	c.Set("user", user)
	c.Next()
}

func (s *Server) currentUser(c *gin.Context) (db.User, bool) {
	token, err := c.Cookie(sessionCookie)
	if err != nil || token == "" {
		return db.User{}, false
	}
	var sess db.Session
	err = s.db.Preload("User").Where("token_hash = ? AND expires_at > ?", hashToken(token), time.Now()).First(&sess).Error
	if err != nil {
		return db.User{}, false
	}
	return sess.User, true
}

func (s *Server) startSession(c *gin.Context, userID uint) error {
	raw := make([]byte, 32)
	if _, err := rand.Read(raw); err != nil {
		return err
	}
	token := base64.RawURLEncoding.EncodeToString(raw)
	// Tidy this user's expired sessions while we're here.
	s.db.Where("user_id = ? AND expires_at <= ?", userID, time.Now()).Delete(&db.Session{})
	sess := db.Session{TokenHash: hashToken(token), UserID: userID, ExpiresAt: time.Now().Add(s.cfg.SessionTTL)}
	if err := s.db.Create(&sess).Error; err != nil {
		return err
	}
	s.setCookie(c, token, int(s.cfg.SessionTTL.Seconds()))
	return nil
}

func (s *Server) setCookie(c *gin.Context, value string, maxAge int) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     sessionCookie,
		Value:    value,
		Path:     "/",
		MaxAge:   maxAge,
		HttpOnly: true,
		Secure:   s.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}

func hashToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

func normaliseEmail(e string) string { return strings.ToLower(strings.TrimSpace(e)) }

func validEmail(e string) bool {
	if len(e) > 254 || !strings.Contains(e, "@") {
		return false
	}
	addr, err := mail.ParseAddress(e)
	return err == nil && addr.Address == e
}

// rateLimiter allows `limit` attempts per key in a sliding window. In-memory, so it
// resets on restart and is per instance — enough to slow down password guessing.
type rateLimiter struct {
	mu     sync.Mutex
	limit  int
	window time.Duration
	hits   map[string][]time.Time
}

func newRateLimiter(limit int, windowSeconds int) *rateLimiter {
	return &rateLimiter{limit: limit, window: time.Duration(windowSeconds) * time.Second, hits: map[string][]time.Time{}}
}

func (r *rateLimiter) allow(key string) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now()
	recent := r.hits[key][:0]
	for _, t := range r.hits[key] {
		if now.Sub(t) < r.window {
			recent = append(recent, t)
		}
	}
	if len(recent) >= r.limit {
		r.hits[key] = recent
		return false
	}
	r.hits[key] = append(recent, now)
	return true
}
