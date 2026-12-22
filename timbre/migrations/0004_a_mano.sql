-- Vendors with no portal: the factura is asked for by WhatsApp, email or phone. What a person says about one ticket is
-- remembered for that vendor's next ones.
ALTER TABLE tickets ADD COLUMN whatsapp TEXT NOT NULL DEFAULT '';     -- digits with the country code, ready for wa.me
ALTER TABLE tickets ADD COLUMN a_mano INTEGER NOT NULL DEFAULT 0;     -- 1: asked for directly; -1: somebody said to use the portal; 0: nobody said
