-- What the SAT says about each factura, and the other photos of a ticket too long for one.
ALTER TABLE tickets ADD COLUMN sat_estado TEXT NOT NULL DEFAULT '';   -- 'vigente' | 'en_proceso' (vendor asked to cancel) | 'no_encontrado' | 'cancelado'
ALTER TABLE tickets ADD COLUMN sat_visto INTEGER NOT NULL DEFAULT 0;  -- last time it was asked
ALTER TABLE tickets ADD COLUMN fotos TEXT NOT NULL DEFAULT '[]';      -- R2 keys of the second photo on
ALTER TABLE tickets ADD COLUMN releer INTEGER NOT NULL DEFAULT 0;     -- a photo was added after the first read
