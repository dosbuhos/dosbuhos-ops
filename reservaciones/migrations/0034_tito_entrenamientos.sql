-- Training Tito from Pulso (src/tito-entrenar.js; Eric, 21 Dec 2026: "a button there that only I can press that will
-- tweak his training script ... tell me what improvements you're going to make. And if I okay it, it would go ahead and
-- fix that", and "it would only fix his recent mistakes since the last training update"). One row per proposal:
-- what Claude proposed from the graded chats in [desde, hasta), what was applied, and what Tito held before, to undo it.
CREATE TABLE IF NOT EXISTS tito_entrenamientos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  estado TEXT NOT NULL DEFAULT 'propuesta',      -- propuesta | aplicada | descartada | deshecha
  desde INTEGER NOT NULL,                        -- ms: chats created from here (the last applied training's hasta)
  hasta INTEGER NOT NULL,                        -- ms: the moment of the proposal
  chats INTEGER NOT NULL DEFAULT 0,
  fallas INTEGER NOT NULL DEFAULT 0,
  propuesta TEXT NOT NULL DEFAULT '',            -- JSON { resumen, cambios: [...], preguntas: [...] }
  firma TEXT NOT NULL DEFAULT '',                -- the instructions' fingerprint when proposed: applying needs them unchanged
  aplicados TEXT NOT NULL DEFAULT '',            -- JSON: the change ids applied and the answers given
  instrucciones_antes TEXT NOT NULL DEFAULT '',
  fuente_id TEXT NOT NULL DEFAULT '',            -- Chatbase text source "Pulso · Correcciones de Tito"
  fuente_antes TEXT NOT NULL DEFAULT '',
  fuente_despues TEXT NOT NULL DEFAULT '',
  por TEXT NOT NULL DEFAULT '',
  creado INTEGER NOT NULL,
  aplicado INTEGER,
  aplicado_por TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS tito_entrenamientos_estado ON tito_entrenamientos(estado, hasta);
