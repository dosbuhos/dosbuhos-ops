-- Instagram and Messenger through Meta's webhooks (Eric, 16 Dec 2026: answer them from Pulso). Chatbase's export has no
-- sender id, so Pulso keeps each message Meta sends it and ties the person to Tito's conversation by the text they wrote.
-- Texts are cleared 120 days after the message, like the transcripts.
CREATE TABLE meta_mensajes (
  mid TEXT PRIMARY KEY,                       -- Meta's message id (dedupes retries and echoes of what Pulso sent)
  plataforma TEXT NOT NULL,                   -- 'instagram' | 'messenger'
  persona TEXT NOT NULL,                      -- the guest's id for our account (IGSID or PSID); never shown
  cuenta TEXT NOT NULL DEFAULT '',            -- our Page or Instagram account id
  saliente INTEGER NOT NULL DEFAULT 0,        -- 1 when we wrote it (Tito, Diana in Meta's inbox, or Pulso)
  texto TEXT NOT NULL DEFAULT '',             -- '' once purged, or for a sticker or photo
  en INTEGER NOT NULL                         -- ms
);
CREATE INDEX meta_mensajes_persona ON meta_mensajes (persona, en);
CREATE INDEX meta_mensajes_en ON meta_mensajes (en);

-- The person behind a Tito conversation that came by Instagram or Messenger, once matched.
ALTER TABLE conversaciones ADD COLUMN meta_persona TEXT NOT NULL DEFAULT '';
