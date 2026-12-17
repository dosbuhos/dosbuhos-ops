-- Club de beneficios: member numbers by program (FF001, OG001, ...). One number per person, taken from the first
-- program with a prefix they hold (by program order); it never changes after that. Programs without a prefix
-- give no number. Existing members are numbered in the order they joined.
ALTER TABLE club_programs ADD COLUMN prefix TEXT NOT NULL DEFAULT '';
ALTER TABLE club_people ADD COLUMN member_no TEXT;
CREATE UNIQUE INDEX club_people_member_no ON club_people(member_no) WHERE member_no IS NOT NULL;
UPDATE club_programs SET prefix = 'OG' WHERE id = 'fundadores';
UPDATE club_programs SET prefix = 'FF' WHERE id = 'amigos';
UPDATE club_programs SET prefix = 'EQ' WHERE id = 'empleados';
UPDATE club_programs SET prefix = 'NV' WHERE id = 'novios';
WITH pick AS (
  SELECT p.id AS pid, p.created_at,
    (SELECT g.prefix FROM club_memberships m JOIN club_programs g ON g.id = m.program_id
      WHERE m.person_id = p.id AND m.status IN ('active', 'pending') AND g.prefix <> '' ORDER BY g.sort LIMIT 1) AS pre
  FROM club_people p
), num AS (
  SELECT pid, pre || printf('%03d', ROW_NUMBER() OVER (PARTITION BY pre ORDER BY created_at, pid)) AS no FROM pick WHERE pre IS NOT NULL
)
UPDATE club_people SET member_no = (SELECT no FROM num WHERE num.pid = club_people.id) WHERE id IN (SELECT pid FROM num);
