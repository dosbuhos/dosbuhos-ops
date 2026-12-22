-- What could not be read for sure, so a close-up is asked for; and what a person typed, which no later reading may change.
ALTER TABLE tickets ADD COLUMN dudas TEXT NOT NULL DEFAULT '[]';     -- ["total","Folio"]
ALTER TABLE tickets ADD COLUMN escrito TEXT NOT NULL DEFAULT '[]';   -- ["total","datos.Folio"]
