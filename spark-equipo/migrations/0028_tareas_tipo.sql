-- Two kinds of task. 'pedido': something Dirección (Eric or Carlos) asked a person for; it goes on top of that person's
-- Inicio as "Lo que te pide Dirección". 'seguimiento': a follow-up of one account that Spark drew from the CRM (clients to
-- reconnect, the 8% bonus, overdue follow-ups, collections); it lives in its own folded list, "Seguimientos del CRM".
ALTER TABLE tareas ADD COLUMN tipo TEXT NOT NULL DEFAULT 'pedido';
-- The batches made from the CRM in December: one task per account.
UPDATE tareas SET tipo = 'seguimiento' WHERE lote IN ('Reconectar clientes', 'Bonificación 8%', 'Seguimientos vencidos') AND cuenta != '';
