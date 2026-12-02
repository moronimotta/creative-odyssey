package db

import (
	"fmt"
	"log"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/glebarez/sqlite"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

type User struct {
	ID           uint   `gorm:"primaryKey"`
	Name         string `gorm:"not null"`
	Email        string `gorm:"uniqueIndex;not null"`
	PasswordHash string `gorm:"not null"`
	// IsAdmin can only be set from the command line (go run . admin grant EMAIL), never through the API.
	IsAdmin bool `gorm:"not null;default:false"`
	// EmailVerifiedAt is set once the user clicks the link in the confirmation email.
	EmailVerifiedAt *time.Time
	CreatedAt       time.Time
}

// Session is a login. The cookie holds a random token; only its SHA-256 is stored,
// so a leaked database can't be used to log in.
type Session struct {
	TokenHash string    `gorm:"primaryKey"`
	UserID    uint      `gorm:"index;not null"`
	User      User      `gorm:"constraint:OnDelete:CASCADE"`
	ExpiresAt time.Time `gorm:"index;not null"`
	CreatedAt time.Time
}

// Progress is the learner's progress blob (flashcards seen, exercise scores, …),
// stored as JSON exactly as the front end shapes it.
type Progress struct {
	UserID    uint   `gorm:"primaryKey"`
	User      User   `gorm:"constraint:OnDelete:CASCADE"`
	Data      string `gorm:"not null"`
	UpdatedAt time.Time
}

// EmailToken is a one-time link sent by email: confirm an address ("verify") or reset a password ("reset").
// Like sessions, only the SHA-256 of the token is stored.
type EmailToken struct {
	TokenHash string    `gorm:"primaryKey"`
	UserID    uint      `gorm:"index;not null"`
	User      User      `gorm:"constraint:OnDelete:CASCADE"`
	Purpose   string    `gorm:"size:10;index;not null"`
	ExpiresAt time.Time `gorm:"not null"`
	CreatedAt time.Time
}

// Thread is a forum discussion: the opening post plus counters for the thread list.
type Thread struct {
	ID             uint       `gorm:"primaryKey"`
	Category       string     `gorm:"index;not null"`
	Title          string     `gorm:"not null"`
	Body           string     `gorm:"not null"`
	UserID         uint       `gorm:"index;not null"`
	User           User       `gorm:"constraint:OnDelete:CASCADE"`
	Pinned         bool       `gorm:"not null;default:false"`
	ReplyCount     int        `gorm:"not null;default:0"`
	Views          int        `gorm:"not null;default:0"`
	Libations      int        `gorm:"not null;default:0"` // likes
	LastActivityAt time.Time  `gorm:"index;not null"`
	EditedAt       *time.Time // set when the author edits the post
	CreatedAt      time.Time
}

type Reply struct {
	ID        uint   `gorm:"primaryKey"`
	ThreadID  uint   `gorm:"index;not null"`
	Thread    Thread `gorm:"constraint:OnDelete:CASCADE"`
	UserID    uint   `gorm:"index;not null"`
	User      User   `gorm:"constraint:OnDelete:CASCADE"`
	Body      string `gorm:"not null"`
	Libations int    `gorm:"not null;default:0"`
	EditedAt  *time.Time
	CreatedAt time.Time
}

// Libation is one user's "like" on a thread (Kind "t") or a reply (Kind "r").
type Libation struct {
	UserID uint   `gorm:"primaryKey"`
	Kind   string `gorm:"primaryKey;size:1"`
	PostID uint   `gorm:"primaryKey;index"`
}

// RateHit counts attempts per key (e.g. "login:1.2.3.4") in a fixed time window. Kept in the
// database, not memory, so limits hold when the host runs many short-lived server processes (Vercel).
type RateHit struct {
	Bucket      string    `gorm:"primaryKey;size:200"`
	WindowStart int64     `gorm:"primaryKey;autoIncrement:false"`
	Hits        int       `gorm:"not null"`
	ExpiresAt   time.Time `gorm:"index;not null"`
}

// Connect opens the database and brings the tables up to date. target is either a Postgres URL
// (postgres://… or postgresql://…, e.g. Neon) or a SQLite file path (local development, tests).
func Connect(target string) (*gorm.DB, error) {
	gdb, err := Open(target)
	if err != nil {
		return nil, err
	}
	if err := Migrate(gdb); err != nil {
		return nil, err
	}
	return gdb, nil
}

// Open connects without touching the tables. For Postgres it doesn't even contact the server
// until the first query, so a cold start can begin serving at once (Neon may take seconds to wake).
func Open(target string) (*gorm.DB, error) {
	cfg := &gorm.Config{DisableAutomaticPing: true, Logger: logger.New(log.New(os.Stdout, "\r\n", log.LstdFlags), logger.Config{
		SlowThreshold: 500 * time.Millisecond, LogLevel: logger.Warn, IgnoreRecordNotFoundError: true,
	})}
	var gdb *gorm.DB
	var err error
	if IsPostgres(target) {
		// Simple protocol: no server-side prepared statements, so Neon's pooled (pgbouncer) URL works too.
		gdb, err = gorm.Open(postgres.New(postgres.Config{DSN: target, PreferSimpleProtocol: true}), cfg)
		if err != nil {
			return nil, fmt.Errorf("connect to Postgres at %s: %w", redact(target), err)
		}
		sqlDB, err := gdb.DB()
		if err != nil {
			return nil, err
		}
		sqlDB.SetMaxOpenConns(10)
		sqlDB.SetMaxIdleConns(5)
		sqlDB.SetConnMaxIdleTime(5 * time.Minute) // let Neon scale to zero when idle
	} else {
		// Pure-Go SQLite driver, so no cgo is needed.
		dsn := target + "?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)"
		gdb, err = gorm.Open(sqlite.Open(dsn), cfg)
		if err != nil {
			return nil, fmt.Errorf("open %s: %w", target, err)
		}
	}
	return gdb, nil
}

// Migrate creates missing tables and columns (it never drops anything).
func Migrate(gdb *gorm.DB) error {
	// Accounts made before email confirmation existed are treated as confirmed (grandfathered).
	grandfather := gdb.Migrator().HasTable(&User{}) && !gdb.Migrator().HasColumn(&User{}, "EmailVerifiedAt")
	if err := gdb.AutoMigrate(&User{}, &Session{}, &Progress{}, &Thread{}, &Reply{}, &Libation{}, &EmailToken{}, &RateHit{}); err != nil {
		return fmt.Errorf("migrate: %w", err)
	}
	if grandfather {
		if err := gdb.Exec("UPDATE users SET email_verified_at = created_at WHERE email_verified_at IS NULL").Error; err != nil {
			return fmt.Errorf("migrate: %w", err)
		}
	}
	return nil
}

// IsPostgres reports whether target is a Postgres connection URL rather than a SQLite file.
func IsPostgres(target string) bool {
	return strings.HasPrefix(target, "postgres://") || strings.HasPrefix(target, "postgresql://")
}

// redact hides the password in a connection URL, for logs and error messages.
func redact(target string) string {
	u, err := url.Parse(target)
	if err != nil {
		return "(unparseable URL)"
	}
	return u.Host + u.Path
}
