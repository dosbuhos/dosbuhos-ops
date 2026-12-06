-- A person's choice of priority or tag outranks the grader: re-grading after a new message keeps it.
ALTER TABLE conversaciones ADD COLUMN prioridad_fija INTEGER NOT NULL DEFAULT 0;
ALTER TABLE conversaciones ADD COLUMN area_fija INTEGER NOT NULL DEFAULT 0;
-- The pipeline's history: every status change with the short note the person wrote and who wrote it.
CREATE TABLE IF NOT EXISTS conv_historial (id INTEGER PRIMARY KEY AUTOINCREMENT, conv TEXT NOT NULL, estado TEXT NOT NULL, nota TEXT NOT NULL DEFAULT '', quien TEXT NOT NULL DEFAULT '', en INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS conv_historial_conv ON conv_historial (conv, en);
-- What kind of conversation it is, set by a person: venta | reserva | servicio | proveedor ('' = derived from the tag).
ALTER TABLE conversaciones ADD COLUMN tipo TEXT NOT NULL DEFAULT '';
