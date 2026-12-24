-- Lechuza pictures on request (src/encargos.js, 24 Dec 2026): Claude, working without a browser, queues a prompt here
-- with the D1 tool; the five-minute cron makes the picture with the flyer maker's OpenAI model and key and keeps it in
-- parts, where Claude reads it back. `base` asks for an edit of an earlier request's picture instead of a new one.
CREATE TABLE IF NOT EXISTS lechuza_encargos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prompt TEXT NOT NULL,
  base INTEGER,
  estado TEXT NOT NULL DEFAULT 'pendiente',   -- pendiente | haciendo | listo | error
  error TEXT,
  por TEXT,
  creado INTEGER NOT NULL,
  empezado INTEGER,
  listo INTEGER
);
CREATE TABLE IF NOT EXISTS lechuza_encargo_partes (
  encargo_id INTEGER NOT NULL,
  parte INTEGER NOT NULL,
  datos TEXT NOT NULL,
  PRIMARY KEY (encargo_id, parte)
);
