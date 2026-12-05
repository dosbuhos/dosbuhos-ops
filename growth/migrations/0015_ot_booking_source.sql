-- Where OpenTable says a reservation came from, as Guest Center's export reports it ("Fuente"):
--   red       Red de OpenTable: booked on opentable.com or the app (billed per seated guest)
--   web       Tu red: the restaurant's own website or links (free)
--   telefono  Por teléfono / En el restaurante: entered by staff
--   bonnie    Teléfono/I.A.: booked by the phone agent
--   walkin    Sin reservación
-- The Klaviyo feed does not carry it; reservaciones/scripts/importar-guestcenter.mjs fills it. '' until then.
ALTER TABLE ot_reservations ADD COLUMN booking_source TEXT NOT NULL DEFAULT '';
