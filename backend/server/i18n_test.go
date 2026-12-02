package server

import (
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"

	"creativeodyssey/config"
)

// Every message the server can show has a Portuguese version.
func TestEveryMessageHasPortuguese(t *testing.T) {
	files, _ := filepath.Glob("*.go")
	lit := regexp.MustCompile("(?s)(?:errorJSON\\(c, [^,]+, |tr\\(c, |return )(\"(?:[^\"\\\\]|\\\\.)+\"|`[^`]+`)")
	for _, f := range files {
		if strings.HasSuffix(f, "_test.go") || f == "i18n.go" {
			continue
		}
		src, _ := os.ReadFile(f)
		for _, m := range lit.FindAllStringSubmatch(string(src), -1) {
			s := m[1][1 : len(m[1])-1]
			if m[1][0] == '"' {
				s = strings.ReplaceAll(s, `\"`, `"`)
			}
			// Only user-facing sentences (return "…" also matches code like return "", skip those).
			if !regexp.MustCompile(`[a-z]{3,} [a-z]`).MatchString(s) || strings.Contains(s, "<") {
				continue
			}
			if _, ok := ptMessages[s]; !ok {
				t.Errorf("%s: no Portuguese for %q", f, s)
			}
		}
	}
}

func TestMessagesInPortuguese(t *testing.T) {
	c, _ := setup(t)
	pt := map[string]string{"X-Lang": "pt"}
	rec := c.send("POST", "/api/auth/login", map[string]string{"email": "nobody@example.test", "password": "whatever-123"}, pt)
	if rec.Code != 401 || !strings.Contains(rec.Body.String(), "não correspondem") {
		t.Fatalf("pt login error: %d %s", rec.Code, rec.Body.String())
	}
	rec = c.send("POST", "/api/auth/login", map[string]string{"email": "nobody@example.test", "password": "whatever-123"}, nil)
	if !strings.Contains(rec.Body.String(), "don't match") {
		t.Fatalf("default should be English: %s", rec.Body.String())
	}
	// The browser's language is used when the page doesn't say.
	rec = c.send("POST", "/api/auth/login", map[string]string{"email": "nobody@example.test", "password": "whatever-123"}, map[string]string{"Accept-Language": "pt-BR,pt;q=0.9"})
	if !strings.Contains(rec.Body.String(), "não correspondem") {
		t.Fatalf("Accept-Language pt: %s", rec.Body.String())
	}
}

func TestEmailsInPortuguese(t *testing.T) {
	c, _ := setup(t)
	if rec := c.send("POST", "/api/auth/signup", sailor, map[string]string{"X-Lang": "pt"}); rec.Code != 201 {
		t.Fatalf("signup: %d", rec.Code)
	}
	e := waitForEmail(t, "sailor@example.test")
	if !strings.Contains(e.Subject, "Confirme seu e-mail") || !strings.Contains(e.HTML, "Confirmar meu e-mail") || !strings.Contains(e.HTML, "Ou cole este link") {
		t.Fatalf("pt confirmation email: %q", e.Subject)
	}
	if rec := c.send("POST", "/api/auth/forgot", map[string]string{"email": "sailor@example.test"}, map[string]string{"X-Lang": "pt"}); !strings.Contains(rec.Body.String(), "Se houver uma conta") {
		t.Fatalf("pt forgot: %s", rec.Body.String())
	}
	if e := waitForEmail(t, "sailor@example.test"); !strings.Contains(e.Subject, "Redefina sua senha") {
		t.Fatalf("pt reset email: %q", e.Subject)
	}
}

func TestPortugueseCourseCopy(t *testing.T) {
	c, _ := setup(t, func(cfg *config.Config) { cfg.ContentDir = "" }) // the embedded copy
	c.signupVerified(sailor)
	en := c.send("GET", "/api/modules/1/lesson-1.json", nil, nil)
	pt := c.send("GET", "/api/modules/1/lesson-1.json?lang=pt", nil, nil)
	if en.Code != 200 || pt.Code != 200 {
		t.Fatalf("lesson: en %d, pt %d", en.Code, pt.Code)
	}
	if en.Header().Get("ETag") == "" || pt.Header().Get("Vary") != "X-Lang" {
		t.Fatal("missing caching headers")
	}
	if c.send("GET", "/api/dictionary?lang=pt", nil, nil).Code != 200 {
		t.Fatal("pt dictionary")
	}
}
