# Lechuza playbook: how the winning ads are made

This is the method behind the January 2027 ads (made 19 Dec 2026), the ones Eric called "just brilliant" and graded
production-ready. It is written for any Claude making Dos Búhos promotion pieces: in a chat, or inside Pulso's flyer
maker. Read it together with the guide in `reservaciones/src/lechuza.js` (tricks, palette, light, measurements, rules).
Every ad named here is in `lotes/`, with its prompt, the ChatGPT image, the layout script and the final file, and
`lotes/README.md` has Eric's grade for each.

The bar, in Eric's words: *"you should be able to one-shot most of these ads."* Generating twice costs tokens in two
AIs. Being exact up front is the whole game.

## 1. The loop for one ad

1. **Facts first.** Take the promo from Pulso's catalog: what happens, who leads it, day and time, place, price, seats,
   what the guest takes home. Check the weekday against the real calendar (1 Jan 2027 is a Friday). Use the catalog
   price; if there is none, mark it `[definir]`, never invent one silently.
2. **Find the one idea** (section 2). Write three candidates and keep the one where the picture and the headline need
   each other.
3. **Pick the trick and the type voice** from the guide, and don't repeat a trick within the month's set. Eric called
   an early set "a one-trick pony".
4. **Write the image prompt** with the recipe in section 3. One fresh ChatGPT chat per piece.
5. **Look at the image at full size** before anything else. Check it against the prompt's CHECK list and against the
   real world (section 6). Fix with one edit at a time. If two edits don't land, start a new chat with the corrected
   full prompt.
6. **Set the type** (section 4). Where you can, put the type into the picture's world (section 5).
7. **Check the finished ad at 100%** (section 6), then show it. Say what is weak instead of hoping it isn't noticed.
8. **Record Eric's grade and his reason** in `lotes/README.md`. The grades are how the next ad gets better.

## 2. The idea

- **One idea, said by one thing.** The best ads are a single object or scene that carries the whole promo, and a short
  headline that completes it. The picture gives the clue; the headline lands it.
  - A pencil floor plan of the cellar with twelve chairs and a wine ring at the head of the table → *Doce lugares.*
  - A cream linen apron and a denim apron on one hook, their ties knotted → *A cuatro manos.*
  - A blank notebook in the shadows of pruned vines, with three resolutions in pencil and "3." left open →
    *Escriba el año.*
  - Three cylinders of wine and a bottle whose label has a couple's handwritten blend → *Póngale nombre.*
  - A wine glass with a black blindfold → *Sin etiqueta.*
  - Looking straight down into a barrel's bung hole → *ANTES DE SER VINO.*
  - A glass of verjus whose shadow is a bunch of grapes → *TODO UVA. Nada de alcohol.*
- **Headline:** 2 to 4 words in Spanish. Either a plain fact said with confidence (*Doce lugares.*) or a phrase the
  picture makes double (*A cuatro manos.*, *Partes iguales.*, *¿Le salió el niño?*). It ends with a period or question
  mark. In the Editorial voice, exactly one word is italic: the one that turns the phrase. No adjectives, nothing sweet,
  and none of the banned words in the guide.
- **Subline:** one or two lines in italic Bodoni that say concretely what happens and who does it, in *usted*:
  "La enóloga abre tres barricas y le sirve, con la pipeta, el mismo vino en tres momentos." The headline makes people
  curious; the subline sells. The picture never repeats what the subline says.
- **Real people are never generated.** Show what they leave behind (an apron, a plan, a handwritten label).
- **Food is never the generated close-up hero.** The masa of a tamal and a vermouth "fountain" read as gross. Food stays
  small, wrapped or whole, or comes from a real photo.

## 3. The image prompt recipe

Use this order, these block names and this level of detail. The prompts in `lotes/*/prompts.json` are the reference;
`lotes/enero-5` got all three images right on the first message.

```
Make a photograph.

USE
A poster for Bodega Dos Búhos, a Mexican winery: <what the event is, in one sentence>. Vertical 4:5. Our team sets
the headline and the details afterwards, so the image has no text, letters, numbers or logos anywhere<, including on
the label / the pages / the barrel>.

SCENE
<A reference: "a quiet still life in the manner of an Aesop or Quintessa print ad">: <one X, one Y, one Z>.
The idea: <the idea in one sentence>. <What we see.>

LAYOUT (percent of the final frame: vertical from the top edge, horizontal from the left edge)
- Scale: 1% of the frame height = <X> cm. Every object is drawn to its real size on that scale.
- Top 0–34%: <empty wall / paper / oak, texture only>. The headline goes here; nothing rises into it.
- Bottom 86–100%: <empty surface>. The details go here.
- Keep 6–8% clear at the left and right edges.

SUBJECTS
1. <Object>: <material, real size in cm, position in % (top, left), colour #hex, state>.
2. ...
Nothing else.

LIGHT
<One named light, its direction and angle, and what it does to the surfaces and shadows.>

CAMERA
<Lens, f-stop, camera height and angle.> Medium-format photograph, fine grain like Kodak Portra 400, matte.

PALETTE
<Each surface with its #hex.>

NEVER
Text, letters, numbers or logos anywhere<, on …>; people or hands; <the extra objects ChatGPT will be tempted to
add>; drink outside its glass; bokeh, glow, haze, lens flare, gradients; 3D render look.

CHECK BEFORE YOU SHOW ME
1. <A layout fact with numbers.> 2. <The key object fact.> 3. <The thing most likely to go wrong.>
4. No letters anywhere. Show one image and no commentary.
```

- **Tell it the idea.** "The idea: two chefs, one kitchen." ChatGPT composes better when it knows what the picture is
  for.
- **Count things** that the copy depends on: twelve chairs, seven barrels per side, three cylinders.
- **Give real sizes and shapes** for everything, from `MEDIDAS` in the guide. When an object is a tool people know
  (a wine thief, a pipette, a cork), describe its exact geometry and what it must NOT be. The first wine thief came back
  with a pointed glass tip; the fix said: one straight tube, the same diameter end to end, open top as wide as the tube
  so a thumb covers it, blunt rounded bottom with a 7 mm hole, "NO point, NO needle, NO long taper".
- **Ask for blank surfaces where our type or our handwriting will go** (a blank wrap-around label, blank pages), and
  then never leave them blank (section 5).
- **If ChatGPT answers that it read the prompt as an edit request** (common with long prompts), reply only:
  `Generate it now, text to image, from the description above.`
- **Edits:** `Edit the last image. Change only <X>. Keep everything else exactly the same: <list>.` Then the exact
  geometry of the fix. One change per message.
- **Bottles with our label:** ChatGPT draws the bottle at the exact size with a blank wrap-around label, and
  `etiqueta.py` wraps our real label from the printer's PDF onto it. Never paste a flat packshot.

## 4. Setting the type

The kit is `tipo/kit.py` (`bodoni`, `archivo`, `draw_runs`, `tracked`, `logo`). The scripts in `lotes/` are worked
examples of every layout below.

- **Canvas** 1080 × 1350, margin 84 px.
- **Headline** at the top left, over the empty zone. Editorial voice: Bodoni Moda at 124–150 px with one italic word.
  Cartel voice (Escala, Collage, Sustitución): Archivo extra-condensed black caps filling the width. Grabado voice:
  Archivo caps in the print's ink colour, with the second line in Bodoni italic.
- **Bodoni must stay at optical size 24 or below.** Above about 28, Bodoni Moda's outlines drop hairlines: "Doce"
  prints as "Docc", "Partes" as "Partcs", "Cuatro" as "Cualro", and the italic loses its "t" and "A" bars. The kit
  clamps this, and the team's static fonts in `tipo/canva/` are rebuilt at safe sizes. Check every headline letter at
  100% anyway.
- **Subline:** italic Bodoni at 30–31 px, 38–44 px line spacing, in a warm near-black like (52,46,42), never pure black.
- **Details:** Archivo caps at 15–22 px with 12–16% tracking. The date line is heavier (weekday, day, month · time ·
  place). Price in Bodoni at 42–56 px, followed by "POR PERSONA · N LUGARES".
- **The closing block on every ad:** DOSBUHOS.COM · WHATSAPP 415 124 7583 · @VINEDODOSBUHOS · EVITE EL EXCESO. Drop
  EVITE EL EXCESO only when the event serves no alcohol at all (the verjus ad). Without these layers an ad looks like a
  mock-up.
- **Logo** at the bottom right: black on light, white on dark, 100–170 px wide. It can also live inside a device, such
  as the title block of the floor plan.
- **Put the details where the picture has room.** Use the free columns beside the subject (the aprons: date at the
  left, price and contact at the right), never across it. If the bottom zone is tight, move the picture up and extend
  the plain background (`subir`, `shift_paper`), or set the details in cream on a ledge.
- **Keep 20 px or more** between any letter and any object.

## 5. What moved ads from B to A

- **Type that belongs to the picture.** The barrel ad went from C- to "a lot better" when the headline was stamped into
  the oak (dark brown multiplied so the grain shows through). The floor plan carries its details in an architect's title
  block drawn in graphite. Look for the version of type that the object would really carry.
- **A human mark on a blank surface.** A blank label or a blank page reads as unfinished. The blending ad went from B+
  to finished when the couple's blend was pencilled on the label ("Tinto de Pau y Toño · 60 · 30 · 10 · enero '27").
  The notebook got three resolutions with "3." left open and the pencil tip waiting. Use Caveat with graphite grain, a
  1–2° tilt, multiplied onto the paper and wrapped to the surface's shape.
- **The right object, exactly.** Real tools, real bottle proportions (a sparkling bottle is 3.33 times as tall as it is
  wide), real label height (9 cm on a 75 cl bottle, never stretched), open bottles bare with no foil, the cork and cage
  on the table.

## 6. Checks before showing anything

1. The image at full size: every CHECK item in the prompt, object counts, scale, geometry against the real thing,
   nothing gross, no stray letters.
2. The finished ad at full size, then 100% crops of the headline and the details: every letter whole, nothing touching,
   contrast enough over shadows and texture.
3. Facts: weekday matches the date, time, place, price from the catalog, seats, what's included, the closing block,
   EVITE EL EXCESO when there's alcohol.
4. Then say plainly what is still weak, if anything.

## 7. What failed, so it isn't repeated

| What | Why it failed | Do instead |
|---|---|---|
| Generated food close-up (tamal masa) | Read as gross | Food small, wrapped or from a real photo |
| Vermouth poured from a fountain | Read as dirty water | Drink stays in its glass |
| Flat bottle packshot pasted on the scene | Out of scale, fake | Blank wrap label + `etiqueta.py` |
| Chunky bottle, stretched label, foil on an open bottle | Wrong proportions | `MEDIDAS`; open bottles bare |
| Museum cutaway of a barrel (C-) | Looked like a 3D render | A real view: down into the bung hole |
| Wine thief with a pointed tip | Not the real tool | Exact geometry and a NO list |
| Blank label on the blending bottle (B+) | Looked unfinished | Pencil the blend's name on it |
| The same trick across a set | "One-trick pony" | One trick per piece, varied in the month |
| Busy footer under a still life | Cramped | Move the picture up, set details on the ledge |
| Bodoni above optical size 24 | Missing letter bars | Kit clamp; check at 100% |
| Long ChatGPT chats for corrections | It stops correcting | New chat with the full corrected prompt |

## 8. For Pulso's flyer maker

The app has to work like this chat, or it will produce generic images. So it does what this chat did:

- Its Claude reads this playbook, the guide and the graded examples in `lotes/` before writing anything, and uses the
  strongest model for the idea and the art direction.
- It looks at the image ChatGPT returns and places the type where the picture has room, in the right voice, with the
  closing block. Then it looks at the finished flyer, runs the checks in section 6, and fixes what fails before anyone
  sees it.
- Staff never type raw image prompts. They describe a change in their own words, and Claude turns it into an exact
  "change only X" edit.
- New grades from Eric go into `lotes/README.md` so the examples keep getting better.
