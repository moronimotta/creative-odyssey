package config

import (
	"log"
	"os"
	"strconv"
	"time"
)

type Config struct {
	Port string
	// SQLite file holding users, sessions and progress.
	DatabasePath string
	// Public static site (HTML, CSS, JS).
	FrontendDir string
	// Generated lesson JSON (tools/build_content.rb). Served only to logged-in users.
	ContentDir string
	// Set true in production (HTTPS) so the session cookie is never sent over plain HTTP.
	CookieSecure bool
	SessionTTL   time.Duration
}

func Load() Config {
	cfg := Config{
		Port:         env("PORT", "8090"),
		DatabasePath: env("DATABASE_PATH", "odyssey.db"),
		FrontendDir:  env("FRONTEND_DIR", "../frontend"),
		ContentDir:   env("CONTENT_DIR", "../content/build"),
		CookieSecure: envBool("COOKIE_SECURE", false),
		SessionTTL:   30 * 24 * time.Hour,
	}
	if !cfg.CookieSecure {
		log.Println("COOKIE_SECURE is off: fine for local development, turn it on behind HTTPS")
	}
	return cfg
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func envBool(key string, fallback bool) bool {
	v, err := strconv.ParseBool(os.Getenv(key))
	if err != nil {
		return fallback
	}
	return v
}
