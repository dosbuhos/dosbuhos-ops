-- Lines looked up by their check: Pulso's guest profiles read what was ordered on the checks matched to a guest's
-- earlier visits (reservaciones/src/perfiles.js), a few dozen checks at a time.
CREATE INDEX IF NOT EXISTS pos_items_order ON pos_items(order_uuid);
