-- Instagram and Messenger cards built by Pulso from Meta's own messages (Eric, 20 Dec 2026: answer them from Pulso,
-- not only the ones Tito's export happens to tie). One card per person, id 'mt:<plataforma>:<id>'.
-- Which app wrote each outgoing message: Tito's (Chatbase) shows as Tito, Pulso's and Meta's inbox as the team.
ALTER TABLE meta_mensajes ADD COLUMN app TEXT NOT NULL DEFAULT '';
-- The last read of Meta's conversation list per platform (the webhook's backstop), for the health check.
CREATE TABLE meta_sync (
  plataforma TEXT PRIMARY KEY,                -- 'instagram' | 'messenger'
  leida_en INTEGER NOT NULL DEFAULT 0,        -- ms of the last read that worked
  intento_en INTEGER NOT NULL DEFAULT 0,      -- ms of the last try
  traidos INTEGER NOT NULL DEFAULT 0,         -- messages new to Pulso in that read
  error TEXT NOT NULL DEFAULT ''              -- Meta's answer when it refused
);
