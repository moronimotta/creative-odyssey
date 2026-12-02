package config

import "testing"

func TestEnvForgivesPastedQuotes(t *testing.T) {
	for in, want := range map[string]string{
		`'https://acreativeodyssey.com'`:    "https://acreativeodyssey.com",
		` "A Creative Odyssey <hi@x.com>" `: "A Creative Odyssey <hi@x.com>",
		`plain`:                             "plain",
		`''`:                                "fallback",
	} {
		t.Setenv("X_TEST", in)
		if got := env("X_TEST", "fallback"); got != want {
			t.Errorf("env(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestPublicURL(t *testing.T) {
	clear := func() {
		for _, k := range []string{"SITE_URL", "PUBLIC_URL", "VERCEL", "VERCEL_ENV", "VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_REGION", "VERCEL_DEPLOYMENT_ID"} {
			t.Setenv(k, "")
		}
	}
	clear()
	if got := publicURL("8090"); got != "http://localhost:8090" {
		t.Fatalf("local = %s", got)
	}
	t.Setenv("SITE_URL", "'https://www.acreativeodyssey.com/'")
	if got := publicURL("8090"); got != "https://www.acreativeodyssey.com" {
		t.Fatalf("SITE_URL with quotes and slash = %s", got)
	}
	t.Setenv("SITE_URL", "")
	t.Setenv("PUBLIC_URL", "acreativeodyssey.com")
	if got := publicURL("8090"); got != "https://acreativeodyssey.com" {
		t.Fatalf("old name PUBLIC_URL without scheme = %s", got)
	}
	// A variable name typed into the value box is ignored, not put into links.
	clear()
	t.Setenv("SITE_URL", "PUBLIC_URL")
	if got := publicURL("8090"); got != "http://localhost:8090" {
		t.Fatalf("bogus SITE_URL = %s", got)
	}
	clear()
	t.Setenv("VERCEL", "1")
	t.Setenv("VERCEL_ENV", "production")
	t.Setenv("VERCEL_PROJECT_PRODUCTION_URL", "www.acreativeodyssey.com")
	t.Setenv("VERCEL_URL", "creative-odyssey-abc.vercel.app")
	if got := publicURL("3000"); got != "https://www.acreativeodyssey.com" {
		t.Fatalf("vercel production = %s", got)
	}
	t.Setenv("PUBLIC_URL", "PUBLIC_URL") // the mistake from the live site
	if got := publicURL("3000"); got != "https://www.acreativeodyssey.com" {
		t.Fatalf("vercel production with bogus PUBLIC_URL = %s", got)
	}
	t.Setenv("PUBLIC_URL", "")
	t.Setenv("VERCEL_ENV", "preview")
	if got := publicURL("3000"); got != "https://creative-odyssey-abc.vercel.app" {
		t.Fatalf("vercel preview = %s", got)
	}
}
