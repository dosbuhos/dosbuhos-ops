-- Contacts logged in the app are also appended to the rep's tab of the CRM sheet. en_hoja = 1 once they are there; from then
-- on the sheet copy is the one Spark keeps (the hourly sync replaces it), so the app row is dropped at the next sync.
ALTER TABLE activity ADD COLUMN en_hoja INTEGER NOT NULL DEFAULT 0;
