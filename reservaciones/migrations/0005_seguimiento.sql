-- Follow-up for the team: who the person is and how urgent it is, from the grade (src/calificar.js).
ALTER TABLE conversaciones ADD COLUMN nombre TEXT NOT NULL DEFAULT '';      -- the guest's name, if the chat shows it ('' once purged)
ALTER TABLE conversaciones ADD COLUMN quien TEXT NOT NULL DEFAULT '';       -- huesped | evento | operador | proveedor | prensa | otro
ALTER TABLE conversaciones ADD COLUMN prioridad TEXT NOT NULL DEFAULT '';   -- alta | media | baja (only when seguimiento = 1)
