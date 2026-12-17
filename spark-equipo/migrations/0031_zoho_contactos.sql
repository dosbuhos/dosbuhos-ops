-- Zoho's client book: the email and phone each client has in Zoho, read once a day through the ZOHO binding (contacts list).
-- Spark fills an account's empty contact fields with these; what a rep typed always wins.
CREATE TABLE IF NOT EXISTS zoho_contactos (
  id TEXT PRIMARY KEY,          -- Zoho contact_id (orders.cliente_id)
  nombre TEXT NOT NULL,         -- contact_name (the client as orders name it)
  empresa TEXT NOT NULL DEFAULT '',
  persona TEXT NOT NULL DEFAULT '',   -- primary contact person: first and last name
  email TEXT NOT NULL DEFAULT '',
  telefono TEXT NOT NULL DEFAULT '',
  movil TEXT NOT NULL DEFAULT '',
  actualizado TEXT NOT NULL
);
