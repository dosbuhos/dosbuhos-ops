-- /atalaya/ opens Atalaya (Worker atalaya) through the Hub's proxy: one screen across the business units.
-- It has no database of its own and writes nothing: it reads reservaciones, spark-equipo, growth,
-- wineclub-production, rumbo and cotizador, and sends you to the app that owns each thing.
-- No grants row: it shows every unit's money and every person's numbers, so Hub admins and the app's own
-- ADMIN_EMAILS are the whole audience. The reps see their own leads through Pulso's links instead.
-- The 'kpis' placeholder from 0001 ('Tablero de KPIs', status soon) is what this app turned out to be; it is
-- left alone here so Eric can decide whether to retire it.
INSERT OR IGNORE INTO apps (slug, name, section, description, status, mode, url, binding, public, sort) VALUES
  ('atalaya', 'Atalaya', 'admin', 'Lo que pasa en cada unidad de negocio: leads, ingreso y salud de los datos', 'live', 'proxy', '', 'ATALAYA', 0, 1);
