package server

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"creativeodyssey/db"
)

var (
	moduleID    = regexp.MustCompile(`^[0-9]{1,2}$`)
	contentFile = regexp.MustCompile(`^(module|test|lesson-[0-9]{1,2})\.json$`)
)

// moduleContent serves generated lesson data to logged-in users only.
// Both path parts are whitelisted, so nothing outside ContentDir can be reached.
func (s *Server) moduleContent(c *gin.Context) {
	mod, file := c.Param("module"), c.Param("file")
	if !moduleID.MatchString(mod) || !contentFile.MatchString(file) {
		errorJSON(c, http.StatusNotFound, "not found")
		return
	}
	path := filepath.Join(s.cfg.ContentDir, "module-"+mod, file)
	if _, err := os.Stat(path); err != nil {
		errorJSON(c, http.StatusNotFound, "not found")
		return
	}
	c.Header("Cache-Control", "private, no-cache")
	c.Header("Content-Type", "application/json; charset=utf-8")
	c.File(path)
}

// dictionary serves the generated word list (every vocab word with its meaning and origin).
// It is public: looking up a word shouldn't need an account.
func (s *Server) dictionary(c *gin.Context) {
	path := filepath.Join(s.cfg.ContentDir, "dictionary.json")
	if _, err := os.Stat(path); err != nil {
		errorJSON(c, http.StatusNotFound, "The dictionary hasn't been built yet. Run ruby tools/build_content.rb.")
		return
	}
	c.Header("Cache-Control", "public, no-cache")
	c.Header("Content-Type", "application/json; charset=utf-8")
	c.File(path)
}

const maxProgressBytes = 256 << 10

func (s *Server) getProgress(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	var p db.Progress
	err := s.db.First(&p, "user_id = ?", user.ID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		c.JSON(http.StatusOK, gin.H{"progress": gin.H{}})
		return
	}
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"progress": json.RawMessage(p.Data), "updated_at": p.UpdatedAt})
}

// putProgress replaces the learner's whole progress blob.
func (s *Server) putProgress(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	body, err := io.ReadAll(http.MaxBytesReader(c.Writer, c.Request.Body, maxProgressBytes))
	if err != nil {
		errorJSON(c, http.StatusRequestEntityTooLarge, "progress is too large")
		return
	}
	var req struct {
		Progress json.RawMessage `json:"progress"`
	}
	if err := json.Unmarshal(body, &req); err != nil || !strings.HasPrefix(strings.TrimSpace(string(req.Progress)), "{") {
		errorJSON(c, http.StatusBadRequest, `body must be {"progress": {...}}`)
		return
	}
	p := db.Progress{UserID: user.ID, Data: string(req.Progress)}
	err = s.db.Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "user_id"}},
		DoUpdates: clause.AssignmentColumns([]string{"data", "updated_at"}),
	}).Create(&p).Error
	if err != nil {
		serverError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}
