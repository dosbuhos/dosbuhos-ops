# Cava · San Antonio

The wine cave in San Antonio that Eric and Diane share. English UI (it's a personal cave, not a staff app).

- **Cave**: the rack map. Rows 0 (floor under the rack, ~8 sparkling bottles) to 8, slots 1 (far left) to 9. Tap a slot to open, taste or pull. Bottles kept off the rack (Floor, a case…) show standing up below it; "Rack it" moves one into an open slot.
- **Bottles**: search and filter (type, bought by, check first). Each wine shows where its bottles are and who bought them.
- **Wine**: label photo, swipe to the next wine, bottles with a "Bought by" tag (Eric, Diane, Both), about, tastings, notes, edit.
- **Taste**: quick notes — tasters, look, aromas by family, structure 1–5, score /100, drink window, impression.
- **Tasted**: ranking by latest score and every tasting. *New tasting* takes any wine, including ones that never enter the cave (saved with no bottles, with where it was tasted).
- **Add**: an existing or new wine, bought by, how many, and the open slots on the rack.
- **Pull**: reason, then optional tasting; Undo for 10 seconds.

Routes: `GET /api/cave`, `GET|PATCH /api/wine/:id`, `POST /api/wines` (a wine with no bottles), `POST /api/bottles`, `PATCH /api/bottle/:id`, `POST /api/bottle/:id/pull|undo`,
`POST /api/wine/:id/notes`, `DELETE /api/note/:id`, `POST /api/wine/:id/tastings`, `DELETE /api/tasting/:id`, `GET /api/tastings`,
`PUT /api/wine/:id/photo`, `GET /api/photo/label/…` (falls back to the starter crops in `public/labels/`).

Bindings: D1 `cava` (DB), R2 `cava-fotos` (FOTOS), `HUB_SESSION_SECRET` from the Secrets Store. Behind the Hub at `/cava/`.
Secrets: none. Seed: `migrations/0002_seed.sql` is the cave as loaded on Dec 14, 2026 (59 bottles).
