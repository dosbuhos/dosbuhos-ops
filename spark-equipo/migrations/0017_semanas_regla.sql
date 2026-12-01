-- The weekly rule: each person's week, frozen on Tuesday morning (after the Monday deadline). The month-end close reads
-- these rows; a week with no row is judged live. `detalle` holds the late contacts, the ones with no next date and the
-- overdue accounts (JSON), so each person sees why.
CREATE TABLE semanas_regla (
  semana TEXT NOT NULL,               -- the Monday that starts the week
  persona TEXT NOT NULL,
  contactos INTEGER NOT NULL DEFAULT 0,
  al_dia INTEGER NOT NULL DEFAULT 0,
  razones TEXT NOT NULL DEFAULT '[]',
  detalle TEXT NOT NULL DEFAULT '{}',
  congelado TEXT NOT NULL,
  PRIMARY KEY (semana, persona)
);
