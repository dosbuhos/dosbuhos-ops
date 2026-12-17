-- Club de beneficios: whether a membership type is rolled out. A program that is not launched stays in the grid for
-- design work but gives nothing on cards and takes no invitations. Live today: Fundadores and Amigos y familia.
ALTER TABLE club_programs ADD COLUMN launched INTEGER NOT NULL DEFAULT 0;
UPDATE club_programs SET launched = 1 WHERE id IN ('fundadores', 'amigos');
