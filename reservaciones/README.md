# Pulso (reservaciones/)

The reservations and sales app, at pulso.dosbuhos.com and apps.dosbuhos.com/reservaciones/ (Hub sign-in). Named Pulso on 23 Nov 2026 (it was "Reservaciones"); it has no "‹ Hub" link.

The week's reservations as a manifest, with the guest behind each one, and Parrot's sales beside them. Phone first,
Spanish UI. Worker `reservaciones`, behind the Hub at `apps.dosbuhos.com/reservaciones/` (short address: `manifest.dosbuhos.com`). No build step.

- **Reservaciones**: ‹ semana › stepper, days stacked. On the current week a **Hoy** panel (covers, expected, arrived,
  past their time and unmarked, next arrival, arrivals by half hour with a "now" line) and **Pendientes** (confirm
  today/tomorrow, no-show history, no table, tables of 6+, prepayments with no reservation, past days left open in
  OpenTable). The week strip splits covers into served, confirmed and to confirm. A row is status rail, hour, party,
  guest, tags (table, prepaid, nth visit, earlier no-shows, channel); it opens a sheet with call / WhatsApp / email,
  lead time, the visit timeline, the prepayment (with card country) and history. Repeat guests match on email or
  phone among the guests kept here. Each day carries its Parrot numbers side by side, never joined to a reservation.
- Look: Archivo (self-hosted, OFL), night-blue bar, teal pulse (EKG) logo; colour carries state (grey done, green confirmed, amber to confirm, red no-show, violet at the table). Installable (`manifest.webmanifest`, icons).
- **Ventas** (Hub roles editor and admin): ‹ › by day, week or month. Net sales, guests, tickets and tips against the
  previous period and the same weekdays a year earlier; sales by day, by hour, by line of business, top products,
  payments by type, twelve weeks of trend. Every chart has its table.
- **Conversaciones** (everyone in Pulso): the team's follow-up inbox for Tito Alba's chats (Chatbase: website,
  Instagram, Messenger). Claude grades each chat 45 minutes after its last message: score 1 to 5, resolved or not, a
  business tag (enoturismo, restaurante, eventos, vino, club, operador, proveedor, prensa, otro), the person's name, what
  they wanted, a summary, problems with suggested fixes, and whether a person should follow up (with priority and what to
  do). **Seguimiento** (`#c/30`) leads with how the period went (good / so-so / bad bar), then tabs Por atender, En
  contacto, Cerradas, tag chips, and one full-width card per person: contact buttons (WhatsApp, email, Meta inbox), a note
  for the team, and status buttons En contacto / Resuelto / No aplica, recorded with who and when. Any conversation can be
  flagged by hand from its sheet. "Mandar listas por WhatsApp" sends each tag's open list to whoever handles it (saved per
  tag by managers). Every share sends a **no-login link per tag** (`/s/<token>` on reservaciones.dos-buhos.workers.dev,
  signed with the Hub secret, good 60 days): the person who handles that tag sees its open conversations with contact,
  what to do and the chat, and marks each one (En contacto / Resuelto / No aplica) with a note and their name. Staff can
  change a conversation's tag from its sheet. **Salud de Tito**
  (`#c/30/tito`): average, share resolved, Qué arreglar, 12 weeks of trend, by tag and by question type.

## The redesign (Dec 2026): live, one screen at a time

The whole app is being rebuilt to the "Híbrido" mock-ups: [the canvas](https://claude.ai/artifact/P6pDRQcdcKEMKS2Z4SBCti)
and [the rollout plan](https://claude.ai/artifact/J9wwXHd1NDUr44UMR4ZhZb). On 15 Dec 2026 Eric dropped the preview and
the frame-by-frame approval ("nobody's using the app, so you can just flip it all") and ruled out sample data in the
live app, so the new app replaced the old one that night. What a screen shows is real or it is not there:

- **`public/index.html` is the new app** and its files are in `public/n/` (`app.js`, `adaptar.js`, `dia.js`,
  `pulso.css`, `fonts/`). Both are **generated**: never edit them. Change `diseno/app/` or `diseno/kit/`, run
  `node diseno/publica.mjs`, raise `CACHE` in `public/sw.js`, commit what it wrote. See `diseno/README.md`.
  Raising `CACHE` is also what tells a page already open that there is a newer version: it loads itself again at
  its next paint (since 16 Dec 2026).
- **Connected to live data: the three Reservas pages.** Día (`#/reservas[/<date>][/mesas][/r/<confirmation>][/resumen]`)
  and Semana (`#/reservas/semana[/<date>]`: the week that holds the date and the one after it) on `/api/semana`; Meses
  (`#/reservas/meses[/<YYYY-MM>]`: one month, from November 2026, the first with guest counts) on `/api/mes`.
  What works and what is still inert is listed in `diseno/README.md` and `diseno/mapa-reservas.md`.
- **A day ahead is an estimate of three things**: what is booked, the people who usually still book for such a day
  from this moment on, and the usual walk-ins of that weekday (`src/pronostico.js`). The pages show the last two as one
  figure, "sin reservar": the people who usually still come and have not booked yet.
- **Connected to live data: Ventas by day, week, month and year** (16 Dec 2026), owners only. `#/ventas` opens the
  latest day with something sold (today once a check closes or is open; on a closed Monday or Tuesday, the Sunday
  before). `#/ventas[/<report>]/<dia|semana|mes|anio>[/<date>]` the period that holds the date, the one in course when
  there is none; the four reports work for every period. A day is compared with the same weekday a week before (and
  its lines with that day), a month with the same days four weeks before, a year with the year before; a month and a
  year in course are compared as far as they go. A day's arrows skip the closed Mondays and Tuesdays. A year's rows are
  its months (`/api/ventas?p=anio` `meses`). The words for each period are rules in `kit/u/v-dice.mjs` (`W`).
  `#/ventas/semana[/<date>]` the week that holds the date, the week in course when there is none. It reads
  `/api/ventas?p=semana` twice, for the week and for the week before it (what is compared by line, product and
  indicator is the difference of the two, taken in `diseno/app/adaptar.js`). A week in course goes through today and is
  compared through yesterday, day for day. A week before Parrot (11 Aug 2026) opens in the app before the redesign.
- **Connected to live data: Ventas, Productos y vino** (16 Dec 2026), the second of the week's reports, on the same
  two answers. `#/ventas/productos[/semana[/<date>]][/piezas][/todos][/vinos]`: the lines of business and their
  categories, the products (the first fourteen, by sales or by pieces, or every one with `/todos`), the wine by label
  (the first eight, or every label with `/vinos`) and what rose and fell against the week before. The computer's page is the approved frame; the phone's has no frame and is
  that page in one column, put together from the parts of the phone's summary. A wine is one row however Parrot
  names it per way of selling it, and a glass or bottle Parrot keeps in another category counts on its label (the
  page says how much that was): `adaptarVentas` in `diseno/app/adaptar.js`, described in `diseno/mapa-ventas.md`.
  For this `/api/ventas` lists every product of the period (it used to stop at 80).
- **Connected to live data: Ventas, Horas and Huéspedes** (16 Dec 2026), the last two of the week's reports.
  `#/ventas/horas[/semana[/<date>]]`: when it sells (day by hour), the day in three parts, hour by hour with its
  checks, and the slack and strong hours as facts (what sales cannot prove, free or missing tables, is not said).
  An hour is the one a check was opened in. `#/ventas/huespedes[/semana[/<date>]]`: who came with and without a
  booking (people, as Reservas counts them, tour visitors included), day by day, the guests who spent the most in
  the last 90 days, and the bookings that did not come. The phone's two pages have no frame; they are the computer's
  pages in one column. Owners only, as all of Ventas.
- **Connected to live data: Reseñas** (16 Dec 2026), for everyone. `#/resenas[/365|/todo][/porresponder|/respondidas]
  [/f/<filtro>][/r/<id>]` is the list (the reviews of the period and the ones still to answer, newest first, with
  the tabs Todas, Por responder and Respondidas and the filters 5 estrellas, 4, 3 o menos, Con comentario, Nombran al
  equipo), the selected review on the right on the computer or as a sheet on the phone; `#/resenas/dicen[/365|/todo]`
  is Qué dicen (ratings, themes, the team, where guests come from, reviews against guests). The period is the phone's
  own list. A reply is written in the card and saved by itself; "Escribir con Claude" or "Otra versión" asks for a
  draft, "Publicar en Google" publishes it (owners; others get "Copiar y abrir Google"), "Ya la respondí" and "No
  requiere respuesta" mark it, "Volver a por responder" undoes that. The search box and the phone's Buscar and Filtrar
  are taken off until they work. The adapter is `adaptarResenas` in `diseno/app/adaptar.js`.
- **Connected to live data: Mensajes, the Bandeja** (16 Dec 2026), for everyone (hosts see no money).
  Its header (Eric's pick B3, 16 Dec): pesos in play and the open count; the period's funnel from `/api/conversaciones`
  `embudo` (leads of the period that needed someone, each counted up to the furthest stage it reached in its status or
  `conv_historial`: llegaron, contactadas, con propuesta, ganadas, with pesos); the open ones by team as one strip whose
  key filters the list; and "Se está enfriando" (pesos with no movement in 5 days). A no-login list gets its own funnel.
  `#/mensajes[/7|/90][/poratender|/encontacto|/cerradas|/resolver][/e/<equipo>][/c/<id>]`: the chats and emails of the
  period in one list with the tabs Todas, Por atender, En contacto and Cerradas, the team chips, Por resolver (late,
  wrote again, not moving), and the conversation on the right (a sheet on the phone) with who has it, its path, the
  transcript and the actions: Responder por WhatsApp with the greeting written, Llamar, the Gmail thread or an email,
  Meta's inbox for Instagram and Messenger, the stage with a few words of what happened (the API requires them),
  Pasar a otra persona and the value. The open ones are in the order they arrived. Equipos and Tito, "Agregar un
  cliente" and search still open the previous screens (`antes#c/<días>/equipos`, `antes#c/<días>/tito`,
  `antes#c/<días>`). `/api/conversaciones` now also gives `semanas` (twelve weeks: what needed the team and what Tito
  closed alone), `resumen.titoSolo` and `resumen.correo.otros`. The adapter is `adaptarConversaciones`.
- **Reservas' day list works its controls** (16 Dec 2026): the tabs Todas, Por llegar, En mesa, Atendidas and
  Canceladas (`/t/<tab>`), the visit-type chips (`/v/<type>`, pressed again lets go; on the phone, Filtrar is the list),
  the phone's folded "Ya atendidas", and Resumen de servicio on the computer, which opens in the panel (its folded
  groups open with their people, 20 Dec 2026). The phone's summary works its buttons (20 Dec 2026, Eric: they did
  nothing): "Mandar al equipo" opens the phone's share sheet with the whole summary as a WhatsApp-style message (bold
  headings, one line per guest; a computer-sized screen opens wa.me with it), and "Imprimir" (and the printer icon at
  the top) prints a clean page with only the summary. Both read the phone's summary page of the day, where every group
  is open (`resumenDelDia` in `diseno/app/app.js`). Search and the
  phone's Lista/Mesas are taken off until they work. Mensajes, after Eric's first look: newest first with an order list,
  dates as Hoy, Ayer or "15 dic" ("Mar 15" read as March), tabs and filters change the list without scrolling to the
  top (Reseñas too), and rows with an "@" in their id (Instagram chats from Chatbase) open: the data hooks are escaped,
  not trimmed.
- **The phone's section bar stays at the bottom of the screen** (16 Dec 2026, Eric: having to scroll to the end to
  change section was slow). The frames draw it at the end of the page; the rules in `diseno/app/index.html` pin it,
  keep room under the page for it, lift it above the iPhone's home bar and hide it while something is being typed.
- **What a returning guest spends, drinks and eats** (17 Dec 2026, Eric: tie the spend to the table, big-spender tags,
  what wines the client had last time). The card says it under "Nos conoce" (each earlier visit with its amount) and in
  "Consumo" (spend per person against the house's, the last visit's wines and dishes, the wines they came back to); tags
  beside the name: Alto consumo (accent colour), Prefiere tinto/blanco/…, Se lleva vino. The list says "alto consumo"
  under the name; Resumen de servicio's "Clientes de casa" (now open on the computer too) lists regulars and big
  spenders first with what they drank last time, and its summary line counts them. Everyone sees the amounts.
- **Not connected yet: the rest of Ventas** (the periods Día,
  Mes and Año: each opens today's Ventas screen on the same dates, `antes#v/<periodo>/<fecha>`; "Comparar con",
  "Descargar" and the product table's "Buscar producto" and "Filtrar" are taken off the page until they work; so is
  the Pagos tab: Eric had "Formas de pago" taken off
  Ventas on 6 Dec 2026, so today's screen has nothing to open for it, and whether the redesign's Pagos page gets
  built is his to say), **Por resolver, Mensajes' Equipos and Tito, CRM.** Their links open
  today's screens, with real data, at `antes#…`. Order to connect them: Equipos and Tito, the rest of Ventas, CRM.
  The number on Mensajes in the bar waits for that section: nothing is shown until the app knows it.
- **`public/antes.html` is the app as it was before the flip**, whole, at `/antes` (its own files, `app.js`, `app.css`,
  `v2.css`, `reservas.js` and the rest, stay at the root of `public/`). Two things changed in it: its logo and its
  Reservas tab lead to the new page (`./#/reservas`), so there is one Reservas; its week of reservations is what the
  new page opens for Por resolver. An old address opened on the new page (`#r/…`,
  `#v/…`, `#c/…`, `#e/…`) is passed on to it, so links already shared keep working. The description above this
  section is that app's.
- `diseno/` holds the reference frames, the kit that drew them, the new app's source and the comparisons.

## Where the data comes from

Nothing is synced twice. The Growth Terminal already keeps everything in its D1 database `growth`; this app reads it
(binding `GROWTH`, SELECT only) and writes only its own small database:

| Data | Table (database) | Kept fresh by |
|---|---|---|
| OpenTable reservations (through Klaviyo) | `ot_reservations` (growth) | growth, every 5 min from 09:00 to 20:00 San Miguel time, every 30 min the rest of the day |
| Parrot checks, items, payments | `pos_orders`, `pos_items`, `pos_payments` (growth) | growth, every 15 min |
| Old point of sale, daily totals to Aug 2026 | `pos_daily_history` (growth) | loaded once |
| Stripe prepayments of OpenTable experiences | `stripe_payments` (growth) | growth, every 15 min |
| Guest name, phone, email per reservation | `guests` (reservaciones) | this app, every 5 min |
| The guest's request, the host's visit notes, the occasion | `guests` (reservaciones) | this app, every 15 min (`src/registros.js`) |
| Team inboxes' sent mail (headers only): reservaciones@, eventos@ (also Luis's), marketing@, and Melanie, Carlos (ventas@), José Luis, Michael, Eric | marks `conversaciones` "En contacto" with a history line | this app, every quarter hour, each inbox with its own place (`src/correo.js`) |
| Instagram and Messenger (Meta app "Pulso Dos Buhos", 1826880298526073, Bodega portfolio) | `meta_mensajes` (who wrote each reply: `app`), one card per person in `conversaciones` (id `mt:<plataforma>:<id>`, `meta_persona`), `meta_sync` | Meta's webhook, live, plus a read of Meta's latest conversations every quarter hour (`src/meta.js`) |
| bodega.dosbuhos@gmail.com, full read | `conversaciones` (canal `correo`), `cuentas_correo` | this app, hourly (`src/bodega.js`) |

**Guests.** Growth Terminal deliberately holds no guest identities. This app gets them from Klaviyo through the growth
Worker's `KlaviyoGuests` entrypoint (binding `GUESTS`; growth holds the key and hands over only the confirmation number,
the reserved time and the booker's name, email and phone). `src/huespedes.js` reads what is new on the cron, and at most
every three minutes when the manifest finds a reservation without a guest. Guests are kept for good (Eric, Dec 2026:
a returning guest must be recognised months later; the old 90-day purge is gone), and so are conversations with their
contact. Names are stored and shown tidy (`src/texto.js`: "maggie bolin" → "Maggie Bolin"); notes get spacing and
capitals fixed on the way out. Everyone the Hub lets in sees names and contact details.

**Requests, notes and occasions.** The events only exist for guests with a Klaviyo profile and never carried what the
guest asked for. Klaviyo's Reservation records do, for every booking: `src/registros.js` walks them on the quarter-hour
cron through the same entrypoint (`records()`), and writes each booking's request, the host's visit notes and the
occasion into `guests`, plus the phone or email when no event brought one. A booking that is not a walk-in always gets
a row, even an empty one, so "OpenTable has no phone for this guest" is known and not just missing. The record is the
booking as it stands (a request the guest removes goes away), except for bookings that came from a Guest Center import
(`gc-`), whose imported notes an empty record never erases. Names never come from the records: they have none, so a
phone booking taken without a name stays "Huésped sin nombre" until someone types it in OpenTable. The walk remembers
its place in `guest_sync` (row `__registros__`).

**No phone on file.** A booking still unconfirmed whose guest has no phone cannot be confirmed by WhatsApp, nor called
when the table sits empty (2 to 13 Dec 2026: 5 of 23 such bookings did not show up, against 4 of 48 with a phone). The
day's "Por resolver" lists them once per day (rule `sintel` in `public/reservas.js`), each card carries "Sin teléfono",
and its sheet opens that day in OpenTable. Groups of 6 or more booked beyond the week on screen, up to 60 days ahead,
come from the server (`sinTelefono` in `/api/semana`) as one item. Only bookings whose guest data has arrived count; the
flag clears when the phone reaches OpenTable or the booking is confirmed there.

**Bodega inbox.** The winery's old Gmail is read in full (scope `gmail.readonly`) after a one-time Google sign-in that an
admin starts from `GET /api/correo/bodega` (it returns the link; Google returns to `/auth/gmail`, which checks the signed
state and that the account is bodega.dosbuhos@gmail.com). The refresh token is kept AES-GCM encrypted with a key derived
from the Hub secret. Each hour new primary-inbox threads (first run: last 30 days) become conversations `gm:<threadId>`;
Claude sorts them (business or not, tag, who, what they want, does someone need to answer, priority). A thread whose last
message is ours is marked "En contacto"; a new message from the person reopens it. Mail is not counted in Tito's grades.
Non-business mail is deleted after 120 days. If Google withdraws the permission, the error shows and the sign-in is redone.

**Reseñas.** Public reviews (Google first; TripAdvisor and OpenTable later) in `resenas`, read by Claude like the chats:
themes with tone and a short quote, staff named (matched to the `personal` roster, editable by managers), where the
guest came from only when the review says so, occasion, who they came with, and for reviews without a reply a suggested
reply in our voice. Until Google opens the Business Profile API, reviews come in through `/importar/resenas` (a
30-minute signed token from `GET /api/resenas/token`; the first load was read from Google Maps in an admin's browser on
2026-12-05: 514 reviews, dates approximate). `src/gbp.js` is ready for the API: sign-in at `GET /api/resenas/google`
(scope business.manage, redirect `/auth/google-negocio`, same OAuth client as the bodega inbox), hourly sync with exact
dates, and `POST /api/resena/publicar` to post a reply. The API is connected and syncing (all 517 reviews have exact
dates). A review written in another language than the account's comes from Google with its translation; `textoOriginal`
keeps what the author wrote. Until 16 Dec 2026 the shape "(Translated by Google) … (Original) …" lost the whole text, so
no review in Spanish had text (244 had been read before from the Maps copy and kept stale themes); the next sync brings
the texts back and Claude reads them again. A review whose text is gone loses what was read in it. Local dev seeds
made-up reviews and conversations (`scripts/seed-resenas.mjs`).

**Scheduled runs.** Every 5 minutes: the guests of new reservations. Every 15 minutes (:04, :19, :34, :49): requests,
notes and occasions, and grading of waiting chats. By quarter hour: :04 Chatbase, the team inboxes' sent mail and the
Business Profile; :34 and :49 up to 30 reviews. The bodega@ inbox is read every quarter hour, so a reply sent from it
shows as Contactado within 15 minutes; Claude only sorts threads the guest wrote in, not our own replies. The Reservas screen reads again every two
minutes while it is open on the current week between 9:00 and 20:00 (any other time or screen, every five).

## What the screen is honest about

- Missing data reads "sin dato", never 0. A day with no checks that was being recorded is a real zero ("sin servicio").
- Parrot's guest count is what the server types, and a split bill copies the table's count onto every part (16 Dec
  2026: one group split into six checks of "7 guests" made the day read 75 people instead of about 40). Every count of
  people in Pulso reads it through `src/comensales.js`: three or more dine-in checks opened within 10 minutes with the
  same count (3 or more), each under $150 a head, are one table and count once. A single check with an odd count is left
  as typed. Growth Terminal still reads Parrot's raw count.
- Walk-ins are counted per day ("sin reservar"), never listed as reservations.
- Seated, by Parrot (18 Dec 2026). OpenTable's feed through Klaviyo says nothing when a host seats a table: the record
  changes only when it is edited or closed, so a seated party read "Sin marcar" and the card said to call them. Today's
  bookings not marked arrived or seated now take their Parrot check (`llegadasParrot` in `src/cuentas.js`): the check
  already tied to them at their table, or else an unclaimed check of that day opened from 45 minutes before their time
  to two hours after, for their head count give or take one, at any table, the closest in time. The row then reads
  "En mesa, cuenta abierta a las 12:23, en Parrot" (`parrot: 'abierta'` from `/api/semana`, the table is the check's),
  or "Atendida, pagó en Parrot" when every check of it is paid (`'pagada'`). Parrot is read every 15 minutes. With no
  check, "Sin marcar" is amber, not red, and its card says to look in OpenTable before calling.
- "Reservaciones de OpenTable, actualizadas hace…" is growth's last good read of Klaviyo (`connections.conn_klaviyo`),
  not the last time a row changed: a quiet hour still reads as fresh.
- OpenTable was connected to Klaviyo on 2026-11-22 (`FEED_DESDE`). A reservation booked before that for a later date is
  absent until OpenTable sends another event for it, so for 60 days the days ahead carry a notice.
- Tour or restaurant is not in the feed. Prepaid experiences are **estimated** from Stripe (`src/experiencias.js`): a
  prepayment belongs to the only reservation at its hour, or to the one whose party size fits the amount at the usual
  price per person; otherwise it is listed on its own under the day. Always labelled "estimación".
- Sales definitions are Growth Terminal's (`growth/src/read/sales.ts`): net is finished checks without IVA after
  discounts; guests are customers on dine-in checks, trusted from 2026-11-04; a year earlier is 364 days back, without
  the "Eventos" category. Lines of business come from Parrot's item categories (`lineaDe` in `src/ventas.js`).

## Programas (17 Dec 2026)

A fifth section, `#/programas[/YYYY-MM]`: what Dos Búhos runs each month to bring people in, and whether it works.
- A program (table `programas`, migrations 0018 and 0019) has what it is for (objetivos: llenar el mes, temporada baja,
  días flojos, presencia de marca, vender vino, comunidad), a goal in people (and in pesos, owners only), a budget, a
  price per person, the estimate it started with, and one number from what the house records: units of its Parrot item,
  the weekday's people in OpenTable, or the checks closed at its discount % (the VIP San Miguel card). Each is against
  the same dates a year before. A standing program's goal is per month; a promotion's covers its dates.
- States: activo (corriendo, por empezar), pausado, terminado, idea (the team's or Claude's), descartado (hidden; a
  discarded experience is remembered for its month).
- **The band, V9** (18 Dec 2026, Eric: see the slow spots and make sure a program is in place on the dates that need
  it). The month tabs (twelve, from this month) say only the month, on the phone too. Under the title, one line on the
  month: late ("Va tarde: había que anunciar antes del 11 dic", red once the day to announce by is gone with the month
  under half), the day to announce it by (AVISO, 21 days before the month starts; amber within a month), its season and
  slow days. Then four figures: guests (this month: who came plus who is booked, against the same month a year before
  or its average; a month ahead: booked against what is usually booked by now; a month gone: who came), the programs'
  places against their goal, their sales and budget (owners only), and the programs running with the ideas to review.
  Then the month day by day (`src/calendario.js`, `calendario` in `/api/programas`): one card per open day with one
  number, the people that day (who came, from the points of sale, on the days gone; who is booked in OpenTable, walk-ins
  aside, from today), against a usual day plus the year's growth goal (`CRECER`, 15%; Eric, 18 Dec 2026: grow a little
  every year; a day gone: that weekday's average guests of the last six months; a day ahead: what is usually already
  booked at this distance, `pronostico`). Capacity (`CAPACIDAD`): the restaurant's 180 seats in OpenTable (Salón 56,
  Mezquite 48, Pirul 26, Arcos 20, Patio 16, Bar 14; Picnic, Degustación, Recorrido and Petanque are for experiences)
  over about 1.5 seatings, 270 a day; from 85% of it a day is "casi lleno" (a light card: do not promote it), and the
  guests figure says what share of the month's room it holds. A quarter under is amber, "va atrás"; a quarter over
  and 3 more, green, "va adelante" (`estadoRitmo`; never "atrás" when a usual day holds under 4 by then). Nochebuena, Navidad, Fin de año and Año
  nuevo are named and not judged. Each card shows the programs that run that day (the active ones tied to weekdays or
  to that one date; the every-day ones stay in the list) by the letters the list puts before each program (from its
  name: Catas Contrapunto, CC). Under it, the days ahead that are behind with no program, and a link to the month's
  ideas. The list opens on Programados.
- **The day cards and the day, V10** (18 Dec 2026, Eric: the phone's card everywhere, "abbreviations on desktop too").
  One card on the phone and the computer: a strip with the date, coloured by how the day goes (amber behind, green
  ahead, grey on pace, light when nearly full, a darker grey for a holiday or a closed day, which also get a dashed
  edge); the number in the same spot on every card, or "Cerrado"; at the bottom, a holiday's name and the programs'
  letters. Closed (`cerrado`): an open weekday gone by, before yesterday, with nothing in the points of sale, or
  Navidad and Año nuevo with nothing booked (no sales on either in 2024 or 2025). A day gone with paid checks but no
  trustworthy guest count is not closed: it is "sin conteo" (`sinConteo`). Parrot kept 1 person per check from 10 Aug
  to 3 Nov 2026 (COMENSALES_DESDE), so those days show "–", and their summary gives the checks paid and the people
  who came with an OpenTable booking instead. A month with no counted days says "Sin conteo" in its figures, with the
  month's checks and booked guests; a month partly counted compares its counted days with the same share of a usual
  month (Eric, 18 Dec 2026: "October is broken"; before, every day said "Cerrado" and the month "0, -100%").
  Then (Eric: "October and old months are still broken") such a day with restaurant checks is estimated (`estimado`,
  shown "≈"): its dine-in checks times the people per check Parrot counts that weekday since 4 Nov (`personasPorCuenta`,
  split checks once, the last 16 weeks, held between 1 and 6), never under the people booked. It is judged and
  coloured like any day; the month reads "≈ N vinieron, estimado" against its usual month, and the day's summary shows
  the sum (checks × people per check). Tapping a day opens its summary, on
  the right of the calendar on a computer (today's, or the month's first day ahead, until another is picked) and in a
  sheet on a phone: booked or came against its goal, a bar against the 270 that fit with the day's goal marked (a day
  ahead: what a usual such day ends with, `suelen`, plus 15%, `metaDia`), the bookings by time with the prepaid
  experiences of each time (`GET /api/programa/dia`, `src/programa-dia.js`: counts only, no names or money), walk-ins
  and no-shows once served, its programs, and for a day behind with none, the ideas that fit its weekday. "Abrir el día
  en Reservas" goes to the day page; "Ver las ideas" opens the Ideas tab and scrolls down to the list. On a computer the
  calendar and the day share one grid, so the day's box starts on the cards' first row; above it, "El día" with arrows to
  the day before and after (under 1024 px the day goes under the calendar).
- **What the kitchen can take care of, V10** (`src/capacidad.js`, migration 0025 `capacidad`; Eric: capacity is the
  kitchen's, not the barn's tables). The month is drawn against the kitchen's estimate, not the 270 the seats would give:
  150 people a day (about 52 dishes an hour with four experienced cooks and a dishwasher of its own, 0.9 dishes a guest,
  39% of a busy day arriving in its busiest hour), "casi lleno" from 85%. An asterisk by the number (the day's summary,
  the legend) opens how it was estimated, step by step, with the figures; "Revisar con Claude" (not hosts) reads the
  latest ten weeks of Parrot and OpenTable (`datosCocina`: dishes per guest, busiest hours and days, the busiest hour's
  share) and keeps a new version only with a usable number (`POST /api/programa/capacidad`).
- **The list's filters, V10** (Eric: special dates, by month, "your sorting design kind of falls flat"). On a computer,
  a bar of menus over the list: Mes (this month, "Todo el año" or another month), Fecha especial (Reyes, San Valentín,
  Semana Santa, Día de las Madres, Día del Padre, Vendimia, Fiestas de San Miguel, Día de Muertos, Navidad, Año Nuevo:
  by the name or by its own dates), Tipo (experiencia, promoción, fecha especial, siembra), Qué necesita, Esfuerzo,
  Para qué, and Ordenar (recomendado, lo que puede traer, lo que empieza primero, menos esfuerzo, nombre); each option
  says how many it leaves. What is on shows as chips with their ×. On a phone, one full-width "Filtrar y ordenar"
  button opens a sheet with the same sections and "Mostrar N". Filters stay while moving between months and tabs.
  "Todo el año" reads `GET /api/programas/anio` (`programasAnio`): programs and ideas not over, and the catalog's
  experiences of this month and the next eleven, each once with the months it fits, grouped month by month.
- **Recorridos y catas** (18 Dec 2026, `src/recorridos.js`, `GET /api/recorridos?p=semana|mes|anio&d=`, owners only;
  page `diseno/app/recorridos.js` at `#/ventas/recorridos[/periodo[/fecha]]`, a tab after Huéspedes on a computer and a
  row of "Ver más" on a phone). It counts who came on a tour or to a tasting from what was paid, not from the booking
  diary.
  - Parrot's items from 10 Aug 2026: `Tour…` are tours; `Degustación N vinos`, `Primer Vuelo`, `Selección de la
    Enóloga` and `Cata …` are tastings; picnic, pairing and petanque are "otras". A ticket is a person, and a picnic
    for two is two.
  - The prepayments: OpenTable's in Stripe, by experience and visit day, and Rezdy's (19 Dec 2026: its order export
    gives each booking's visit day and people; `src/historia-datos.js`). Many are rung again in Parrot as
    "Transferencia" or at $0, so each prepayment is matched on its day and kind (`casarPrepagos`): to a check paid ahead
    for about its amount (6%), then to a group's transfer for about the sum of several, then to one with its number of
    people. Matched, it is counted once; unmatched, it is added (Stripe's as amount ÷ price per person, Rezdy's by its
    people). A prepaid picnic or maridaje never rung goes to the restaurant side of the day in two (`cocinaFaltan`).

  The page shows:
  - The period against the period before.
  - Day by day, or month by month for a year.
  - How they paid: at the winery, prepaid, or a transfer with no prepayment (groups).
  - People a day by weekday, and people by hour.
  - The days OpenTable's REC tables (since 18 Nov) are 4 or more off what was paid.
- **The day in two** (19 Dec 2026, `src/partido.js`; Eric: "two numbers next to each other... tourism on one side and
  restaurant on the other", "back and forwards the same way... apples to apples"; the canvas
  https://claude.ai/artifact/6kBaXTUMngxyFTzzwcL7oZ, approved). Days gone: who came on each side; days ahead: who is
  booked on each side. Each day's box (version C2, 19 Dec 2026, canvas https://claude.ai/artifact/3QZZsG5LFTeTw4tKn5NGNj;
  Eric: the arrows got lost and the bars were too dense): the restaurant is the big number, in the colour of how far it is
  from its goal; recorridos y catas go under it in a pill with a glass, filled with theirs (`fichaT`); then the programs'
  letters and a private event; a holiday or a day with a tie-in is a pink strip across the bottom. Every box is the same
  height (`ALTO_DIA`, sized for three programs, an event and a holiday: "I don't think they should grow"). «≈» before a
  number marks it estimated. The column heads carry each weekday's goals the same way (restaurant, then glass and tours).
  Dressed as a desk calendar's page (option 3 of «C2 pulido» on the same canvas): square boxes, the date in Bodoni on a
  darker band across the top, today's band filled in paper.
  - Restaurante is what the kitchen cooks for: its tables (a table with only tours or tastings left out), the maridaje
    menu and the picnics (Eric: "picnics and maridaje count as restaurant for sure"). `restaurantePorDia` in
    `src/mes.js` is this side everywhere (goals, Meses). Only this side is held against the kitchen's capacity
    ("casi lleno"); before, every booking was, tour groups included.
  - Recorridos y catas: tours and tastings (`src/recorridos.js`). Petanque is on neither side.
  - Ahead, each OpenTable booking is classed by its table (REC… a tour, PIC… a picnic) or the prepayment it carries
    (tied by the moment it was booked, then by the hour, as in `src/manifiesto.js`); a prepayment with no booking counts
    on its own, and Rezdy's last visits (to 27 Dec) are added. The goal ahead on each side is what is usually booked on
    that side by now (`pronostico` with `clase`, the last six weeks' bookings classed the same way), plus 15%.
  - Goals gone: the restaurant's is the weekday average of the last six months' counted days (as before); the tours'
    the weekday average of Parrot's days in the last six months (the average, Eric: "the average for tours is fine").
  - Before Parrot (to 9 Aug 2026), `src/historia-datos.js`, built by `scripts/historia_partida.py` from what Eric gave
    (Wansoft is gone and so is access to it): from 1 Jan 2024 to 2 May 2026 Wansoft's "Ventas Por Hora" reports give
    each day's items, so a day's tours and tastings are the units Wansoft rang plus Rezdy's prepaid visits that day it
    did not ring (judged by the share of the day's prepaid money its transfers, PayPal and cortesías cover, never more
    than the units); "≈" only when there are such. They add up to the yearly reports (3,818 in 2024, 3,185 in 2025).
    For Sep 2022 to 2023 and 3 May to 9 Aug 2026 there are only yearly totals: Rezdy's prepaid visits that day plus the
    period's walk-ins spread over its days by Wansoft's to-go checks (they track walk-in tours, r = 0.73 on Parrot's
    days), "≈". The restaurant before Parrot is Wansoft's seated guests (its picnics cannot be told apart).
  - The header's first two figures are the two sides: this month, who came plus who is booked and the days gone
    against their goals; a month ahead, booked against the goal by now; a month gone, against the month's goals.
  - The day's summary shows both sides with their goal, how far each is, and what each is made of (recorrido · cata;
    mesas · menú maridaje · picnic), and the kitchen's bar for the restaurant only.
- **Days with a tie-in** (18 Dec 2026, `senalado` in `src/calendario.js`). Eric: February showed none, "it should
  show those important days on the calendar". Reyes, Candelaria, San Valentín, Semana Santa and Pascua, Día del Niño,
  1 de mayo, Día de las Madres, Día del Padre, the Grito and Independencia, San Miguel Arcángel, Todos Santos and Día
  de Muertos, Thanksgiving, Guadalupe, and the Sunday of each long weekend ("Puente"). Unlike the four holidays they are
  service days, so their pace is still compared. On a card they show, like the holidays, as a sparkle and the name in
  rose (`ROSA`). The band lists "Días señalados sin programa", and the day's summary says "sin programa todavía".
- **The colours, version A** (Eric, 18 Dec 2026: "Gray seems worse than yellow"; three versions on a canvas, he
  picked A). A day's strip says how far it is from its goal (`nivel`, from `nivelDe` in `src/calendario.js`):
  red-coral "lejos de la meta: empújalo" (under three quarters, when the goal is 4 people or more), amber "cerca"
  (under the goal), green "llegó a la meta" (from the goal), deeper green with an arrow "muy arriba" (a quarter over
  and 3 people more), light "casi lleno" for the kitchen. Grey is now only a day with no goal to judge (a tiny or
  missing forecast). On days ahead the strip says "va atrás", "va cerca", "en la meta" or "va adelante"; a day gone,
  "lejos de", "cerca de", "llegó a" or "muy arriba de la meta". `estado` (atras/adelante) still counts the band's "N
  días van atrás". The legend names each colour.

- **Kitchen's brief and texts on ideas** (18 Dec 2026, migration 0027).
  - A meal (`culinario`: it needs the kitchen, or its words say a dinner, a menu, a pairing…) gets "Para cocina": the
    creative brief for Lalo. It covers the menu idea in the carta's style with its wines, the price and what is left for
    food (30%), the date, suppliers, what to avoid, the kitchen's dates and questions. It is written from `COCINA`, the
    house kitchen guide.
  - Marketing's brief, the image prompt and the kitchen's brief can be written on a catalog idea before it is
    programmed. They are kept in `textos_ideas` by key and month, and carried into the program when it is programmed.
- **A program's own dates** (18 Dec 2026, migration 0026 `fechas`, `leerFechas` in `src/plan.js`). Some programs are
  neither weekly nor one run: the Círculo meets once a month, November to April, and it was drawn as weekly.
  `[{ id, fecha, mes, hora, que }]`; a gathering whose day is not set yet has only its month. A program with dates is
  on the calendar on those days only (`corrEn`); its card lists them and "Cuándo" names the next (`proxima`). The form
  has a "Fechas propias" list. The Círculo's dates came from Michael's "Notas del Viñedo" (Kit until November, Klaviyo
  since):
  - Garden Party, 23 Oct, 5 pm.
  - Vinos Entre Amigos, 27 Nov, 3:30 pm.
  - Una Navidad Entre Búhos (the posada), 23 Dec, 3:30 pm.
  - January to April, month only: blending workshop, chocolate, regional producers, sunset picnic.

  The Buholais launch (11 Dec) was open to all, so it is not on the list.
- **What a program needs, its launch plan and its assets, V10** (`src/plan.js`, migration 0024: `recursos`, `esfuerzo`,
  `pasos`, `assets`, JSON). Qué necesita: sommelier (Ángel), cocina y menú, equipo y capacitación, diseño de la
  experiencia, un espacio de la bodega, descuento o regalo, aliados, otro, each with a detail; esfuerzo fácil, medio o
  pide trabajo. Catalog experiences get both from their own words (`recursosDe`, `esfuerzoDe`) unless they say it
  (`rec`, `esf`); Claude's proposals answer them too. The launch plan is worked back from the start (a dated
  experience's day, else the program's first): decide and tell the partners, assets ready, set up Parrot, OpenTable and
  Klaviyo, its own "N semanas antes" steps, the start, and a week later the measure (`planSugerido`). Each step has
  days before the start, who, and what, so moving the start moves the plan. Suggested until a step is ticked or the
  program is saved, then kept. The card folds the plan and the assets ("Plan de lanzamiento, 1 de 9 hechos"; Eric:
  collapsible so the card stays short) with a line on what comes next or what is late; steps and assets are ticked
  there (`POST /api/programa/paso`, `/api/programa/asset`), and Claude writes each asset's copy for its channel
  (`POST /api/programa/escribir {que: 'asset'}`). "Configurar para poder medirlo" lists the Parrot product, the
  OpenTable experience, Klaviyo and what Pulso counts. The form edits all of it: rows for what it needs, the steps
  and the assets, added and taken out in place. "Esta semana" (a tab) gathers every program's steps due in the next
  seven days and those overdue (a program already started drops its undone preparation). Four sommelier-led ideas for
  Ángel are in the catalog: Cata a ciegas con Ángel, Cena maridaje: Ángel y Lalo, La copa del sommelier, Vino 101.
  The year-in-twelve-columns strip, guests by month, the average by weekday and the eight-week pace it replaced are gone
  (`contexto.agenda` still gives the day to announce by; `src/ritmo.js` keeps `estadoRitmo`). Ideas for a month ahead
  say when to start them ("Empezar ya", "Empezar el 11 ene"), and a program's card says "Empezar a más tardar": the
  earliest timed step of its plan (below), or three weeks before when the plan has none.
- **Proponer con Claude opens a window** (17 Dec 2026, Eric: nothing should land on its own). The team picks an aim and
  may write what it is after; `POST /api/programa/proponer` returns three experiences without saving them (Claude
  answers through a tool, so there is no text to parse; Opus first, the house model when it fails or answers nothing,
  with the reason in the log); the team marks the ones it wants and `POST /api/programa/ideas` keeps them as ideas of the
  month. Claude is told what is booked for that month and its day to announce by, and that at least one of the three
  has to be done with a partner; each comes with who with and its plan.
- **Con quién y cómo se da a conocer** (17 Dec 2026, Eric: going it alone with Facebook ads and Klaviyo hits a wall;
  guest chefs, hotels like Rosewood, co-branders, creators; promotion is where he is weakest). Every program has
  `aliados` (who it is done with) and `difusion` (its plan, one timed step per line: "6 semanas antes: …"), migration
  0021; 0022 gave them to the three programs that were running. Every experience of the catalog carries both
  (`src/difusion.js`), all in one order: the partner's audience first (a collaboration post on both accounts, part of
  the seats sold by the partner), then those who sell months ahead (hotel concierges and agencies, 10%), free press and
  listings (Atención San Miguel and Que Pasa, Insiders' News, MND Local San Miguel), invited creators with a code of
  their own, Círculo members 48 hours early, and paid ads and Klaviyo only to push what already sells. Partners named
  are candidates, none agreed. Eight experiences are built around a partner and carry a tag on their row ("Con chef
  invitado", "Con hoteles", "Con agencias"...) and rank up in their month: Cocina invitada (a guest chef with Lalo, once
  a month), La tarde del viñedo (hotel guests, sold by concierges), Día de creadores, Comida de escritores (San Miguel
  Writers' Conference, 11 Feb 2027), Jazz en la bodega (the November festival), Mesa de productores, Mañana de agentes
  and Dos Búhos de visita (a dinner at a partner restaurant). The last three bring no paying guests that day
  (`siembra`): their estimate is 0 and says what they bring instead. A dated experience shows up in the month its plan
  starts, and a program made from it counts its start from its date. The card shows both under "La experiencia", the
  form edits them, and the marketing brief Claude writes starts from them.
- **Promotions strategy** (18 Dec 2026, from Eric's write-up: manage the calendar like a hotel, measure promotions by
  what they add, never discount what fills on its own):
  - The booking pace of each day is now in the band's month day by day (above).
  - A program has weekdays (`dias`, several; `dia_semana` keeps one), hours (`hora_desde`, `hora_hasta`), its code at
    the register (`codigo`), the cost of serving a guest (`costo`), what it gives per guest when it is not a %
    (`regalo`) and a reward for booking ahead (`anticipacion_min`); migration 0023, which also gave Contrapunto a
    calendar of themes published ahead.
  - **En su horario**: guests a day in its hours and weekdays while it runs, against the eight weeks before it started,
    and the whole day too (a slot that grows while the day drops is flagged). Parrot's dine-in checks, opening hour.
  - **Para que se pague** (`equilibrio`): the extra guests a day a discount or gift needs, (guests already coming ×
    what it gives + budget per day) ÷ (price − what it gives − cost), and what it brings so far. Suggestions that give
    get it from the last eight weeks of their hours. Pesos only for owners.
  - **Avisos** (`avisosDe`): a gift on weekdays that usually fill (85% of the busiest; not for morning slots or booking
    rewards), and gifts that overlap in dates, weekdays and hours ("no se suman").
  - **Reserva con tiempo**: a running program with `anticipacion_min` marks each booking made that far ahead in its
    days and hours (`src/anticipadas.js`), shown as a chip on the reservation's card.
  - Catalog: La mesa de la enóloga (prepaid, dates 60 days ahead), Reserva con tiempo, Cata madrugadora, La primera
    copa, Aperitivo entre viñedos (alternate weeks), Regala Dos Búhos and Que no falten las burbujas (year-end wine,
    counted in purchases). La visita de las once is now the morning experience, all year, with a path without alcohol.
    Parrot does not pass the discount's name: a % is counted by its share of the check, a gift by its $0 item.
- **A lighter January** (18 Dec 2026, Eric: people come back spent and doing dry January): Taller de mocktails con verjus
  (with our mixologist), Barra cero (verjus drinks and a pairing without alcohol), Corre el viñedo (5 km and breakfast,
  with a runners' club), Mañana de propósitos (yoga, a coach, a light lunch), Menú Raíz (Wednesday to Friday) and Media
  copa (75 ml pours and a flight of three).
- The month's experiences come from `src/catalogo.js`: concepts written for the estate (a ritual, a place, an hour,
  something to take home), each with cupo, sessions, the share it usually fills, price and budget, so the page can
  estimate people and pesos. Dated ones start as far ahead as their plan says. They are ranked for the month by its context
  (`contexto` in `src/programas.js`): low season (the month's usual guests under 92% of an average month, from both
  points of sale) and slow weekdays (under 60% of the busiest), and those built around a partner come first.
- Each program has a marketing brief and an AI-image prompt that Claude writes (editable, Copiar).
- Hosts read, never edit, and see no money or prices. The page is drawn in `diseno/app/programas.js` with the kit's own
  classes (no canvas frame); its link is added to every Secciones bar by `conProgramas` in `app.js`. A row opens its card
  in the panel on a computer and as a sheet on a phone; Terminar and Descartar ask for a second tap.

The date pickers (Elegir otra fecha, and the dates of a program) are the house's own calendar, `diseno/app/calendario.js`:
under the button on a computer, a sheet on a phone, weeks from Monday, Mondays and Tuesdays quiet, and on the day page
the people booked each day (from `/api/mes`).

### Imagen con IA: Lechuza (18 Dec 2026)

"Imagen con IA" writes in Lechuza, the image system for Dos Búhos promotions (`src/lechuza.js`; the system doc is
https://claude.ai/artifact/Mh3su94tfjB4GGar1VLSdJ). Claude returns the team's notes (direction, the idea, the photo
to attach, the packshot for Canva, headline ES/EN, detail line), the line `—— Pegar en ChatGPT ——`, then an English
prompt in eleven blocks (task, source, style, layout zone by zone, pieces, light, camera, palette, finish, never,
check). `armarImagen` swaps the photo and packshot keys for their real hola.dosbuhos.com addresses (an unknown key is
flagged, never linked); "Copiar prompt" copies only what follows the line, so the headline never reaches ChatGPT;
"Abrir la foto para adjuntar" opens the photo. "Otra versión" sends the version already written and asks for another
direction. The photo index (`FOTOS`) and the packshots (`PACKSHOTS`) live in `src/lechuza.js`; add a photo there when
the card app's library gets a better one.
The image is built with one trick from a bag of nine (Sombra, Escala, Anatomía, Grabado, Collage de gabinete, Bodegón,
Lámina, Sustitución, Foto real con un solo cambio). `trucosDelMes` reads the trick of every other image text of the
month (programs and ideas) and asks Claude for a different one, so the month doesn't become one trick.

## Routes

`GET|POST /meta/webhook`: Meta's check and its messages; no Hub login, every POST must carry the app secret's signature.
`POST /api/meta/traer` (managers): reads Meta's latest Instagram and Messenger conversations now and builds the cards.
`GET /api/meta/salud` (managers): whether the three Meta secrets are set, whether the Page token is valid and which
permissions it carries, for which Page and Instagram account (asked of Meta with the app token; no token is ever
returned), and counts of what the webhook has kept.
`POST /api/conversacion/enviar-meta {id, texto}` (also under `/s/<token>/api/`): replies by Instagram or Messenger when the
conversation is tied to its person and the guest wrote in the last 24 hours; moves it to Contactado. Hosts can't send.
Emails Pulso sends are text plus HTML (20 Dec 2026): in the HTML an OpenTable address reads "Book here" / "Reservar
aquí" and the menu "See the menu" / "Ver el menú", in the reply's language, with every parameter kept behind it
(`htmlConLigas` in `src/ligas.js`); "Copiar" puts the same rich text on the clipboard for a paste into Gmail.
Claude's drafts (`SISTEMA_RESPUESTA`, `borradorConversacion`) are told the lead's stage (a first answer, or a follow-up
to someone we answered who went quiet, with the days) and the season (`temporada`): every draft ends in one next step,
offers to make the booking for them, and carries one warm, true sentence about the place at this time of year.
Drafts and Tito work from the same thing (Eric, 20 Dec 2026): besides asking Tito for the facts, each draft gets Tito's
own instructions from Chatbase (`instruccionesTito`), so who handles what, contacts and policies match what Tito says.
Groups of 10 or fewer are never sent to events, and no draft offers transport or packages we don't have. To change a
fact or a rule, change it in Tito (Chatbase), not in the prompt.
An Instagram or Messenger card always shows "Enviar por Instagram/Messenger" and "Copiar y abrir Instagram/Messenger"
(Eric, 20 Dec 2026). Past Meta's 24 hours, or on a chat from before the connection, the send button is grey and the note
under it says why; the team can still answer in the Instagram app or Meta's inbox at any time.
Anything sent from Pulso (email or Meta) joins the conversation's thread at once, counts as the latest touch (so the card
stops saying "Escribió de nuevo") and goes in the history with who sent it (`anotarEnvio` in `src/enviar.js`).

| Route | What |
|---|---|
| `GET /api/semana?d=YYYY-MM-DD` | The week that day falls in (Monday to Sunday): days, reservations, guests, estimates, day sales for those who may see them. Each reservation carries `perfil` (the returning guest's spend, wines and dishes, `src/perfiles.js`), `historial.antes` with each earlier visit's amount and `cuenta` (this visit's check), for everyone; the answer's `consumo` is the house's spend per person. Each day also carries `normal: { total, muestras }`, a usual day of that weekday (everyone who came, averaged over the counted days of the last three months), or null. A day ahead carries `pronostico`: `sinReservar` (usual walk-ins of that weekday), `porReservar` (the people who usually still book for such a day from this moment on) and `suelenReservar` (the people who usually come with a booking), averaged over the last six of that weekday (`src/pronostico.js`) |
| `GET /api/ventas?p=dia\|semana\|mes\|anio&d=YYYY-MM-DD` | Sales of that period (`src/ventas.js`). Each day of `serie` also carries `comparable` (its sales without private events, what a year back is compared with), `clima` (`{ codigo, max, servicio }`, for the last month, else null; `servicio` is the sky during service hours as a weather code, `cieloDeServicio` in `src/clima.js`) and `vinieron` (who came, with and without a booking, as the Reservas pages count them). `productos` is every product of the period, heaviest in sales first (up to 500; `productosTotal` says how many there are): the Productos y vino page orders them by pieces too and puts the wine by label together from them. 403 for the Hub role viewer |
| `GET /api/mes?m=YYYY-MM` | One month in detail for the redesign's Meses page: its days in whole weeks (who came, booked, who usually still books (`porReservar`) and who usually walks in (`sinReservar`), a usual day), twelve months of restaurant guests with the same month a year earlier, `contraAnio` (the month's served days beside the same weekdays 52 weeks before, only the pairs where both have a count), the weeks ahead with what is usually booked by now (`usual`), a usual day by the hour, how people come and how far ahead they book. `primero` is the first month with counts and `anterior` is null there. Counts only: no names, no money, every role (`src/mes.js`) |
| `POST /api/sincronizar` | Read guests from Klaviyo now (admins) |
| `GET /api/conversaciones?dias=7\|30\|90` | Graded conversations of that period, follow-up list, tags (everyone) |
| `GET /api/conversacion?id=...` | One conversation with its transcript and grade |
| `POST /api/conversacion/atendida` | `{id, si}`: follow-up done (or undone); older call |
| `POST /api/conversacion/estado` | `{id, estado, nota}`: pendiente, contactado, resuelto, descartado or '' (everyone) |
| `POST /api/responsable` | `{area, nombre, telefono}`: who gets each tag's list by WhatsApp (editor, admin) |
| `POST /api/conversaciones/sincronizar` | Read and grade now (admins) |
| `POST /api/conversaciones/correo` | Check the team inboxes' sent mail now (admins) |
| `GET /api/correo/bodega` | bodega@ connection status and its Google sign-in link (admins) |
| `POST /api/correo/bodega` | Read the bodega@ inbox now (admins) |
| `GET /auth/gmail` | Google's return from the bodega@ sign-in (no Hub login; signed state) |
| `GET /s/<token>` | No-login follow-up list for a filter (tag, channel, priority; signed link), with the same three tabs and update form as Pulso |
| `POST /api/conversacion/estado` | Pipeline stage: pendiente → contactado, propuesta → ganada, resuelto, perdida, descartado. Moving needs a short note; every change is kept in `conv_historial` |
| `POST /api/conversacion/prioridad`, `/api/conversacion/tipo` | Priority (alta/media/baja) and type (venta/reserva/servicio/proveedor); the grader never overwrites a person's choice |
| `GET /api/conversaciones/liga` | The no-login link to exactly the filtered list on screen |
| `GET /s/<token>` | The no-login list link (a team, a person or a tag) in Pulso's new page: `public/index.html` with `window.PULSO_LISTA`, set to the Mensajes page of that list only (no other section, no team chips), asking once "¿Quién eres?" on the phone. Its data and changes go through `/s/<token>/api/...` (`src/lista-publica.js` `listaApp`), which answer only inside the link's filter and need the name picked; Claude's reply and sending by email work there too. The page before: `/s/<token>/antes` |
| `POST /api/conversacion/enviar` | `{id, texto}`: sends the reply by email from bodega@ (inside the guest's Gmail thread when it came by email; a new email to a chat's contact otherwise) and moves a first reply to Contactado (`src/enviar.js`). Needs bodega@ connected with the send permission (`cuentas_correo.alcance`, migration 0016); hosts cannot send |
| `POST /api/respuesta/leer`, `GET /api/respuesta` | Response-time review (admins): reads an inbox's Gmail metadata a page at a time (who, to whom, when; addresses hashed in `resp_*`, migration 0015), then how fast email inquiries were answered by month, inbox and who answered (`src/respuesta.js`) |
| `POST /api/conversacion/borrador` | `{id}`: Claude writes a reply from what Tito knows (asked through Chatbase) and the public links in `src/ligas.js`; `{id, texto}`: a person's edit. Kept in `conversaciones.borrador` (migration 0014) |
| `POST /api/conversacion/valor`, `/api/conversacion/nueva` | A person's deal value (the estimator then leaves it alone); a client added by hand |
| `GET /api/clientes?r=` | Guests as groups: card country, booking window, party size, no-shows, spend (managers; screen in progress) |
| `GET /api/resenas?r=90\|365\|todo` | Reviews: rating over time, themes, staff, origins, reply queue (everyone) |
| `POST /api/resena/estado` | `{id, estado: ''\|respondida\|ignorar, nota?, borrador?}` |
| `POST /api/resena/borrador` | `{id, tono?}`: another suggested reply |
| `POST /api/resena/publicar` | `{id, texto}`: publish on Google (editor, admin; needs the API) |
| `POST /api/personal` | `{nombre, rol, alias, activo}`: staff roster for reviews (editor, admin) |
| `POST /api/resenas/analizar` | Read pending reviews now (admins) |
| `GET/POST /api/resenas/google` | Business Profile status and sign-in link / sync now (admins) |
| `GET /api/resenas/token` | 30-minute import token (admins) |
| `POST /importar/resenas?t=` | Import reviews (signed token; CORS for google.com) |
| `/` | The new app (`public/index.html`, files in `public/n/`) |
| `/antes` | The app before the 15 Dec 2026 flip (`public/antes.html`); `/antes/` and `/antes.html` redirect to it |
| anything else | Static files in `public/` (no data in them) |

The API answers only requests signed by the Hub (`X-DB-User` + signature, `src/hub-auth.js`), with `cache-control: no-store`.
Roles: Hub role **viewer** sees the manifest with guests; **editor** and **admin** (and Hub admins, and `ADMIN_EMAILS`)
also see sales.

## Bindings

- `DB`: D1 `reservaciones` (migrations in `migrations/`; apply to the remote database and record in `d1_migrations`).
- `GROWTH`: D1 `growth`, read-only use. Its migrations stay in `growth/`.
- `GUESTS`: service binding to `growth`, entrypoint `KlaviyoGuests`. The growth Worker has to be deployed first.
- `HUB_SESSION_SECRET`, `CHATBASE_API_KEY`, `ANTHROPIC_API_KEY`, `GMAIL_SA_KEY` (service account, team inboxes' headers), `GMAIL_OAUTH_SECRET` (OAuth client "Pulso - correo Bodega"), `OPENAI_API_KEY` (key "pulso-flyers": the flyers' pictures): account Secrets Store.
- Vars: `CHATBASE_AGENT_ID` (Tito Alba), `AI_MODEL` (grader, default `claude-sonnet-5-5`), `CORREO_BUZONES`, `GMAIL_OAUTH_CLIENT`, `FLYER_APROBAR` (who approves flyers besides admins: Diana). Optional overrides for flyers: `FLYER_MODEL`, `FLYER_EFFORT`, `FLYER_EFFORT_IDEA`, `FLYER_IMAGE_MODEL`. `PULSO_ORIGEN`: this Worker's own public address, where the headless browser draws flyers.
- Cron: every 5 minutes (guests); the quarter-hour runs (:04, :19, :34, :49) do the rest. The :04 run also reads
  Chatbase's export endpoint (the only one that returns widget, Instagram and Messenger chats); every quarter-hour run
  grades up to 25 waiting conversations, newest first. Transcripts and contacts are cleared after 120 days.
- Secrets on the Worker itself (Meta, `src/meta.js`): `META_APP_SECRET` (App settings → Basic), `META_VERIFY_TOKEN` (any long random text, also typed in the app's webhook settings), `META_PAGE_TOKEN` (the Page's token from the app's Messenger/Instagram settings). Optional var `META_HUMAN_AGENT=1` once Meta grants the human-agent permission (7 days to reply instead of 24 hours). Without them the webhook refuses everything and the card keeps "Copiar y abrir".
  Meta app setup (20 Dec 2026): use case "Messenger from Meta". Messenger API Settings: webhook to `/meta/webhook`, the Page
  subscribed to messages, message_echoes, messaging_postbacks and standby. Instagram settings: the same callback, fields
  messages, messaging_postbacks and standby, the Page granted Instagram messaging. Instagram goes through the Page token on
  graph.facebook.com, no Instagram Login. While the app is in Development only people with a role on it reach the webhook,
  so it must be Live; App Review and business verification are not needed for our own Page. Tito (Chatbase) keeps
  answering: no conversation routing is set, so every connected app gets every message and any of them can reply.
  Cards (20 Dec 2026, Eric: answer Instagram and Messenger from Pulso): every person who writes gets one card,
  `mt:<plataforma>:<id>`, built from Meta's own messages (theirs, Tito's replies as Tito, the team's from Pulso or Meta's
  inbox as Dos Búhos; `armarHilos`). It is graded after 15 quiet minutes (Tito's chats wait 45), assigned and valued like
  any chat, and stays out of Tito's report card. A Tito chat tied to the same person joins it (`unida_a`), and its status,
  owner, note and history carry over while nobody has worked the card. A card closed as done or set aside opens again
  when the person writes after it was closed. Names come from Meta's user profile (Instagram name or @user, Facebook
  first and last name) when the grade found none. `traerMeta` reads the last week of conversations every quarter hour:
  the webhook's backstop, deduplicated by message id (and same words within 5 s).

## Local

```
npm install
printf 'ENVIRONMENT=dev\nDEV_USER=you@example.com\nDEV_ROLE=admin\n' > .dev.vars   # or DEV_ROLE=viewer for a host
npm run dev        # loads made-up data into the local databases (scripts/seed-local.mjs), then wrangler dev
npm test           # node --test; the growth schema comes from ../growth/migrations
```

In local dev `?hoy=2026-11-21` before the `#` pretends it is that day. The guest read needs the growth Worker, so
locally it reports that it is missing; the seed provides made-up guests instead.

## Guest Center import (by hand, now and then)

Since 14 Dec 2026 nothing depends on this import: growth reads every booking, walk-ins and phone bookings without
contact included, from Klaviyo's Reservation records, and this app reads their requests and notes (above). The scheduled
import is off. What only a Guest Center export still tells is whether an online booking came through OpenTable's network
or our own site (`ot_reservations.booking_source`, for the "Red de OpenTable contra su sitio" card in Ventas), the name
of a guest booked by phone with no contact, and bookings made before 22 Nov 2026 that nobody has touched since (they
have no record in Klaviyo). The importer treats a booking known through its record (`ko-`) as already stored: it only
adds its `booking_source`, and writes guests for `gc-` rows alone.

The Klaviyo events miss bookings OpenTable never passes on (mostly phone and in-house), future bookings made before
22 Nov 2026, and walk-ins. `scripts/importar-guestcenter.mjs` takes Guest Center's reservations export (Reporting →
Reservations, all statuses, with the Created / Canceled / No-show / Seated / Finished / Last Updated columns) and the
current rows (`FILAS_SQL` in the script), matches them by visit date and creation minute, and writes SQL with the
sync's own upsert. Missing rows get a stable `gc-` id; walk-ins are stored with origin `walk-in` and shown here only as
a per-day count. When the feed first brings a `gc-` reservation under its real number (same visit date and time, party size and
creation minute), the sync deletes the copy (growth `klaviyo-reservations.ts`); the importer deletes a copy only when
its export no longer accounts for it. Bookings entered in the same minute keep their own rows. A `gc-` row is tied to
its Klaviyo record when one exists (`kv_ref`), so the records keep it current from then on.

Weather: each day carries Open-Meteo's forecast (past days: what it was), no key, cached an hour (`src/clima.js`).
`codigo` is the day's own weather code, which is the worst of its 24 hours; `servicio` (since 16 Dec 2026) is the sky
during service hours, 11:00 to 18:00 (`cieloDeServicio`: rain when it rains two of those hours or more, else the sky
most of them have). The redesign's pages name a day by `servicio`: by `codigo`, a clear day with fog at dawn read
"niebla".
To-dos offer "Confirmar por WhatsApp" with the message written in the guest's language (guessed from the phone).
Signals (birthday, anniversary, allergy or diet, baby, mobility, dog, shade) are read from the occasion, the guest's
request and the visit note. Managers see "Contacto capturado": walk-ins and phone bookings with a phone or email.

Checks and visits (`src/cuentas.js`): OpenTable and Parrot are not connected, but share table names, so a dine-in
check is matched to the visit seated at its table shortly before (30 minutes before to the end of the visit, closest
first, same head count preferred). Managers get spend per person by how guests booked (growth's
`ot_reservations.booking_source`, from Guest Center's "Fuente"), network versus website seated guests (to check
OpenTable's invoice), head counts that differ by 2+, checks with no visit (walk-ins nobody logged) and the best guests
of the last 90 days. The importer writes `booking_source` for every booking in the export.

Guest profiles (`src/perfiles.js`, 17 Dec 2026): for a returning guest (matched by email or phone, as the visit count),
the earlier visits since Parrot's first day (12 Aug 2026) are matched to their checks the same way, and the checks'
lines say what they drank and ate. Each booking of the week gets `perfil`: visits with a check, spend and spend per
person (without IVA), `alto` when that is in the top tenth of the house's dine-in checks per person over the last 90 days
(from 2026-11-04, when head counts are right; the answer's `consumo` carries the house's figure), the style they drink
(six in ten glasses, a bottle as five), bottles taken home, the wines they came back to, and the last visit with a
check: amount, wines (glass, bottle, to take home), dishes and experiences. `historial.antes` lists the last six
earlier bookings with what each spent, and `cuenta` this visit's check. Everyone on the team sees these amounts (Eric,
17 Dec 2026); the checks no visit took (`sinRegistro`) and the day's sales stay with those who see Ventas. Parrot's
spellings of the house's wines map to one name each (`VINOS`); a wine not on that list shows under its own name, without
a style. Growth's migration 0017 indexes `pos_items(order_uuid)` for this read. Limits: a guest who never booked, or
paid at another table, has no profile; several checks at one table count as one visit.

Forecast (`src/pronostico.js`): days ahead show booked guests plus the usual walk-ins of that weekday (Parrot dine-in
guests minus seated reserved guests, last six of that weekday) and the same weekday a year ago. Each day can switch to
"Mesas": a timeline by table (double bookings in red, walk-ins grey). Offline: `sw.js` serves the last copy of the app
and each screen when the network fails, and the page says how old it is.

Klaviyo never had these bookings, so it has no names for them. The importer also writes `huespedes-NN.sql` for this
app's database (`DB`): the guest name, phone, visit notes (migration 0002), occasion and request (0003) of every
`gc-` reservation, new or already stored; a walk-in gets one only when the host typed a real name or a phone. Notes show in the row (one line) and in full on the reservation sheet; a note
saying "no cobrar aquí" adds a "Pagado en Rezdy" / "No cobrar" tag. Apply the growth files first, then these.


## Flyers (19 Dec 2026)

Eric: make the flyers "just like if we're using this chat", so nobody generates garbage. From a program's card,
"Hacer el flyer" opens the studio (`diseno/app/flyer.js` with its files in `diseno/app/flyer/`, published to `public/n/` by `diseno/publica.mjs`); `src/flyer.js` runs the same method that made the January ads
(`lechuza/PLAYBOOK.md`, with the graded examples in `lechuza/lotes`):

1. **Idea** (`POST /api/flyer/nuevo`): Claude Opus 5.5 at `xhigh` (not `max`: on the first live run max thought for 10.5
   minutes, used all 64k tokens and wrote nothing) reads the program (its dates with
   their real weekday, price, hours: `fichaFlyer` in `src/programas.js`), the tricks already used that month, the grades
   Eric and Diana gave earlier flyers, and the sheet of the fifteen January ads, and writes the idea, the headline, the
   copy and the image prompt. A prompt missing part of the recipe (`faltaReceta`) goes back once to be rewritten.
2. **Picture** (`/imagen`): OpenAI `gpt-image-2.6-sunburst`, 1088 × 1360, high quality, JPEG. A real estate photo is
   edited instead when the direction asks for one (Enfoque 2). Pictures are kept as base64 in D1 (`flyer_imagenes`).
3. **Layout** (`/maquetar`): Claude (xhigh) looks at the picture, fixes it once if it is wrong (an exact "change only X"
   edit, `/editar`), and places the type, the closing block and the logo: the layout is data the studio draws.
4. **Check** (`/revisar`): the studio draws the flyer with the Lechuza fonts and sends it back with the measured boxes;
   Claude checks it like the playbook's section 6 and corrects the layout (two rounds at most).

**In the background (20 Dec 2026).** Eric: "would it be better for it to generate and then it appears somewhere when it's
done?" `POST /api/flyer/hacer` (and `/cambiar`) answer at once and start a Cloudflare Workflow (`src/flyer-flujo.js`,
binding `FLYER_FLUJO`, workflow `pulso-flyer`) that runs the four steps above with nobody's window open; each step is
saved as it ends and retried once after a passing failure (not after "no credit" or "out of tokens"). For the check, the
job draws the flyer in Cloudflare's headless browser (binding `BROWSER`, `src/flyer-pintar.js`) with the studio's own
renderer at `PULSO_ORIGEN/n/flyer/pintar.html`. Where the job is lives in `flyers.trabajo` / `trabajo_error` / `listo`
(migration 0030); the studio reads it every 5 s while open, the program's card says "El flyer se está haciendo…", and a
red dot on Programas (`/api/avisos` → `programas`) tells its author, and Eric and Diana, when it is ready. "Seguir" on a
stopped flyer skips the steps already done. A full flyer takes about 15 minutes at xhigh. `src/entrada.js` is the
Worker's entry (the Worker plus the Workflow class), so the tests can still load `src/worker.js`. The older step routes
(`/nuevo`, `/imagen`, `/maquetar`, `/editar`, `/revisar`) still answer as streams of JSON lines but the studio no longer
calls them. The
team edits the words in place (saved with `/guardar`), asks for changes in plain Spanish (`/cambiar`: Claude turns it
into an image edit or a layout change), goes back to any earlier picture (`/version`) and downloads the 4:5 and Stories
sizes. Eric or Diana approve with a grade and a note (`/aprobar`), and the next flyers read them. Tables `flyers`,
`flyer_imagenes`, `flyer_finales` (migration 0029). The playbook text is generated into `src/lechuza-saber.js`
(`node scripts/lechuza-saber.mjs`; a test fails while it is stale).

### The ads made in the chat (20 Dec 2026)

Eric asked for the ads made in the chat, good and bad, to be loaded into the app. `POST /api/flyer/archivo` (admins)
imported 19 of them under their January ideas (plus the Candelaria tests under Candelaria), every picture as a version
and his verdict in the notes; `instancia` is `archivo:<clave>`, so a second run skips them. Their type is drawn into
the picture and the layout is empty, so the studio shows "Hecho en el chat": no "Pedir un cambio", no "Seguir", only the
4:5 download (`delChat` in `publico`). The source files (`public/flyer-archivo/`, manifest and 55 JPEGs) were removed
after the import; to run it again, restore that folder from commit 1d68e98. A second batch (commit 8c83470) added the
four vermouth ads from their typeset originals (`/home/claude/lechuza/tipo/*-tipo.jpg` at the time), Rosca's
yellow-capsule version (cut from Eric's own screenshot, the only copy left), and moved the fountain and collage tests
to December's vermouth idea; `{ clave, reemplazar: true }` redoes an imported ad only while nobody has touched it.

## Lechuza pictures on request (24 Dec 2026)

So Claude can make Lechuza pictures through the OpenAI API without a browser: Claude writes a prompt into
`lechuza_encargos` with the D1 tool (`base` = an earlier request's id, to edit that picture instead), and every cron run
(five minutes) makes the oldest waiting one with the flyer maker's model and `OPENAI_API_KEY` (`src/encargos.js`),
keeping the base64 JPEG in parts in `lechuza_encargo_partes`. Claude reads the parts back in order and joins them. One
picture per run; a request stuck over 20 minutes is marked `error`. Nothing in the app shows these.

## Private events on the calendar (18 Dec 2026)

Eric: "Jan 3rd we have a confirmed event for 62 people. Add it. It's a birthday party." Until Michael's events calendar
syncs (roadmap below), a private event is typed in from a day's summary: "Agregar evento privado" (what it is,
people, time if known; not hosts). Table `eventos_privados` (migration 0028), `src/eventos.js`, routes
`POST /api/programa/evento` and `/api/programa/evento/quitar` (Quitar asks twice). Counts and a few words only: no
client name or contact.

- The day card carries a lavender chip, "Evento privado · 62" ("Evento 62" on the phone), apart from every status
  colour; the legend adds "evento privado" when the month has one.
- The summary lists each event ("Cumpleaños · 62 personas · hora por confirmar") and, for a day ahead, how many the
  kitchen takes care of with the bookings.
- A day with an event shows even on a closed weekday. A day ahead with one is not pushed ("va atrás" is off there:
  the event makes the day); with the event it can still read "casi lleno".
- The first one, typed in by Claude at Eric's request: 3 Jan 2027, Cumpleaños, 62 personas.

## Roadmap: Programas

- **Private events from Michael's calendar** (Eric, 18 Dec 2026). The day cards show the private events on Michael's shared
  events calendar, on a line of their own colour: "Evento privado · 90 PAX · 15:00". The day's summary lists them, so a
  day that isn't filling up has its reason in view. The calendar lives in an app on Michael's own workers.dev account,
  so a service binding can't reach it.
  - The ask to Michael: give that Worker read access in two forms. One is an MCP server, so Claude can read it in chat.
    The other is a JSON endpoint behind a bearer token, for Pulso. Each event needs: date, start and end time, guests
    (PAX), kind (privado, boda, empresa, Club), status (confirmado or tentativo) and space.
  - Pulso keeps the token as `EVENTOS_TOKEN` (Worker → Settings → Variables and Secrets). It reads the endpoint when the
    calendar is drawn, cached for 10 minutes.
  - Velada (`cotizador/`) has an `events` table, but it was empty on 18 Dec 2026, so it can't stand in yet.

## Abrir CRM (20 Dec 2026)

Mensajes → Equipos bridges to each person's CRM, their follow-up list (the no-login link they open from WhatsApp, kept
in `ligas_personas`; whoever has the link can work it, and Eric is fine with the team seeing each other's). An "Abrir CRM"
button at the top lists every person and every team; each person's row in "Quién tiene qué" has "Abrir su CRM"
(`conCRM` in `diseno/app/app.js`; the links come in `/api/conversaciones` as `ligasP` for managers and `ligasEq`).

## Ventas: prepayments are income of the visit day, and Parrot gaps (20 Dec 2026)

What was paid ahead online (OpenTable in Stripe; Rezdy before it) counts as income of the day of the visit, in every
period, comparison and chart of Ventas and beside each day of Reservas (Eric: "Prepayments for stuff that happens that
day should appear as income"), and the same figures reach Growth Terminal and Atalaya (Eric: "Prepayments should apply
everywhere. All systems including growth terminal should be the same"). One function decides how much,
`prepagosPorDia` in `src/recorridos.js`:
- From Parrot's first day (10 Aug 2026), Recorridos' matching (`diasRecorridos` → `sinParrot`): a prepayment re-rung in
  Parrot as a transfer for about its amount is already in a check and counts once; one rung at $0, or never rung, adds
  its money. In Ventas each one joins the item and category Parrot rings the same visit as, people included, never a
  category of its own (Eric: "don't make it a category"): the tour as "Tour con Degustación de 4 Vinos" (Enoturismo),
  the tasting as "Degustación 4 vinos" and the five-course menu as "Maridaje" (Degustaciones), the picnic as "Picnic
  por Persona" (Picnics), petanque as "Servicio de Petanque" (Enoturismo); `PROD` in `src/recorridos.js`. Each day's
  rounding goes to its biggest item, so the lines add up to the figure. Before Parrot there are no items or lines:
  those prepayments sit in the figure with Wansoft's sales.
- Before it, `PREPAGO_ANTES` in `src/historia-datos.js` (built by `scripts/historia_partida.py`): each day's Rezdy money
  beyond what Wansoft's transfers and PayPal that day cover, which is what Wansoft never held. Transfers for other
  things (a group paying ahead) also count as cover, so last year's figure is, if anything, a little low.

The money goes in without IVA into both the figure and "comparable", so a year back is compared prepaid with prepaid;
the ticket per check stays Parrot's alone. Under the figure: "Incluye $X de visitas prepagadas en línea."

Growth Terminal reads the same numbers through `PrepagosRead` (`src/prepagos-rpc.js`, exported from `src/entrada.js`,
bound in growth as `PULSO`): its Parrot sync copies them every 15 minutes into growth's `prepaid_daily`, which its sales
series, yesterday's sales, the ticker and the year-back comparison add, and which Atalaya adds to the restaurant's sales.

When OpenTable has tables seated for over an hour and Parrot has no check from that time (`hueco` in `/api/ventas`),
the header says so and asks to check the terminal, instead of "Día sin ventas". Once Parrot has checks, it is a gap
only if they also hold fewer people than OpenTable seated: on 20 Dec 2026 the first check was at 13:28 and a walk-in
had sat at 12:09, but by the evening the checks held 56 people against 46 seated, so nothing was missing (the guests
sat before ordering) and the warning had made a normal day look short.

## Messages as people read them (20 Dec 2026)

A card's conversation shows each message the way it was written (`limpiarMensaje` in `diseno/app/adaptar.js`): its own
paragraphs and line breaks, an email's hard line wraps joined again, and no forward header block, "Asunto:" line or
phone and legal footers. Above each bubble: when it was sent and, for email, the sender's address (`f` and `d` in each
transcript message, kept by `src/bodega.js` and `src/meta.js` from now on). An internal forward that only repeats the
guest's email shows as one line ("Reenvió al equipo el correo de …"). Links read as short labels ("Reservar en
OpenTable", "Ver el menú", a site's name) with the whole address behind them. Nothing is cut mid-word.

## Programas: search and running dates (20 Dec 2026)

A search box above the filters hides, as you type, the programs and ideas whose name, description or dates don't
match (accents ignored); it survives a repaint. A suggestion that already started reads "En curso, quedan N días"
(then "Ya pasó"), never a negative countdown.

## Phone audit (20 Dec 2026)

Eric asked for every phone screen to be checked. `SOLO=MOV VER=1 node diseno/comparar/flujo.mjs` opens 22 phone screens
and sheets (Reservas day, booking, service summary, closed day, week, months; Ventas day, week, month, products, hours,
guests, tours; Reseñas list, review, Qué dicen; Mensajes inbox, conversation, Equipos, Tito; Programas month and a day)
at 360 and 390 wide and measures: nothing wider than the screen outside a box meant to scroll sideways, no button text
spilling out, taps of at least 40 px, no text under 10.5 px. It also runs as section MOV of the whole flow test, so a
screen that breaks on a phone fails the tests. Fixed in that pass: Mensajes → Equipos and Tito had no phone drawing (they
now wear the phone's bar and tabs, one column, tables as one block per row: `vistaTel` in `diseno/app/app.js`);
Programas' "Cerrado" spilled out of its box under 390 wide; its smallest labels went from 9.5 to 10.5 px; taps under
40 px (Mensajes' team chips, the period arrow, the stage list, "¿De dónde sale el 150?") were made bigger.

## Roadmap (Mensajes as the online channel's light CRM)

- **Events WhatsApp Business into the pipeline.** Connect the events number to the WhatsApp Cloud API with coexistence (the
  team keeps using the Business app on the phone); a webhook brings each chat into `conversaciones` as canal `whatsapp`,
  graded and valued like email, with replies from the app marking it contacted. Needs Meta Business verification first.
- **Winery WhatsApp** the same way, once the phone is found and the number is connected (Tito answers there too).
- **Wine sales to Spark.** A conversation tagged Vino mayoreo moves to Spark (restaurant buyers' CRM) as a lead, keeping
  its history, so Carlos and José Luis work it there.
- **Events pipeline beyond the web.** Luis and Melanie already add their own clients by hand (Pulso or their link); next is
  a weekly pipeline summary for Eric by stage and value.

## Mensajes (Dec 2026)

Four pages under one header (`public/mensajes.js`, plus the team list and Tito's page in `public/app.js`):
- **Bandeja** (`#c/30`): what just arrived. Pulso gives each new conversation an owner as it lands (the team member
  already working it, else whoever knows the person, else the team's first line: Eventos → Luis, Vino y mayoreo →
  José Luis, Reservas, visits and press → Diana; `EQUIPOS` in `src/conversaciones.js`). When someone on the team already
  answered (the reply went out from their address), it moves to that person on its own. For the rest, the card says who
  Pulso suggests; Diana keeps or changes the person and taps **Asignar**, or **Ya se atendió** to close it saying who
  took care of it (or "Nadie: no aplica"); a duplicate can be joined to the same person's other conversation
  (`POST /api/conversacion/ruta`, acciones persona, atendida, unir). Nothing is discarded in one tap.
- **Equipos** (`#c/30/equipos`): per team, who is waiting for a first reply, the oldest, the money in play, a
  WhatsApp reminder and the team's no-login link; a team opens its pipeline (`#c/30/eq/eventos`).
- **Todas** (`#c/30/todas`): every conversation, searchable; by default the ones that need a person on top in red
  (unanswered first, oldest first), then the rest by day; "Por fecha" shows everything by day.
- **Tito** (`#c/30/tito`): how the chatbot answers and why it didn't resolve.
Every card shows who has it on its own row, its label above the field; a tap on a name assigns it (logged, with undo).
**The red dot** (19 Dec 2026, Eric: important leads nobody answered): Mensajes in the section bar (and the app's icon
where the phone allows it) shows a pulsing red dot when an important lead arrived since that person last opened Mensajes:
Claude graded it high priority or it is worth $10,000 or more, and nobody has written back yet or the person wrote again
after our last step (`src/avisos.js`). Opening Mensajes puts it away until the next one (`avisos_visto`, migration 0029).
Managers only. `GET /api/avisos`, `POST /api/avisos/visto`.
Open conversations stay on every list however old they are. A day without a first reply
is late. Team links: `/s/todo~~~~<team>.<exp>.<sig>`.

## Big figures fit the screen (20 Dec 2026)

A header number wider than its box (a year's sales on a phone: "$10,296,353") shrinks until it fits, instead of running
off the screen (`ajustarCifras` in `diseno/app/app.js`, for the kit's `heroe-n`, `hero-n` and `van-n`; it runs after
every render, on resize and once the fonts load). The phone audit (`SOLO=MOV` in `diseno/comparar/flujo.mjs`) now
includes Ventas → Año with a year-sized total. The Parrot-gap warning shows on the day only, not on week, month or year.

## Luis's KPIs: "Mi mes" (21 Dec 2026)

Eric: "an online KPI tracker for Luis so that he doesn't submit it manually". One page, `public/mes.html` (`mes.js`, `mes.css`,
hand-written, not generated), scored by `src/kpis.js`:

- **The events app (22 Dec 2026, Eric: "build that Spark functionality in here").** `/eventos/` is now five places with one
  bar (`public/ev-nav.js`): **Inicio**, **Buzón**, **Prospectos** (`/eventos/prospectos/`, the list; `/eventos/equipo/` the
  team's), **Mi mes** and **Recursos**, plus Tareas (`#/tareas`) and, for the bosses, the Monday review (`#/lunes`).
  Screens: `public/eventos.html|css|js`. Data and rules: `src/buzon-eventos.js`, tables `ev_preguntas` and `ev_tareas`
  (migration 0043), routes `GET /api/ev`, `/api/ev/cuenta`, `/api/ev/lunes?s=` and `POST /api/ev/{visto, pregunta,
  pregunta/quitar, responder, decidir, tarea, tarea/hecha|pide|fecha|responder|reabrir|quitar}`.
  - Pulso writes the questions: a lead with no first reply in 24 h or no movement in 5 days (the biggest first, five open at
    a time), one with no contact, a won one with no amount, a sale that looks like an old one, an odd visit, a cancellation
    without its reason, and a visit's next step a week later. Lines still in doubt from before Pulso only once Eric shows
    him the history. A question closes by itself when its fact goes away. The :04 run writes them too.
  - An answer about a lead is a movement on its card, signed by him. One that moves sales, points or the history waits for
    Eric (`decide`; `KPI_APROBAR`). Melanie asks, answers and gives tasks; she does not decide on sales.
  - Two business days to answer, counted from 4 January 2027 at the earliest (`ARRANQUE`). No email goes to Luis yet.
- **Signed in only (22 Dec 2026).** Luis's list and month open at `apps.dosbuhos.com/eventos/` (the whole events team's list
  at `/eventos/equipo/`), an app of its own in the Hub (`hub/migrations/0028_eventos.sql`) served by this Worker when the
  Hub sends `X-DB-App: eventos` (`appDeEventos`). It shows events leads and nothing else of Pulso. Luis signs in as
  eventos@ (`EVENTOS_LUIS`) and works his month; Eric (`KPI_APROBAR`) approves it; Melanie works the leads and only reads
  the month. Changes carry the signed-in name. An old `/s/<token>` link that would show events leads redirects there and
  its data answers 410; the other teams' links are unchanged.
- **Luis** opens it from his list (`/eventos/mes`, button "Ver mi mes"). Only a link that is exactly his list
  opens it: a team link or another person's goes back to the list.
- **Eric** opens it at `/reservaciones/mes` (Mensajes → Equipos → "Mes de Luis", which says when a month waits for him).
  Only the addresses in `KPI_APROBAR`; other admins get nothing.
- **Scoring: Anexo B of his contract** (July 2026). Sales 55 % ($160,000 = 100 points, cap 140, nothing under $40,000), leads and
  quotes 13 % (10 and 8, averaged), visits 11 % (4), replies within 24 h 9 %, report and CRM 8 % (half the report on time, half
  two days with movement a week), conduct 4 %. Wine sold directly from $15,000: +5. Incidents: −10 each, up to −20.
  Levels 96 / 80 / 64. A report turned in late is worth half (as his April report was scored).
- **A sale** is a quote he prepared confirmed in Velada (`_calc.baseComision`: before IVA, no tip), or a deal marked Ganada in
  his CRM whose value a person set (÷ 1.16). The same client in both counts once. A value that is only Claude's estimate
  waits as "Falta el monto". Eric can take a sale out or add one while he reviews.
- Small sales that skip Velada and the CRM (private tours, proposals) he logs himself; one whose client already counts does not add.
  **Restaurant tables count for now, flagged "Por revisar"** (Eric, 22 Dec 2026: revisit). Wine only feeds the bonus. A sale counts
  once, the month it closes: payments collected later never do (his old report added installments).
- **One deal, one sale**: "Registrar una venta" asks new or already on file, and checks the client against every closed deal of any month
  (`tratosDe`: Velada, CRM, his own log, and `kpi_tratos`, the deals from before Pulso, loaded only in D1). Same client: refused. A shared
  name: he confirms it is someone else and it is marked. A payment has no way in; an extra on a sold event counts, marked.
- "Reglas: qué cuenta y qué no" on the page is the rule book he reads (`reglas()` in mes.js): change it with the scoring.
- Turning it in asks what he needs from Eric and next month's plan. A visit needs the person he talked to.
- **Cancellations** (`kpi_cancelaciones`, 22 Dec 2026). The sale's month still open: the sale drops out. Approved: that month stays, and the
  amount comes off the sales score of the month of the cancellation, never below zero; the commission on that month's new sales is not
  touched. Velada (Cancelada) and CRM (Perdida) ones are noticed by `cancelacionesDe`, dated from their history; the rest are marked by hand.
  He can't turn in the report while one has no reason. Eric can waive the deduction ("No restar"). An event that only got smaller after its
  month was approved is not handled.
- **A visit is outreach** (22 Dec 2026): with someone who may buy or who can send clients (`CLASES.visita`), and it carries a next step.
  Coordinating an event already sold can't be saved. A second visit to the same place in the month, "Otro aliado" and a client who already
  bought count but are marked "Por revisar"; Eric can say "No cuenta".
- **Historial** (`/mes#historial`, `kpi_historial` + `kpi_historial_lineas`, 22 Dec 2026): April to November 2026 rebuilt from his sheet and
  reports, loaded only in D1. Never scored. Eric settles the doubtful lines; Luis sees it only once Eric taps "Mostrárselo a Luis".
- He logs only visits, small sales and wine sales (`kpi_registros`). Eric's approval keeps a copy of the month (`kpi_meses.foto`), so later
  changes in the CRM or Velada do not move it; "Reabrir" brings it back to live data.
- December 2026 is a trial month; January 2027 is the first that counts (`DESDE`, `OFICIAL`).
- Velada's dates come from `quote_hitos`, written by triggers in the cotizador database (its migration 0007).
- Commission steps are copied from Velada's `luisTramos`: change both.

## Programas: what the guests bought (20 Dec 2026)

A program sold under a Parrot name (`producto`) shows, for owners only, "Lo que compraron" in its sheet (`compras` in
`src/programas.js`, `comprasH` in `diseno/app/programas.js`; Eric: "track the total purchases ... wine purchases count
towards that program's numbers"): every check that rang the program, everything on it, split into the program, wine
(Vinos por Botella, Vinos por Copa, Vino para llevar, Tienda, Wine Library) and the rest; per person; and each check
with its time, table and how it was paid. The same party's other checks count toward the program too: the same table
within three hours (split bills, another round). Parrot's API gives no card digits (checked 20 Dec 2026: a Parrot Pay
payment carries amount, tip, type, order and store, nothing of the card), so a separate purchase at the shop cannot be
tied yet; if Parrot adds them, `pos_payments.card_last4` (growth) turns on the same-card link and "Crédito •• 4821". The card's line and "Venta de los programas" in the month's header use that total. Staff without
Ventas see only the counts.

## Posting a flyer to Facebook and Instagram (20 Dec 2026)

An approved flyer's sheet has "Publicar en Facebook e Instagram" (`diseno/app/publicar.js`, mounted by `flyer.js` in a
`[data-publicar]` slot; server `src/publicar.js`; Eric: "post it to Facebook and Instagram directly through the app"):
managers only; choose Facebook, Instagram or both; the caption is written by the person or drafted by Claude from the
flyer and its program ("Escribir el texto con Claude"); posting takes two presses (Publicar, then Confirmar y publicar).
The finished picture (`flyer_finales`) is served to Meta at `/pub/<36 hex>.jpg` on the workers.dev address, no sign-in,
for two days. Facebook gets it with `/{page}/photos`, Instagram with `/{ig}/media` then `/media_publish` once it is
`FINISHED`; each network on its own, with Meta's errors in plain words. Every press is a row in
`flyer_publicaciones` (migration 0032) with the links, shown in the sheet as "Publicado en … por …".
Token: `META_PUBLICAR_TOKEN` (a Meta Business system user's token with pages_manage_posts, pages_read_engagement and
instagram_content_publish, assets: the Page and the Instagram account) or, if it has those, `META_PAGE_TOKEN`. Until
then the sheet says the key is missing and lets the caption be written.

## Flyers: faster, generic first, official facts later (20 Dec 2026)

- **Speed.** At xhigh on every step a flyer took 12 to 14 minutes (idea and picture 6½, the layout alone 7). Eric: "14
  minutes seems like it's too long." The idea and the layout now think at high, the last check and a change at medium
  (`ESFUERZO`, `ESFUERZO_IDEA`, `ESFUERZO_REVISION` in `src/flyer.js`; FLYER_EFFORT_* vars raise them). The sheet says
  "unos 6 minutos".
- **Generic first.** Without official facts a flyer is written generic ("Viernes de enero", "Cupo limitado", no exact
  price or hour) and never with [DEFINIR] (`textoDatos` in `src/flyer-datos.js`, read by `fichaFlyer`).
- **Datos oficiales.** Each flyer's sheet has the box (fechas, horario, precio por persona, lugares, cómo reservar),
  prefilled from the program, kept per program in `flyer_datos` (migration 0033), `GET/POST /api/flyer/datos`
  (`diseno/app/flyer-datos.js`). "Rehacer con estos datos" on a flyer laid out in Pulso saves them and asks for a
  change (text only, same design and picture). On an ad imported from the chat, "Rehacer con datos editables" runs a
  background job, tipo `rehacer`: the picture without its letters (ChatGPT's own "sin texto" picture when the import
  has it, else an edit that removes them), Claude reads the finished ad, lays it out as editable text with the
  official facts, and checks it once. Its pictures from the chat stay as earlier versions; its `instancia` becomes the
  job's, so it is no longer "Hecho en el chat" (running the chat import again would bring that ad in once more).

## Mensajes: "Mejorar con Claude" (21 Dec 2026)

Under a conversation's reply, next to "Escribir con Claude" / "Otra versión": write a short reply in your own words and
tap "Mejorar con Claude" (Eric: "I can write a brief one, and then Claude can just flesh it out and make it more
persuasive and nice"). `POST /api/conversacion/borrador {id, mejorar}`: the same draft call as "Escribir con Claude"
(Tito's facts and rules, the conversation, the channel), with the team's text to flesh out while keeping what it decides
or offers; Claude may add only Tito's facts and the listed links. The result replaces the reply and is saved.


## Mensajes → Tito: "Entrenar a Tito" (21 Dec 2026)

Eric only (`TITO_ENTRENA`, default his two emails). On Tito's page, under "Lo que falló": "Proponer arreglos" sends
Claude (Opus, effort high) Tito's current instructions from Chatbase, the corrections Pulso already added, and every
graded Tito chat with problems created since the last applied training (the first time, the last 30 days). Claude
proposes exact changes and asks what only the team knows (a guest asked about a kids' area and Tito didn't know).
Eric unticks what he doesn't want, answers the questions in place, and applies with a two-step confirm.

- Behaviour goes into Tito's instructions (`PUT /agents/{id}`, partial update). A replace must match its text exactly
  once, or the change is dropped; the result must fit Chatbase's 30,000-character limit.
- Facts and Eric's answers go into one text source Pulso owns, "Pulso · Correcciones de Tito", dated, as
  question/answer pairs. Nothing anyone wrote in Chatbase is rewritten. Chatbase retrains a source on write.
- Applying refuses if the instructions changed in Chatbase since the proposal (SHA-256 fingerprint).
- The last applied training can be undone: the instructions and the correction source go back to how they were.
- Each training is a row in `tito_entrenamientos` (0034): the window, the proposal, what was applied and by whom, and
  the before texts. The next proposal starts where the last applied one ended, so old mistakes are not reworked.
- Routes: `GET /api/tito/entrenar`, `POST /api/tito/entrenar/proponer` (NDJSON stream), `/aplicar`, `/descartar`,
  `/deshacer`. Code: `src/tito-entrenar.js`, `diseno/app/tito-entrenar.js`, tests in `test/tito-entrenar.test.js`.

## Bookings carried over from Rezdy are prepaid (21 Dec 2026)

Rezdy took no booking without payment (Eric), so an OpenTable booking whose note names a Rezdy order ("Rezdy R01NG3C …
Ver pago en Rezdy") shows "Ya pagó en línea" and never "Pendiente de pago" (`REZDY_NOTA` in `diseno/kit/src/datos.mjs`).

## Tito's page: each bad chat opens in the inbox (21 Dec 2026)

Under "Lo que falló" and "Los que no resolvió", every chat has "Abrir la conversación" (the whole row opens it too):
it opens in Mensajes' inbox with its card, so the team can reply or move it (Eric: "bring me into the bandeja view for
that item so that I can intervene"). A chat Tito handled alone is in neither list; its card is built from the detail
(`adaptarConversaciones`, `suelta`) with a note that Tito answered alone, and a stage change puts it in the list.

## Reservations to Meta's Conversions API (22 Dec 2026)
Eric: "we cannot figure out how to get Facebook to tell us if it's a conversion." Every five minutes, right after the
guests' read, `src/conversiones-meta.js` sends to the Dos Búhos pixel (479379770187878):
- each OpenTable booking made on the web or by phone as a **Schedule**, when it was made;
- each visit (seated or completed, walk-ins included) as a **Purchase**, valued at the matched check without IVA or
  MX$610 a person.
The guest's email, phone and name go only hashed (SHA-256), with the event ids `<confirmation>-reserva` /
`<confirmation>-visita` so nothing counts twice. Meta takes events up to 7 days old, so only those go. Table
`meta_conversiones` keeps which event went and when (no guest data); `meta_conversiones_estado` the last run and
Meta's last error. Off until tested: needs the secret `META_CAPI_TOKEN` plus the var `META_TEST_EVENT_CODE` (Events
Manager → Test events only) or `META_CAPI_ACTIVO = "1"` (for real).

## Reservations to Google Ads (22 Dec 2026)
The twin of the Meta sender, for Google's "enhanced conversions for leads": `src/conversiones-google.js` hands each
web or phone booking (as "Reservación (OpenTable)") and each visit (as "Visita (restaurante)") of the last 30 days,
with email and phone hashed in Google's normal form (+E.164 phones, gmail without dots), to Growth Terminal through the
`ConversionesGoogle` entrypoint (`src/conversiones-google-rpc.js`, bound in growth as PULSO_CONV). Growth's hourly Google
Ads script uploads them as an offline-conversion file and confirms them, kept in `google_conversiones` (no guest data).
Off until the var `GOOGLE_CONV_ACTIVO = "1"`: the two conversion actions must exist in Google Ads first.

## Flyers: share, download, see it big (24 Dec 2026)

Eric: "The app doesn't let me click on the image and save it. Or share it." Under the flyer, as soon as it is ready:
"Compartir" opens the phone's share menu with the finished JPEG (WhatsApp, Instagram, Fotos; Web Share API with a
file), "Descargar" saves it, and a third button does the same in the 9:16 story size (not for chat-made ads). Where the
browser can't share files, the buttons download. Tapping the flyer opens it full screen as a plain image, so a
long-press saves or shares it like any photo. The JPEG of what is on screen is made in the background after each redraw
(`jpeg()` in `diseno/app/flyer.js`), so the share menu opens right on the tap, which phones require.
[DEFINIR] still blocks approving and publishing; sharing or downloading with [DEFINIR] asks for a second tap.

## Ventas: private events apart (24 Dec 2026)

Eric: "make sure that Pulso doesn't add events revenue to restaurant and enoturismo revenue... it's kind of a separate
business unit. I want it in my total sales." The sales figure on every screen (day, week, month, year), the comparisons
against last week and last year, the eleven-week chart, the hours, the ticket per check, the lines and the products are
the business without private events. Beside the figure: "No incluye $X de eventos, que van aparte. Con eventos, $Y."
An event check is any check with an "Eventos" item, and its event money is the check less anything else rung on it
(`eventosSql` in `src/ventas.js`). It is read from the check because an open-amount item ("Evento (monto abierto)") comes
from Parrot at $0, its amount only on the check: on 24 Dec the $51,750 event (with IVA $60,030) went into the
restaurant's day, and on 30 Oct a $24,537 one. Growth Terminal and Atalaya use the same rule.
An event is counted on the day it was rung up in Parrot; ringing it up the night of the event puts it on its day.

## Ventas → Mes: the list is the months (24 Dec 2026)

Eric: "The month view should display stats for the months not days." Under the month's figure, "Los últimos doce
meses": this month and the eleven before it, each with its sales (without events), guests, checks and the change
against the same calendar days a year earlier (a month in course against the same days of it). `/api/ventas?p=mes`
returns them as `meses`; the month's days stay for the hours map. Months with no sales (before the records) are left out.
A month's guests show only when every day with checks counted them: August 2026 said 458, only 1–9 August from
Wansoft, because Parrot's guest counts before 4 Nov were one per table and Pulso leaves them out. Checks are split
where Parrot tells them apart (Eric, 24 Dec 2026): "mesas" are its "Comer aquí" checks, "tickets" the rest (shop, tours
at the counter, other take-away), each with its average (`ticketMesa`, `ticketTicket`); the figures show "Mesas" and
"Tickets de tienda y tours" instead of "Cuentas", and each row "X mesas, Y tickets". Wansoft did not split them, so its
days and months keep plain checks, and a note under the list says why.

## Reservas: arrivals by hour, restaurant apart from tours (27 Dec 2026)

"Cuándo llegan los que reservaron" shows two charts on one scale: "Restaurante" (restaurant tables and picnics; Eric:
"A picnic is restaurant", "just call it restaurant") and "Tours y degustaciones" (bookings of type visita or cata). The
sentence under them names the restaurant's busiest hour. `porHoraRest` and `porHoraTour` in `diseno/kit/u/r-datos.mjs`.
