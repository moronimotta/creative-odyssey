package config

import (
	"log"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	Port string
	// Where the data lives: DATABASE_URL (Postgres, e.g. Neon) if set, else the SQLite file DATABASE_PATH.
	Database string
	// Built React app (frontend/dist, from `npm run build`).
	FrontendDir string
	// Lesson JSON folder. Empty (the default) = the copy embedded in the binary (backend/content).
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
	// Behind a hosting proxy, how to find the visitor's real IP (for rate limits):
	// ClientIPHeader names a header the host sets itself (Fly.io: Fly-Client-IP, Cloudflare: CF-Connecting-IP);
	// TrustedProxies lists proxy addresses/CIDRs whose X-Forwarded-For is believed (Render, Railway, nginx…).
	ClientIPHeader string
	TrustedProxies []string
	// Hosts whose pages may send POST/PUT/DELETE to the API, besides the request's own Host:
	// SITE_URL's host, plus this deployment's Vercel URLs when running on Vercel.
	AllowedOrigins []string
	// OnVercel is true when Vercel runs the server (it sets VERCEL=1).
	OnVercel bool
}

func Load() Config {
	cfg := Config{
		Port:         env("PORT", "8090"),
		Database:     env("DATABASE_URL", env("DATABASE_PATH", "odyssey.db")),
		FrontendDir:  env("FRONTEND_DIR", "../frontend/dist"),
		ContentDir:   os.Getenv("CONTENT_DIR"),
		CookieSecure: envBool("COOKIE_SECURE", onVercel()), // Vercel is always HTTPS
		SessionTTL:   30 * 24 * time.Hour,
	}
	cfg.PublicURL = publicURL(cfg.Port)
	log.Printf("Public URL (email links, Stripe return links): %s", cfg.PublicURL)
	cfg.StripeSecretKey = env("STRIPE_SECRET_KEY", "")
	cfg.StripeAPIBase = "https://api.stripe.com"
	cfg.ResendAPIKey = env("RESEND_API_KEY", "")
	cfg.EmailFrom = env("EMAIL_FROM", "A Creative Odyssey <onboarding@resend.dev>")
	cfg.OnVercel = onVercel()
	cfg.ClientIPHeader = env("CLIENT_IP_HEADER", "")
	if cfg.ClientIPHeader == "" && cfg.OnVercel {
		cfg.ClientIPHeader = "X-Real-IP" // set by Vercel's edge to the visitor's IP
	}
	if u, err := url.Parse(cfg.PublicURL); err == nil && u.Host != "" {
		cfg.AllowedOrigins = append(cfg.AllowedOrigins, u.Host)
	}
	for _, k := range []string{"VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"} {
		if h := strings.TrimSpace(os.Getenv(k)); h != "" {
			cfg.AllowedOrigins = append(cfg.AllowedOrigins, h)
		}
	}
	for _, p := range strings.Split(os.Getenv("TRUSTED_PROXIES"), ",") {
		if p = strings.TrimSpace(p); p != "" {
			cfg.TrustedProxies = append(cfg.TrustedProxies, p)
		}
	}
	switch {
	case cfg.ClientIPHeader != "":
		log.Printf("Visitor IP: from the %s header (on Vercel: %v)", cfg.ClientIPHeader, cfg.OnVercel)
	case len(cfg.TrustedProxies) > 0:
		log.Printf("Visitor IP: X-Forwarded-For from trusted proxies %v", cfg.TrustedProxies)
	}
	if cfg.CookieSecure && cfg.ClientIPHeader == "" && len(cfg.TrustedProxies) == 0 {
		log.Println("WARNING: neither CLIENT_IP_HEADER nor TRUSTED_PROXIES is set. Behind a hosting proxy, every visitor " +
			"will share one IP and one set of rate limits. See README → Deploying.")
	}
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

// env reads a setting, forgiving how it was pasted: surrounding spaces and quotes are removed,
// since a .env line like KEY='value' copied into a hosting dashboard keeps its quotes there.
func env(key, fallback string) string {
	v := strings.TrimSpace(os.Getenv(key))
	for len(v) >= 2 && (v[0] == '\'' && v[len(v)-1] == '\'' || v[0] == '"' && v[len(v)-1] == '"') {
		v = strings.TrimSpace(v[1 : len(v)-1])
	}
	if v == "" {
		return fallback
	}
	return v
}

// publicURL is the site's address for links in emails and Stripe's return links.
// SITE_URL wins (PUBLIC_URL is read too, its old name; Vercel won't let PUBLIC_* variables be
// marked sensitive, which confused things). On Vercel without it, the production domain (or this preview's own URL)
// is used, so links never point at localhost.
func publicURL(port string) string {
	if v := env("SITE_URL", env("PUBLIC_URL", "")); v != "" {
		if !strings.Contains(v, "://") {
			v = "https://" + v // "acreativeodyssey.com" → "https://acreativeodyssey.com"
		}
		v = strings.TrimRight(v, "/")
		if validSiteURL(v) {
			return v
		}
		log.Printf("WARNING: SITE_URL/PUBLIC_URL is %q, which isn't a web address like https://www.acreativeodyssey.com; ignoring it", v)
	}
	if onVercel() {
		if env("VERCEL_ENV", "") == "production" {
			if h := env("VERCEL_PROJECT_PRODUCTION_URL", ""); h != "" {
				return "https://" + h
			}
		}
		if h := env("VERCEL_BRANCH_URL", env("VERCEL_URL", "")); h != "" {
			return "https://" + h
		}
	}
	return "http://localhost:" + port
}

func envBool(key string, fallback bool) bool {
	v, err := strconv.ParseBool(os.Getenv(key))
	if err != nil {
		return fallback
	}
	return v
}

// onVercel reports whether Vercel runs this process. Checks several of the variables Vercel sets,
// since not every runtime gets all of them.
func onVercel() bool {
	for _, k := range []string{"VERCEL", "VERCEL_ENV", "VERCEL_URL", "VERCEL_REGION", "VERCEL_DEPLOYMENT_ID"} {
		if os.Getenv(k) != "" {
			return true
		}
	}
	return false
}

// validSiteURL: http(s), and a host that looks like a real domain (has a dot) or localhost.
// Catches values like "PUBLIC_URL" typed into the value box by mistake.
func validSiteURL(v string) bool {
	u, err := url.Parse(v)
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") {
		return false
	}
	host := u.Hostname()
	return host == "localhost" || (strings.Contains(host, ".") && !strings.ContainsAny(host, "_ "))
}
