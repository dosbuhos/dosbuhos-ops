-- Programas, second pass (Eric, 17 Dec 2026): what each program is for (objetivos), its goal in people and pesos, its
-- budget, its price per person, a one-line hook and its format, and the estimate it was activated with. New states:
-- 'idea' (a concept saved but not running: the team's or Claude's) and 'descartado' (hidden; a discarded suggestion is a
-- row in this state with the suggestion's key as origen, so it stops being suggested for that month).
ALTER TABLE programas ADD COLUMN objetivos TEXT NOT NULL DEFAULT '';      -- comma separated keys (src/programas.js OBJETIVOS)
ALTER TABLE programas ADD COLUMN meta_personas INTEGER;
ALTER TABLE programas ADD COLUMN meta_pesos INTEGER;
ALTER TABLE programas ADD COLUMN presupuesto INTEGER;                     -- pesos it may cost to put on (music, print, ads)
ALTER TABLE programas ADD COLUMN precio INTEGER;                          -- pesos per person when it is sold as an experience
ALTER TABLE programas ADD COLUMN gancho TEXT NOT NULL DEFAULT '';         -- the one line that sells it
ALTER TABLE programas ADD COLUMN formato TEXT NOT NULL DEFAULT '';        -- when, how many, how long
ALTER TABLE programas ADD COLUMN estimado TEXT NOT NULL DEFAULT '';       -- JSON {personas, pesos, razon} at activation
UPDATE programas SET objetivos = 'dias-flojos,vender-vino', gancho = 'La cata comparativa de los viernes.', formato = 'Todos los viernes.' WHERE titulo = 'Catas Contrapunto';
UPDATE programas SET objetivos = 'comunidad,vender-vino', gancho = 'Los eventos de los socios del club de vino.', formato = 'Cada semana.' WHERE titulo = 'Eventos del Círculo';
UPDATE programas SET objetivos = 'comunidad', gancho = 'Descuento a los socios de la VIP Club Card.', formato = 'Todos los días.' WHERE titulo = 'Tarjeta VIP San Miguel';
