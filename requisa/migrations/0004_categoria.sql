-- Clasificación de artículos para la página de Precios.
-- categoria ya existía en item pero nunca se llenó. es_insumo decide si el
-- artículo aparece en el listado de precios: servicios, donativos, anticipos,
-- obra, fletes, impuestos y la compra de uva no son insumos comparables.
-- clasificacion_regla guarda qué regla produjo la asignación, para poder
-- rastrear una mala clasificación en vez de adivinar.

ALTER TABLE item ADD COLUMN es_insumo INTEGER NOT NULL DEFAULT 1;
ALTER TABLE item ADD COLUMN clasificacion_regla TEXT;
ALTER TABLE item ADD COLUMN categoria_manual INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_item_categoria ON item(categoria);
CREATE INDEX IF NOT EXISTS idx_item_insumo ON item(es_insumo, categoria);

-- El semáforo de precios solo tiene sentido sobre insumos, así que el umbral
-- amarillo se queda donde estaba y se agrega el área por defecto del listado.
INSERT OR IGNORE INTO ajustes (clave, valor) VALUES ('area_inicial', 'cocina');
