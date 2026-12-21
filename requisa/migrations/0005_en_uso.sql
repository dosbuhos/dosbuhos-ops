-- Precios es el catálogo de lo que se vuelve a pedir, no el archivo de todo lo que
-- se compró alguna vez. "En uso" se calcula de los datos (dos compras o más en los
-- últimos 12 meses), así se mantiene solo. Las dos columnas de aquí son la mano de
-- una persona encima de ese cálculo:
--   fijado = 1  lo mantiene en la lista aunque el cálculo lo saque (el empaque de
--               embotellado se pide una vez al año y aun así hay que vigilar su precio)
--   oculto = 1  lo saca aunque el cálculo lo deje
ALTER TABLE item ADD COLUMN fijado INTEGER NOT NULL DEFAULT 0;
ALTER TABLE item ADD COLUMN oculto INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_item_lista ON item(es_insumo, oculto, fijado);
