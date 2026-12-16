# Reservas, day page: what the frames show and where it comes from

Stage 1 of the rollout. **Live since 15 Dec 2026** as the app's own page (see "The flip" at the end). Frames:
Hibrido-reservas (computer), Hibrido-tel-reservas, Hibrido-tel-ficha and Hibrido-tel-resumen (phone), and the eight
other-day frames. The page reads one answer, `GET /api/semana?d=<date>`
(`src/manifiesto.js`, `semana()`), the one today's page reads. The kit draws from its own sample
(`kit/datos-sabado.mjs` -> `kit/src/datos.mjs` -> `kit/u/r-datos.mjs`), whose rows were shaped like that answer, so most
fields map one to one.

## One reservation

| The frame shows | Kit field | In `/api/semana`, `dias[].reservas[]` | To do |
| --- | --- | --- | --- |
| time, people, table, how it was booked | hora, personas, mesa, origen | hora, personas, mesa, origen | none |
| name | nombre | huesped.nombre, null until the guest's data arrives | wording for a booking with no guest yet: take today's |
| kind (Restaurante, Visita guiada, Degustación, Picnic), "ya pagó" | tipo, prepago | experiencia.nombre, mesa | one rule: the page's `tipoReserva` (public/app.js) |
| state and its detail ("En mesa desde las 12:04", "Sin marcar") | st | estado, llego, sentado, salio, hora, the clock | rule in kit/src/datos.mjs; times arrive as ms |
| phone, email, occasion, request, note | tel, correo, ocasion, pide, nota | huesped.telefono, correo, ocasion, solicitud, nota | none |
| "4ª visita", "No llegó una vez", "La última, el 8 de noviembre" | visitas, faltas, ultima | historial.visitas, faltas, ultima | none |
| the last three visits (date, people, table, "No llegó") | antes, falto | not there | gap A |
| "Reservó en línea, el miércoles 16 a las 19:42 (3 días antes)" | creada, ant, canal | reservada, origen | format only |
| steps Reservó, Confirmó, Llegó, Mesa, Salió | creada, confirmo, llego, sentado, salio | reservada, llego, sentado, salio | gap B (Confirmó) |
| experience, country of the card that paid | exp, pais | experiencia.nombre, experiencia.pais | country code to name |
| OpenTable confirmation number, "Abrir en OpenTable" | conf | id | none |
| what to do now, in "Por resolver" | urge | derived | port today's rules (`porResolverDia`, public/reservas.js) and add "sin marcar" |
| icons and notes (allergy, birthday, shade, pet, group) | senales | derived from ocasion, solicitud, nota | keyword rules, written once |
| WhatsApp text in English | ingles | huesped.telefono starts with +1 | take today's rule |

## The day

| The frame shows | Kit | In `/api/semana`, `dias[]` | To do |
| --- | --- | --- | --- |
| tables seated without a reservation | walkins | sinReservar.mesas (mesa, inicio, fin, personas) | none |
| "unas 30 sin reservación" | hoy.sinReserva | pronostico.sinReservar | none |
| header figures (esperadas, ya llegaron, en mesa, por llegar, siguiente llegada) | hoy | derived from reservas and sinReservar | none |
| chart: arrived with and without a reservation, booked and not here yet | bins | derived from the same | none |
| chart: "Un sábado normal" | bins[].tipico | not there | gap C |
| day chips (mié 16 21 ... dom 20 11) | semana | dias[].totales.personas | none |
| "24° y despejado" | fixed text | clima (codigo, max, min, hourly) | none |
| "Atardece a las 18:02" | fixed text | not there | gap D |
| "Por resolver" for other days | avisos | other dias[], sinTelefono | port today's rules (`porResolver`) |
| "Resumen de servicio" | breve() | derived from reservas | rules live in kit/u/r-partes.mjs already |

## Gaps: additions to the answer, nothing removed

- A. `historial` gains the last three earlier visits: date, people, table, state. `historial()` already reads those rows.
- B. When a booking was confirmed. `ot_reservations` keeps only the time of its latest state (`status_at`): known while
  the booking is still "confirmed", lost once it is seated. Default: the day when known, a plain mark otherwise.
- C. A normal day of that weekday by half hour: people arrived in each half hour over the last six of that weekday.
  New field `dias[].normal`.
- D. Sunset: add `sunset` to the Open-Meteo call in `src/clima.js`.

## Free tables (Eric, 15 Dec 2026)

He wants to see when the next table frees up, from when each party sat and how long tables usually stay.

- Approved already: the computer's Mesas page lists it ("Mesas que se desocupan": table, who, people, sat at, frees up
  around, who is next). Today's live app says nothing of the kind.
- Drawn, not built yet; no OK to wait for since the flip, he corrects it live (kit/src/mz-libre.mjs; on the canvas at the end of the Reservas row): the day page's header
  with two more facts, "Mesas libres ahora" and "Siguiente mesa libre" (Hibrido-reservas-2, Hibrido-tel-reservas-2), and
  the phone's Mesas view as two lists, free now and freeing up (Hibrido-tel-mesas). They are not references yet.
- The estimate: the time the party sat plus the usual stay. Today's app and the kit assume a fixed stay per kind
  (restaurante 120 min, visita 90, cata 90, picnic 180). Measured from `ot_reservations`, 2 Sep to 13 Dec 2026, visits
  with a believable stay (15 min to 7 h between `seated_at` and `done_at`, 316 of them), median minutes:

  | Kind (by table) | 1-2 people | 3-4 | 5-6 | 7 or more |
  | --- | --- | --- | --- | --- |
  | Restaurante | 124 (n 124) | 126 (n 85) | 154 (n 39) | 151 (n 18) |
  | Picnic (PIC) | 135 (n 19) | 135 (n 10) | too few | |
  | Visita (REC) | 79 (n 12) | too few | | |

  The live estimate uses the median for the kind and group size over a rolling window, and falls back to the fixed
  figure when there are fewer than about ten visits to go by.
- Its limit: a table is known to be taken only when someone marks it seated in OpenTable. Of the reservations that came,
  those marked seated and closed at believable times: Wed 45%, Thu 63%, Fri 23%, Sat 65%, Sun 48% (203 of 407). The
  rest have no time (118), were marked and closed within 15 minutes (62) or were closed more than 7 hours later (24).
- Parrot cannot confirm a seated table today: growth stores closed checks only (`pos_orders.status` is FINISHED or
  VOIDED), with the table's name (the same names as OpenTable) but no closing time. Worth asking Parrot's API for open
  checks later: a check open on a table that OpenTable shows empty is the exact reminder.

## Reminders to mark tables (Eric, 15 Dec 2026): drawn, not built yet

Five phone frames, bottom row of the canvas (kit/src/mz-avisos.mjs). The names in them are examples from the roster.

- "Sin marcar" in "Por resolver", 15 minutes after a booking's time with no mark: in the approved frames already.
- Encargado de OpenTable: one name per weekday, set by gerencia, shown on the day page.
- A notification on that person's phone while a booking stays unmarked. Needs web push: Pulso installed on the home
  screen, notifications allowed, a subscription per device, and the cron that already runs during service.
- A daily score for gerencia: bookings marked on time, by day.
- As drawn: the first notice 15 minutes after the booking's time, again at 30, and at 45 also to a backup person;
  the notice opens Por resolver with that booking first and "Abrir en OpenTable" as its main button. Floor staff have no
  Pulso account today (Hub users are management), so a device would be activated from a personal link, like the
  no-login lists. Decisions open: the timing, the backup, who sees the score, computer versions (not drawn).

## Other days (15 Dec 2026): references, built and live

The approved frames show one moment: a Saturday at 13:40. Eight more frames on the canvas (page Híbrido, the last row,
"Otros días") show the day page in the states that Saturday cannot: `Dia-tel-cerrado`, `Dia-tel-pasado`,
`Dia-tel-adelante`, `Dia-tel-vacio` and the same four on the computer. Eric dropped the per-frame approval the day
they were drawn, so they are references (`ref/Dia-*.html`, listed in `kit/otros-marcos.mjs`), their styles are in
`unido/pulso.css` (set `q12`) and `app/dia.js` builds them: `construir()` answers `otroDia` (`cerrado`, `adelante`,
`pasado`, `vacio`) with the views `Dia-pc` and `Dia-tel`, and null with the approved views on a today with bookings.

Which day the page shows is today's rule (`diaElegido`, public/reservas.js), now in the adapter: a day without service
is never shown unless something is booked on it; asked for one, the page lands on the next day with service that week,
else on the last one before it. The state follows from the day on screen and today:

- **Today has no service** (Mondays and Tuesdays, so the first thing the page shows two days a week). The page opens on
  the next day with service, as a day ahead, and the band's first line says so: "Hoy no hay servicio. Abrimos mañana,
  miércoles." ("Abrimos el miércoles." when it is not tomorrow).
- **A day ahead.** The band: "Pronóstico: 22° y despejado." (rain is said from 30%), "40 personas esperadas el
  miércoles", then what to get ready: Sin confirmar "5 de 7 reservaciones", Primera llegada, Hora fuerte, Mesas de 6 o
  más. The chart is "Reservaciones cada media hora" against a usual day, with no "ahora". One list in time order; tabs
  Todas, Sin confirmar, Confirmadas (and Canceladas on the computer). To resolve: the unconfirmed ones. The card keeps
  its contact buttons.
- **A day already served.** The band says who came, by Parrot's count: "40 personas vinieron", "21 con reservación y
  19 sin reservación. Un miércoles normal son 34.", then Con reservación "21 en 6 mesas", Sin reservación "19 según
  Parrot", No llegaron "1 reservación, 2 personas", Sin cerrar "2 reservaciones en OpenTable" (zero: "llegaron todos",
  "todo quedó cerrado"). The chart is the arrivals, with "Reservó, sin llegada registrada" as the outline. One list with
  what OpenTable ended up holding: Atendida with "salió 14:41", No llegó (red), Sin cerrar (amber, with "llegó 14:10"
  when there is an arrival). Tabs: Todas, Atendidas, No llegaron, Sin cerrar, Canceladas; on the phone Todas, No
  llegaron, Sin cerrar (five do not fit 390 px). Under the list, today's line: "Sin reservación, por Parrot: 15 personas
  en mesas del restaurante y 4 boletos de visita guiada." To resolve: only what is still open in OpenTable. Its card has
  no contact buttons, one button "Abrir en OpenTable", and says "Llegó y sigue abierta en OpenTable. Márcala como
  atendida." or, with no arrival on record, "Sigue abierta en OpenTable y nadie marcó su llegada. Márcala como atendida
  o como que no llegó." A day Parrot did not count says what today's page says for it, "15 personas en 3
  reservaciones", with "Parrot no tiene el conteo de ese día: solo cuentan las reservaciones."
- **Today, nobody booked yet.** The approved band with its own words for nothing ("Nadie ha reservado. Sin reservación
  suelen llegar unas 15.", "Siguiente llegada: – nadie ha reservado"), today's message where the list goes ("Sin
  reservaciones por ahora." with "Una reservación nueva tarda hasta 5 minutos en aparecer aquí." and the button "Nueva
  reservación"; "No hubo reservaciones." on a day already served), and on the computer the panel on Por resolver with
  today's words, "Nada por resolver hoy ni el resto de la semana."

New in the day's input: `HOY` (today, when it is not the day on screen), `CERRADO` (today has no service), `VINIERON`
(Parrot's count of a day already served: total, conReserva, sinRest, sinTours) and `CLIMA.lluvia`. `kit/src/dia.mjs`
exports `MODO` (hoy, pasado, adelante); with it a booking of a past day is "Sin cerrar" where today it would be late,
and one of a day ahead is never late. The page is `kit/src/mz-dias.mjs`, run on four made-up days
(`kit/dias-de-muestra.mjs`: the sample's own week seen on Tuesday, on Thursday morning and on Saturday, and a quiet
Thursday in January) by `kit/otro-dia.mjs`, which bundles the kit with another day's data.

On the real days (`kit/otros-dias-reales.mjs`, run from a copy of the kit with its packages): each of the 15 service
days as a day already served, as a day ahead or the day a closed Tuesday lands on, and as today with its bookings taken
away. 45 pages build, land on the right day and state, and read right; painted at 390 and at 1440, 1366 and 1024 px
(180 screens) nothing overflows or overlaps that the made-up days do not already do. Two things the real days say:

- In the three weeks read, no booking of a past day was still open: OpenTable had closed every one as attended, no-show
  or cancelled, some the next morning. "Sin cerrar" is then a state of the morning after, which is how the frame shows
  it (Wednesday, seen on Thursday at 11:20). It also means "Atendida" on a past day often says that OpenTable closed the
  booking by itself, not that someone marked the table: what the reminders above are for.
- A past day with nothing marked and no count from Parrot has only its bookings to show. The page says so in words
  (above) and counts the bookings; it does not say that nobody came.

Decided to keep going, his to change: three tabs on the phone for a day already served; no contact buttons on its
card; the closed day opens on the next day with service and not on an empty page; a day ahead lists "Sin confirmar"
as its thing to resolve (the open question under "Real days" applies here too).

## Not drawn yet

For the other days: their Mesas view, the phone's Por resolver and summary sheets, and the guest sheet of a booking
that is still open. For any day: a booking with no guest data yet; prepaid experiences that match no booking
(`prepagos`); the warning for days the feed does not cover (`incompleto`); "N mesas en Parrot sin registro en
OpenTable" (`sinRegistro`). Today's page shows each of these. Today before opening needs no frame: the approved page
with nobody arrived, and "ahora" shows only from 10:00 to 19:00.

## Today's rules the new page keeps (public/app.js, public/reservas.js)

- Kind (`tipoReserva`): picnic if the experience says picnic or the table starts with PIC; visita if it says visita,
  recorrido or tour, or the table starts with REC; cata if it says "degustación de 4" or cata; otherwise restaurante.
- State (`estadoDe`): Cancelada, No llegó, Atendida, En mesa (seated and not gone), Sin cerrar (a past day, never closed),
  Confirmada, Sin confirmar. The frames add two for today: "Sin marcar" 15 minutes after the time with no mark, and
  "llega ahora". "No llegó" and "Sin cerrar" are on the frames of a day already served (see "Other days").
- Name (`nombreDe`): "Huésped sin nombre" when the guest has no name, "nombre sin dato" until the guest's data arrives.
- Tables (`ocupacion`, `mesasDe`): from the seating time, or the booked time, to the leaving time or the usual stay;
  "M5+M6" is two tables; 15 minutes to reset a table (`RESET_MESA`).
- Por resolver (`porResolverDia`, `porResolver`): the ten rules and their wording (mesa, doble, reagenda, falto, sinmesa,
  sintel, prepago, sinconf, abiertas, grupos), most urgent first; each item hides until tomorrow with its ✕ and comes
  back if still true; items of the days ahead that are worth fixing early.
- Experience names shortened (`EXP_C`), countries by `Intl.DisplayNames`, English WhatsApp text for +1 phones.

## What today's day page shows and the approved frames do not

Each needs a decision before the switch; the default is in brackets.

- "Lo que se vendió ese día" for managers: net sales, checks, guests, per guest, "Ver ventas". [Gone from Reservas: the
  frames keep money in Ventas only.]
- "Los nombres de los huéspedes no se están actualizando. Se reintenta solo." [Keep, as the strip under the top bar that
  the state frames use.]
- The ✕ on each Por resolver item and "N ocultos hasta mañana, sin resolver. Ver". [Keep: drawn on Hibrido-tel-porresolver.]
- "Nueva reservación" on the phone (the computer's top bar has it). [Keep: to draw.]
- Empty days: "No hubo reservaciones." and "Sin reservaciones por ahora." [Kept: drawn on Dia-tel-vacio and Dia-vacio.]
- The tables timeline on the phone ("Mesas por hora"). [Asked: the phone's Mesas view is drawn as lists.]
- Contact captured by the house (`contacto`: walk-ins and phone bookings with a phone or email), people Parrot counted
  without a booking (`vinieron`, `sinRegistro`), the check matched to a visit (`cuenta`, money). [`vinieron` is the band
  of a day already served (see "Other days"). The others are not on the day frames; check where each lands in Semana
  and Ventas before stage 2.]

## How the kit takes real data

Proven on 15 Dec 2026. The templates read the sample from module constants, so the page modules are bundled in a way
that runs their code again for each day: `kit/empaca.mjs` writes `app/dia.js`, whose `construir(datos)` returns the day
page's views with `kit/datos-sabado.mjs` replaced by what the caller passes. `comparar/app.mjs` checks it in a browser:
fed the sample as JSON, both day frames equal their references (text, boxes, pixels); fed a day with one guest renamed
and five more people, the name and the totals follow.

The day's input, as the kit's sample file names it (`kit/datos-sabado.mjs`; the app's adapter fills the same names):

| Name | What it is |
| --- | --- |
| `DIA`, `AHORA` | the date on screen and the clock, local time |
| `HOY`, `CERRADO` | today's date, when it is not the day on screen, and whether today has no service |
| `VINIERON` | on a day already served, Parrot's count of who came: total, with a booking, without one at the restaurant and on tours |
| `RESERVAS` | one row per booking: time, people, name, surname, table, origin, state, and its details: confirmation number, when it was booked and confirmed, arrived, seated, left, phone, email, occasion, request, note, the prepaid experience by name, the card's country, visits and no-shows before today, the last visit, the last three visits |
| `WALKINS` | tables seated without a booking: time, people, table, when they left |
| `MESAS` | every table, in the floor's order |
| `CLIMA` | degrees, the sky in a word, the icon, sunset, the chance of rain |
| `SEMANA` | the days of the service week: booked, seated without booking, a usual day, walk-ins still expected, how many past days the usual figures average |
| `NORMAL` | people arriving per half hour, 10:00 to 19:00, on a usual day of this weekday |
| `LEIDO` | minutes since the reservations were read |
| `SELECCION` | the confirmation number of the booking open in the card; null picks the first to resolve, else the next to arrive |

`kit/src/dia.mjs` turns the date, clock, weather and data age into the page's words; `kit/src/dice.mjs` holds the
sentences that follow the bookings; `kit/u/r-datos.mjs` says each booking's details, what to do about a late or
unconfirmed one, which tables are free and which booking the card shows. Nothing of one day is typed in a template of
the Day section any more (15 Dec 2026): `comparar/app.mjs` builds five frames from the sample as data (day and Mesas on
the computer; day, guest sheet and service summary on the phone) and all five equal their references; fed a day where
every row, name, time, table and date differs (`FIJOS=1`), only scales and chance matches come out the same.

Rules written that no frame shows, so the wording is new; live as written, for Eric to correct when he sees them:

- Next arrival later than now: "15:30 en 20 min, 4 personas". Nobody left to arrive: "– ya llegaron todos".
- Several cancellations: "3 canceladas: 12:30 para 2 (M3), 13:00 para 4 (M1) y 14:00 para 2 (ARC2)." None: no line.
- One walk-in table still seated: "Sigue en M7." No walk-ins: no line.
- Nothing for the summary row: "Sin alergias, celebraciones ni mesas grandes". Nothing to resolve: the row is hidden.
- A delay past an hour: "Sin marcar, hace 1 h 40 min"; in Por resolver, "Su hora pasó hace 1 h 40 min y nadie la marcó."
- A late booking without a phone: "Si ya llegó, márcala en OpenTable." with "Abrir en OpenTable" as its button.
- Unconfirmed, no phone but an email: "No hay teléfono para confirmarla. Pídeselo por correo y captúralo en OpenTable."
- Several no-shows: "No llegó 2 veces antes y esta no está confirmada."
- The walk-in estimate from one past day: "..., lo que trajo el último sábado". No estimate: the sentence ends at the tables.
- A table free with nothing booked later: "libre el resto del día". No free table: "Mesas libres ahora: ninguna."
- Nobody booked: "Nadie ha reservado." in the service summary. The busiest hour is said as people say it ("las 2 de la tarde").
- A booking made in another month says the month ("el sábado 28 de noviembre a las 10:00"); hours in a sentence drop
  the leading zero ("a las 8:12"); a visit in another year says the year.
- A day with no bookings has no card: the panel shows Por resolver, "Nada por resolver hoy ni el resto de la semana."
- A count of nothing stands alone: "Por llegar con reservación 0", "Degustación 0" above the list, never "0 en 0 mesas".
- A diet is not called an allergy: "1 alergia o dieta" in the summary's line when a request is a diet (vegetarian,
  vegan); "1 alergia" stays when every one is an allergy.
- The other days' own wording is in "Other days", above.
- From the real days (see below): "Ya llegó, a las 14:02"; "Sin mesa"; "Ya pasó su tiempo usual: lleva 2 h 59 min";
  "No hay nadie en mesa."; "No ha venido antes."; "No llegó 2 veces."; "Y uno más que ya nos conoce: Prieto."; the
  prepaid estimate "por hora."; singulars ("1 persona", "en 1 mesa", "1 grupo").

Still typed, outside the hybrid frames: the first proposal's own pages (`kit/src/reservas-d.mjs`, parts of
`reservas-m.mjs`: its notices, brief and "Libres ahora" sentence). The app does not show them.

## The adapter

`app/adaptar.js` turns the answer of `/api/semana`, the clock and the selected booking into the input above. Proven on
15 Dec 2026: `comparar/muestra-semana.mjs` writes the sample Saturday as the API would answer it, with the fields the
answer is still to gain; adapted and built, the five views come out character for character the same as from the sample
itself, which equal their frames. So once the answer carries gaps A to E, the page fed by the live API is the mock-up.

What the adapter decides, to review with the first real days:

- The weather's words, from Open-Meteo's codes: despejado, casi despejado, medio nublado, nublado, niebla, llovizna,
  lluvia, tormenta. The degrees are this hour's on the day itself, the day's high otherwise. Rain has no icon of its own yet.
- Which day: asked for a day without service and with nothing booked, it answers for the next day with service that
  week, else the last one before it (today's `diaElegido`). The answer says the day it took (`DIA`), today (`HOY`),
  whether today has no service (`CERRADO`) and, for a day already served, Parrot's count (`VINIERON`).
- `CERRADO` is true only on the day the page lands on when today has no service (the first day with service after
  today). Another day ahead, opened from a closed today, is a plain day ahead and does not say "Hoy no hay servicio".
- No weather for the day (`clima` null) and no usual-day curve (gap C) leave their line and their legend item out.
- In the week's days, a day already served carries who came with a booking by Parrot's count, where there is one.
- A booking with no table says "Sin mesa". A walk-in with no seating time is left out (none in the real days). A step
  of the visit marked on another day (a table closed the morning after) is read as not marked. A no-show is out of
  today's lists and counts, as in today's app; on a day already served it is a row, "No llegó", and a tab.
- A guest with no name is "Huésped sin nombre", a booking whose guest data has not arrived "nombre sin dato" (today's
  wording). Phones are written as people read them (+52 415 555 0172, +1 646 555 0105).
- Without gap E the tables are the ones of the day's own parties, so a table nobody booked or sat at is missing from
  Mesas and from the free tables.

## Real days (15 Dec 2026)

Three weeks of the live `/api/semana` (23 to 29 Nov, 7 to 13 Dec, 14 to 20 Dec) were read in the browser: 15 service
days, 105 bookings, 28 tables seated without a booking. Everything about a guest was taken out in the page before it
left the browser: `comparar/dias-reales.txt` holds sizes (a name's word lengths, the length of a phone, a note, a
request), and `comparar/dias-reales.mjs` writes the answers back with invented words of those sizes.
`comparar/reales.mjs` rewinds each day to every half hour of service and builds the five views, as the API answers
today and again with the fields of gaps A to E, plus once per booking with that booking in the card (625 pages); with
`VER=1` it paints 900 screens at 1440, 1366, 1024, 390, 360 and 430 px and reports what the sample itself does not do.
Result at this commit: every page builds, nothing reads wrong, nothing overflows or overlaps.

What the answer is really like, against the sample:

- Unconfirmed is the norm: of 60 bookings still to come, 53 were `created` and 7 `confirmed`. The states in all of the
  history are created, confirmed, completed, cancelled and no_show: nothing says "seated", only the times do.
- A guest is missing only on cancelled bookings (21 of 21). Live ones always have a name, of one to four words, up to
  32 characters. 20 of 84 have no phone or email (bookings taken by phone). 33 of 64 phones are +1.
- `historial` came on 3 of 105: the feed starts on 2 Sep 2026, so almost every guest reads as new.
- A prepaid experience on 23 of 105, always with the card's country; `seguridad` is unica or personas.
- Times: arrived and never seated (tours), seated without an arrival, completed without a leaving time, closed the next
  morning, all three steps at the same minute. `reservada` is missing on 10; some bookings are made minutes before.
- Tables: 26 names (M1 to M9, ARC1 to ARC4, PIC1 to PIC5, PIR1 to PIR3, REC1 to REC5), joined ones (REC4+REC5), one
  booking with none, and several parties on one tour slot at once.
- Notes up to 228 characters, requests up to 72.
- The day it was read, a Tuesday, is closed (`abierto: false`): the first thing the live page showed was a closed day.

What broke on them, now rules in the kit (the 32 references did not change by a byte):

- Counts say their noun: 1 persona, en 1 mesa, 1 grupo (`cuantos` in `kit/src/dia.mjs`).
- Here or not, as today's app counts it: marked arrived or seated, or already attended (`aqui`). The sample only had
  bookings with all the steps marked.
- "Ya llegó, a las 14:02": marked as arrived and not seated. Listed with those at a table, counted as "en mesa ahora".
- Attended with no leaving time has no "salió" line. Gone is gone, whatever OpenTable calls the booking.
- "Sin mesa" for a booking with no table, on the row, the card and the summary.
- A party that is here and was never marked as gone keeps its table past the usual stay: the tables view draws it up to
  now and the list says "Ya pasó su tiempo usual: lleva 2 h 59 min" instead of a time. Otherwise half the floor would
  read as free. "No hay nadie en mesa." when the list is empty.
- Tables by the hour: two parties on one table at once each get a lane (a tour slot is shared), a block stays inside
  10:00 to 19:00 and is at least a quarter of an hour wide, "ahora" only shows during service.
- What a request is about follows today's rules (`PIDE` in `kit/src/datos.mjs`, from `SENALES` in public/app.js):
  allergy or diet, baby or children, mobility, pet, shade. Every request shows, with a speech icon when it is about
  none of those; before, one with no known word was dropped. A note on a party under six has an "i", not the group icon.
- An occasion that is neither a birthday nor an anniversary (Ocasión especial, Noche de cita) has a spark.
- The service summary leaves out a group nobody is in, says "Y uno más que ya nos conoce", and takes the hours from the
  bookings when one is before 11:00 or after 17:00.
- A booking made today is not asked to confirm (today's app tags it "Mismo día").
- A no-show before, without the earlier visits (gap A): "No llegó una vez." / "No llegó 2 veces."; with no visit at
  all, "No ha venido antes."
- The prepaid line says "por hora" when the payment was the only candidate, "por hora y personas" otherwise (today's).
- An empty day has no scale to divide by (the arrivals chart, the summary's bars, the day chips).
- A count of nothing stands alone, "0", never "0 en 0 mesas": the band's facts and the figures by type above the list
  (`enCuantos` in `kit/src/dia.mjs`, `tipoV` in `kit/src/dice.mjs`).
- On a phone the page is as wide as the phone (the frames are drawn at 390), and on a narrow one a card's status drops
  to the next line when a long table name (REC4+REC5) leaves no room: app-only rules at the end of `unido/pulso.css`.

Open, for Eric to decide (the default is what the code does now):

- With real data almost every booking still to come is red, "Sin confirmar", and lands in Por resolver. That is what
  OpenTable holds. [Left as approved. The alternatives: turn on OpenTable's automatic confirmations, or keep the state
  and stop counting it as something to resolve.]
- "Primera visita" under a name is only true since 2 Sep 2026, and a booking with no phone or email cannot be matched to
  earlier ones at all. Today's app says nothing in that case. [Left as approved.]
- A 228-character note makes a row nine lines tall on the computer. The long-text frame cuts it to two lines with the
  whole text in the card. [Not built yet.]

Still not built: Por resolver follows only "sin confirmar" and "sin marcar"; today's other rules (a table double
booked, the same guest twice, cancelled and rebooked, no table, a prepayment with no booking, the days ahead) come with
that screen. Until then "Por resolver" opens today's page at `antes`, which has all ten. Gaps A to E in the Worker.

One more field the answer lacks, besides gaps A to D: the list of tables (E). The Mesas page and the free tables need
every table, also those with nothing booked today; the API knows only the tables of the day's bookings. Take the tables
seen in the last 60 days, in a fixed order.

## The flip (15 Dec 2026)

Eric, the evening the other days were drawn: no preview, no waiting for his OK on frames, "nobody's using the app, so
you can just flip it all", and no sample data ("Why can't you just make it work on the live data?"). So the new app
replaced the old one that night with one screen connected, this one, and every other link opening today's screen:

- `public/index.html` is the new shell; `public/antes.html` is the app as it was, at `/antes`. Its logo and its
  Reservas tab lead back to the new page, so there is one Reservas.
- Works on the day page: day chips, week arrows, another date, refresh, opening a booking (panel or sheet), the phone's
  summary, Lista and Mesas on the computer, Nueva reservación and Abrir en OpenTable, WhatsApp, Llamar, Correo, the
  two-minute refresh, hosts without Ventas.
- Inert for now: the state tabs and type chips as filters (they need a kit input, not hiding rows in the page), Filtrar,
  Buscar, the computer's "Resumen de servicio", the phone's Mesas view, the Mesas page's buttons.
- Opens today's screen: Semana, Meses, Por resolver, Ventas, Mensajes, Reseñas.
- Without gaps A to E the page says less, never something invented: "Primera visita" and the visit count come from
  the guests kept since 2 Sep 2026, there is no confirmation time, no usual-day curve, no sunset, and Mesas lists only
  the tables booked that day.

Next, in the order promised to Eric: Semana and Meses, Ventas, Reseñas, Mensajes, CRM. Each needs its templates freed
of typed sample values, an adapter from its API, its checks, and then its link stops pointing at `antes`.

## Semana (16 Dec 2026): live

Frames `Hibrido-reservas-semana` and `Hibrido-tel-semana`. Until 16 Dec the two weeks were typed in the kit; now they
are an input (`SEMANAS`, `PENDIENTES` in `kit/datos-sabado.mjs`) that `adaptarSemanas()` fills from two answers of
`/api/semana`, and every word on the page is a rule (`kit/u/s-dice.mjs`). The frames are those rules on the sample.

| On the page | From |
|---|---|
| A row per day | `dias[]` with `abierto` or anything booked |
| A day served: "21 con reservación y 19 sin reservación", "40 atendidas" | `vinieron.conReserva`, `vinieron.sinRest + sinTours`. No Parrot count: the people booked, and "Parrot no tiene el conteo de ese día." |
| Today: "Ya llegaron 42. Faltan 43 con reservación y unas 6 sin reservar." | bookings arrived (completed, `llego` or `sentado`), walk-ins logged in OpenTable (`sinReservar.personas`), bookings still to come, `pronostico.sinReservar` minus the walk-ins so far |
| A day ahead: "11 con reservación y unas 53 sin reservar", "64 esperadas" | `totales.personas`; `pronostico.sinReservar` + `pronostico.porReservar` (see "The forecast counts the people who book late") |
| "18% más que un día normal (34)", the mark on the bar, "un día normal" in the legend and the footnote | `normal.total` (new in the answer: the average of who came on that weekday over the counted days of the last three months). Without it the line, the mark and the footnote are left out |
| "22° y despejado" | `clima.max`, `clima.codigo`; left out with no weather |
| Red: "5 sin confirmar" | today and tomorrow only: bookings in `created` not yet arrived (today's rule in the old app) |
| Red: "Un grupo de 10 sin teléfono" | later days: a booking of 6 or more in `created`, guest data arrived, no phone |
| Grey: "Una reservación no llegó" (a day served), a named date ("Navidad"), "3 mesas de 6 o más" | `totales.noLlegaron`; `FESTIVOS`; bookings of 6 or more. One line: on a day served the no-shows first, from today on the named date first |
| The header's two figures and sentences | the weeks' sums; "más flojos" are up to two days 15% or more under their usual day |
| "Por resolver en otros días": Mañana | tomorrow's bookings in `created` not arrived; Confirmar when there is a phone, else Abrir |
| Más adelante | the week's own groups with no phone after tomorrow, then `sinTelefono` |
| Días pasados | bookings of the week's past days not completed, cancelled or no-show; the button opens the first such day |

New wording nobody has seen on a frame, live for Eric to correct: a week already served ("personas atendidas la semana
pasada", "12% más que una semana normal. 109 llegaron con reservación."), a week further away ("Semana del 30 de
diciembre al 3 de enero", "personas esperadas del 30 de diciembre al 3 de enero"), the week's remaining days ("Hoy se
esperan 40.", "De hoy al domingo se esperan 234.", "Del miércoles al domingo se esperan 254."), "El día más flojo: …",
"Los días más fuertes: …", "Nadie con reservación todavía y unas 17 sin reservar", "Nadie más tiene reservación; se
esperan unas 6 sin reservar.", "2 grupos sin teléfono", "2 reservaciones no llegaron", "Una mesa de 6 o más", "Nada
por resolver en otros días.", "Verla".

Not built: the phone's sheet for "Por resolver en otros días" (it opens today's list at `antes`), "Resumen de servicio"
on the computer, and the usual day per half hour (gap C) for the day page's chart.

## The forecast counts the people who book late (16 Dec 2026)

Until 16 Dec a day ahead was "what is booked plus the usual walk-ins". Bookings keep coming until the day itself: of
the people who came with a booking between 4 Nov and 13 Dec, 20% booked that same day, 18% the day before, 14% two or
three days before, 15% four to seven, 13% eight to fourteen and 20% earlier. So a week seen a week ahead had a third of
its bookings, and every week ahead read about 30% under a usual one on the Semana page (live since the 15th) however
it was going. `src/pronostico.js` now also gives `porReservar`: the people who usually still book for such a day from
this moment on (for each of the last six of that weekday, the people of the bookings that came and were made later
than the moment as far from that day as now is from the date asked). On Tuesday 15 Dec the week of the 16th read 231
expected the old way and 307 with it, against a usual 332.

The pages keep one figure for what is not booked yet, **"sin reservar"**: `adaptar.js` `porVenir()` adds the usual
walk-ins and `porReservar`, and passes `tardias` (how many of them book late) so the words follow:

| Where | Without late bookings in the data (the frames) | With them |
|---|---|---|
| Day page, under the big figure | "61 con reservación en 19 mesas y unas 30 sin reservación, el promedio de los últimos 6 sábados." | "…y unas 35 que aún no reservan, el promedio de los últimos 6 sábados." |
| Day page, the hours and the bar's legend | "Sin reservación suelen llegar unas 30 personas más.", "Sin reservación, unas 6 más" | "Suelen llegar unas 35 personas más que aún no reservan.", "Aún sin reservar, unas 11 más" |
| Day and Semana, "Faltan 43 con reservación y unas 6 sin reservar" | the same words | the same words |
| Semana, the footnote | "Sin reservar: lo que suele llegar sin reservación ese día de la semana (promedio de los últimos seis)." | "Sin reservar: quienes suelen reservar todavía para ese día y quienes suelen llegar sin reservación (promedio de los últimos seis de ese día de la semana)." |

"Un día normal" is the average of that weekday over the counted days of the last three months; while Parrot's counts
are younger than that (they start on 4 Nov 2026) the footnotes say the weeks there are ("en las últimas seis
semanas"), from `normal.muestras`.

Not corrected: what is booked today for a day ahead counts whole, though some of it will cancel or not come (in
November, 9% of bookings did not come and 39 were cancelled against 244 that stood).

## Meses (16 Dec 2026): live

Frames `Hibrido-reservas-meses-2` and `Hibrido-tel-meses-2` (the consolidated version Eric chose on 15 Dec). The month
was typed in the kit; now it is an input (`MES` in `kit/datos-sabado.mjs`) that `adaptarMes()` fills from `/api/mes`,
and every word is a rule (`kit/u/m-dice.mjs`). The frames are those rules on the sample.

| On the page | From |
|---|---|
| A row per week | the answer's days in whole weeks, Monday to Sunday; a week with no day of service in the month has no row |
| A week's figure, bar and "atendidas"/"esperadas" | served days: `vinieron.total`; today: who is here (`vinieron`) and what is still expected; days ahead: `reservadas` + `porReservar` + `sinReservar`. A served day with no count adds nothing ("2 días sin conteo"; a week with none: "–", "Sin conteo de personas") |
| "30% más que lo normal", the mark, "Una semana normal, 332" | `normal.total` of each day, summed over the same days |
| "Con reservación" | served days: `vinieron.conReserva`; from today on: `reservadas` |
| Red: "2 sin confirmar hoy", "3 grupos sin teléfono" | today's `sinConfirmar`; `grupos` from today on (their sizes only) |
| Grey under the week | a named date in its Monday to Sunday (`FESTIVOS`; Navidad and Año Nuevo before Nochebuena and Fin de año) |
| The header: "698 personas atendidas hasta ayer", "306 llegaron con reservación, el 44%." | the month's served days. A month not begun: "1,554 personas esperadas en enero", "43 personas tienen reservación hasta hoy." A month over: "personas atendidas en noviembre" |
| "Al cierre, contra lo normal" | served + expected of the month's days against their usual days. Over: "Un mes normal … quedó 3% abajo". Not begun: "Un mes normal … va igual" |
| "No llegaron 13%, 9 de 71", "Cancelaron 3" | the month's served days: `noLlegaron`, `reservas`, `canceladas` |
| The year's twelve columns | `anio[]` |
| "Lo que viene" | `ritmo[]`: `reservadas` and the tick |
| "Qué días cargan el mes" | the month's served days by weekday against `normal.total` |
| "A qué hora llegan", "Cómo llegan", "Con cuánta anticipación" | `horas`, `comoLlegan`, `anticipacion`; their windows are said from the answer ("últimas seis semanas", "últimos 41 días") |

What the live page says that the approved frame does not, because the data is not what the sample assumed. Live for
Eric to correct:

- **The year is restaurant guests**, not everyone who came: "Personas en el restaurante, doce meses". Wansoft (until
  August 2026) has no tour tickets, so only restaurant guests can be set beside a year before. August to October 2026
  have no count (Parrot's guest counts are trusted from 4 Nov): a dash, and "De agosto a octubre de 2026 no hay conteo
  de personas." The month in course is what is counted so far plus, greyed as an estimate, what is still expected of
  the month in the share the restaurant has had of it so far.
- **Against a year ago is the restaurant, day by day**: "Restaurante, hace un año: 230, vamos 50% arriba" pairs each
  served day with the same weekday 52 weeks before and counts only the pairs where both have a count (`contraAnio`).
  The frame's "Diciembre de 2025: 990, vamos 3% arriba" compared the month's expected close with the whole month.
- **"Lo que viene" has nothing from a year ago** until September 2027 (OpenTable's feed starts in September 2026). The
  tick is what is usually booked for that week by this point (`usual`): "91 y 49 lo usual", "Las que suele haber a
  estas alturas", "Navidad va 86% adelante de lo que suele haber reservado a estas alturas". The call for a campaign is
  made only when the weeks from the third on hold a fifth less than usual: "De principios de enero en adelante hay 62%
  menos reservado de lo usual: buen momento para una campaña."
- A week ahead is named when it is 5% or more away from a usual one, over as well as under: "Navidad va 13% arriba de
  una semana normal y la de Año Nuevo, 27%."
- "El domingo es el día que más pesa; el miércoles es el que va abajo." when the day under its usual is another one.
- On the phone the year's chart has no figures over its columns: the approved frame has none.
- Another month: "Mes anterior" stops at November 2026; a month over drops "Lo que viene"; a month not begun drops
  "Qué días cargan el mes"; a month ahead of the one in course notes "Diciembre va en curso: está contado hasta ayer."

Not on the page: "Resumen de servicio" (computer) does nothing yet.

## The weather is the sky during service (16 Dec 2026)

Found while connecting Ventas: a day was named by `clima.codigo`, Open-Meteo's code for the day, which is the worst
weather of its 24 hours. Of the fifteen real days, that named 10 Dec "niebla" (clear from 13:00 on), 11 Dec "nublado"
(clear), 13 Dec "llovizna" (partly cloudy; 0.2 mm fell outside service) and 28 Nov "lluvia" (overcast, dry while open).
`/api/semana` now carries `clima.servicio` for every day (`cieloDeServicio` in `src/clima.js`, from the hours 11:00 to
18:00 the answer already had): rain when it rains two of those hours or more (the worst of them), else the sky most
of them have. `app/adaptar.js` (`cieloDelDia`) uses it for the day page's weather when the day is not today in
service (today in service shows the hour's own sky, as before), for each day of the Semana page, and for the days of
Ventas. An answer without it falls back to `codigo`. The temperature is still the day's maximum, and the chance of
rain (`lluvia`) is still the day's.
