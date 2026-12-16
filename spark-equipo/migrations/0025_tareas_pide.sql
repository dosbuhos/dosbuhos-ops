-- Lo que pide Dirección: when the person a task is for first opened it (Dirección sees it), a new date that person asks for
-- (with why, and when it was asked; Dirección accepts it or keeps the date), and a question about the task with its answer.
ALTER TABLE tareas ADD COLUMN vista TEXT NOT NULL DEFAULT '';          -- moment (ISO, UTC) the person first opened it, '' while unopened
ALTER TABLE tareas ADD COLUMN pide_fecha TEXT NOT NULL DEFAULT '';     -- YYYY-MM-DD asked for, '' when none is pending
ALTER TABLE tareas ADD COLUMN pide_motivo TEXT NOT NULL DEFAULT '';
ALTER TABLE tareas ADD COLUMN pide_cuando TEXT NOT NULL DEFAULT '';    -- moment (ISO, UTC) it was asked
ALTER TABLE tareas ADD COLUMN pregunta TEXT NOT NULL DEFAULT '';       -- the person's question about the task
ALTER TABLE tareas ADD COLUMN pregunta_cuando TEXT NOT NULL DEFAULT '';
ALTER TABLE tareas ADD COLUMN respuesta TEXT NOT NULL DEFAULT '';      -- Dirección's answer ('' while unanswered)
ALTER TABLE tareas ADD COLUMN respuesta_cuando TEXT NOT NULL DEFAULT '';
