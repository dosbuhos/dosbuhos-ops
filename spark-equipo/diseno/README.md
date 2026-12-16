# Spark redesign: references, kit and comparison

The redesign of Spark was approved frame by frame on a Design canvas ("Spark Equipo · rediseño",
https://claude.ai/artifact/CnZL3a8egvrSkb4sTZ92ca). This folder is how the live app is kept faithful to it. The plan,
its stages and its checks: https://claude.ai/artifact/TDiFnKM3PcN7TFzposWtJU.

The rule: **the canvas is the spec.** A design change goes to the canvas first and waits for Eric's OK there; then the
kit is edited, the references are saved again and the app is converted again. Nothing here is edited by hand except
where a file says so.

## What is where

| Folder | What it is |
|---|---|
| `kit/` | The Python that drew every frame of the canvas (`fv.py`, `fw.py`: the screens that already take their data; `lib.py`, `fl.py`: the parts; `fp*.py`, `fq.py`, `ff.py`: phone screens and forms; `fd*.py`, `fe.py`, `fc.py`, `fs.py`: computer screens and states; `desk.py`, `phone.py`, `r2.py`, `r3.py`: parts from earlier rounds still in use; `fb.py`: the "who sees what" board). `marcos.py` lists the 118 app screens by frame name. The sample is invented: no real customer or figure. |
| `ref/` | The 118 screens as pages that stand on their own, with their fonts: the references. `marcos.json` lists them (frame, phone or computer, width, height, round, title, and `sustituido_por` when a stage 0 frame replaced a Final one). |
| `comparar/` | The checks. |
| `../public/n/` | The new app. `kit/*.js` is the kit converted to JavaScript, `spark.css` the one stylesheet, `fonts/` the same font files as `ref/fonts/`. |

Frame names: `f_` is the approved Final round, `e_` the stage 0 round that completed it; `_p_` is the phone, `_d_` the
computer.

## The three commands

```
python3 kit/exporta.py      # canvas kit -> ref/*.html, ref/marcos.json, public/n/marcos.json, public/n/spark.css
python3 kit/convierte.py    # canvas kit -> public/n/kit/*.js   (and kit/out/salida.json for comparar/kit.mjs)
python3 kit/build_final.py  # canvas kit -> kit/out/*.dc.html for the canvas, heights in kit/alturas.json (Playwright for Python)
```

`convierte.py` does not translate by hand or by guess. It runs the kit once with every expression watched, so it knows
the type each one really takes, and writes the JavaScript from the syntax tree with that knowledge. Only what the 118
screens reach is written. `public/n/kit/py.js` (the few places where Python and JavaScript disagree: rounding, sorting,
truth of an empty list) and `public/n/kit/datos.js` (the state outlines and the awards, read from the app's own
`public/estados.json` and `public/marca.js`) are written by hand.

## The checks, from cheapest to strictest

| Check | Command | What it proves |
|---|---|---|
| Same HTML | `npm test` in `spark-equipo/` (`test/kit.test.js`) | Every screen the app's kit paints is, character for character, its reference. Runs with the app's tests, no browser. |
| Same HTML as the canvas kit | `python3 kit/convierte.py && node comparar/kit.mjs` | The converted kit returns what the Python kit returns, for all 118. |
| The comparison itself | `npm run prueba` in `comparar/` | Each reference against itself passes, and against four spoiled copies (a changed word, a block 2 px lower, a colour one step off, type half a pixel smaller) fails the check that names the fault. |
| Same picture | `node comparar/app.mjs [frame ...]` | The app, in a real browser with its own stylesheet and fonts, against each reference: every visible string, the place, size, type and paint of every element (1 px on place and size, nothing on the rest) and every pixel. |
| One screen by hand | `node comparar/compara.mjs ref/<frame>.html <url or file> <width> [diff.png]` | The same three comparisons for any page, for example a live one. |
| The walk | `SERVIR=1 node comparar/app.mjs`, then `node comparar/paseo.mjs <address>` | In a real browser, every tap of a walk through the phone and the computer lands on the frame it should. The same paths, without a browser, are in `test/ruta.test.js`. |
| The live screens | `sh comparar/paseos.sh [walk ...]` | Each live screen walked in a real browser on the invented model, as Dirección and as a rep, on the phone and on the computer: what it shows, where each tap leads, what each form asks for and saves. |

`comparar/` needs `npm ci` once, and Playwright (it falls back to `/opt/npm-tools`). `kit/exporta.py` needs `beautifulsoup4`.

## The app and its preview

`public/n/` is the app since 16 Dec 2026: `/` sends to it and the app before it stays at `/?hoy=1` until 30 Dec 2026
(`src/previa.js`). Its routes:

- `#/` opens Inicio of the sample, on the phone or on the computer;
- `#/pantallas` the list of screens (not linked from the app: it is for whoever builds it);
- `#/ver/<frame>` one screen as the app shows it. The bar, the page tabs, the plus, the "Más" sheet, the Registrar sheet
  and the choices of a page lead from one sample screen to the next (`public/n/ruta.js`: each frame says where it stands
  in `marcos.json`, read from its own markup by `kit/exporta.py`). The rest of a sample screen does nothing yet;
- `#/marco/<frame>` one screen with the exact geometry of its reference, which is what `comparar/app.mjs` measures.

A screen is done when its data comes from `/api/*` and, fed the sample in that shape, it still equals its frame. The
recipe, screen by screen:

1. In `kit/fv.py` the screen becomes a function of its data, with the canvas sample as the default of its argument, and
   `kit/marcos.py` draws the frame from it. Run `exporta.py`: no reference may change (`git status`). Run `convierte.py`.
2. In `public/n/vivo.js` a pure function turns what `/api/data` answers into that data. Everything a person typed is
   escaped there. Its tests, with an invented model, are in `test/vivo.test.js`.
3. In `public/n/app.js` the screen gets its route in `VIVAS`. The walk leads to it instead of its sample.
4. Look at it with an invented model (`DATOS=<file.json> SERVIR=1 node comparar/app.mjs`), then live with real data, and
   compare its numbers with today's app.

Wired so far (the places in `VIVAS` of `public/n/app.js`; `LUGARES` lists every place with its frames):

- **Inicio** (`#/inicio`, and `#/inicio/<persona>` when Dirección looks at one person): a rep's page, Dirección's team page
  on the phone and on the computer, the week and the year. Adapters in `public/n/inicio.js`, the arithmetic of today's app
  in `public/n/num.js` (it imports `public/regla.js`, the weekly rule, unchanged). `comparar/inicio.mjs` walks it.
- **Buzón** (`#/buzon`, `#/buzon/<message>` on the computer): questions with their answers, the notes Dirección writes
  to a person and when each was seen (migration 0023: table `notas`, columns `vista` and `vista_en`), what Spark points out.
  Adapters in `public/n/buzon.js`. `comparar/buzon.mjs` walks it.
- **Tareas** (`#/tareas`, `#/tareas/<id>`): filters, closing a task with its note, reopening it, its priority (migration
  0022), adding, editing and changing the date (forms). `comparar/tareas.mjs` walks it.
- **Cuentas, Seguimiento** (`#/cuentas/seguimiento`, `#/cuentas/seguimiento/<account>`): the follow-up list with its filters
  and people, and the card of an account (a sheet on the phone): its next step, its sales, its next order, its history, its
  line of the directory. An account is named in a route by its name, with who carries it in front when two people carry one
  of that name (`cuentas.js`: `claveDe`, `cuentaDe`). The worker says which Zoho client stands behind each CRM account
  (`seguimiento[].cliente`, `src/calc.js`). Adapters in `public/n/cuentas.js`. `comparar/cuentas.mjs` walks it.
- **Cuentas, Cobranza** (`#/cuentas/cobranza`, `#/cuentas/cobranza/<client>`): what each client owes by age, who has had no
  follow-up in 30 days, the follow-ups with what was promised (`+cobro`, saved through `POST /api/cobros`), and apart what
  the books still have to reconcile. Adapters in `public/n/cobranza.js`.
- **Cuentas, Cómo va cada una** (`#/cuentas/comova`): each client this year against last year to the same date, the big
  moves, the funnel with what the accounts that do not buy yet could be worth in a year, and the new clients month by month
  (`pedidos[].nuevos_anio`, `src/calc.js`). Adapters in `public/n/comova.js`.
- **Cuentas, Directorio** (`#/cuentas/directorio`, `#/cuentas/directorio/<line>`): the book of who to talk to at each
  account, by zone, with its search, what is missing (asked only of the accounts in Mexico; the ones in the United States
  are the importer's and are listed as they are), who pours us by the glass and each account's survey. A line opens its
  own card on the computer and the account's card on the phone: a line with no row in the CRM is an account all the same
  (`cuentas.js`: `deDirectorio`). Three forms open on it: a new account (`+cuenta_nueva`, `POST /api/cuenta/nueva`), what
  is known of one (`+cuenta`, `POST /api/cuenta`, which keeps the record whole) and its survey (`+encuesta`,
  `POST /api/encuestas`, then WhatsApp or the mail program with the message and the link; a survey still waiting for its
  answer goes again with the same link and nothing new is saved). Adapters in `public/n/directorio.js`.
  `comparar/directorio.mjs` walks it.
- **Ventas** (kit source `fx.py`; views in `public/n/v-ventas.js`; `comparar/ventas.mjs` walks all of it). Amounts are
  before taxes. The team is who invoices and has a goal; the house (`Tito · casa`) stays apart.
  - **Ventas del mes** (`#/ventas/mes`): the month against its goal and its pace, a card for each person, the orders with
    their filters (a row opens the account's card), what is to be resolved (orders to confirm, accounts past their usual
    order) and the year month by month. The arrows move within this year. Adapters in `public/n/ventas.js`. On the
    computer the owner (or an administrator with no accounts) taps an order's seller to say whose sale it is
    (`+reasignar`, `POST /api/admin/asignar`: only Spark changes, Zoho stays as it is).
  - **Semanas y meses** (`#/ventas/semanas`): the week (or the month) of each person in the team's own words (Productiva,
    A medias, Floja), the week in course lit against its own pace, sixteen weeks of trend. Adapters in `public/n/ventas.js`.
  - **KPIs** (`#/ventas/kpis`): each person's board as it stands today (`num.js`: `tablero`; Carlos has a second one as
    commercial director; Daniel's waits for his distributor's report), the filters for the variable pay, the month's
    adjustment for the weekly CRM rule and the quality of the contacts. What Spark cannot measure says "Sin dato" and adds
    nothing. Only the month in course can be reckoned: no arrows. Adapters in `public/n/kpis.js`. The month that ended
    (`cierreAntes`): until it is closed, how it would close and, for Carlos or the owner, the button that runs or applies
    it (`POST /api/cierre`; months before December 2026 are dry runs); once closed, its frozen figures and, for the owner,
    "Reabrir este cierre" (second tap). The owner corrects a week's quality score (`+calidad`) or has Spark grade the
    last week again (`POST /api/admin/calidad`). These two forms, on pages with no card beside a list, open over the page
    on the computer (`encima` in `formas.js`). The phone shows neither the close nor the score's buttons.
  - **Efectividad** (`#/ventas/efectividad`): what the worker says of each person's year (`efectividad`, `src/calc.js`).
    Dirección sees the three; a rep, only his own (the worker sends him no other).
  - **Por confirmar** (`#/ventas/confirmar`, `#/ventas/confirmar/<order>`): the orders Zoho holds that may not be a sale.
    Whoever made one says what it is (`+confirmar`, `POST /api/revision`; the account it belongs to goes in the note,
    because Spark cannot move an order to another client); Dirección gives the last word (`+verificar`,
    `POST /api/admin/revision`) or takes it back, and may ask the rep about one from the card (the question goes to the
    Buzón already written, naming the order, and the card finds it afterwards). Adapters in `public/n/confirmar.js`.
  - **Lo que viene** (`#/ventas/viene`): what should come in the four weeks that start tomorrow, week by week, and the
    same as a funnel in money whose bars open who is in them. Three kinds of money: the reorders of clients with a rhythm
    (their average order on the date the rhythm marks, by how much has come in from clients like them and by the season),
    the first orders of places that do not buy yet (the typical first order of their kind by the chance of their stage,
    in the week of their next contact) and what clients promised to pay. The reckoning is `public/estima.js`, shared with
    the worker, which sends the company-wide figures (`estimados`: the seasons, what a client of each kind buys a year,
    the first order, the chance of each stage) so Dirección and a rep read the same numbers; a model without them (the
    tests) reckons its own. `atino` says how the reorders did in the windows before. Each place is counted once: an
    account of the CRM with no client behind it, a prospect being worked, or a lead nobody has moved; a prospect nobody has
    contacted does not count. Adapters in `public/n/viene.js`; `test/estima.test.js` adds the reckoning up by hand.
- **Prospectos** (kit source `fy.py`; adapters in `public/n/prospectos.js`, views in `public/n/v-prospectos.js`;
  `comparar/prospectos.mjs` walks all of it). Amounts are before taxes.
  - **Leads entrantes** (`#/prospectos/leads`, `#/prospectos/leads/<lead>`): the open wine leads of Pulso, the oldest
    first, each worth what Pulso reckoned for it or a typical first order. Dirección hands one out as a task tied to it
    (`+lead_tarea`, `POST /api/admin/tareas` with `lead`) and opens its conversation in Pulso; whoever has it says it was
    contacted (`+lead_contacte`) or that it is nothing for sales (`+lead_noaplica`), both through `POST /api/leads`;
    "Pasarlo a cuenta" starts the new-account form with its name and its number. A lead is added by hand with
    `+lead_nuevo` (`POST /api/leads/nuevo`, which creates it in Pulso), from the button of the page or from the plus. The
    canvas's "Cerrados" tab and its "Primera respuesta" figure are not drawn: Spark only reads the leads still open.
  - **Zonas y prospectos** (`#/prospectos/zonas`): three views under one address. The zones (`z~<zone>` opens one) with
    what was invoiced in each and what it would buy at the reference zone's rhythm, both before taxes; the list of
    prospects (`p~<prospect>`) with its two lists to narrow it (they are real `<select>`s: `fy._elige`); and, for
    Dirección, the United States (`u~<state>`) from the importer's report and the directory's lines there. On a rep's
    phone it is one screen: his zone and the prospects he carries. A prospect's card says where it stands (the worker
    works that out from the lists and the contacts; nothing writes it), what it could be worth a year and what happened;
    from it: a contact (`+contacto`, registered under its account of the CRM when it has one and under its own name when
    it is the first: the worker opens its row from it) and its value (`+valor`, `POST /api/cuenta/valor`; the second
    button of the form goes back to Spark's estimate). The parts of the canvas that take what Spark does not have (the
    QR card's choice of accounts, the importer's report upload, "último envío") are not drawn.
- **Plan** (kit source `fz.py`; adapters in `public/n/plan.js`, views in `public/n/v-plan.js`; `comparar/plan.mjs` walks it).
  Dirección has four pages; a rep, Eventos and Promociones y estrategia (another page of Plan takes him to Eventos).
  - **Revisión del lunes** (`#/plan/lunes`, administrators who get `lunes`): the plan's numbers in the band (one typed in
    by hand opens `+lunes_numero`, `POST /api/admin/lunes`; the others lead to the screen that explains them), what waits
    for a decision (who did not end last week up to date, Dirección's overdue commitments, events to authorize), the team
    one by one with the points Dirección set (a point becomes a task of that person; a point already a task says so), the
    agreements of the meeting (tasks in the campaign "Junta del lunes") and what is due this week. Spark mails nothing, so
    the canvas's "Cerrar la junta y mandar el resumen" is not drawn; nor are the week arrows (the review is of last week).
  - **Plan de 90 días** (`#/plan/90[/<id>]`): the commitments by when they are due. Only the owner adds, changes, shows
    or removes one (`POST /api/admin/plan`: `+compromiso`, `+compromiso_editar`, `+compromiso_fecha`); whose it is or an
    administrator marks it done with what was done (`+compromiso_hecho`, `POST /api/plan/hecho`) or reopens it.
  - **Eventos** (`#/plan/eventos[/<id>]`): asked (`+evento_pedir`, `POST /api/eventos`, with the filter said as it is
    typed), authorized or not (`+evento_autorizar`, `+evento_no`, `POST /api/admin/eventos`; nobody but the owner decides
    on his own event or one over the limit) and closed with its result (`+evento_cerrar`).
  - **Promociones y estrategia** (`#/plan/estrategia[/p<id>]`): promotions (a promotion's card has where each account
    with a goal stands; `+promo`, `+promo_doc` with the original document, read in the browser and sent as base64), the
    initiatives (the tasks' campaigns), goals and documents (`+meta`, `+documento`, `POST /api/admin/estrategia`), and the
    year's budget by person. A rep sees what is shown to the team.
  - **Distribuidores** (`#/prospectos/distribuidores`, `#/prospectos/distribuidores/<prospect>`): the prospects that are
    distributors, the one longest without contact first, with "Solo fríos". "Nuevo distribuidor" and "Prospecto nuevo en
    esta zona" start the new-account form with the kind or the zone already chosen.
- **Recursos** (kit source `fr.py`; adapters in `public/n/recursos.js`, views in `public/n/v-recursos.js`;
  `comparar/recursos.mjs` walks it). Everyone sees it.
  - **Materiales** (`#/recursos/materiales[/<id>]`): the band says how many materials there are, the promotion in force and
    whether the year's price list is there. Materials by category with a search; the card copies the link or opens
    WhatsApp with it (`wa.me`), and an administrator adds one (`+material`, `POST /api/admin/materiales`) or removes it.
    The bottle photos are listed under Fotos. Spark does not count shares, so the canvas's "Compartidos" is not drawn.
    "Reglas del equipo" opens the team's rules as a card.
  - **Dónde nos venden** (`#/recursos/donde`): the list of the QR card (`public/marca.js`), by country and state.
  - **Premios** (`#/recursos/premios`): the awards by wine or by competition, from the sales PDFs' list.
- **Ajustes** (kit source `fa.py`; `public/n/ajustes.js`, `public/n/v-ajustes.js`; `comparar/ajustes.mjs` walks it), for the
  owner or an administrator with no accounts of his own: when each sync last ran and "Sincronizar ahora"
  (`POST /api/admin/sync`), who has access (`GET` and `POST /api/admin/people`; `+acceso` on the phone), the team's rules
  with where each one is set, which mails Spark sends (only to Dirección) and this version.

**Forms** are data (`public/n/formas.js`) drawn by one engine (`public/n/forma.js`) with the kit's own form pieces
(`kit/ff.js`): a sheet on the phone, and on the computer the same fields in the place of the card on the right
(`fv.forma_comp`; a computer screen takes it as `d['panel']`). A form opens as one more step of the route
(`#/tareas/28/+editar`), so "back" closes it. `test/formas.test.js` proves that a form fed the values of its canvas frame
gives that frame's markup. Wired: a new task, editing one, changing its date, a new question, changing one, a new
account, what is known of one, its survey, a collection follow-up, what an order is, Dirección's verdict on it, what a
prospect could be worth, the four forms of a lead (a new one, its task, contacted, not for sales), and
**Registrar contacto** (`+contacto` on an account), the one form with a layout of its own: its definition hands the
engine the kit's `fv.contacto_tel` and `fv.contacto_comp` (`hoja`, `panel`). It saves through `POST /api/actividad`, as
today's app does; with no signal it keeps what was written and sends it when the signal is back.
`comparar/formas.mjs`, `comparar/cuentas.mjs`, `comparar/directorio.mjs` and `comparar/ventas.mjs` walk them. A form
opened from a row of a list (`data-ir` to `…/+form`) is one more step of the history, as one opened from a card: saved or
closed, it goes back to the list. A form may say where what it
saved lives (`luego`: a new account lands on its line), end in another window (`ventana`, `despues`: a survey opens
WhatsApp) or have nothing to save (`guarda` answers nothing). The card under a form says what was saved by the form it
came from (`est.guardadoDe`).

**Registrar** (the plus on the phone, the button of the top bar) opens on every live screen as `+registrar`: a sheet on
the phone and a menu under the button on the computer (`fv.registrar_menu_tel`, `fv.registrar_menu_comp`), with a search
of the accounts, the ones due today (a rep) or the last ones opened (Dirección), and the other things that can be
registered as their forms get wired. What is picked takes the menu's place in the history, so "back" skips the menu; a
form reached that way and saved shows what was saved where it lives (the account's card, the list of tasks).

On the computer the card beside a list stays in view down a long list and scrolls by itself when it is taller than the
window (`app.css`: `.pegada`, set by `app.js` on screens that say `ficha: true`). Unscrolled, the page is its frame.

A piece of a live screen says where a tap leads with `data-ir="<route>"` (`fv.ir`); a place that has no live screen yet
opens its canvas sample, marked "Datos de ejemplo". `test/modelo.js` is the invented `/api/data` the tests and the walks
use (`DATOS=modelo` or `DATOS=modelo:rep` with `SERVIR=1 node app.mjs`). `marcos.ENSAYOS` feeds the screens what no frame
holds (empty lists) when the kit is converted, so those branches have been seen.
Everything else is still the canvas sample.

**Round of 16 Dec** (approved by Eric the same day): `kit/fg.py` draws Lo que pide Dirección: the person's block on top
of Inicio (`pide_tel`, in `inicio_pide_tel`, which drops the Inicio/Tareas switch), an ask's sheet (`pedido_hoja`), the one
sort-and-filter control as a sheet (`orden_hoja`; over the page on the computer), Dirección's table and "Quién cumple"
(`pedidos_comp`, `cumple_card`, handed to `fv.inicio_comp` as `arriba` and `lado`), its phone list (`pediste_tel`, as
`arriba` of `fv.inicio_dir_tel`), and what the person asked on a task, for Dirección to answer (`respuesta_pide`, as
`extra` of the task's card) or for the person to see (`pide_acciones`). Frames `g_*` in `marcos.py`. `kit/fn.py` and
`kit/build_nueva.py` are the mock-ups of that round (the canvas "Spark · cambios del 16 de diciembre"); they are not
part of the app.

## Known debts

- The converted kit is 390 KB of modules loaded at once, laid out as the canvas kit was written (by drawing round, not
  by section of the app). As each screen is wired to data it moves to its own module.
- The frames are styled inline, as they were drawn: no hover or focus states beyond the browser's, and the phone and
  the computer are two sets of screens, not one that adapts. Both come with the shell.
