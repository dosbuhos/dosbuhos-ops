-- Members ask to change their name or WhatsApp from their card; staff approve it in Hoy (the card link is the only
-- credential, so these two never change without a person looking).
CREATE TABLE club_change_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person_id INTEGER NOT NULL,
  new_name TEXT NOT NULL DEFAULT '',            -- '' = no change
  new_phone TEXT NOT NULL DEFAULT '',           -- normalized digits, '' = no change
  status TEXT NOT NULL DEFAULT 'pending',       -- pending | approved | rejected
  created_at INTEGER NOT NULL,
  decided_at INTEGER,
  decided_by TEXT NOT NULL DEFAULT ''
);
CREATE INDEX club_change_req_pending ON club_change_requests (status, created_at);
