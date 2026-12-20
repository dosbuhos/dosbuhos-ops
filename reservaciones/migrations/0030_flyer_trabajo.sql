-- Flyers made in the background (Eric, 20 Dec 2026: "would it be better for it to generate and then it appears somewhere
-- when it's done? ... come back here in 5 minutes"). A Cloudflare Workflow runs the steps (src/flyer-flujo.js) and
-- writes where it is here, so the studio can be closed and the program's card shows the flyer when it is ready.
ALTER TABLE flyers ADD COLUMN trabajo TEXT NOT NULL DEFAULT '';         -- the step running: idea|imagen|maqueta|revision|cambio; '' = idle
ALTER TABLE flyers ADD COLUMN trabajo_desde INTEGER;                    -- when the job started (ms)
ALTER TABLE flyers ADD COLUMN trabajo_error TEXT NOT NULL DEFAULT '';   -- why the last job stopped, in plain Spanish
ALTER TABLE flyers ADD COLUMN instancia TEXT NOT NULL DEFAULT '';       -- the Workflow instance id of the last job
ALTER TABLE flyers ADD COLUMN listo INTEGER;                            -- when the last job finished (ms): the red dot on Programas
ALTER TABLE flyers ADD COLUMN revision TEXT NOT NULL DEFAULT '';        -- JSON list of what Claude's final check found and fixed
ALTER TABLE flyers ADD COLUMN por_email TEXT NOT NULL DEFAULT '';       -- who asked for it, to tell them when it is ready
