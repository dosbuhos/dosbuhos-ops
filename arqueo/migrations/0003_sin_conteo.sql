-- Orders whose bottles left the almacén without anybody counting.
-- The signal is the factura: an OV that got invoiced but has no conteo in Arqueo means someone pulled and walked.
CREATE TABLE IF NOT EXISTS sin_conteo (
  ov          TEXT PRIMARY KEY,
  cliente     TEXT NOT NULL DEFAULT '',
  fecha       TEXT NOT NULL DEFAULT '',      -- the OV's date
  factura     TEXT NOT NULL DEFAULT '',
  factura_at  TEXT NOT NULL DEFAULT '',      -- when it was billed: the day the wine really left
  botellas    INTEGER NOT NULL DEFAULT 0,
  vendedor    TEXT NOT NULL DEFAULT '',
  detectado_at TEXT NOT NULL,
  estado      TEXT NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'resuelta', 'no_aplica')),
  resuelto_por TEXT NOT NULL DEFAULT '',
  resuelto_at TEXT,
  nota        TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS sin_conteo_estado ON sin_conteo (estado, factura_at DESC);
