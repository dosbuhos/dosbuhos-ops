-- Private settings read only for admins: the director's monthly cost and the margin used to count revenue.
-- Values are set in the app (or straight in D1), never in this repo, which is public.
CREATE TABLE IF NOT EXISTS ajustes (k TEXT PRIMARY KEY, v TEXT NOT NULL, actualizado TEXT NOT NULL DEFAULT '', por TEXT NOT NULL DEFAULT '');
