-- Klaviyo's OpenTable integration also keeps a Reservation record per booking (a custom object), always in its
-- current state: the date and time after a guest moves it, the table, the status. It also covers phone bookings with
-- no guest contact and walk-ins, which never produce a reservation event. kv_ref is that record's id
-- ("1258120-<id>"), the same id as the $event_id of the booking's events. Rows known only through the records get
-- confirmation_id 'ko-<id>'. See src/connectors/klaviyo-records.ts.
ALTER TABLE ot_reservations ADD COLUMN kv_ref TEXT;
CREATE UNIQUE INDEX ot_reservations_kv_ref ON ot_reservations(kv_ref) WHERE kv_ref IS NOT NULL;
