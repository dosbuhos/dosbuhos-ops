-- Contactos: the director's sales leads (tour operators, hotels, planners, private-label accounts, companies, events).
-- One next step with a date per lead. Marking a lead won creates a win (logro_id) and its value counts as revenue
-- in "Lo que genera" from the day it was won (cerrado).
CREATE TABLE IF NOT EXISTS contactos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL DEFAULT '',              -- the person
  negocio TEXT NOT NULL DEFAULT '',             -- the business
  tipo TEXT NOT NULL DEFAULT 'otro',            -- operador | hotel | planner | etiqueta | empresa | evento | otro
  telefono TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  valor REAL,                                   -- estimated value in MXN (first order, event, monthly groups)
  etapa TEXT NOT NULL DEFAULT 'contacto' CHECK (etapa IN ('contacto','conversacion','propuesta','ganado','perdido')),
  siguiente TEXT NOT NULL DEFAULT '',
  siguiente_fecha TEXT NOT NULL DEFAULT '',     -- YYYY-MM-DD
  iniciativa_id INTEGER REFERENCES iniciativas(id) ON DELETE SET NULL,
  nota TEXT NOT NULL DEFAULT '',
  cerrado TEXT NOT NULL DEFAULT '',             -- YYYY-MM-DD it was won or lost
  logro_id INTEGER REFERENCES logros(id) ON DELETE SET NULL,
  creado TEXT NOT NULL, actualizado TEXT NOT NULL DEFAULT '', por TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS contactos_etapa ON contactos(etapa);
-- Café Rama, the first private-label sale, already won; linked to its existing win. Value left for Michael to fill in.
INSERT INTO contactos (negocio, tipo, etapa, iniciativa_id, cerrado, logro_id, nota, creado, actualizado, por)
SELECT 'Café Rama', 'etiqueta', 'ganado', (SELECT id FROM iniciativas WHERE clave = 'ali-etiqueta-privada'), '2026-11-20',
  (SELECT id FROM logros WHERE titulo = 'Primera venta de etiqueta privada: Café Rama'), 'Primer pedido de etiqueta privada.',
  '2026-12-10T14:10:00.000Z', '2026-12-10T14:10:00.000Z', 'cabosari@dosbuhos.com'
WHERE NOT EXISTS (SELECT 1 FROM contactos WHERE negocio = 'Café Rama');
