-- Conversations the house's bots had with guests (Tito Alba on Chatbase today; Bonnie's calls once her API is open),
-- each one graded by Claude: did it answer, was it right, did it flow, and does someone need to follow up.
-- Transcripts and contact details are cleared 120 days after the conversation; the grades stay for the trend.

CREATE TABLE conversaciones (
  id TEXT PRIMARY KEY,                        -- 'cb:' + Chatbase id (later 'bn:' + Bonnie call id)
  canal TEXT NOT NULL,                        -- 'chat' | 'telefono'
  fuente TEXT NOT NULL DEFAULT '',            -- Instagram, Messenger, Widget or Iframe, WhatsApp, ...
  creada INTEGER NOT NULL,                    -- ms
  actualizada INTEGER NOT NULL,               -- ms, last message
  pais TEXT NOT NULL DEFAULT '',
  mensajes INTEGER NOT NULL DEFAULT 0,        -- messages from the guest
  transcripcion TEXT NOT NULL DEFAULT '',     -- JSON [{r:'u'|'b', t, s?}] ('' once purged)
  contacto TEXT NOT NULL DEFAULT '',          -- email or phone the guest wrote, if any ('' once purged)
  firma TEXT NOT NULL DEFAULT '',             -- last activity + message count: a change means grade again
  -- Claude's grade (NULL until graded)
  calificada INTEGER,                         -- ms
  intentos INTEGER NOT NULL DEFAULT 0,        -- failed grading attempts; gives up after 3
  puntaje INTEGER,                            -- 1 (bad) to 5 (excellent)
  resuelta INTEGER,                           -- 1 when the guest got what they came for
  resultado TEXT NOT NULL DEFAULT '',         -- reservo_liga | informado | a_humano | abandono | sin_respuesta | fuera_de_tema
  tema TEXT NOT NULL DEFAULT '',              -- reservas | horarios | precios | vinos | eventos | restaurante | ubicacion | otro
  pregunta TEXT NOT NULL DEFAULT '',          -- what the guest wanted, in one line
  resumen TEXT NOT NULL DEFAULT '',           -- how it went, in one or two lines
  problemas TEXT NOT NULL DEFAULT '[]',       -- JSON [{tipo, cita, arreglo}]
  seguimiento INTEGER NOT NULL DEFAULT 0,     -- 1 when someone from the team should reach out
  motivo TEXT NOT NULL DEFAULT '',            -- why, and what to tell them
  atendida INTEGER                            -- ms, when a manager marked the follow-up done
);
CREATE INDEX conversaciones_creada ON conversaciones (creada);
CREATE INDEX conversaciones_pendientes ON conversaciones (calificada, actualizada);

-- One row per channel: how far the read got and how the last run went.
CREATE TABLE conv_sync (
  canal TEXT PRIMARY KEY,
  historia INTEGER NOT NULL DEFAULT 0,        -- 1 once the last 90 days were read
  last_run_at INTEGER,
  last_ok_at INTEGER,
  last_error TEXT NOT NULL DEFAULT '',        -- in plain words; never a guest's data
  leidas INTEGER NOT NULL DEFAULT 0,          -- conversations read in the last run
  calificadas INTEGER NOT NULL DEFAULT 0      -- conversations graded in the last run
);
INSERT INTO conv_sync (canal) VALUES ('chat');
