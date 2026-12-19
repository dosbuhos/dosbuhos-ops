-- PDFs are posted, then served by GET from a short-lived job, because Chrome re-requests the URL with GET when the
-- user saves a PDF it is showing; a POST-only URL fails with "network error". Rows older than 2 days are deleted on insert.
CREATE TABLE IF NOT EXISTS pdf_jobs (
  token TEXT PRIMARY KEY,
  kind TEXT NOT NULL,          -- 'doc' (event documents) or 'prop' (client proposal)
  data TEXT NOT NULL,          -- the posted JSON (and, for proposals, the note used on the cover)
  created INTEGER NOT NULL
);
