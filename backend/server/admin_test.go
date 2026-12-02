package server

import (
	"fmt"
	"path/filepath"
	"testing"

	"creativeodyssey/db"
)

// makeAdmin flips the flag straight in the database, as the CLI command does.
func makeAdmin(t *testing.T, dir, email string) {
	t.Helper()
	database, err := db.Connect(filepath.Join(dir, "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	if err := database.Model(&db.User{}).Where("email = ?", email).Update("is_admin", true).Error; err != nil {
		t.Fatal(err)
	}
}

func TestAdminModeration(t *testing.T) {
	admin, dir := setup(t)
	admin.signupVerified(map[string]string{"name": "Moroni", "email": "admin@example.test", "password": "longpassword"})
	spammer := &client{t: t, router: admin.router}
	spammer.signupVerified(map[string]string{"name": "Spam", "email": "spam@example.test", "password": "longpassword"})
	friend := &client{t: t, router: admin.router}
	friend.signupVerified(map[string]string{"name": "Friend", "email": "friend@example.test", "password": "longpassword"})

	// The flag can't be set through signup, and non-admins can't moderate.
	if admin.do("GET", "/api/me", nil, 200)["user"].(map[string]any)["is_admin"] != false {
		t.Fatal("new accounts must not be admins")
	}
	good := int(newThread(friend, "grammar", "A good question", "about verbs"))
	bad1 := int(newThread(spammer, "symposium", "Buy cheap stuff", "spam"))
	bad2 := int(newThread(spammer, "symposium", "More cheap stuff", "spam"))
	badReply := int(spammer.do("POST", fmt.Sprintf("/api/forum/threads/%d/replies", good), map[string]string{"body": "spam reply"}, 201)["reply"].(map[string]any)["id"].(float64))
	okReply := int(friend.do("POST", fmt.Sprintf("/api/forum/threads/%d/replies", good), map[string]string{"body": "good reply"}, 201)["reply"].(map[string]any)["id"].(float64))
	friend.do("POST", "/api/forum/admin/delete", map[string]any{"threads": []int{bad1}}, 403)
	friend.do("DELETE", fmt.Sprintf("/api/forum/threads/%d", bad1), nil, 403)

	makeAdmin(t, dir, "admin@example.test")
	me := admin.do("GET", "/api/me", nil, 200)["user"].(map[string]any)
	if me["is_admin"] != true {
		t.Fatalf("me = %v", me)
	}

	// Admin can delete anyone's single post.
	admin.do("DELETE", fmt.Sprintf("/api/forum/replies/%d", badReply), nil, 204)
	if n := admin.do("GET", fmt.Sprintf("/api/forum/threads/%d", good), nil, 200)["thread"].(map[string]any)["reply_count"]; n != float64(1) {
		t.Fatalf("reply_count = %v", n)
	}

	// Bulk: selected threads.
	out := admin.do("POST", "/api/forum/admin/delete", map[string]any{"threads": []int{bad1, 9999}}, 200)
	if out["threads"] != float64(1) {
		t.Fatalf("bulk = %v", out)
	}
	admin.do("GET", fmt.Sprintf("/api/forum/threads/%d", bad1), nil, 404)
	admin.do("POST", "/api/forum/admin/delete", map[string]any{}, 400)

	// Everything by one user.
	spammer.do("POST", fmt.Sprintf("/api/forum/threads/%d/replies", good), map[string]string{"body": "more spam"}, 201)
	spamID := admin.do("GET", fmt.Sprintf("/api/forum/threads/%d", bad2), nil, 200)["thread"].(map[string]any)["author"].(map[string]any)["id"]
	out = admin.do("POST", "/api/forum/admin/delete", map[string]any{"user_id": spamID}, 200)
	if out["threads"] != float64(1) || out["replies"] != float64(1) {
		t.Fatalf("purge = %v", out)
	}
	got := admin.do("GET", fmt.Sprintf("/api/forum/threads/%d", good), nil, 200)
	replies := got["replies"].([]any)
	if len(replies) != 1 || int(replies[0].(map[string]any)["id"].(float64)) != okReply || got["thread"].(map[string]any)["reply_count"] != float64(1) {
		t.Fatalf("after purge = %v", got)
	}

	// The crown shows: admin posts carry is_admin on the author.
	id := int(newThread(admin, "grammar", "Welcome to the Agora", "Be kind."))
	a := admin.do("GET", fmt.Sprintf("/api/forum/threads/%d", id), nil, 200)["thread"].(map[string]any)["author"].(map[string]any)
	if a["is_admin"] != true {
		t.Fatalf("author = %v", a)
	}
}
