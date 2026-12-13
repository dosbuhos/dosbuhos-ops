-- Velada: the event page of the cotizador Worker (plantilla y pagos, orden de servicio, contabilidad, cierre), served
-- through the Hub with Google sign-in. v1 is for Eric (Hub admin) and Melanie only.
INSERT OR IGNORE INTO apps (slug, name, section, description, status, mode, url, binding, public, sort) VALUES
  ('velada', 'Velada · eventos', 'ventas', 'Hoja de cada evento: plantilla y pagos, orden de servicio, contabilidad y cierre', 'live', 'proxy', '', 'COTIZADOR', 0, 51);
INSERT OR IGNORE INTO grants (email, slug, role, granted_by, created_at) VALUES
  ('melanie@dosbuhos.com', 'velada', 'editor', 'emaycotte@gmail.com (vía Claude)', CAST(strftime('%s','now') AS INTEGER) * 1000);
