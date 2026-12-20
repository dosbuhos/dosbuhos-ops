# Lechuza · herramientas

Lechuza is the design system for Dos Búhos promotions (the guide lives in Pulso: `reservaciones/src/lechuza.js`,
and in the Claude doc "Lechuza · Dos Búhos design system"). This folder holds the tools that run outside Pulso.
Nothing here is deployed; there is no Worker.

**Start with `PLAYBOOK.md`:** how the winning ads are made, step by step, with what failed and why. Any Claude making a
Dos Búhos ad (in a chat or in Pulso) reads it first.

| Folder | What's in it |
|---|---|
| `PLAYBOOK.md` | The method: the idea, the prompt recipe, setting the type, the checks, the failures |
| `lotes/` | Every January 2027 ad: prompt, ChatGPT image, layout script, finished ad, and Eric's grade (`lotes/README.md`) |
| `tipo/kit.py` | The type kit the layout scripts use (Bodoni Moda, Archivo, Caveat, the logo), with the Bodoni optical-size fix |
| `tipo/fuentes/` | The variable fonts the kit uses (OFL) |
| `tipo/canva/` | The team's static "Lechuza …" fonts for Canva, rebuilt 19 Dec 2026 so no letter loses its bar. "Bodoni Titular" is for headlines; "Bodoni Texto" (added 20 Dec, optical size 11) is for anything under about 70 px, where Titular's hairlines (hyphen, e and t bars) disappear |
| `etiqueta.py`, `etiquetas/` | Our real label wrapped onto a generated bottle (below) |

Needs Python 3 with `pillow`, `numpy` and `opencv-python`.

**Pulso's flyer maker reads this folder.** `reservaciones/src/flyer.js` gives Claude the playbook, the graded table in
`lotes/README.md`, the batch-5 prompts and the wine-thief edit (generated into `reservaciones/src/lechuza-saber.js`),
and shows it the sheet of the fifteen finals (`reservaciones/public/n/flyer/ejemplos.jpg`). After changing any of them:

```
node reservaciones/scripts/lechuza-saber.mjs     # the text (a test fails until this is run)
python3 lechuza/hoja-ejemplos.py                 # the sheet
```

## Our real label on a generated bottle: `etiqueta.py`

ChatGPT draws the bottle to exact size with a **blank** label that wraps around it (see MEDIDAS in the guide).
This script puts the real label on it, from the printer's PDF: true label height for that bottle, wrapped as a
cylinder, turned so both ends sit behind the bottle (only label shows across the band), lit by the photo's own
light, on heavy textured stock with edge thickness and the PDF's rounded corners. OpenAI's image guide says the
same thing: whatever must stay exact is composited, never drawn.

```
python3 lechuza/etiqueta.py escena.png salida.png lechuza/etiquetas/espontaneo-2023.json --caja 0.67 0.89 0.40 0.666
```

- `--caja x0 x1 y0 y1`: a box around the bottle body and its blank label, as fractions of the image.
- `--borde`: where the label's left end sits, in degrees from the front (default -96, just behind the bottle).
- Needs `pdftoppm` (poppler), `numpy`, `opencv-python`, `pillow`.

## Labels: `etiquetas/`

One PDF per wine and vintage, straight from the printer, plus a small JSON:

| File | Wine | Bottle |
|---|---|---|
| `espontaneo-2023.pdf` | Espontáneo Pet-Nat Moscato Giallo 2023 | espumoso (90 mm) |

The JSON says which bottle it goes on (`espumoso` 90 mm, `borgona` 80 mm, `burdeos` 75 mm) and where the front of the
label is (`frente`, as a fraction of its width). Missing: every other wine. Add the printer's PDF and a JSON.
