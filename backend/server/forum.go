package server

import (
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"creativeodyssey/db"
)

// The Agora: anyone can read; posting, replying and libations (likes) need an account.

type category struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Color string `json:"color"`
	Count int64  `json:"count"`
}

// Categories are fixed in code; threads store the id.
var categories = []category{
	{ID: "grammar", Name: "Grammar questions", Color: "#4a1329"},
	{ID: "translation", Name: "Translation help", Color: "#16304f"},
	{ID: "module-1", Name: "Module 1: The Cyclops", Color: "#b4532a"},
	{ID: "pronunciation", Name: "Pronunciation & metre", Color: "#66703a"},
	{ID: "symposium", Name: "The Symposium (off-topic)", Color: "#c8a04a"},
}

func validCategory(id string) bool {
	for _, c := range categories {
		if c.ID == id {
			return true
		}
	}
	return false
}

const (
	threadsPerPage = 20
	maxTitle       = 150
	maxBody        = 10000
)

type authorJSON struct {
	ID      uint   `json:"id"`
	Name    string `json:"name"`
	IsAdmin bool   `json:"is_admin,omitempty"`
}

func authorOf(u db.User) authorJSON { return authorJSON{ID: u.ID, Name: u.Name, IsAdmin: u.IsAdmin} }

type threadJSON struct {
	ID             uint       `json:"id"`
	Category       string     `json:"category"`
	Title          string     `json:"title"`
	Excerpt        string     `json:"excerpt,omitempty"`
	Body           string     `json:"body,omitempty"`
	Author         authorJSON `json:"author"`
	Pinned         bool       `json:"pinned"`
	ReplyCount     int        `json:"reply_count"`
	Views          int        `json:"views"`
	Libations      int        `json:"libations"`
	Liked          bool       `json:"liked"`
	Mine           bool       `json:"mine"`
	CreatedAt      time.Time  `json:"created_at"`
	EditedAt       *time.Time `json:"edited_at,omitempty"`
	LastActivityAt time.Time  `json:"last_activity_at"`
}

type replyJSON struct {
	ID        uint       `json:"id"`
	Body      string     `json:"body"`
	Author    authorJSON `json:"author"`
	Libations int        `json:"libations"`
	Liked     bool       `json:"liked"`
	Mine      bool       `json:"mine"`
	CreatedAt time.Time  `json:"created_at"`
	EditedAt  *time.Time `json:"edited_at,omitempty"`
}

func excerpt(s string, n int) string {
	s = strings.Join(strings.Fields(s), " ")
	if utf8.RuneCountInString(s) <= n {
		return s
	}
	r := []rune(s)[:n]
	return strings.TrimRight(string(r), " ,.;") + "…"
}

func threadOut(t db.Thread, viewer uint) threadJSON {
	return threadJSON{
		ID: t.ID, Category: t.Category, Title: t.Title,
		Author: authorOf(t.User),
		Pinned: t.Pinned, ReplyCount: t.ReplyCount, Views: t.Views, Libations: t.Libations,
		Mine: viewer != 0 && viewer == t.UserID, CreatedAt: t.CreatedAt, EditedAt: t.EditedAt, LastActivityAt: t.LastActivityAt,
	}
}

func viewerID(s *Server, c *gin.Context) uint {
	if u, ok := s.currentUser(c); ok {
		return u.ID
	}
	return 0
}

// GET /api/forum/categories
func (s *Server) forumCategories(c *gin.Context) {
	type row struct {
		Category string
		N        int64
	}
	var rows []row
	if err := s.db.Model(&db.Thread{}).Select("category, count(*) as n").Group("category").Scan(&rows).Error; err != nil {
		serverError(c, err)
		return
	}
	counts := map[string]int64{}
	var total int64
	for _, r := range rows {
		counts[r.Category] = r.N
		total += r.N
	}
	out := make([]category, len(categories))
	for i, cat := range categories {
		cat.Count = counts[cat.ID]
		out[i] = cat
	}
	c.JSON(http.StatusOK, gin.H{"categories": out, "total": total})
}

// GET /api/forum/threads?category=&q=&sort=latest|top|unanswered&page=
func (s *Server) listThreads(c *gin.Context) {
	q := s.db.Model(&db.Thread{})
	if cat := c.Query("category"); cat != "" {
		if !validCategory(cat) {
			errorJSON(c, http.StatusBadRequest, "unknown category")
			return
		}
		q = q.Where("category = ?", cat)
	}
	if term := strings.TrimSpace(c.Query("q")); term != "" {
		if utf8.RuneCountInString(term) > 100 {
			term = string([]rune(term)[:100])
		}
		like := "%" + strings.NewReplacer(`\`, `\\`, "%", `\%`, "_", `\_`).Replace(term) + "%"
		// LOWER(…) LIKE LOWER(?) is case-insensitive on both SQLite and Postgres (Postgres LIKE alone isn't).
		q = q.Where(`(LOWER(title) LIKE LOWER(?) ESCAPE '\' OR LOWER(body) LIKE LOWER(?) ESCAPE '\')`, like, like)
	}
	switch c.DefaultQuery("sort", "latest") {
	case "top":
		q = q.Order("pinned DESC, libations DESC, reply_count DESC, last_activity_at DESC")
	case "unanswered":
		q = q.Where("reply_count = 0").Order("pinned DESC, created_at DESC")
	case "latest":
		q = q.Order("pinned DESC, last_activity_at DESC")
	default:
		errorJSON(c, http.StatusBadRequest, "sort must be latest, top or unanswered")
		return
	}

	var total int64
	if err := q.Session(&gorm.Session{}).Count(&total).Error; err != nil {
		serverError(c, err)
		return
	}
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pages := int((total + threadsPerPage - 1) / threadsPerPage)
	if pages < 1 {
		pages = 1
	}
	if page < 1 || page > pages {
		page = 1
	}

	var threads []db.Thread
	if err := q.Preload("User").Limit(threadsPerPage).Offset((page - 1) * threadsPerPage).Find(&threads).Error; err != nil {
		serverError(c, err)
		return
	}
	viewer := viewerID(s, c)
	liked := s.likedSet(viewer, "t", threadIDs(threads))
	out := make([]threadJSON, len(threads))
	for i, t := range threads {
		out[i] = threadOut(t, viewer)
		out[i].Excerpt = excerpt(t.Body, 160)
		out[i].Liked = liked[t.ID]
	}
	c.JSON(http.StatusOK, gin.H{"threads": out, "page": page, "pages": pages, "total": total})
}

func threadIDs(ts []db.Thread) []uint {
	ids := make([]uint, len(ts))
	for i, t := range ts {
		ids[i] = t.ID
	}
	return ids
}

// likedSet: which of these posts the viewer has poured a libation for.
func (s *Server) likedSet(viewer uint, kind string, ids []uint) map[uint]bool {
	out := map[uint]bool{}
	if viewer == 0 || len(ids) == 0 {
		return out
	}
	var mine []uint
	s.db.Model(&db.Libation{}).Where("user_id = ? AND kind = ? AND post_id IN ?", viewer, kind, ids).Pluck("post_id", &mine)
	for _, id := range mine {
		out[id] = true
	}
	return out
}

func (s *Server) findThread(c *gin.Context) (db.Thread, bool) {
	var t db.Thread
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err == nil {
		err = s.db.Preload("User").First(&t, id).Error
		if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
			serverError(c, err)
			return t, false
		}
	}
	if err != nil {
		errorJSON(c, http.StatusNotFound, "That thread doesn't exist (or was deleted).")
		return t, false
	}
	return t, true
}

// GET /api/forum/threads/:id: the thread and all its replies. Counts a view.
func (s *Server) getThread(c *gin.Context) {
	t, ok := s.findThread(c)
	if !ok {
		return
	}
	s.db.Model(&db.Thread{}).Where("id = ?", t.ID).UpdateColumn("views", gorm.Expr("views + 1"))
	t.Views++

	var replies []db.Reply
	if err := s.db.Preload("User").Where("thread_id = ?", t.ID).Order("created_at, id").Find(&replies).Error; err != nil {
		serverError(c, err)
		return
	}
	viewer := viewerID(s, c)
	out := threadOut(t, viewer)
	out.Body = t.Body
	out.Liked = s.likedSet(viewer, "t", []uint{t.ID})[t.ID]

	ids := make([]uint, len(replies))
	for i, r := range replies {
		ids[i] = r.ID
	}
	liked := s.likedSet(viewer, "r", ids)
	rs := make([]replyJSON, len(replies))
	for i, r := range replies {
		rs[i] = replyJSON{
			ID: r.ID, Body: r.Body, Author: authorOf(r.User),
			Libations: r.Libations, Liked: liked[r.ID], Mine: viewer != 0 && viewer == r.UserID, CreatedAt: r.CreatedAt, EditedAt: r.EditedAt,
		}
	}
	c.JSON(http.StatusOK, gin.H{"thread": out, "replies": rs})
}

func cleanText(s string) string {
	s = strings.ReplaceAll(s, "\r\n", "\n")
	return strings.TrimSpace(s)
}

func (s *Server) allowPost(c *gin.Context, user db.User) bool {
	if !s.postLimiter.allow("post:" + strconv.FormatUint(uint64(user.ID), 10)) {
		errorJSON(c, http.StatusTooManyRequests, "You're posting very quickly. Please wait a few minutes.")
		return false
	}
	return true
}

// checkPost validates a cleaned title and body; it returns a message for the user, or "".
func checkPost(title, body string) string {
	if n := utf8.RuneCountInString(title); n < 5 || n > maxTitle {
		return "The title should be 5 to 150 characters."
	}
	if body == "" || utf8.RuneCountInString(body) > maxBody {
		return "Write something in the post (up to 10,000 characters)."
	}
	return ""
}

// POST /api/forum/threads {category, title, body}
func (s *Server) createThread(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	var req struct {
		Category string `json:"category"`
		Title    string `json:"title"`
		Body     string `json:"body"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		errorJSON(c, http.StatusBadRequest, "invalid request")
		return
	}
	req.Title = strings.Join(strings.Fields(req.Title), " ")
	req.Body = cleanText(req.Body)
	if !validCategory(req.Category) {
		errorJSON(c, http.StatusBadRequest, "Pick a category.")
		return
	}
	if msg := checkPost(req.Title, req.Body); msg != "" {
		errorJSON(c, http.StatusBadRequest, msg)
		return
	}
	if !s.allowPost(c, user) {
		return
	}
	t := db.Thread{Category: req.Category, Title: req.Title, Body: req.Body, UserID: user.ID, LastActivityAt: time.Now()}
	if err := s.db.Create(&t).Error; err != nil {
		serverError(c, err)
		return
	}
	t.User = user
	out := threadOut(t, user.ID)
	out.Body = t.Body
	c.JSON(http.StatusCreated, gin.H{"thread": out})
}

// POST /api/forum/threads/:id/replies {body}
func (s *Server) createReply(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	t, ok := s.findThread(c)
	if !ok {
		return
	}
	var req struct {
		Body string `json:"body"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		errorJSON(c, http.StatusBadRequest, "invalid request")
		return
	}
	req.Body = cleanText(req.Body)
	if req.Body == "" || utf8.RuneCountInString(req.Body) > maxBody {
		errorJSON(c, http.StatusBadRequest, "Write something in your reply (up to 10,000 characters).")
		return
	}
	if !s.allowPost(c, user) {
		return
	}
	r := db.Reply{ThreadID: t.ID, UserID: user.ID, Body: req.Body}
	err := s.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&r).Error; err != nil {
			return err
		}
		return tx.Model(&db.Thread{}).Where("id = ?", t.ID).Updates(map[string]any{
			"reply_count": gorm.Expr("reply_count + 1"), "last_activity_at": r.CreatedAt,
		}).Error
	})
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusCreated, gin.H{"reply": replyJSON{
		ID: r.ID, Body: r.Body, Author: authorOf(user), Mine: true, CreatedAt: r.CreatedAt,
	}})
}

// DELETE /api/forum/threads/:id: the author or an admin; replies and libations go with it.
func (s *Server) deleteThread(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	t, ok := s.findThread(c)
	if !ok {
		return
	}
	if t.UserID != user.ID && !user.IsAdmin {
		errorJSON(c, http.StatusForbidden, "You can only delete your own posts.")
		return
	}
	if err := s.db.Transaction(func(tx *gorm.DB) error { return deleteThreads(tx, []uint{t.ID}) }); err != nil {
		serverError(c, err)
		return
	}
	if t.UserID != user.ID {
		log.Printf("MODERATION admin %d (%s) deleted thread %d by user %d: %q", user.ID, user.Email, t.ID, t.UserID, t.Title)
	}
	c.Status(http.StatusNoContent)
}

// deleteThreads removes threads with their replies and all their libations.
func deleteThreads(tx *gorm.DB, ids []uint) error {
	if len(ids) == 0 {
		return nil
	}
	var replyIDs []uint
	if err := tx.Model(&db.Reply{}).Where("thread_id IN ?", ids).Pluck("id", &replyIDs).Error; err != nil {
		return err
	}
	if len(replyIDs) > 0 {
		if err := tx.Where("kind = 'r' AND post_id IN ?", replyIDs).Delete(&db.Libation{}).Error; err != nil {
			return err
		}
	}
	if err := tx.Where("kind = 't' AND post_id IN ?", ids).Delete(&db.Libation{}).Error; err != nil {
		return err
	}
	if err := tx.Where("thread_id IN ?", ids).Delete(&db.Reply{}).Error; err != nil {
		return err
	}
	return tx.Where("id IN ?", ids).Delete(&db.Thread{}).Error
}

// deleteReplies removes replies and their libations, and fixes each thread's reply count.
func deleteReplies(tx *gorm.DB, ids []uint) error {
	if len(ids) == 0 {
		return nil
	}
	var threadIDs []uint
	if err := tx.Model(&db.Reply{}).Where("id IN ?", ids).Distinct().Pluck("thread_id", &threadIDs).Error; err != nil {
		return err
	}
	if err := tx.Where("kind = 'r' AND post_id IN ?", ids).Delete(&db.Libation{}).Error; err != nil {
		return err
	}
	if err := tx.Where("id IN ?", ids).Delete(&db.Reply{}).Error; err != nil {
		return err
	}
	if len(threadIDs) == 0 {
		return nil
	}
	return tx.Model(&db.Thread{}).Where("id IN ?", threadIDs).
		UpdateColumn("reply_count", gorm.Expr("(SELECT COUNT(*) FROM replies WHERE replies.thread_id = threads.id)")).Error
}

// DELETE /api/forum/replies/:id: the author or an admin.
func (s *Server) deleteReply(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	var r db.Reply
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || s.db.First(&r, id).Error != nil {
		errorJSON(c, http.StatusNotFound, "That reply doesn't exist (or was deleted).")
		return
	}
	if r.UserID != user.ID && !user.IsAdmin {
		errorJSON(c, http.StatusForbidden, "You can only delete your own posts.")
		return
	}
	if err := s.db.Transaction(func(tx *gorm.DB) error { return deleteReplies(tx, []uint{r.ID}) }); err != nil {
		serverError(c, err)
		return
	}
	if r.UserID != user.ID {
		log.Printf("MODERATION admin %d (%s) deleted reply %d by user %d", user.ID, user.Email, r.ID, r.UserID)
	}
	c.Status(http.StatusNoContent)
}

// POST /api/forum/libations {kind: "t"|"r", id}: toggles the viewer's libation (like).
func (s *Server) toggleLibation(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	var req struct {
		Kind string `json:"kind"`
		ID   uint   `json:"id"`
	}
	if err := c.ShouldBindJSON(&req); err != nil || (req.Kind != "t" && req.Kind != "r") || req.ID == 0 {
		errorJSON(c, http.StatusBadRequest, `body must be {"kind": "t" or "r", "id": …}`)
		return
	}
	var model any = &db.Thread{}
	if req.Kind == "r" {
		model = &db.Reply{}
	}
	var liked bool
	var count int
	err := s.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(model).Select("libations").Where("id = ?", req.ID).Take(&count).Error; err != nil {
			return err
		}
		res := tx.Where("user_id = ? AND kind = ? AND post_id = ?", user.ID, req.Kind, req.ID).Delete(&db.Libation{})
		if res.Error != nil {
			return res.Error
		}
		delta := -1
		if res.RowsAffected == 0 {
			if err := tx.Create(&db.Libation{UserID: user.ID, Kind: req.Kind, PostID: req.ID}).Error; err != nil {
				return err
			}
			delta, liked = 1, true
		}
		count += delta
		return tx.Model(model).Where("id = ?", req.ID).UpdateColumn("libations", gorm.Expr("libations + ?", delta)).Error
	})
	if errors.Is(err, gorm.ErrRecordNotFound) {
		errorJSON(c, http.StatusNotFound, "That post doesn't exist (or was deleted).")
		return
	}
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"liked": liked, "libations": count})
}

// PUT /api/forum/threads/:id {title, body}: authors only; marks the thread as edited.
// Editing doesn't bump the thread to the top of "Latest".
func (s *Server) editThread(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	t, ok := s.findThread(c)
	if !ok {
		return
	}
	if t.UserID != user.ID {
		errorJSON(c, http.StatusForbidden, "You can only edit your own posts.")
		return
	}
	var req struct {
		Title string `json:"title"`
		Body  string `json:"body"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		errorJSON(c, http.StatusBadRequest, "invalid request")
		return
	}
	title, body := strings.Join(strings.Fields(req.Title), " "), cleanText(req.Body)
	if msg := checkPost(title, body); msg != "" {
		errorJSON(c, http.StatusBadRequest, msg)
		return
	}
	if title != t.Title || body != t.Body {
		now := time.Now()
		if err := s.db.Model(&db.Thread{}).Where("id = ?", t.ID).Updates(map[string]any{"title": title, "body": body, "edited_at": now}).Error; err != nil {
			serverError(c, err)
			return
		}
		t.Title, t.Body, t.EditedAt = title, body, &now
	}
	out := threadOut(t, user.ID)
	out.Body = t.Body
	out.Liked = s.likedSet(user.ID, "t", []uint{t.ID})[t.ID]
	c.JSON(http.StatusOK, gin.H{"thread": out})
}

// PUT /api/forum/replies/:id {body}: authors only.
func (s *Server) editReply(c *gin.Context) {
	user := c.MustGet("user").(db.User)
	var r db.Reply
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || s.db.First(&r, id).Error != nil {
		errorJSON(c, http.StatusNotFound, "That reply doesn't exist (or was deleted).")
		return
	}
	if r.UserID != user.ID {
		errorJSON(c, http.StatusForbidden, "You can only edit your own posts.")
		return
	}
	var req struct {
		Body string `json:"body"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		errorJSON(c, http.StatusBadRequest, "invalid request")
		return
	}
	body := cleanText(req.Body)
	if body == "" || utf8.RuneCountInString(body) > maxBody {
		errorJSON(c, http.StatusBadRequest, "Write something in your reply (up to 10,000 characters).")
		return
	}
	if body != r.Body {
		now := time.Now()
		if err := s.db.Model(&db.Reply{}).Where("id = ?", r.ID).Updates(map[string]any{"body": body, "edited_at": now}).Error; err != nil {
			serverError(c, err)
			return
		}
		r.Body, r.EditedAt = body, &now
	}
	c.JSON(http.StatusOK, gin.H{"reply": replyJSON{
		ID: r.ID, Body: r.Body, Author: authorOf(user), Libations: r.Libations,
		Liked: s.likedSet(user.ID, "r", []uint{r.ID})[r.ID], Mine: true, CreatedAt: r.CreatedAt, EditedAt: r.EditedAt,
	}})
}

// POST /api/forum/admin/delete {threads: [ids], replies: [ids], user_id}: admins only.
// Deletes the selected threads and replies; with user_id, also every thread and reply that user wrote.
func (s *Server) adminDelete(c *gin.Context) {
	admin := c.MustGet("user").(db.User)
	var req struct {
		Threads []uint `json:"threads"`
		Replies []uint `json:"replies"`
		UserID  uint   `json:"user_id"`
	}
	if err := c.ShouldBindJSON(&req); err != nil || len(req.Threads)+len(req.Replies) > 1000 {
		errorJSON(c, http.StatusBadRequest, `body must be {"threads": [...], "replies": [...], "user_id": …}`)
		return
	}
	if len(req.Threads) == 0 && len(req.Replies) == 0 && req.UserID == 0 {
		errorJSON(c, http.StatusBadRequest, "Nothing selected.")
		return
	}
	var deletedThreads, deletedReplies int64
	err := s.db.Transaction(func(tx *gorm.DB) error {
		threads, replies := req.Threads, req.Replies
		if req.UserID != 0 {
			var ts, rs []uint
			if err := tx.Model(&db.Thread{}).Where("user_id = ?", req.UserID).Pluck("id", &ts).Error; err != nil {
				return err
			}
			if err := tx.Model(&db.Reply{}).Where("user_id = ?", req.UserID).Pluck("id", &rs).Error; err != nil {
				return err
			}
			threads, replies = append(threads, ts...), append(replies, rs...)
		}
		// Count what really exists (ids may be stale or repeated).
		if len(threads) > 0 {
			tx.Model(&db.Thread{}).Where("id IN ?", threads).Count(&deletedThreads)
			// Replies inside deleted threads go with them; don't count them twice.
			var inside []uint
			tx.Model(&db.Reply{}).Where("thread_id IN ?", threads).Pluck("id", &inside)
			skip := map[uint]bool{}
			for _, id := range inside {
				skip[id] = true
			}
			kept := replies[:0:0]
			for _, id := range replies {
				if !skip[id] {
					kept = append(kept, id)
				}
			}
			replies = kept
		}
		if len(replies) > 0 {
			tx.Model(&db.Reply{}).Where("id IN ?", replies).Count(&deletedReplies)
		}
		if err := deleteReplies(tx, replies); err != nil {
			return err
		}
		return deleteThreads(tx, threads)
	})
	if err != nil {
		serverError(c, err)
		return
	}
	log.Printf("MODERATION admin %d (%s) bulk-deleted %d threads, %d replies (user_id=%d)", admin.ID, admin.Email, deletedThreads, deletedReplies, req.UserID)
	c.JSON(http.StatusOK, gin.H{"threads": deletedThreads, "replies": deletedReplies})
}
