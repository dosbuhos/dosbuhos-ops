-- A task made from a lead that came in through Pulso (chat or email) keeps that conversation's id, so the lead shows its
-- task and the task's result goes back to the conversation (src/leads.js).
ALTER TABLE tareas ADD COLUMN lead TEXT NOT NULL DEFAULT '';
