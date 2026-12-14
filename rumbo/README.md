# Rumbo

The F&B director's guide (Michael): what he is working on, how each initiative is going, and his wins. Built on the Spark Equipo shell.

The screens are in English at Eric's request (Michael's working language), an exception to the house rule of Spanish staff-facing text. Internal codes (stages, areas, types) stay in Spanish so Atalaya can read them.

- **Home** (`#inicio`): overall score, what needs this week's check-in, club sign-ups (read from the wine club database), recent wins.
- **Initiatives** (`#iniciativas`): his deck. Each has a stage (Idea, Planning, Live, Completed, Paused, Closed), a dated next step, milestones, numbers and weekly check-ins. At most `TOPE_ACTIVAS` (10) in Planning or Live. Tracker columns from Eric's Monthly Initiatives Tracker: revenue goal, actual revenue (check-in impact plus won leads), cost to execute, estimated margin, launch date and lessons. A Live initiative with no measured revenue after 60 days is flagged: kill or redesign.
- **CRM** (`#contactos`, a lead at `#c/<id>`): his leads (operators, hotels, planners, private-label accounts, companies) with stage, next step and a history of every touch (call, WhatsApp, email, meeting, note). A lead moved to Won becomes a win. Meetings and visits with operators, hotels and planners feed KPI 7. Also "Wine club sign-ups you closed": he claims new subscriptions from the club system (the club does not record who sold them); the owner sets a commission per sign-up.
- **Ideas**: a library of F&B plays to make or save money (`src/data/biblioteca.json`). Cards with `destacada: true` show starred in a highlighted group at the top (filling the next two months), and initiatives adopted from them are starred too. Adopting one copies its milestones and numbers into the deck. An admin who is not the director suggests instead (lands as an idea).
- **Wins** (`#logros`): wins, with a stage (Proposed, Running, Result), optional link and photo. No number needed.
- **Scorecard** (`#scorecard`): Eric's quarterly F&B Director KPI Scorecard (18 KPIs, 40/30/20/10, each section rated 1–5), computed in `src/kpis.js` (tests in `test/kpis.test.js`) from the Monday reports, the monthly closes, the wine club database, Pulso's Google reviews (`src/resenas.js`, binding RESENAS, read-only), the initiatives and the CRM. Starts on `SCORECARD_DESDE`; its first quarter sets the baselines (Eric can type one instead). Also holds the monthly close.
- **Monday report** (`#reporte/<monday>`): Eric's one-page weekly F&B report, due Mondays before 12:00. Club sign-ups, Google reviews, partners activated and initiatives launched fill in by themselves.
- **Home**: "Your week" first (report, monthly close, 60-day flags, check-ins, next steps, CRM follow-ups, one line for pre-loaded items to confirm), then the scorecard, what his work brings in, guests naming him on Google (from Pulso), autonomy and the club. Tabs: Home, Initiatives (with the Ideas library), CRM, Scorecard, Wins.
- **My role**: the job in one page (`src/data/rol.json`).

Score per initiative, 0–100 (`src/score.js`, tests in `test/`): Pace 30, Progress 30, Result 40. The overall score is the average.

## Routes
- `GET /api/estado` — everything the app paints.
- `POST /api/iniciativas`, `PATCH|DELETE /api/iniciativas/:id`, `POST /api/iniciativas/:id/(pasos|medidas|registros)`
- `PATCH|DELETE /api/pasos/:id`, `PATCH|DELETE /api/medidas/:id`, `DELETE /api/registros/:id`
- `POST /api/logros`, `PATCH|DELETE /api/logros/:id`, `GET /api/archivos/:id`
- `POST /api/comentarios`, `DELETE /api/comentarios/:id`
- `PUT /api/reportes/:monday` (Monday report; `enviar: true` sends it), `PUT /api/cierres/:yyyy-mm` (monthly close), `PUT /api/bases/:kpi` (owner only)

## Who can do what
Served behind the Hub at `/rumbo/` (signed `X-DB-User`). `DIRECTOR_EMAILS` and admins (`ADMIN_EMAILS`, Hub admins) can write; anyone else with a Hub grant reads and comments.

## Bindings
- `DB` → D1 `rumbo`. `CLUB` → D1 `wineclub-production`, read-only (`src/club.js` only SELECTs).
- `HUB_SESSION_SECRET` from the account Secrets Store. No other secrets.

## Local
`.dev.vars`: `ENVIRONMENT=dev`, `DEV_USER=michael@dosbuhos.com`, `DEV_ADMIN=0`. Then `npx wrangler d1 migrations apply rumbo --local` and `npm run dev`.
