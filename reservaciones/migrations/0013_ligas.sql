-- Each person's no-login link, kept so it stays the same between runs and can be read from the database
-- (Eric, 7 Dec 2026: he asked for the links themselves, not only buttons). Refreshed weekly; each is good 60 days.
CREATE TABLE IF NOT EXISTS ligas_personas (
  persona TEXT PRIMARY KEY,         -- key in EQUIPO (luis, diana, ...)
  liga TEXT NOT NULL,               -- https://reservaciones.dos-buhos.workers.dev/s/<signed token>
  creada INTEGER NOT NULL           -- ms
);
