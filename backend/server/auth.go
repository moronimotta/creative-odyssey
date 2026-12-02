package server

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"log"
	mrand "math/rand/v2"
	"net/http"
	"net/mail"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"creativeodyssey/db"
)

const sessionCookie = "co_session"

type userJSON struct {
	ID            uint   `json:"id"`
	Name          string `json:"name"`
	Email         string `json:"email"`
	IsAdmin       bool   `json:"is_admin"`
	EmailVerified bool   `json:"email_verified"`
}

func toJSON(u db.User) userJSON {
	return userJSON{ID: u.ID, Name: u.Name, Email: u.Email, IsAdmin: u.IsAdmin, EmailVerified: u.EmailVerifiedAt != nil}
}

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
	// The account works right away; the confirmation email unlocks posting in the Agora.
	if err := s.sendVerification(s.db, user, langOf(c)); err != nil {
		log.Printf("ERROR verification email for user %d: %v", user.ID, err)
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

// requireAdmin runs after requireUser and allows only admins.
func requireAdmin(c *gin.Context) {
	if !c.MustGet("user").(db.User).IsAdmin {
		errorJSON(c, http.StatusForbidden, "Only admins can do that.")
		return
	}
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

// rateLimiter allows `limit` attempts per key per fixed window. The counts live in the
// database (rate_hits), so they hold across restarts and across the many short-lived server
// processes a serverless host runs. If the database can't be reached it lets the request
// through (and logs it) rather than locking everyone out.
type rateLimiter struct {
	db     *gorm.DB
	name   string
	limit  int
	window time.Duration
}

func newRateLimiter(database *gorm.DB, name string, limit int, windowSeconds int) *rateLimiter {
	return &rateLimiter{db: database, name: name, limit: limit, window: time.Duration(windowSeconds) * time.Second}
}

func (r *rateLimiter) allow(key string) bool {
	now := time.Now()
	start := now.Unix() / int64(r.window.Seconds())
	bucket := r.name + ":" + key
	if len(bucket) > 200 {
		bucket = bucket[:200]
	}
	var hits int
	err := r.db.Raw(`INSERT INTO rate_hits (bucket, window_start, hits, expires_at) VALUES (?, ?, 1, ?)
		ON CONFLICT (bucket, window_start) DO UPDATE SET hits = rate_hits.hits + 1
		RETURNING hits`, bucket, start, now.Add(2*r.window)).Scan(&hits).Error
	if err != nil {
		log.Printf("ERROR rate limit %s: %v", r.name, err)
		return true
	}
	if mrand.IntN(100) == 0 { // now and then, tidy old windows
		r.db.Where("expires_at < ?", now).Delete(&db.RateHit{})
	}
	return hits <= r.limit
}

// POST /api/auth/verify {token}: the link from the confirmation email.
// A POST (made by the /verify-email page) rather than a GET, so mail scanners that
// open links can't use up the token.
func (s *Server) verifyEmail(c *gin.Context) {
	var req struct {
		Token string `json:"token"`
	}
	_ = c.ShouldBindJSON(&req)
	var user db.User
	ok := false
	err := s.db.Transaction(func(tx *gorm.DB) error {
		user, ok = useEmailToken(tx, req.Token, purposeVerify)
		if !ok || user.EmailVerifiedAt != nil {
			return nil
		}
		now := time.Now()
		user.EmailVerifiedAt = &now
		return tx.Model(&db.User{}).Where("id = ?", user.ID).Update("email_verified_at", now).Error
	})
	if err != nil {
		serverError(c, err)
		return
	}
	if !ok {
		errorJSON(c, http.StatusBadRequest, "This confirmation link has expired or was already used. Log in and ask for a new one.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": toJSON(user)})
}

// POST /api/auth/resend-verification: a fresh confirmation email (logged-in users).
func (s *Server) resendVerification(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	if user.EmailVerifiedAt != nil {
		c.JSON(http.StatusOK, gin.H{"user": toJSON(user)})
		return
	}
	if !s.emailLimiter.allow("verify:" + strconv.FormatUint(uint64(user.ID), 10)) {
		errorJSON(c, http.StatusTooManyRequests, "We've sent a few emails already. Please check your spam folder, or try again in an hour.")
		return
	}
	if err := s.sendVerification(s.db, user, langOf(c)); err != nil {
		serverError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

// POST /api/auth/forgot {email}: emails a reset link if the account exists.
// The answer is the same either way, so it can't be used to find out who has an account.
func (s *Server) forgotPassword(c *gin.Context) {
	var req struct {
		Email string `json:"email"`
	}
	_ = c.ShouldBindJSON(&req)
	email := normaliseEmail(req.Email)
	if !validEmail(email) {
		errorJSON(c, http.StatusBadRequest, "Please enter a valid email address.")
		return
	}
	if !s.limiter.allow("forgot:"+c.ClientIP()) || !s.emailLimiter.allow("forgot:"+email) {
		errorJSON(c, http.StatusTooManyRequests, "Too many attempts. Please wait a while and try again.")
		return
	}
	// Answer in the same time whether or not the account exists (sending an email takes a moment),
	// so timing can't reveal who has an account.
	start := time.Now()
	var user db.User
	if err := s.db.Where("email = ?", email).First(&user).Error; err == nil {
		if err := s.sendPasswordReset(s.db, user, langOf(c)); err != nil {
			log.Printf("ERROR reset email for user %d: %v", user.ID, err)
		}
	}
	padTo(start, forgotMinDuration)
	c.JSON(http.StatusOK, gin.H{"message": tr(c, "If an account uses that email, a reset link is on its way. It works for 1 hour.")})
}

// POST /api/auth/reset {token, password}: sets a new password, signs out every other
// device, and logs this browser in. It also confirms the email (the link proved it).
func (s *Server) resetPassword(c *gin.Context) {
	if !s.limiter.allow("reset:" + c.ClientIP()) {
		errorJSON(c, http.StatusTooManyRequests, "Too many attempts. Please wait a few minutes and try again.")
		return
	}
	var req struct {
		Token    string `json:"token"`
		Password string `json:"password"`
	}
	_ = c.ShouldBindJSON(&req)
	if len(req.Password) < 8 || len(req.Password) > 72 {
		errorJSON(c, http.StatusBadRequest, "Your password needs 8 to 72 characters.")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		serverError(c, err)
		return
	}
	var user db.User
	ok := false
	err = s.db.Transaction(func(tx *gorm.DB) error {
		user, ok = useEmailToken(tx, req.Token, purposeReset)
		if !ok {
			return nil
		}
		now := time.Now()
		updates := map[string]any{"password_hash": string(hash)}
		if user.EmailVerifiedAt == nil {
			updates["email_verified_at"] = now
			user.EmailVerifiedAt = &now
		}
		if err := tx.Model(&db.User{}).Where("id = ?", user.ID).Updates(updates).Error; err != nil {
			return err
		}
		return tx.Where("user_id = ?", user.ID).Delete(&db.Session{}).Error
	})
	if err != nil {
		serverError(c, err)
		return
	}
	if !ok {
		errorJSON(c, http.StatusBadRequest, "This reset link has expired or was already used. Ask for a new one.")
		return
	}
	if err := s.startSession(c, user.ID); err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": toJSON(user)})
}

// requireVerified runs after requireUser: posting in the Agora needs a confirmed email.
func requireVerified(c *gin.Context) {
	if c.MustGet("user").(db.User).EmailVerifiedAt == nil {
		errorJSON(c, http.StatusForbidden, "Please confirm your email address first. We sent you a link when you signed up.")
		return
	}
	c.Next()
}

// forgotMinDuration is how long "forgot password" always takes (tests set it to 0).
var forgotMinDuration = 1500 * time.Millisecond

// padTo sleeps until at least d has passed since start.
func padTo(start time.Time, d time.Duration) {
	if left := d - time.Since(start); left > 0 {
		time.Sleep(left)
	}
}
