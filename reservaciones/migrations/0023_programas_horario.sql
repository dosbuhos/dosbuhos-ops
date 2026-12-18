-- A program's slot, its code at the register and its economics (Eric, 18 Dec 2026, from the promotions strategy):
-- morning pilots are measured in their hours against comparable weeks, and a discount shows how many extra guests it
-- needs to pay for itself. anticipacion_min: an advance-booking reward (a booking made that many days ahead qualifies;
-- the day page marks it on the reservation).
ALTER TABLE programas ADD COLUMN hora_desde TEXT;            -- 'HH:MM', local; NULL = all day
ALTER TABLE programas ADD COLUMN hora_hasta TEXT;
ALTER TABLE programas ADD COLUMN codigo TEXT NOT NULL DEFAULT '';   -- the code or discount name the staff use in Parrot
ALTER TABLE programas ADD COLUMN costo INTEGER;              -- pesos it costs to serve one guest (food, wine)
ALTER TABLE programas ADD COLUMN regalo INTEGER;             -- pesos it gives away per guest when it is not a % (a glass)
ALTER TABLE programas ADD COLUMN anticipacion_min INTEGER;   -- days ahead a booking must be made to get the reward
ALTER TABLE programas ADD COLUMN dias TEXT NOT NULL DEFAULT '';     -- weekdays it runs, comma separated (0 Sunday .. 6 Saturday); dia_semana keeps the single one
-- Contrapunto: a calendar of themes published ahead, so it is a reason to book early (same strategy)
UPDATE programas SET difusion = difusion || char(10) || 'Cada mes: publicar los temas de los viernes de los dos meses siguientes, cada uno con su liga de reservación.'
  WHERE titulo = 'Catas Contrapunto' AND difusion IS NOT NULL AND instr(difusion, 'temas de los viernes') = 0;
