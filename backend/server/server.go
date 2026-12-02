package server

import (
	"io/fs"
	"log"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"creativeodyssey/config"
	"creativeodyssey/content"
)

type Server struct {
	db      *gorm.DB
	cfg     config.Config
	limiter *rateLimiter
	// postLimiter slows down floods of forum posts (per user).
	postLimiter *rateLimiter
	// emailLimiter caps emails per person (confirmation resends, password resets).
	emailLimiter *rateLimiter
	mailer       Mailer
	// content is the lesson data: embedded in the binary, or CONTENT_DIR if set (tests, editing locally).
	content fs.FS
}

func New(database *gorm.DB, cfg config.Config) *Server {
	var mailer Mailer = logMailer{}
	if cfg.ResendAPIKey != "" {
		mailer = newResendMailer(cfg.ResendAPIKey, cfg.EmailFrom)
	}
	var lessons fs.FS = content.FS
	if cfg.ContentDir != "" {
		lessons = os.DirFS(cfg.ContentDir)
	}
	return &Server{
		db: database, cfg: cfg, mailer: mailer, content: lessons,
		limiter:      newRateLimiter(database, "ip", 10, 15*60),
		postLimiter:  newRateLimiter(database, "post", 20, 10*60),
		emailLimiter: newRateLimiter(database, "email", 3, 60*60),
	}
}

func (s *Server) Router() *gin.Engine {
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	// ClientIP() feeds the rate limits, so it must be the visitor, not the hosting proxy.
	// By default it's the direct peer (no forwarding headers believed, so they can't be spoofed).
	r.TrustedPlatform = s.cfg.ClientIPHeader // e.g. "Fly-Client-IP": a header the host overwrites on every request
	if err := r.SetTrustedProxies(s.cfg.TrustedProxies); err != nil {
		log.Fatalf("TRUSTED_PROXIES: %v", err)
	}

	api := r.Group("/api", sameOriginWrites(s.cfg.AllowedOrigins))
	api.GET("/me", s.me)
	api.POST("/auth/signup", s.signup)
	api.POST("/auth/login", s.login)
	api.POST("/auth/logout", s.logout)
	api.POST("/auth/verify", s.verifyEmail)
	api.POST("/auth/forgot", s.forgotPassword)
	api.POST("/auth/reset", s.resetPassword)
	api.GET("/dictionary", s.dictionary) // public, so anyone can look words up
	api.GET("/donate", s.donateStatus)
	api.POST("/donate", s.createDonation)
	api.GET("/donate/session/:id", s.donationSession)
	api.GET("/forum/categories", s.forumCategories)
	api.GET("/forum/threads", s.listThreads)
	api.GET("/forum/threads/:id", s.getThread)

	authed := api.Group("", s.requireUser)
	authed.GET("/modules/:module/:file", s.moduleContent)
	authed.GET("/progress", s.getProgress)
	authed.PUT("/progress", s.putProgress)
	authed.POST("/auth/resend-verification", s.resendVerification)
	authed.POST("/forum/threads", requireVerified, s.createThread)
	authed.POST("/forum/threads/:id/replies", requireVerified, s.createReply)
	authed.PUT("/forum/threads/:id", s.editThread)
	authed.PUT("/forum/replies/:id", s.editReply)
	authed.DELETE("/forum/threads/:id", s.deleteThread)
	authed.DELETE("/forum/replies/:id", s.deleteReply)
	authed.POST("/forum/libations", requireVerified, s.toggleLibation)
	authed.POST("/forum/admin/delete", requireAdmin, s.adminDelete)

	r.NoRoute(s.static)
	return r
}

// static serves the built React app (frontend/dist).
//   - real files are served as-is; Vite's hashed /assets/* are cached for a year
//   - paths without a file extension (/module-1/lesson-3) get index.html, and React
//     Router shows the right page (or its own "Lost at sea" page)
//   - missing files with an extension are a real 404; directories are never listed
//
// Lesson data is never in dist: it is only reachable through the authenticated API.
func (s *Server) static(c *gin.Context) {
	p := c.Request.URL.Path
	if strings.HasPrefix(p, "/api/") {
		errorJSON(c, http.StatusNotFound, "not found")
		return
	}
	root, err := filepath.Abs(s.cfg.FrontendDir)
	if err != nil {
		serverError(c, err)
		return
	}
	clean := filepath.Clean("/" + p)
	full := filepath.Join(root, filepath.FromSlash(clean))
	if info, err := os.Stat(full); err == nil && !info.IsDir() {
		if strings.HasPrefix(clean, "/assets/") {
			c.Header("Cache-Control", "public, max-age=31536000, immutable")
		} else {
			c.Header("Cache-Control", "no-cache")
		}
		http.ServeFile(c.Writer, c.Request, full)
		return
	}
	if path.Ext(clean) != "" || strings.HasSuffix(p, "/") && clean != "/" {
		c.Data(http.StatusNotFound, "text/plain; charset=utf-8", []byte("Not found"))
		return
	}
	index := filepath.Join(root, "index.html")
	if _, err := os.Stat(index); err != nil {
		c.Data(http.StatusServiceUnavailable, "text/plain; charset=utf-8",
			[]byte("The front end hasn't been built yet. Run: cd frontend && npm install && npm run build"))
		return
	}
	// Always revalidate index.html, so a deploy is picked up on the next page load.
	c.Header("Cache-Control", "no-cache")
	c.File(index)
}

// sameOriginWrites is the CSRF guard for the cookie session: state-changing API calls
// must be JSON (which a plain cross-site form cannot send) and, when the browser says
// where they come from, must come from this site. SameSite=Lax on the cookie is the
// second layer.
func sameOriginWrites(allowed []string) gin.HandlerFunc {
	ok := map[string]bool{}
	for _, h := range allowed {
		ok[strings.ToLower(h)] = true
	}
	return func(c *gin.Context) {
		if c.Request.Method == http.MethodGet || c.Request.Method == http.MethodHead {
			c.Next()
			return
		}
		if !strings.HasPrefix(c.GetHeader("Content-Type"), "application/json") {
			errorJSON(c, http.StatusUnsupportedMediaType, "Content-Type must be application/json")
			return
		}
		if origin := c.GetHeader("Origin"); origin != "" {
			u, err := url.Parse(origin)
			// This site's own pages: same host as the request, or one of our public addresses
			// (behind Vercel's routing the request's Host may not be the public one).
			if err != nil || (u.Host != c.Request.Host && !ok[strings.ToLower(u.Host)]) {
				errorJSON(c, http.StatusForbidden, "cross-site request refused")
				return
			}
		}
		c.Next()
	}
}

// errorJSON answers with {"error": msg}, translated into the reader's language.
func errorJSON(c *gin.Context, status int, msg string) {
	c.AbortWithStatusJSON(status, gin.H{"error": tr(c, msg)})
}

func serverError(c *gin.Context, err error) {
	log.Printf("ERROR %s %s: %v", c.Request.Method, c.Request.URL.Path, err)
	errorJSON(c, http.StatusInternalServerError, "Something went wrong on our side. Please try again.")
}
