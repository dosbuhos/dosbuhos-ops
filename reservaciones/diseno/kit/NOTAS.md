# Pulso "versión final" (the ultimate mock-up) — working notes

Asked by Eric, Mon 14 Dec 2026 20:51: keep the v1 frames, make the ultimate version overnight, five more passes if needed;
think about how the app works, who the user is, the most useful information, UX, UI, professional display, other
professional apps; must NOT feel like a clunky vibe-coded dashboard. He is asleep: no questions, decide and build.

## Where things are
- v1 build: /tmp/mock/src/{kit,comun,datos,reservas-d,reservas-m,ventas-d,ventas-m}.mjs, build.mjs, shoot.mjs, canvas.mjs.
- Ultimate build: /tmp/mock/u/*.mjs (new kit, themes), same data (src/datos.mjs + u/datos2.mjs).
- Canvas: slug b2f8ddba-5998-4387-8cef-66587f3200c3, url https://claude.ai/artifact/P6pDRQcdcKEMKS2Z4SBCti,
  files in /home/claude/pulso-canvas/project. v1 boards have no `page`. Plan: pages = [final, v1]; give every v1 board
  and note "page":"v1"; new boards "page":"final"; launch {"view":"canvas","page":"final"}. Re-read the index right
  before sending it (rule). One artboard per publish call; index first with the first new artboard.
- House rules: /home/claude/dosbuhos-ops/UX.md (read it again if unsure). Key: phone first (360), readable over compact
  (names and notes get a full row and wrap, no narrow side columns), lists show / sheets edit (side panel on desktop),
  card = 4 to 6 lines and at most two actions, buttons full width or equal halves, one primary per screen, type scale
  title/body/small, colour = meaning (red needs a person now, amber to tidy, green done well, muted closed; kind colours
  never a status), filters behind one "Filtrar" button, tabs = the states things move through, urgent on top with a
  switch to "por hora", Spanish sentence case, dark mode with the same care, review at 360 dark / 390 light / 1366.
- Live app facts (reservaciones/README.md): phone first; roles: viewer (hosts) sees guests, never money; editor/admin
  also see Ventas. Statuses: Sin confirmar (red ✕), Confirmada, En mesa, Atendida, No llegó, Cancelada, Sin cerrar.
  Kinds: Restaurante, Visita guiada, Degustación, Picnic (kind colours live: #00909e #6f52cf #c0407c #2f6fd0; dark
  #199e9e #9085e9 #d55181 #5c7fe0). Experiences are an ESTIMATE from Stripe prepayments ("estimación"). Signals read from
  notes: Cumpleaños, Aniversario, Ocasión especial, Alergia o dieta, Bebé o niños, Movilidad, Mascota, Sombra.
  Sheet today: Llamar / WhatsApp / Correo / OpenTable, Reservó (channel, when), Prepago (experience, card country),
  Antes (visits, last, no-shows), Cuenta (managers), timeline Reservó-Llegó-Mesa-Salió, lead time.
  Notices: mesa doble, doble reservación, reagenda, faltó antes, sin mesa, sin teléfono, prepago sin reservación, sin
  confirmar hoy/mañana, grupos sin teléfono más adelante, días pasados abiertas. WhatsApp confirm text in guest's language.

## The idea
Pulso is two tools and each should look like what it is.
- RESERVAS = operational (hosts, floor lead; phone, during service): the current state, what needs a person, who is
  next. Three moments: Hoy (service) / Semana (the days ahead) / Meses (demand and what to promote). No history charts in Hoy.
- VENTAS = analytical (owner, managers): the answer, then why, then drill down. Resumen / Productos y vino / Horas / Huéspedes / Pagos.
Master-detail everywhere: a row opens its Ficha (bottom sheet on phone, side panel on desktop) without leaving the shift.
The pre-shift brief ("Resumen de servicio") is a first-class thing: share by WhatsApp or print.

## Look ("Etiqueta, sobria")
Calm tool, brand in the chrome only: wood bar, Bodoni for wordmark + screen title + the guest's name on the ficha
(like a place card). Everything else Archivo. Ink-and-paper data (one warm ink ramp for magnitude), colour ONLY for
status (red/amber/green/grey) and kind swatches (teal/violet/magenta/blue). "Ahora" = ink line + ink pill.
Type scale: display (Bodoni 30 desktop / 26 phone), title 17/650, body 15, small 13; figures condensed tabular 40/26/19.
4 px grid. Radius 12 sheets, 8 buttons. Hairlines, no shadows except the sheet.

## Frames (final page)
Phone 390: P1 Reservas·Hoy (light), P2 Ficha (sheet), P3 Resumen de servicio, P4 Reservas·Hoy dark (844), P5 Ventas·Resumen.
Desktop 1366: D1 Reservas·Hoy lista + ficha, D2 Reservas·Hoy mesas + resumen de servicio, D3 Reservas·Semana y meses,
D4 Ventas·Resumen, D5 Ventas·Productos y vino.
Must-haves first (P1, P2, P5, D1, D4), then the rest. Five passes: 1 structure, 2 hierarchy/density, 3 detail and
states, 4 rules audit (UX.md, contrast, 360/1366 overflow, touch targets, dark), 5 polish and copy.

## Progress log
- (start) research done: OpenTable design team (guest card must not take the host out of the shift; show what needs
  attention and when; stronger cues per note type), OpenTable shift overview / covers report (print and share), Resy
  (allergies first in tags; notes, tags, visit history), Toast (key metrics with % change that open the report;
  did revenue change because of guests, orders or average check), dashboard types (operational = current state, speed;
  analytical = depth, drill down).
- (21:15) Pass 1 written: u/base.mjs, r-datos.mjs, r-partes.mjs, r-tel.mjs (hoy, ficha, resumen), r-pc.mjs (hoy = lista +
  ficha; mesas = mesas por hora + resumen de servicio), v-partes.mjs (Ventas parts, not rendered yet). Renders: shots/u1-*.png.
  To fix next: Mesas view (ahora pill over hour labels; "libre hasta" text collides with next block -> tag "libre" by the
  table name; narrow walk-in blocks -> count only; replace status tabs by a title in Mesas view; add "Se desocupan pronto"
  table under it; collapse low-priority groups of the brief on desktop). Column "Pers." -> "Personas".
  Still to write: r-pc semana (D3), v-tel (P5), v-pc (D4, D5), dark phone, 360 check, contrast, canvas conversion.
- (later) Passes 1-3 done for all frames. Written: u/r-pc.mjs (hoy, mesas, semana, meses), u/v-partes.mjs, u/v-tel.mjs (resumen),
  u/v-pc.mjs (resumen, productos), u/audita.mjs (overflow / touch / clipped / tiny type: clean at 360, 390, 1280, 1366, 1440),
  u/contraste2.mjs (text pairs all >= 4.5 both themes; ramp d2 re-stepped to #908775 / dark #8a8273; pale marks get a 40% ink
  inner edge `T.borde`; kind swatch on Mesas blocks gets a sheet ring). Kind colours pass the dataviz validator on #fcfbf8 and #1e1a17.
  Frames to publish (11): r-tel:hoy, r-tel:ficha, r-tel:resumen, r-tel:hoy:oscuro, v-tel:resumen (390) and r-pc:hoy, r-pc:mesas,
  r-pc:semana, r-pc:meses, v-pc:resumen, v-pc:productos (1366, expand fill).
  Next: final visual look (dark phone, D1), copy read-through, convert with a u/ canvas script, publish page "Versión final".
- (later) All 11 artboards converted (u/canvas.mjs, u/medir.mjs; pixel-identical to previews; heights in u/marcos.json) and
  written to /home/claude/pulso-canvas/project/F-*.dc.html. Backup of the v1 index: /tmp/mock/canvas-v1-backup.json.
  Publish plan: list_files + read_file canvas.json first; index + F-reservas-pc-hoy in the first publish; then one artboard per call.
  Layout of page "final": row A y=0 desktop Reservas x 0/1446/2892/4338; row B y=2161: Ventas desktop x 0/1446, Reservas phones
  x 2992/3462/3932/4402, Ventas phone x 4972; title notes 340 above each row.
- (published) Canvas version 1797306178-e755: page "final" (Versión final, opens first) with 11 artboards F-*.dc.html, page "v1" with
  the 8 earlier ones. Six desktop pages also hold at 390/600/1024 (scroll boxes). All checks: u/audita.mjs 46 ok, u/contraste2.mjs,
  u/medir.mjs pixel-identical. Not done: no browser look at the published canvas itself (Chrome not connected).
  Remaining: final reply (link first), offer a handoff prompt to build it.
- (15 Dec 09:25) Eric asked (1) final and first proposal side by side: DONE, canvas version 1797348233-10fb: page "final" renamed
  "Primera propuesta y versión final" (row 1 y=0 Reservas pc: Main x0 + F hoy 1520, mesas 2966, semana 4412, meses 5858; row 2 y=3640
  Ventas pc: Ventas-escritorio x0 + F resumen 1520, productos 2966; row 3 y=7240 phones: Reservas-movil x0, F tel hoy 470, ficha 940,
  resumen 1410, oscuro 1880, Ventas-movil 2530, F ventas tel 3000); page "v1" renamed "La app de hoy" (4 captures).
  (2) "why did we get rid of the color? I like the beige and cream backgrounds but with the pops of color" -> bring colour back
  into the final version (colour with a job: accent, kind colours in charts and table blocks, sales lines), republish the 11 F-* files.
- (15 Dec 09:35) Colour pass on the final version (ink copy kept in /tmp/mock/u-tinta): tokens acento #0a6f7c (buttons, links, selected,
  "hoy"), dato #00909e (main series), datoF pale fill, s = teal ramp #7fb8c0,#49a8b4,#2e919f,#157380,#085660 (dark: #1a575b,#227276,
  #339399,#46b3b8,#89cccf; both pass the ordinal validator); Mesas blocks tinted by kind (mezcla); sales lines teal / violet / tan;
  walk-ins and last year stay warm neutral; status colours untouched. Eric also asked where "Por resolver" is: it was renamed
  "Atiende primero" -> renamed back to "Por resolver" (and "Por resolver en otros días" in Semana). Next: look, convert, republish 11 F-*.
- (15 Dec 09:35, published) Canvas version 1797348876-a75d: all 11 F-* artboards republished with colour, "Por resolver" label,
  day arrows (desktop: [<][Hoy][>] under the date; phone: arrows beside the date + "hoy" pill), first tab renamed "Día".
  Heights now: pc-hoy 1714, pc-mesas 1751, tel-hoy and oscuro 2785. Checks: audita 46 ok, pixel-identical conversion, contrast ok,
  ramps pass the ordinal validator. Ink version kept in /tmp/mock/u-tinta (and in the canvas history before 1797348836).
  Not built for other days: tomorrow's frame (the arrows are drawn, the day view for another date is not).
- (15 Dec 09:45, published) Canvas version 1797349515-d8b6: two HYBRIDS added on page "final" (renamed "Primera propuesta, híbrido y
  versión final"), each between its first proposal and its final version: Hibrido-reservas.dc.html (x1520,y0, 1440x2040) and
  Hibrido-ventas.dc.html (x1520,y3640, 1440x2095); final desktop frames shifted right (Reservas: 3040/4486/5932/7378; Ventas: 3040/4486).
  Sources: /tmp/mock/src/hibrido-d.mjs and hibrido-v.mjs (first-proposal kit + final components pre-inlined with enLinea; theme BEIGE =
  first proposal's beige ground instead of white sheets), built with `node build.mjs hibrido-d hibrido-v`, converted with
  `node canvas.mjs hibrido-d:Hibrido-reservas hibrido-v:Hibrido-ventas`, measured with mide-h.mjs.
  Eric's direction (09:37-09:43): Reservas day page = first proposal's black header + "Reservaciones de hoy" timeline with tabs
  (Todas/Por llegar/En mesa/Atendidas/Canceladas), the booking sheet on the right instead of Por resolver (panel tabs: Reservación |
  Por resolver 5), no action buttons in rows, no long run-on below; keep the final's 4 pages. Ventas = final version + first proposal's
  black header. Colour scheme: prefers the first proposal's beige to the final's white.
  Open: carry black header + beige to the other final pages (Mesas, Semana, Meses, Productos, phones) once he confirms.
- (15 Dec 10:00) Eric: hybrid Día is good; wants the WHOLE hybrid (all pages + phone) as one system, black header everywhere.
  Built: src/hib.mjs (pages Hibrido-reservas-mesas/-semana/-meses, Hibrido-ventas-productos, Hibrido-tel-reservas, Hibrido-tel-ventas;
  wrappers src/hb-<page>.mjs), plus u/ frames with theme beige (r-tel:ficha:beige -> Hibrido-tel-ficha, r-tel:resumen:beige ->
  Hibrido-tel-resumen; TEMA.beige in u/base.mjs). Canvas: new FIRST page id "hibrido" ("Híbrido") with 10 frames: row y=0 Reservas pc
  x 0/1520/3040/4560; row y=2500 Ventas pc x 0/1520, phones x 3220/3690/4160/4630. Page "final" back to first proposal + final only.
- (15 Dec 09:56, published) Canvas version 1797350166-e108: page "hibrido" (first, opens there) has the 10 hybrid frames;
  page "final" = first proposal + final version (no hybrids); page "v1" = today's app. own_file_count 30.
  Hybrid decisions: black header on every page (views in it; Lista/Mesas switch in it on the day view); beige ground, thin rules;
  day list = timeline with tabs, no row buttons, booking sheet on the right with tabs Reservación | Por resolver; phone: wood bar with
  Día/Semana/Meses + black header, "Por resolver, 5" and "Resumen de servicio" rows, timeline cards without buttons, tabs Todas /
  Por llegar / En mesa (Atendidas folded at the end, Canceladas in the footer). Not drawn in the hybrid: phone Semana/Meses/Mesas,
  dark mode, desktop Horas/Huéspedes/Pagos.
- (15 Dec 10:40) Eric: "take the hibrido criteria and apply it to the rest of the sections of the app so it's unified, including
  messages and reseñas; messages needs a lot of work, still confusing". Also saved skill app-redesign-review (he saved it).
  New kit files: src/mz.mjs (shared: banda/heroe/marcha/pilas/trazo/tabs/chips/panel/hoja/lin, cssZ + cssZf), src/mz-men.mjs
  (Mensajes: pages Hibrido-mensajes, -mensajes-equipos, -mensajes-tito, Hibrido-tel-mensajes, Hibrido-tel-conversacion),
  wrappers src/mz-<page>.mjs. Build: node build.mjs mz-<page>...; convert: node canvas.mjs mz-<page>:<page>; measure:
  node mide-h.mjs <page>[:390]. Sample data: 3 por atender (badge 3), 9 en contacto, 14 cerradas, $1.29 M en juego, 87 in 30 days
  (26 needed a person, 37 Tito alone of 49 chats, 24 mails no reply needed). No Mondays/Tuesdays as dates.
  Mensajes structure: Bandeja (one list, tabs Todas/Por atender/En contacto/Cerradas, team chips, card on the right with tabs
  Conversación | Por resolver 4) · Equipos (manager: per team table, money by tema, who has what, channels) · Tito (bot report).
- (15 Dec 10:57, published) Canvas version 1797353839-f7ed. Page hibrido re-laid out by section rows: Reservas y=0 (pcs x0/1520/3040/4560,
  phones x6200/6670/7140; reserved 7610/8080 for tel semana/meses), Ventas y=3540 (pcs x0/1520, tel-ventas x3160; if Horas/Huéspedes/Pagos
  are added use x3040/4560/6080 and move the phone to 7720), Mensajes y=6880 (pcs x0/1520/3040, phones x4680/5150), Reseñas planned
  y=10580 (pcs x0/1520, phones x3160/3630). Notes: th-reservas-pc, th-ventas-pc (y3200), th-mensajes (y6540); th-tel removed.
  Backup of index before this: /tmp/mock/canvas-hibrido-backup.json. base_version for next publish: 1797353839-f7ed.
  Still to do: Reseñas (pc Por responder + Qué dicen; tel), Ventas Horas/Huéspedes/Pagos, tel Reservas Semana/Meses.
- (15 Dec 11:01, published) Reseñas added: src/mz-res.mjs (pages Hibrido-resenas [page "Todas": list + review card], Hibrido-resenas-dicen,
  Hibrido-tel-resenas, Hibrido-tel-resena). Nav is two pages: Qué dicen | Todas (badge 3 = por responder); tabs Todas/Por responder/
  Respondidas. Sample: 4.6 on Google with 517, 36 in 90 days (4.67, +0.09), 3 por responder. Row y=10580 (pcs x0/1520, phones x3160/3630),
  note th-resenas y10240. After the 4th Reseñas publish the version is the one returned by Hibrido-tel-resena (see next line when logged).
  Left to do: Ventas Horas/Huéspedes/Pagos (pc), tel Reservas Semana/Meses. Then final checks and reply.
- (15 Dec 11:04, published) Ventas Horas / Huéspedes / Pagos added: src/mz-ven.mjs (pages Hibrido-ventas-horas, -huespedes, -pagos), row y=3540
  at x3040/4560/6080; tel-ventas moved to x7720. Reseñas published before (4 frames). Left: tel Reservas Semana and Meses (x7610/8080, y0),
  then final checks and the reply. Use the version returned by the Pagos publish as base_version.
- (15 Dec 11:07, published) Phone Reservas Semana and Meses added (src/mz-tel.mjs; x7610/8080 y0). Fixes republished: 44 px targets on the
  phone conversation sheet ("Pasar a otra persona", "Cambiar"), stars darkened to #a26f0b (3.97:1 on beige). Checks: audita-z.mjs on the 6 new
  phone frames (no overflow at 390, no target under 44, no clipped text, no type under 12); mide-h on every new frame (identical or 1-2 px
  from the table last-row rule; no overflow at 390/600/1024/1280/1366 for the 8 new desktop pages); text contrast pairs all >= 4.5;
  team colours pass the dataviz validator on #f6f4ee (ocre needs its label: it has one); teal/brick pair passes.
  Híbrido page now has 24 frames. Last version: the one returned by the Hibrido-tel-resena publish (after 1797354452-752b).
  NOT done: published canvas not viewed in a browser; 360 px and dark mode not drawn for the hybrid; phone pages for Mesas, Ventas
  (Productos, Horas, Huéspedes, Pagos), Mensajes Equipos/Tito and Reseñas Qué dicen; "Agregar un cliente" form; the Por resolver panel open.
- (15 Dec 12:05, published) Eric (11:57): show each person's mini CRM page in the mock-up, redesigned to track the stages of what they close.
  That page is the no-login list (reservaciones/src/lista-publica.js, /s/<token>; team link todo~~~~eventos). Before captures rendered from
  the real code with the sample data: /tmp/mock/antes-lista.mjs (node:sqlite + migrations) -> out/Antes-lista*.html -> PNGs uploaded as
  assets (/_blob/9304300b978b60ef6ca76c8e186ef4d5 por atender, /_blob/0b8988505aaad067f75727fabea9635b en contacto).
  New: src/mz-lis.mjs (pages Hibrido-lista [pc], Hibrido-tel-lista, Hibrido-tel-lista-conversacion). Row y=13340 on page hibrido:
  Antes-lista x0, Antes-lista-contacto x470, Hibrido-tel-lista x1140, Hibrido-tel-lista-conversacion x1610, Hibrido-lista x2200; note th-lista.
  Design: stage tiles with money in the dark header (Por atender / En contacto / Propuesta / Cerradas), list grouped by stage with a
  4-step strip per conversation and the last note, card with Recorrido (dates) above Etapa (dropdown preselected on the next stage).
  The Mensajes conversation card was reordered the same way (Recorrido above Etapa) and republished.
  NOTE: a version 1797357325-8d15 appeared between my publishes (11:55 local, like 1797351878 at 10:24): it seems to be the app saving on
  its own when Eric interacts; canvas.json was identical the first time. Still: re-read canvas.json before the next index publish.
  Use the version returned by the last publish (Hibrido-tel-conversacion) as base_version.
- (15 Dec 12:10, published) Eric (12:06): doubts the day calendar with mini bars on Meses (phone and desktop); "maybe show all the months,
  or a more consolidated view... I don't see myself taking a look at that screen". Agreed. New: src/mz-mes.mjs (Hibrido-reservas-meses-2,
  Hibrido-tel-meses-2): twelve months of people served in the dark header (with the same month of 2025 as a mark; real data has monthly
  guests since Oct 2025 in growth pos_daily_history), the month as five week rows (one long bar each, vs a normal week), Lo que viene
  (booked vs a year ago), Qué días cargan el mes (weekday averages vs normal), then how they arrive. No calendar. `pilas` in mz.mjs now
  draws `ref` marks. Canvas: Reservas row phones shifted +1520 (7720/8190/8660/9130/9600); new desktop at x6080, new phone at x10070;
  old Meses frames kept and retitled "(primera versión, con calendario)". Server index was identical to local before publishing.
  base_version for the next publish: the one returned by the Hibrido-tel-meses-2 publish.
- (15 Dec 12:25, published) Eric (12:12): approved the consolidated Meses ("works fine for me"). Asked whether Luis or Melanie could
  sign in and use the events CRM on their own "like it's part of Pulso", with a CRM menu section where each person opens their own CRM
  by login. Facts checked: Pulso gets {email, name, role} from the Hub (hub-auth.js); roles admin=Administración (only one with Ventas),
  editor=Gerencia, viewer=Anfitrión; EQUIPO in conversaciones.js maps keys to names only (no Google address), so a person-to-account
  table is missing; Hub grants on reservaciones: Diana, Melanie (never signed in), Michael, all editor; Luis has no Hub user.
  New: src/mz-crm.mjs (Hibrido-crm computer as Melanie; Hibrido-tel-crm phone as Luis, CRM only, no bottom tabs; Hibrido-tel-crm-equipos
  phone as Eric with five tabs). Page tabs in CRM: Las mías | <team> | Equipos (Equipos for Gerencia and Administración).
  mz-lis.mjs and mz-men.mjs only gained an export line. Canvas: same row as the personal list (y 13340), x 3720 / 4190 / 4660,
  note th-crm at x3720 y13000. Other frames still show a four-item menu. Decisions flagged: the name CRM, what Luis sees besides it,
  Equipos moving out of Mensajes, what happens to the no-login links. base_version: the one returned by the Hibrido-crm publish.
- (15 Dec 12:55) Eric (12:44): "go ahead and roll this app redesign out to the live app", with "a really careful plan" and "a way to
  check and recheck against the mock-up" so there is no back and forth later. Delivered the PLAN ONLY (nothing built, nothing pushed):
  Claude doc "Pulso redesign: rollout plan and fidelity checks" https://claude.ai/artifact/J9wwXHd1NDUr44UMR4ZhZb
  (doc id 8aeb2a56-68b9-4936-986d-ec447f9f2db2, body node dbf5f2b3-0b62, Status enum a15e9b2c-1141, last rev 7).
  Plan in short: port the kit's template functions and CSS into the app (no redrawing); Playwright harness serves public/ and answers
  /api/* with fixtures built from the mock-up sample, clock frozen on the sample day; per screen: text diff (zero), box-by-box diff
  (1 px), pixel diff (0.1%), widths, real-data states, roles, behaviour, contrast, then live in Chrome and on Eric's phone.
  Stages: 0 foundations, 1 Reservas, 2 Ventas, 3 Reseñas, 4 Mensajes and CRM (waits on decisions), 5 switch (all staff at once,
  old app reachable two weeks). New app built beside today's behind an admin-only preview switch.
  Facts found: public/ = app.js 158 KB, reservas.js, mensajes.js, resenas.js, graficas.js, app.css 113 KB, v2.css 57 KB (an earlier
  redesign layer, r2- classes), offline.js, sw.js (CACHE 'pulso-v13', BASE asset list: bump and extend at the switch); Archivo is
  self-hosted, Bodoni Moda is NOT in the app; today's app follows dark mode (9 media queries), the mock-up is light only; tests:
  node --test (18 files), npm run check = wrangler deploy --dry-run, .dev.vars exists for local dev; Playwright lives at
  /opt/npm-tools/node_modules/playwright; ot_reservations starts Sep 2026 so "Lo que viene vs a year ago" cannot be computed yet.
  NEXT, when Eric says start (must be in THIS conversation, the kit only exists in /tmp/mock): stage 0 step 1 = save the kit under
  reservaciones/diseno/. BEFORE committing: check the import graph (which of src/, u/, *.json, datos-sabado.mjs are needed), scan the
  data files for real guest names, phones or sales figures and leave those out, note that the scripts hardcode /tmp/mock,
  /home/claude/pulso-canvas/project and the Playwright path, and prove a clean copy rebuilds a frame byte for byte.
- (15 Dec 13:25) Eric: "Yeah, go ahead and start." STAGE 0, steps 1 and 2 DONE and pushed (dosbuhos-ops main, commit 7cb625d):
  reservaciones/diseno/ref (32 reference frames + fonts + marcos.json), diseno/kit (the generator: this folder minus out, shots,
  node_modules and the root data pulls; NOTAS.md = this file as of then), diseno/comparar (compara.mjs: text, boxes at 1 px, pixels
  exact; prueba.mjs self-test: 20 of 20). README in diseno/ and a section in reservaciones/README.md. Tests 96 pass, dry run fine.
  Found and fixed while freezing: the previews drew a line under the last table row and padding on the last column that the canvas
  removes (helmet rules with !important); build.mjs now appends the same three rules (LIENZO), all 30 kit-built previews equal their
  canvas artboard copies (0.000%, same height), and a clean copy of the kit rebuilds all 32 references byte for byte.
  Sample data checked: every guest is invented (example.com mails, 555 phones). Live check after the push through Claude in Chrome
  (connected now, "Browser 2", signed in to the Hub as Tito Alba, Administración): app loads, /api/semana 200, cache pulso-v13,
  app.css + v2.css, nothing changed. The Klaviyo tab in the MCP group was left alone.
  Plan doc rev 9: stage 0 "In progress", a log row, check 3 now "no pixel differs", and a paste-in prompt for new conversations.
  NOT DONE in stage 0: (1) look at the real canvas in Chrome and compare it with the saved references (never done; possible now);
  (2) one stylesheet from the two kits + Bodoni Moda and Archivo latin-ext in public/; (3) the shell and shared states (states must
  be drawn first); (4) fixtures: the sample as /api answers + clock on 2026-12-19 13:40 + a runner over ref/marcos.json (needs a
  route per frame); (5) the preview switch (admin only) and the service worker list. Decisions still open: see the plan doc.
- (15 Dec 14:05) Eric: "continue". STAGE 0, THE SINGLE STYLESHEET: DONE and pushed (commit 4870b55).
  reservaciones/diseno/unido/pulso.css (274,648 bytes, 26 KB gzipped), generated by `UNIDO=1 node build-u.mjs` in the kit
  (src/unido.mjs). With it all 32 frames compare equal to their references (text, boxes, zero pixels); a clean copy of diseno/
  regenerates the same bytes and passes 32 of 32; without UNIDO the kit still rebuilds the 32 references byte for byte.
  How: every final-kit style set gets an id q1..q11 (classes <id>-<class>, every element of a fragment carries the bare id, bare
  selectors fenced with :where(.<id>)); first kit in @layer k; ten selectors that differ in Ventas fenced with
  :where(body.s-ventas) / :where(body:not(.s-ventas)); four `.t` table rules of the Ventas views fenced by view
  (:where(body:is(.v-...))); a fragment inside a fragment keeps its own names and takes the outer id; hib.mjs wrote the wider
  body as a text edit of the inline style, now a rule (.d-dos) under UNIDO. The set id must not be a kit class (the final kit has
  `.fi`): hence q<n>, checked at build. compara.mjs now pairs a leftover box that has the same place, size and paint under another
  tag (<body> vs the shell's <div>). APP REQUIREMENTS that follow: <body class="s-<section> v-<view>">, phone and computer are
  different markup (choose by width in JS), fragments wrapped in a bare <div>.
  THE WORKING COPY: /tmp/mock is still where frames get drawn (canvas.mjs etc. are tied to it); after changing kit sources there,
  copy them to reservaciones/diseno/kit and run build-u with DISENO=/home/claude/dosbuhos-ops/reservaciones/diseno/.
  Plan doc rev 10: second log row. STILL NOT DONE in stage 0: look at the real canvas in Chrome; public/nuevo/ (fonts, pulso.css,
  shell, router, body classes); shared states (draw first); fixtures + runner (route per frame, clock 2026-12-19 13:40);
  the preview switch (admin only) and sw.js. Stylesheet debts: size (sets repeat), no hover/focus/media, opaque ids.
- (15 Dec 14:20) THE REAL CANVAS, looked at for the first time (Claude in Chrome, a new tab; JavaScript is blocked on claude.ai, clicks
  and screenshots work). The viewer's play button (top right, ▷) shows ONE frame at real size, a fill frame at the window's width;
  the dropdown at top left switches frames; a phone frame is shown whole, scaled to the window's height (about 18%).
  Check: full-size screenshots of Hibrido-reservas in play view (content width 1307) against the reference rendered here at 1307:
  51 of 51 patches of the header and chart, and 50 of 56 of the list and card, land at one offset within 1 px (the other 6 are
  repeated rows matched to a twin; median score 0.96). Phone frame Hibrido-tel-reservas at 18%: the whole reference matches at 0.978.
  So the references are what Eric sees. Method scripts: /tmp/lienzo/casa.mjs and casa.py (not in the repo).
- (15 Dec 14:50) Eric: "continue". STATES DRAWN and published (canvas version 1797364131-f29a; row y 15760 on page hibrido, note
  th-estados): Estado-tel-cargando x0, Estado-tel-sin-resultados x470, Estado-tel-error x940, Estado-tel-sin-senal x1410,
  Estado-tel-largos x1880 (phones), Estado-largos x2470 (1440). Source src/mz-est.mjs (cssEst: es-tira strip, es-msj message block,
  es-esq skeleton); the phone day frame is cut into bar / band / body / tabs and recombined; wording is today's app's.
  NOT references yet (not in ref/marcos.json, cssEst not in pulso.css) until Eric approves.
  Fixes found by the stress test, pushed (commit ffe860e): (1) `.fi { overflow-wrap: break-word }` in u/r-partes.mjs so a long
  address wraps in the guest card (a global rule on body broke "11.3%" in a Ventas table; `anywhere` changed the Mensajes card:
  neither is safe); (2) phone chart hour labels 11 -> 12 px (kit.mjs pulso, compacto): Hibrido-tel-reservas republished and
  re-saved as reference. All references re-saved (31 same to the eye), pulso.css regenerated, 32 of 32. comp-refs.mjs in the kit
  compares out/ with the references after a style change.
  OPEN QUESTION asked to Eric: kind colours differ, computer (first kit: Restaurante #008c99, Visita #7d5a9c, Degustación #bd8312,
  Picnic #b8583c) vs phone (final kit: #00909e, #6f52cf, #c0407c, #2f6fd0). Recommendation: phone takes the computer's.
  All other phone references are clean in the audit (no overflow, 44 px targets, nothing clipped, no type under 12 px).
  NEXT: after his OK on states and colours: add states to ref/ and pulso.css; then public/nuevo/ (shell, fonts, router, body
  classes, preview gate, sw.js) and the fixtures runner.
- (15 Dec 14:05) Eric: "Make the phone use the computer's colors." DONE everywhere: TEMA.beige.tipo in u/base.mjs and BEIGE.tipo
  in src/hibrido-d.mjs (teal #008c99, plum #7d5a9c, ochre #bd8312, brick #b8583c). It also recolours the computer's Mesas page and
  Ventas' "Tours y degustaciones" (same tokens). Seven references changed colour only; 11 artboards republished (canvas version
  1797365323-44fc); references re-saved, pulso.css regenerated, 32 of 32; commit 7698ddb.
  He asked what "Estados" meant: sent him the five phone states as pictures in the chat (/tmp/lienzo/envio) with one line each.
  Still waiting on his "ok" for them. José Luis signs in as joseluis@dosbuhos.com (already a Hub user, Spark only). Luis Quezada
  has no Hub user; asked whether he signs in as eventos@dosbuhos.com.
- (15 Dec 14:35) THE KIT RUNS IN THE BROWSER. navegador/unido-nav.mjs is enLineaU through the DOM (the set is found by an FNV
  fingerprint of its styles; build-u.mjs writes unido/conjuntos.json); navegador/vacio.mjs stands in for juice and cheerio.
  empaca.mjs bundles all 32 frames on the sample into diseno/app/muestra.js (entry generated from cierre.json, esbuild from
  reservaciones/node_modules, process.env.UNIDO defined as "1"). diseno/app/ = index.html + app.js: #/marco/<frame> paints one
  frame, anything else the day page by width (phone markup up to 699 px). Not served. comparar/app.mjs serves app/ + unido/ +
  ref/ on a free port and compares every frame: 32 of 32 (text, boxes, zero pixels). SERVIR=1 only serves. compara.mjs now
  forces a layout before waiting for fonts (a page painted by script asks for them late); self-test still 20 of 20.
  NEXT (stage 1, Reservas): the templates read the sample at module level (src/datos.mjs, src/reservas-d.mjs, u/r-datos.mjs).
  Write the data map (sample shape vs what /api/* answers), list what the frames show that the API does not have, and decide how
  the page modules take data and screen state (selected row, tab, day) before touching a template.
- (15 Dec 15:00) Eric, three messages while the shell was being proven:
  (1) "explain bullet 1": answered with the five phone states as pictures.
  (2) 14:27, FREE TABLES: he wants "when the next table is likely going to be available", from seating time and average stay.
  The approved computer Mesas page already has "Mesas que se desocupan"; the live app has nothing. DRAWN and published (canvas
  version 1797367112-c79c, end of row y=0, note th-libres): Hibrido-tel-reservas-2 x10540 (390x3151), Hibrido-tel-mesas x11010
  (390x2576), Hibrido-reservas-2 x11480 (1440x2090). Source src/mz-libre.mjs: bandaDia(modo, mas) takes extra facts; hib.mjs now
  exports B, FR, corta, cuerpoTel; the module throws if it stops assembling the phone day page exactly as hib.mjs does.
  Facts: "Mesas libres ahora 4 M1, PIC1, ARC1 y M4" and "Siguiente mesa libre 14:00 en 20 min, M7". Phone Mesas = two lists
  (Libres ahora, Se desocupan), no timeline: today's phone has the timeline, so keeping it is a decision to ask.
  NOT references yet. All 32 references still byte for byte; UNIDO 32 of 32; app 32 of 32.
  Real stays (growth D1, 316 visits): restaurant 1-4 people about 125 min, 5+ about 152, picnic 135, visita 79; the app assumes
  120 / 180 / 90. Marked seated and closed believably: Wed 45%, Thu 63%, Fri 23%, Sat 65%, Sun 48%.
  (3) 14:36, REMINDERS: "make the app remind them if they aren't seating them ... someone in charge of OT when the host doesn't
  work". Proposed, to draw: Encargado de OpenTable per weekday (gerencia sets it), web push to that person while a booking stays
  unmarked, a daily score for gerencia. Parrot cannot confirm seating: growth keeps closed checks only.
  Everything is written down in diseno/mapa-reservas.md (the data map for stage 1, with gaps A to D).
- (15 Dec 15:00, continued on my own by a scheduled check-in) REMINDERS DRAWN and published (canvas version 1797367993-5d3d; new
  row y=19440 on page hibrido, note th-avisos y=19100): Hibrido-tel-reservas-3 x0 (390x3173, the band says "Jessica lleva
  OpenTable hoy."), Hibrido-tel-aviso x470 (900, the notices as the phone shows them: 13:15 first, 13:30 repeat, 13:45 also to
  Michael), Hibrido-tel-porresolver x940 (1481, Por resolver opened: who carries it + Cambiar, the unmarked booking first with
  "Abrir en OpenTable" as primary, links to other days and to the score), Hibrido-tel-encargado x1410 (1111, sheet: one
  full-width field per day, Wed to Fri "Sin asignar", backup after 30 more minutes, who has notices on, "Mandar la liga"),
  Hibrido-tel-marcado x1880 (900, "OpenTable al día": yesterday 2 de 7, this week by day, last 4 weeks by weekday).
  Source src/mz-avisos.mjs (mz-libre.mjs now exports armar and bandaTel). Names are examples from the roster (personal table:
  Jessica líder de piso, Marcos mesero, Marina bar, Michael director de A&B ...). Phone audits clean, artboards equal previews.
  Pictures 9 to 13 sent to Eric. NOT references. Floor staff have no Hub accounts: activation by personal link is the plan.
  NEXT: stage 1 for real: finish reading public/reservas.js + the day part of app.js into mapa-reservas.md, then move the
  hand-written sample values out of src/datos.mjs and u/r-datos.mjs (see "How the kit will take real data" in the map).
- (15 Dec 15:20) STAGE 1, THE MECHANISM IS PROVEN. empaca.mjs also writes app/dia.js: the day page's modules as an iife wrapped in
  `export function construir(__DATOS)`, with datos-sabado.mjs replaced by a virtual module that reads __DATOS (esbuild plugin
  deFuera; DATOS = DIA, AHORA, RESERVAS, WALKINS, EXP) and app/muestra-datos.json (the sample as JSON). app.js route #/dia/<frame>.
  comparar/app.mjs: 32 of 32, then the two day frames from data equal their references, then a changed day (Emily Carter
  renamed, +5 people) is followed. FIJOS=1 node app.mjs lists what still comes from the sample when every row differs: the list
  of 13 is in diseno/mapa-reservas.md ("How the kit takes real data"). That list is the work: one item at a time, in /tmp/mock,
  rebuild all frames and cmp against diseno/ref (32 byte for byte) after each.
  Also: Por resolver frame got the ✕ (hide until tomorrow) today's app has; mapa-reservas.md has today's rules to keep
  (tipoReserva, estadoDe, nombreDe, ocupacion, porResolverDia) and what today's page shows that the frames do not.
- (15 Dec 15:45) STAGE 1, ITEMS 1 TO 8 DONE (scheduled check-in). New inputs in datos-sabado.mjs: CLIMA, SEMANA, LEIDO (DATOS in
  empaca.mjs lists them). New modules: src/dia.mjs (date, clock, weather, data age; imported by datos.mjs too, so it must not
  import datos.mjs) and src/dice.mjs (next arrival, walk-in and cancelled sentences, the two link rows, nCanceladas). kit.mjs
  pulso() labels "ahora HH:MM" from ahoraMin; comun.mjs barra() takes its note from dia.mjs. /tmp/lienzo/verifica.sh rebuilds
  every frame and compares with the references: 32 of 32 after each step. app.js: #/dia/<frame>/<file> loads another day's
  JSON, and sets data-listo on <html> when painted; compara.mjs waits for it (the app paints after load on that route).
  app/otro-viernes.json (not committed) = a made-up Friday at 15:10: both devices paint it. Lesson: do not inject HTML into
  the shell from a test, a full-page screenshot crosses the phone breakpoint for an instant and the shell repaints its route.
  New wording written by rule and not on any frame is listed in mapa-reservas.md for Eric's look. LEFT: items 9 to 13.
- (15 Dec 16:20) STAGE 1, THE DAY SECTION NO LONGER HAS ANYTHING TYPED (scheduled check-in). Items 9 to 12 and two the list
  missed: SELECCION / SELECCION_TEL (confirmation numbers; r-datos exports elegida, elegidaTel; hibrido-d compares by id), the
  per-guest MAS and VISITAS tables are gone (sample rows carry id, creada, confirmada, pais, ultima, antes, exp by name; r-datos
  detalle() says them; datos.mjs tipoDe is the app's tipoReserva regex and keeps the raw row as r.o), URGE is urgeDe() (one rule
  per reason, reproduces the five sample texts), weekday words + muestras + NORMAL (TIPICO) + MESAS (ORDEN) are inputs, LIBRES
  is derived (reproduces M1 17:00, M4 14:00, ARC1 14:30, PIC1 15:00), breve's busiest-hour sentence is a rule. DATOS in
  empaca.mjs: DIA AHORA RESERVAS WALKINS MESAS CLIMA SEMANA NORMAL LEIDO SELECCION SELECCION_TEL. app/dia.js now returns five
  views (day + Mesas on the computer; day, ficha, resumen on the phone): 5 of 5 equal their references from data. FIJOS mutates
  everything (names too): no fault, only scales and chance matches left. The 8 frames waiting for approval (free tables,
  reminders) still build byte for byte. New wordings are listed in mapa-reservas.md. Gap E: the API has no list of tables.
  NEXT: the adapter (app/adaptar.js): /api/semana answer + clock -> the input above; fixture shaped like the real answer.
- (15 Dec 15:30) THE ADAPTER. diseno/app/adaptar.js: adaptar(respuesta de /api/semana, { fecha, ahora, seleccion }) -> the day's
  input (times to the winery's clock, UTC-6 fixed; WMO code -> word and icon; SEMANA from dias[]; MESAS from r.mesas or the
  day's parties). comparar/muestra-semana.mjs writes the sample as the API would answer it WITH the planned fields
  (historial.antes, confirmada, dias[].normal {total, medias}, clima.atardece, mesas). app.mjs: adapted + built = the same HTML
  strings as from the sample, 5 views. Kit guards added for real data: apellido may be '' (full name in nombre), no_show out of
  vivas (state nollego, no chip yet), CLIMA null or without atardece, LEIDO null, walk-in without table.
  NOT DONE: the five additive fields in the Worker (served code: do it with the preview), the states for a past day, a day
  ahead, a closed day, an empty day, no-show and sin cerrar (draw first), bookings with no time or no table, behaviour
  (tabs, selecting a row, day arrows, Lista/Mesas), fetching, offline, the admin-only preview. NEXT BEST STEP: run adaptar +
  construir over real answers of /api/semana (anonymised in the page, via Chrome) to find what breaks on real days.
- (15 Dec 16:20) REAL DAYS. Read 3 weeks of the live /api/semana through Chrome (console.log in chunks + read_console_messages;
  javascript_tool output is cut at ~1 KB and blocks anything that looks like cookies: avoid "=" and ";"), anonymised IN THE PAGE
  (sizes only) -> comparar/dias-reales.txt (Adler-32 per part), dias-reales.mjs (semanasReales, enElMomento(semana, fecha, ahora,
  {campos})), reales.mjs (build check 625 pages; VER=1 paints 900 screens; FOTO=1 keeps PNGs in app/real-*), servir.mjs.
  Kit rules added, all 32 refs byte-identical, the 14 frames waiting for approval identical too (canvas.mjs output equals the
  canvas files except the __ALTO__ height placeholder; restore the dc files after such a check): cuantos/punto in dia.mjs; aqui /
  enSitio / state 'llego' ("Ya llegó") in datos.mjs; PIDE/pideDe (today's SENALES); hasta()/pasada in r-datos (a party never
  marked gone keeps its table); lanes + clamp in mesasHora; summary groups hidden when empty; "Sin mesa"; same-day bookings not
  asked to confirm; pulso guards. build-u.mjs appends an APP block to pulso.css (phone width 100%, .cd-1 wraps).
  adaptar.js: enElDia (a step marked on another day reads as not marked), telefono(), sinNombre, seg.
  FOUND, NOT DECIDED: created (unconfirmed) is the norm in real data (53 of 60) so the page is mostly red; "Primera visita" is
  only true since 2 Sep; long notes make tall rows; today (Tue) is closed. NEXT: draw closed day / past day / day ahead / empty
  day; gaps A-E in the Worker; behaviour (tabs, selection, arrows); Por resolver port with its screen.
- (15 Dec 17:10) OTHER DAYS, DRAWN (scheduled check-in). Eight frames on the canvas, page hibrido, new row y=23100 (note
  th-dias y=22760): Dia-tel-cerrado x0 (2075), Dia-tel-pasado x470 (2130), Dia-tel-adelante x940 (1586), Dia-tel-vacio
  x1410 (1172), Dia-cerrado x2000 (1474), Dia-pasado x3520 (1357), Dia-adelante x5040 (1362), Dia-vacio x6560 (902).
  NOT references. Canvas version after the last publish: 1797376161-eac0, 76 files.
  New inputs in datos-sabado.mjs: HOY, CERRADO, VINIERON (DATOS in empaca.mjs lists them); CLIMA.lluvia. dia.mjs exports
  MODO (hoy | pasado | adelante) and enCuantos; datos.mjs: a booking of a past day is 'sincerrar', one of a day ahead is
  never late; reservas-d ESTADO has nollego and sincerrar; r-datos urgeDe for sincerrar (two texts: with and without an
  arrival), urgentes over vivas when the day is not today; r-partes ficha: a past day has no contact buttons and "Abrir en
  OpenTable" as its button, the amber box for sincerrar is an inline style (a rule in cssR would change two references);
  dice.mjs: tipoV (a plain 0, never "0 en 0 grupos"), "alergia o dieta", the sentences for nobody booked.
  src/mz-dias.mjs is the page (evaluated once per day, exports tel and pc); src/mz-partes.mjs holds cssEst, msj, tira
  (moved out of mz-est.mjs); otro-dia.mjs kitCon(datos, modulo, nombre) bundles the kit with another day's data (esbuild
  from the app: DISENO=<repo>/reservaciones/diseno/ when run from /tmp/mock); dias-de-muestra.mjs has the four days.
  The served day is "yesterday seen at 11:20" because in the real days OpenTable had closed every past booking by itself.
  otros-dias-reales.mjs: the states over the real days: 45 pages build and land right, 180 screens painted, nothing new.
  build.mjs exports documento(); comparar/medir.mjs is the in-page measuring function (reales.mjs imports it).
  app/adaptar.js: follows today's diaElegido (a day without service lands on the next with service), gives HOY, CERRADO,
  VINIERON, CLIMA.lluvia; past days of the week carry vinieron.conReserva.
  Checks at this point: verifica 32 of 32; the 14 older frames waiting for approval rebuild identical but the height
  placeholder; UNIDO 32 of 32; app.mjs 32 + 5 + adapter; reales 625 pages / VER 900 screens clean.
  NEXT: Eric's OK on the eight; then gaps A-E in the Worker, behaviour (tabs, selection, arrows), the Por resolver port.
  Pushed as 3dc9d21 (rebased over two Spark commits). Live after the push (Chrome, 17:25): the app loads, opens on Wed 16
  because today is closed, /api/semana 200, app.css + v2.css, cache pulso-v13, nothing under diseno/ is served (404).
  Plan doc rev 21 (log row .22179, checklist item .23040 = OK on the eight frames). Pictures 16 to 20 sent to Eric.
  comparar/muestra-semana.mjs now writes vinieron on days already served, as the API does. Tasks: #102 done, #105 the
  day page's behaviour in the shell, #106 gaps A-E in the Worker + the admin-only preview.
- (15 Dec 17:40) ERIC CHANGED THE RULES OF THE ROLLOUT. His words, 17:32 to 17:36: "whats the link to pregiew", "i thought we
  were making this mockup change live?", "lets just push it all to live", "i dont need to preview". So: NO preview step for
  him and NO waiting for his OK on frames (pictures 1 to 20 included: build with my defaults, he corrects what he sees
  live). What I told him: flipping everything tonight would break the app (only the Reservas day page reads real data and
  nothing takes a tap; the other sections are sample data; Wednesday is a service day), so each section goes live FOR
  EVERYONE as soon as it runs on real data and handles the daily work, Reservas first, with today's version one tap away
  until the new one covers everything. TARGET I GAVE: the new Reservas day page live for everyone by Thursday 17 Dec
  service; I owe him a status message Wednesday evening. The behaviour work (#105) is now part of getting Reservas live.
  Still hold: role limits (hosts never see money or Ventas), no Monday/Tuesday as service days, guest data out of my
  context, CLAUDE.md (tests, dry-run, push to main, live check), never break today's app for staff.
- (15 Dec 17:42) AND THEN: "nobody's using the app, so you can just flip it all." (Eric, 17:39, after I explained what a flip
  would show). So the flip happens TONIGHT, for everyone. What I told him it will be: Reservas day page = new design on real
  bookings; every other screen = new design with the sample data, marked "datos de muestra", each with a link to its real
  data; today's app kept whole at /reservaciones/antes. Then each screen gets wired to real data, live. I message him when
  it is flipped. Plan: public/index.html becomes the new shell (assets in public/n/), today's page moves to
  public/antes.html (its files stay at the root), nav between screens works, hosts get no Ventas, sw cache bumped.
- (15 Dec 17:55) NO SAMPLE DATA. Eric: "Why would you need sample data? Why can't you just make it work on the live data?" So
  nothing invented is published: a screen is connected to /api/* or its link opens today's screen at antes#… What I told
  him goes live tonight: Reservas day page on real bookings (day changes, opening a booking, WhatsApp, call, email);
  Semana, Meses, Ventas, Mensajes, Reseñas = today's screens with real data until each new one is connected. Order to
  connect, told to him: Semana and Meses, Ventas, Reseñas, Mensajes, CRM ("a few hours each, so the whole app is days").
- (15 Dec 18:20) THE FLIP, BUILT. public/index.html = the shell (generated by diseno/publica.mjs from app/index.html);
  public/n/ = app.js, adaptar.js, dia.js, pulso.css, fonts (generated, committed, 837 KB; muestra.js is NOT published);
  public/antes.html = today's app (git mv), served at /antes (its marca links back to ./, its slash script only strips
  /antes/); sw.js CACHE pulso-v14 with both lists. Cloudflare assets: /antes 200, /antes/ and /antes.html 307 with a
  relative Location, /index.html 307 to /; the Hub prefixes relative redirects with /reservaciones.
  The eight Dia frames became references (ref/Dia-*.html, 40 rows in ref/marcos.json, kit/otros-marcos.mjs, set q12 in
  pulso.css, additive). empaca.mjs: construir() -> { vistas, otroDia }. Hooks: gancho(k, v) in src/dia.mjs writes data-<k>
  only under UNIDO (data-id on computer rows and phone cards), so references stay byte-identical.
  Shell (app/app.js): #/reservas[/<date>][/mesas][/r/<conf>][/resumen]; old hashes #r #v #c #e pass on to antes<hash>;
  #/ventas #/mensajes #/resenas #/crm -> antes#v, antes#c, antes#e, antes#c/30/equipos; #/marco and #/dia only on
  127.0.0.1/localhost. Wired: nav, Día/Semana/Meses (the last two -> antes#r/<date>), day chips, week arrows, date
  picker, Actualizar, rows/cards by data-id (panel / phone sheet, scroll kept), phone summary, Lista/Mesas (computer),
  Nueva reservación and Abrir en OpenTable (Guest Center, that date), WhatsApp ES/EN, Llamar, Correo, #porresolver ->
  antes#r/<date>, Ventas hidden without yo.ventas, refresh every 2 min and on visibility, failure screen with a link to
  antes. INERT: state tabs, type chips, Filtrar, Buscar, the computer's Resumen de servicio, the phone's Mesas view, the
  Mesas page's buttons. adaptar.js: CERRADO only on the landing day (first service day after today).
  Two things the local smoke test showed, fixed in the kit: the weather line with no text (CLIMA null) is left out
  (mz-dias, hibrido-d, reservas-m), and the legend item "Un <día> normal" shows only with a curve (hayNormal in dice.mjs;
  hibrido-d, reservas-m, r-partes, mz-dias). References unchanged (the sample has both).
  comparar: servir({ publico, api }) serves public/ like the Worker's assets; flujo.mjs walks the published app on real
  anonymised days (owner and host, computer and phone), 47 steps; app.mjs compares the Dia frames through
  #/dia/<vista>/<archivo>; reales.mjs skips the views a day does not have.
  Checks before the commit: verifica 32 of 32; the eight Dia previews equal ref/; UNIDO 40 of 40; app.mjs 40 + 5 + adapter;
  flujo 47 of 47; reales 625 pages, VER 900 screens clean; otros-dias-reales 45 days, 180 screens clean; prueba; npm test
  96; dry run 247.60 KiB. Local Worker (wrangler dev): / paints v-Dia-cerrado (a Tuesday) at 1440 and 390, no errors.
  Added before the commit (review of the shell): a 401 or a 200 that is not JSON (the Hub's sign-in page) is "Tu sesión
  terminó" with "Volver a entrar" (reload); the page's own two-minute read failing keeps the day on screen, repainted
  from the last answer at the time it is now, so "leído hace" says its age (pintar(true) -> dia(resto, calla)); sw.js
  no longer keeps a non-JSON answer as the copy of an API address. flujo.mjs block F covers the three: 53 of 53.
  The old app's Reservas tab (public/app.js, armazon) now leads to ./#/reservas, like its logo: one Reservas. Checked on
  the local Worker from antes#c, antes#e (phone) and antes#r/<date>.
  NEXT: commit, push, live check, tell Eric; then Semana and Meses on live data. Owed: a status message Wednesday evening.
  Not looked at: WebKit/iPhone, dark mode. Still to do on the day page: filters (kit input), Por resolver's ten rules, the
  computer's summary, the phone's Mesas, Filtrar/Buscar, gaps A-E, the drawn loading/error/offline states.
- (15 Dec 18:30) FLIPPED AND LIVE. Commit 6133ad8 (rebased over three Spark commits), Workers Builds "reservaciones" success at
  00:19:22Z. Live check in Chrome as Eric (guest text masked in the page before any screenshot): /reservaciones/ paints
  s-reservas v-Dia-cerrado, Wed 16 Dec, 3 rows, pulso.css, no console errors, fonts loaded; day chip -> v-Dia-adelante
  without the closed-today note; a row opens its panel; Abrir en OpenTable and Nueva reservación open Guest Center on that
  date; week arrows both ways (Wed 9 Dec as a served day); Semana -> /reservaciones/antes#r/<date> (the old app with data,
  its Reservas tab = ./#/reservas, its logo = ./); #c/30 -> /reservaciones/antes#c/30; /antes/ -> /antes; /index.html ->
  /reservaciones/; at 390 px (an iframe: resize_window does not narrow this Chrome) v-Dia-tel-cerrado, no sideways
  scroll, card -> sheet -> close, summary -> back, Semana -> antes; WhatsApp link wa.me/<digits>?text=Hola…, Llamar and
  Correo (Gmail compose) on the one Wednesday booking that has a phone. The service worker: v14 waits while the page
  keeps making requests and takes over after about a minute of quiet (cache pulso-v13 gone); before that, online use is
  unaffected (network first). Plan doc rev 22: status section at the top (.23245), log row .24090, note under "What Eric
  does" (.24633). Tasks: #105 done; #106 gaps A-E (no preview); #107 Semana and Meses; #108 what is inert on the day
  page; #109 Ventas, Reseñas, Mensajes, CRM. This entry is newer than kit/NOTAS.md in git: copy it with the next commit.
  NOT CHECKED: iPhone Safari/WebKit, dark mode, a host's sign-in on the live site (covered by flujo.mjs block B only).
  OWED: status message to Eric Wednesday 16 Dec evening. NEXT: Semana and Meses on live data.
- (15 Dec 21:00, scheduled follow-up) SEMANA ON LIVE DATA, BUILT. Two typed sample values were live on every new page since
  the flip and are fixed here: the "3" on Mensajes and the "E" of the signed-in user (src/comun.mjs, u/base.mjs). Both
  are inputs now (YO, MENSAJES in datos-sabado.mjs; mensajesN() and yoEn() in src/dia.mjs); the adapter gives YO from
  r.yo.nombre and no MENSAJES (no badge until Mensajes is connected). dias-de-muestra.mjs carries both for its frames.
  Worker (additive): src/pronostico.js normales(db, hoy) -> dias[].normal { total, muestras } in /api/semana (the average
  of vinieron.total per weekday over 13 weeks; Parrot counts are trusted since 4 Nov, so about six samples today).
  Kit: SEMANAS and PENDIENTES are inputs (facts per day; what waits on other days). u/r-datos.mjs derives semanas,
  pendientesDias, abiertasDias, nPendientesDias; u/s-dice.mjs says every sentence (tituloSemanas, heroesSemana,
  escalaSemanas, hayNormalSemanas, contraNormal, diceDia, encabezado, conEstimacion, pendientesTxt, abiertasTxt/Boton);
  FESTIVOS and masDias in src/dia.mjs; hib.mjs, u/r-pc.mjs and mz-tel.mjs take them; gancho('fecha') on rows and
  gancho('id')/('fecha') on the panel's buttons. All 40 references byte-identical; pulso.css unchanged.
  empaca.mjs: DATOS + SEMANAS, PENDIENTES, YO, MENSAJES; vistas + Hibrido-reservas-semana, Hibrido-tel-semana.
  app/adaptar.js: adaptarSemanas(semanas, actual); code 2 is "algo nublado". app/app.js: #/reservas/semana[/<date>],
  dosSemanas(), a week's answer kept under each of its days, semana(d, viejaVale), noCargo(), the click handler split by
  page. comparar: muestra-semana.mjs semanasDeMuestra() (the week sample as two answers), app.mjs 7 views from data and
  the adapter on both, flujo.mjs block G (70 steps), semanas-reales.mjs (192 views, 288 screens).
  Set aside in semanas-reales.mjs VER: "textos encimados" of .heroe-n / .m-heroe-n (line-height .8: the boxes of the big
  figures reach into each other when the sentence is short; the ink does not; looked at in two screenshots).
  Checks: verifica 32 of 32; 8 Dia previews = ref; UNIDO 40 of 40; app.mjs 40 + 7 + adapter; flujo 70 of 70; reales 625
  pages / 900 screens; semanas-reales 192 / 288; otros-dias-reales 45 / 180; prueba; npm test 97; dry run 248.38 KiB;
  local Worker: /api/semana carries normal, the week page paints at 1440 and 390 with the marks and the comparisons.
  sw.js CACHE pulso-v15. NEXT: commit, push, live check, tell Eric; then Meses.
- (15 Dec 19:20 Chicago / 16 Dec 01:20 UTC) SEMANA LIVE. Commit 7f67236 (rebased over Cava and spark-equipo commits), build
  "reservaciones" success 01:12:38Z. Live check in Chrome (the Hub session there is "Tito Alba", admin: the bar's initial
  is T, which also shows the typed E was wrong): /api/semana carries normal (Wed 47, Thu 56, Fri 52, Sat 76, Sun 101; six
  samples each); #/reservas/semana paints v-reservas-semana, "Del 16 al 27 de diciembre", 10 rows, marks and "% que un día
  normal" on every row, no badge on Mensajes, no console errors; the 8 panel buttons open Guest Center on their dates
  (tomorrow's two have no phone); a row opens its day; Semana from a day returns; two weeks back ("Del 2 al 13 de
  diciembre", personas atendidas) and ahead ("Del 30 de diciembre al 10 de enero"); Esta semana; Día. At 390 px (iframe):
  v-tel-semana, no sideways scroll, a card opens its day, the arrow works. Service worker pulso-v15 took over.
  Plan doc rev 25: status bullets say Semana is live, log row .24967. Task #107 is now Meses.
  SEEN, NOT MINE: every push now gets a second "Workers Builds: dosbuhos-ops" check from Cloudflare account 07778dc6
  (cabosari's empty default account), failing since Spark's cea33a2; the real account's build of that Worker succeeds.
  Someone connected the repo to a Worker there. Told Eric; nothing changed by me.
  NOT CHECKED: iPhone Safari/WebKit, dark mode, a host on the live site. OWED: status to Eric Wed 16 Dec 18:00 (scheduled).
  NEXT: Meses (needs a month answer from the Worker: see task #107), then Ventas, Reseñas, Mensajes, CRM.
- (16 Dec 02:10 UTC) MESES, STEP 1: THE MONTH'S ANSWER. New GET /api/mes?m=YYYY-MM (src/mes.js, test/mes.test.js; /api/meses
  already exists for the old app's "próximos meses"). Counts only, no names, no money, every role. It gives: dias (whole
  weeks around the month: vinieron {total, conReserva, sinReserva}, reservadas, reservas, noLlegaron, canceladas, and from
  today on sinConfirmar, sinReservar, grupos; normal), anio (12 months of RESTAURANT guests: Wansoft's daily history +
  Parrot's DINE_IN customers on trusted days; null when under 90% of the month's days are counted; antes = the same month
  a year earlier), aLaFecha (this month until yesterday vs the same days a year earlier), ritmo (7 weeks ahead: people
  booked; antes = null until the feed is a year old, Sep 2027), horas (a usual day per weekday by the hour, 8 weeks),
  comoLlegan (people in the last 90 days or since 4 Nov: sinReserva, enLinea, telefono), anticipacion (bookings by days
  ahead). gruposSinTelefono is exported from manifiesto.js. npm test 99.
  REAL DATA, read as aggregates on 16 Dec: Wansoft guests per month Sep 2022 to 7 Aug 2026 (2025-12: 766; 2026-01..07:
  834, 752, 922, 996, 935, 622, 872); Parrot from Aug 2026, guests trusted since 4 Nov (Nov: 1,052; Dec so far: 421);
  so Aug, Sep and Oct 2026 have no count. OpenTable bookings start Sep 2026: nothing "a year ago" yet.
  PLAN FOR THE KIT (not started): one input MES in datos-sabado.mjs = { mes, semanas (rows of day facts like SEMANAS),
  reservas {total, noLlegaron, canceladas}, anio {base: 'todos' | 'restaurante', meses [[YYYY-MM, people|null, antes|null]]},
  antes {modo: 'cierre' | 'fecha', valor, este}, ritmo [{desde, hasta, res, antes|null, nota?}], llegadas, comoLlegan
  {dias, filas}, anticipacion }. Words by rule, the sample's included: "22 días de servicio en el mes. Van 13.", the hero
  and its four facts, the three DICE sentences in src/mz-mes.mjs (the weak served week and the weeks ahead under a usual
  week; pace against a year ago only with antes, then "De mediados de enero en adelante casi no hay reservaciones…" when
  the weeks from one on hold under 10 people; the heaviest weekday and whether it runs low), the "A qué hora llegan"
  sentence in u/r-pc.mjs (shares of the peak hour at 11:00 and 12:00), the windows ("últimos N días"), the note under
  anticipación, the footers (which months of last year exist; which of this year have no count). Week notes by FESTIVOS
  unless the input gives one; the sample gives 'Fin de año' in the table and 'Año Nuevo' in "Lo que viene". pilas() must
  take a month with no count. Other months than the current one need their own wording (served month, month ahead).
  Live differences to say on the page: the chart is restaurant guests ("Personas en el restaurante, doce meses"), the
  comparison with last year is to date ("Diciembre de 2025, a estas alturas"), and no "hace un año" in Lo que viene.
- (16 Dec, later) MESES, STEP 2: THE PAGE ON LIVE DATA, AND THE FORECAST. Done in the kit, the adapter and the shell;
  see diseno/README.md ("The Meses page") and mapa-reservas.md ("Meses (16 Dec 2026): live", "The forecast counts the
  people who book late") for what the page shows and says.
  Kit: MES in datos-sabado.mjs (the sample month as facts; notas for the two week notes the frame has that the rule
  would not say: '' for 9–13 Dec, whose rule is "Día de la Virgen", and 'Fin de año' where the rule says "Año Nuevo");
  u/r-datos.mjs elMes (weeks with a day of the month, totals, weekdays, year, weeks ahead; a served day with no count
  adds nothing and is compared with nothing); u/m-dice.mjs (every sentence, for a month in course, over, not begun,
  with no count); src/mz-mes.mjs and the three lower panels of u/r-pc.mjs turned into rules; gancho('fecha') on a
  week's row; MES in empaca's DATOS and two more views. The old typed mes/mesTotales/ritmo in r-datos stay for the
  superseded frames (never served). The phone's year chart prints no figure over its columns: the mock-up's code meant
  to (lowest, highest, this month) but its rot() was overridden by the spread, and the approved frame has none.
  WHAT REAL DATA SHOWED (all fixed before going live): (1) the week that has today was not "esta" on a Monday or
  Tuesday (it asked for a day of service being today); (2) the weeks ahead read 30% under a usual week because bookings
  made later were not expected: the Worker's forecast gained porReservar (commit 05037e2) and the three adapters fold it
  into sinRes with tardias; (3) "a year ago" by calendar days set 10 counted days against 9 (7 Dec 2025 has orders
  and no guest count): /api/mes pairs each day with the same weekday 52 weeks before (contraAnio); (4) a week row
  with no day of the month (30 Nov to 6 Dec in November); (5) "el promedio de los últimos tres meses" while there
  are six weeks of counts; (6) "se cambió el punto de venta" typed as the reason of any month with no count: dropped;
  (7) "Van 0."; (8) a month in course among the twelve of a month ahead looked like a collapse: a note says it.
  Checks: verifica 32 of 32; the 8 Dia previews = ref; UNIDO 40 of 40 (pulso.css 292,509 bytes, unchanged); app.mjs 40
  of 40, "el día desde datos: 9 de 9", the adapter "las 9 vistas salen idénticas" (the month as an answer of /api/mes
  with the sample's year, notes and typed week note set back); flujo.mjs 90 of 90; reales.mjs 625 pages / VER 900
  screens; semanas-reales 192 views / VER 288 screens; meses-reales 19 cases / VER 114 screens; otros-dias-reales 45
  days / 180 screens; prueba OK; npm test 100; dry run 261.38 KiB. All with 0 findings.
  NEXT TIME A SCREEN GOES ON LIVE DATA: read the live answer first and print what the page SAYS with it (DICE=1 in
  meses-reales.mjs) before trusting the frame's sentences; the sample's sentences were written for the sample's numbers.
- (16 Dec 02:50 UTC) VENTAS, PLAN AND WHAT THE LIVE DATA IS. Frames: Hibrido-ventas (Resumen), -productos, -horas,
  -huespedes, -pagos (1440) and Hibrido-tel-ventas (390: one page; its "Ver más" rows point at the four sub-pages,
  which have no phone frame). Drawn by src/hibrido-v.mjs (band bandaV + u/v-pc.mjs hojaResumen), src/hib.mjs
  (productos, tel-ventas), src/mz-ven.mjs (horas, huéspedes, pagos), parts in u/v-partes.mjs, sample V in
  src/datos.mjs (line 104).
  LIVE: GET /api/ventas?p=dia|semana|mes|anio&d= (src/ventas.js; owners only) already answers almost all of it:
  total {neto, conIva, cuentas, comensales, sinConteo, ticketComensal, ticketCuenta, descuentos, sinCobro, propinas,
  eventos} (minor units: divide by 100), vs {anterior{antes,pct}, anio{antes,pct}, comensales}, serie[] per day
  {fecha, futuro, neto, cuentas, comensales, anterior, anio}, tendencia[12] {semana, parcial, neto, comensales, anio},
  horas[] {fecha, hora, cuentas, neto}, lineas[] {id, nombre, neto, categorias[]}, productos[<=80] {nombre, categoria,
  linea, cantidad, neto}, productosTotal, pagos[] {tipo, pagos, monto, propina}, reservas[] by estado {reservas,
  personas}, sinReserva, abiertas, canales, cobroRed, diferencias, vip[10] {nombre, visitas, personas, neto, ultima, id}
  (best guests of the last 90 days: names, never into chat). ~650 ms a call.
  NOT in the answer, and how to get it without a Worker change: everything "against the week before" by line, product,
  ticket, tips and discounts = a SECOND call for the period before (anterior) and subtract in the adapter.
  Needs a Worker addition: the weather of each day of the period (the week's answer has it) and who came with and
  without a booking per day (vinieron), unless the week is also read from /api/semana.
  Real week 7 to 13 Dec 2026: neto $211,410, con IVA $245,236, 124 cuentas, 201 comensales, $777 por comensal, $1,705
  por cuenta, descuentos $16,220, 6 sin cobro, propinas $16,346; −5% vs the week before ($223,463), −20% vs 2025
  ($264,468: 10 Dec 2025 has one $100,737 dine-in day with 7 guests, a group, so "private events were never rung up in
  Wansoft" is not quite true). Lines: restaurante $103,912, experiencias $52,354 (Enoturismo, Degustaciones), tienda
  $70,957 (Vino Para Llevar $62,951); their sum ($227,223) is more than neto. Payment types are Parrot's own words:
  "Pay TDC", "Pay TDD", "Cash", "Transferencia". Wine labels: "Botella <label> <year>" at the table (some without
  "Botella"), "Copa <label> <year>", "Tienda <label> <year> [OP]" to go; categories Vinos por Botella, Vinos por Copa,
  Vino Para Llevar. Hours (by when the check was opened): 14:00 is twice any other hour.
  Reservations of the week: 30 completed (113 people), 4 no-show, 2 cancelled; "comensales" (201) are restaurant
  guests only, so "con y sin reservación" must be said on people who came (265 that week, 113 with a booking), not
  on comensales as the sample does.
  STAGES: V1 Resumen + the phone page, week first; V2 Productos y vino and Pagos; V3 Horas and Huéspedes; V4 the other
  periods (Día, Mes, Año), "Comparar con", Descargar. Until a tab is connected it opens the previous Ventas (antes#v).
- (16 Dec ~02:50 UTC) VENTAS V1, KIT DONE FOR Resumen + phone (not yet adapter/shell). Worker c1e08d8: serie[].clima
  and serie[].vinieron. Kit: the sample moved to kit/ventas-muestra.mjs (VENTAS_MUESTRA; datos-sabado re-exports it as
  VENTAS; per day: fecha + horas[9]); src/datos.mjs builds V from VENTAS || the sample and exports hayVentas (the
  sample stays in the bundle only so the sales modules have something to be built on when another section is on
  screen; the two views are null without VENTAS). Rules in u/v-dice.mjs (W words of the period, tituloV, leidoV,
  climaLinea/Tel + climaIcono, comparaciones, tendencia*, diceDias, dicePuente, diceHora, horaFuerte, diceQuien,
  diceVino, hay). u/v-partes.mjs: KPIs guarded, lines coloured by their place among the four and shares over the
  lines' sum (lineasTotal = bruto in the sample), the bridge takes lines that had sales either period plus a row
  "Ajustes en las cuentas" for what lines and discounts do not explain, vino(n = 5), products with no period before
  say "nuevo". Bands: src/hibrido-v.mjs bandaV and the band of src/ventas-m.mjs. empaca: DATOS + 'VENTAS', views
  'Hibrido-ventas', 'Hibrido-tel-ventas'. verifica 32 of 32, Dia 8 of 8.
  STILL TYPED (V2/V3): src/mz-ven.mjs (horas: franjas, "Dónde hay lugar y dónde falta"; huéspedes; pagos), the
  products page headings in u/v-pc.mjs, "de la semana" in those.
  NEXT: sync (cp also ventas-muestra.mjs), UNIDO 40 of 40, app.mjs with 11 views, adaptarVentas(actual, anterior)
  in app/adaptar.js (two answers of /api/ventas: p=semana&d=X and d=anterior), sample as two answers, real fixture
  (vip names must never leave the browser: lengths only), shell route #/ventas[/semana/<date>], flujo, publish.
- (16 Dec ~03:25 UTC) VENTAS V1 (the week's summary, computer and phone) READY TO PUBLISH. What changed since the entry above:
  WORKER (pushed, additive): d6c6bcc serie[].comparable (the day without private events); 6e4c65b serie[].clima.servicio
  (the sky during service hours, cieloDeServicio in src/clima.js: the day's own code is the worst of its 24 hours and
  called clear days fog and drizzle).
  KIT: src/datos.mjs VACIO defaults, deVentas(), V (the period) and VM (the sample, always): ventas-d.mjs and the body of
  ventas-m.mjs are the first proposal's pages and take VM, so real figures never reach their typed layouts; the band of
  ventas-m.mjs takes VR. u/v-dice.mjs: EN_CURSO, SIN_CUENTAS, vacioDice, W.heroe, heroeNota (through today, open
  checks), comparaciones (a week in course: "hasta ayer: $X contra $Y en los mismos días de …", from V.cerrado; a year
  back "sin eventos privados" when V.comparable differs), cieloDice (rain days, one day's own sky), sinVenta, servicio
  ("Van dos días de servicio"), tendenciaTitulo ("once semanas completas"), diceDias (closed days only in course; "N
  veces" instead of a four-figure percent), hayPuente, dicePuente (a line that moved more than the whole, and the one
  that pulled the other way), diceVino on V.vinoTotal, W.mismas + ", sin eventos" (V.anioSinEventos).
  u/v-partes.mjs: hayHoras, vinoTotal, "hoy, en curso" on today's row, bridge rows "Cobros sin producto" (bruto minus
  the lines, each week; real: $6,500 one week, $407 the next) and "Otros cambios en las cuentas", signed "de … a …",
  singular counts, who-came bar only with a count and its note "Comensales y visitantes de tours, como los cuenta
  Reservas." when it is not restaurant guests alone, KPI "sin dato" for tips. u/v-pc.mjs and u/v-tel.mjs: the sheet of
  a period with no closed check is one sentence; sections with nothing to show are left out (bridge, wine, products,
  hours, best guests).
  ADAPTER app/adaptar.js adaptarVentas(r, antes, { ahora }); the check sets back vinos, vinoTotal, clientesDias and
  anioSinEventos (comparar/app.mjs). FIXTURES comparar/ven-real.mjs (two real weeks, the week before each, the empty
  week in course; guests' names made up), comparar/ventas-reales.mjs (21 cases; DICE=1, VER=1, FOTO=1, CASO=, ANCHOS=).
  SHELL app/app.js: #/ventas (the latest week with something sold), #/ventas/semana[/<date>]; reads /api/ventas for the
  week and the week before plus the week of reservations that has today; removes .hb-acc (Comparar con, Descargar:
  not connected); forward arrow off on the week in course; back arrow to a week without Parrot, the other four tabs,
  the summary's links into them and Día/Mes/Año open antes#v/<periodo>/<fecha>; a non-owner is sent to Reservas
  (403); re-reads every 5 min in course, 30 min when over. app/index.html: html background (a short page).
  comparar/flujo.mjs 118 steps (block I), servir.mjs { __status }.
  NOT DONE (V2 to V4): Productos y vino, Horas, Huéspedes, Pagos pages (src/mz-ven.mjs is still typed and is not in
  dia.js), periods Día/Mes/Año, Comparar con, Descargar; hours outside 10:00-18:00 are folded into the edge columns.
- (16 Dec ~03:45 UTC = Tue 15 Dec 21:45 at the winery) VENTAS V1 IS LIVE. Commit 9e36587, build ok, sw cache v17.
  Live check in Chrome as an owner: #/ventas moves to #/ventas/semana/2026-12-07 (this week has nothing sold yet),
  $211,410, the bridge, the hours; arrows to 14 Dec (empty, forward off), 30 Nov (event, "sin eventos privados"), 23
  Nov; "Esta semana"; Mes, Día, the Horas tab and "Ver productos" land on antes#v/<periodo>/<fecha>; Reservas and back;
  390 px iframe: v-tel-ventas, no sideways scroll, "Pagos" row to antes. No console errors. The first load after a
  deploy is still the old shell from the service worker's cache (it sent #/ventas to antes#v once); the next load is new.
  NOT CHECKED LIVE: a week in course (the first real one starts Wed 16 Dec with the first closed check), a host, an
  iPhone, dark mode.
  LESSON: in the published app the kit's class names are renamed by the unified stylesheet, so a mask by class
  (.rk-n) finds nothing: guests' names came back in a text read. Mask by text instead: cut everything from "Quienes
  más consumieron" on, or hide the h3's parent, before reading or photographing the Ventas page.
  NEXT (V2): Productos y vino and Pagos; then V3 Horas and Huéspedes; V4 Día, Mes, Año, Comparar con, Descargar. Also:
  the Reservas pages still name a day by its worst hour (clima.codigo); switch them to the sky during service.
- (16 Dec ~04:15 UTC) AN OPEN PAGE NOW UPDATES ITSELF. Found on the live check: a tab that had the app open before the
  deploy kept the old app.js in memory, and "navigating" it to #/ventas was only a hash change, so the OLD code read
  the address and sent it to antes#v. (Not the service worker: it is network first.) app/app.js: `nueva` is set on the
  service worker's controllerchange (only when there was a controller before); pintar() reloads when it is set (a quiet
  re-read only at the top of the page); visibilitychange reloads too; registration.update() on coming back into view
  and every ten minutes. Helps from the NEXT deploy on: pages opened before this one still have code without it.
  comparar/flujo.mjs block J (a stand-in service worker), 125 steps. sw cache v18.
- (16 Dec ~04:20 UTC) THE WEATHER ON RESERVAS IS THE SKY DURING SERVICE (task #110). src/clima.js leer() gives every day
  `servicio` (cieloDeServicio of its hours 11:00-18:00), so /api/semana and /api/ventas both carry it; app/adaptar.js
  cieloDelDia(c) = servicio, else codigo: the day page (when not today in service), the Semana page's days, Ventas'
  days. comparar/dias-reales.mjs computes it for the real days the same way. Real days it changes: 10 Dec niebla ->
  despejado, 11 Dec nublado -> despejado, 13 Dec llovizna -> algo nublado, 25 Nov niebla -> casi despejado, 28 Nov
  lluvia -> nublado, 26 Nov lluvia -> llovizna; forecast 19 Dec stays llovizna (three hours of it from 16:00).
  Checks unchanged: app.mjs 40/40 + 11 + adapter identical (the sample's answers carry no servicio), reales 625/900,
  semanas-reales 192/288. sw cache v19.
- (16 Dec ~04:50 UTC) PAGOS IS OFF THE PAGE UNTIL ERIC SAYS. Found before starting V2: on 6 Dec he had "Formas de pago"
  and "Personas que no coinciden" removed from Ventas (commit 65e96e0, old task #68), so the Pagos tab and the phone's
  Pagos row, which opened antes#v, led to a screen with no payments. app/app.js removes both (by href #Pagos) after
  painting; flujo I2b and I24 check it (126 steps). Ask him: build the mock-up's Pagos page or drop the tab. If it is
  built: Parrot's payment amounts carry IVA and NOT the tip (sum = conIva; tip_minor is apart), so the frame's "Lo
  cobrado lleva IVA y propina" is false on real data. V2 is therefore Productos y vino alone (computer, then phone).
  sw cache v20.
- (16 Dec 04:40 UTC = Tue 15 Dec 22:40 at the winery; the times of the three entries above ran about half an hour
  ahead) VENTAS V2: PRODUCTOS Y VINO ON LIVE DATA, computer and phone. Not shipped until the line below says so.
  KIT. u/v-dice.mjs: diceLineas, productosNota ("14 de 139…", "Los 139 productos…"), vinoAparteNota, enCursoNota.
  u/v-partes.mjs: DICE.lineas, ORDENADOS (V.orden), PRODUCTOS_VISTOS (V.todos), notaProductos, verTodos ("Ver los 139
  productos" / "Ver los 80 que más vendieron" when a list stops short), the table has no Cambio column where nothing
  can be compared and says "×4" from four times up, VINOS_VISTOS and masVinos (eight labels where V.masProductos, all
  with V.todosVinos: its own flag, so on the phone the labels open in place), top(n, lista), suben() among the thirty heaviest of either week. u/v-pc.mjs marcos.productos from rules,
  with an empty state. u/v-tel.mjs marcos.productos: THE PHONE PAGE, NO FRAME, one column of the phone summary's
  parts. src/hib.mjs sinMarco['Hibrido-tel-ventas-productos'] = barraM + bandaInforme (back to the summary, the
  report's name, the week and its arrows, "Semana en curso: va hasta hoy…") + the report + navTel. empaca.mjs: both
  views. References untouched: verifica 32 of 32, 8 Dia previews, UNIDO 40 of 40, pulso.css 292,509 B.
  ADAPTER (app/adaptar.js adaptarVentas(r, antes, { ahora, orden, todos, vinos })): VENTAS.orden, todos, todosVinos, masProductos,
  productosTotal, vinoAparte. Wine by label: llaveVino (prefix off, same words in any order = one wine, the row named
  as its best seller), a "Copa …"/"Botella …" kept in another category counts on its label when the label is one of
  the week's wines (vinoAparte = [pesos, categories]; vinoTotal includes it).
  WORKER (src/ventas.js): productos is every product of the period (was the first 80), up to 500. Why: week of 7 Dec,
  139 products, the 4th by pieces (21 postcards) was not among the first 80 by sales; and the wine table is made from
  the list. The previous app shows 8 or 25 of them as before ("Ver 25 de 139").
  SHELL (app/app.js): INFORMES, rutaVentas(c), #/ventas/productos[/semana[/<date>]][/piezas][/todos][/vinos]; tabs and
  links keep week and report; order toggle; #todos / #menos (back to fourteen puts the page at the list's start);
  #vinos / #menosvinos; removes
  "Buscar producto" and "Filtrar"; Horas and Huéspedes still open antes.
  CHECKS: comparar/ven-real.mjs now has all 139 products of 7-13 Dec (read with the Worker's own query; lines and
  categories add up to the answer's) and keeps 50 of 132 for 30 Nov (a list that stops short). ventas-reales.mjs: 27
  cases x 4 pages, 324 screens, 0; DICE=productos / tel-productos. flujo.mjs block K, 158 steps. app.mjs: 40 of 40,
  12 of 12 from data, adapter identical on 13 views.
  REAL DATA SAID (tell Eric): Parrot names one wine several ways (1524 Espumoso Moscato Giallo 2022 / 1524 Espumoso
  Moscato 2022 / 1524 Moscato Giallo 2022; Syrah Joven 2024 / Syrah 2024; 1524 Tempranillo 2024 / Tempranillo 1524;
  Mosaico Tinto 2022 / … Picnic): each name is its own row until Parrot has one name per wine or he says which are
  the same. Glasses of Montepulciano OP and Vin d'Orange are under "Postres y Fortificados" in Parrot: counted on
  their labels, with a note ($517 that week).
  LESSON (set numbering): a page without a frame must be defined AFTER `paginas` in src/hib.mjs. build-u numbers the
  kit's sets of styles (q1…q12) in the order they are first used; sinMarco defined first moved the phone's Ventas set
  from q5 to q3 and rewrote pulso.css with the same bytes count and other class names. Nothing broke (dia.js carries
  the same numbering), but a phone holding the old pulso.css with the new dia.js would have painted the wrong rules.
  Check after UNIDO: `git status -- reservaciones/diseno/unido` must show nothing when no frame's styles changed.
- (16 Dec 05:00 UTC = Tue 15 Dec 23:00 at the winery) VENTAS V2 IS LIVE. Commit 27f08cb, build ok, sw cache v21,
  pulso.css as published. Live check in Chrome as an owner, week of 7 Dec: #/ventas/productos/semana/2026-12-07,
  s-ventas v-ventas-productos, tabs "Resumen, Productos y vino*, Horas, Huéspedes" (Pagos gone: 595ea04 is live too),
  nothing that does not work on the page, 14 of 139 products, "Ver los 139 productos", wine $93,746 with 8 of 31
  labels and "Incluye $517 de vino que Parrot tiene en Postres y fortificados."; Por piezas 56 26 23 21 (the fourth is
  the $272 one); all 139 and back (the list at 72 px from the top); "Ver las 31" without lengthening the products; the
  arrow to 30 Nov (132 products, all listed, Cambio against 23 Nov, 25 labels, no "Incluye" that week), Resumen and
  "Ver productos", the bare address (opens 7 Dec), "Esta semana" (14 Dec, nothing sold, forward off); /api/ventas
  lists 139/139, 132/132, 120/120 in 600-870 ms, 22-24 KB; the previous app still says "Ver 25 de 139". 390 px
  iframe: v-tel-ventas-productos, scrollWidth 375, its six sections, order, "Ver las 31" in place, back to the
  summary and the summary's row back in. No console errors on a fresh load. The summary now says $93,746 in wine
  (was $93,229: the glasses kept under Postres y Fortificados count).
  The self-update worked on its own: the tab was loaded under the old service worker, the new one took over, and the
  first tap reloaded the page at the address asked for (the evaluation in Chrome died with "target navigated").
  That Chrome has devicePixelRatio 2.18: 44 px targets measure 43.99 there (min-height computed 44px), not a fault.
  NOT CHECKED LIVE: a week in course (starts with Wednesday's first closed check), a host, an iPhone.
  NEXT: V3 Horas and Huéspedes; V4 Día, Mes, Año, Comparar con, Descargar, Buscar producto, Filtrar. Pagos waits for
  Eric. Then Reseñas, Mensajes, CRM.
- (16 Dec, morning) VENTAS V3: HORAS AND HUÉSPEDES ON LIVE DATA. src/mz-ven.mjs Horas and Huéspedes from rules
  (u/v-dice.mjs: FRANJAS, HORA_FILAS, HALLAZGOS_HORA, GENTE, diceGente, diceFaltaron, clientesTitulo); Pagos stays typed,
  inside a guard. Phone pages in sinMarco (after paginas). Adapter: cuentasHora per day, horaDe 'apertura', horasFuera,
  gente. The mock-up's "mesas libres" / "falta mesa" sentences are sample-only (V.notas). Shell: INFORMES horas,
  huespedes; INFORME_DE. Checks: verifica 32/32, Dia 8/8, UNIDO 40/40 and unido unchanged, app.mjs 17 views identical,
  ventas-reales 27 cases x 8 pages, 648 screens, 0; flujo 177. Cache v22.
  Eric (08:02): Reseñas and Mensajes next, before the Ventas periods.

16 Dec 2026, Reseñas on live data (task 111) and the phone's section bar pinned.
  Kit: resenas-muestra.mjs (the frames' sample), datos.mjs RS/hayResenas, mz-res.mjs from rules, empaca five views.
  Shell: resenas() route, arreglarResenas (search off, filter pressed, native period select, editable reply), tocarResenas,
  autosave 900 ms, cambiarResena POSTs. adaptar.js adaptarResenas. Worker: porMes altas/bajas, comensales null before
  COMENSALES_DESDE; gbp.js textoOriginal (b67ff76: Google sends "(Translated by Google) ... (Original) ..." and the old
  code dropped every Spanish text).
  Pinned bar: app/index.html rules between /* barra fija */ markers; servir.mjs strips them for the working copy so the
  frame comparisons still see the drawn page; flujo D1b, K0, M18b, M23b, M24b. The toast sits at 84px + safe area.
  Checks: verifica 32/32; Dia 8/8; UNIDO 40/40, unido unchanged; app.mjs 40/40, 14/14, adapter 17 (Reseñas left out);
  resenas-reales 16 cases, VER 240 screens 0; ventas-reales 27 cases 0; reales 625; semanas 192; meses 19; prueba ok;
  otros-dias 45; flujo 209/209; npm test 103; dry run 263.49 KiB; CACHE pulso-v23.
  NEXT: Mensajes (task 112), then Ventas Día/Mes/Año, CRM.

Mensajes on live data (task 112), started 16 Dec 09:15. Plan, stage A (this push): Bandeja on the computer
(Hibrido-mensajes), the phone list (Hibrido-tel-mensajes) and the phone conversation sheet (Hibrido-tel-conversacion)
from /api/conversaciones (+ /api/conversacion?id= for the selected one's transcript and history). Equipos and Tito keep
their typed sample for now; in the app their links (Vistas: Equipos, Tito) open antes#c/30/equipos and antes#c/30/tito.
Stage B: Equipos and Tito from rules. Kit pattern as Reseñas: kit/mensajes-muestra.mjs (CONVERSACIONES_MUESTRA, the
frames' sample, so verifica stays 32/32), datos.mjs CV + hayConversaciones, DATOS + 'CONVERSACIONES' (the bar's
MENSAJES count is a different input), mz-men.mjs Bandeja/phone from rules on CV, Equipos/Tito/mz-crm keep C0/N/EQS.
API facts: reporte() seguimiento[] (open: nuevo/pendiente = Por atender; contactado/propuesta = En contacto; flags
sinRespuesta days, escribio, sinMovimiento days), cerradas[] (ganada/perdida/resuelto/descartado), conversaciones[]
(period list, puntaje, resuelta), resumen (porAtender, contactados, cerradas, valor{...}, ganadas, perdidas,
sinMovimiento, correo{...}), tendencia (12 weeks: n, puntaje, resueltas), areas, temas, fuentes, responsables.
detalle(): mensajes transcript, historial, contacto, valor... Writes: POST /api/conversacion/estado {id, estado, nota}
(nota >= 5 chars to move), /asignado {id, asignado}, /valor {id, valor}, /area, /ruta, /tipo, /prioridad.
Contact buttons as today's app (public/app.js botonesContacto): WhatsApp with "Hola <first>, te escribimos de Dos Búhos
por tu mensaje sobre <pregunta>. ¿Te ayudamos?" when contacto has 10+ digits; Gmail thread (ligaHilo) for email;
Meta inbox for Instagram/Messenger (only Diana). Real data: ~270 conversations, few in contact, many old "nuevo" with
seguimiento=1 still open (nothing falls off). Never print names, contacts, questions or transcripts from D1.
  Stage A done 16 Dec ~11:00: Bandeja, phone list and sheet from rules (mz-men.mjs on CV; Equipos/Tito keep C0/N),
  adaptarConversaciones (open ones by arrival; closed by when they closed; hosts no money via sinDinero; ignorada
  stage), shell mensajes()/arreglarMensajes()/tocarMensajes()/cambiarConv() (the changed one stays open), Worker
  reporte() semanas/titoSolo/correo.otros, conv-real.mjs (236 real rows, made-up names), mensajes-reales.mjs (14 cases,
  VER 126 screens 0), flujo block N (235/235), CACHE pulso-v24. NEXT: Equipos and Tito from rules (stage B), the
  Mensajes count on the bar, then Ventas Día/Mes/Año, CRM.

16 Dec ~12:00: Reservas day list controls (LISTA input: pestana, tipo, resumen; hibrido-d.mjs groups per tab,
  cancelled rows, chips aria-pressed + data-tipo, resumenPc() in the panel's own style set; hib.mjs phone tabs, folded
  atendidas; shell /t/<tab> /v/<type>, arreglarDia: phone Filtrar as a native list, search and Lista/Mesas off).
  Bug met: estado had tipo twice (page kind and visit type): the visit type is vtipo. Eric's Mensajes notes: newest
  first + order list (/antiguas), Hoy/Ayer/"15 dic", scroll kept on tab/filter (clave without them, Reseñas too),
  gancho escapes instead of trimming ("@" in Chatbase Instagram ids), hand cursor on list rows (index.html).
  The other session's short Semana title (879860e) is now in ref/Hibrido-reservas-semana.html and -tel-semana.html
  and in flow G/H. Checks: verifica 32/32, Dia 8/8, UNIDO 40/40, app 40/40, flujo 255/255, mensajes 14/126, reseñas
  16/240, ventas 27, reales 625, semanas 192, meses 19, otros-dias 45, npm 103, CACHE v26.
- (17 Dec 16:40) GUEST PROFILES (Eric: tie Parrot spend to tables, big-spender tags, the wines they had last time; amounts
  visible to everyone). Server: src/perfiles.js (earlier visits since 12 Aug linked to checks with ligar over their dates,
  pos_items lines -> wines by VINOS patterns, dishes, experiences; house yardstick = dine-in spend per person since
  max(4 Nov, -90 d), alto = top tenth), manifiesto: perfil, historial.antes (6, with neto), cuenta for all, consumo
  top-level. growth 0017 indexes pos_items(order_uuid). Kit: datos-sabado consumo/antes 5th item/esta (Olvera, Montiel,
  Prieto, Ponce); r-datos consumo(); r-partes etiquetas() beside the name, "Consumo" section, amounts in Nos conoce, fl-alto,
  brief "Clientes de casa" (regulars + alto, what they drank) open on the computer too; reservas-d historia ", alto
  consumo" (.c-alto); dice resumenTxt counts them; footnotes say OpenTable y Parrot. Refs: 26 Hibrido + 8 Dia accepted
  (5 change visibly: reservas, reservas-mesas, tel-ficha, tel-reservas, tel-resumen; the rest only CSS bytes, compared
  equal). adaptar consumoDe(); muestra-semana perfilDe()/casaDe(). Checks: verifica 32/32, UNIDO 40/40, app 40/40,
  adapter 17 views, flujo 310/310, CACHE v45.
