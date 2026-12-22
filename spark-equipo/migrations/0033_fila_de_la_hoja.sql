-- The row of the rep's CRM tab each contact lives on, so a contact can be corrected in Spark and in the sheet at once
-- (Carlos, 22 Dec 2026: once saved there was no way back to fix it). Empty for rows not in the sheet yet.
ALTER TABLE activity ADD COLUMN fila INTEGER;
ALTER TABLE activity_nuevo ADD COLUMN fila INTEGER;
