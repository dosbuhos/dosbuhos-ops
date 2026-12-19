-- When each person last opened a section that can carry an alert (Eric, 19 Dec 2026: a red dot on Mensajes when an
-- important lead is waiting, gone once he has looked, back only when another one arrives).
CREATE TABLE IF NOT EXISTS avisos_visto (
  email TEXT NOT NULL,        -- who looked (the Hub's email, lower case)
  que TEXT NOT NULL,          -- which alert: 'mensajes'
  visto INTEGER NOT NULL,     -- when, epoch ms
  PRIMARY KEY (email, que)
);
