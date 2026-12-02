package server

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// Donations go through Stripe Checkout: the browser is sent to Stripe's own page to pay,
// so card details never touch this server. All the server does is create the session.

const (
	minDonationCents = 100    // $1
	maxDonationCents = 100000 // $1,000
)

var stripeHTTP = &http.Client{Timeout: 20 * time.Second}

var checkoutSessionID = regexp.MustCompile(`^cs_(test|live)_[A-Za-z0-9]{10,200}$`)

// GET /api/donate: is the donation form switched on?
func (s *Server) donateStatus(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"enabled":   s.cfg.StripeSecretKey != "",
		"test_mode": strings.Contains(s.cfg.StripeSecretKey, "_test_"),
		"min_cents": minDonationCents,
		"max_cents": maxDonationCents,
		"currency":  "usd",
	})
}

// POST /api/donate {amount_cents}: creates a Stripe Checkout session and returns its URL.
// Open to everyone (no account needed), rate-limited per IP.
func (s *Server) createDonation(c *gin.Context) {
	if s.cfg.StripeSecretKey == "" {
		errorJSON(c, http.StatusServiceUnavailable, "Donations aren't set up yet. Thank you for wanting to help!")
		return
	}
	if !s.limiter.allow("donate:" + c.ClientIP()) {
		errorJSON(c, http.StatusTooManyRequests, "Too many attempts. Please wait a few minutes and try again.")
		return
	}
	var req struct {
		AmountCents int `json:"amount_cents"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		errorJSON(c, http.StatusBadRequest, "invalid request")
		return
	}
	if req.AmountCents < minDonationCents || req.AmountCents > maxDonationCents {
		errorJSON(c, http.StatusBadRequest, "Please choose an amount between $1 and $1,000.")
		return
	}

	form := url.Values{
		"mode":                                                 {"payment"},
		"submit_type":                                          {"donate"},
		"line_items[0][quantity]":                              {"1"},
		"line_items[0][price_data][currency]":                  {"usd"},
		"line_items[0][price_data][unit_amount]":               {strconv.Itoa(req.AmountCents)},
		"line_items[0][price_data][product_data][name]":        {"Donation to A Creative Odyssey"},
		"line_items[0][price_data][product_data][description]": {"Keeps the Greek lessons free for everyone. Thank you!"},
		"success_url":                                          {s.cfg.PublicURL + "/support/thanks?session_id={CHECKOUT_SESSION_ID}"},
		"cancel_url":                                           {s.cfg.PublicURL + "/support?canceled=1"},
	}
	if user, ok := s.currentUser(c); ok {
		form.Set("metadata[user_id]", strconv.FormatUint(uint64(user.ID), 10))
		form.Set("customer_email", user.Email)
	}

	var session struct {
		ID  string `json:"id"`
		URL string `json:"url"`
	}
	if err := s.stripe(http.MethodPost, "/v1/checkout/sessions", form, &session); err != nil || session.URL == "" {
		// Stripe's reason is in err (e.g. a bad key, a missing permission on a restricted key,
		// or a return URL it refuses). Visitors only see the friendly message below.
		log.Printf("ERROR stripe checkout (return URL %s): %v", s.cfg.PublicURL, err)
		errorJSON(c, http.StatusBadGateway, "We couldn't reach the payment page just now. Please try again in a moment.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"url": session.URL})
}

// GET /api/donate/session/:id: what the thank-you page shows ("Thank you for your $10 gift").
func (s *Server) donationSession(c *gin.Context) {
	id := c.Param("id")
	if s.cfg.StripeSecretKey == "" || !checkoutSessionID.MatchString(id) {
		errorJSON(c, http.StatusNotFound, "not found")
		return
	}
	var session struct {
		AmountTotal   int    `json:"amount_total"`
		Currency      string `json:"currency"`
		PaymentStatus string `json:"payment_status"`
	}
	if err := s.stripe(http.MethodGet, "/v1/checkout/sessions/"+id, nil, &session); err != nil {
		errorJSON(c, http.StatusNotFound, "not found")
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"amount_cents": session.AmountTotal,
		"currency":     session.Currency,
		"paid":         session.PaymentStatus == "paid",
	})
}

// stripe calls the Stripe REST API with the secret key and decodes the JSON answer into out.
func (s *Server) stripe(method, path string, form url.Values, out any) error {
	var body io.Reader
	if form != nil {
		body = strings.NewReader(form.Encode())
	}
	req, err := http.NewRequest(method, s.cfg.StripeAPIBase+path, body)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+s.cfg.StripeSecretKey)
	if form != nil {
		req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
		key := make([]byte, 16)
		_, _ = rand.Read(key)
		req.Header.Set("Idempotency-Key", hex.EncodeToString(key))
	}
	res, err := stripeHTTP.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	data, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if err != nil {
		return err
	}
	if res.StatusCode >= 300 {
		var e struct {
			Error struct {
				Message string `json:"message"`
			} `json:"error"`
		}
		_ = json.Unmarshal(data, &e)
		return fmt.Errorf("stripe %s %s: %d %s", method, path, res.StatusCode, e.Error.Message)
	}
	if err := json.Unmarshal(data, out); err != nil {
		return errors.New("stripe: unreadable response")
	}
	return nil
}
