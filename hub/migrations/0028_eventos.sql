-- Eventos: Luis's follow-up list and month from Pulso (reservaciones/ Worker, src/lista-publica.js appDeEventos), behind
-- Google sign-in instead of an open link (Eric, 22 Dec 2026). For eventos@ (Luis), Melanie, and Eric as Hub admin.
INSERT OR IGNORE INTO apps (slug, name, section, description, status, mode, url, binding, public, sort) VALUES
  ('eventos', 'Eventos · CRM', 'ventas', 'Prospectos de eventos de Luis, seguimiento y su mes', 'live', 'proxy', '', 'RESERVACIONES', 0, 49);
INSERT OR IGNORE INTO users (email, name, is_admin, active, created_at) VALUES
  ('eventos@dosbuhos.com', 'Luis Quezada', 0, 1, CAST(strftime('%s','now') AS INTEGER) * 1000);
INSERT OR IGNORE INTO grants (email, slug, role, granted_by, created_at) VALUES
  ('eventos@dosbuhos.com', 'eventos', 'editor', 'emaycotte@gmail.com (vía Claude)', CAST(strftime('%s','now') AS INTEGER) * 1000),
  ('melanie@dosbuhos.com', 'eventos', 'editor', 'emaycotte@gmail.com (vía Claude)', CAST(strftime('%s','now') AS INTEGER) * 1000);
