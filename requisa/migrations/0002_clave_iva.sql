-- The IVA rate a SAT product family is actually stamped at here, learned from our own ledger.
-- A hardcoded table of rates was wrong: 365 of the 2,096 families in five years of facturas carry more
-- than one rate, and bottled water, refrescos and malt are correctly 16% even though they sit in the
-- "alimentos" range. Rather than guess the law per family, we read what this winery's suppliers have
-- stamped for years and flag the line that breaks the pattern.
CREATE TABLE clave_iva (
  clave         TEXT PRIMARY KEY,   -- ClaveProdServ
  tasa          REAL NOT NULL,      -- the rate it is stamped at nearly always
  n             INTEGER NOT NULL,   -- lines behind it
  pct           REAL NOT NULL,      -- share of lines at that rate, 0-1
  actualizado_at TEXT NOT NULL
);
