-- What a thing costs on the market, so a price can be called good or bad rather than just "up 8%".
-- Filled by hand, item by item, from looking the product up. It is deliberately not automatic: only a
-- commoditised, identifiable product has a market price worth comparing against, which is a few dozen
-- of the 11,980 rows in the catalog, not all of them.
--
-- A factura price is not a shelf price. It carries delivery, credit terms and whatever the supplier
-- relationship is worth, so rojo means "worth a call", never "you are being robbed". That is why every
-- row records where the number came from, when, and how much to trust it.
CREATE TABLE referencia (
  item_id    INTEGER PRIMARY KEY REFERENCES item(id),
  precio     REAL NOT NULL,                  -- market price per the item's unidad_base
  unidad     TEXT NOT NULL,
  fuente     TEXT NOT NULL,                  -- "Costco MX, dic 2026"
  url        TEXT,
  confianza  TEXT NOT NULL DEFAULT 'media',  -- alta | media | baja
  nota       TEXT,                           -- what is not comparable about it
  revisado_at TEXT NOT NULL
);

-- Set when an item's unit price swings so wildly across purchases that the pack size read off the
-- description must be wrong. "CABLE BLANCO THW 8 IUSA 8L" is not eight litres of cable, and its price
-- per "litre" ranges $2.48 to $398.71, which is how we can tell without knowing anything about cable.
ALTER TABLE item ADD COLUMN revisar_unidad INTEGER NOT NULL DEFAULT 0;

INSERT INTO ajustes (clave, valor) VALUES ('semaforo_amarillo', '15');
