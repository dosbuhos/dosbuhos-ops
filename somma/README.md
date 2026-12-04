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
| API port to Workers | Written: `src/`, 1,345 lines, every route of the Express app. `wrangler deploy --dry-run` passes, 26 tests green |
| Frontend build | Blocked — `app/` needs its dependency versions pinned, see below |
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
| `src/worker.js` | The Worker: routing and every endpoint. |
| `src/auth.js` | Staff sessions — HS256 tokens, compatible with the ones jsonwebtoken issued at Replit. |
| `src/content.js` | The curriculum: markdown parser and the `content_versions` store. |
| `src/progress.js` | What a staff member has done, and the certification rule. |
| `src/invite.js` | The shared signup code. |
| `src/util.js` | JSON responses and timestamp normalising. |
| `src/data/table-reading.json` | The 18 Lectura de Mesa scenarios. Ids 1–18 are frozen: attempts reference them. |
| `test/` | `npm test` — the parser, the tokens, the timestamps. |
| `public/` | What the `assets` binding serves. Holds a holding page until the frontend build lands. |
| `app/` | The React + Vite frontend, as it ran on Replit. Builds to `public/`. |
| `server-express/` | The original Express 5 API. Kept as the reference until the port is running in production, then deleted. |
| `lib/` | Shared packages from the Replit monorepo: `db` (Drizzle schema), `api-zod` (request/response contracts), `api-spec`, `api-client-react`. The Worker does not use these — it talks to D1 directly — but `api-zod` is what the field limits and enums in `src/worker.js` were taken from, and `app/` still imports two of them. |
| `migrations/` | D1 schema and the curriculum seed. |
| `docs/replit-original.md` | The original project notes from Replit. |
| `docs/replit-workspace/` | The monorepo root manifests, recovered from the original export. Reference only. |

## The frontend build is not wired up yet

`app/package.json` came out of a pnpm workspace: 19 of its dependencies are
`catalog:` specifiers and one is `workspace:*`, and both only resolve against the
Replit monorepo root, which was not part of the code import. So `app/` cannot be
installed or built as it stands.

The catalog was recovered from the original export and is in
`docs/replit-workspace/pnpm-workspace.yaml` — React 19.1.0, Vite ^7.3.2,
Tailwind ^4.1.14, drizzle-orm 0.45.2 and the rest. What is left is to pin those
versions into `app/package.json`, resolve the two `@workspace/*` imports, and
point the build output at `../public`.

Until then `public/` holds a Spanish holding page, and the Worker's API is
testable on its own.

## Routes (as they were on Replit)

- `/` — the PWA
- `/api/*` — progress, completions, quiz submissions
- `/api/integrations/dos-buhos/team-progress` — team progress, `Authorization: Bearer <token>`

## What the port changed on purpose

Four things are deliberately not a straight translation:

- **The six progress queries now run in one D1 batch.** The Express version ran
  them one after another, with a comment explaining that parallel fan-out tripped
  a SCRAM auth race in Supabase's connection pooler. D1 has no pooler and no
  connections to burst, so the serialisation has no reason to survive the move.
- **The legacy SHA256 password fallback is gone.** All 14 stored hashes are
  `$2b$12$`, so it had no rows left to serve.
- **Timestamps are normalised on the way out** (`iso()` in `src/util.js`). Rows
  migrated from Supabase carry Postgres' `+00` offset, which is not valid ISO and
  which `Date` rejects; rows this Worker writes carry `Z`. Without normalising,
  every date in the UI would read "Invalid Date" for the migrated rows only.
- **Field limits and enums are enforced from `lib/api-zod`.** The Express app got
  these from zod; the Worker checks them by hand. The enums matter more than the
  lengths: a `lesson_completions` row written with a `section` other than
  `wine`/`service` would never count toward progress again and nothing would flag it.

## Not carried over, and worth a decision

- **Rate limiting.** The Express app threw `express-rate-limit` in front of
  everything: 30 requests per 15 minutes on `/api/auth`, 300 a minute elsewhere.
  The Worker has none, so `/api/auth/login` on the public workers.dev address is
  brute-forceable at whatever rate Cloudflare will pass through. For 13 accounts
  with staff-chosen passwords that is worth closing — a small D1-backed throttle
  would do it. Not added unprompted.
- **bcrypt costs CPU.** Verifying a `$2b$12$` hash is roughly 250 ms of CPU, which
  is fine on Workers Paid and over the limit on the free plan. Login is the only
  route that pays it.

## Two things the migration turned up

- **The reading library is in the frontend, not the curriculum.** 40 `lectura-*`
  articles are hardcoded in `app/src/pages/resources.tsx`; the markdown's
  `## Resources` section has 25 entries, nearly all videos. Staff have completions
  against 42 `lectura-*` ids. Nothing breaks — resource completions are returned
  unfiltered and do not feed the progress percentages — but the library is
  authored in two places, and only one of them is editable from the admin screen.
- **One orphan resource.** `defectos-cuales-son` is in the markdown and referenced
  nowhere in the frontend, with no completions against it.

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
