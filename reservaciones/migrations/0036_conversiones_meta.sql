-- Reservations sent to Meta's Conversions API (src/conversiones-meta.js, Eric 22 Dec 2026). Only which event went and
-- when: no guest data is kept here (it stays in guests, and leaves only hashed).
CREATE TABLE IF NOT EXISTS meta_conversiones (
  evento_id TEXT PRIMARY KEY,          -- <confirmation_id>-reserva | <confirmation_id>-visita: Meta's dedup key too
  evento TEXT NOT NULL,                -- Schedule | Purchase
  enviado_at INTEGER NOT NULL,
  prueba INTEGER NOT NULL DEFAULT 0    -- 1 while META_TEST_EVENT_CODE was set (Events Manager → Test events)
);
CREATE TABLE IF NOT EXISTS meta_conversiones_estado (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  ultimo_at INTEGER, ok_at INTEGER,
  error TEXT NOT NULL DEFAULT ''       -- Meta's message in plain words; never a guest's data or the token
);
