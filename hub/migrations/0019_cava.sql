-- /cava/ opens Cava (Worker cava) through the Hub's proxy: the San Antonio wine cave Eric and Diane share.
-- Rack map, bottles with who bought them, notes, quick tastings and pulls.
INSERT OR IGNORE INTO apps (slug, name, section, description, status, mode, url, binding, public, sort) VALUES
  ('cava', 'Cava · San Antonio', 'bodega', 'La cava de San Antonio: mapa del rack, botellas, notas y catas', 'live', 'proxy', '', 'CAVA', 0, 90);
