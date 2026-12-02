package server

import (
	"bytes"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"html"
	"io"
	"log"
	"net/http"
	"time"

	"gorm.io/gorm"

	"creativeodyssey/db"
)

// Email is one message to one person.
type Email struct {
	To, Subject, Text, HTML string
}

// Mailer sends emails. resendMailer is the real one; logMailer prints instead (local development).
type Mailer interface {
	Send(e Email) error
}

type logMailer struct{}

func (logMailer) Send(e Email) error {
	log.Printf("EMAIL (not sent: RESEND_API_KEY is not set)\n  To: %s\n  Subject: %s\n%s", e.To, e.Subject, e.Text)
	return nil
}

type resendMailer struct {
	key, from, base string
	http            *http.Client
}

func newResendMailer(key, from string) *resendMailer {
	return &resendMailer{key: key, from: from, base: "https://api.resend.com", http: &http.Client{Timeout: 15 * time.Second}}
}

func (m *resendMailer) Send(e Email) error {
	body, _ := json.Marshal(map[string]any{"from": m.from, "to": []string{e.To}, "subject": e.Subject, "text": e.Text, "html": e.HTML})
	req, err := http.NewRequest(http.MethodPost, m.base+"/emails", bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+m.key)
	req.Header.Set("Content-Type", "application/json")
	res, err := m.http.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		msg, _ := io.ReadAll(io.LimitReader(res.Body, 2000))
		return fmt.Errorf("resend: %d %s", res.StatusCode, msg)
	}
	return nil
}

// send delivers an email before the request finishes. (Not in a background goroutine: on serverless
// hosts like Vercel the function can be frozen as soon as the response is sent.) Failures are logged,
// not shown, so a mail outage never blocks signing up.
func (s *Server) send(e Email) {
	if err := s.mailer.Send(e); err != nil {
		log.Printf("ERROR email to %s (%q): %v", e.To, e.Subject, err)
	}
}

const (
	purposeVerify = "verify"
	purposeReset  = "reset"
	verifyTTL     = 48 * time.Hour
	resetTTL      = time.Hour
)

// newEmailToken stores a fresh one-time token and returns the raw value for the link.
// Older tokens for the same purpose stop working.
func newEmailToken(tx *gorm.DB, userID uint, purpose string, ttl time.Duration) (string, error) {
	raw := make([]byte, 32)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	token := base64.RawURLEncoding.EncodeToString(raw)
	if err := tx.Where("user_id = ? AND purpose = ?", userID, purpose).Delete(&db.EmailToken{}).Error; err != nil {
		return "", err
	}
	t := db.EmailToken{TokenHash: hashToken(token), UserID: userID, Purpose: purpose, ExpiresAt: time.Now().Add(ttl)}
	return token, tx.Create(&t).Error
}

// useEmailToken checks a token and deletes it (one use only). Returns the user it belongs to.
func useEmailToken(tx *gorm.DB, token, purpose string) (db.User, bool) {
	var t db.EmailToken
	if token == "" || len(token) > 100 {
		return db.User{}, false
	}
	err := tx.Preload("User").Where("token_hash = ? AND purpose = ?", hashToken(token), purpose).First(&t).Error
	if err != nil {
		return db.User{}, false
	}
	tx.Delete(&t)
	if time.Now().After(t.ExpiresAt) {
		return db.User{}, false
	}
	return t.User, true
}

func firstName(name string) string {
	for i, r := range name {
		if r == ' ' {
			return name[:i]
		}
	}
	return name
}

// emailLayout wraps a message in a simple, email-client-safe HTML page.
func emailLayout(heading, intro, button, link, outro, pasteLabel string) string {
	e := html.EscapeString
	return `<!doctype html><html><body style="margin:0;background:#f5ecd7;font-family:Georgia,serif;color:#2a1d15">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#fffaf0;border:2px solid #c8a04a;border-radius:12px" cellpadding="0" cellspacing="0">
<tr><td style="background:#4a1329;color:#f5ecd7;padding:18px 24px;border-radius:10px 10px 0 0;font-size:18px;letter-spacing:2px">A CREATIVE ODYSSEY</td></tr>
<tr><td style="padding:28px 24px;font-size:17px;line-height:1.5">
<h1 style="font-size:22px;margin:0 0 12px">` + e(heading) + `</h1>
<p style="margin:0 0 20px">` + e(intro) + `</p>
<p style="margin:0 0 24px"><a href="` + e(link) + `" style="background:#b4532a;color:#fffaf0;text-decoration:none;padding:12px 22px;border-radius:999px;display:inline-block">` + e(button) + `</a></p>
<p style="margin:0 0 8px;font-size:14px;color:#5a4a3c">` + e(pasteLabel) + `<br><a href="` + e(link) + `" style="color:#4a1329;word-break:break-all">` + e(link) + `</a></p>
<p style="margin:16px 0 0;font-size:14px;color:#5a4a3c">` + e(outro) + `</p>
</td></tr></table></td></tr></table></body></html>`
}

// Email wording in each language. %s is the person's first name.
type emailCopy struct {
	subject, greeting, intro, button, linkLabel, outro string
}

var verifyCopy = map[string]emailCopy{
	"en": {
		subject:   "Confirm your email for A Creative Odyssey",
		greeting:  "Χαῖρε, %s!",
		intro:     "Thanks for joining A Creative Odyssey. Please confirm this is your email address, so you can take part in the Agora and get back into your account if you forget your password.",
		button:    "Confirm my email",
		linkLabel: "Confirm your email",
		outro:     "The link works for 48 hours. If you didn't create an account, you can ignore this email.",
	},
	"pt": {
		subject:   "Confirme seu e-mail na A Creative Odyssey",
		greeting:  "Χαῖρε, %s!",
		intro:     "Obrigado por entrar na A Creative Odyssey. Confirme que este é o seu endereço de e-mail, para poder participar da Ágora e recuperar sua conta se esquecer a senha.",
		button:    "Confirmar meu e-mail",
		linkLabel: "Confirme seu e-mail",
		outro:     "O link vale por 48 horas. Se você não criou uma conta, pode ignorar este e-mail.",
	},
}

var resetCopy = map[string]emailCopy{
	"en": {
		subject:   "Reset your password for A Creative Odyssey",
		greeting:  "Χαῖρε, %s,",
		intro:     "Someone (hopefully you) asked to reset the password for your A Creative Odyssey account. Use the link below to choose a new one.",
		button:    "Choose a new password",
		linkLabel: "Reset your password",
		outro:     "The link works for 1 hour. If you didn't ask for this, ignore this email: your password stays the same.",
	},
	"pt": {
		subject:   "Redefina sua senha na A Creative Odyssey",
		greeting:  "Χαῖρε, %s,",
		intro:     "Alguém (esperamos que você) pediu para redefinir a senha da sua conta na A Creative Odyssey. Use o link abaixo para escolher uma nova.",
		button:    "Escolher uma nova senha",
		linkLabel: "Redefina sua senha",
		outro:     "O link vale por 1 hora. Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.",
	},
}

var pasteLinkLabel = map[string]string{
	"en": "Or paste this link into your browser:",
	"pt": "Ou cole este link no seu navegador:",
}

func (s *Server) sendCopy(u db.User, lang string, copies map[string]emailCopy, link string) {
	cp, ok := copies[lang]
	if !ok {
		lang, cp = "en", copies["en"]
	}
	greeting := fmt.Sprintf(cp.greeting, firstName(u.Name))
	s.send(Email{
		To:      u.Email,
		Subject: cp.subject,
		Text:    fmt.Sprintf("%s\n\n%s\n\n%s: %s\n\n%s\n", greeting, cp.intro, cp.linkLabel, link, cp.outro),
		HTML:    emailLayout(greeting, cp.intro, cp.button, link, cp.outro, pasteLinkLabel[lang]),
	})
}

// sendVerification emails a confirmation link, in the language the person is using the site in.
func (s *Server) sendVerification(tx *gorm.DB, u db.User, lang string) error {
	token, err := newEmailToken(tx, u.ID, purposeVerify, verifyTTL)
	if err != nil {
		return err
	}
	s.sendCopy(u, lang, verifyCopy, s.cfg.PublicURL+"/verify-email?token="+token)
	return nil
}

func (s *Server) sendPasswordReset(tx *gorm.DB, u db.User, lang string) error {
	token, err := newEmailToken(tx, u.ID, purposeReset, resetTTL)
	if err != nil {
		return err
	}
	s.sendCopy(u, lang, resetCopy, s.cfg.PublicURL+"/reset-password?token="+token)
	return nil
}
