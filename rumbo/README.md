# Rumbo

The F&B director's guide (Michael): what he is working on, how each initiative is going, and his wins. Built on the Spark Equipo shell.

The screens are in English at Eric's request (Michael's working language), an exception to the house rule of Spanish staff-facing text. Internal codes (stages, areas, types) stay in Spanish so Atalaya can read them.

- **Home** (`#inicio`): overall score, what needs this week's check-in, club sign-ups (read from the wine club database), recent wins.
- **Initiatives** (`#iniciativas`): his deck. Each has a stage (Idea, Planning, Running, Result, Paused, Closed), a dated next step, milestones, numbers and weekly check-ins. At most `TOPE_ACTIVAS` in Planning or Running.
- **CRM** (`#contactos`): his leads (operators, hotels, planners, private-label accounts, companies) with stage and next step. A lead moved to Won becomes a win.
- **Ideas**: a library of F&B plays to make or save money (`src/data/biblioteca.json`). Cards with `destacada: true` show starred in a highlighted group at the top (filling the next two months), and initiatives adopted from them are starred too. Adopting one copies its milestones and numbers into the deck. An admin who is not the director suggests instead (lands as an idea).
- **Wins** (`#logros`): wins, with a stage (Proposed, Running, Result), optional link and photo. No number needed.
- **My role**: the job in one page (`src/data/rol.json`).

Score per initiative, 0–100 (`src/score.js`, tests in `test/`): Pace 30, Progress 30, Result 40. The overall score is the average.

## Routes
- `GET /api/estado` — everything the app paints.
- `POST /api/iniciativas`, `PATCH|DELETE /api/iniciativas/:id`, `POST /api/iniciativas/:id/(pasos|medidas|registros)`
- `PATCH|DELETE /api/pasos/:id`, `PATCH|DELETE /api/medidas/:id`, `DELETE /api/registros/:id`
- `POST /api/logros`, `PATCH|DELETE /api/logros/:id`, `GET /api/archivos/:id`
- `POST /api/comentarios`, `DELETE /api/comentarios/:id`

## Who can do what
Served behind the Hub at `/rumbo/` (signed `X-DB-User`). `DIRECTOR_EMAILS` and admins (`ADMIN_EMAILS`, Hub admins) can write; anyone else with a Hub grant reads and comments.

## Bindings
- `DB` → D1 `rumbo`. `CLUB` → D1 `wineclub-production`, read-only (`src/club.js` only SELECTs).
- `HUB_SESSION_SECRET` from the account Secrets Store. No other secrets.

## Local
`.dev.vars`: `ENVIRONMENT=dev`, `DEV_USER=michael@dosbuhos.com`, `DEV_ADMIN=0`. Then `npx wrangler d1 migrations apply rumbo --local` and `npm run dev`.
