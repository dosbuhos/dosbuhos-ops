# Lechuza · worked examples (January 2027 promos)

Each folder is one batch of three ads, made 19 Dec 2026. In every folder:

- `prompts.json`: the exact prompts sent to ChatGPT (the barrel's final prompt and its wine-thief edit are in
  `enero-4/barrica2-prompt.txt`; the rosca one-shot test is `enero-1/oneshot.txt`).
- `<name>.jpg`: the image ChatGPT returned (for the rosca, `rosca-v5.jpg` is the scene and `rosca-v6-etiqueta.jpg`
  has our real label wrapped on by `../etiqueta.py`).
- `comps.py` (and `barrica2.py`, `escrita.py`, `comps5.py`): the scripts that set the type. Run them from inside their
  folder (`cd enero-5 && python3 comps5.py`); they rebuild the `*-anuncio.jpg` files.
- `<name>-anuncio.jpg`: the finished ad.

How these were made, and why they work: `../PLAYBOOK.md`.

| Ad | Headline | The idea in the picture | Trick · voice | Eric's verdict |
|---|---|---|---|---|
| `enero-1/rosca` | ¿Le salió el niño? | Rosca de Reyes cut open, our Espontáneo Pet-Nat open beside it, a flute | Bodegón · Editorial | "Ready for production" once the bottle, scale and label were right |
| `enero-1/madrugadora` | LA CATA DE LAS 11 | Two flutes stand in for the "11" | Sustitución · Cartel | "Those are so strong. Amazing." |
| `enero-1/huerta` | Jueves de *huerta*. | A paper-wrapped bunch of herbs and flowers from the garden | Lámina naturalista · Editorial | (same batch) |
| `enero-2/poda` | PODA *de invierno* | Linocut of pruning shears, the cut canes and the fire, our two owls watching | Grabado · Grabado | "Make three more" |
| `enero-2/vermut` | Partes *iguales*. | A Negroni in three equal layers, labelled gin, bitter, our vermouth | Anatomía · Editorial | (same batch) |
| `enero-2/capilla` | Cuatro vinos, cuatro *luces*. | Our chapel at night with the Contemplo light inside | Foto real, un solo cambio · Editorial | (same batch) |
| `enero-3/corre` | CINCO KILÓMETROS *y chilaquiles.* | HO-scale runners along a vine trunk to a cazuela | Escala · Cartel | "These are really fantastic so far" |
| `enero-3/buhos` | Noche de *búhos*. | Our two owls as a constellation | Lámina · Editorial | (same batch) |
| `enero-3/ciegas` | Sin *etiqueta*. | A glass of red with a black blindfold | Bodegón · Editorial | (same batch) |
| `enero-4/ensamble` | Póngale *nombre*. | Three cylinders of wine, a bottle with the couple's blend pencilled on its label | Bodegón · Editorial | B+ until the label was written on; then finished |
| `enero-4/barrica` (v2) | ANTES DE SER VINO. | Straight down into a barrel's bung hole, a glass wine thief beside it | Bodegón cenital · type stamped into the oak | v1 cutaway C-; v2 "a lot better"; fixed the thief's pointed tip |
| `enero-4/verjus` | TODO UVA. *Nada de alcohol.* | A glass of verjus whose shadow is a bunch of grapes | Sombra · Cartel | "Super good" |
| `enero-5/mesa` | Doce *lugares*. | Pencil floor plan of the cellar, twelve chairs, a wine ring at the head; details in an architect's title block | Lámina (plano) · Editorial | Not graded yet |
| `enero-5/mandiles` | A cuatro *manos*. | Our linen apron and a guest chef's denim apron on one hook, ties knotted | Bodegón · Editorial | Not graded yet |
| `enero-5/cuaderno` | Escriba *el año*. | Open notebook, pruned-vine shadows, three resolutions in pencil with "3." left open | Sombra · Editorial | Not graded yet |
| `quesos` | Dos *cavas*. | Two barrel heads and, between them in the same cradle, an aged wheel of cheese with one wedge cut: Cava Bocanegra's cellar meets ours (mock-up; details are placeholders) | Sustitución · Editorial | Not graded yet |

Earlier tests that failed are listed in the playbook (section 7): the tamal close-up, the vermouth fountain, the
flat bottle packshot.

When Eric grades a new ad, add its row here with his words, and its folder with the same four kinds of file.
