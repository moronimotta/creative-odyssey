package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"creativeodyssey/config"
)

// fakeStripe stands in for api.stripe.com and records what it was sent.
func fakeStripe(t *testing.T) (*httptest.Server, *[]*http.Request, *[]string) {
	var reqs []*http.Request
	var bodies []string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = r.ParseForm()
		reqs = append(reqs, r)
		bodies = append(bodies, r.PostForm.Encode())
		if r.Header.Get("Authorization") != "Bearer sk_test_fake" {
			w.WriteHeader(401)
			w.Write([]byte(`{"error":{"message":"bad key"}}`))
			return
		}
		switch {
		case r.Method == "POST" && r.URL.Path == "/v1/checkout/sessions":
			json.NewEncoder(w).Encode(map[string]string{"id": "cs_test_abcdefghij123", "url": "https://checkout.stripe.com/c/pay/cs_test_abcdefghij123"})
		case r.Method == "GET" && r.URL.Path == "/v1/checkout/sessions/cs_test_abcdefghij123":
			w.Write([]byte(`{"amount_total":1000,"currency":"usd","payment_status":"paid"}`))
		default:
			w.WriteHeader(404)
			w.Write([]byte(`{"error":{"message":"no such session"}}`))
		}
	}))
	t.Cleanup(srv.Close)
	return srv, &reqs, &bodies
}

func TestDonationsOffWithoutKey(t *testing.T) {
	c, _ := setup(t)
	if out := c.do("GET", "/api/donate", nil, 200); out["enabled"] != false {
		t.Fatalf("status = %v", out)
	}
	c.do("POST", "/api/donate", map[string]int{"amount_cents": 500}, 503)
}

func TestDonationCheckout(t *testing.T) {
	stripe, reqs, bodies := fakeStripe(t)
	c, _ := setup(t, func(cfg *config.Config) {
		cfg.StripeSecretKey = "sk_test_fake"
		cfg.StripeAPIBase = stripe.URL
		cfg.PublicURL = "https://odyssey.example"
	})
	if out := c.do("GET", "/api/donate", nil, 200); out["enabled"] != true || out["test_mode"] != true {
		t.Fatalf("status = %v", out)
	}
	// Amount limits are checked here, before Stripe is called.
	c.do("POST", "/api/donate", map[string]int{"amount_cents": 50}, 400)
	c.do("POST", "/api/donate", map[string]int{"amount_cents": 100001}, 400)
	if len(*reqs) != 0 {
		t.Fatal("invalid amounts must not reach Stripe")
	}

	out := c.do("POST", "/api/donate", map[string]int{"amount_cents": 1000}, 200)
	if out["url"] != "https://checkout.stripe.com/c/pay/cs_test_abcdefghij123" {
		t.Fatalf("donate = %v", out)
	}
	sent := (*bodies)[0]
	for _, want := range []string{"unit_amount%5D=1000", "currency%5D=usd", "mode=payment", "submit_type=donate",
		"success_url=https%3A%2F%2Fodyssey.example%2Fsupport%2Fthanks%3Fsession_id%3D%7BCHECKOUT_SESSION_ID%7D"} {
		if !strings.Contains(sent, want) {
			t.Fatalf("stripe request missing %q: %s", want, sent)
		}
	}
	if (*reqs)[0].Header.Get("Idempotency-Key") == "" {
		t.Fatal("missing idempotency key")
	}

	// Thank-you page lookup.
	got := c.do("GET", "/api/donate/session/cs_test_abcdefghij123", nil, 200)
	if got["amount_cents"] != float64(1000) || got["paid"] != true {
		t.Fatalf("session = %v", got)
	}
	c.do("GET", "/api/donate/session/cs_test_unknown12345", nil, 404)
	c.do("GET", "/api/donate/session/..%2F..%2Fv1%2Fcustomers", nil, 404)
}

func TestDonationStripeDown(t *testing.T) {
	c, _ := setup(t, func(cfg *config.Config) {
		cfg.StripeSecretKey = "sk_test_wrong"
		stripe, _, _ := fakeStripe(t)
		cfg.StripeAPIBase = stripe.URL
	})
	out := c.do("POST", "/api/donate", map[string]int{"amount_cents": 500}, 502)
	if strings.Contains(out["error"].(string), "bad key") {
		t.Fatal("Stripe's error details must not be shown to visitors")
	}
}
