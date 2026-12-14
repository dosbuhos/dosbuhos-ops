-- /requisa/ opens Requisa (Worker requisa) through the Hub's proxy: purchase requisitions, approved by amount
-- before the money moves, and the supplier and price database built from the CFDI XMLs the accountants hold.
-- Replaces the paper ORDEN DE COMPRA pad.
INSERT OR IGNORE INTO apps (slug, name, section, description, status, mode, url, binding, public, sort) VALUES
  ('requisa', 'Requisa · compras', 'admin', 'Requisiciones de compra, facturas y el historial de precios por proveedor', 'live', 'proxy', '', 'REQUISA', 0, 2);
