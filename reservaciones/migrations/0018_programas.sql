-- Programas (Eric, 17 Dec 2026): the promotions and standing programs Dos Búhos is actually running, each with the one
-- number that says whether it is working, a brief for marketing and a prompt for an AI image. Suggestions from the
-- calendar (src/meses.js) are not stored until someone activates one.
CREATE TABLE programas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'promocion',     -- promocion (has an end) | continuo (runs every week)
  estado TEXT NOT NULL DEFAULT 'activo',      -- activo | pausado | terminado
  desde TEXT NOT NULL,                        -- YYYY-MM-DD
  hasta TEXT,                                 -- YYYY-MM-DD; NULL for a standing program
  cuando TEXT NOT NULL DEFAULT '',            -- in words: "Viernes 18:00", "13 y 14 de febrero"
  dia_semana INTEGER,                         -- 0 Sunday .. 6 Saturday: the weekday it runs (measures covers that day)
  producto TEXT NOT NULL DEFAULT '',          -- words of its item in Parrot (measures what it sold)
  descuento INTEGER,                          -- the % off it gives in Parrot (measures what it cost: checks at that %)
  idea TEXT NOT NULL DEFAULT '',              -- what it is
  medir TEXT NOT NULL DEFAULT '',             -- the number that says whether it worked, in words
  responsable TEXT NOT NULL DEFAULT '',
  brief TEXT NOT NULL DEFAULT '',             -- for marketing: what, for whom, how to get it out (Claude, editable)
  prompt_imagen TEXT NOT NULL DEFAULT '',     -- for an AI image generator (Claude, editable)
  origen TEXT NOT NULL DEFAULT '',            -- 'sugerencia:<date or month>:<title>' when activated from a suggestion
  creada INTEGER NOT NULL,
  actualizada INTEGER NOT NULL,
  por TEXT NOT NULL DEFAULT ''
);
CREATE INDEX programas_estado ON programas (estado, desde);

-- What is already running (Eric, 17 Dec 2026): the Friday Contrapunto tastings, the Círculo events Michael runs, and the
-- VIP Club Card of San Miguel (members get a discount; Eric suspects it only gives margin away). Its % is set once known.
INSERT INTO programas (titulo, tipo, estado, desde, cuando, dia_semana, producto, idea, medir, responsable, creada, actualizada, por) VALUES
 ('Catas Contrapunto', 'continuo', 'activo', '2026-12-01', 'Todos los viernes', 5, 'cata comparativa', 'La cata de los viernes (en Parrot: Cata Comparativa Viernes).', 'Lugares vendidos de la cata y personas los viernes, contra los viernes del año pasado.', 'Michael Dunlop', 1797552000000, 1797552000000, 'Pulso'),
 ('Eventos del Círculo', 'continuo', 'activo', '2026-12-01', 'Cada semana', NULL, 'club de vinos', 'Los eventos del club de vino que organiza Michael (en Parrot: Cata Viernes Club de Vinos).', 'Socios que asisten y vino vendido en cada evento.', 'Michael Dunlop', 1797552000000, 1797552000000, 'Pulso'),
 ('Tarjeta VIP San Miguel', 'continuo', 'activo', '2026-08-01', 'Todos los días', NULL, '', 'Descuento a los socios de la VIP Club Card de San Miguel.', 'Cuántas cuentas lo usan, cuánto se regala en descuento y si esas cuentas gastan más o menos que las demás.', 'Eric Maycotte', 1797552000000, 1797552000000, 'Pulso');
