-- Vendors that give only hours to ask for the factura.
ALTER TABLE tickets ADD COLUMN plazo TEXT NOT NULL DEFAULT '';        -- 'hoy', hours ('12'), 'no' (a person said it is not urgent), '' unknown
ALTER TABLE tickets ADD COLUMN vence INTEGER NOT NULL DEFAULT 0;      -- the exact end of that time (ms); 0: only the day in `limite`
ALTER TABLE tickets ADD COLUMN hora TEXT NOT NULL DEFAULT '';         -- HH:MM printed on the ticket
ALTER TABLE tickets ADD COLUMN avisos_u INTEGER NOT NULL DEFAULT 0;   -- urgent emails sent: 1 at once, 2 with little time left
