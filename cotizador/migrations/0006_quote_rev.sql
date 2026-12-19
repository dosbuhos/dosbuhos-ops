-- Two people on the same quote (19 dic 2026): every save carries the revision it was based on; a save based on an older
-- revision is refused (409) so nobody overwrites someone else's changes. editor / editor_at: who has the quote open now
-- (a heartbeat from the open screen), to warn before two people edit at once.
ALTER TABLE quotes ADD COLUMN rev INTEGER NOT NULL DEFAULT 0;
ALTER TABLE quotes ADD COLUMN editor TEXT NOT NULL DEFAULT '';
ALTER TABLE quotes ADD COLUMN editor_at TEXT NOT NULL DEFAULT '';
