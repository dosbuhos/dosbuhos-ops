-- Who follows up with an externo they called themselves (Eric, 1 Dec 2026): anyone may call a locksmith or a
-- carpenter and give them the job; that person then coordinates it until it is done.
ALTER TABLE tasks ADD COLUMN coord_by INTEGER REFERENCES users(id);
