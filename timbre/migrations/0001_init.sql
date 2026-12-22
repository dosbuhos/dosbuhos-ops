-- Timbre: every purchase that needs a factura, from a photographed ticket (canal 'fisico'), an online purchase ('linea') or a US receipt ('eeuu', which has no factura
-- and is only paid back). Any of them can also be owed to the person who paid it (reembolso).
CREATE TABLE tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  folio TEXT NOT NULL UNIQUE,
  canal TEXT NOT NULL DEFAULT 'fisico' CHECK (canal IN ('fisico','linea','eeuu')),
  tipo TEXT NOT NULL DEFAULT '',            -- 'vuelo' for airline tickets
  estado TEXT NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo','leyendo','tramite','enviada','facturado','manual','pedida','sin_factura','duplicado','recibo','espera')),
  motivo TEXT NOT NULL DEFAULT '',          -- captcha, login, vencido, datos, sin_portal, sin_archivo, error
  motivo_texto TEXT NOT NULL DEFAULT '',
  creado INTEGER NOT NULL, actualizado INTEGER NOT NULL,
  creado_por TEXT NOT NULL DEFAULT '', nombre TEXT NOT NULL DEFAULT '',
  comercio TEXT NOT NULL DEFAULT '', rfc_emisor TEXT NOT NULL DEFAULT '',
  correo_vendedor TEXT NOT NULL DEFAULT '', telefono TEXT NOT NULL DEFAULT '',
  fecha TEXT NOT NULL DEFAULT '', total REAL, iva REAL, propina REAL, moneda TEXT NOT NULL DEFAULT 'MXN',
  tarjeta TEXT NOT NULL DEFAULT '',         -- last four digits printed on the ticket, never more
  categoria TEXT NOT NULL DEFAULT '', nota TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '', qr TEXT NOT NULL DEFAULT '',
  datos TEXT NOT NULL DEFAULT '{}',         -- the codes this vendor asks for: { "Folio": "...", "Clave de reservación": "..." }
  limite TEXT NOT NULL DEFAULT '',          -- last day to ask for it, when known
  foto_key TEXT NOT NULL DEFAULT '', pantalla_key TEXT NOT NULL DEFAULT '',
  xml_key TEXT NOT NULL DEFAULT '', pdf_key TEXT NOT NULL DEFAULT '',
  uuid TEXT, factura_total REAL,
  intentos INTEGER NOT NULL DEFAULT 0, corrida INTEGER NOT NULL DEFAULT 0,
  reembolso TEXT NOT NULL DEFAULT '' CHECK (reembolso IN ('','pendiente','pagado')),
  a_quien TEXT NOT NULL DEFAULT '',         -- who paid it out of pocket
  pagado_en TEXT NOT NULL DEFAULT '', pagado_como TEXT NOT NULL DEFAULT '', pagado_ref TEXT NOT NULL DEFAULT '', pagado_por TEXT NOT NULL DEFAULT '',
  origen_ref TEXT UNIQUE,                   -- 'gmail:<id>' for purchases found in email: the weekly check never adds one twice
  avisado INTEGER                            -- when it last went out in a roll-up
);
CREATE UNIQUE INDEX tickets_uuid ON tickets(uuid) WHERE uuid IS NOT NULL;
CREATE INDEX tickets_estado ON tickets(estado);
CREATE INDEX tickets_reembolso ON tickets(reembolso);
CREATE INDEX tickets_fecha ON tickets(fecha);
CREATE TABLE historial (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  en INTEGER NOT NULL, quien TEXT NOT NULL DEFAULT 'Timbre', texto TEXT NOT NULL
);
CREATE INDEX historial_ticket ON historial(ticket_id);
-- What worked on each vendor's portal, handed to the robot next time.
CREATE TABLE portales (
  host TEXT PRIMARY KEY, comercio TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', notas TEXT NOT NULL DEFAULT '',
  exitos INTEGER NOT NULL DEFAULT 0, fallos INTEGER NOT NULL DEFAULT 0, actualizado INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL DEFAULT '');
INSERT INTO ajustes (clave, valor) VALUES ('brenda_nombre','Brenda'), ('brenda_correo',''), ('resumen_dias','2'), ('resumen_ultimo','0');
