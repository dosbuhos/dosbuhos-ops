-- Inboxes Pulso reads in full through a one-time sign-in (bodega.dosbuhos@gmail.com): the refresh token, encrypted with
-- a key derived from the Hub secret, and where the last read left off. Emails become rows of `conversaciones` with
-- canal = 'correo' (src/bodega.js), so they share the follow-up list, tags, links and statuses with the chats.
CREATE TABLE IF NOT EXISTS cuentas_correo (
  buzon TEXT PRIMARY KEY,               -- bodega.dosbuhos@gmail.com
  token TEXT NOT NULL DEFAULT '',       -- refresh token, AES-GCM encrypted (iv.ciphertext, base64url)
  conectada INTEGER,                    -- when it was connected (epoch ms)
  ultima INTEGER,                       -- last successful read
  error TEXT NOT NULL DEFAULT ''
);
