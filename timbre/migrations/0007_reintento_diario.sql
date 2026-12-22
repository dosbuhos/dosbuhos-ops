-- The portal does not have the ticket yet, or is down: tried again by itself every day.
ALTER TABLE tickets ADD COLUMN revisar INTEGER NOT NULL DEFAULT 0;      -- when to try again (ms); 0: a person is needed
ALTER TABLE tickets ADD COLUMN revisiones INTEGER NOT NULL DEFAULT 0;   -- how many times it has been put off
