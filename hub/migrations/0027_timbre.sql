-- /timbre/ opens Timbre (Worker timbre) through the Hub's proxy: photographed tickets and online purchases turned into
-- facturas, and what is owed to whoever paid out of pocket.
INSERT OR IGNORE INTO apps (slug, name, section, description, status, mode, url, binding, public, sort) VALUES
  ('timbre', 'Timbre · facturas', 'admin', 'Foto del ticket, y Timbre pide la factura. Compras en línea, gastos y reembolsos', 'live', 'proxy', '', 'TIMBRE', 0, 3);
