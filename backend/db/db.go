package db

import (
	"fmt"
	"log"
	"os"
	"time"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

type User struct {
	ID           uint      `gorm:"primaryKey"`
	Name         string    `gorm:"not null"`
	Email        string    `gorm:"uniqueIndex;not null"`
	PasswordHash string    `gorm:"not null"`
	CreatedAt    time.Time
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

// Connect opens (or creates) the SQLite file and migrates the schema.
// Pure Go driver, so no cgo is needed.
func Connect(path string) (*gorm.DB, error) {
	dsn := path + "?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)"
	gdb, err := gorm.Open(sqlite.Open(dsn), &gorm.Config{Logger: logger.New(log.New(os.Stdout, "\r\n", log.LstdFlags), logger.Config{
		SlowThreshold: 200 * time.Millisecond, LogLevel: logger.Warn, IgnoreRecordNotFoundError: true,
	})})
	if err != nil {
		return nil, fmt.Errorf("open %s: %w", path, err)
	}
	if err := gdb.AutoMigrate(&User{}, &Session{}, &Progress{}); err != nil {
		return nil, fmt.Errorf("migrate: %w", err)
	}
	return gdb, nil
}
