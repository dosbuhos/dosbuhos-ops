-- A field visit is outreach (Eric, 22 Dec 2026: "field visits to drum up clients"): each one says what comes next.
ALTER TABLE kpi_registros ADD COLUMN siguiente TEXT NOT NULL DEFAULT '';
