-- Tasting follows WSET's systematic approach: colour, nose intensity, quality, "open another?", mousse for sparkling,
-- and the tasting note written from the taps. Sweetness now uses WSET's six steps (dry … luscious).
ALTER TABLE tastings ADD COLUMN colour TEXT NOT NULL DEFAULT '';
ALTER TABLE tastings ADD COLUMN nose INTEGER;
ALTER TABLE tastings ADD COLUMN mousse INTEGER;
ALTER TABLE tastings ADD COLUMN quality TEXT NOT NULL DEFAULT '';
ALTER TABLE tastings ADD COLUMN again TEXT NOT NULL DEFAULT '';
ALTER TABLE tastings ADD COLUMN note TEXT NOT NULL DEFAULT '';
