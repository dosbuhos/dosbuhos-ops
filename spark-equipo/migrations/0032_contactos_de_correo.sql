-- Contact data found in the sales mailboxes (src/correos.js): suggestions a rep or Dirección accepts ("Usar") or drops ("No es").
CREATE TABLE IF NOT EXISTS sugerencias_contacto (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clave TEXT NOT NULL,             -- the account's key (norm of its name)
  cuenta TEXT NOT NULL,            -- its name as shown
  campo TEXT NOT NULL,             -- telefono | contacto | email
  valor TEXT NOT NULL,
  fuente TEXT NOT NULL DEFAULT '', -- who wrote it, to which mailbox, when
  estado TEXT NOT NULL DEFAULT 'pendiente',   -- pendiente | usada | descartada
  creada TEXT NOT NULL,
  resuelta TEXT NOT NULL DEFAULT '',
  por TEXT NOT NULL DEFAULT '',
  UNIQUE (clave, campo, valor)
);
CREATE INDEX IF NOT EXISTS sugerencias_contacto_clave ON sugerencias_contacto (clave, estado);
-- When each account's mail was last read, so a run moves on to the next accounts.
CREATE TABLE IF NOT EXISTS contacto_escaneo (clave TEXT PRIMARY KEY, cuando TEXT NOT NULL, hallados INTEGER NOT NULL DEFAULT 0);
