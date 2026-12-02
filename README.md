# A Creative Odyssey

**https://acreativeodyssey.com**

Learn Ancient Greek by reading the story of the *Odyssey*. Module 1 ("The Cyclops", Odyssey 9) is built
from `content/greek-module-1-spec.md`.

## Layout

```
backend/                         Go server (gin + gorm + pure-Go SQLite + bcrypt)
  main.go
  config/config.go               env vars (below)
  db/db.go                       User, Session, Progress models
  server/server.go               routes, serves the built React app (SPA fallback), CSRF guard
  server/auth.go                 signup / login / logout / me, sessions, rate limit
  server/content.go              lesson data, dictionary, progress API
  server/forum.go                the Agora: threads, replies, libations (likes)
  server/server_test.go
  content/dictionary.json        generated dictionary — public
  content/module-1/*.json        generated lesson data — served only to logged-in users
                                 (embedded in the server binary, so deploys need no extra files)
content/
  greek-module-1-spec.md         source of truth for Module 1
  dictionary-origins.yaml        word origins + English derivatives for the dictionary
tools/build_content.rb           spec → backend/content (stock Ruby, no gems)
frontend/                        React + TypeScript + Vite single-page app
  src/main.tsx                   routes
  src/context/                   Auth, Progress (autosave), GreekKeyboard + GreekInput
  src/lib/                       api, content cache, greek (§6.5), grading (§6.4), mastery, types
  src/components/                Layout, Reader, Flashcards, exercises/Exercise
  src/pages/                     Home, About, Dictionary, Forum, ForumThread, ForumNew, AuthPage, ModulePage, LessonPage, StoryPage, TestPage, NotFound
  dist/                          build output (git-ignored), served by Go
```

Routes: `/`, `/about`, `/support`, `/support/thanks`, `/privacy`, `/dictionary`, `/forum`, `/forum/:id`, `/login`, `/signup`, and behind login `/forum/new`, `/module-1`, `/module-1/lesson-0` … `lesson-7`,
`/module-1/story`, `/module-1/test`.

## Run locally

**Day to day (hot reload):** two terminals.

```bash
cd backend && go run .
```

```bash
cd frontend && npm install && npm run dev
```

Open http://localhost:5174. Vite forwards `/api` to Go on :8090, so logins work the same.

**Like production:** build once, then Go serves everything on one port.

```bash
cd frontend && npm run build
```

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

```bash
cd frontend && npm run typecheck && npm test
```

To run the Go tests against Postgres (each test gets its own throwaway schema, dropped afterwards):

```bash
cd backend && TEST_DATABASE_URL='postgresql://…' go test ./...
```

**Admins** (👑 crown on their name and avatar; can delete any post, several at once, or everything one person wrote):

```bash
cd backend && go run . admin grant you@example.com
```

That promotes an existing account, or creates a new admin account (it asks for a name and a password, which isn't shown as you type).
`go run . admin list` shows admins; `go run . admin revoke EMAIL` removes the crown. Admin rights can't be gained through the website.
Every admin deletion is logged by the server as a `MODERATION` line.

**Local test account:** `sailor@example.test` / `ithaca-dev-2026`; a second one for trying moderation: `troll@example.test` / `agora-troll-2026` (in `backend/odyssey.db`; delete the
file to start fresh).

## Configuration

| Env var | Default | |
|---|---|---|
| `PORT` | `8090` | |
| `DATABASE_URL` | – | Postgres URL (e.g. Neon). When set, it's used instead of SQLite |
| `DATABASE_PATH` | `odyssey.db` | SQLite file, used when `DATABASE_URL` isn't set |
| `FRONTEND_DIR` | `../frontend/dist` | the built React app |
| `CONTENT_DIR` | – | lesson JSON folder; by default the copy built into the server (`backend/content`) |
| `COOKIE_SECURE` | `false` | **set `true` in production** (HTTPS) |
| `SITE_URL` | on Vercel: the production domain (previews: their own URL); else `http://localhost:$PORT` | the site's address for email links and Stripe's return links; logged at start-up (the old name `PUBLIC_URL` still works) |
| `RESEND_API_KEY` | – | [Resend](https://resend.com) key for emails; when unset, emails are printed to the server log (handy locally) |
| `EMAIL_FROM` | `A Creative Odyssey <onboarding@resend.dev>` | sender; its domain must be verified in Resend |
| `CLIENT_IP_HEADER` | – | header your host sets with the visitor's IP (Fly.io: `Fly-Client-IP`, Cloudflare: `CF-Connecting-IP`) |
| `TRUSTED_PROXIES` | – | comma-separated proxy IPs/CIDRs whose `X-Forwarded-For` is believed (Render, Railway, nginx) |
| `STRIPE_SECRET_KEY` | – | `sk_test_…` or `sk_live_…`; when unset, the donation form shows "Donations open soon" |

## API

| Endpoint | Auth | |
|---|---|---|
| `POST /api/auth/signup` `{name,email,password}` | – | 201 + session cookie; 409 if email taken |
| `POST /api/auth/login` `{email,password}` | – | 200 + session cookie; 401 on bad credentials |
| `POST /api/auth/logout` | – | 204; deletes the session server-side |
| `GET /api/me` | – | `{user}` (with `is_admin`, `email_verified`), or `{user: null}` when logged out |
| `POST /api/auth/verify` `{token}` | – | confirms the email (link from the signup email; 48 h, one use) |
| `POST /api/auth/resend-verification` | ✓ | new confirmation email (3 per hour) |
| `POST /api/auth/forgot` `{email}` | – | emails a reset link if the account exists; same answer either way |
| `POST /api/auth/reset` `{token,password}` | – | new password (link valid 1 h, one use); signs out other devices, logs this one in |
| `GET /api/forum/categories` | – | categories with thread counts |
| `GET /api/forum/threads?category=&q=&sort=latest\|top\|unanswered&page=` | – | 20 per page; pinned first |
| `GET /api/forum/threads/:id` | – | thread + replies; counts a view |
| `POST /api/forum/threads` `{category,title,body}` | ✓ | title 5–150 chars, body ≤ 10,000 |
| `POST /api/forum/threads/:id/replies` `{body}` | ✓ | |
| `PUT /api/forum/threads/:id` `{title,body}`, `PUT /api/forum/replies/:id` `{body}` | ✓ | own posts only; sets `edited_at` |
| `DELETE /api/forum/threads/:id`, `DELETE /api/forum/replies/:id` | ✓ | own posts, or any post for admins |
| `POST /api/forum/libations` `{kind:"t"\|"r", id}` | ✓ | toggles a like; returns `{liked, libations}` |
| `POST /api/forum/admin/delete` `{threads:[…], replies:[…], user_id}` | 👑 | admins only: delete selected posts and/or everything by one user |
| `GET /api/donate` | – | `{enabled, test_mode, min_cents, max_cents}` |
| `POST /api/donate` `{amount_cents}` | – | $1–$1,000; creates a Stripe Checkout session, returns `{url}` |
| `GET /api/donate/session/:id` | – | amount and paid status, for the thank-you page |
| `GET /api/dictionary` | – | every Module 1 word with meaning, origin, English derivatives |
| `GET /api/modules/1/{module,test,lesson-N}.json` | ✓ | 401 without a session |
| `GET /api/progress` / `PUT /api/progress` `{progress:{…}}` | ✓ | per-user progress blob (≤256 KB) |

### How accounts work

- Passwords: bcrypt (8–72 characters).
- Sessions: a random 256-bit token in an `HttpOnly`, `SameSite=Lax` cookie (`co_session`), valid for 30 days.
  The database stores only the token's SHA-256, and logout deletes it.
- CSRF: every `POST`/`PUT` to `/api` must be `application/json`, and is refused if its `Origin` is another site.
- Login and signup are limited to 10 attempts per IP per 15 minutes (in memory, per instance).
- Email confirmation: signup sends a link (48 h). Unconfirmed accounts can study but can't post, reply or like in the Agora.
  Accounts that existed before this feature were marked confirmed. Admins made with the CLI are confirmed.
- Password reset: a one-hour, one-use link by email. Only token hashes are stored. Using it signs out every other session.
- Without `RESEND_API_KEY`, the server prints each email (with its link) to its log, so you can test locally.
  Unknown emails and wrong passwords get the same answer, and take the same time.
- Logged-out visits to module/lesson/story/test pages are sent to the login page by the app; the lesson data itself is only served by the API to logged-in users.

## Deviations from the spec (decided by the owner)

- Spec §3.3 says v1 has no accounts and no forum. This site requires an account for lesson content
  and keeps the forum.
- Spec §5.1 suggests a static site generator; this is a React single-page app served by a Go backend.

## Deploying

The `Dockerfile` builds everything into one small image (React app, Go server, lesson data). It runs as a non-root user with
`GIN_MODE=release` and `COOKIE_SECURE=true` already set.

```bash
docker build -t creative-odyssey .
```

On the host, set these as secrets/environment variables (never in git):

- `DATABASE_URL`: the Neon **pooled** URL
- `SITE_URL=https://www.acreativeodyssey.com`
- `RESEND_API_KEY`, `EMAIL_FROM="A Creative Odyssey <hello@acreativeodyssey.com>"`
- `STRIPE_SECRET_KEY`: live secret or restricted key (Checkout Sessions: Write)
- **Real visitor IPs** (rate limits need them): `CLIENT_IP_HEADER=Fly-Client-IP` on Fly.io, or `TRUSTED_PROXIES` with your
  host's proxy range. Without either, every visitor behind the proxy shares one set of limits.

The server listens on `$PORT` (8080 in the image). Admin commands use the same binary inside the container:
`/app/server admin grant you@example.com`.

### On Vercel

`vercel.json` deploys two services from this repo: **frontend** (the Vite app, public at `/`) and **backend** (the Go
server, public at `/api/*`). The browser calls `/api/...` on the same domain, so the services never call each other and
no bindings are needed. On Vercel the server turns on secure cookies, release mode and the visitor-IP header by itself;
set `DATABASE_URL`, `SITE_URL`, `RESEND_API_KEY`, `EMAIL_FROM` and `STRIPE_SECRET_KEY` in the project's Environment
Variables. Run admin commands from your own machine with `DATABASE_URL` pointing at the same database.

On Vercel each request may start a fresh server process, so the server starts instantly: it doesn't contact the
database or update tables at start-up. **After changing the database models, run the migration once before deploying:**

```bash
cd backend && set -a && source .env && set +a && go run . migrate
```

Rate limits are stored in the database (`rate_hits`), so they hold across those processes. The start-up log line
"Visitor IP: from the X-Real-IP header" confirms visitors' real IPs are used; set `CLIENT_IP_HEADER` yourself if not.

## Languages (English / Portuguese)

The **EN | PT** switch in the header changes the whole site instantly. Brazilian browsers start in Portuguese; the
choice is remembered in the browser.

| What | Where the Portuguese lives |
|---|---|
| Site text (menus, buttons, pages) | `frontend/src/i18n/pt.json`: English text → Portuguese. Wrap new English strings in `t("…")`. |
| Server messages and emails | `backend/server/i18n.go` (`ptMessages`) and `backend/server/email.go` |
| The course (lessons, test, story) | `content/i18n/pt.json`: English string → Portuguese, applied by `ruby tools/build_content.rb` |
| Dictionary origins and Portuguese derived words | `content/dictionary-origins.pt.yaml` |

Safety nets:
- `npm test` fails if a `t("…")` string has no Portuguese.
- `go test` fails if a server message has no Portuguese.
- `build_content.rb` keeps the English for any course translation that changes the Greek, and lists untranslated
  course strings in `content/i18n/pt-todo.json`.

The Portuguese was written with AI help; a native speaker should proofread it, especially the course.

## Contributing and licences

Corrections to the Greek and English are very welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

- Code: [MIT](LICENSE)
- Course content (`content/`): [CC BY-SA 4.0](content/LICENSE.md)
- The creator's photo (`frontend/public/images/moroni.jpg`): all rights reserved
