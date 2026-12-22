-- Events that fall through after they were sold (Eric, 22 Dec 2026). While the month of the sale is open the sale just
-- drops out; once that month is approved it stays as it was, and the amount comes off the score of the month of the
-- cancellation. src/kpis.js writes the row by itself when a deal stops being confirmed in Velada or won in the CRM.
CREATE TABLE IF NOT EXISTS kpi_cancelaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  persona TEXT NOT NULL,
  ref TEXT NOT NULL,                             -- the sale's ref: ve:<quote>, cr:<conversation>, rg:<log>, aj:<review>, tr:<old deal>
  cliente TEXT NOT NULL,
  monto INTEGER NOT NULL DEFAULT 0,              -- what it had counted for, MXN without IVA
  mes_venta TEXT NOT NULL,                       -- YYYY-MM it was sold in
  fecha TEXT NOT NULL,                           -- YYYY-MM-DD it was cancelled
  mes TEXT NOT NULL DEFAULT '',                  -- YYYY-MM it comes off; '' when nothing has to (its month was still open)
  motivo TEXT NOT NULL DEFAULT '',               -- '' until someone says why
  nota TEXT NOT NULL DEFAULT '',
  perdonada INTEGER NOT NULL DEFAULT 0,          -- 1: the owner decided it does not come off
  quien TEXT NOT NULL DEFAULT '',                -- who gave the reason
  creado INTEGER NOT NULL,
  UNIQUE (persona, ref)
);
