-- The scopes Google granted to a connected inbox, so Pulso knows whether it may send from it (Eric, 16 Dec 2026:
-- reply to email from Pulso instead of copying into Gmail).
ALTER TABLE cuentas_correo ADD COLUMN alcance TEXT NOT NULL DEFAULT '';
