-- The inbox Diana works: Claude suggests the team for each new conversation, a person confirms it (or changes it,
-- ignores it, or joins it to the same person's other conversation). Until then it waits in "Por repartir".
ALTER TABLE conversaciones ADD COLUMN ruta_en INTEGER;                     -- when a person confirmed the team (NULL = only Claude's guess)
ALTER TABLE conversaciones ADD COLUMN ruta_por TEXT NOT NULL DEFAULT '';   -- who confirmed it (Hub name)
ALTER TABLE conversaciones ADD COLUMN unida_a TEXT NOT NULL DEFAULT '';    -- joined into this conversation (same person, same request)

-- What a person already handled counts as routed: anything past "Por atender", a tag someone fixed, someone assigned.
-- Untouched open conversations stay in "Por repartir" so each gets an owner.
UPDATE conversaciones SET ruta_en = COALESCE(estado_en, actualizada), ruta_por = 'Antes de la bandeja'
  WHERE estado NOT IN ('', 'pendiente') OR area_fija = 1 OR asignado <> '';
