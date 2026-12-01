package server

import (
	"log"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"creativeodyssey/config"
)

type Server struct {
	db      *gorm.DB
	cfg     config.Config
	limiter *rateLimiter
}

func New(database *gorm.DB, cfg config.Config) *Server {
	return &Server{db: database, cfg: cfg, limiter: newRateLimiter(10, 15*60)}
}

// Pages that only make sense for a logged-in learner. The lesson data behind them is
// protected by the API; redirecting here just saves a round trip.
var protectedPages = map[string]bool{
	"/module.html": true,
	"/lesson.html": true,
	"/story.html":  true,
	"/test.html":   true,
}

func (s *Server) Router() *gin.Engine {
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	_ = r.SetTrustedProxies(nil) // ClientIP() = the real peer; set proxies here when deploying behind one

	api := r.Group("/api", sameOriginWrites())
	api.GET("/me", s.me)
	api.POST("/auth/signup", s.signup)
	api.POST("/auth/login", s.login)
	api.POST("/auth/logout", s.logout)

	authed := api.Group("", s.requireUser)
	authed.GET("/modules/:module/:file", s.moduleContent)
	authed.GET("/progress", s.getProgress)
	authed.PUT("/progress", s.putProgress)

	r.NoRoute(s.static)
	return r
}

// static serves the front end. Directories are never listed.
func (s *Server) static(c *gin.Context) {
	p := c.Request.URL.Path
	if strings.HasPrefix(p, "/api/") {
		errorJSON(c, http.StatusNotFound, "not found")
		return
	}
	if p == "/" {
		p = "/index.html"
	}
	if protectedPages[p] {
		if _, ok := s.currentUser(c); !ok {
			next := strings.TrimPrefix(p, "/")
			if q := c.Request.URL.RawQuery; q != "" {
				next += "?" + q
			}
			c.Redirect(http.StatusFound, "/login.html?next="+url.QueryEscape(next))
			return
		}
	}

	root, err := filepath.Abs(s.cfg.FrontendDir)
	if err != nil {
		serverError(c, err)
		return
	}
	full := filepath.Join(root, filepath.FromSlash(filepath.Clean("/"+p)))
	info, err := os.Stat(full)
	if err != nil || info.IsDir() {
		page, readErr := os.ReadFile(filepath.Join(root, "404.html"))
		if readErr != nil {
			page = []byte("Not found")
		}
		c.Data(http.StatusNotFound, "text/html; charset=utf-8", page)
		return
	}
	// Always revalidate, so a deploy is picked up on the next page load.
	c.Header("Cache-Control", "no-cache")
	http.ServeFile(c.Writer, c.Request, full)
}

// sameOriginWrites is the CSRF guard for the cookie session: state-changing API calls
// must be JSON (which a plain cross-site form cannot send) and, when the browser says
// where they come from, must come from this site. SameSite=Lax on the cookie is the
// second layer.
func sameOriginWrites() gin.HandlerFunc {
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
			if err != nil || u.Host != c.Request.Host {
				errorJSON(c, http.StatusForbidden, "cross-site request refused")
				return
			}
		}
		c.Next()
	}
}

func errorJSON(c *gin.Context, status int, msg string) {
	c.AbortWithStatusJSON(status, gin.H{"error": msg})
}

func serverError(c *gin.Context, err error) {
	log.Printf("ERROR %s %s: %v", c.Request.Method, c.Request.URL.Path, err)
	errorJSON(c, http.StatusInternalServerError, "Something went wrong on our side. Please try again.")
}
