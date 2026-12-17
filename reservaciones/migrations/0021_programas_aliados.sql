-- Who a program is done with (a guest chef, a hotel, a brand, a festival, creators) and how it gets out, step by step
-- (Eric, 17 Dec 2026: not alone, and not only Facebook ads and Klaviyo). difusion holds one step per line.
ALTER TABLE programas ADD COLUMN aliados TEXT;
ALTER TABLE programas ADD COLUMN difusion TEXT;
