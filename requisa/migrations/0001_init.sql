-- Requisa — requisiciones de compra y la base de proveedores y precios de Dos Búhos.
-- Two halves that meet at the UUID of a CFDI:
--   1. the requisición: somebody asks, somebody with authority approves, somebody buys, somebody else receives.
--   2. the CFDI ledger: every factura issued to CDB201214N74, with its line items, which is where prices live.
-- A purchase is healthy when both halves exist and point at each other. Everything else is a bandera.

-- ---------- proveedores ----------
CREATE TABLE proveedor (
  rfc            TEXT PRIMARY KEY,
  nombre         TEXT NOT NULL,
  regimen        TEXT,                 -- RegimenFiscal of the emisor, e.g. 612
  cp             TEXT,                 -- LugarExpedicion, a rough location
  categoria      TEXT,                 -- set by us: ferretería, abarrotes, insumos, servicios...
  aprobado       INTEGER NOT NULL DEFAULT 0,  -- on the approved-vendor list
  notas          TEXT,
  primera_compra TEXT,
  ultima_compra  TEXT,
  creado_at      TEXT NOT NULL
);

-- ---------- el catálogo de cosas que compramos ----------
-- One row per thing, however many vendors sell it and however they word it.
-- unidad_base + factor turn "1 bulto" into "20 kg" so prices from different presentations compare.
CREATE TABLE item (
  id           INTEGER PRIMARY KEY,
  nombre       TEXT NOT NULL,
  clave_prodserv TEXT,                 -- SAT product code, the free categorisation
  categoria    TEXT,                   -- ours: limpieza, mascotas, papelería, insumos cocina...
  unidad_base  TEXT,                   -- kg | l | pza | rollo | m
  factor       REAL NOT NULL DEFAULT 1,-- base units inside one purchased unit (20 for a 20 kg bulto)
  factor_fuente TEXT,                  -- 'auto' (read off the description) or 'manual'
  iva_esperado REAL,                   -- 0.16 or 0, to catch wrongly stamped facturas
  par_minimo   REAL,                   -- reorder level, optional
  activo       INTEGER NOT NULL DEFAULT 1,
  creado_at    TEXT NOT NULL
);
CREATE INDEX item_clave ON item (clave_prodserv);

-- How a vendor words it -> which item it is. Built as the dump is ingested, correctable by hand.
CREATE TABLE item_alias (
  id          INTEGER PRIMARY KEY,
  item_id     INTEGER NOT NULL REFERENCES item(id),
  descripcion TEXT NOT NULL,           -- raw Descripcion from the CFDI, lowercased and squeezed
  rfc         TEXT,                    -- the vendor who words it this way, null = any
  confianza   TEXT NOT NULL DEFAULT 'auto',  -- auto | manual
  creado_at   TEXT NOT NULL
);
CREATE UNIQUE INDEX item_alias_u ON item_alias (descripcion, COALESCE(rfc, ''));

-- ---------- requisiciones ----------
CREATE TABLE requisicion (
  id            INTEGER PRIMARY KEY,
  folio         TEXT NOT NULL UNIQUE,            -- R-0001
  solicitante   TEXT NOT NULL,                   -- email
  solicitante_nombre TEXT NOT NULL,
  puesto        TEXT,
  area          TEXT NOT NULL,                   -- campo | restaurante | tienda | mantenimiento | bodega | admin | otro
  motivo        TEXT,
  urgente       INTEGER NOT NULL DEFAULT 0,
  monto_estimado REAL NOT NULL DEFAULT 0,
  estado        TEXT NOT NULL DEFAULT 'pendiente', -- pendiente|aprobada|rechazada|comprada|recibida|cerrada|cancelada
  creado_at     TEXT NOT NULL,
  decidido_at   TEXT,
  decidido_por  TEXT,
  comprado_at   TEXT,
  comprado_por  TEXT,
  recibido_at   TEXT,
  recibido_por  TEXT,
  cerrado_at    TEXT
);
CREATE INDEX requisicion_estado ON requisicion (estado, creado_at);
CREATE INDEX requisicion_area ON requisicion (area, creado_at);

CREATE TABLE requisicion_linea (
  id             INTEGER PRIMARY KEY,
  requisicion_id INTEGER NOT NULL REFERENCES requisicion(id) ON DELETE CASCADE,
  item_id        INTEGER REFERENCES item(id),
  descripcion    TEXT NOT NULL,                  -- what they typed, when no catalog item fits
  cantidad       REAL NOT NULL DEFAULT 1,
  unidad         TEXT,
  precio_estimado REAL,                          -- last price paid, shown at request time
  importe_estimado REAL
);
CREATE INDEX requisicion_linea_req ON requisicion_linea (requisicion_id);

-- Append-only. Nothing in here is ever updated or deleted; a correction is another row.
CREATE TABLE aprobacion (
  id             INTEGER PRIMARY KEY,
  requisicion_id INTEGER NOT NULL REFERENCES requisicion(id),
  accion         TEXT NOT NULL,                  -- solicita|aprueba|rechaza|compra|recibe|cierra|cancela|comenta
  quien          TEXT NOT NULL,
  quien_nombre   TEXT NOT NULL,
  monto          REAL,
  nota           TEXT,
  metodo         TEXT,                           -- passkey | hub | sistema
  credencial_id  TEXT,                           -- the passkey that signed it
  firma_png      TEXT,                           -- optional drawn signature, data URL
  ua             TEXT,
  at             TEXT NOT NULL
);
CREATE INDEX aprobacion_req ON aprobacion (requisicion_id, id);

-- Who may approve what. First matching row by area + categoría + amount wins.
CREATE TABLE regla_aprobacion (
  id        INTEGER PRIMARY KEY,
  area      TEXT,                                -- null = any
  categoria TEXT,                                -- null = any
  hasta     REAL NOT NULL,                       -- upper bound in MXN
  rol       TEXT NOT NULL,                       -- auto | jefe_area | direccion | dueno
  emails    TEXT,                                -- explicit approvers, comma separated
  orden     INTEGER NOT NULL DEFAULT 100
);

-- Passkeys. The device proves who approved; a drawn signature is only the visible artefact on the PDF.
CREATE TABLE credencial (
  id            TEXT PRIMARY KEY,                -- base64url credential id
  email         TEXT NOT NULL,
  public_key    TEXT NOT NULL,
  counter       INTEGER NOT NULL DEFAULT 0,
  apodo         TEXT,                            -- "iPhone de Eric"
  creado_at     TEXT NOT NULL,
  ultimo_uso_at TEXT
);
CREATE INDEX credencial_email ON credencial (email);

-- ---------- el ledger de CFDI ----------
CREATE TABLE cfdi (
  uuid           TEXT PRIMARY KEY,
  serie          TEXT,
  folio          TEXT,
  tipo           TEXT NOT NULL,                  -- I ingreso | E egreso (nota de crédito) | P pago | N nómina | T traslado
  version        TEXT,
  emisor_rfc     TEXT NOT NULL,
  emisor_nombre  TEXT,
  receptor_rfc   TEXT NOT NULL,
  fecha          TEXT NOT NULL,                  -- emission, ISO
  fecha_timbrado TEXT,
  subtotal       REAL NOT NULL DEFAULT 0,
  descuento      REAL NOT NULL DEFAULT 0,
  iva_trasladado REAL NOT NULL DEFAULT 0,
  total          REAL NOT NULL DEFAULT 0,
  moneda         TEXT DEFAULT 'MXN',
  tipo_cambio    REAL DEFAULT 1,
  forma_pago     TEXT,                           -- 01 efectivo, 03 transferencia, 99 por definir
  metodo_pago    TEXT,                           -- PUE | PPD
  uso_cfdi       TEXT,                           -- G01 G03 I01 ...
  estado_sat     TEXT,                           -- vigente | cancelado | desconocido
  estado_sat_at  TEXT,
  pagado         INTEGER NOT NULL DEFAULT 0,     -- PUE = 1 on arrival; PPD = 1 once a complemento covers it
  pagado_at      TEXT,
  requisicion_id INTEGER REFERENCES requisicion(id),
  origen         TEXT NOT NULL,                  -- dump | sat | qr | carga
  archivo        TEXT,                           -- file name inside the dump, for tracing
  creado_at      TEXT NOT NULL
);
CREATE INDEX cfdi_fecha ON cfdi (fecha);
CREATE INDEX cfdi_emisor ON cfdi (emisor_rfc, fecha);
CREATE INDEX cfdi_req ON cfdi (requisicion_id);
CREATE INDEX cfdi_pendiente_pago ON cfdi (metodo_pago, pagado);

CREATE TABLE cfdi_item (
  id             INTEGER PRIMARY KEY,
  uuid           TEXT NOT NULL REFERENCES cfdi(uuid) ON DELETE CASCADE,
  linea          INTEGER NOT NULL,
  clave_prodserv TEXT,
  no_identificacion TEXT,                        -- the vendor's own SKU when they stamp it
  descripcion    TEXT NOT NULL,
  cantidad       REAL NOT NULL DEFAULT 0,
  clave_unidad   TEXT,                           -- H87, KGM, LTR...
  unidad         TEXT,
  valor_unitario REAL NOT NULL DEFAULT 0,
  descuento      REAL NOT NULL DEFAULT 0,
  importe        REAL NOT NULL DEFAULT 0,
  objeto_imp     TEXT,                           -- 01 no objeto, 02 sí objeto
  iva_tasa       REAL,                           -- 0.16, 0, null when not stamped
  item_id        INTEGER REFERENCES item(id),
  precio_base    REAL,                           -- valor_unitario / factor: pesos per kg, per litre, per piece
  fecha          TEXT NOT NULL,                  -- copied from the cfdi, so price queries never join
  emisor_rfc     TEXT NOT NULL
);
CREATE INDEX cfdi_item_uuid ON cfdi_item (uuid);
CREATE INDEX cfdi_item_item ON cfdi_item (item_id, fecha);
CREATE INDEX cfdi_item_clave ON cfdi_item (clave_prodserv, fecha);

-- Which payment complemento settled which PPD invoice.
CREATE TABLE pago_doc (
  id            INTEGER PRIMARY KEY,
  pago_uuid     TEXT NOT NULL,                   -- the type P CFDI
  doc_uuid      TEXT NOT NULL,                   -- the invoice it pays
  fecha_pago    TEXT,
  imp_pagado    REAL,
  forma_pago    TEXT
);
CREATE UNIQUE INDEX pago_doc_u ON pago_doc (pago_uuid, doc_uuid);

-- ---------- banderas ----------
-- Everything the system noticed. A bandera is a question for a person, never an automatic block.
CREATE TABLE bandera (
  id        INTEGER PRIMARY KEY,
  tipo      TEXT NOT NULL,
  severidad TEXT NOT NULL DEFAULT 'media',       -- alta | media | baja
  uuid      TEXT,
  requisicion_id INTEGER,
  item_id   INTEGER,
  rfc       TEXT,
  titulo    TEXT NOT NULL,
  detalle   TEXT,
  monto     REAL,
  estado    TEXT NOT NULL DEFAULT 'abierta',     -- abierta | revisada | ignorada
  resuelto_por TEXT,
  resuelto_at  TEXT,
  nota_cierre  TEXT,
  creado_at TEXT NOT NULL
);
CREATE UNIQUE INDEX bandera_u ON bandera (tipo, COALESCE(uuid,''), COALESCE(requisicion_id,0), COALESCE(item_id,0));
CREATE INDEX bandera_abierta ON bandera (estado, severidad, creado_at);

CREATE TABLE ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
INSERT INTO ajustes (clave, valor) VALUES
  ('umbral_auto', '500'),          -- under this, a requisición approves itself
  ('umbral_direccion', '5000'),    -- over this it needs Eric
  ('alza_pct', '8'),               -- flag a unit price this much above its trailing average
  ('dias_ppd', '45'),              -- a PPD invoice with no complemento after this many days is flagged
  ('ventana_fraccion', '7');       -- days to look back for split purchases

-- Default ladder. Amounts in MXN, editable in Ajustes.
INSERT INTO regla_aprobacion (area, categoria, hasta, rol, orden) VALUES
  (NULL, NULL,  500,      'auto',       10),
  (NULL, NULL,  5000,     'jefe_area',  20),
  (NULL, NULL,  999999999,'dueno',      30);
