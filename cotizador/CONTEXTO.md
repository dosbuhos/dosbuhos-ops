# Velada · context and decisions

Read this before changing Velada. It holds the *why* behind how the quoter works, so a decision that was already settled
isn't undone. The README has the technical detail and the changelog; GitHub history (Velada → menu → Cambios) has every
change. Written 19 dic 2026 from the conversations between Eric and Claude that built the app; update it when a decision
changes.

## What Velada is

The event quoter for Bodega Dos Búhos (winery, restaurant and event venue in San Miguel de Allende). It builds a quote for
a private event or a restaurant group, produces the client proposal (PDF, Spanish or English), and on confirmation the
event page (Hoja del evento) produces the contract, service order, staff plan and pay, accounting summary and closing.

- Quoter: https://velada.dosbuhos.com (Google sign-in through the Hub since 24 dic 2026, Eric: only people with the `cotizador` grant; Eric and Melanie see everything). Event pages: https://apps.dosbuhos.com/velada/ (Hub, Google sign-in, admins).
- Numbers: `cotizador/data/base.json` is the database. Google Sheets are only copies (see "Where the numbers live").

## People

- **Eric** (owner) and **Melanie Harris** (head of events and community, Eric's wife) own the app. Both change it
  directly, no review step. Melanie quotes most events and signs proposals.
- **Luis Alberto Quezada**: events salesperson. Commission on events he sells (3/4/5 % by monthly volume; the accountants
  pick the rate at month end).
- **Lalo**: chef. Owns the menus, dish costs and kitchen staffing per event. Reviews his own copy of those numbers.
- **Antonio** (and Rodrigo): accountants; Antonio runs payroll. Reviews the payroll copy.
- **Jess** and **Fernando**: floor coordinators. **Michael Dunlop**: F&B director.
- Kitchen crew for events: Lalo, Issa, Liz, Pepe (cooks), Ana (lavaloza).
- External waiters: standard providers (Pedro Pita, Tauro / Ramón Hernández) and premium (Lino Sanabria).

## How a quote is priced

- **Food and drink**: menus (Esencial, Selección, Reserva, two grills), bites, open bar by hours. Prices end in 5.
  Menu text comes from Lalo's dishes; dishes that use a Dos Búhos product name it as ours ("nuestro Vin d'Orange Amère").
- **Minimum spend** for private events outside regular hours: food and drink before IVA, $900 per guest, never less than
  $32,500, up to 3 h, plus $5,000 per extra hour. The rent does not count toward it.
- **The space**: rent by space, day and hours, extra hours, whole hacienda, additional spaces. Operation staff (our
  people's real cost + 25 %) and parking/restroom attendants are folded into the client's rent line; the client never sees
  them as separate fees. Internally every part is shown.
- **Discount** applies only to the space itself (rent, extra hours, hacienda, additional spaces), never to staff or
  attendants, because we pay for those. Shown to the client as "Descuento en la renta del espacio (N %)". More than 20 %
  needs Eric's authorization.
- **Tables and chairs**: we cover 100 guests by default; adjustable per quote (a casual event can mix pieces from other
  spaces). Beyond that, the client rents the rest outside; the proposal says so.
- **Tip**: 15 % of food and drink before IVA, in cash with the final payment, not invoiced. Since 19 dic 2026 it is one pool
  shared by **points** (one share per person who works the service; hours dropped 23 dic 2026) among everyone who works the event, ours and the provider's waiters: chef 1.3, coordinator 1.3
  (head of the floor), sous 1.1, cook and dishwasher 1 (the base), external kitchen help 0.5, external waiter or bartender 0.6; shares = role points × hours on
  site, and every share is worth the same. Chef sits above the coordinator because most of the chef's
  event work (menu, ordering, prep) happens outside event hours; sous is just under the coordinator, no gulf. The scale is set so that, at BNI, no cook or
  dishwasher earns less than under the old system, where the kitchen kept a clean 50 % and the floor half paid the waiters (Eric, 19 dic).
  Points are by role, not by person. Replaces the 10 % ours / 5 % waiters split (it lands near 10/5 at ~100 guests and
  shifts toward the waiters on big events, which keeps our people's shares from ballooning). Tips legally belong to the
  workers who served, so the externos are in the pool. "Factura completa" replaces the tip with a 15 % service charge plus a
  4 % administrative charge (Eric's note: check that 4 % actually covers paying the service through payroll).
- **External waiters**: the client pays the provider directly, in cash. Dos Búhos never invoices external waiters
  (decision 8 dic 2026). The proposal explains this tactfully under direct payments.
- **Other services** (mojigangas, the tequila donkey, music, flowers): "Nosotros" = on our invoice with IVA plus a
  coordination fee (10/15/20 %, default 15 %, minimum $2,500); "Directo" = the client pays the provider. Vendor invoices
  for "Nosotros" items must be collected; the event page flags missing ones before closing.
- **Our own services under Otros** (19 dic 2026): when Dos Búhos itself gives the service (a coffee service, a glass of wine with
  dinner the menus don't cover), switch "Propina: Sí" by hand (it then also counts toward the minimum spend) and usually "Coordinación: No". Defaults
  are no tip, with coordination, so a mojiganga or a band doesn't inflate the tip. The recorrido has its own switch ("El
  recorrido lleva propina", on by default) because on big groups the cash tip gets large.
- **Payments**: 50 % of the Dos Búhos payment to book the date with the signed contract, balance 30 days before, final
  guest count 14 days before, $20,000 cash security deposit 48 h before (returned 5 business days after).
- **Wine cost** in event margins is the distributor price, not production cost ($100 a bottle): private events are their own
  business unit and buy the wine from the winery (Eric, 19 dic 2026).
- **Rent split** (internal): 10 % to the maintenance fund, 45 % to Melanie as return on her investment, rest Dos Búhos.
  Melanie also gets 5 % of food and drink; it can be waived per event on the event page (first waived: BNI, 23 dic 2026).

## Staff pay (decided 19 dic 2026; Antonio still to confirm)

- Everyone is on site 1 h before and 1 h after the event.
- **Overtime by the clock**, triple (since 23 dic 2026; before, double), no cap: Friday–Sunday from 19:00, Wednesday–Thursday from 18:00, Monday–Tuesday
  (closed, their days off) every hour. Hours before the line are their normal day; kitchen prep before it is normal time.
- **Set-up time (21 dic 2026, Melanie's rule):** 10 minutes per table of 10 guests, rounded up to the half hour, never
  under 1 h, plus 1 h of breakdown (100 guests: 2 h + 1 h). The quote's "Montaje y cierre" field is blank = automatic; type
  hours when it was set up the day before. The set-up hours feed the overtime window and the tip hours. Older quotes keep
  what they had.
- **Wine for events (21 dic 2026, decided, not built yet):** bottles at events are sold at distributor price with IEPS and
  IVA (Mosaico Tinto $331). Planned "Vinos" section: copa de bienvenida, barra libre, vino por botella, botellas para
  llevar, wines picked from Zoho; defaults Mosaico Tinto, Mosaico Blanco, a rosé and a sparkling (no custom label on the
  sparkling).
- **Mínimo garantizado**: never less than 2× their normal hour (normal day of salary + average tips, ÷ 8) for every hour past
  the day's line (the event clock; hours before it are their normal shift, already paid); the house tops it up through payroll. On rent-only events that cost goes into the rent. Explained to the team as one
  rule, not a rent-only rate.
- Transport: the quote decides per event ("Pagamos transporte a nuestro equipo", $150 per person by default) and the event
  page switches off whoever doesn't need it (rides with Lalo, lives on site). First paid on BNI as a welcome to the new system.
  It is a budget, not a payout to everyone: paid only to whoever needs a ride home, and it's a contribution toward the
  taxi, not the whole fare. The service order says this; the coordinator hands it out at the end against a signature.
- **Kitchen leaves when its food is out** (21 dic 2026): the quote has "el postre sale a las" and "la cocina sale a las"
  (default: one hour after dessert, editable). Chef, sous and cooks are paid overtime on those real hours; the dishwasher
  and the coordinator stay to the end + 1 h. In the tip pool the kitchen still counts the full event hours (its work is
  front-loaded: prep before the event, never counted), so leaving early never lowers its tip. The service order says when
  the kitchen leaves.
- **Staff meal** (19 dic 2026): everyone who works the event eats, externos and provider waiters included. Hard budget of
  $50 per person (base.json "Comida del equipo"), a cap, not an estimate. Lalo makes ONE big dish (rice, a guisado or a soup,
  with tortillas and water), nothing from the event menu, eaten together before service. The service order spells this out
  with the headcount and the total.
  When: only if the event runs past the day's line (the same line that starts overtime: Fri–Sun 19:00, Wed–Thu 18:00,
  Mon–Tue always since the restaurant is closed). Never during restaurant hours. Automatic in Velada; the quote and the
  event sheet can force it on or off for odd cases (e.g. a long daytime event with an 8:00 call).
- **Waiter shifts**: part of the provider's waiters can arrive later for dinner (quote: "Meseros que llegan para la cena" and
  their time); at least one comes in with the coordinator. Externos are paid at least a 4-hour shift. Their hours, cost and tip share follow their shift.
- Pay is shown per hour against their normal hour (Plantilla y pagos, private message per person, /equipo page). Staff
  never see quotes, client billing or what others make.
- Open with Antonio (sheet "Dos Búhos · Nómina de eventos"): payroll per person, whether the rules are payable and legal
  (worked rest days, weekly triple-pay limit, past midnight, Sundays), average tips per role, and three real test cases.

## The proposal

- Five pages: cover; "Así imaginamos su velada" (the evening); "El lugar" (the booked space's own photo); "Su celebración,
  en detalle" (the numbers: La mesa y la copa, El lugar, Para completar la fiesta, direct payments); "Cómo seguimos"
  (payments, notes, Melanie's signature, a closing line).
- Tone: warm, romantic, never nickel-and-diming; sell the experience, keep every condition and number exact.
- Contact: Melanie · melanie@dosbuhos.com, plus the events WhatsApp +52 415 139 0978 (Luis watches it). No personal
  WhatsApp for Melanie.
- One version everywhere: every proposal button (quoter, saved list, event page) opens the last saved quote, in Spanish or
  English. The English is a translation of the finished proposal with a fixed glossary (Fire & Cellar Grill, the Four
  Seasons Fountain, the Bodega de Arte…), cached per version so it always reads the same.
- Only the proposal is bilingual. Service order, accounting, staff pay, closing and contract are always Spanish, even when
  the quoter screen is shown in English (Melanie's menu → Idioma · Language).
- The contract is not sent with the proposal; it is made on the event page when the client confirms.
- File names: "Propuesta - 2027-03-05 - Heather Jordan" (document, date, client's first part).

## Where the numbers live

- `cotizador/data/base.json` is the database: one key per tab (Espacios y renta, Menús · precios, Menús · platos y costo,
  Barra y vinos, Personal y nómina, Cocina por evento, Loza rentada). Change a number by editing it in a commit that says
  what changed and who asked. It goes live with the deploy.
- Google Sheets are copies only. Lalo ("Velada · Menús y costeo") and Antonio ("Dos Búhos · Nómina de eventos") review
  theirs; what they change shows in Ajustes → Pendientes. Eric or Melanie decide what goes into base.json. "Velada · Base
  maestra" is a snapshot to look at. Nobody else can break the quoter by editing a sheet.
- Lalo's dish costs are still empty, so menu costs read $0 until he sends them.

## Safety nets

- **Revisar antes de enviar**: prices vs the approved base (flags moves > 10 %), menu costs, the math re-added, event
  sense, and an AI second opinion that sees the internal quote and only reports real problems.
- Two people on one quote: revisions and presence banners; a save from an older version is refused, never overwritten.

## Open items

- Antonio's answers (payroll and the pay rules); Lalo's dish costs.
- **Espacio incluido (built 21 dic 2026).** A switch per quote ("Espacio incluido con consumo mínimo"), never automatic,
  only for private use with our banquet. On: no rent (space and operation shown as included, with the rent's value); the
  minimum is per guest for the first 3 h by space and day (Bodega $1,200 Fri–Sun / $1,100 Mon–Thu, +$125 per guest per extra
  hour; Winegarden $1,050 / $950, +$100), in precios.js and base.json; a shortfall shows in red and is filled by hand.
  Melanie gets 25 % of the event's profit instead of her rent share and 5 % (Eric: no conflict of interest, so only on
  this switch). Meant for Monday to Thursday and up to 100 guests; outside that the switch still works but says to turn it
  on only with Melanie's OK (no approval flow in the app), and Revisar flags it. An internal line always shows the rent
  given up. Off: everything as before. Closed days (Mon–Tue) use the Mon–Thu row: same rent rate, overtime already in
  the cost. Eric accepts a smaller pie: it is a better deal for booking more. Pending: the one-page client rate sheet
  (con nuestro banquete / solo renta).
- Also pending: a Proveedores section in the menu (supplier, contact and WhatsApp, service, how it charges: per hour, per
  block such as a 3-hour DJ, per person or per piece; rate and minimum), with waiter rates moved there from Ajustes and
  supplier contacts printed on the service order.
- Coordinator pay on rent-only nights was discussed against Lino's $300/h floor; the 2× guaranteed minimum covers it.

- Puntos de propina (21 dic 2026, Eric): se probó bajar al lavaloza a 0.9, pero así ganaba menos que antes; se queda en 1, igual que cocinero. Escala: chef 1.3, coordinación 1.3, sous 1.1, cocinero 1, lavaloza 0.8, externos de cocina 0.5, meseros del proveedor 0.6.

- Meseros y propina en la propuesta (21 dic 2026, Eric): van en un bloque propio en "Cómo seguimos", como paso 4 "El día del evento". Texto: costumbre en México de pagar directo y en efectivo al equipo; meseros (cuántos y su tarifa) y propina (15 %) en efectivo; total en efectivo que se entrega al coordinador al llegar; recordatorio una semana antes. El cliente marca: pagar la propina en efectivo, o incluirla en nuestra factura con 4 % de cargo administrativo. Pagarle nosotros a los meseros (con cargo) todavía NO se ofrece.

- Puntos de chef y coordinación (23 dic 2026, Eric): los dos en 1.3 (antes chef 1.4, coordinación 1.2). Son los dos líderes del evento, uno de cocina y otro de piso. Aplica igual a Jess y a Fer cuando coordinan.

- Lavaloza a 0.8 puntos (23 dic 2026, Eric): decidido sabiendo que en BNI gana menos que con el esquema anterior ($245 contra $275 por hora); sigue arriba del piso de 2x su hora normal.

- Propina por puntos, sin horas (23 dic 2026, Eric): cada quien que trabaja el servicio cuenta una vez con los puntos de su puesto, llegue a la hora que llegue. Las horas de antes y después ya se pagan (tiempo extra a los nuestros, tarifa por hora a los externos). Es lo más común en banquetes y no castiga a los meseros que solo vienen al servicio.
- Tiempo extra de eventos al triple (23 dic 2026, Eric): desde la primera hora, siempre, sin revisar si pasaron las 9 horas
  semanales. Los eventos son pesados y así ayudamos al equipo con una regla sencilla. El costo entra a la cotización (operación),
  no sale del margen. Contabilidad decide cómo se paga (nómina, IMSS, propina). Los días normales del restaurante siguen al doble.
  Con el triple, el mínimo garantizado (2× la hora normal) ya casi nunca se activa; se deja como red.
- Bono de Michael Dunlop en BNI (23 dic 2026): lo que gana la coordinación (tiempo extra al triple más su propina), sin desglose
  por hora, como gasto del evento. En adelante Michael solo trabaja eventos cuando falte coordinación.
- Depósito de seguridad y tiempo después del cierre (23 dic 2026, Eric): siempre en la propuesta. Velada sugiere el depósito
  ($250 por invitado, mínimo $20,000, redondeado a $5,000) y se puede cambiar por cotización (cliente de confianza); cobrarlo o
  no se decide en el evento. Por ahora en efectivo, en sobre cerrado al coordinador al llegar; se devuelve al día hábil siguiente
  o el saldo con el detalle firmado (Eric verá si hay preautorización con tarjeta). Quedarse después del cierre: $100 por invitado
  por media hora o fracción, mínimo $5,000, más IVA, del depósito; crece con el evento para que nunca salga barato quedarse
  (una boda grande pagaría $5,000 con gusto). 50 % para el equipo que se queda, encima del tiempo extra. Tope duro: 1 hora
  después de la hora de cierre (hay eventos que pasan de la 1:00; el tope es la hora, no el reloj). La barra cierra a la hora
  contratada. El permiso municipal lo tramita el cliente, copia 15 días antes (cambió el 24 dic: ya no va en la propuesta, ver
  abajo). Pendiente: liquidarlo en el cierre del evento.
- Hora de fin = invitados fuera de la propiedad (23 dic 2026, Eric, la noche del BNI: terminaba a las 21:00 y se quedaron hasta
  las 22:15, sin depósito de dónde cobrar, y coordinación no siguió la orden de servicio). La hora de fin NO es la hora de apagar
  la música: 30 minutos antes (tarde.antesMin) se sirve la última ronda, cierra la barra y se apaga la música, para que la gente
  se despida con calma y no tengamos que "jalar el cable". Esto corrige la frase anterior de que la barra cierra a la hora
  contratada. Cada cotización tiene el interruptor "El cliente trae música" (Evento): la regla sale siempre en la propuesta y,
  si está marcado, se le pide al cliente acordarlo con su DJ o músicos. La propuesta lo dice en "Horario y cierre" y en la última
  línea del itinerario ("La despedida"); la orden de servicio trae un cuadro "Cierre" con los pasos y el cobro por quedarse, que
  no se pierde aunque editen el cronograma a mano. Mesa en el restaurante en horario regular: no lleva estas reglas (aplica la
  sobremesa) ni, desde el 24 dic, el depósito. Falta ponerlo en el contrato de 21 páginas (ver pendientes).
- Permisos fuera de la propuesta, y mesa de restaurante sin depósito (24 dic 2026, Eric). La propuesta ya no menciona el permiso
  municipal: eso lo maneja Melanie en el contrato. Una mesa en el restaurante en horario regular no necesita depósito de seguridad:
  el depósito (y el cuadro "Horario y depósito" de la propuesta) es solo para eventos privados, Bodega o Winegarden. En esas
  cotizaciones el cotizador esconde el campo del depósito, la propuesta numera los pagos sin él (1 apartar, 2 saldo y, si hay,
  3 el día del evento) y la página del evento no lo muestra.
- Propuesta en inglés: la traducción guardada es de la cotización, no del diseño. Si la propuesta gana o cambia textos, solo se
  traducen los que falten (antes, una cotización ya traducida mostraba en español los bloques nuevos).

## Pendientes para enero 2027 (pedidos por Eric, 23 dic 2026)
1. Cierre del evento: liquidar el tiempo después del cierre. Minutos, cobro del depósito, 50 % al equipo que se quedó (a la hoja de
   pago), y la devolución del depósito con el detalle firmado.
2. Cuadrilla de montaje: personas y horas para mover mesas, sillas y muebles, con costo dentro de la cotización y en la orden de
   servicio, para dejar de usar meseros del restaurante o gente del campo. Regla propuesta: 1 por cada 5 mesas, mínimo 2, 3 h de
   montaje + 2 h de desmontaje, $150/h (por confirmar con quien se contrate). Cuesta ~$15 por invitado.
3. Espacios que se preparan antes: cada espacio con anticipación y responsable (p. ej. Fuente de las Cuatro Estaciones, Huerto de
   Olivos, Frente de viñedo, Huerto orgánico: 2 semanas, Adrián). Decidido por Eric (24 dic): el aviso va en la orden de servicio,
   con su fecha ("preparar a más tardar el …"), no como tarea aparte en Esmero. Por decidir: qué espacios y con cuánta anticipación.
4. Vino del evento con Angel: una orden interna de vino (qué vinos y cuántas botellas, según lo cotizado) que Angel engrapa a su orden
   de venta; ligar esa orden de venta de Zoho al evento para comprobar que sale exactamente lo presupuestado. En barra libre: inventario
   inicial al entregar, conteo de regreso al final de la noche y reingreso a inventario con Angel; lo consumido queda en el evento.
5. Revisar el mínimo por evento de la cocina (un día normal por evento), con el ojo en el IMSS.
6. **Qué ve Luis (ventas)** — hecho el 24 dic 2026 (Eric): entra con eventos@ a velada.dosbuhos.com, ve solo las cotizaciones que él prepara, arma y manda la propuesta, y saca la orden de servicio sin montos ni notas internas (`/orden/<id>`). No le llegan costos, margen, pagas, comisiones, contabilidad ni Cambios: se quitan en el servidor (`src/venta.js`) y la página no dice que falte algo. Sin paso de aprobación: Eric no quiere quitarle autonomía. No borra cotizaciones. Falta: correos automáticos a Eric, Melanie y contabilidad al confirmar.
7. Sección de vinos con selector de Zoho (precio de distribuidor con IEPS e IVA), filas de montaje especial, y la hoja de costos de
   Lalo para eventos.
8. Contrato (Melanie): cláusula de música y salida. La música termina 30 minutos antes de la hora de fin; a la hora de fin los
   invitados ya salieron de la propiedad; el cobro por quedarse y el depósito, igual que en la propuesta. Poner en la carátula la
   hora en que termina la música. Los permisos del evento se manejan aquí, en el contrato (ya no salen en la propuesta).
9. Desmontaje de los proveedores del cliente después del evento (DJ, música, flores, mobiliario rentado). En BNI (23 dic 2026) el
   cliente trajo DJ sin avisar, apagó la música 75 minutos después de la hora de fin y todavía necesitó unos 30 minutos para
   desmontar: el equipo sale muy tarde y nadie lo presupuestó. Resolver en la cotización (propuesta, por decidir con Eric):
   - Junto a "El cliente trae música": qué proveedores trae el cliente y cuánto tardan en desmontar (minutos esa misma noche, o
     recogen al día siguiente en un horario fijo).
   - Si el evento termina tarde (p. ej. después de las 23:00), los proveedores recogen al día siguiente; si no, tienen una ventana
     declarada esa noche. Un evento que acaba a las 2:00 no puede dejar al equipo esperando a que salga el DJ.
   - Las horas de quien se queda a esperar (coordinación y quien haga falta) entran al costo de la cotización como tiempo extra al
     triple, para que se les pague, y salen en la orden de servicio con la hora real de salida del equipo.
   - En la propuesta y el contrato: la ventana de desmontaje declarada. Pasado ese tiempo, o con proveedores no declarados, corre
     el mismo cobro por tiempo después del cierre (hoy la propuesta solo habla de invitados en la propiedad).
