-- CRM history and wine club attribution (Eric, Dec 14 2026).

-- Every touch with a lead: call, WhatsApp, email, meeting or visit, note. Meetings and visits with operators,
-- hotels and planners feed scorecard KPI 7 automatically.
CREATE TABLE IF NOT EXISTS actividades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contacto_id INTEGER NOT NULL REFERENCES contactos(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL DEFAULT 'nota' CHECK (tipo IN ('llamada','whatsapp','correo','reunion','nota')),
  texto TEXT NOT NULL DEFAULT '',
  fecha TEXT NOT NULL,                     -- YYYY-MM-DD it happened
  por TEXT NOT NULL DEFAULT '',
  creado TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS actividades_contacto ON actividades(contacto_id);

-- Wine club sign-ups the director (or his team) closed. The club system does not record who sold a membership,
-- so he claims each one from the real list of new subscriptions; Eric sees every claim. Basis for commissions.
CREATE TABLE IF NOT EXISTS club_ventas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subscription_id INTEGER NOT NULL UNIQUE,  -- subscriptions.id in wineclub-production
  socio TEXT NOT NULL DEFAULT '',           -- member name, copied at claim time
  inicio TEXT NOT NULL DEFAULT '',          -- subscription start date
  monto REAL,                               -- MXN per charge
  cada INTEGER,                             -- months between charges
  quien TEXT NOT NULL DEFAULT '',           -- who closed it on the floor (Michael, Jess, a guide...)
  nota TEXT NOT NULL DEFAULT '',
  por TEXT NOT NULL DEFAULT '',
  creado TEXT NOT NULL
);
