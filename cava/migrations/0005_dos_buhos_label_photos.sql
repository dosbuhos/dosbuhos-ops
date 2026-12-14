-- Starter label photos for our own wines: the dosbuhos.com bottle shots (card/public/bottles/) set on the cream card.
-- Only fills wines that have no photo yet.
UPDATE wines SET photo = 'label/1.jpg' WHERE id = 1 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/2.jpg' WHERE id = 2 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/3.jpg' WHERE id = 3 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/4.jpg' WHERE id = 4 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/5.jpg' WHERE id = 5 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/6.jpg' WHERE id = 6 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/11.jpg' WHERE id = 11 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/12.jpg' WHERE id = 12 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/13.jpg' WHERE id = 13 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/14.jpg' WHERE id = 14 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/18.jpg' WHERE id = 18 AND (photo IS NULL OR photo = '');
UPDATE wines SET photo = 'label/19.jpg' WHERE id = 19 AND (photo IS NULL OR photo = '');
