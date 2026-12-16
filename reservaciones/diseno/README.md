# diseno/: the redesign's reference frames, the new app's source and the checks

The approved look of the Pulso redesign lives on a Design canvas (https://claude.ai/artifact/P6pDRQcdcKEMKS2Z4SBCti, page
"Híbrido"). This folder freezes it as files, holds the source of the new app and the tools that compare the app with the
frames. The Worker ships `src/` and `public/` only: `node publica.mjs` writes the new app from here into
`public/index.html` and `public/n/` (see "Publishing" below). The rollout plan and its status are in
https://claude.ai/artifact/J9wwXHd1NDUr44UMR4ZhZb.

**Since 15 Dec 2026 the new app is the live app.** Eric dropped the preview and the frame-by-frame approval ("nobody's
using the app, so you can just flip it all") and ruled out sample data in anything live: a screen is either connected to
`/api/*` or its link opens today's screen at `antes`. He corrects what he sees live.

## ref/: what the app has to look like

40 frames, one standalone HTML page each: the 32 approved on 15 Dec 2026 and the eight other-day frames of the day page
(`Dia-*`, see kit/ below), saved as references the same day when Eric dropped the per-frame approval. `marcos.json` lists
them: frame, width (390 phone, 1440 computer), section, canvas title, and `sustituido_por` where a newer frame replaced
an older one (Meses, the personal list). When they were saved, each of the 30 frames built by `kit/build.mjs` was compared with its canvas artboard: same
height, no pixel different.

Two changes since: the hour labels of the phone day chart went from 11 to 12 px (the one frame that changed to the
eye, republished on the canvas), and the guest card wraps a long address instead of widening the page (no frame changed).
A third change, on 15 Dec: the kinds of reservation (Restaurante, Visita guiada, Degustación, Picnic) wear the same four
colours on every screen and device (teal, plum, ochre, brick); the phone, the Mesas page and the tours line in Ventas had
another set. Seven frames changed colour only and were republished.
After any change to the kit's styles, `node comp-refs.mjs` in `kit/` says which frames still equal their reference.

Do not edit a reference by hand. A reference changes only when the kit changes on purpose; then it is rebuilt from
`kit/`, saved again and its canvas artboard republished, so the canvas, the references and the app stay the same thing.

## kit/: what drew the frames

Template functions that return HTML strings (`src/`, `u/`) and the sample they are fed (`datos-sabado.mjs`, `u/r-datos.mjs`,
and the samples inside `src/mz-*.mjs`). Every guest and client in the sample is invented; the staff names are the real team.

    npm ci
    node build.mjs <module> [...]                              # writes out/<frame>.html; cierre.json maps frame -> module
    node u/build.mjs r-tel:ficha:beige r-tel:resumen:beige     # the two phone sheets

A clean copy rebuilds all 40 references byte for byte. The live screens are ported from these functions and their styles,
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
frames (`src/mz-Dia-*.mjs`). These eight are references now (`ref/Dia-*.html`) and the live app paints them.
The page's code runs there on four made-up days (`dias-de-muestra.mjs`) through `otro-dia.mjs`, which bundles the kit
with another day's data (it keeps `src/unido.mjs` outside the bundle, so every bundle shares one registry of style
sets). `otros-marcos.mjs` lists the eight (frame, module, view, sample day, width), for `build-u.mjs`, `empaca.mjs`
and `comparar/app.mjs`. A line of the header that has nothing to say is left out, not printed empty: the weather line
with no forecast, and the chart's "Un <día> normal" item while the answer carries no usual day (gap C of the map).

    DISENO=<path to diseno/> node otros-dias-reales.mjs        # those states over the real service days: build and read
    DISENO=<path to diseno/> VER=1 node otros-dias-reales.mjs  # and painted at the frames' widths (build the Dia-* previews first)

`build.mjs` also exports `documento(p)`, the page a mock-up is written as.

## unido/: one stylesheet for the whole app

`unido/pulso.css` is the stylesheet the app will ship. It is generated, never edited by hand:

    cd kit && npm ci && (cd ../comparar && npm ci)
    UNIDO=1 node build-u.mjs            # rebuilds ../unido and compares all 40 frames with ../ref

The frames mix two kits. In the references the final version's styles are written onto each element; an app cannot ship
that (no hover, no focus, no media queries), so here the same fragments keep classes (`kit/src/unido.mjs`):

- Each distinct set of final-kit styles has an id, `q1` to `q12` (`q12` is the other-day page's). Its classes are `<id>-<class>`, and every element of a
  fragment also carries the bare id. A fragment sits in a bare `<div>`, as in the references.
- The first kit is in `@layer k` and the final-kit sets are outside it, so they win over the first kit the way an inline
  style did.
- `<body>` must carry `s-<section>` (reservas, ventas, resenas, mensajes, crm) and `v-<view>` (the frame's name without
  "Hibrido-"). Ten selectors are styled differently in Ventas (`choques.json`) and four table rules belong to the Ventas
  views only (`fugas.txt`); those are fenced with `:where(body...)`, which adds no weight.

Built with this one stylesheet, all 40 frames compare equal to their references: same text, same boxes, no pixel
different (15 Dec 2026). `UNIDO=1 node build-u.mjs` also writes each frame as class-based HTML in `unido/` (not
committed): that markup is what a screen is ported from. `node mira.mjs <frame> "<text>"` prints the computed layout of
one element and its ancestors in both versions when a frame does not match.

Known debts: 292 KB because the twelve sets repeat each other; no hover, focus or responsive rules
beyond what the frames show; the set ids say nothing.

## app/: the new Pulso's shell, painted by the kit's own code

`app/index.html` and `app/app.js` are the shell of the new app, live since 15 Dec 2026. It does not type the screens
again: `kit/empaca.mjs` bundles the kit's template code for the browser and the shell paints what that code returns,
styled by `unido/pulso.css`. Two pieces differ from the Node build, both in `kit/navegador/`: `unido-nav.mjs` gives a
fragment its set's class names through the DOM instead of cheerio (it finds the set by a fingerprint of its styles,
listed in `unido/conjuntos.json`), and `vacio.mjs` stands in for juice and cheerio, which never run on this path.

What the shell does (`app/app.js`):

- `#/ventas` and `#/ventas/semana[/<date>]` are Ventas, the week's summary, for owners (anyone else is sent to
  Reservas; the API answers them 403). Three reads: `/api/ventas?p=semana` for the week and for the week before it,
  and the week of reservations that has today, for the bar. `#/ventas` is the latest week with something sold: on a
  closed Monday or Tuesday, and until the week's first check closes, it moves to the week before; `#/ventas/semana` is
  the week in course whatever it has. Wired: the week arrows (forward is off on the week in course), "Esta semana",
  Actualizar, the sections.
  `#/ventas/productos[/semana[/<date>]][/piezas][/todos][/vinos]` is the same week's Productos y vino (`INFORMES` in the
  shell names the reports that are connected and the view of each on the computer and on the phone; `rutaVentas`
  writes an address from what is on screen, so a tab, an arrow or "Esta semana" keeps the report, and a report keeps
  the week). Wired on it: the tabs Resumen and Productos y vino, the summary's links into it ("Ver productos", "Ver
  los 139", the phone's "Productos y vino" row) and the phone's way back ("Resumen de la semana"), the table's order
  ("Por venta", "Por piezas": `/piezas`), "Ver los 139 productos" (`/todos`; "Ver solo los primeros 14" goes back,
  with the page where the list begins) and, apart from it, "Ver las 31" (`/vinos`: every wine label; "Ver solo las
  primeras 8"). Changing the order or how much shows keeps the page where it was scrolled.
  `#/ventas/horas[/semana[/<date>]]` and `#/ventas/huespedes[/semana[/<date>]]` are the same week's Horas and
  Huéspedes (16 Dec 2026): the tabs, the summary's links ("Ver horas", "Ver huéspedes") and the phone's "Ver más" rows
  open them. Their computer pages are the frames of `kit/src/mz-ven.mjs`, now built from rules in `kit/u/v-dice.mjs`
  (FRANJAS, HORA_FILAS, HALLAZGOS_HORA, GENTE, diceGente, diceFaltaron); the phone's are `sinMarco` in
  `kit/src/hib.mjs`, like Productos y vino's. Pagos in that module stays typed and on no page.
  Opens today's Ventas screen on the same dates (`antes#v/<periodo>/<fecha>`): Día, Mes and Año, and the back arrow
  into a week before Parrot.
  Taken off the page until they work: "Comparar con", "Descargar" and, on Productos y vino, "Buscar producto" and
  "Filtrar". Taken off the page until Eric says it is wanted:
  the Pagos tab and the phone's Pagos row (he had "Formas de pago" removed from Ventas on 6 Dec 2026, commit 65e96e0,
  so the previous screen has nothing to open for it). It reads again every five minutes while the week is in course
  and every half hour once it is over.
- `#/reservas/semana[/<date>]` is the Semana page: two answers of `/api/semana` (the week that holds the date, today's
  by default, and the one after it), plus the week that has today when the page shows other weeks, because what waits
  on other days is always said from today. Wired: Día, Semana, the arrows (two weeks back and forward), "Esta semana",
  a day's row (opens that day), the buttons of "Por resolver en otros días" (Confirmar writes to the guest by WhatsApp,
  Abrir opens that day in OpenTable, the past days' button opens the first day with bookings still open), Actualizar,
  Nueva reservación. Not wired: "Resumen de servicio" on the computer; the phone's "Por resolver en otros días" opens
  today's list at `antes`.
- `#/reservas/meses[/<YYYY-MM>]` is the Meses page: one answer of `/api/mes` (the current month by default), plus the
  week that has today for the bar. Wired: Día, Semana and Meses (each opens on what is on screen: the month of the day
  or week shown, the first week of a month that is not this one), the month arrows (off before the first month with
  counts, which the answer names, and a year ahead), "Este mes", a week's row (opens that week; on the computer it is a
  table row, so the shell gives it a place in the keyboard's order and Enter opens it), Actualizar, Nueva reservación.
  A month before the first one with counts opens that first one. It reads again every ten minutes. Not wired:
  "Resumen de servicio" on the computer.
- `#/reservas[/<date>][/mesas][/r/<confirmation>][/resumen]` is the Reservas day page on `/api/semana`: the day the
  address names, or today, or the next day with service when today has none. Wired: the day chips and the week arrows,
  "Elegir otra fecha", "Actualizar", a row or card (panel on the computer, sheet on the phone), "Resumen de servicio"
  on the phone, Lista and Mesas on the computer, "Nueva reservación" and "Abrir en OpenTable" (Guest Center, that day),
  WhatsApp with today's texts in Spanish or English, "Llamar", "Correo". It reads again every two minutes and when the
  tab comes back. Not wired yet (they do nothing): the state tabs and type chips as filters, Filtrar, Buscar, the
  computer's "Resumen de servicio", the phone's Mesas view, the Mesas page's buttons.
- `#/resenas[/365|/todo][/porresponder|/respondidas][/f/<filtro>][/r/<id>]` and `#/resenas/dicen[/365|/todo]` are
  Reseñas (16 Dec 2026), for everyone: one read of `/api/resenas?r=` (90 days by default) and the week that has today,
  for the bar. The list's selected review is the first still to answer, else the newest; on the phone a review opens
  as a sheet only with `/r/<id>`. Wired: the sections, Todas and Qué dicen (the computer's `Vistas`, the phone's `Qué
  ver`), the tabs (`Estado`), the filters (pressed shows dark; pressed again lets go), "Ver las N respondidas", a row
  or card, Cerrar, the period (a native list laid over "Elegir otro periodo"), and in the card: the reply box
  (`contentEditable`, saved 900 ms after the last key as the draft), "Publicar en Google" (owners), "Copiar y abrir
  Google" (others: the text to the clipboard, the review in Google), "Ya la respondí", "Escribir con Claude" or "Otra
  versión", "No requiere respuesta" and "Volver a por responder". Taken off: the search box and the phone's Buscar and
  Filtrar row. `arreglarResenas()` does all of that after a paint, by role and label (the classes are renamed).
- `#/mensajes[/7|/90][/poratender|/encontacto|/cerradas|/resolver][/e/<equipo>][/c/<id>]` is Mensajes' Bandeja
  (16 Dec 2026), for everyone: one read of `/api/conversaciones?dias=` (30 by default), one of `/api/conversacion?id=`
  for the conversation open (kept until it changes) and the week that has today, for the bar. On the computer the
  first of the list opens when the address names none; after a change the one changed stays open. Wired: the
  sections, the tabs (`Estado`, the phone's `Etapa`), "Ver las N cerradas" and the phone's folded Cerradas, the team
  chips (pressed shows dark), Por resolver (the panel's tab, the phone's notice), the period (a native list), a row or
  card, Cerrar, and in the card: the contact buttons (their links come with the data), the stage (a native list laid
  over the drawn one) with its note written in place and Guardar (the API wants a few words to move it), Pasar a otra
  persona (a list in place of the link) and the value (a number field in place of the link). Equipos, Tito and
  "Agregar un cliente" open the previous app's screens; search and the phone's Filtrar are taken off.
  `arreglarMensajes()` and `tocarMensajes()` do all of that by role, label and text.
- Everything not connected opens today's screen, with real data: the rest of Ventas (above), Mensajes' Equipos and
  Tito (`antes#c/<días>/equipos`, `antes#c/<días>/tito`), Por resolver (`antes#r/<date>`). An old address opened here
  (`#r…`, `#v…`, `#c…`, `#e…`) is passed on to `antes` with its hash, so links already shared keep working.
- Ventas is removed from the navigation for anyone the API does not give `yo.ventas` (hosts never see money).
- A failed read or a failed paint shows a message with a link to `antes`, never a blank screen.
- The phone's section bar (the `Secciones` nav with icons; the computer's has none) is pinned to the bottom of the
  screen by the rules between `/* barra fija */` and `/* /barra fija */` in `app/index.html`, with room kept under the
  page, the iPhone's home bar below it, and the bar hidden while a field or reply has the focus. The frames draw it at
  the end of the page, so `comparar/servir.mjs` leaves those rules out of the working copy it serves to `app.mjs` and
  the real-data runners; `flujo.mjs` checks the pinned bar on `public/`.
- A page left open picks up a newer published version by itself: it asks the service worker for an update when it
  comes back into view and every ten minutes, and once a newer one has taken over (its `CACHE` name changed) it loads
  itself again at the next paint (a tap, coming back to the page, or its own re-read while at the top), at the same
  address. Without this an open page kept the code it had loaded, and an address only the newer code knows (the day
  Ventas went live, `#/ventas`) was read by the old code.
- `#/marco/<frame>` and `#/dia/<view>[/<file>]` answer only on 127.0.0.1 and localhost: they paint the kit's sample
  for the comparisons. The sample bundle (`app/muestra.js`) is not published.

### Publishing

    node publica.mjs                     # rebuilds the bundles and writes ../public/index.html and ../public/n/

`public/index.html` and `public/n/` (`app.js`, `adaptar.js`, `dia.js`, `pulso.css`, `fonts/`) are generated and
committed: Workers Builds has no build step for this app, so what is in git is what is served. Never edit them by hand;
change `app/` or the kit and run `publica.mjs`. `public/antes.html` is the app as it was before the flip (served at
`/antes`, its own files still at the root of `public/`); `public/sw.js` lists both for the offline cache, so raise its
`CACHE` number whenever a published file changes.

    cd comparar && node app.mjs          # rebuilds the bundle, opens every frame in the shell, compares it with ../ref
    SERVIR=1 node app.mjs                # only serves the shell: /#/marco/<frame>, or / for the day page by width
    FIJOS=1 node app.mjs                 # what the day page still prints from the sample when fed another day
    node flujo.mjs                       # walks the published app (../public) on real anonymised days, taps and all

All 40 frames, painted by a browser through the shell, equal their references: same text, same boxes, no pixel
different (15 Dec 2026). `flujo.mjs` opens `public/` the way the Worker's assets serve it, answers `/api/semana` with
the real days of `comparar/dias-reales.txt` at a set clock, and walks it as the owner and as a host, on a computer and
on a phone: landing on a closed day, changing day and week, opening and closing a booking, the summary, Mesas, where
each unconnected link goes, an old address, a week that does not load, a background read that fails with a day on
screen (the day stays and says its age), the session ended (the Hub answers its sign-in page: "Tu sesión terminó",
"Volver a entrar"), the Semana page (its rows, arrows and buttons, weeks with nothing counted, the phone) and the
Meses page, answered by three real months (`comparar/mes-real.mjs`): the month in course, a week's row by tap and by
keyboard, the arrows to a month ahead and a month over, the arrow that is off, an earlier month, a host on the phone,
the session ended; and Ventas, answered by real weeks of sales (`comparar/ven-real.mjs`): the bare address on a closed
Tuesday, the week in course with nothing sold, "Esta semana", a date, the week with a private event, the arrow into a
week before Parrot, every tab, link and period that opens the app before the redesign, a host who types the address,
the session ended, and the phone on a Friday in service (the week in course, compared through yesterday); and a newer
version published while the page is open (a stand-in service worker: the page loads itself again at the next tap or
when it comes back into view, not before, and not at every tap after); and Productos y vino (block K): the tab, what
is taken off the page, the order by pieces over every product (the fourth by pieces of that real week is far down by
sales), every product and back, every wine label and back, the arrows keeping the report, a week whose list stops
short, the week in course with nothing sold, addresses that do not exist, a host, and the phone; and Horas and
Huéspedes (block L): their real weeks, what they say and leave unsaid, the arrows, the week in course, a host, the
phone; and Reseñas (block M), on the real reviews (`comparar/res-real.mjs`) in a database of the test's own changed
by the Worker's own `marcar()`: the list and its counts, the reply box and its autosave, Escribir con Claude, No
requiere respuesta and back, Publicar en Google, the tabs, a filter on and off, a row, the period, Qué dicen and back,
an address that does not exist, a host (Copiar y abrir Google), the phone's list, sheet and Qué dicen; and the
phone's section bar pinned at the bottom without covering the end of the page; and Mensajes (block N), on the real
conversations (`comparar/conv-real.mjs`) changed by the Worker's own functions: the list and its counts, a stage that
needs its note and then moves the conversation to another group while it stays open, Pasar a otra persona, the value,
Cerradas, a team on and off, Por resolver, the period, an email answered in its Gmail thread, Equipos and Tito to the
previous app, a host without money, the phone's list, notice, sheet and folded Cerradas. 235 steps.

The Ventas pages (16 Dec 2026) are the same bundle: `construir(datos)` also returns `Hibrido-ventas`,
`Hibrido-tel-ventas`, `Hibrido-ventas-productos` and `Hibrido-tel-ventas-productos` when the data brings a period's sales (`VENTAS`, described in `kit/ventas-muestra.mjs`, which is
the sample week); null without it. `kit/u/v-dice.mjs` says every sentence from the period's facts (the weather line,
the figure's note, the comparisons, the days, why it moved, the hours, who came, the wine) and what a week in course
changes; `kit/u/v-partes.mjs`, `v-pc.mjs` and `v-tel.mjs` leave out what has nothing to show. `app/adaptar.js`
`adaptarVentas(r, antes)` makes `VENTAS` from two answers of `/api/ventas`. The first proposal's Ventas pages
(`kit/src/ventas-d.mjs` and the body of `ventas-m.mjs`) are kept for the canvas and always take the sample (`VM` in
`kit/src/datos.mjs`). `comparar/app.mjs` builds both views from the sample and from the sample written as two answers
(`muestra-semana.mjs`, `ventasDeMuestra()`): they equal their frames. `node comparar/ventas-reales.mjs` runs the page
over real weeks (`comparar/ven-real.mjs`: a whole week, a whole week with a private event, the week in course on a
closed Tuesday; business figures only, the best guests' names made up), as read, as a week in course at other
moments, and with pieces missing: 27 cases of the eight pages, none fails to build or prints nonsense; `VER=1` paints
648 screens at 1440, 1366, 1024, 390, 360 and 430 (`ANCHOS=820,700` for others) and finds nothing the sample does not
have; `DICE=1` prints what each case says on the computer's summary (`DICE=tel` the phone's, `DICE=productos` and
`DICE=tel-productos` the Productos y vino pages). What the live page says that the frame does not, and what each
thing is made of, is in `mapa-ventas.md`.

The Reseñas pages (16 Dec 2026) are the same bundle: `construir(datos)` also returns `Hibrido-resenas`,
`Hibrido-resenas-dicen`, `Hibrido-tel-resenas`, `Hibrido-tel-resena` and `Hibrido-tel-resenas-dicen` when the data brings
the reviews (`RESENAS`, described in `kit/resenas-muestra.mjs`, the sample of the frames); null without it.
`kit/src/mz-res.mjs` builds them from rules (the period's words, the band, the months' chart, the list and its tabs,
the card in its three states, Qué dicen's sentences with their Spanish agreement). The phone's Qué dicen has no frame:
it is `sinMarco` there, built only with the phone list's style set so the unified stylesheet already covers it.
`app/adaptar.js` `adaptarResenas(r, { ahora, sel, pestana, filtro })` makes `RESENAS` from `/api/resenas` (staff named
by role only, such as "mesero", are not people; the alert for a review of two stars or less still unanswered).
`comparar/app.mjs` does not check the adapter on this sample, which has parts typed for the mock-ups that no answer
gives back; `node comparar/resenas-reales.mjs` runs the five pages over the real reviews (`comparar/res-real.mjs`: the
517 Google reviews with their stars, dates, states and themes, with made-up authors and filler text) for the three
periods, the tabs, the filters, a review in each state and with pieces missing: 16 cases, none fails to build or
prints nonsense; `VER=1` paints 240 screens at six widths and finds nothing the sample does not have; `DICE=1`
(`dicen`, `tel`, `ficha`, `tel-dicen`) prints what a case says.

The Mensajes pages (16 Dec 2026) are the same bundle: `construir(datos)` also returns `Hibrido-mensajes`,
`Hibrido-tel-mensajes` and `Hibrido-tel-conversacion` when the data brings the period's conversations
(`CONVERSACIONES`, described in `kit/mensajes-muestra.mjs`, the frames' sample); null without it. `kit/src/mz-men.mjs`
builds the Bandeja, the phone's list and the conversation's card from rules (the groups for the tab on screen, their
sentences, the closed ones' tally, what needs a person, the card in each stage, no money for hosts); Equipos and Tito
there stay typed and on no page. `app/adaptar.js` `adaptarConversaciones(r, det, { ahora, pestana, equipo, resolver,
sel })` makes it from the two answers (the team of a tag, the stage the kit draws, how long it waits, the contact
buttons as the previous app made them). `comparar/app.mjs` does not check it on the sample (typed parts again);
`node comparar/mensajes-reales.mjs` runs the three pages over the real conversations (`comparar/conv-real.mjs`: 236
conversations with their channels, dates, grades, stages, owners and values, made-up names and filler texts) for the
three periods, each tab, a team, Por resolver, a host, an email, nobody waiting and nothing at all: 14 cases, none fails
to build or prints nonsense; `VER=1` paints 126 screens and finds nothing the sample does not have.

**A page with no frame.** `Hibrido-tel-ventas-productos` was never drawn: Productos y vino was approved on the
computer only. It is `sinMarco` in `kit/src/hib.mjs` (the phone's bar, a short header with the way back to the
summary, the report's name and the week with its arrows, then `marcos.productos` of `kit/u/v-tel.mjs`, which is the
computer's page in one column made of the parts the phone's summary already uses, and the sections). It has no
reference to equal, so `comparar/app.mjs` only proves the adapter leaves it as the sample builds it, and
`ventas-reales.mjs` measures what does not fit on it against the phone summary's own sample (`MUESTRA_DE`).

The Meses page (16 Dec 2026) is the same bundle: `construir(datos)` also returns `Hibrido-reservas-meses-2` and
`Hibrido-tel-meses-2` when the data brings the month (`MES`); null without it. `kit/u/r-datos.mjs` derives the weeks,
the month's totals, the weekdays, the year and the weeks ahead (`elMes`), and `kit/u/m-dice.mjs` says every sentence
from them; `app/adaptar.js` `adaptarMes()` makes `MES` from the answer. `comparar/app.mjs` builds both views from the
sample and from the sample written as an answer (`muestra-semana.mjs`, `mesDeMuestra()`): they equal their frames.
`node comparar/meses-reales.mjs` runs the page over three real months (`comparar/mes-real.mjs`: November over, with
its first days before the counts; December in course; January ahead), as read and as other days would see them, and
over answers with pieces missing: 19 cases, none fails to build or prints nonsense; `VER=1` paints 114 screens at
1440, 1366, 1024, 390, 360 and 430 and finds nothing the sample does not have; `DICE=1` prints what each case says.
What the live page says that the frame does not is in `mapa-reservas.md`.

The Semana page (16 Dec 2026) is the same bundle: `construir(datos)` also returns `Hibrido-reservas-semana` and
`Hibrido-tel-semana` when the data brings the two weeks (`SEMANAS`) and what waits on other days (`PENDIENTES`); null
without them. The kit says the words from those facts (`kit/u/r-datos.mjs`, `kit/u/s-dice.mjs`): the title, the two
figures of the header and their sentences, each day's line, what a row flags, the named dates (`FESTIVOS` in
`kit/src/dia.mjs`). `app/adaptar.js` `adaptarSemanas()` makes the facts from the answers. `comparar/app.mjs` builds both
views from the sample and from the sample written as two answers (`muestra-semana.mjs`, `semanasDeMuestra()`): they
equal their frames. `node comparar/semanas-reales.mjs` runs the page over the real weeks seen from every day around
them (192 views; `VER=1` paints 288 screens at six widths).

Two pieces of every bar are inputs too, since 16 Dec: who is signed in (`YO`, from the answer) and the number on
Mensajes (`MENSAJES`; the app does not know it yet, so none is shown). Both were typed in the kit until then.

`app/dia.js` (generated; the published copy is `public/n/dia.js`) is the Reservas day page: `construir(datos)` runs
the page's code again for the day it is given and returns `{ vistas, otroDia }` (`otroDia` is `cerrado`, `adelante`,
`pasado`, `vacio` or null; on those days the views are `Dia-pc` and `Dia-tel`). `app.mjs` checks it against the two day
frames, the eight other-day frames and a changed day;
`mapa-reservas.md` has the input it takes. `app/adaptar.js` makes that input from the answer of `/api/semana`; `app.mjs`
also checks it, on the sample written as the API would answer it (`comparar/muestra-semana.mjs`).

Real days: `comparar/dias-reales.txt` holds fifteen service days as the live app answered them, with no guest in them
(sizes only), and `node comparar/reales.mjs` runs the day page over each at every half hour of service: it must build
and read right. `VER=1` also paints them at the widths people use and reports what does not fit; `FOTO=1` keeps the
screenshots in `app/` (not in git) to look at. `comparar/servir.mjs` is the local server the runners use
(`servir({ publico, api })`: with `publico` it serves `public/` as the Worker's assets do (`/antes` answers `antes.html`; the redirects of `/antes/` and `/index.html` are the real assets', checked with `wrangler dev`), and
`api(url)` stands in for `/api/*`), and
`comparar/medir.mjs` is the function that measures a painted page (also used by `kit/otros-dias-reales.mjs`).

The app's own rules, beyond the drawings (a phone page as wide as the phone, a card's status wrapping on a narrow one),
are the last block of `unido/pulso.css`, written by `kit/build-u.mjs`.

## mapa-ventas.md: the Ventas pages against the app's data

What each thing on the Ventas frames (the summary, Productos y vino) is made of, field by field, against
`GET /api/ventas`; what the live page says that the frame does not, and why; a week in course; the wine by label; what
is still to connect.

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
