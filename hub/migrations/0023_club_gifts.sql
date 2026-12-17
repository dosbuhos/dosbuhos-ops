-- Regalos: one-time gifts a member redeems from their card in front of staff.
-- kind 'cumple' = available during the member's birthday month, once a year (period = year).
-- kind 'unico'  = once per person (period = 'unico'), optionally until valid_until.
CREATE TABLE club_gifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'unico',          -- cumple | unico
  name TEXT NOT NULL,                          -- shown on the card, e.g. "Tour y cata para 2"
  detail TEXT NOT NULL DEFAULT '',             -- what the member gets, shown on the card
  staff_note TEXT NOT NULL DEFAULT '',         -- what front desk does (shown with the code)
  program_ids TEXT NOT NULL DEFAULT '[]',      -- JSON array of club_programs.id that receive it
  valid_until TEXT NOT NULL DEFAULT '',        -- YYYY-MM-DD, '' = no end
  active INTEGER NOT NULL DEFAULT 0,           -- on = shows on cards
  archived INTEGER NOT NULL DEFAULT 0,
  created_by TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE club_gift_redemptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  gift_id INTEGER NOT NULL,
  person_id INTEGER NOT NULL,
  period TEXT NOT NULL,                        -- '2027' for birthdays, 'unico' for one-time gifts
  code TEXT NOT NULL,                          -- one-time code typed into Parrot, e.g. R-4K7Q
  redeemed_at INTEGER NOT NULL,
  undone_at INTEGER,
  undone_by TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX club_gift_red_once ON club_gift_redemptions (gift_id, person_id, period) WHERE undone_at IS NULL;
CREATE UNIQUE INDEX club_gift_red_code ON club_gift_redemptions (code);
CREATE INDEX club_gift_red_person ON club_gift_redemptions (person_id, redeemed_at);

-- The first two gifts, for Equipo Dos Búhos, start switched off: an admin turns them on.
INSERT INTO club_gifts (kind, name, detail, staff_note, program_ids, active, created_by, created_at, updated_at) VALUES
  ('cumple', 'Botella de cumpleaños', 'Una botella de vino Dos Búhos para llevar a casa, en tu mes de cumpleaños.',
   'Entrega la botella y regístrala en Parrot con el descuento "Regalo club" y este código en la nota.', '["empleados"]', 0, 'sistema',
   CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
  ('unico', 'Tour y cata para 2', 'Un tour por el viñedo y una cata para ti y un acompañante. Reserva antes por WhatsApp.',
   'Registra el tour y la cata en Parrot con el descuento "Regalo club" y este código en la nota.', '["empleados"]', 0, 'sistema',
   CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000);
