-- How many people the kitchen can take care of in a day (Eric, 18 Dec 2026): versions of the estimate, the latest in force.
-- metodo: JSON array of the steps in words; datos: JSON of the figures it was made from (src/capacidad.js datosCocina).
CREATE TABLE capacidad (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  personas_dia INTEGER NOT NULL,
  personas_hora INTEGER,
  platos_hora INTEGER,
  platos_persona REAL,
  parte_pico REAL,
  metodo TEXT NOT NULL DEFAULT '[]',
  datos TEXT,
  supuestos TEXT NOT NULL DEFAULT '',
  cambio TEXT NOT NULL DEFAULT '',
  por TEXT NOT NULL DEFAULT '',
  creada INTEGER NOT NULL
);
INSERT INTO capacidad (personas_dia, personas_hora, platos_hora, platos_persona, parte_pico, metodo, supuestos, cambio, por, creada) VALUES (150, 58, 52, 0.9, 0.39, '["El salón no es el límite: los 180 lugares de OpenTable a vuelta y media darían unas 270 personas al día, pero la cocina no las saca.","Con tres cocineros (análisis de mayo de 2026, Wansoft): el pico fue de 57 platillos en una hora y la cocina se rebasó con 43 (viernes 2 de mayo, 4 pm). Lo sostenible: unos 40 platillos por hora.","Ahora hay un lavaloza nuevo y el anterior cocina: cuatro cocineros con experiencia y nadie de la línea lavando. Un cuarto cocinero no suma un tercio entero, porque comparten horno de pizza, plancha y pase: +25%. El lavaloza propio evita que falte loza y que alguien deje la línea: +5%. Unos 52 platillos por hora.","Cada persona pide de 0.8 a 1 platillo de cocina (Parrot, noviembre y diciembre): 0.9. Así, 52 ÷ 0.9 ≈ 58 personas que llegan a comer en la hora más fuerte.","En los días con 40 o más reservados, el 39% llega en la hora más fuerte, casi siempre a la 1. 58 ÷ 0.39 ≈ 150 personas al día. Si la anfitriona reparte las llegadas en bloques de 15 minutos y la hora fuerte baja a un tercio, caben unas 175.","No cuentan los recorridos ni las catas en la barra: no pasan por la cocina. \"Casi lleno\" empieza en el 85%: unas 128.","Para comparar: el día con más platillos desde noviembre fue el sábado 15 de noviembre, con 156 personas y 128 platillos, unos 40 en su hora más fuerte."]', 'Cuatro cocineros con experiencia y un lavaloza propio (desde diciembre de 2026).', 'Primer estimado: de los asientos (270) a la cocina.', 'Claude', 1797620000000);
