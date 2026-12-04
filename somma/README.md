# somma — SOMMA Academia de Servicio

Staff training app for Bodega Dos Búhos, at **somma.academy**. Moved off Replit
(Supabase Postgres) onto Workers + D1. Staff work through wine and service
modules: lessons, quizzes, flashcards, a reading and video library, and
practical sessions a manager verifies.

## Status — migration in progress

| Piece | State |
|---|---|
| Source schema | Captured from Supabase and ported (`migrations/0001_init.sql`) |
| User data | Exported: users, quiz scores, resource completions, app settings, flashcard and practical sessions, 400/782 lesson completions |
| Still to export | 382 lesson completions, activity_log (1,233), latest `content_versions` row (278 KB) |
| Original app code | Pushed out of Replit to `emaycotte/Capacitaciones-Dos-Buhos` (private) |
| Worker + D1 | Not created yet |

## Routes (as they were on Replit)

- `/` — the PWA
- `/api/*` — progress, completions, quiz submissions
- `/api/integrations/dos-buhos/team-progress` — team progress, `Authorization: Bearer <token>`

## Bindings

- `DB` — D1 `somma`
- `ASSETS` — `./public`

## Secrets

- `SESSION_SECRET` — signs the staff session cookie
- `INTEGRATIONS_TOKEN` — bearer token for the team-progress endpoint

## Notes carried over from the old app

- **Login is username + password, not Google.** Most of the floor staff have no
  Google account, so this app stays outside the Hub, like `mantenimiento/`. The
  bcrypt hashes migrate as-is so nobody has to reset a password.
- **Duplicate account.** Marcos tolaba exists twice: `marcos` (id 45, 82
  lessons) survives, `ezequiel` (id 41, 7 completions) folds into it. The unique
  indexes on `(user_id, lesson_id, section)`, `(user_id, resource_id)` and
  `(user_id, session_id)` mean overlaps have to be conflict-ignored on load.
- **Only the newest `content_versions` row migrates**, not all 22.
- **The quiz gate was not being enforced**: several staff have lesson
  completions with no quiz score at all. Worth fixing rather than carrying over.
