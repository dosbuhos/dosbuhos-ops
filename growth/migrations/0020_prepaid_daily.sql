-- Prepaid income per visit day that no Parrot check holds, as Pulso counts it (reservaciones/src/recorridos.js,
-- prepagosPorDia), so Growth Terminal and Pulso show the same sales (Eric, 20 Dec 2026). Filled by pos_sync through
-- the PULSO service binding. Amounts include IVA, minor units; readers take IVA out per column, as Pulso does.
CREATE TABLE IF NOT EXISTS prepaid_daily (
  local_date TEXT PRIMARY KEY,
  tours_minor INTEGER NOT NULL DEFAULT 0,
  kitchen_minor INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
