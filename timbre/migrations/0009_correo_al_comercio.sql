-- Asking the vendor by email from facturacion@dosbuhos.com.
ALTER TABLE tickets ADD COLUMN correo_en INTEGER NOT NULL DEFAULT 0;      -- when the last request went out (ms)
ALTER TABLE tickets ADD COLUMN correo_hilo TEXT NOT NULL DEFAULT '';     -- its Gmail thread: an answer without the factura is shown on the ticket
ALTER TABLE portales ADD COLUMN no_sirve INTEGER NOT NULL DEFAULT 0;     -- 1: an address printed on tickets that is not for facturas (a survey, a menu)
