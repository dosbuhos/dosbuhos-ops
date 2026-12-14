-- Cava: the San Antonio wine cave. A wine is a label + vintage; a bottle is one physical bottle in one slot.
CREATE TABLE IF NOT EXISTS wines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,          -- short code printed on the rack map (CF20, GPF23 …)
  name TEXT NOT NULL,
  producer TEXT NOT NULL DEFAULT '',
  vintage TEXT NOT NULL DEFAULT '',   -- text: 'NV', '2022*', '?'
  region TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'Red' CHECK (type IN ('Red','White','Rosé','Orange','Sparkling','Fortified','Aperitif')),
  about TEXT NOT NULL DEFAULT '',     -- producer / wine info
  flag TEXT NOT NULL DEFAULT '',      -- e.g. 'Check before pouring' — shown as a warning
  photo TEXT NOT NULL DEFAULT '',     -- R2 key of the label photo
  ours INTEGER NOT NULL DEFAULT 0,    -- 1 = Dos Búhos wine
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bottles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wine_id INTEGER NOT NULL REFERENCES wines(id),
  rack TEXT NOT NULL DEFAULT 'Rack 1',
  row INTEGER,                        -- 0 = floor under the rack, 1 = bottom shelf … 8 = top
  slot INTEGER,                       -- 1 = far right as you face the rack … 9
  bought_by TEXT NOT NULL DEFAULT '' CHECK (bought_by IN ('','Eric','Diane','Both')),
  added_at INTEGER NOT NULL,
  added_by TEXT NOT NULL DEFAULT '',
  pulled_at INTEGER,                  -- NULL = still in the cave
  pulled_by TEXT NOT NULL DEFAULT '',
  pull_reason TEXT NOT NULL DEFAULT ''
);
-- One bottle per slot while it is in the cave.
CREATE UNIQUE INDEX IF NOT EXISTS bottles_slot ON bottles(rack, row, slot) WHERE pulled_at IS NULL AND row IS NOT NULL;
CREATE INDEX IF NOT EXISTS bottles_wine ON bottles(wine_id);

CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wine_id INTEGER NOT NULL REFERENCES wines(id),
  at INTEGER NOT NULL,
  by TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS notes_wine ON notes(wine_id);

CREATE TABLE IF NOT EXISTS tastings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wine_id INTEGER NOT NULL REFERENCES wines(id),
  at INTEGER NOT NULL,
  by TEXT NOT NULL DEFAULT '',
  tasters TEXT NOT NULL DEFAULT '[]',   -- JSON list of names
  look TEXT NOT NULL DEFAULT '',
  aromas TEXT NOT NULL DEFAULT '[]',    -- JSON list
  acidity INTEGER, tannin INTEGER, body INTEGER, alcohol INTEGER, sweetness INTEGER, finish INTEGER,  -- 1–5
  score INTEGER,                        -- 70–100
  drink TEXT NOT NULL DEFAULT '',       -- Drink now / Hold / Past it
  impression TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS tastings_wine ON tastings(wine_id);
