package server

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"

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

func setup(t *testing.T, opts ...func(*config.Config)) (*client, string) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	forgotMinDuration = 0
	dir := t.TempDir()
	testTarget = testDatabase(t, dir)
	database, err := db.Connect(testTarget)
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
	write(filepath.Join(front, "index.html"), "spa shell")
	if err := os.MkdirAll(filepath.Join(front, "assets"), 0o755); err != nil {
		t.Fatal(err)
	}
	write(filepath.Join(front, "assets", "app-abc123.js"), "console.log(1)")
	write(filepath.Join(content, "lesson-1.json"), `{"id":"m1-l1"}`)
	write(filepath.Join(dir, "content", "secret.json"), `{"secret":true}`)

	cfg := config.Config{
		FrontendDir: front,
		ContentDir:  filepath.Join(dir, "content"),
		SessionTTL:  time.Hour,
	}
	for _, o := range opts {
		if o != nil {
			o(&cfg)
		}
	}
	srv := New(database, cfg)
	testMailer = &fakeMailer{ch: make(chan Email, 100)}
	srv.mailer = testMailer
	return &client{t: t, router: srv.Router()}, dir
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

func TestServesSinglePageApp(t *testing.T) {
	c, _ := setup(t)
	// App routes (no file extension) get the SPA shell; React Router takes it from there.
	for _, p := range []string{"/", "/module-1", "/module-1/lesson-3", "/login?next=%2Fmodule-1"} {
		rec := c.send("GET", p, nil, nil)
		if rec.Code != 200 || rec.Body.String() != "spa shell" {
			t.Fatalf("%s: %d %q", p, rec.Code, rec.Body.String())
		}
		if cc := rec.Header().Get("Cache-Control"); cc != "no-cache" {
			t.Fatalf("%s: index.html must revalidate, got Cache-Control %q", p, cc)
		}
	}
	// Hashed build assets are cached hard.
	rec := c.send("GET", "/assets/app-abc123.js", nil, nil)
	if rec.Code != 200 || !strings.Contains(rec.Header().Get("Cache-Control"), "immutable") {
		t.Fatalf("asset: %d, Cache-Control %q", rec.Code, rec.Header().Get("Cache-Control"))
	}
	// Missing files, directory listings and escapes are real 404s, never the shell.
	for _, p := range []string{"/assets/", "/assets/missing.js", "/../go.mod", "/%2e%2e/content/secret.json", "/no-such-page.html"} {
		if rec := c.send("GET", p, nil, nil); rec.Code != http.StatusNotFound {
			t.Fatalf("%s: got %d, want 404: %s", p, rec.Code, rec.Body.String())
		}
	}
	// Unknown API routes stay JSON 404s.
	if rec := c.send("GET", "/api/nope", nil, nil); rec.Code != http.StatusNotFound || !strings.Contains(rec.Body.String(), "error") {
		t.Fatalf("/api/nope: %d %s", rec.Code, rec.Body.String())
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

func TestDictionaryIsPublic(t *testing.T) {
	c, dir := setup(t)
	c.do("GET", "/api/dictionary", nil, 404) // not built yet
	if err := os.WriteFile(filepath.Join(dir, "content", "dictionary.json"), []byte(`[{"headword":"λόγος"}]`), 0o644); err != nil {
		t.Fatal(err)
	}
	rec := c.send("GET", "/api/dictionary", nil, nil)
	if rec.Code != 200 || !strings.Contains(rec.Body.String(), "λόγος") {
		t.Fatalf("dictionary while logged out: %d %s", rec.Code, rec.Body.String())
	}
}

// fakeMailer collects emails instead of sending them.
type fakeMailer struct{ ch chan Email }

func (m *fakeMailer) Send(e Email) error {
	m.ch <- e
	return nil
}

// testMailer is the fake mailer of the most recent setup() (tests don't run in parallel).
var testMailer *fakeMailer

// waitForEmail returns the next email sent to `to` (emails are sent in the background).
func waitForEmail(t *testing.T, to string) Email {
	t.Helper()
	deadline := time.After(2 * time.Second)
	for {
		select {
		case e := <-testMailer.ch:
			if strings.EqualFold(e.To, to) {
				return e
			}
		case <-deadline:
			t.Fatalf("no email to %s", to)
		}
	}
}

// linkToken pulls ?token=… out of an email's text.
func linkToken(t *testing.T, e Email) string {
	t.Helper()
	i := strings.Index(e.Text, "?token=")
	if i < 0 {
		t.Fatalf("no link in email: %s", e.Text)
	}
	return strings.Fields(e.Text[i+len("?token="):])[0]
}

// signupVerified signs up and clicks the confirmation link.
func (c *client) signupVerified(body map[string]string) {
	c.t.Helper()
	c.do("POST", "/api/auth/signup", body, 201)
	e := waitForEmail(c.t, body["email"])
	c.do("POST", "/api/auth/verify", map[string]string{"token": linkToken(c.t, e)}, 200)
}

// testTarget is the database of the most recent setup().
var testTarget string

// testDatabase is a fresh SQLite file, or, when TEST_DATABASE_URL is set, a fresh Postgres
// schema that is dropped after the test (so the suite can run against Neon without touching real tables).
func testDatabase(t *testing.T, dir string) string {
	t.Helper()
	base := os.Getenv("TEST_DATABASE_URL")
	if base == "" {
		return filepath.Join(dir, "test.db")
	}
	schema := fmt.Sprintf("test_%d", time.Now().UnixNano())
	admin, err := gorm.Open(postgres.New(postgres.Config{DSN: base, PreferSimpleProtocol: true}), &gorm.Config{})
	if err != nil {
		t.Fatal(err)
	}
	if err := admin.Exec("CREATE SCHEMA " + schema).Error; err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		admin.Exec("DROP SCHEMA " + schema + " CASCADE")
		if sqlDB, err := admin.DB(); err == nil {
			sqlDB.Close()
		}
	})
	sep := "?"
	if strings.Contains(base, "?") {
		sep = "&"
	}
	// Neon's proxy drops a plain search_path parameter, but passes "options".
	target := base + sep + "options=" + url.QueryEscape("-c search_path="+schema)
	// Safety: never let tests write into a real schema.
	probe, err := gorm.Open(postgres.New(postgres.Config{DSN: target, PreferSimpleProtocol: true}), &gorm.Config{})
	if err != nil {
		t.Fatal(err)
	}
	var sp string
	probe.Raw("SHOW search_path").Scan(&sp)
	if sqlDB, err := probe.DB(); err == nil {
		sqlDB.Close()
	}
	if sp != schema {
		t.Fatalf("test schema not applied (search_path = %q); refusing to run against the real tables", sp)
	}
	return target
}

func TestClientIPBehindProxy(t *testing.T) {
	ipOf := func(cfg func(*config.Config), header map[string]string) string {
		t.Helper()
		c, _ := setup(t, cfg)
		var got string
		r := c.router.(*gin.Engine)
		r.GET("/__ip", func(ctx *gin.Context) { got = ctx.ClientIP() })
		c.send("GET", "/__ip", nil, header)
		return got
	}
	spoof := map[string]string{"X-Forwarded-For": "6.6.6.6", "Fly-Client-IP": "7.7.7.7"}
	// Default: forwarding headers are ignored, so nobody can fake an IP to dodge the limits.
	if ip := ipOf(nil, spoof); ip != "192.0.2.1" {
		t.Fatalf("default ClientIP = %s", ip)
	}
	// Fly.io style: the platform header wins.
	if ip := ipOf(func(c *config.Config) { c.ClientIPHeader = "Fly-Client-IP" }, spoof); ip != "7.7.7.7" {
		t.Fatalf("platform header ClientIP = %s", ip)
	}
	// Render/Railway style: X-Forwarded-For from a trusted proxy range.
	if ip := ipOf(func(c *config.Config) { c.TrustedProxies = []string{"192.0.2.0/24"} }, spoof); ip != "6.6.6.6" {
		t.Fatalf("trusted proxy ClientIP = %s", ip)
	}
}

func TestAllowedOrigins(t *testing.T) {
	c, _ := setup(t, func(cfg *config.Config) { cfg.AllowedOrigins = []string{"acreativeodyssey.com"} })
	// The public domain is accepted even when the request's Host is an internal one…
	if rec := c.send("POST", "/api/auth/signup", sailor, map[string]string{"Origin": "https://acreativeodyssey.com"}); rec.Code != 201 {
		t.Fatalf("public origin: %d %s", rec.Code, rec.Body.String())
	}
	// …and any other site is still refused.
	other := &client{t: t, router: c.router}
	if rec := other.send("POST", "/api/auth/login", sailor, map[string]string{"Origin": "https://acreativeodyssey.com.evil.example"}); rec.Code != 403 {
		t.Fatalf("lookalike origin: %d", rec.Code)
	}
}

func TestEmbeddedLessonData(t *testing.T) {
	c, _ := setup(t, func(cfg *config.Config) { cfg.ContentDir = "" }) // the copy built into the binary
	if out := c.do("GET", "/api/dictionary", nil, 200); out == nil {
		t.Fatal("no dictionary")
	}
	c.signupVerified(sailor)
	rec := c.send("GET", "/api/modules/1/lesson-3.json", nil, nil)
	if rec.Code != 200 || !strings.Contains(rec.Body.String(), "m1-l3") {
		t.Fatalf("embedded lesson: %d", rec.Code)
	}
	again := c.send("GET", "/api/modules/1/lesson-3.json", nil, map[string]string{"If-None-Match": rec.Header().Get("ETag")})
	if again.Code != 304 {
		t.Fatalf("revalidation: %d", again.Code)
	}
}

// On Vercel each request can hit a fresh process; the limit must still hold.
func TestRateLimitSharedAcrossProcesses(t *testing.T) {
	setup(t)
	a, err := db.Connect(testTarget)
	if err != nil {
		t.Fatal(err)
	}
	b, err := db.Connect(testTarget) // a second "process"
	if err != nil {
		t.Fatal(err)
	}
	la, lb := newRateLimiter(a, "ip", 3, 60), newRateLimiter(b, "ip", 3, 60)
	got := []bool{la.allow("login:9.9.9.9"), lb.allow("login:9.9.9.9"), la.allow("login:9.9.9.9"), lb.allow("login:9.9.9.9")}
	if got[0] != true || got[1] != true || got[2] != true || got[3] != false {
		t.Fatalf("allow sequence = %v, want [true true true false]", got)
	}
	if !lb.allow("login:8.8.8.8") {
		t.Fatal("another IP must not be limited")
	}
}
