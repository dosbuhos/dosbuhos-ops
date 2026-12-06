-- Reseñas: public reviews of the winery (Google first; TripAdvisor and OpenTable later), what Claude reads in each one,
-- and the team's handling of the reply. Reviews are public; the reviewer's display name is kept as Google shows it.
CREATE TABLE IF NOT EXISTS resenas (
  id TEXT PRIMARY KEY,                       -- 'g:<review id>'
  fuente TEXT NOT NULL DEFAULT 'google',
  autor TEXT NOT NULL DEFAULT '',
  autor_info TEXT NOT NULL DEFAULT '',       -- "Local Guide · 23 reviews", as shown
  estrellas INTEGER NOT NULL,
  texto TEXT NOT NULL DEFAULT '',
  fecha INTEGER NOT NULL,                    -- epoch ms; estimated from "hace 2 meses" until the API gives the exact time
  fecha_exacta INTEGER NOT NULL DEFAULT 0,
  respuesta TEXT NOT NULL DEFAULT '',        -- the owner's public reply, if any
  respuesta_fecha INTEGER,
  extras TEXT NOT NULL DEFAULT '{}',         -- Google's optional fields: food / service / atmosphere scores, meal type, price
  muestra INTEGER NOT NULL DEFAULT 0,        -- 1 = sample data for the design, never mixed with real reviews in a report
  vista INTEGER NOT NULL,                    -- first seen
  actualizada INTEGER NOT NULL,
  firma TEXT NOT NULL DEFAULT '',            -- text|stars|reply: a change sends it back to be read
  -- What Claude read in it (src/resenas.js)
  analizada INTEGER,
  intentos INTEGER NOT NULL DEFAULT 0,
  idioma TEXT NOT NULL DEFAULT '',
  sentimiento TEXT NOT NULL DEFAULT '',      -- positivo | mixto | negativo
  resumen TEXT NOT NULL DEFAULT '',
  temas TEXT NOT NULL DEFAULT '[]',          -- [{tema, tono: 'pos'|'neg', cita}]
  personal TEXT NOT NULL DEFAULT '[]',       -- [{nombre, tono, cita}] as written; matched to the roster on read
  origen TEXT NOT NULL DEFAULT '',           -- only when the review says it ("venimos de Monterrey")
  pais TEXT NOT NULL DEFAULT '',
  ocasion TEXT NOT NULL DEFAULT '',
  grupo TEXT NOT NULL DEFAULT '',
  borrador TEXT NOT NULL DEFAULT '',         -- suggested reply in our voice, in the review's language
  prioridad TEXT NOT NULL DEFAULT '',        -- alta | media | baja, for reviews without a reply
  -- The team's handling
  estado TEXT NOT NULL DEFAULT '',           -- '' | respondida | ignorar
  estado_por TEXT NOT NULL DEFAULT '',
  estado_en INTEGER,
  nota TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS resenas_fecha ON resenas (fecha);
CREATE INDEX IF NOT EXISTS resenas_pendientes ON resenas (analizada, intentos);

-- The listing's own numbers (Google's average and count include ratings without text that never appear as reviews).
CREATE TABLE IF NOT EXISTS resenas_fuentes (
  fuente TEXT PRIMARY KEY,
  promedio REAL,
  total INTEGER,
  liga TEXT NOT NULL DEFAULT '',
  ultima INTEGER,
  error TEXT NOT NULL DEFAULT ''
);

-- Who works here, so "Jess", "Jessica" and "la mesera Jessica" count as one person. Managers can edit it in Pulso.
CREATE TABLE IF NOT EXISTS personal (
  nombre TEXT PRIMARY KEY,
  rol TEXT NOT NULL DEFAULT '',
  alias TEXT NOT NULL DEFAULT '[]',          -- other spellings, lower case
  activo INTEGER NOT NULL DEFAULT 1
);
INSERT OR IGNORE INTO personal (nombre, rol, alias) VALUES
  ('Jessica', 'Líder de piso', '["jess","jessica chavarria","jessi","yesica","jesica"]'),
  ('Marcos', 'Mesero', '["marco"]'),
  ('Marina', 'Bar', '[]'),
  ('Sonia', 'Piso, fines de semana', '[]'),
  ('Andrea', 'Piso, fines de semana', '[]'),
  ('Eira', 'Piso, fines de semana', '["eyra","ayra"]'),
  ('Sarahí', 'Piso, fines de semana', '["sarahi","sarai","saray"]'),
  ('Ángel Daniel', 'Sommelier', '["angel","ángel","angel daniel","daniel"]'),
  ('Fernando', 'Mesero', '["fer"]'),
  ('Lalo', 'Chef', '["eduardo"]'),
  ('Michael', 'Director de A&B', '["michael dunlop","mike"]'),
  ('Melanie', 'Eventos', '["mel"]'),
  ('Luis', 'Eventos', '["luis alberto","luis quezada"]');
