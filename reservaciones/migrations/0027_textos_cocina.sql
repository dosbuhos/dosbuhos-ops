-- The kitchen's creative brief of a culinary program (Eric, 18 Dec 2026: "send a creative brief to Kitchen for what we
-- need and then what price point and for what date"), and the texts Claude writes for an idea of the catalog before it
-- is programmed ("they should be there by default so you can play around with the design from the start"): marketing's
-- brief, the image prompt and the kitchen's brief, by the idea's key and its month. Programming the idea copies them.
ALTER TABLE programas ADD COLUMN brief_cocina TEXT NOT NULL DEFAULT '';
CREATE TABLE textos_ideas (
  clave TEXT NOT NULL,
  mes TEXT NOT NULL,
  que TEXT NOT NULL,
  texto TEXT NOT NULL,
  actualizada INTEGER NOT NULL,
  PRIMARY KEY (clave, mes, que)
);
