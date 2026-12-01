package server

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"creativeodyssey/config"
	"creativeodyssey/db"
)

// client is a tiny browser: it keeps the session cookie between requests.
type client struct {
	t      *testing.T
	router http.Handler
	cookie *http.Cookie
}

func (c *client) send(method, path string, body any, header map[string]string) *httptest.ResponseRecorder {
	c.t.Helper()
	var buf bytes.Buffer
	if body != nil {
		json.NewEncoder(&buf).Encode(body)
	}
	req := httptest.NewRequest(method, path, &buf)
	if method != http.MethodGet {
		req.Header.Set("Content-Type", "application/json")
	}
	for k, v := range header {
		req.Header.Set(k, v)
	}
	if c.cookie != nil {
		req.AddCookie(c.cookie)
	}
	rec := httptest.NewRecorder()
	c.router.ServeHTTP(rec, req)
	for _, ck := range rec.Result().Cookies() {
		if ck.Name == sessionCookie {
			if ck.MaxAge < 0 {
				c.cookie = nil
			} else {
				c.cookie = ck
			}
		}
	}
	return rec
}

func (c *client) do(method, path string, body any, want int) map[string]any {
	c.t.Helper()
	rec := c.send(method, path, body, nil)
	if rec.Code != want {
		c.t.Fatalf("%s %s: status %d, want %d; body: %s", method, path, rec.Code, want, rec.Body.String())
	}
	out := map[string]any{}
	if rec.Body.Len() > 0 {
		json.Unmarshal(rec.Body.Bytes(), &out)
	}
	return out
}

func setup(t *testing.T) (*client, string) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	dir := t.TempDir()
	database, err := db.Connect(filepath.Join(dir, "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	front := filepath.Join(dir, "frontend")
	content := filepath.Join(dir, "content", "module-1")
	for _, d := range []string{front, content} {
		if err := os.MkdirAll(d, 0o755); err != nil {
			t.Fatal(err)
		}
	}
	write := func(path, s string) {
		if err := os.WriteFile(path, []byte(s), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	write(filepath.Join(front, "index.html"), "home")
	write(filepath.Join(front, "lesson.html"), "lesson shell")
	write(filepath.Join(content, "lesson-1.json"), `{"id":"m1-l1"}`)
	write(filepath.Join(dir, "content", "secret.json"), `{"secret":true}`)

	cfg := config.Config{
		FrontendDir: front,
		ContentDir:  filepath.Join(dir, "content"),
		SessionTTL:  time.Hour,
	}
	return &client{t: t, router: New(database, cfg).Router()}, dir
}

var sailor = map[string]string{"name": "Test Sailor", "email": "Sailor@Example.test", "password": "ithaca-dev-2026"}

func TestSignupLoginLogout(t *testing.T) {
	c, _ := setup(t)

	if me := c.do("GET", "/api/me", nil, 200); me["user"] != nil {
		t.Fatalf("logged-out /api/me returned a user: %v", me)
	}

	out := c.do("POST", "/api/auth/signup", sailor, 201)
	user := out["user"].(map[string]any)
	if user["email"] != "sailor@example.test" || user["name"] != "Test Sailor" {
		t.Fatalf("unexpected user: %v", user)
	}
	if _, ok := user["password_hash"]; ok {
		t.Fatal("password hash leaked in response")
	}
	if c.cookie == nil || !c.cookie.HttpOnly || c.cookie.SameSite != http.SameSiteLaxMode {
		t.Fatalf("session cookie missing or not HttpOnly+Lax: %+v", c.cookie)
	}
	if me := c.do("GET", "/api/me", nil, 200); me["user"] == nil {
		t.Fatal("/api/me after signup returned no user")
	}

	// Same email (different case) can't sign up twice.
	other := &client{t: t, router: c.router}
	other.do("POST", "/api/auth/signup", sailor, 409)

	// Logout ends the session on the server, not just in the browser.
	stolen := c.cookie
	c.do("POST", "/api/auth/logout", map[string]any{}, 204)
	if c.cookie != nil {
		t.Fatal("logout did not clear the cookie")
	}
	replay := &client{t: t, router: c.router, cookie: stolen}
	replay.do("GET", "/api/progress", nil, 401)

	// Log back in; wrong password and unknown email give the same answer.
	c.do("POST", "/api/auth/login", map[string]string{"email": "sailor@example.test", "password": "wrong-password"}, 401)
	c.do("POST", "/api/auth/login", map[string]string{"email": "nobody@example.test", "password": "whatever-123"}, 401)
	c.do("POST", "/api/auth/login", map[string]string{"email": " SAILOR@example.test ", "password": sailor["password"]}, 200)
	c.do("GET", "/api/progress", nil, 200)
}

func TestSignupValidation(t *testing.T) {
	c, _ := setup(t)
	for _, body := range []map[string]string{
		{"name": "", "email": "a@example.test", "password": "longenough"},
		{"name": "A", "email": "not-an-email", "password": "longenough"},
		{"name": "A", "email": "a@example.test", "password": "short"},
		{"name": "A", "email": "a@example.test", "password": strings.Repeat("x", 73)},
	} {
		c.do("POST", "/api/auth/signup", body, 400)
	}
}

func TestContentNeedsLogin(t *testing.T) {
	c, _ := setup(t)
	c.do("GET", "/api/modules/1/lesson-1.json", nil, 401)

	c.do("POST", "/api/auth/signup", sailor, 201)
	rec := c.send("GET", "/api/modules/1/lesson-1.json", nil, nil)
	if rec.Code != 200 || !strings.Contains(rec.Body.String(), "m1-l1") {
		t.Fatalf("lesson for logged-in user: %d %s", rec.Code, rec.Body.String())
	}
	// Only whitelisted names inside the content folder.
	for _, p := range []string{"/api/modules/1/secret.json", "/api/modules/1/..%2Fsecret.json", "/api/modules/..%2F/secret.json", "/api/modules/1/lesson-9.json"} {
		if rec := c.send("GET", p, nil, nil); rec.Code == 200 {
			t.Fatalf("%s should not be served, got 200: %s", p, rec.Body.String())
		}
	}
}

func TestProgressRoundTrip(t *testing.T) {
	c, _ := setup(t)
	c.do("PUT", "/api/progress", map[string]any{"progress": map[string]any{}}, 401)
	c.do("POST", "/api/auth/signup", sailor, 201)

	if got := c.do("GET", "/api/progress", nil, 200)["progress"].(map[string]any); len(got) != 0 {
		t.Fatalf("new user should have empty progress, got %v", got)
	}
	blob := map[string]any{"m1-l1": map[string]any{"readingDone": true, "flashSeen": []string{"m1-l1-v0"}}}
	c.do("PUT", "/api/progress", map[string]any{"progress": blob}, 204)
	c.do("PUT", "/api/progress", map[string]any{"progress": blob}, 204) // upsert, not duplicate
	got := c.do("GET", "/api/progress", nil, 200)["progress"].(map[string]any)
	if got["m1-l1"].(map[string]any)["readingDone"] != true {
		t.Fatalf("progress not saved: %v", got)
	}
	c.do("PUT", "/api/progress", map[string]any{"progress": []int{1}}, 400)

	// Another user doesn't see it.
	other := &client{t: t, router: c.router}
	other.do("POST", "/api/auth/signup", map[string]string{"name": "B", "email": "b@example.test", "password": "longenough"}, 201)
	if got := other.do("GET", "/api/progress", nil, 200)["progress"].(map[string]any); len(got) != 0 {
		t.Fatalf("progress leaked between users: %v", got)
	}
}

func TestCrossSiteWritesRefused(t *testing.T) {
	c, _ := setup(t)
	rec := c.send("POST", "/api/auth/signup", sailor, map[string]string{"Origin": "https://evil.example"})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("cross-origin signup: got %d", rec.Code)
	}
	rec = c.send("POST", "/api/auth/login", sailor, map[string]string{"Content-Type": "application/x-www-form-urlencoded"})
	if rec.Code != http.StatusUnsupportedMediaType {
		t.Fatalf("form-encoded login: got %d", rec.Code)
	}
	if rec := c.send("POST", "/api/auth/signup", sailor, map[string]string{"Origin": "http://example.com"}); rec.Code != 201 {
		t.Fatalf("same-origin signup: got %d %s", rec.Code, rec.Body.String())
	}
}

func TestProtectedPagesRedirect(t *testing.T) {
	c, _ := setup(t)
	rec := c.send("GET", "/lesson.html?n=3", nil, nil)
	if rec.Code != http.StatusFound || rec.Header().Get("Location") != "/login.html?next=lesson.html%3Fn%3D3" {
		t.Fatalf("logged-out lesson page: %d → %q", rec.Code, rec.Header().Get("Location"))
	}
	if rec := c.send("GET", "/", nil, nil); rec.Code != 200 || rec.Body.String() != "home" {
		t.Fatalf("home page: %d %q", rec.Code, rec.Body.String())
	}
	c.do("POST", "/api/auth/signup", sailor, 201)
	if rec := c.send("GET", "/lesson.html?n=3", nil, nil); rec.Code != 200 {
		t.Fatalf("logged-in lesson page: %d", rec.Code)
	}
	// No directory listings, no escaping the front-end folder, and a real 404 status.
	for _, p := range []string{"/assets/", "/../go.mod", "/%2e%2e/content/secret.json", "/no-such-page.html"} {
		if rec := c.send("GET", p, nil, nil); rec.Code != http.StatusNotFound {
			t.Fatalf("%s: got %d, want 404: %s", p, rec.Code, rec.Body.String())
		}
	}
}

func TestLoginRateLimit(t *testing.T) {
	c, _ := setup(t)
	bad := map[string]string{"email": "x@example.test", "password": "wrong-password"}
	for i := 0; i < 10; i++ {
		c.do("POST", "/api/auth/login", bad, 401)
	}
	c.do("POST", "/api/auth/login", bad, 429)
}
