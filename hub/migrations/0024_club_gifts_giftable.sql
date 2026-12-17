-- Regalos: gifts a member can pass to a friend (the code travels by WhatsApp and front desk marks it used),
-- and the 'semestral' kind (once every 6 months). Updates the two seeded gifts to what was decided.
ALTER TABLE club_gifts ADD COLUMN giftable INTEGER NOT NULL DEFAULT 0;   -- 1 = the code can be sent to someone else
ALTER TABLE club_gift_redemptions ADD COLUMN used_at INTEGER;             -- when front desk accepted the code
ALTER TABLE club_gift_redemptions ADD COLUMN used_by TEXT NOT NULL DEFAULT '';

UPDATE club_gifts SET detail = 'Una botella de Mosaico Tinto o Mosaico Blanco para llevar a casa, en tu mes de cumpleaños.',
  staff_note = 'Entrega una botella de Mosaico Tinto o Mosaico Blanco (la que elija) y regístrala en Parrot con el descuento "Regalo club" y este código en la nota.'
  WHERE kind = 'cumple' AND name = 'Botella de cumpleaños' AND created_by = 'sistema';
UPDATE club_gifts SET kind = 'semestral', giftable = 1,
  detail = 'Un tour por el viñedo y una cata para 2 personas, cada semestre (enero a junio y julio a diciembre). Úsalo tú o regálalo: le mandas el código por WhatsApp. Si no se usa en el semestre, se pierde.',
  staff_note = 'Revisa el código en el club (Regalos) y márcalo como usado. Registra el tour y la cata en Parrot con el descuento "Regalo club" y este código en la nota.'
  WHERE name = 'Tour y cata para 2' AND created_by = 'sistema';
