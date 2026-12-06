-- What a conversation could be worth, in MXN with IVA: estimated by Claude from our prices, or set by a person.
ALTER TABLE conversaciones ADD COLUMN valor INTEGER;                       -- NULL = not estimated yet
ALTER TABLE conversaciones ADD COLUMN valor_base TEXT NOT NULL DEFAULT ''; -- how it was figured ("200 personas × $1,500")
ALTER TABLE conversaciones ADD COLUMN valor_fijo INTEGER NOT NULL DEFAULT 0; -- 1 when a person set it; the estimator leaves it alone
ALTER TABLE conversaciones ADD COLUMN valor_intentos INTEGER NOT NULL DEFAULT 0;
