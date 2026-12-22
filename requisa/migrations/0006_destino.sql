-- Para qué fue la compra. El área sale sola de los artículos; lo que no se puede
-- adivinar de la factura es si el gasto fue de la operación de todos los días o de un
-- evento concreto, y es justo el corte que hace falta para saber si un evento costó
-- lo que se cobró. Brenda lo marca al capturar: tres opciones, un toque.
--   carta   operación normal (restaurante, visitas, bodega, campo)
--   evento  un evento en particular, su nombre va en destino_ref
--   otro    lo que no es ninguna de las dos, con nota en destino_ref
ALTER TABLE cfdi ADD COLUMN destino TEXT;
ALTER TABLE cfdi ADD COLUMN destino_ref TEXT;
ALTER TABLE cfdi ADD COLUMN destino_por TEXT;
ALTER TABLE cfdi ADD COLUMN destino_at TEXT;
CREATE INDEX IF NOT EXISTS idx_cfdi_destino ON cfdi(tipo, destino, fecha);
