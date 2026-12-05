-- Follow-up as a small CRM: a business tag per conversation and the team's own status, note and who did it.
ALTER TABLE conversaciones ADD COLUMN area TEXT NOT NULL DEFAULT '';       -- enoturismo | restaurante | eventos | vino | club | operador | proveedor | prensa | otro
ALTER TABLE conversaciones ADD COLUMN estado TEXT NOT NULL DEFAULT '';     -- '' | pendiente (flagged by staff) | contactado | resuelto | descartado
ALTER TABLE conversaciones ADD COLUMN nota TEXT NOT NULL DEFAULT '';       -- the team's note ("le mandé el paquete de bodas")
ALTER TABLE conversaciones ADD COLUMN atiende TEXT NOT NULL DEFAULT '';    -- who last changed the status (Hub name)
ALTER TABLE conversaciones ADD COLUMN estado_en INTEGER;                   -- when the status last changed (epoch ms)

-- Follow-ups already marked "Listo" count as resolved.
UPDATE conversaciones SET estado = 'resuelto', estado_en = atendida WHERE atendida IS NOT NULL;

-- Tag the conversations graded before the tag existed, from what the grade already says. New grades set it directly.
UPDATE conversaciones SET area = CASE
    WHEN quien = 'evento' OR tema = 'eventos' THEN 'eventos'
    WHEN quien IN ('operador', 'proveedor', 'prensa') THEN quien
    WHEN tema = 'restaurante' THEN 'restaurante'
    WHEN tema = 'vinos' THEN 'vino'
    WHEN tema IN ('reservas', 'horarios', 'precios', 'ubicacion') THEN 'enoturismo'
    ELSE 'otro' END
  WHERE calificada IS NOT NULL;

-- Who handles each tag: the follow-up list for that tag can be sent to them by WhatsApp from Pulso.
CREATE TABLE IF NOT EXISTS responsables (
  area TEXT PRIMARY KEY,                -- one of the tags above
  nombre TEXT NOT NULL DEFAULT '',      -- "Melanie"
  telefono TEXT NOT NULL DEFAULT '',    -- WhatsApp, digits as typed
  actualizado INTEGER
);
