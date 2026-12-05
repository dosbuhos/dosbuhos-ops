-- The first count of a SKU is its opening balance, not a difference against zero.
-- Without this, day one asks the almacenista for a reason and a photo on every single wine.
ALTER TABLE conteo_linea ADD COLUMN primero INTEGER NOT NULL DEFAULT 0;
