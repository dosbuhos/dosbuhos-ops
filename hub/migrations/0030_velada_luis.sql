-- 24 dic 2026 (Eric): Luis (eventos@) quotes in Velada with the salesperson's version (cotizador/src/venta.js).
INSERT OR IGNORE INTO grants (email, slug, role, granted_by, created_at) VALUES ('eventos@dosbuhos.com', 'cotizador', 'editor', 'emaycotte@gmail.com', unixepoch() * 1000);
UPDATE apps SET description = 'Cotiza eventos con fotos de los espacios: menú, barra, espacio y propuesta en PDF' WHERE slug = 'cotizador';
