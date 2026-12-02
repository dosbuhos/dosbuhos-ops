-- Two wins Eric credited on 2 Dec 2026: email marketing, and recipe costing with the food cost app (the food cost
-- placeholder from 0002 becomes that win, confirmed). The role gains a 'marketing' area for the email work.
INSERT INTO logros (titulo, detalle, area, iniciativa_id, fecha, etapa, url, revisar, por, creado) VALUES
  ('Email marketing: el boletín «Notas del Viñedo» desde Klaviyo',
   'Lleva el email marketing de la casa: el boletín «Notas del Viñedo» ya sale desde Klaviyo, a la lista con consentimiento. Reconocido por Eric.',
   'marketing', NULL, '2026-12-01', 'marcha', '', 0, 'cabosari@dosbuhos.com', '2026-12-02T13:00:00.000Z');
UPDATE logros SET titulo = 'Costeo de recetas y app de costo de alimentos',
  detalle = 'Apoya el costeo de recetas con cocina para que el costo de alimentos esté en línea, y armó una app para llevarlo. Reconocido por Eric.',
  revisar = 0 WHERE titulo = 'Herramienta de costo de alimentos continuo';
-- The first private-label sale (Café Rama), confirmed by Eric.
UPDATE logros SET titulo = 'Primera venta de etiqueta privada: Café Rama',
  detalle = 'Cerró la primera venta de etiqueta privada: primer pedido de Café Rama con su diseño aprobado. Reconocido por Eric.',
  revisar = 0 WHERE titulo = 'Etiqueta privada Café Rama: primer pedido y diseño aprobado';
