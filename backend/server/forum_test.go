package server

import (
	"fmt"
	"testing"
)

func newThread(c *client, cat, title, body string) float64 {
	c.t.Helper()
	out := c.do("POST", "/api/forum/threads", map[string]string{"category": cat, "title": title, "body": body}, 201)
	return out["thread"].(map[string]any)["id"].(float64)
}

func TestForumReadPublicWriteNeedsLogin(t *testing.T) {
	c, _ := setup(t)
	c.do("GET", "/api/forum/threads", nil, 200)
	c.do("GET", "/api/forum/categories", nil, 200)
	c.do("POST", "/api/forum/threads", map[string]string{"category": "grammar", "title": "Hello there", "body": "x"}, 401)
	c.do("POST", "/api/forum/libations", map[string]any{"kind": "t", "id": 1}, 401)
}

func TestForumThreadLifecycle(t *testing.T) {
	alice, dir := setup(t)
	alice.signupVerified(sailor)
	_ = dir

	// Validation.
	alice.do("POST", "/api/forum/threads", map[string]string{"category": "nope", "title": "A good title", "body": "x"}, 400)
	alice.do("POST", "/api/forum/threads", map[string]string{"category": "grammar", "title": "Hi", "body": "x"}, 400)
	alice.do("POST", "/api/forum/threads", map[string]string{"category": "grammar", "title": "A good title", "body": "   "}, 400)

	id := newThread(alice, "grammar", "Why does   πλάγχθη lack an augment?", "Line 2 of book 1.\r\n\r\nThanks!")
	path := fmt.Sprintf("/api/forum/threads/%d", int(id))

	got := alice.do("GET", path, nil, 200)
	th := got["thread"].(map[string]any)
	if th["title"] != "Why does πλάγχθη lack an augment?" || th["body"] != "Line 2 of book 1.\n\nThanks!" || th["mine"] != true {
		t.Fatalf("thread = %v", th)
	}
	if _, leaked := th["author"].(map[string]any)["email"]; leaked {
		t.Fatal("author email must not be exposed")
	}

	// A second user replies and pours a libation; counts and activity update.
	bob := &client{t: t, router: alice.router}
	bob.signupVerified(map[string]string{"name": "Bob", "email": "bob@example.test", "password": "longpassword"})
	rep := bob.do("POST", path+"/replies", map[string]string{"body": "It's poetic: Homer often drops the augment."}, 201)
	replyID := int(rep["reply"].(map[string]any)["id"].(float64))
	like := bob.do("POST", "/api/forum/libations", map[string]any{"kind": "t", "id": id}, 200)
	if like["liked"] != true || like["libations"] != float64(1) {
		t.Fatalf("like = %v", like)
	}
	unlike := bob.do("POST", "/api/forum/libations", map[string]any{"kind": "t", "id": id}, 200)
	if unlike["liked"] != false || unlike["libations"] != float64(0) {
		t.Fatalf("unlike = %v", unlike)
	}
	bob.do("POST", "/api/forum/libations", map[string]any{"kind": "r", "id": replyID}, 200)
	bob.do("POST", "/api/forum/libations", map[string]any{"kind": "r", "id": 9999}, 404)

	got = bob.do("GET", path, nil, 200)
	th = got["thread"].(map[string]any)
	replies := got["replies"].([]any)
	r0 := replies[0].(map[string]any)
	if th["reply_count"] != float64(1) || th["mine"] != false || len(replies) != 1 || r0["mine"] != true || r0["liked"] != true || r0["libations"] != float64(1) {
		t.Fatalf("after reply: thread=%v replies=%v", th, replies)
	}
	if th["views"].(float64) < 2 {
		t.Fatalf("views not counted: %v", th["views"])
	}

	// Only authors can delete.
	alice.do("DELETE", fmt.Sprintf("/api/forum/replies/%d", replyID), nil, 403)
	bob.do("DELETE", path, nil, 403)
	bob.do("DELETE", fmt.Sprintf("/api/forum/replies/%d", replyID), nil, 204)
	if th := alice.do("GET", path, nil, 200)["thread"].(map[string]any); th["reply_count"] != float64(0) {
		t.Fatalf("reply_count after delete = %v", th["reply_count"])
	}
	alice.do("DELETE", path, nil, 204)
	alice.do("GET", path, nil, 404)
	alice.do("GET", "/api/forum/threads/abc", nil, 404)
}

func TestForumListFilters(t *testing.T) {
	c, _ := setup(t)
	c.signupVerified(sailor)
	a := newThread(c, "grammar", "Contract verbs in -εω", "ποιέω and φιλέω")
	newThread(c, "translation", "Translating πολύτροπον", "wily? versatile? 100% sure")
	newThread(c, "grammar", "Second grammar question", "about the dative")
	c.do("POST", fmt.Sprintf("/api/forum/threads/%d/replies", int(a)), map[string]string{"body": "Good question"}, 201)

	count := func(query string) int {
		t.Helper()
		return len(c.do("GET", "/api/forum/threads"+query, nil, 200)["threads"].([]any))
	}
	if n := count(""); n != 3 {
		t.Fatalf("all = %d", n)
	}
	if n := count("?category=grammar"); n != 2 {
		t.Fatalf("grammar = %d", n)
	}
	if n := count("?q=" + "πολύτροπον"); n != 1 {
		t.Fatalf("search greek = %d", n)
	}
	if n := count("?q=dative"); n != 1 {
		t.Fatalf("search body = %d", n)
	}
	if n := count("?q=%25"); n != 1 { // a literal %, not a wildcard
		t.Fatalf("search %% = %d", n)
	}
	if n := count("?sort=unanswered"); n != 2 {
		t.Fatalf("unanswered = %d", n)
	}
	// Latest activity first: the replied-to thread jumps to the top.
	first := c.do("GET", "/api/forum/threads", nil, 200)["threads"].([]any)[0].(map[string]any)
	if first["id"] != a {
		t.Fatalf("latest first = %v", first["title"])
	}
	c.do("GET", "/api/forum/threads?category=nope", nil, 400)
	c.do("GET", "/api/forum/threads?sort=nope", nil, 400)

	cats := c.do("GET", "/api/forum/categories", nil, 200)
	if cats["total"] != float64(3) {
		t.Fatalf("categories = %v", cats)
	}
}

func TestForumEditing(t *testing.T) {
	alice, _ := setup(t)
	alice.signupVerified(sailor)
	id := int(newThread(alice, "grammar", "Original title", "Original body"))
	path := fmt.Sprintf("/api/forum/threads/%d", id)

	bob := &client{t: t, router: alice.router}
	bob.signupVerified(map[string]string{"name": "Bob", "email": "bob@example.test", "password": "longpassword"})
	replyID := int(bob.do("POST", path+"/replies", map[string]string{"body": "first draft"}, 201)["reply"].(map[string]any)["id"].(float64))
	replyPath := fmt.Sprintf("/api/forum/replies/%d", replyID)

	// Only the author can edit.
	bob.do("PUT", path, map[string]string{"title": "Hijacked title", "body": "x"}, 403)
	alice.do("PUT", replyPath, map[string]string{"body": "not mine"}, 403)
	alice.do("PUT", "/api/forum/replies/9999", map[string]string{"body": "x"}, 404)

	// Validation still applies.
	alice.do("PUT", path, map[string]string{"title": "Hi", "body": "x"}, 400)
	alice.do("PUT", path, map[string]string{"title": "A fine title", "body": "  "}, 400)
	bob.do("PUT", replyPath, map[string]string{"body": ""}, 400)

	// Saving with no changes doesn't mark it edited.
	th := alice.do("PUT", path, map[string]string{"title": "Original title", "body": "Original body"}, 200)["thread"].(map[string]any)
	if _, edited := th["edited_at"]; edited {
		t.Fatal("unchanged save should not set edited_at")
	}

	th = alice.do("PUT", path, map[string]string{"title": "  Better   title ", "body": "Better body\r\n"}, 200)["thread"].(map[string]any)
	if th["title"] != "Better title" || th["body"] != "Better body" || th["edited_at"] == nil {
		t.Fatalf("edited thread = %v", th)
	}
	r := bob.do("PUT", replyPath, map[string]string{"body": "second draft"}, 200)["reply"].(map[string]any)
	if r["body"] != "second draft" || r["edited_at"] == nil {
		t.Fatalf("edited reply = %v", r)
	}

	got := bob.do("GET", path, nil, 200)
	if got["thread"].(map[string]any)["title"] != "Better title" || got["replies"].([]any)[0].(map[string]any)["body"] != "second draft" {
		t.Fatalf("after edits = %v", got)
	}
}
