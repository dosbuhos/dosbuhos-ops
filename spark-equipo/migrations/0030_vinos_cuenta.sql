-- Which of our wines each account buys: the lines of its Zoho sales orders, read a few orders per sync (through the ZOHO
-- service binding) and kept here. lineas_leidas marks an order already read, also one with no lines.
CREATE TABLE IF NOT EXISTS lineas (
  orden TEXT NOT NULL,          -- orders.id (Zoho salesorder_id)
  vino TEXT NOT NULL,           -- the item's group name in Zoho, else its name
  cantidad REAL NOT NULL DEFAULT 0,
  precio REAL,
  PRIMARY KEY (orden, vino)
);
CREATE TABLE IF NOT EXISTS lineas_leidas (orden TEXT PRIMARY KEY, cuando TEXT NOT NULL);
-- Our wines on the account's list and by the glass, as the rep writes them in the account's form.
ALTER TABLE cuentas ADD COLUMN carta TEXT NOT NULL DEFAULT '';
