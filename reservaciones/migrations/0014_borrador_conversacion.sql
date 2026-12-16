-- A reply to a conversation, written by Claude with what Tito knows or by a person, kept until it is sent
-- (Eric, 16 Dec 2026: "click a button, see auto-generated text ... copy and paste, open the email and send").
ALTER TABLE conversaciones ADD COLUMN borrador TEXT NOT NULL DEFAULT '';
ALTER TABLE conversaciones ADD COLUMN borrador_en INTEGER;
