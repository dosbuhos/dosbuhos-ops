-- Reservations and visits uploaded to Google Ads as offline conversions (src/conversiones-google.js, Eric 22 Dec 2026).
-- Only which event went and when: no guest data here.
CREATE TABLE IF NOT EXISTS google_conversiones (
  evento_id TEXT PRIMARY KEY,          -- <confirmation_id>-reserva | <confirmation_id>-visita (also the upload's Order ID)
  enviado_at INTEGER NOT NULL
);
