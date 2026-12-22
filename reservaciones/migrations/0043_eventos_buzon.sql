-- The events app's Buzón and Tareas, as in Spark (Eric, 22 Dec 2026: "Let's build that Spark functionality in here").
-- A question is written by Pulso (de = 'pulso', `clave` keeps it from being asked twice), by a boss for the seller
-- (para = persona) or by the seller for the bosses (para = 'direccion'). No client data lives here beyond a name.
CREATE TABLE IF NOT EXISTS ev_preguntas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  persona TEXT NOT NULL,                         -- whose app it belongs to (key of EQUIPO)
  para TEXT NOT NULL,                            -- the persona, or 'direccion'
  de TEXT NOT NULL,                              -- 'pulso' or who wrote it
  clave TEXT NOT NULL,                           -- one per fact and episode: frio:<conv>:<last move>
  tipo TEXT NOT NULL,                            -- src/buzon-eventos.js TIPOS
  ref TEXT NOT NULL DEFAULT '',                  -- the lead, sale, visit or history line it is about
  mes TEXT NOT NULL DEFAULT '',                  -- YYYY-MM, when it is about a month's score
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL DEFAULT '',
  creada INTEGER NOT NULL,
  vence TEXT NOT NULL DEFAULT '',                -- YYYY-MM-DD
  vista INTEGER,                                 -- ms, first time the person opened the Buzón with it there
  vista_en TEXT NOT NULL DEFAULT '',             -- telefono | computadora
  opcion TEXT NOT NULL DEFAULT '',
  respuesta TEXT NOT NULL DEFAULT '',
  dato TEXT NOT NULL DEFAULT '',                 -- amount or date that came with the answer
  hasta TEXT NOT NULL DEFAULT '',                -- "later": not asked again before this day
  respondida INTEGER,
  respondio TEXT NOT NULL DEFAULT '',
  decidida TEXT NOT NULL DEFAULT '',             -- '' | si | no: the owner's word on an answer that moves sales or points
  decidio TEXT NOT NULL DEFAULT '',
  nota_dir TEXT NOT NULL DEFAULT '',             -- what the owner wrote when he sent it back
  leida INTEGER,                                 -- ms, who asked saw the answer
  cerrada INTEGER,                               -- ms, the fact it asked about went away on its own
  UNIQUE (persona, clave)
);
CREATE INDEX IF NOT EXISTS ev_preguntas_ref ON ev_preguntas (persona, tipo, ref);
CREATE TABLE IF NOT EXISTS ev_tareas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  persona TEXT NOT NULL,
  titulo TEXT NOT NULL,
  detalle TEXT NOT NULL DEFAULT '',
  prioridad TEXT NOT NULL DEFAULT 'Normal',      -- Alta | Normal | Baja
  vence TEXT NOT NULL,
  de TEXT NOT NULL,
  creada INTEGER NOT NULL,
  vista INTEGER,
  hecha INTEGER,
  nota TEXT NOT NULL DEFAULT '',
  pide_fecha TEXT NOT NULL DEFAULT '',           -- another date he asks for; it moves only when a boss accepts
  pide_motivo TEXT NOT NULL DEFAULT '',
  pregunta TEXT NOT NULL DEFAULT '',
  respuesta TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ev_tareas_persona ON ev_tareas (persona, hecha);
