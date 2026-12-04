# Overview

Somma · Academia de Servicio is an internal training PWA for hospitality staff at Dos Búhos winery/restaurant. The platform provides training modules on wine, service, and pairing, tracks staff progress, and fosters a competitive learning environment through leaderboards and practical sessions.

The project uses a pnpm workspace monorepo with TypeScript, Express 5 for the API, PostgreSQL with Drizzle ORM for the database, and React for the frontend.

## User Preferences

- Premium dark luxury hospitality aesthetic (avoid casino/nightclub/SaaS themes); dark theme is the only theme.
- Theme tokens: background (Somma Navy), card (dark glass), foreground (Ivory), primary/accent (Champagne Gold), muted-foreground (Taupe), destructive (Wine). Subtle gold radial-gradient texture for depth.
- Bright utility colors and hard-coded hex values should be migrated to translucent theme tokens; semantic red/green (quiz correctness, admin toasts) as low-saturation overlays. Exception: the login page keeps hand-tuned hard-coded colors/rgba glosses for its hero feel.
- Typography: Cormorant Garamond serif for display, Inter sans for body.
- Branding: vector-path serif "S" logo (`favicon.svg` + `<SommaLogo />`); a small 40px SOMMA logo (`somma-logo.png`) above the eyebrow + title on each top-level interior page; compact page header with a thin gold under-rule; navy bottom navigation with champagne-gold active states.
- Home page: compact luxury layout — action row with bell + gold-bordered avatar (logout), centered SOMMA logo (~92px), greeting "Bienvenido" + user's name; "Mi Progreso" card with 5px gold gradient bars and "Nivel N · Name" pills; separate 3-tile stat row (Quiz / Prácticas / Flashcards) with centered gold lucide icons; "Tabla de Honor" with 3 highlight tiles over a ranked list.
- Mobile: no horizontal scroll or phantom vertical space — root CSS `width:100%; max-width:100%; overflow-x:hidden`, `box-sizing:border-box`, `img,video` max-width 100%, `min-h-screen`/`h-screen` overridden to `100dvh`.
- Accessibility touches: champagne `:focus-visible` ring on admin login inputs; "Cómo Funciona" toggle has `aria-expanded` + `aria-controls`; interactive badges inside clickable cards use `<span role="button">` + `stopPropagation` (never nested `<button>`).
- Resource "Visto" state is toggleable (DELETE /api/progress/resource/{resourceId} to unmark).
- "Mi Progreso" shows Videos (hidden when no video resources) and Lecturas bars — both display-only; videos and lecturas do not count toward the leaderboard score or wine/service completion.
- When fanning out many small queries to Supabase, server code must use sequential `await`s instead of `Promise.all` to avoid SCRAM authentication issues.

## System Architecture

### Monorepo Structure and Technologies

- **Monorepo Tool**: pnpm workspaces
- **Node.js**: Version 24
- **TypeScript**: Version 5.9
- **API Framework**: Express 5
- **Database**: PostgreSQL with Drizzle ORM
- **Validation**: Zod (v4) and `drizzle-zod`
- **API Codegen**: Orval for generating API hooks from OpenAPI spec
- **Build Tool**: esbuild (CJS bundle)
- **Frontend**: React with Vite for `dos-buhos` artifact
- **Routing**: Wouter v3 with a flat route structure in `App.tsx`
- **Authentication**: JWT (HS256, 7d expiration) bearer tokens, bcrypt-hashed passwords. Tokens in `localStorage["auth_token"]`, sent via `Authorization: Bearer`; server also sets an `httpOnly` cookie. Legacy SHA256+salt hashes auto-upgrade on login.
- **Content Management**: Training content is parsed from `artifacts/api-server/training-content.md` on server startup and served via `/api/content`. The live source of truth is the latest `content_versions` DB row (see `.agents/memory/content-publishing.md` for the publish protocol).
- **Database Schema**: `users`, `lesson_completions`, `quiz_scores`, `practical_sessions`, `flashcard_sessions`, `certifications`, `resource_completions`, `activity_log`, `table_reading_attempts` (all FK → `users` with `ON DELETE CASCADE`), plus `app_settings` (key/value config such as `signup_invite_code`). Indexes on `user_id`, lookup keys, and timestamps.
- **API Server Middleware**: `helmet`, CORS allowlist (FRONTEND_URL + REPLIT_DOMAINS), body limit 1mb, central JSON error handler that hides stack traces.
- **Rate Limiting**: `/api/auth/*` 30 req / 15 min; other `/api/*` 300 req / min.
- **DB Integrity**: Idempotent inserts via unique constraints + `onConflictDoNothing` for lessons, practical sessions, and certifications. Quiz attempts and table-reading attempts are append-only.
- **Health Check**: `GET /api/healthz` and `/api/health` run `select 1` and return 503 on DB failure.
- **Seeding**: `pnpm --filter @workspace/scripts run seed` upserts admin and staff users with hashed passwords.

### Stability Rules (never break these)

- Lesson titles slugify into ids stored in `lesson_completions` — shipped titles must NEVER change (wine lessons, brand story chapters, service lessons, library lessons).
- Quiz titles slugify (accents stripped) into ids stored in `quiz_scores` — shipped quiz titles must never change.
- Frozen id sets: food quiz `fq1–fq15`; reading article `lectura-*` ids; table-reading scenario ids 1–18. Never change an id once shipped; orphaned old ids in the DB are harmless because all counters intersect with the current id set.
- Client and server both intersect completions with current content ids, so removing content never inflates progress. Existing certifications are never revoked.
- Quiz questions defined on the frontend must stay in lockstep with server grading in `progress.ts` (correctIndex lists mirrored).
- Owner review docs: rerun `node content-review/generate.mjs` after fact/content changes and `node content-review/generate-lecturas.mjs` after reading-library edits. Paper lesson book: rerun `node content-review/generate-lesson-book.mjs` (outputs `content-review/Somma-Libro-de-Lecciones.md`; quizzes without answers, scenario key in Appendix C).

## Key Features

- **Auth & signup**: JWT auth, profile management, and invite-gated self-signup via one shareable team link (`/registro?invite=CODE`); the code lives in `app_settings` (`signup_invite_code`), generated lazily, validated case-insensitively at `/api/auth/signup` (403 on mismatch). Admins view/copy/regenerate the link from the Usuarios tab. New-member awareness is in-app only (admin Equipo report, join date, "Nuevo" ≤7 days badge).
- **Admin panel**: Equipo, Usuarios, and Contenido tabs; user management (create, edit, delete, reset password); practical-session checklist; Lectura de Mesa report.
- **Wine training** (28 lessons): Brand Story "Historia Dos Búhos" (4 chapters, counts toward wine progress) + 5 modules — Fundamentos del Vino (6), Cómo Catar Vino (5), Servicio del Vino (5), Maridaje Básico (4), Venta Natural (4). Brand story `Content:` values support `||` as a paragraph separator (rendered pre-line; renderer is plain text — no `**` markdown). Current award facts: Oro Bacchus 2025 (Tempranillo, Vino Naranja), Doble Oro CMB 2024 (Grenache), Oro Los Angeles International Wine Awards 2025 (Moscato Giallo Pet Nat). Organic claim wording: "uno de los pocos viñedos en México" (Oregon Tilth).
- **Wine catalog**: "Nuestros Vinos" (24 wines in 4 lines) in `WineGuide.tsx`, rendered inside /wine as a read-through reference (excluded from progress) and as the Aprender "Guía" tab.
- **Service training** (74 lessons, 7 modules): Fundamentos del Servicio, Lectura de Mesa, Conocimiento del Menú, Scripts de Piso, and others, ending with the Hospitality Library. The Scripts de Piso module (8 lessons, module key `Floor Scripts`: bienvenida/agua, vino al ordenar, platillo estrella del día (daily chef check + high-ticket via pairing story, e.g. wagyu→Aglianico), segunda copa, al centro, postres, carajillo, cumpleaños+metas) is intentionally MENU-LAYER: its KeyPhrases are verbatim owner floor scripts with named dishes/wines/prices — edit them when the menu or prices change. Lessons have an `Explanation:` paragraph ("Explicación" card) and a `Format:` key (`steps` = numbered "Pasos" | `bullets` = "Puntos Clave" with gold dots).
- **Hospitality Library** (45 lessons): 9 books × 5 lessons, grouped into 3 tiers (Nivel 1 · Hospitalidad Esencial, Nivel 2 · Habilidades de Servicio, Nivel 3 · Mentalidad); config in `LIBRARY_TIERS` in `service.tsx`. Lessons carry a `Book:` key; the English `key` matches `lesson.book` while the Spanish `title` is display-only. Each book is a single-open accordion card; lesson-detail breadcrumb and "Lección X de Y" scope to the book.
- **Lectura de Mesa trainer** at /table-reading: 18 bilingual scenarios (ids 1–18 frozen; wine_glass 5 / plate_progress 5 / body_language 4 / occasion 4) in `api-server/src/data/tableReadingScenarios.ts`. ES-primary with EN toggle (localStorage `table_reading_lang`); options shuffled client-side, original index submitted; server derives correctness and appends to `table_reading_attempts` (append-only — first-attempt accuracy must stay honest). "Mastered" = correct at least once. Attempts do NOT count toward the leaderboard and never write `activity_log`. Admin Equipo card shows staff-only aggregates (admin attempts filtered out): per-user mastered X/18, first-attempt %, weakest category. Endpoints: GET /table-reading/scenarios, POST /table-reading/attempts, GET /table-reading/my-stats, GET /admin/table-reading.
- **Pairing guide** (dish-to-wine and wine-to-dish): dishes with alternative wines use `AltWhyItWorks`/`AltGuestScript` keys rendered as muted "Alternativa" cards; primary `WhyItWorks` covers only the primary wine. Pet-Nat must be explained as short for Pétillant Naturel (método ancestral).
- **Menu-proofing rule**: educational content (lessons + ALL quiz questions) uses dish archetypes only — with ONE exception: `Floor Scripts` module lessons are menu-layer by design (verbatim owner scripts naming dishes/wines/prices, e.g. wagyu→Aglianico); their quiz questions must still be archetype-only. Otherwise: ("corte graso e intenso", "platillo fresco y ácido"…) — never named menu dishes. The 5 pairing anchors: Fresco/ácido→Chenin · Graso→Aglianico · Ave herbal→Cab Franc · Masa/especias→Syrah joven · Mesa variada→Tempranillo Rosé. The menu layer (Dish entries, wine Pairings, guest scripts, most food flashcards) intentionally keeps named dishes and is what gets edited when the menu changes.
- **Quizzes**: 14 wine quizzes / 60 questions and 17 service quizzes / 70 questions (incl. "Scripts de Piso", 10 protocol questions — archetype-safe), all with Spanish titles; wine picker lists Dos Búhos-specific quizzes (Historia, Terroir, Nuestros Estilos, Líneas) before general topics; service picker groups 9 per-book "Biblioteca — <title>" quizzes (4Q each) under a "Biblioteca de Hospitalidad" header. `practice.tsx` shows a QuizPickerView per section with question counts and per-quiz best-score badges (gold ≥80%). `progress.ts` grades against the submitted quizId's own questions (legacy fallback for flattened-length submissions) and computes section proficiency as an AGGREGATE: per-quiz bests averaged over ALL current quiz ids with unattempted = 0, so acing 1 of 13 shows ~8%. Home Quiz tile = mean of wine and service aggregates. Missed-question localStorage merges per section; skipped when `submitToServer={false}` (daily challenge mixes sections).
- **Food & maridaje quiz**: 15 static menu-proof questions (section "food", quizId "food-maridaje", ids fq1–fq15 frozen) defined in `practice.tsx` and mirrored in `progress.ts`.
- **Practice tools**: flashcards with session tracking, 10 guest scripts, pocket guide (incl. "Cata, Decantación y Maridaje" card in servicio tab), daily challenge mixing wine, service, and food questions.
- **Biblioteca de Lecturas** (Aprender → Lecturas tab): 40 curated free web articles in 10 themed collapsible sections (`READING_SECTIONS` in resources.tsx), all collapsed by default. `ReadingArticle` = `{id, title, source, link, hook, readTime, language}` — the `hook` is ALWAYS a question, never a summary (hard rule: no descriptive blurb on cards); section + in-section order is pedagogical — never sort. One English article gets an "EN" tag. "Leer artículo" auto-marks read; "Marcar leído"/"Leído" toggles. Ids are stable `lectura-*` strings in `resource_completions` (resourceType "article"); activity feed humanizes them as "leyó un artículo de la biblioteca".
- **Aprender page**: four tabs — Inicio (teaser cards) / Videos (25 curated Spanish wine videos, YouTube/Vimeo, toggleable completion) / Lecturas / Guía (shared `WineGuide`).
- **Leaderboard & team**: staff leaderboard from progress, quiz scores, and practicals; "Nivel del Equipo" home card with team-wide averages and badge (Iniciando → Sommelier); 12 practical sessions across three tracks completed via admin checklist.
- **Connecteam integration**: `GET /api/integrations/dos-buhos/team-progress` — read-only, machine-to-machine, protected by static bearer token (`TEAM_PROGRESS_TOKEN` secret; 503 when unset, 401 on bad token, timing-safe compare). Returns staff-only (role='staff') `{updatedAt, members[]}` with 0-100 `wineProgress`/`serviceProgress`/`attendanceProgress` (verified practicals/12) and `quizAverage` (mean of wine+service aggregates). Matching key is the Somma user `id` (accounts have no email field). Uses `getUserProgress(userId, {readOnly:true})` — readOnly skips the auto-certification insert so integration polling never writes.
- **Team activity feed**: bell icon opens a bottom sheet with the last 20 activities from `activity_log`, humanized into Spanish (GET /api/activity/recent); ids resolved to real accented titles from parsed content; unread state via localStorage `activity_last_seen` with a gold dot badge.

## External Dependencies

- **PostgreSQL**: Primary database (Supabase as provider; the app handles Supabase pooler port rewriting).
- **Drizzle ORM**, **Zod**, **Orval**, **Express**, **Wouter**.
- **bcrypt** (password hashing), **jsonwebtoken** (JWT), **helmet** (security headers), **CORS**.
- **postgres-js** (`postgres` package) with `drizzle-orm/postgres-js`.
- **YouTube/Vimeo**: external video hosting for training resources.
- **ImageMagick**: image asset processing (e.g., `somma-logo.png`).
