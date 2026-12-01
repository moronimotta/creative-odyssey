# A Creative Odyssey

Learn Ancient Greek by reading the story of the *Odyssey*. Module 1 ("The Cyclops", Odyssey 9) is built
from `content/greek-module-1-spec.md`.

## Layout

```
backend/                         Go server (gin + gorm + pure-Go SQLite + bcrypt)
  main.go
  config/config.go               env vars (below)
  db/db.go                       User, Session, Progress models
  server/server.go               routes, static files, page guard, CSRF guard
  server/auth.go                 signup / login / logout / me, sessions, rate limit
  server/content.go              lesson data + progress API
  server/server_test.go
content/
  greek-module-1-spec.md         source of truth for Module 1
  build/module-1/*.json          generated lesson data — served only to logged-in users
tools/build_content.rb           spec → content/build (stock Ruby, no gems)
frontend/                        static site (public files only)
  index.html, forum.html         public
  login.html, signup.html        accounts
  module.html, lesson.html?n=0…7, story.html, test.html   need an account
  assets/js/app.js               API client, auth, content, progress, layout
  assets/js/greek.js             Beta-Code typing, Greek keyboard, answer matching (§6.5)
  assets/js/exercises.js         all exercise types from §6.4
  assets/js/lesson.js            lesson page sections in §5.3 order
```

## Run locally

```bash
cd backend && go run .
```

Open http://localhost:8090. After editing the spec, rebuild the lesson data:

```bash
ruby tools/build_content.rb
```

Tests:

```bash
cd backend && go test ./...
```

**Local test account:** `sailor@example.test` / `ithaca-dev-2026` (in `backend/odyssey.db`; delete the
file to start fresh).

## Configuration

| Env var | Default | |
|---|---|---|
| `PORT` | `8090` | |
| `DATABASE_PATH` | `odyssey.db` | SQLite file |
| `FRONTEND_DIR` | `../frontend` | public static files |
| `CONTENT_DIR` | `../content/build` | lesson JSON, login required |
| `COOKIE_SECURE` | `false` | **set `true` in production** (HTTPS) |

## API

| Endpoint | Auth | |
|---|---|---|
| `POST /api/auth/signup` `{name,email,password}` | – | 201 + session cookie; 409 if email taken |
| `POST /api/auth/login` `{email,password}` | – | 200 + session cookie; 401 on bad credentials |
| `POST /api/auth/logout` | – | 204; deletes the session server-side |
| `GET /api/me` | – | `{user}`, or `{user: null}` when logged out |
| `GET /api/modules/1/{module,test,lesson-N}.json` | ✓ | 401 without a session |
| `GET /api/progress` / `PUT /api/progress` `{progress:{…}}` | ✓ | per-user progress blob (≤256 KB) |

### How accounts work

- Passwords: bcrypt (8–72 characters).
- Sessions: a random 256-bit token in an `HttpOnly`, `SameSite=Lax` cookie (`co_session`), valid for 30 days.
  The database stores only the token's SHA-256, and logout deletes it.
- CSRF: every `POST`/`PUT` to `/api` must be `application/json`, and is refused if its `Origin` is another site.
- Login and signup are limited to 10 attempts per IP per 15 minutes (in memory, per instance).
  Unknown emails and wrong passwords get the same answer, and take the same time.
- Logged-out visits to module/lesson/story/test pages are redirected to the login page by the server.

## Deviations from the spec (decided by the owner)

- Spec §3.3 says v1 has no accounts and no forum. This site requires an account for lesson content
  and keeps the forum.
- Spec §5.1 suggests a static site generator; this uses plain HTML + a Go backend instead.

## Not done yet

- Password reset and email verification (needs an email provider).
- Forum backend (the Agora is still dummy data).
- `/review/` (spaced repetition across lessons) and `/reference/` (paradigm charts, glossary).
- Dark mode; self-hosted Greek font files (currently Google Fonts GFS Didot).
- Images: every lesson has an empty image slot; needs `assets.yaml` + licensed art.
- Greek text needs a human proofread before public release (spec §9.1).
- Real Buy Me a Coffee username in `index.html`.
