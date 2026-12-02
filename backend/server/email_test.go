package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestEmailConfirmation(t *testing.T) {
	c, _ := setup(t)
	me := c.do("POST", "/api/auth/signup", sailor, 201)["user"].(map[string]any)
	if me["email_verified"] != false {
		t.Fatalf("new user = %v", me)
	}
	e := waitForEmail(t, "sailor@example.test")
	if !strings.Contains(e.Subject, "Confirm") || !strings.Contains(e.HTML, "/verify-email?token=") {
		t.Fatalf("email = %+v", e)
	}

	// Unconfirmed: lessons fine, posting refused.
	c.do("GET", "/api/progress", nil, 200)
	c.do("POST", "/api/forum/threads", map[string]string{"category": "grammar", "title": "Hello there", "body": "x"}, 403)

	// Resending replaces the old link.
	c.do("POST", "/api/auth/resend-verification", nil, 204)
	newer := waitForEmail(t, "sailor@example.test")
	c.do("POST", "/api/auth/verify", map[string]string{"token": linkToken(t, e)}, 400)

	// The link works logged out too (e.g. opened on a phone), and only once.
	anon := &client{t: t, router: c.router}
	got := anon.do("POST", "/api/auth/verify", map[string]string{"token": linkToken(t, newer)}, 200)
	if got["user"].(map[string]any)["email_verified"] != true {
		t.Fatalf("verify = %v", got)
	}
	anon.do("POST", "/api/auth/verify", map[string]string{"token": linkToken(t, newer)}, 400)
	anon.do("POST", "/api/auth/verify", map[string]string{"token": "made-up"}, 400)

	if c.do("GET", "/api/me", nil, 200)["user"].(map[string]any)["email_verified"] != true {
		t.Fatal("me should say verified")
	}
	c.do("POST", "/api/forum/threads", map[string]string{"category": "grammar", "title": "Hello there", "body": "x"}, 201)
	c.do("POST", "/api/auth/resend-verification", nil, 200) // already confirmed: no email
}

func TestResendIsRateLimited(t *testing.T) {
	c, _ := setup(t)
	c.do("POST", "/api/auth/signup", sailor, 201)
	for i := 0; i < 3; i++ {
		c.do("POST", "/api/auth/resend-verification", nil, 204)
	}
	c.do("POST", "/api/auth/resend-verification", nil, 429)
}

func TestPasswordReset(t *testing.T) {
	c, _ := setup(t)
	c.do("POST", "/api/auth/signup", sailor, 201)
	waitForEmail(t, "sailor@example.test") // confirmation email

	// Same answer for known and unknown emails; only the real account gets an email.
	stranger := &client{t: t, router: c.router}
	a := stranger.do("POST", "/api/auth/forgot", map[string]string{"email": "nobody@example.test"}, 200)
	b := stranger.do("POST", "/api/auth/forgot", map[string]string{"email": "SAILOR@example.test"}, 200)
	if a["message"] != b["message"] {
		t.Fatal("forgot must not reveal whether an account exists")
	}
	reset := waitForEmail(t, "sailor@example.test")
	if !strings.Contains(reset.Text, "/reset-password?token=") {
		t.Fatalf("reset email = %s", reset.Text)
	}
	token := linkToken(t, reset)

	stranger.do("POST", "/api/auth/reset", map[string]string{"token": token, "password": "short"}, 400)
	out := stranger.do("POST", "/api/auth/reset", map[string]string{"token": token, "password": "brand-new-pass"}, 200)
	if out["user"].(map[string]any)["email_verified"] != true {
		t.Fatalf("reset should confirm the email: %v", out)
	}
	stranger.do("GET", "/api/progress", nil, 200) // logged in by the reset
	stranger.do("POST", "/api/auth/reset", map[string]string{"token": token, "password": "another-pass"}, 400)

	// The old session is signed out, the old password is dead, the new one works.
	c.do("GET", "/api/progress", nil, 401)
	c.do("POST", "/api/auth/login", map[string]string{"email": "sailor@example.test", "password": sailor["password"]}, 401)
	c.do("POST", "/api/auth/login", map[string]string{"email": "sailor@example.test", "password": "brand-new-pass"}, 200)
}

func TestResendMailer(t *testing.T) {
	var got map[string]any
	var auth string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		auth = r.Header.Get("Authorization")
		json.NewDecoder(r.Body).Decode(&got)
		if r.URL.Path != "/emails" {
			w.WriteHeader(404)
			return
		}
		w.Write([]byte(`{"id":"abc"}`))
	}))
	defer srv.Close()
	m := newResendMailer("re_test", "Odyssey <hi@odyssey.example>")
	m.base = srv.URL
	if err := m.Send(Email{To: "a@example.test", Subject: "Hi", Text: "t", HTML: "<p>h</p>"}); err != nil {
		t.Fatal(err)
	}
	if auth != "Bearer re_test" || got["from"] != "Odyssey <hi@odyssey.example>" || got["subject"] != "Hi" || got["to"].([]any)[0] != "a@example.test" {
		t.Fatalf("auth=%q body=%v", auth, got)
	}
	m.base = srv.URL + "/broken"
	if err := m.Send(Email{To: "a@example.test"}); err == nil {
		t.Fatal("want an error when Resend refuses")
	}
}
