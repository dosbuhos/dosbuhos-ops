-- The cotizador now lives at velada.dosbuhos.com (custom domain on the cotizador Worker; workers.dev still works).
UPDATE apps SET name = 'Velada · cotizador', url = 'https://velada.dosbuhos.com', description = 'Cotiza eventos con fotos de los espacios: menú, barra, espacio, propina, consumo mínimo, propuesta y contrato' WHERE slug = 'cotizador';
