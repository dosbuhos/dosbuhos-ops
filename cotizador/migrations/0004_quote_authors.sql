-- Who created a quote and who last edited it (shown in the event list). Hub sign-in name when there is one,
-- otherwise the quote's "Prepara" field. Old rows stay empty and fall back to `por`.
ALTER TABLE quotes ADD COLUMN created_by TEXT NOT NULL DEFAULT '';
ALTER TABLE quotes ADD COLUMN updated_by TEXT NOT NULL DEFAULT '';
