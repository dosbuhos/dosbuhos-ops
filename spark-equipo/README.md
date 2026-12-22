# Spark Equipo

Los números del equipo de ventas en el teléfono: ritmo semanal de contactos, seguimientos, ventas del mes, clientes año contra año, zonas y prospectos, y efectividad. Es el "Tablero de ventas" llevado al Hub (`/spark/`).

Todos ven los números del equipo y cada quien abre en los suyos. Efectividad y Ajustes son solo para Eric y los administradores.

## The weekly CRM rule (from the week of 7 December 2026)

Each week (Monday to Sunday) a rep's CRM has to be up to date by the following Monday, 21:00: at least one contact logged,
every contact logged by that Monday, each with a next-contact date (or "Cerrado" as the next step), and no account more
than 7 days past its next contact. Each week that is not costs 5% of that month's commission, at most 20%; a week counts in
the month of its Thursday. The 6:00 cron freezes last week on Tuesday (table `semanas_regla`, migration 0017); Carlos applies
the month in Ventas → KPIs. The rules are in `public/regla.js`. Months before December keep the old 48-hour close.
Next-contact dates typed as text in the sheet ("3 dic", "3/12") are read as dates.

## Daily summary email

Every day at 7:30 in San Miguel (cron `30 13 * * *`) Spark emails `RESUMEN_PARA` (var, dosbuhos.com addresses only) a summary
of the CRM: each rep's contacts yesterday and this week against the goal (6 per working day), whether they are on track for
the weekly rule and why not, yesterday's contacts with what came out of them, late and closed tasks, and yesterday's orders.
On Monday it shows the week that closes that night. Built in `src/resumen.js`; sent through the `MAIL` binding (cellar's
`GmailSend`, from cabosari@dosbuhos.com). The last result is kept in meta `resumen`. The owner can preview it at
`GET /api/admin/resumen` and send it now with `POST /api/admin/resumen`.

## Weekly roll-up for the meeting

Every Tuesday at 7:30 in San Miguel, right after the daily email, Spark emails `RESUMEN_PARA` the week that closed Monday at
21:00 (`src/semanal.js`): "Para la junta", five to eight points Claude picks from the week's CRM notes, closed tasks and
orders, each naming the account, the action and who does it; then per person the frozen weekly-rule verdict, contacts
against the goal, capacitaciones, the quality score with its reasons, tasks closed and late; and the week's orders against
the week before. The owner previews it at `GET /api/admin/semanal[?semana=YYYY-MM-DD]` and sends it with a POST. The last
result is in meta `semanal`.

## Tasks (Inicio → Tareas)

Admins (Dirección and Carlos) hand one person a concrete task with a due date, optionally tied to a client and a campaign
("Reconectar clientes"). The person closes it with a note of what came out of it, and can log the contact from the task.
Late tasks show under Urgente on Inicio; the Monday review shows each person's late tasks and their share done on time.
Table `tareas` (migration 0018; `prioridad` Alta, Normal or Baja since migration 0022, set alone with `{id, prioridad}`).
Routes: `POST /api/tareas/hecha` (owner or admin), `POST /api/admin/tareas` (create,
change, remove).

**Lo que pide Dirección** (round of 16 Dec): a task written by someone other than its person (Eric or Carlos) is an ask.
It sits on top of that person's Inicio with who asked, its priority, its initiative (`lote`) and a "Nueva" mark until it is
opened; one control sorts it (date, priority, who asked, initiative) and filters it (to do or done, one initiative).
Dirección sees every ask on its own Inicio: who it is for, who asked, whether it was opened ("La vio"), and who delivers
on time this month. Migration 0025 adds to `tareas`: `vista` (when the person first opened it), `pide_fecha`,
`pide_motivo`, `pide_cuando` (another date the person asks for; the date moves only when Dirección accepts), and
`pregunta`, `respuesta` with their moments. Routes: `POST /api/tareas/pide` (the person: `{id, vista}`,
`{id, fecha, motivo}` or `{id, pregunta}`), and on `POST /api/admin/tareas` `{id, fecha_pedida: true|false}` (accept the
date or keep it) and `{id, respuesta}`. Screens: `public/n/pide.js` (the data) and the kit's `fg.py`.

**Plan de 90 días = initiatives** (same round): Plan opens on its initiatives (`#/plan/90`, everyone; `public/n/ini.js`,
`v-ini.js`, kit `fh.py`). An initiative is a row of `iniciativas` (migration 0026: name, why, how it is measured, deadline,
who carries it, shown or hidden, closed) or a campaign (`lote`) of tasks that has no row yet; its tasks are the tasks with
its name. Where it stands comes from its tasks (late, at risk when the next one is unopened or the deadline is near, on
time, done). Route `POST /api/admin/iniciativas` (create, change: renaming moves its tasks; `{id, visible}`; `{id,
cerrar}`; `{id, borrar}`). Dirección's commitments moved to `#/plan/compromisos`, linked from the plan. On the computer one sorter (`Persona:` / `Ordenar:`) opens the same sheet as Inicio's: whose initiatives, in what order (late first, deadline, name), open or done. Promociones y estrategia no longer lists initiatives. Tabs: Plan de 90
días, Promociones y estrategia, Eventos, and the Monday review last.

**Prospectos → Embudo** (same round, with Eric's changes): Prospectos opens on the pipeline (`#/prospectos/embudo`;
`public/n/embudo.js`, `v-embudo.js`, kit `fi.py`). On top, the cash expected to the end of the third month ahead: the
clients of today (each one's reorders at its own rhythm, as Lo que viene reckons them, carried month by month) plus new
ones (each place's value a year by the chance of its stage, from `estima.js`); the chart shows two months of what was
sold, this month's real plus what is still expected, and three months estimated. "Cómo le atinamos" is `atino()`: what
was expected of the clients of today in each of the last four-week windows against what came in. Two boards: Clientes de
hoy by when each reorders, Clientes nuevos by stage (leads, to contact, in process, listed without an order, first order
this month). Tabs: Embudo, Zonas y prospectos, Distribuidores; the leads' page opens from the Embudo and from Inicio.

**Recursos with everything of the QR card** (same round): Recursos opens on Para mandar (`#/recursos/mandar`): what is
sent most (the sommeliers' presentation, technical sheets, the 2027 price list when it is uploaded to Materiales, awards,
press kit, booking the visit, the wine club and the person's own card on hola.dosbuhos.com), each one sent by WhatsApp
with its text and link or copied; the wines asked for most; the winery to invite to; and what is for the team. Vinos
(`#/recursos/vinos[/<slug>]`) has the 19 wines with bottle, note, awards and price (`public/n/vinos.js` and
`public/n/vinos/*.webp`, taken from the card's `WINES` and `bottles/`). Materiales de venta and Premios stay as they were.
`public/n/mandar.js`, `v-mandar.js`, kit `fj.py`.

**Buzón = what has to be answered** (same round): a person's orders still to say what they are sit in the Buzón, with
the four kinds as buttons (a kind opens the order's form with it chosen), and Dirección finds there what people asked on
their tasks (accept the date or keep it; answer the question). The bell counts both. Inicio keeps the to-dos.

## Leads entrantes (Prospectos → Leads entrantes)

Wine, wholesale and club leads that came in through Pulso (Tito's chats and the bodega@ inbox), read from Pulso's
database (binding `PULSO`, src/leads.js). "Hacer tarea" hands one to a rep as a task tied to the conversation
(`tareas.lead`, migration 0019); Pulso's history notes the task, and when the rep marks it done the result goes back to
Pulso and the lead moves to "en contacto". "No aplica" closes it in Pulso (`POST /api/admin/leads`). Leads without a task
show under Urgente on Inicio.
Wine leads go to José Luis first in Pulso; a rep sees the leads Pulso gave him and logs "Ya lo contacté" (with what happened) or
"No aplica" (`POST /api/leads`, owner or admin); both go to Pulso. Admins see all leads and can also hand one out as a task.

A lead can also be added by hand in the new app ("Nuevo lead" on Leads entrantes, and "Lead nuevo" under the plus):
`POST /api/leads/nuevo {nombre, pide, contacto, area, valor, de}`. It is written to Pulso the way Pulso's own "Agregar a
mano" writes one (`src/leads.js: nuevoLead`, after `nuevaManual` and `asignar` in reservaciones/src/conversaciones.js), so
it shows in both apps as one more conversation. Dirección says whose it is (José Luis or Carlos, the reps Pulso knows); a
rep who holds leads there adds his own. `test/leads.test.js` runs these writes against Pulso's own migrations: if that
table changes, the test says so.

## Who sees what

- A rep (`people.rol = 'rep'`) gets only their own accounts, contacts, sales, receivables, questions, events and goal
  (`soloSuyo` in src/calc.js). Revisión del lunes, Plan de 90 días, Distribuidores and strategy notes are hidden; promotions
  stay, with progress for their own accounts only.
- Admins see everyone. An admin with a persona of their own (Carlos) sees everyone but cannot add logins, credit sales,
  verify questioned orders or decide their own events: those are for Eric and admins without a book (Ily).

## How it works
- `src/sheets.js` copies the three "Actividad" tabs of the CRM Google Sheet into D1 every hour from 06:00 to 21:00 San Miguel, so a contact is dated the day it was typed.
- `src/zoho.js` copies Zoho Inventory sales orders and invoices three times a day. The first runs walk the whole history, 10 pages per run; the "Sincronizar ahora" button in Ajustes runs one more step.
- `src/calc.js` turns those rows into every figure on screen. Pure functions, covered by `test/calc.test.js`. The page (`public/app.js`) only lays the figures out.
- `src/ai.js` asks Claude for a suggested next step per account, from the rep's last notes (table `sugerencias`). It runs after each sync, 40 accounts at a time, and only rewrites a suggestion when the notes or the follow-up state change. Claude writes words only; every number comes from `calc.js`.
- Activity rows carry `origen`: `hoja` rows are replaced on every sheet sync; `app` rows (logged in Spark, next phase) are kept.
- The sheet's copy (contacts and the Distribuidores tab) is filled into `activity_nuevo` / `distribuidores_nuevo` first and swapped in with one batch (migration 0027), so a read during a sync sees the whole old copy or the whole new one.

## Screens
The app's six places (Inicio, Cuentas, Prospectos, Ventas, Plan, Recursos, plus Buzón, Tareas and Ajustes) and their routes are listed in `diseno/README.md`. What follows are the screens of the app before it, kept at `/?hoy=1` until 30 Dec 2026; the routes behind them are the same.

Mi trabajo: Hoy, Semanas y meses, Seguimiento, Preguntas pendientes. Ventas: Ventas del mes (with the 2026 budget), Cobranza, Clientes. Cuentas: Directorio, Copeo y embudo, Encuestas, Zonas y prospectos. Recursos: Estrategia y promociones (strategy documents, goals, the year's budget against actual, and promotions with the offer in one line, the full terms, who authorized them and when, and the original document attached (stored in D1 table `archivos`, served at `/api/archivo/<id>` behind sign-in, up to 1.5 MB); each row is admin-only or visible to the team), Materiales de venta, Comunicaciones (coming). Dirección (admins): Efectividad, Ajustes. `public/app.js` holds the shell and the first group; `public/mas.js` the account-side screens.

Plan and events (`public/plan.js`): **Plan** is the 90-day plan, commitments with an owner (a rep, Ily, Dirección or Contabilidad), a due date and how each is measured (D1 `compromisos`). A row is seen only by the Hub admin until he shows it to the team, one commitment at a time (there is no bulk switch, in the screen or in the route); each owner marks theirs done with a note (`POST /api/plan/hecho`; `POST /api/admin/plan` to add, change, show or hide one, or remove, Hub admin only). The screen opens with four numbers (overdue, due in seven days, done, next date) and lists commitments by when they are due: overdue, the next seven days, then month by month, done ones folded at the end. Overdue ones show under Urgente on Inicio. **Eventos** is the request, approval and close-out of events (D1 `eventos`): asked for with cost, bottles and expected sales in 60 days (`POST /api/eventos`), approved by an admin up to `EVENTO_TOPE` and by the Hub admin above it (`POST /api/admin/eventos`), and closed with contacts, bottles used and sales so the return can be compared. KPIs also show the month's punctuality (contacts logged within 48 hours, the number that adjusts commission) and service moments (trainings, tastings, client visits to the winery, gifts). A promotion with `metas` (JSON targets per account) shows each account's progress under Estrategia.

## What people can write
- A contact (`POST /api/actividad`): stored in `activity` with `origen = 'app'`, never touched by the sheet sync. Tapping an account in Seguimiento (or in Clientes principales) opens this form with the account and its last note; `fecha` lets a rep back-date a contact they had not logged. `pausa` (`si`/`no`) marks or clears "shipments on hold for collections" on the account (`cuentas.pausa`, migration 0006); the account still counts as due for a contact.
- The time a contact took (`POST /api/tiempo`), account details, copeo and stage (`POST /api/cuenta`), a collection follow-up (`POST /api/cobros`), a survey link (`POST /api/encuestas`).
- The client answers a survey on `/e/<token>`, a public page on the Worker's own address (no Hub sign-in). The token is 128 random bits.

## Data that is a dated import, not a live feed
- `src/data/cobranza.json`: receivables from Carlos's file (13 Nov 2026). Live receivables need Zoho invoice access.
- `src/data/presupuesto.json`: the 2026 monthly budget per seller, from the same file.
- `src/data/prospeccion_carlos.json`: Carlos's distributor prospecting list.
- `src/data/usa.json`: US accounts and distributor shipments from La Competencia's 2026 annual report.

## Routes
| Route | Who | What |
|---|---|---|
| `GET /api/data` | signed in | The view model for the whole team (Efectividad only for admins) |
| `POST /api/admin/sync[?solo=hoja\|zoho\|ia]` | admin | Run a sync now |
| `POST /api/preguntas/responder` | the person asked, or an admin | Answer an open question |
| `POST /api/buzon/visto` | a rep | The new app says so the first time a rep opens the Buzón: their unseen questions and notes get `vista` (the moment) and `vista_en` (teléfono or computadora), migration 0023 |
| `POST /api/admin/notas` | admin | A note from Dirección to one person (`{para, texto}`), or `{borrar: id}`. Table `notas`, migration 0023 |
| `POST /api/cuenta/valor` | whoever carries the place, or an admin | What a place that does not buy yet could be worth a year (`{nombre, valor, nota}`); 0 goes back to Spark's estimate. Table `valores`, migration 0024; `GET /api/data` carries them as `valores`, by the place's key |
| `POST /api/leads/nuevo` | admin, José Luis, Carlos | A lead added by hand: created in Pulso (see Leads entrantes) |
| `POST /api/admin/preguntas` | admin | Ask, reopen or remove a question |
| `GET/POST /api/admin/people` | admin | Link a Hub email to a person or make it an admin |
| `GET/POST /api/admin/resumen` | owner | Preview the daily summary email / send it now |

Without `HUB_SECRET` every `/api` route answers 401, so the workers.dev address shows nothing.

## The app (under /n/) and today's app

Since 16 Dec 2026 the app is the redesign approved on the Design canvas, in `public/n/`. The address the team knows (`/`)
sends there; the app before it (`public/index.html`, `app.js`, `mas.js` ...) stays at `/?hoy=1` for two weeks, until
30 Dec 2026, and is then removed (`src/previa.js`). How the new app is kept equal to the approved frames, and the commands,
are in `diseno/README.md`.

**What Spark estimates** (`public/estima.js`, shared by the worker and the new app; `test/estima.test.js`). For Ventas,
Lo que viene, `GET /api/data` carries `estimados`, reckoned on the whole company before a rep's model is cut to their own
rows: the season of the next four weeks (what those weeks sold a year ago against the average, between 0.5 and 1.5), what
a client of each kind buys in a year on average, the median first order of a new client, and the chance that a place ends
up buying by its stage (it starts at 10% for a lead, 15% at first contact and 35% in process, and moves with what our own
accounts have done). The reorders expected are each client's average order on the date its rhythm marks, times how much has
come in from clients like it (`CUMPLE`, measured on 15 Dec 2026 over 21 windows of four weeks of our own orders: 0.85 for
who orders every three weeks or less, 0.65 for the rest, 0.75 for who is late, 0.5 for who is very late) and times the
season. Measured the same way, the plain sum of average orders ran 21% high and missed by 90% a window; this reckoning
missed by 42%. The screen says how the last window did.

A place that does not buy yet (a prospect, an account of the CRM with no client behind it) is worth what a client of its
kind buys in a year, until whoever carries it says otherwise (`valores`): Prospectos and Lo que viene then show that
figure and stop calling it an estimate. A lead is worth what Pulso reckoned for it or, without that, a typical first order.

| Route | Who | What |
|---|---|---|
| `GET /n/` | the preview list | The new app. Today: every approved screen painted from the canvas sample, with the bar, the page tabs, the plus and the "Más" sheet leading from one to the next |

## Bindings
- `DB`: D1 `spark-equipo` (activity, orders, invoices, alias, people, meta)
- `ASSETS`: `public/`
- `ANTHROPIC_API_KEY`: account Secrets Store (model in var `AI_MODEL`, default `claude-sonnet-5-5`)
- `SHEETS`: service binding to `cellar` (entrypoint `SheetsRead`), which holds the Google service-account key; the CRM sheet must be shared with that account's email (shown in Ajustes) and listed in cellar's `SHEETS_READ_IDS`
- `ZOHO`: service binding to `dosbuhos-ops` (entrypoint `ZohoRead`), which holds the Zoho secrets; its token must be able to read sales orders and invoices
- `MAIL`: service binding to `cellar` (entrypoint `GmailSend`) for the daily summary email
- Cron: 12:00, 18:00, 00:00 UTC; hourly sheet reads; 13:30 UTC daily summary

## Secrets
- None for the Hub: the session secret comes from `HUB_SESSION_SECRET` in the account Secrets Store (binding in `wrangler.jsonc`)

## Local
```
npm install
printf 'ENVIRONMENT=dev\nDEV_USER=you@dosbuhos.com\n' > .dev.vars   # DEV_ADMIN=0 to see it as a rep listed in people
npx wrangler d1 migrations apply spark-equipo --local
node scripts/seed.mjs > /tmp/seed.sql && npx wrangler d1 execute spark-equipo --local --file /tmp/seed.sql   # made-up rows
npm run dev
npm test
```

## Config kept in the repo
- `src/data/zonas.json`: the nine zones, their market weight and which Zoho client belongs to which zone
- `src/data/prospectos.json`: prospect list with sources
- `src/data/alias.json`: first load of the Zoho ↔ CRM name table (then it lives in D1 `alias`)
- `HEREDADAS` and `DIST_DANIEL` in `src/calc.js`: inherited accounts and Daniel's distributors
- `esInterno` and `DE_ERIC` in `src/calc.js`: house and sample accounts (nobody's sales) and Eric's own accounts (La Competencia Imports), reported apart

## The house account and whose sale it is
- `Tito` (`CASA` in `src/calc.js`) is the shared house account for sales and prospecting Eric and Diane do themselves. It logs contacts and owns orders like a rep, has no contact goal or rating, and is left out of the team totals. It is the fourth person chip; an admin with no rep identity logs contacts as Tito by default.
- `asignaciones` (migration 0007) credits one order (`tipo = 'orden'`, by order number) or a whole account (`tipo = 'cuenta'`) to someone other than the salesperson on the Zoho order. Applied in `modelo()` before the calculations; Zoho is not changed. Admins set it with "Reasignar" in Semanas y meses → Qué vendieron (`POST /api/admin/asignar`). A carved-out house order leaves the client with its rep and is listed as a house client for that amount.

## Distributor scouting
- Kept in the "Distribuidores" tab of the CRM sheet (one row per distributor: plaza, zone, type, status, contact, what happened, next step, last and next contact, rejection reason, line of interest, owner). `syncSheet` copies it into the `distribuidores` table (migration 0008) on every sheet sync; an empty or missing tab leaves the last copy. Until the first copy, `src/data/prospeccion_carlos.json` (Carlos's file of 21 Nov 2026, the tab's starting content) is used.
- `build()` merges the list into the prospects of Zonas y prospectos (matched to the researched list by zone and name, the rest added), counts worked prospects per zone, and adds open distributors to their owner's Seguimiento when the CRM has no contact for them (`de_archivo`; they do not count as logged contacts). The newer of the tab's date and a contact logged in Spark wins.
- Screen: Cuentas → Distribuidores. Status changes and new distributors go in the sheet tab; contacts can be logged from the screen.

## Sales goals
- `src/data/presupuesto.json`: monthly goals per rep for the year (file "AJUSTE DE METAS", Aug–Dec are the adjusted goals; exports count for no rep). Ventas del mes shows the month, the year to date against the goal to date (current month by days elapsed), the whole year, and month by month.
- La Competencia Imports (`DE_ERIC`) counts as a house sale under Tito and is left out of the Mexican zones.
- Goals are before IEPS and IVA. Zoho's order list only gives totals with taxes, so sales compared against goals are `total / 1.4674` (IEPS 26.5% then IVA 16%), an estimate that is exact for wine-only orders.

## New accounts
- `POST /api/cuenta/nueva` creates a prospect that is not a Zoho client yet (name, type, zone, and a phone or an email; duplicate names are refused). Stored in `cuentas` with `origen = 'app'`, `zona` and `vendedor` (migration 0009). It shows in the Directorio and joins the prospects of its zone.
- In the contact form the account field searches every known account; the first choice is always "Nueva cuenta", which opens the new-account fields in the same form. Directorio and Distribuidores also have a button for it.

## Receivables
- `orders.saldo` (migration 0010) is Zoho's `balance` on each sales order. Cobranza lists invoiced orders with a balance, due 30 days after the order date (the invoice's own due date needs invoice access). Until orders have been re-read after this change, the dated copy of Carlos's file (`src/data/cobranza.json`) is shown; its comments stay attached by client.

## Materiales de venta, Dónde nos venden y Premios

- **Materiales de venta** (`#materiales`): documents from the `materiales` table shown as cards with a first-page preview
  (`public/mat/<file name>.webp`, made with `pdftoppm`; files without a preview get a plain tile), a bottle gallery, and
  **Dónde nos venden** (distributors, restaurants, hotels and shops by country, searchable, with a copy-list button).
- **Premios** (`#premios`): medals and scores by wine or by competition, with a copy button per wine.
- Awards and the where-sold list live in `public/marca.js`, generated from the QR card (`card/build_app.py`) so both say
  the same thing. After changing `AWARDS` or `WHERE` there, run `python3 tools/marca_desde_tarjeta.py` from this folder.

## Inicio y Buzón

- **Inicio** (`#hoy`, the default): per person, sales for the month and the year against the goal to date, contacts for the
  week, month and year, and up to five urgent items (open questions, late logging, follow-ups more than 14 days overdue,
  clients past their reorder date, balances over 90 days). On phones the team view is one compact card per person.
- **Buzón** (`#buzon`): Eric's questions, the "por atender" and "va bien" notes, and promotions in force. "Hecho" hides a
  note for that user (`buzon_hechos`, `POST /api/buzon/hecho`). `#pendientes` still opens Buzón.

## Navegación

Seis lugares, los mismos en el menú del escritorio y en la barra inferior del celular: **Inicio, Cuentas, Prospectos, Ventas, Plan y Recursos**.
Cada lugar agrupa sus pantallas como pestañas bajo el título (`SECC` en `public/app.js`). El **Buzón** es la campana de arriba, **Ajustes** el engrane,
y **＋ Registrar** abre las tres altas: contacto con una cuenta, cliente o prospecto nuevo, y evento.
Spark usa sus propios neutros (blanco frío y pizarra, menú oscuro); del tema del Hub solo toma el color de acento.

## Lo que pide Dirección y los seguimientos del CRM

Una tarea es de dos tipos (`tareas.tipo`, migración 0028). `pedido`: lo que Eric o Carlos le pidieron a alguien; va arriba de su
Inicio ("Lo que te pide Dirección"), en "Lo que pediste", en Quién cumple y en la Revisión del lunes. `seguimiento`: el
seguimiento de una cuenta que Spark sacó del CRM (reconectar, el 8%, cobranza, seguimientos atrasados); vive en su propia
lista plegada, "Seguimientos del CRM" (`segBloque` en `public/n/pide.js`, kit `fg.seg_bloque`), debajo de lo que pide
Dirección, y su ficha dice "Seguimiento del CRM", no "Te la pidió Eric". La tarea de un lead nace como seguimiento; las
demás como pedido. `POST /api/admin/tareas {id, tipo}` la cambia de lista. Las de diciembre se clasificaron por campaña:
Reconectar clientes, Bonificación 8% y Seguimientos vencidos, las que tienen cuenta.

## Notas

Cada tarea y cada cuenta tiene notas (migración 0029: `notas_tarea`, `notas_cuenta`; `POST /api/notas/tarea {id, texto}` y
`POST /api/notas/cuenta {cuenta, texto}`). Se escriben en la ficha (kit `fl.notas_bloque`, datos `hiloTarea` / `hiloCuenta` en
`public/n/vivo.js`; la app las guarda desde `app.js`, `data-notas`). Una nota de cuenta no es un contacto del CRM: no cuenta para
la regla semanal ni para los KPIs. La ficha de una cuenta muestra también sus seguimientos del CRM, y cada uno se cierra con
"Hecho" usando lo escrito en la nota como su respuesta. Tareas muestra solo lo que pide Dirección; al cerrar una, lo que
resultó se ve en "Lo que pediste" como "Respondió: …".

## Revisión del lunes

Pantalla `lunes` (en Plan). Es la media hora de cada lunes en una sola vista:

- **Los cinco números del plan**, de hoy a la meta, con su fecha. Tres se calculan solos (venta del periodo, personas con el
  registro al corriente, vencido de más de 90 días). Dos se capturan a mano en la revisión, con "Actualizar", hasta que Spark
  pueda calcularlos (`POST /api/admin/lunes`, solo administradores).
- **Compromisos vencidos y los que vencen en siete días**, tomados del Plan.
- Cada número abre la pantalla que lo explica: venta, seguimiento, cobranza, distribuidores o zonas.
- **Una tarjeta por persona**: venta del mes, contactos de la semana, puntualidad, compromisos y los puntos que se revisan con ella.

Desde el 16 dic la revisión sigue cuatro pasos, que en la computadora llevan a su parte: **1. Lo que se pidió** (lo que Eric y
Carlos pidieron y está vencido o nadie ha abierto, `pedidosLunes` en `public/n/pide.js`; cada fila abre la tarea), **2. Para
decidir**, **3. Persona por persona** (la celda Tareas dice también cuántas siguen sin abrir) y **4. Lo que sale de esta junta**
(cada punto es una tarea de la campaña "Junta del lunes", con "Agregar tarea de la junta").

Qué números son, sus metas y los puntos de cada persona viven en D1 (`meta`, llave `lunes_cfg`, un JSON), no en el repositorio,
porque nombran cuentas. El dueño la ve siempre; el equipo la ve cuando hay al menos un compromiso que ya se le muestra.

## Formularios

Los campos marcados `mas: true` en `formulario()` se pliegan bajo "Más detalles (opcional)". El registro de un contacto pide
lo de todos los días (cuenta, cuándo, cómo, qué fue, qué pasó, siguiente paso) y deja lo demás plegado.

## Rutas

Las rutas del equipo se atienden antes de la línea que contesta 404 a lo que no es `/api/admin/`. `test/rutas.test.js` lo
verifica: una vez, `api/plan/hecho` y `api/eventos` quedaron después de esa línea y no respondían.

## Reglas de conteo

- **48 horas son dos días hábiles.** Sábados y domingos no cuentan: un contacto del viernes registrado el lunes va a tiempo. Aplica a la puntualidad del mes (la que ajusta la comisión) y a "registro al corriente".
- **"Registro al corriente" va por la fecha del contacto.** Cuenta los días hábiles desde el día del último contacto registrado, no desde el día en que se capturó. Ponerse al día con contactos viejos no hace que el registro se vea al corriente. La cuenta vive en `public/regla.js`, con sus pruebas.
- **Cuándo se registró un renglón de la hoja.** La hoja no trae hora de captura: la fecha de registro es la del primer sync que vio el renglón (tabla `vistos`). El primer sync de todos no fecha nada, porque lo que ya estaba en la hoja es rezago de fecha desconocida. El 22 de noviembre de 2026 ese primer sync fechó 499 renglones viejos como registrados ese día y la pantalla dijo "al corriente" para los tres; se corrigió y esos renglones quedaron sin fecha de registro.
- **Un renglón de la hoja es el mismo mientras no cambien persona, día y cuenta.** Antes la clave llevaba la nota: corregir una errata volvía a fechar el contacto y lo hacía tarde. La hoja se lee cada hora de 6:00 a 21:00; lo que encuentra la lectura de las 6:00 se escribió la noche anterior y se fecha el día de antes. Con una sola lectura al día, un contacto del lunes anotado el miércoles contaba como tarde.
- **Cierre del mes (tabla `cierres`, `POST api/cierre`).** Al terminar el mes, Carlos (o Dirección) aplica el ajuste por puntualidad: se congelan por persona los contactos del mes, cuántos a tiempo, el porcentaje, el ajuste (0, 15 o 30%) y los contactos que llegaron tarde. Todos lo ven en Ventas → KPIs. Los meses anteriores a diciembre de 2026 son ensayo y se pueden volver a correr; un cierre real solo lo reabre Dirección. La cuenta es `cierreDe` en `public/regla.js`.
- **Pedidos por confirmar (tabla `revisiones`, `POST api/revision`, `POST api/admin/revision`; Ventas → Por confirmar).** Zoho guarda como pedido de venta muestras, traspasos y ventas sin cliente. Spark aparta los pedidos desde junio de 2026 a "Público en general" y los que llevan más de 14 días sin factura (`enDuda` en `src/calc.js`). Quien hizo el pedido (o un administrador) dice qué es con una nota; un administrador, por Contabilidad, da el veredicto final; Dirección puede reabrirlo. Un pedido apartado no cuenta en ninguna cifra de venta hasta que alguien diga que es venta; en cobranza sigue salvo que resulte no ser venta. La pantalla se imprime en una hoja para Contabilidad.
- **Lo que no es venta.** Un pedido o una cuenta reasignada a "No es venta" (tabla `asignaciones`) sale de ventas y de cobranza: mercancía propia puesta en un marketplace, un traspaso capturado como pedido.
- **Preguntas con fecha.** Una pregunta de Dirección puede llevar el día en que se espera la respuesta; vencida, se marca en el Buzón y en la Revisión del lunes.
- **Vencido del equipo: cuentas con nombre.** Las facturas a "Público en general" y las de exportación que en Zoho no tienen pago aplicado se cuentan aparte, como "Por conciliar": son trabajo de Contabilidad, no deuda por cobrar. El patrón que las separa vive en D1 (`meta`, clave `cobranza_conciliar`), no en el repositorio.
- **Los saldos de pedidos viejos también van a "Por conciliar".** Un pedido anterior a la fecha de corte (`meta`, clave `cobranza_conciliar_antes`; hoy `2025-01-01`, por decisión de Eric del 22 de noviembre de 2026) no cuenta en el vencido del equipo hasta que Contabilidad confirme si se pagó. Tampoco cuenta como saldo vencido de la cuenta en el avance de las promociones. El Worker marca cada factura (`conciliar`) con la regla de `src/calc.js` (`conciliador`), y las pantallas solo leen la marca.

## Versión en uso

`GET /api/version` y `/api/data` devuelven el id de la versión desplegada (binding `VERSION`, version metadata). Una pestaña que quedó abierta lo compara con el que cargó, al volver a verse y con cada carga de datos, y si cambió muestra "Hay una versión nueva de Spark" con un botón para recargar. Así nadie sigue trabajando horas con la pantalla vieja después de un despliegue.

## Regresar a una versión anterior

- **Código:** cada push a `main` es un despliegue. Para regresar la carpeta a como estaba en un commit: `git restore --source=<commit> --staged --worktree -- spark-equipo && git commit -m "Spark: back to <commit>" && git push`. La versión anterior a la noche del 21 de noviembre de 2026 es `95e4545`. En el panel de Cloudflare también se puede: Workers & Pages, spark-equipo, Deployments, Rollback (el siguiente push a `main` lo reemplaza).
- **Datos:** esa noche no hubo migraciones. Se agregaron dos filas a `meta` (`lunes_cfg` y `cobranza_conciliar`), que el código anterior ignora; se quitan con `DELETE FROM meta WHERE k IN ('lunes_cfg', 'cobranza_conciliar')`.

## Vinos que compra, visitas a la bodega y clientes sin contacto (16 dic)

- La ficha de cada cuenta muestra los vinos que compró en 12 meses (de las líneas de sus pedidos de Zoho), lo que el vendedor anotó que tiene en su carta y por copa (campo `carta` en Editar la cuenta) y si ya vino a la bodega (contactos con actividad "Visita del cliente a la bodega").
- Las líneas se leen por la conexión `ZOHO` (`order(id)`), 25 pedidos por sync, en las tablas `lineas` y `lineas_leidas` (migración 0030). Para llenar la historia: `POST /api/admin/sync?solo=lineas&n=80`.
- Cómo va: "Clientes activos" dice cuántos de ellos ya vinieron a la bodega.
- Salud de la cartera (Inicio): "X clientes compran y nadie los contacta". Regla: pidió en los últimos 90 días y no tiene contacto en el CRM en 14 días si la cuenta es nueva (primer pedido hace 90 días o menos) o en 30 días si no.

## Prospección vs servicio (17 dic)

Seguimiento abre con una barra al 100% por persona: de los contactos del mes en el CRM, cuántos fueron prospección (actividad "Prospección") y cuántos servicio (todo lo demás con clientes). Se dejan fuera Administrativo, Junta interna, Interno, Otro y sin actividad. Abajo, el mismo dato del mes anterior. `mezclaDe` y `mezcla` en `public/n/cuentas.js`, `fl.mezcla_bloque` en el kit.

## Correo diario a los vendedores y temperatura del equipo (17 dic)

`src/equipo.js`. De lunes a sábado a las 7:30, después del resumen de Dirección, Spark manda a cada persona de `EQUIPO_PARA` ("Nombre=correo", solo dosbuhos.com) su día: pedidos de Dirección (vencidos primero), prioridades de hoy (hasta 5, en orden), una lectura del día que escribe Claude con sus propios datos (si Claude no responde, la escriben reglas), seguimientos vencidos, la temperatura del equipo y cómo va cada quien en la semana. Usa `datos()` del worker, lo mismo que lee la app.

La temperatura es el promedio, sobre 100, de: ventas del mes contra presupuesto al ritmo de hoy, contactos de la semana contra la meta al ritmo de hoy, regla del CRM (desde el miércoles), seguimientos a tiempo del mes y prospección contra el mejor de los tres meses anteriores. Frío < 45, tibio 45–69, caliente 70+. También sale en el resumen de Dirección.

Rutas (dueño): `GET /api/admin/equipo?persona=Carlos` muestra el correo; `POST /api/admin/equipo?prueba=1` manda todos a `RESUMEN_PARA` nada más.

## Clientes · últimos 90 días (17 dic)

Debajo de prospección vs servicio, en Seguimiento: la recompra (de los clientes que pidieron entre 90 y 180 días atrás, cuántos volvieron a pedir en los últimos 90), los clientes nuevos (primer pedido en los últimos 90 días), los perdidos (pidieron entre 90 y 180 días atrás y no desde entonces) y el neto. Cada cliente es de quien tomó su último pedido; Público en general y Carlos Tapia no cuentan. El equipo y cada persona (Tito · casa incluida); en computadora, los botones de persona dejan solo a esa persona. `clientesDe` y `clientes` en `public/n/cuentas.js`, `fl.clientes_bloque` en el kit.

## Logros (17 dic)

Lo primero de Inicio (y de los dos correos diarios): "✦ Logros del equipo", con las cuentas nuevas (primer pedido de un cliente) y los clientes que regresaron (un pedido tras más de 120 días sin pedir) de los últimos 30 días, cuántas cuentas nuevas van en el mes contra el mes anterior y una ✦ por cada una. Un vendedor ve los suyos en la app; en el correo ve los del equipo. Si no hay logros no sale nada. `public/n/logros.js`, `fl.logros_bloque`, `logrosCorreo` en `src/equipo.js`.

## Datos de contacto desde Zoho (17 dic)

Spark lee la libreta de clientes de Zoho (`ZOHO.list('contacts')`, tabla `zoho_contactos`, migración 0031) en cada sincronización. En el Directorio, lo que un vendedor no ha llenado (correo, teléfono, persona de contacto) se llena con lo que tiene Zoho, ligado por el id de cliente de los pedidos; lo que escribió el vendedor siempre gana. `de_zoho` en cada cuenta dice qué vino de Zoho.

## Teléfonos y compradores desde los correos de ventas (17 dic)

`src/correos.js`. En cada sincronización Spark lee unas 12 cuentas de México que tienen correo (suyo o de Zoho) y les falta teléfono o persona de contacto, las que más compran primero, y no las vuelve a leer en 30 días. Busca en los buzones de `CORREOS_CLIENTES` (solo lectura, por GMAIL del cellar) los correos que mandó esa dirección (o su dominio, si no es Gmail, Hotmail, etc.), y toma el nombre de quien escribe y los teléfonos de su firma (no los de la respuesta citada ni los nuestros). Si la cuenta solo tiene un correo de facturación, propone el de la persona. Todo queda como sugerencia (`sugerencias_contacto`, migración 0032) en la ficha de la cuenta, en "Encontrado en los correos": "Usar" lo pone en la cuenta, "No es" lo quita. `POST /api/admin/sync?solo=correos&n=20` corre una vuelta a mano.

Logros: la estrella dorada va junto a cada cuenta nueva; el encabezado ya no lleva estrellas (Eric, 17 dic). En el correo, ✨.

## Recursos, tercera versión (17 dic)
Una página por pestaña, con fotos reales en vez de íconos (kit `diseno/kit/fk.py`, datos `public/n/rec3.js`, vistas `public/n/v-rec3.js`):
- **Para mandar** (`#/recursos/mandar`): visita, restaurante, eventos, tienda y club, cada una con su foto, "Mandar" (WhatsApp) y "Abrir"; abajo la tarjeta digital de cada quien.
- **Vinos** (`#/recursos/vinos[/<slug>]`): los 19 con su botella, precio y medallas, filtro "Familia". Un vino abre su ficha como antes.
- **Materiales y fotos** (`#/recursos/materiales[/<k>]`): los documentos con su portada, lo que agregó Dirección, logos, "Reglas del equipo" y "Agregar material" (Dirección). Abajo "Fotos": se abre y se cierra, y muestra las categorías de la biblioteca de la tarjeta QR. Una categoría abre `#/recursos/fotos/<i>`; una foto se abre en grande para mandarla o abrirla.
- **Premios** (`#/recursos/premios[/v<i>]`): lo más reciente arriba y cada vino con sus medallas.
- **Dónde nos venden** (`#/recursos/donde`): filtro "Mostrar" (distribuidores, restaurantes y hoteles, tiendas), ciudad por ciudad; mandar o copiar la lista.
- `GET /api/fotos`: la galería de hola.dosbuhos.com/press/library/gallery.json (la tarjeta no la sirve con CORS), una hora en caché.

## Corregir un contacto y volver a donde estabas (22 dic)
- Guardar un contacto desde el menú Registrar regresa a donde se abrió el menú (Inicio, la lista) para seguir con el siguiente. Abajo aparece "Contacto guardado · cuenta" con **Corregir**.
- **Corregir** (forma `corregir`): fecha, qué pasó, qué sigue y próximo contacto. `POST /api/actividad/corregir {persona, antes: {fecha, cuenta, resultado}, cambios}`: solo contactos propios de los últimos 30 días (Dirección: de cualquiera). Si el contacto ya está en la hoja del CRM, se reescribe su renglón con `SHEETS_W.update` (cellar `SheetsAppend.update`, que antes de escribir revisa que el renglón siga siendo esa cuenta).
- `activity.fila` (migración 0033): el renglón de la pestaña del vendedor donde vive cada contacto; lo pone la lectura de la hoja y, para lo que sube Spark, el rango que devuelve el append.
- El directorio incluye las cuentas que solo están en el CRM (prospectos, cuentas que aún no están en Zoho) con el contacto, teléfono y correo que el vendedor ya escribió en la hoja (`src/directorio.js`); lo que se guardó en Spark gana.

## Simulación nocturna (22 dic)
`sh diseno/comparar/noche.sh [semilla inicial] [final] [toques]`: para Dirección, un vendedor y un administrador que también vende (`DATOS=modelo:carlos`), en teléfono y computadora, cada corrida con servidores propios sobre el modelo inventado (nada toca Spark):
- `dia.mjs`: el día de un vendedor a propósito (tres contactos seguidos desde Registrar, doble toque en Guardar, la app dejada con media nota, guardar sin nada, sin señal, corregir un contacto, cerrar un pedido de Dirección).
- `mono.mjs`: toques al azar en lo que un dedo alcanza, texto raro, scroll y atrás; anota errores, pantallas vacías, "undefined", pantallas más anchas que el teléfono y botones que no responden, con una foto de cada falla.
- Resumen en `$OUT/resumen.txt` (por omisión `/tmp/spark-noche`).
