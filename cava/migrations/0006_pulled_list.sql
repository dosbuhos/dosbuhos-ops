-- The Pulled list (Tasted → Pulled): a pulled bottle can be taken off that list without deleting its history.
ALTER TABLE bottles ADD COLUMN hidden_at INTEGER;
