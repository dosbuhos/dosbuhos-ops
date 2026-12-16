-- How fast the team answers people who write by email (Eric, 16 Dec 2026: "how would you rate Diana's response
-- rate ... over the last 6 months"). Read from Gmail metadata only (who, to whom, when; never the text). Addresses are
-- kept as a hash, so these tables hold no one's email.
CREATE TABLE IF NOT EXISTS resp_entrada (     -- a message someone outside the team sent to one of our inboxes
  buzon TEXT NOT NULL, de TEXT NOT NULL,      -- our inbox; the sender's address, hashed
  fecha INTEGER NOT NULL, dominio TEXT NOT NULL DEFAULT '',  -- when; the sender's domain (to leave out services)
  PRIMARY KEY (buzon, de, fecha));
CREATE TABLE IF NOT EXISTS resp_envio (       -- a message one of our inboxes sent to someone outside the team
  buzon TEXT NOT NULL, para TEXT NOT NULL, fecha INTEGER NOT NULL,
  PRIMARY KEY (buzon, para, fecha));
CREATE TABLE IF NOT EXISTS resp_lectura (     -- how far each inbox has been read
  buzon TEXT PRIMARY KEY, pagina TEXT NOT NULL DEFAULT '', hasta INTEGER, leidos INTEGER NOT NULL DEFAULT 0,
  terminado INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS resp_envio_para ON resp_envio (para, fecha);
