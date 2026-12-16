-- A task's priority: Alta, Normal or Baja. Dirección sets it; the list stays in date order and "Alta" is a tag and a filter.
ALTER TABLE tareas ADD COLUMN prioridad TEXT NOT NULL DEFAULT 'Normal';
