-- What a program needs, how much work it is, its launch plan and its assets (V10, Eric 18 Dec 2026). JSON in TEXT,
-- read by src/plan.js: recursos [{t, d}], pasos [{id, antes, quien, que, hecho, por}], assets [{id, que, donde, texto, hecho}].
ALTER TABLE programas ADD COLUMN recursos TEXT NOT NULL DEFAULT '';
ALTER TABLE programas ADD COLUMN esfuerzo TEXT NOT NULL DEFAULT '';
ALTER TABLE programas ADD COLUMN pasos TEXT NOT NULL DEFAULT '';
ALTER TABLE programas ADD COLUMN assets TEXT NOT NULL DEFAULT '';
UPDATE programas SET recursos = '[{"t":"sommelier","d":"un sommelier invitado al mes"},{"t":"aliados","d":"restaurantes que sirven Dos Búhos"}]', esfuerzo = 'medio' WHERE titulo = 'Catas Contrapunto' AND recursos = '';
UPDATE programas SET recursos = '[{"t":"equipo","d":"Michael"},{"t":"cocina","d":""},{"t":"aliados","d":"chefs de Cocina invitada"}]', esfuerzo = 'trabajo' WHERE titulo = 'Eventos del Círculo' AND recursos = '';
UPDATE programas SET recursos = '[{"t":"descuento","d":"10% en efectivo"},{"t":"aliados","d":"VIP San Miguel"}]', esfuerzo = 'facil' WHERE titulo = 'Tarjeta VIP San Miguel' AND recursos = '';
