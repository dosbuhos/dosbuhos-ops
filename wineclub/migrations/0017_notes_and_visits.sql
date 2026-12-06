-- Who wrote the latest note on a box and when, so the list can show "Michael, 6 dic" next to it.
ALTER TABLE fulfillments ADD COLUMN note_by TEXT;
ALTER TABLE fulfillments ADD COLUMN note_at TEXT;

-- One row per person per day they opened the app (winery local date). Powers Equipo: who checked in and when.
CREATE TABLE visits (
  who TEXT NOT NULL,
  day TEXT NOT NULL,
  first_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_at TEXT NOT NULL DEFAULT (datetime('now')),
  hits INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (who, day)
);
