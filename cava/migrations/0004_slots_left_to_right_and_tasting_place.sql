-- Slots now count left to right as you face the rack (slot 1 = far left). The bottles stay where they are; only the numbers flip.
-- Two steps so the one-bottle-per-slot index never sees two bottles on the same number.
UPDATE bottles SET slot = -slot WHERE slot IS NOT NULL;
UPDATE bottles SET slot = 10 + slot WHERE slot < 0;

-- Tastings can be of wines that never entered the cave: where it was tasted (AOC, San Miguel, a dinner…).
ALTER TABLE tastings ADD COLUMN place TEXT NOT NULL DEFAULT '';
