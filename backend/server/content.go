package server

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"net/http"
	"regexp"
	"strings"
	"time"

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
// Both path parts are whitelisted, so nothing outside the content folder can be reached.
func (s *Server) moduleContent(c *gin.Context) {
	mod, file := c.Param("module"), c.Param("file")
	if !moduleID.MatchString(mod) || !contentFile.MatchString(file) {
		errorJSON(c, http.StatusNotFound, "not found")
		return
	}
	s.serveContent(c, "module-"+mod+"/"+file, "private, no-cache", "not found")
}

// dictionary serves the generated word list (every vocab word with its meaning and origin).
// It is public: looking up a word shouldn't need an account.
func (s *Server) dictionary(c *gin.Context) {
	s.serveContent(c, "dictionary.json", "public, no-cache", "The dictionary hasn't been built yet. Run ruby tools/build_content.rb.")
}

// serveContent sends one JSON file from the lesson data, with an ETag so browsers can revalidate cheaply.
func (s *Server) serveContent(c *gin.Context, name, cacheControl, notFound string) {
	// ?lang=pt (or the X-Lang header) picks the Portuguese copy; English is the fallback.
	lang := c.Query("lang")
	if lang == "" {
		lang = langOf(c)
	}
	var data []byte
	var err error
	if lang == "pt" {
		data, err = fs.ReadFile(s.content, "pt/"+name)
	}
	if lang != "pt" || err != nil {
		data, err = fs.ReadFile(s.content, name)
	}
	c.Header("Vary", "X-Lang")
	if err != nil {
		errorJSON(c, http.StatusNotFound, notFound)
		return
	}
	sum := sha256.Sum256(data)
	c.Header("ETag", `"`+hex.EncodeToString(sum[:8])+`"`)
	c.Header("Cache-Control", cacheControl)
	c.Header("Content-Type", "application/json; charset=utf-8")
	http.ServeContent(c.Writer, c.Request, name, time.Time{}, bytes.NewReader(data))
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
