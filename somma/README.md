# somma — SOMMA Academia de Servicio

Staff training app for Bodega Dos Búhos, at **somma.academy**. Moved off Replit
(Supabase Postgres) onto Workers + D1. Staff work through wine and service
modules: lessons, quizzes, flashcards, a reading and video library, and
practical sessions a manager verifies.

## Status — migration in progress

| Piece | State |
|---|---|
| Source schema | Captured from Supabase and ported (`migrations/0001_init.sql`), applied to D1 |
| User data | Loaded into D1 and verified against the source, row for row |
| Curriculum content | Ships as `migrations/0002_seed_content.sql`; applied on the first `wrangler d1 migrations apply` |
| Original app code | Imported here: `app/`, `server-express/`, `lib/` |
| Port to Workers | Not started — `src/worker.ts` still to write |
| Worker + D1 | D1 `somma` created; the Worker itself not created yet |

### What is in D1 now

Counts verified against the Supabase source on 2026-12-03:

| Table | Rows |
|---|---|
| `users` | 13 |
| `app_settings` | 1 |
| `lesson_completions` | 775 |
| `quiz_scores` | 193 |
| `resource_completions` | 198 |
| `flashcard_sessions` | 6 |
| `practical_sessions` | 10 |
| `activity_log` | 1,233 (ids 2–1276, 13 distinct users) |
| `content_versions` | 0 — comes from migration `0002` |

`d1_migrations` records `0001_init.sql` as applied, because the schema went in
by hand. `0002_seed_content.sql` is not recorded, so wrangler will apply it.

## Layout

| Path | What it is |
|---|---|
| `app/` | The React + Vite frontend, as it ran on Replit. Builds to `public/`. |
| `server-express/` | The original Express 5 API. Reference for the port; deleted once `src/worker.ts` replaces it. |
| `lib/` | Shared packages: `db` (Drizzle schema), `api-zod` (request/response contracts), `api-spec`, `api-client-react`. |
| `migrations/` | D1 schema. |
| `docs/replit-original.md` | The original project notes from Replit. |

## Routes (as they were on Replit)

- `/` — the PWA
- `/api/*` — progress, completions, quiz submissions
- `/api/integrations/dos-buhos/team-progress` — team progress, `Authorization: Bearer <token>`

## Bindings

- `DB` — D1 `somma`
- `ASSETS` — `./public`

## Secrets

- `JWT_SECRET` — signs the staff session token (min 32 chars)
- `TEAM_PROGRESS_TOKEN` — bearer token for the team-progress endpoint; unset means that route answers 503

## Notes carried over from the old app

- **Login is username + password, not Google.** Most of the floor staff have no
  Google account, so this app stays outside the Hub, like `mantenimiento/`. The
  bcrypt hashes migrate as-is so nobody has to reset a password.
- **Duplicate account.** Marcos tolaba exists twice: `marcos` (id 45, 82
  lessons) survives, `ezequiel` (id 41, 7 completions) folds into it. The unique
  indexes on `(user_id, lesson_id, section)`, `(user_id, resource_id)` and
  `(user_id, session_id)` mean overlaps have to be conflict-ignored on load.
- **Only the newest `content_versions` row migrates**, not all 22. That row
  turned out to be byte-identical to the bundled `server-express/training-content.md`
  apart from one trailing newline (sha256 of both, newline stripped:
  `dd0323df1569fa34…`), so `migrations/0002_seed_content.sql` is generated from
  the file in this repo rather than copied out of Supabase. It keeps the original
  id (23) and publish date so the admin's version history reads true. If that
  migration has not run, `getCurrentContent()` in
  `server-express/src/lib/content-store.ts` lazily seeds the same text from the
  bundled file, so the app cannot come up with empty curriculum either way.
- **Passwords port cleanly.** The app already uses `bcryptjs`, which runs on
  Workers with `nodejs_compat`, and all 14 stored hashes are `$2b$12$`. The
  legacy SHA256 fallback in `server-express/src/lib/password.ts` has no rows
  left to serve and can be dropped.
- **The quiz gate was not being enforced**: several staff have lesson
  completions with no quiz score at all. Worth fixing rather than carrying over.
