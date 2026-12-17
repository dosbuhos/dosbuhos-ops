-- The wine discount applies at the winery shop only: the online store can't see club cards yet.
UPDATE club_benefits SET name = 'Descuento en vino para llevar — Tienda de la bodega',
  phrase = '{v}% en vino para llevar, en la tienda de la bodega',
  rules = 'Botellas para llevar, en la tienda de la bodega · no aplica al vino en la mesa ni a la tienda en línea'
  WHERE id = 'vino';
