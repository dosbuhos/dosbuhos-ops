-- What was really charged to the card of whoever paid, when it is not the ticket's total: the tip, or a bill split between two cards.
ALTER TABLE tickets ADD COLUMN devolver REAL NOT NULL DEFAULT 0;
