-- A flyer posted from Pulso to the Page's Facebook and Instagram (src/publicar.js; Eric, 20 Dec 2026: "post it to
-- Facebook and Instagram directly through the app"). One row per press of "Publicar": what was posted, where, by whom,
-- and what Meta answered. `llave` is the unguessable name of the public copy of the picture Meta fetches
-- (/pub/<llave>.jpg), good for two days.
CREATE TABLE IF NOT EXISTS flyer_publicaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  flyer_id INTEGER NOT NULL,
  llave TEXT NOT NULL UNIQUE,
  texto TEXT NOT NULL DEFAULT '',
  redes TEXT NOT NULL DEFAULT '',             -- 'facebook,instagram'
  facebook TEXT NOT NULL DEFAULT '',          -- the post's id once posted
  instagram TEXT NOT NULL DEFAULT '',         -- the media's id once posted
  enlace_fb TEXT NOT NULL DEFAULT '',
  enlace_ig TEXT NOT NULL DEFAULT '',
  error TEXT NOT NULL DEFAULT '',
  por TEXT NOT NULL DEFAULT '',
  creado INTEGER NOT NULL,
  vence INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS flyer_publicaciones_flyer ON flyer_publicaciones(flyer_id);
