-- From the Guest Center export: the occasion OpenTable lets the guest or host tag (Cumpleaños, Aniversario, Ocasión
-- especial, Noche de cita, Comida de negocios) and the guest's own request ("Sombra por favor", allergies, a dog).
-- The Klaviyo feed has neither; the importer fills them. Deleted with the guest, 90 days after the visit.
ALTER TABLE guests ADD COLUMN occasion TEXT NOT NULL DEFAULT '';
ALTER TABLE guests ADD COLUMN request TEXT NOT NULL DEFAULT '';
