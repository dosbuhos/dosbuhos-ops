-- A program's own dates, for one that is neither weekly nor a single run (Eric, 18 Dec 2026: the Círculo's events are
-- not every week; "check the emails that Michael has blasted out"). JSON in TEXT, read by src/plan.js (leerFechas):
-- [{ id, fecha: YYYY-MM-DD or null, mes: YYYY-MM, hora: HH:MM or '', que }]. A program with dates shows on the
-- calendar on those days only.
ALTER TABLE programas ADD COLUMN fechas TEXT NOT NULL DEFAULT '';
