-- Facturas that arrive by email, requests that were never answered, and the audit of card statements.
ALTER TABLE tickets ADD COLUMN pedida_en INTEGER;          -- when a person asked for it: after five quiet days it comes back
-- Every factura made out to us that reached the facturación mailbox; the files stay in Gmail until one matches a purchase.
CREATE TABLE facturas_correo (
  uuid TEXT PRIMARY KEY, mensaje TEXT NOT NULL, archivo TEXT NOT NULL DEFAULT '',
  emisor_rfc TEXT NOT NULL DEFAULT '', emisor_nombre TEXT NOT NULL DEFAULT '', fecha TEXT NOT NULL DEFAULT '',
  total REAL NOT NULL DEFAULT 0, moneda TEXT NOT NULL DEFAULT 'MXN', recibido INTEGER NOT NULL, ticket_id INTEGER
);
CREATE INDEX facturas_correo_ticket ON facturas_correo(ticket_id);
CREATE TABLE correos_vistos (id TEXT PRIMARY KEY, en INTEGER NOT NULL);
-- A card statement: its charges are kept, the file is deleted once read. Only the last four digits of the card.
CREATE TABLE estados_cuenta (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL DEFAULT '', tarjeta TEXT NOT NULL DEFAULT '',
  desde TEXT NOT NULL DEFAULT '', hasta TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'leyendo' CHECK (estado IN ('leyendo','listo','error')), error TEXT NOT NULL DEFAULT '',
  archivo_key TEXT NOT NULL DEFAULT '', subido INTEGER NOT NULL, subido_por TEXT NOT NULL DEFAULT ''
);
CREATE TABLE cargos (
  id INTEGER PRIMARY KEY AUTOINCREMENT, estado_id INTEGER NOT NULL REFERENCES estados_cuenta(id) ON DELETE CASCADE,
  fecha TEXT NOT NULL, comercio TEXT NOT NULL, monto REAL NOT NULL, moneda TEXT NOT NULL DEFAULT 'MXN', categoria TEXT NOT NULL DEFAULT 'otros',
  -- falta: no factura and nobody asked; pedida: in Timbre, on its way; ok: has its factura; no_lleva: none to get
  estado TEXT NOT NULL DEFAULT 'falta' CHECK (estado IN ('falta','pedida','ok','no_lleva')), a_mano INTEGER NOT NULL DEFAULT 0,
  ticket_id INTEGER, uuid TEXT, factura TEXT NOT NULL DEFAULT ''
);
CREATE INDEX cargos_estado ON cargos(estado_id);
