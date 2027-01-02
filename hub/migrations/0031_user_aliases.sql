-- 2 ene 2027 (Eric): a person with more than one Google account (Melanie) signs in with any of them and the Hub treats
-- her as her one user. alias = the other Google address; email = the users row it signs in as. The addresses themselves
-- are data (added in D1), never in this public repo.
CREATE TABLE IF NOT EXISTS user_aliases (
  alias TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  added_by TEXT NOT NULL DEFAULT ''
);
