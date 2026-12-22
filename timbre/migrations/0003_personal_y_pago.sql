-- Personal expenses (all or part of a ticket), who paid, and categories a person chose (reused for the same vendor).
ALTER TABLE tickets ADD COLUMN personal INTEGER NOT NULL DEFAULT 0;   -- the whole purchase was personal
ALTER TABLE tickets ADD COLUMN parte REAL NOT NULL DEFAULT 0;         -- or only this much of it
ALTER TABLE tickets ADD COLUMN pago TEXT NOT NULL DEFAULT '';         -- 'empresa' | 'persona' | '' (nobody said: the company)
ALTER TABLE tickets ADD COLUMN cat_manual INTEGER NOT NULL DEFAULT 0;
UPDATE tickets SET pago='persona' WHERE reembolso<>'';
CREATE INDEX tickets_cat_manual ON tickets(cat_manual) WHERE cat_manual=1;
