-- A discount that is only for cash (Eric, 17 Dec 2026: the VIP Club Card of San Miguel gives 10% on wine and the
-- restaurant only when paying cash, so the card fee is saved). Pulso counts the checks at that % paid by card anyway.
ALTER TABLE programas ADD COLUMN solo_efectivo INTEGER NOT NULL DEFAULT 0;
UPDATE programas SET descuento = 10, solo_efectivo = 1,
  gancho = '10% en vino y restaurante para los socios de la VIP Club Card, solo pagando en efectivo.',
  idea = 'Los socios de la VIP Club Card de San Miguel tienen 10% de descuento en vino y en el restaurante, solo si pagan en efectivo: así no pagamos la comisión de la tarjeta. Si pagan con tarjeta, no aplica.',
  medir = 'Cuentas con 10% de descuento, cuánto se regala, si gastan más o menos que las demás, y cuántas se pagaron con tarjeta (no debería haber ninguna).',
  formato = 'Todos los días, solo en efectivo.'
  WHERE titulo = 'Tarjeta VIP San Miguel';
