package config

import (
	"log"
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	Port string
	// SQLite file holding users, sessions and progress.
	DatabasePath string
	// Built React app (frontend/dist, from `npm run build`).
	FrontendDir string
	// Generated lesson JSON (tools/build_content.rb). Served only to logged-in users.
	ContentDir string
	// Set true in production (HTTPS) so the session cookie is never sent over plain HTTP.
	CookieSecure bool
	SessionTTL   time.Duration
	// The site's public address (no trailing slash), used for Stripe's return links.
	PublicURL string
	// Stripe secret key (sk_test_… or sk_live_…). Empty = donations switched off.
	StripeSecretKey string
	// Stripe API address; only changed in tests.
	StripeAPIBase string
	// Resend (resend.com) API key for sending emails. Empty = emails are printed to the log instead.
	ResendAPIKey string
	// Sender, e.g. "A Creative Odyssey <hello@yourdomain.com>"; the domain must be verified in Resend.
	EmailFrom string
}

func Load() Config {
	cfg := Config{
		Port:         env("PORT", "8090"),
		DatabasePath: env("DATABASE_PATH", "odyssey.db"),
		FrontendDir:  env("FRONTEND_DIR", "../frontend/dist"),
		ContentDir:   env("CONTENT_DIR", "../content/build"),
		CookieSecure: envBool("COOKIE_SECURE", false),
		SessionTTL:   30 * 24 * time.Hour,
	}
	cfg.PublicURL = strings.TrimRight(env("PUBLIC_URL", "http://localhost:"+cfg.Port), "/")
	cfg.StripeSecretKey = strings.TrimSpace(os.Getenv("STRIPE_SECRET_KEY"))
	cfg.StripeAPIBase = "https://api.stripe.com"
	cfg.ResendAPIKey = strings.TrimSpace(os.Getenv("RESEND_API_KEY"))
	cfg.EmailFrom = env("EMAIL_FROM", "A Creative Odyssey <onboarding@resend.dev>")
	if cfg.ResendAPIKey == "" {
		log.Println("RESEND_API_KEY is not set: emails (confirmation, password reset) are printed to this log instead of sent")
	}
	switch {
	case cfg.StripeSecretKey == "":
		log.Println("STRIPE_SECRET_KEY is not set: the donation form is switched off")
	case !strings.HasPrefix(cfg.StripeSecretKey, "sk_") && !strings.HasPrefix(cfg.StripeSecretKey, "rk_"):
		log.Fatal("STRIPE_SECRET_KEY must be a Stripe secret key (sk_test_… or sk_live_…), not a publishable key")
	case strings.HasPrefix(cfg.StripeSecretKey, "sk_test_") || strings.HasPrefix(cfg.StripeSecretKey, "rk_test_"):
		log.Println("Stripe is in TEST mode: no real money moves")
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
