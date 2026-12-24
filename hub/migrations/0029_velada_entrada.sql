-- 24 dic 2026 (Eric): velada.dosbuhos.com sits behind the Google sign-in. The Hub's `cotizador` app is now the way in:
-- the Worker answers /cotizador/ with a short pass back to velada.dosbuhos.com (cotizador/src/sesion.js).
-- Melanie keeps everything she had: role admin on the app is the whole quoter; any other role is the salesperson's version.
UPDATE apps SET mode = 'proxy', binding = 'COTIZADOR', url = '' WHERE slug = 'cotizador';
UPDATE grants SET role = 'admin' WHERE email = 'melanie@dosbuhos.com' AND slug = 'cotizador';
