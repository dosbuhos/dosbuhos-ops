# diseno/: the redesign's reference frames and the checks against them

The approved look of the Pulso redesign lives on a Design canvas (https://claude.ai/artifact/P6pDRQcdcKEMKS2Z4SBCti, page
"Híbrido"). This folder freezes it as files and holds the tools that compare the live app with it. Nothing here is served
or bundled: the Worker ships `src/` and `public/` only. The rollout plan and its status are in
https://claude.ai/artifact/J9wwXHd1NDUr44UMR4ZhZb.

## ref/: what the app has to look like

32 frames, one standalone HTML page each, as approved on 15 Dec 2026. `marcos.json` lists them: frame, width (390 phone,
1440 computer), section, canvas title, and `sustituido_por` where a newer frame replaced an older one (Meses, the personal
list). When they were saved, each of the 30 frames built by `kit/build.mjs` was compared with its canvas artboard: same
height, no pixel different.

Two changes since: the hour labels of the phone day chart went from 11 to 12 px (the one frame that changed to the
eye, republished on the canvas), and the guest card wraps a long address instead of widening the page (no frame changed).
A third change, on 15 Dec: the kinds of reservation (Restaurante, Visita guiada, Degustación, Picnic) wear the same four
colours on every screen and device (teal, plum, ochre, brick); the phone, the Mesas page and the tours line in Ventas had
another set. Seven frames changed colour only and were republished.
After any change to the kit's styles, `node comp-refs.mjs` in `kit/` says which frames still equal their reference.

Do not edit a reference by hand. A reference changes only when the canvas changes and Eric approves it; then it is
rebuilt from `kit/` and saved again.

## kit/: what drew the frames

Template functions that return HTML strings (`src/`, `u/`) and the sample they are fed (`datos-sabado.mjs`, `u/r-datos.mjs`,
and the samples inside `src/mz-*.mjs`). Every guest and client in the sample is invented; the staff names are the real team.

    npm ci
    node build.mjs <module> [...]                              # writes out/<frame>.html; cierre.json maps frame -> module
    node u/build.mjs r-tel:ficha:beige r-tel:resumen:beige     # the two phone sheets

A clean copy rebuilds all 32 references byte for byte. The live screens are ported from these functions and their styles,
not redrawn: that is what keeps the app faithful. `canvas.mjs`, `shoot.mjs`, `mide-h.mjs` and `audita-z.mjs` are the
scripts used while drawing; they expect the kit at /tmp/mock and the canvas project at /home/claude/pulso-canvas/project.
`NOTAS.md` is the working log of the mock-up rounds. `src/mz-est.mjs` draws the states the frames never showed (loading, no results, could not load, no signal, very long
names); they are on the canvas for approval and are not references yet.
`src/mz-libre.mjs` draws the free-tables revision (15 Dec): the day page's header with "Mesas libres ahora" and "Siguiente
mesa libre" on computer and phone, and the phone's Mesas view. Also on the canvas for approval, not references yet.
`src/mz-avisos.mjs` draws the reminders to mark tables in OpenTable (15 Dec): who carries OpenTable today on the day
page, the notice on the phone, Por resolver opened, the sheet where gerencia assigns each day, and the score. Same status.
`src/mz-dias.mjs` draws the day page on the days the sample Saturday cannot show (15 Dec): the day the page opens on
when today has no service, a day ahead, a day already served, and today with nobody booked; phone and computer, eight
frames (`src/mz-Dia-*.mjs`). Same status. The page's code runs there on four made-up days (`dias-de-muestra.mjs`)
through `otro-dia.mjs`, which bundles the kit with another day's data.

    DISENO=<path to diseno/> node otros-dias-reales.mjs        # those states over the real service days: build and read
    DISENO=<path to diseno/> VER=1 node otros-dias-reales.mjs  # and painted at the frames' widths (build the Dia-* previews first)

`build.mjs` also exports `documento(p)`, the page a mock-up is written as.

## unido/: one stylesheet for the whole app

`unido/pulso.css` is the stylesheet the app will ship. It is generated, never edited by hand:

    cd kit && npm ci && (cd ../comparar && npm ci)
    UNIDO=1 node build-u.mjs            # rebuilds ../unido and compares all 32 frames with ../ref

The frames mix two kits. In the references the final version's styles are written onto each element; an app cannot ship
that (no hover, no focus, no media queries), so here the same fragments keep classes (`kit/src/unido.mjs`):

- Each distinct set of final-kit styles has an id, `q1` to `q11`. Its classes are `<id>-<class>`, and every element of a
  fragment also carries the bare id. A fragment sits in a bare `<div>`, as in the references.
- The first kit is in `@layer k` and the final-kit sets are outside it, so they win over the first kit the way an inline
  style did.
- `<body>` must carry `s-<section>` (reservas, ventas, resenas, mensajes, crm) and `v-<view>` (the frame's name without
  "Hibrido-"). Ten selectors are styled differently in Ventas (`choques.json`) and four table rules belong to the Ventas
  views only (`fugas.txt`); those are fenced with `:where(body...)`, which adds no weight.

Built with this one stylesheet, all 32 frames compare equal to their references: same text, same boxes, no pixel
different (15 Dec 2026). `UNIDO=1 node build-u.mjs` also writes each frame as class-based HTML in `unido/` (not
committed): that markup is what a screen is ported from. `node mira.mjs <frame> "<text>"` prints the computed layout of
one element and its ancestors in both versions when a frame does not match.

Known debts: 274 KB (26 KB gzipped) because the eleven sets repeat each other; no hover, focus or responsive rules
beyond what the frames show; the set ids say nothing.

## app/: the new Pulso's shell, painted by the kit's own code

`app/index.html` and `app/app.js` are the shell of the new app while it is being built. Nothing in it is served yet. It
does not type the screens again: `kit/empaca.mjs` bundles the kit's template code for the browser (`app/muestra.js`,
generated, not committed) and the shell paints what that code returns, styled by `unido/pulso.css`. Two pieces differ
from the Node build, both in `kit/navegador/`: `unido-nav.mjs` gives a fragment its set's class names through the DOM
instead of cheerio (it finds the set by a fingerprint of its styles, listed in `unido/conjuntos.json`), and `vacio.mjs`
stands in for juice and cheerio, which never run on this path.

    cd comparar && node app.mjs          # rebuilds the bundle, opens every frame in the shell, compares it with ../ref
    SERVIR=1 node app.mjs                # only serves the shell: /#/marco/<frame>, or / for the day page by width
    FIJOS=1 node app.mjs                 # what the day page still prints from the sample when fed another day

All 32 frames, painted by a browser through the shell, equal their references: same text, same boxes, no pixel
different (15 Dec 2026). Today every screen is the kit's sample. A screen is done when its data comes from `/api/*`
and, fed the sample in that shape, it still equals its frame.

`app/dia.js` (generated, not committed) is the first step of that for the Reservas day page: `construir(datos)` runs
the page's code again for the day it is given. `app.mjs` checks it against the two day frames and against a changed day;
`mapa-reservas.md` has the input it takes. `app/adaptar.js` makes that input from the answer of `/api/semana`; `app.mjs`
also checks it, on the sample written as the API would answer it (`comparar/muestra-semana.mjs`).

Real days: `comparar/dias-reales.txt` holds fifteen service days as the live app answered them, with no guest in them
(sizes only), and `node comparar/reales.mjs` runs the day page over each at every half hour of service: it must build
and read right. `VER=1` also paints them at the widths people use and reports what does not fit; `FOTO=1` keeps the
screenshots in `app/` (not in git) to look at. `comparar/servir.mjs` is the local server both runners use, and
`comparar/medir.mjs` is the function that measures a painted page (also used by `kit/otros-dias-reales.mjs`).

The app's own rules, beyond the drawings (a phone page as wide as the phone, a card's status wrapping on a narrow one),
are the last block of `unido/pulso.css`, written by `kit/build-u.mjs`.

## mapa-reservas.md: the day page against the app's data

What each thing on the Reservas day frames is made of, field by field, against `GET /api/semana`; the five fields the
answer lacks; how long tables really stay and how often they get marked in OpenTable; the day page on other days (a
closed day, a day ahead, a day already served, nobody booked); what the real days showed; what is not drawn yet.
Stage 1 starts from it.

## comparar/: is a live screen the same as its frame?

    npm ci
    npm run prueba                                             # the self-test, run it before trusting a result
    node compara.mjs ../ref/<frame>.html <live page or url> <width> [diff.png]

`compara.mjs` compares three ways: every visible string; the place, size, type and paint of every element (1 px of
tolerance on place and size, none on the rest); and every pixel. Elements are paired by what they say, so wrappers the
app adds do not matter. `prueba.mjs` compares four frames with themselves (everything must match) and with copies
spoiled four ways (a changed word, a block moved 2 px, a colour one step off, type half a pixel smaller); each fault
must be caught. `comparar({ antes })` takes a hook that runs on the live page before it loads: the place to answer
`/api/*` with the sample and to set the clock to the sample day (19 Dec 2026, 13:40).
`app.mjs` runs the same comparison over the app's shell for every frame (see app/ above).
