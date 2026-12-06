-- Working without signal. A phone that counted offline sends the count later, possibly more than once.
-- uid: the phone's own id for that count or movement, so a retry is recognised instead of saved twice.
-- tomado_at: when the count was actually taken on the floor (cerrado_at is when the server got it).
-- por_explicar: a difference found when the count reached the server with nobody there to say why; it waits
-- in "Por explicar" for the person who counted.
ALTER TABLE conteo ADD COLUMN uid TEXT;
ALTER TABLE conteo ADD COLUMN tomado_at TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS conteo_uid ON conteo (uid);
ALTER TABLE conteo_linea ADD COLUMN por_explicar INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS linea_por_explicar ON conteo_linea (por_explicar);
ALTER TABLE movimiento ADD COLUMN uid TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS movimiento_uid ON movimiento (uid);
