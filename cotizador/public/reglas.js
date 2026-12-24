// Velada · reglas de pago de eventos (decididas el 11–13 de diciembre de 2026).
// The quote fixes the crew; this file turns the crew into pay: the 15% tip (10% our team by points, 5% the provider's
// waiters), our overtime, the guaranteed minimum in normal days, the provider's waiters, cash helpers and the commission.
// Shared by index.html (summary under the quote) and evento.html (the event page). Defaults below; Ajustes overrides them.
(function (root) {
  const DEFAULTS = {
    propina: 15, equipo: 10, meseros: 5,          // % de alimentos, bebidas y recorrido antes de IVA (la parte del recorrido, toda al equipo)
    puntos: { coordinador: 1.3, chef: 1.3, sous: 1.1, cocinero: 1, lavaloza: 0.8, externo: 0.5, mesero: 0.6 },   // mesero: external waiter or bartender. Cook = 1 is the base;
    // the rest are set so no cook or dishwasher earns less than under the old 50/50 split (kitchen kept its half). Chef over
    // the coordinator (head of floor) for the prep done outside event hours; sous just under the coordinator (Eric, 19 dic 2026)
    bandas: [[60, 1.5], [150, 1.5], [100000, 1.5]],    // hasta N invitados → días normales garantizados. 17 dic 2026: 1.5 is a hard floor at every size (bigger events bring more external waiters, not a higher guarantee)
    dia: { coordinador: 1087, chef: 1217, sous: 1147, cocinero: 1008, lavaloza: 923 },     // día normal: base + propinas
    extra: { coordinador: 214.5, chef: 213, sous: 193.5, cocinero: 156, lavaloza: 133.5 },   // tiempo extra por hora, al triple. 23 dic 2026 (Eric):
    // events always pay overtime at triple from the first hour (no weekly 9-hour check); the cost goes into the quote, not our margin.
    // The accountants decide how it is paid (nómina, IMSS). Restaurant days are not in Velada and stay at double.
    // Payroll side, validated by the accountants in the "Velada · Supuestos" Google Sheet (Ajustes → Traer de la hoja).
    // salarioDiario / jornadaHoras × factorExtra = extra (the sheet computes it; Velada uses extra).
    salarioDiario: { coordinador: 572, chef: 568, sous: 516, cocinero: 416, lavaloza: 356 }, jornadaHoras: 8, factorExtra: 3,
    isn: 0.03,             // impuesto sobre nómina, Guanajuato
    extraExentasDia: 3,    // overtime hours a day that stay out of the IMSS base (art. 27 IX LSS); from the next one, costoNomina applies
    prestacionesEvento: 0, // accrual for aguinaldo / vacaciones / prima on event pay, if the accountants say it applies (0.05 = 5 %)
    topeExtra: 0,          // horas extra al día como máximo; 0 = sin tope (19 dic 2026: every hour past the line is double)
    // 19 dic 2026: overtime starts at a line that depends on the day (getDay: 0 Sunday … 6 Saturday). Fri–Sun 19:00, Wed–Thu 18:00;
    // Mon–Tue the restaurant is closed, so every hour on site is overtime (0). Hours before the line are the normal day.
    extraDesde: [19, 0, 0, 18, 18, 19, 19],
    montajeAntes: 1, montajeDespues: 1,   // everyone: one hour before the event (set-up) and one after (breakdown)
    garantiaHora: 2,       // Mínimo garantizado: never less than this × the person's normal hour, for every hour on site; 0 = use bandas (days)
    enManoExtra: 0.90,     // lo que queda en mano del tiempo extra tras retención
    enManoNomina: 0.76,    // lo que queda en mano de un bono por nómina (servicio corporativo, complemento al mínimo)
    costoNomina: 1.26,     // costo para la casa por peso bruto de nómina
    externoHora: 150,      // cocinero o lavaloza externo que contratamos, por hora en mano
    costoExterno: 1.57,    // costo por peso en mano de un externo en nómina
    linoHora: 150,         // tarifa de convenio (la más baja): mesero o bartender externo, por hora (lo paga el cliente)
    // External waiters, per hour on site (event + set-up). Two services, picked per quote:
    // estándar = our regular providers (Pedro Pita $150 flat; Tauro / Ramón Hernández: mesero 150, bartender 170);
    // premium = Lino Sanabria (mesero 225, barra 260, jefe de piso 300), for luxury events or as the emergency back-up.
    stdMesero: 150, stdBarra: 170,
    maxMesero: 225, maxBarra: 260, maxJefe: 300,
    turnoMinimo: 4,        // shortest paid shift for an external waiter, hours (Eric, 19 dic 2026)
    jefeDesde: 6,          // from this many external waiters, one of them is a jefe de piso
    linoNombre: '',       // se imprime en la cotización; vacío = "nuestro proveedor"
    valet: 0, banos: 0,    // efectivo por persona por evento: estacionamiento y sanitarios; 0 = como mesero estándar × (horas del evento + 1) (18 dic 2026)
    sobremesaHoras: 3, sobremesaCopa: 120, mobiliarioMax: 100,   // mobiliarioMax: our tables and chairs reach this many guests   // restaurante: horas incluidas; consumo mínimo por invitado por hora extra, antes de IVA (18 dic 2026)
    margenOperacion: 25,   // % sobre el costo real del personal de operación que se cobra dentro de la renta (17 dic 2026)
    efectivoFactor: 1.67,  // se cotiza en efectivo × 1.67 (no es deducible)
    transporte: 0, comida: 50,   // transport: the quote decides per event. comida: staff meal, a hard budget per person for
    // everyone who works the event, externos and waiters included; Lalo makes one big dish (Eric, 19 dic 2026)
    // 23 dic 2026 (Eric): security deposit and late stay, on every proposal. Deposit: per guest, never less than the minimum, rounded
    // up; cash for now (card pre-authorization maybe later). It covers one full late-stay hour plus room for damage. Late stay: per
    // guest per half hour or part of one, never less than the minimum, before IVA, taken from the deposit; equipo is the share for
    // the staff who stay; maxHoras is the hard cap after the contracted end.
    // Later the same day (Eric, after BNI stayed 75 min past its end): the contracted end is when guests are OFF the property, not
    // when the music stops. So the last round is served and the music goes off `antesMin` minutes before the end, and the bar
    // closes with that round. Every proposal and work order says so; the quote's "el cliente trae música" switch names the DJ.
    deposito: { pax: 250, min: 20000, redondeo: 5000 }, tarde: { pax: 100, min: 5000, equipo: 0.5, maxHoras: 1, antesMin: 30 },
    // 24 dic 2026 (Eric): no deposit for a restaurant table in regular hours (the quoter and the proposal skip it for space "rest").
    minimo: 32500, minimoPax: 900, minimoHoraExtra: 5000,   // consumo mínimo de A y B antes de IVA en uso privado: $900 por invitado, nunca menos de $32,500, hasta 3 h; + por hora adicional
    comision: 5, comisionBase: 'consumo',   // Melanie: % on food and drink before IVA in every event (18 dic 2026), paid from margin
    // Space rent (Bodega and Winegarden, extra hours included, after the discount, without operation or support staff),
    // 18 dic 2026: rentaFondo % to the maintenance fund first, rentaMelanie % to Melanie as the return on her investment in
    // the space (not a commission), the rest to Dos Búhos. Discounts are shared in the same proportion.
    rentaFondo: 10, rentaMelanie: 45,
    // 21 dic 2026 (Eric): with "Espacio incluido" there is no rent to share, so Melanie gets this % of the event's profit
    // (before her pay) instead of her rent share and her food-and-drink %; with rent, nothing changes.
    melanieIncluido: 25,
    // Real cost of an event (margin line, 18 dic 2026). Food: Lalo's cost per menu when his sheet has it, otherwise his top
    // (price / 3.33). Wine: production cost per bottle when the accountants fill it in, otherwise the distributor price
    // before IVA (what the wine would earn sold to a distributor). Card fees come out of margin: charging them to the client
    // is illegal in Mexico (LFPC, reform of 2024).
    vino: { b3: 0.77, bh: 0.255, dist: 264.66, distGR: 369.40, prod: 0, prodGR: 0 },   // events are their own business unit: wine is costed at distributor price (Eric, 19 dic 2026)
    tarjetaPct: 4.5,       // cost of a card payment, % of the amount (Stripe / Parrot, with IVA on the fee)
    insumosPax: 0,         // consumables per guest (gas, light, water, cleaning, linens, breakage, ice); 0 until the accountants set it
    margenMin: 35,         // warn below this % kept by Dos Búhos (grade B)
    paxNocheMin: 35,       // after hours (Bodega, Winegarden) fewer guests than this: suggest the restaurant during regular hours
    // Luis (contract, job description of 7 Apr 2026): the rate depends on his month's total of events sold, so Velada can't
    // pick it per event. Each event shows the commission at all three rates; the accountants pick one at month end (18 dic 2026).
    luisTramos: { piso: 80000, t1: 3, hasta1: 150000, t2: 4, hasta2: 250000, t3: 5 },
    equipoMax: { coordinador: 2, chef: 1, sous: 1, cocinero: 2, lavaloza: 1 },
    plantilla: { coordinador: ['Jess', 'Fer', 'Michael'], chef: ['Lalo'], sous: [], cocinero: ['Issa', 'Liz', 'Pepe'], lavaloza: ['Ana'] },
    // What each menu, bite and bar includes, as shown in the quoter's "Ver" panels. One line per course:
    // "Curso: plato | plato"; a line starting "Nota:" is the footnote. Editable in Ajustes → Menús.
    // Source: "Menús de eventos 2026" deck (as sold today) and the master events proposal (parrilladas, canapés, botanera).
    menus: {
      esencial: `Entrada: Setas en aguachile negro, pepino encurtido y verjus | Elote tatemado, crema de La Factoría, requesón y chiles ahumados de la casa
Fuerte: Pollo de Rancho Viejo asado, limón quemado, papas ahumadas y pico de gallo de xoconostle | Espaldilla de cerdo, cebolla encurtida y pasilla
Postre: Flan de Café Tal, caramelo salado y menta | Panna cotta de mandarina y vainilla de Papantla
Nota: El anfitrión elige una opción por tiempo para todo el grupo. Opción vegetariana: risotto de pipián verde, champiñones y epazote.`,
      seleccion: `Entrada: Frijol heirloom y elote al fuego, menta y verjus | Crema de zanahoria baby del huerto, poro y papa dulce
Fuerte: Chuleta de cerdo de Rancho Las Glorias a la brasa, mole de guayaba y cebolla encurtida | Pappardelle, ragú de borrego al pasilla y queso añejo
Postre: Pastel de naranja, crema fresca de rancho y nuestro Vin d'Orange Amère | Panna cotta de mandarina y vainilla de Papantla
Nota: El anfitrión elige una opción por tiempo para todo el grupo. Opción vegetariana: risotto de pipián verde, champiñones y epazote.`,
      reserva: `Entrada: Barbero del Golfo curado en cítricos, aguacate, jalapeño y tostada | Betabel a la brasa, requesón de tomillo y pepita
Fuerte: Lubina de Ensenada, romesco de adobo y mastuerzo | Filete mignon, puré de chayote y jugo al oporto
Postre: Pastel de naranja, crema fresca de rancho y nuestro Vin d'Orange Amère | Natilla de chocolate oaxaqueño y tuna
Nota: El anfitrión elige una opción por tiempo para todo el grupo. Opción vegetariana: risotto de pipián verde, champiñones y epazote.`,
      huerta: `Al centro: Guacamole de molcajete, xoconostle y pepita | Ensalada de la huerta con vinagreta de nuestro vinagre de vino tinto | Salsas de la casa: tatemada, verde y macha, con encurtidos | Tortillas de maíz criollo hechas a mano
De la parrilla: Arrachera al carbón, marinada de la casa | Pollo adobado a la brasa | Chorizo verde de la casa
Para acompañar: Frijoles charros de olla | Nopales y cebollitas tatemadas
Postre: Plátano macho a la brasa, crema de rancho y canela
Nota: Al centro de la mesa o en estaciones, para compartir. Opción vegetariana: setas y calabacitas a la brasa.`,
      fuego: `Para empezar: Charcutería de la casa, encurtidos y pan de la casa | Queso asadero a la brasa, hongos y salsa macha
Al centro: Todo lo de la parrillada de la huerta: guacamole, ensalada, salsas y tortillas
De la parrilla: Arrachera en corte generoso | Pollo adobado a la brasa y chorizo verde de la casa | Elote tatemado, mayonesa de chile y queso añejo
Postre: Pastel tibio de elote, crema ácida y fruta de temporada
Nota: Nuestra parrillada más generosa. Al centro de la mesa o en estaciones. Opción vegetariana: setas y calabacitas a la brasa.`,
      canapes: `Salados: Tostada de betabel tatemado, crema de cabra, pepita y xoconostle | Brocheta de camarón a la brasa, salsa macha y limón | Panza de cerdo al carbón, glaseado de xoconostle | Taco en hoja santa, hongos al comal y frijol negro
Dulces: Granita de cítricos con nuestro vino espumoso | Profiterol de cajeta de Celaya, envinada con nuestro generoso
Nota: Seis piezas por persona, servidas al paso. Para un cóctel que sustituye la cena se cotizan de 10 a 12 piezas.`,
      botanera: `Al carbón: Esquites tatemados, mayonesa de chile, queso añejo y epazote
De la huerta: Fruta de temporada con chile y chamoy de xoconostle de la casa
Para picar: Papas fritas en aceite de aguacate | Cacahuates y pepitas al comal | Chicharrón preparado
Algo dulce: Palanqueta de pepita con piloncillo
Nota: Barra de antojos de feria, hasta 2 o hasta 5 horas.`,
      barEst: `Incluye: Nuestros vinos de la casa | Cerveza artesanal | Bebidas sin alcohol
Nota: Las mismas horas que el evento. Sin destilados; el cliente puede traer los suyos solo si contrata la barra de vino y cerveza.`,
      barGR: `Incluye: Nuestro Tempranillo Gran Reserva | Nuestro Cabernet Sauvignon Gran Reserva | Nuestro Sauvignon Blanc | Cerveza artesanal | Bebidas sin alcohol
Nota: Las mismas horas que el evento. Sin destilados.`,
    },
  };
  const ROL = { coordinador: 'Coordinador(a)', chef: 'Chef', sous: 'Sous chef', cocinero: 'Cocinero', lavaloza: 'Lavaloza',
    cocExt: 'Cocinero externo', lavExt: 'Lavaloza externo' };
  const ORDER = ['coordinador', 'chef', 'sous', 'cocinero', 'cocExt', 'lavaloza', 'lavExt'];

  function merge(a, b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return b === undefined ? a : b;
    const o = Array.isArray(a) ? a.slice() : { ...a };
    for (const k of Object.keys(b)) o[k] = (a && typeof a[k] === 'object' && !Array.isArray(a[k])) ? merge(a[k], b[k]) : b[k];
    return o;
  }
  const config = (saved) => merge(DEFAULTS, saved || {});
  // Cost of the external waiters (paid by the client). The quote uses "estandar" or "premium"; the event page records the
  // provider actually booked. Only the premium service brings a jefe de piso (from jefeDesde waiters).
  const PROV = { estandar: 'Estándar · por confirmar', pedro: 'Pedro Pita', tauro: 'Tauro (Ramón Hernández)', premium: 'Premium · Lino Sanabria' };
  function meserosExt(crew, H, cfg, prov) {
    prov = prov === 'max' || prov === 'lino' ? 'premium' : prov === 'convenio' ? 'pedro' : PROV[prov] ? prov : 'estandar';
    const prem = prov === 'premium', mes = crew.meseros || 0, bar = crew.bar || 0, jefe = prem && mes >= (cfg.jefeDesde || 99) ? 1 : 0;
    const r = prem ? { mesero: cfg.maxMesero, barra: cfg.maxBarra, jefe: cfg.maxJefe }
      : prov === 'pedro' ? { mesero: cfg.linoHora, barra: cfg.linoHora, jefe: cfg.linoHora }
      : { mesero: cfg.stdMesero, barra: cfg.stdBarra, jefe: cfg.stdMesero };
    // Waiter shifts (19 dic 2026): crew.cena of the waiters arrive later for dinner and are on site crew.cenaH hours.
    const cena = Math.min(Math.max(0, crew.cena || 0), mes - jefe), cenaH = cena ? Math.min(H, Math.max(0, crew.cenaH || 0)) : 0;
    const horasTot = (mes + bar) * H - cena * (H - cenaH);
    const total = ((mes - jefe) * r.mesero + jefe * r.jefe + bar * r.barra) * H - cena * r.mesero * (H - cenaH), n = mes + bar;
    return { prov, provNombre: PROV[prov], jefe, mesero: mes - jefe, bar, rates: r, H, cena, cenaH, horasTot, total, hora: horasTot ? total / horasTot : 0,
      convenio: horasTot * cfg.linoHora };
  }
  const banda = (pax, cfg) => { for (const [lim, d] of cfg.bandas) if (pax <= lim) return d; return cfg.bandas[cfg.bandas.length - 1][1]; };
  const bandaNombre = (pax, cfg) => { const i = cfg.bandas.findIndex(([lim]) => pax <= lim); return ['Chico', 'Mediano', 'Grande'][i < 0 ? 2 : Math.min(i, 2)]; };

  // Slots for an event from the quote's crew (calc.crew: lider, meseros, bar, coc, lav, est) plus logged overrides.
  function plantilla(calc, cfg, extras) {
    const c = calc.crew || {}, M = cfg.equipoMax, S = [];
    const add = (rol, n, extra) => { for (let i = 0; i < n; i++) S.push({ rol, extra: extra || null }); };
    add('coordinador', c.lider || 0);
    const coc = c.coc || 0;
    add('chef', Math.min(coc, M.chef));
    add('sous', coc >= 2 ? Math.min(M.sous, 1) : 0);
    const resto = Math.max(0, coc - Math.min(coc, M.chef) - (coc >= 2 ? 1 : 0));
    add('cocinero', Math.min(resto, M.cocinero));
    add('cocExt', Math.max(0, resto - M.cocinero));
    add('lavaloza', Math.min(c.lav || 0, M.lavaloza));
    add('lavExt', Math.max(0, (c.lav || 0) - M.lavaloza));
    (extras || []).forEach(x => { if (ROL[x.rol]) S.push({ rol: x.rol, extra: x.motivo || 'Fuera de regla' }); });
    return S;
  }

  // "19:30" → minutes after midnight; -1 when missing.
  const minDe = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : -1; };
  // The overtime line for the event's day (hour of day; 0 = every hour). Unknown date: the Fri–Sun line.
  function linea_(calc, cfg) {
    const L = cfg.extraDesde || [19, 0, 0, 18, 18, 19, 19], d = String(calc.fechaIso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!d) return L[6];
    return L[new Date(Date.UTC(+d[1], +d[2] - 1, +d[3])).getUTCDay()] ?? 19;
  }

  // Everything the event pays. opts.recibido: tip actually received (cierre); default = the full agreed tip.
  function pagos(calc, cfg, opts) {
    opts = opts || {};
    const pax = calc.pax || 0, consumo = calc.consumo || 0, priv = !!calc.priv, hrs = calc.hrs || 0, H = calc.H || hrs;
    const corp = !!calc.fact;
    // The tip also covers the recorrido (before IVA, 18 dic 2026); the provider's waiters don't work it, so its part goes all to our team.
    const tourB = calc.consumoTour || 0, baseTip = consumo + tourB;
    const acordada = baseTip * cfg.propina / 100;
    const recibido = opts.recibido == null || opts.recibido === '' ? acordada : Math.max(0, Number(opts.recibido) || 0);
    const rTour = baseTip ? recibido * tourB / baseTip : 0, rResto = recibido - rTour;
    const tipMano = corp ? cfg.enManoNomina : 1;     // corporate: the servicio goes through payroll
    const slots = plantilla(calc, cfg, opts.extras);
    const ptsDe = rol => (rol === 'cocExt' || rol === 'lavExt') ? cfg.puntos.externo : (cfg.puntos[rol] || 0);
    const dias = banda(pax, cfg);
    // Hours on site, the same for everyone: event + set-up + breakdown. Overtime = the part of that window past the day's line.
    // 21 dic 2026: the quote sends its own set-up hours (10 min per table of 10, or typed by hand); older quotes use the rule.
    const antes = calc.montajeAntes ?? cfg.montajeAntes ?? 1, despues = cfg.montajeDespues ?? 1, sitioH = hrs ? hrs + antes + despues : H;
    // One tip pool by points (19 dic 2026; hours dropped 23 dic 2026): everyone who works the event, ours and the provider's waiters, earns
    // shares = role points × hours on site, and every share is worth the same. A dinner-only waiter has a waiter's points
    // for fewer hours. The recorrido's part of the tip goes only to our team (the provider's waiters don't work it).
    const ptMes = cfg.puntos.mesero ?? 0.6;
    const nLino = (calc.crew?.meseros || 0) + (calc.crew?.bar || 0), nMdb = calc.crew?.mdb || 0, nMes = nLino + nMdb;
    const nCena = Math.min(Math.max(0, calc.crew?.cena || 0), calc.crew?.meseros || 0), hCena = nCena ? Math.min(H, Math.max(0, calc.crew?.cenaH || 0)) : 0;
    // 23 dic 2026 (Eric): points only, no hours. Everyone who works the service counts once with their role's points; the hours
    // before and after are already paid (overtime for ours, the hourly rate for the provider's). The tip is earned in service.
    const hSlot = () => 1;
    const accOurs = slots.reduce((s, x) => s + ptsDe(x.rol) * hSlot(x.rol), 0);
    const accMes = ptMes * (nLino + nMdb), acc = accOurs + accMes;
    const punto = acc ? rResto / acc : 0;                    // value of one point
    const tourAcc = slots.filter(x => x.rol !== 'cocExt' && x.rol !== 'lavExt').reduce((s, x) => s + ptsDe(x.rol) * sitioH, 0);
    const puntoTour = tourAcc ? rTour / tourAcc : 0;
    const puntos = slots.reduce((s, x) => s + ptsDe(x.rol), 0) + ptMes * nMes;
    const linea = linea_(calc, cfg), ini = minDe(calc.inicio);
    // On-site window in minutes. No start time on the quote: assume the event starts at the line (set-up before it is the normal day).
    const ventana = hrs ? (() => { const a = ini >= 0 ? ini - antes * 60 : linea * 60 - antes * 60; return { a, b: a + sitioH * 60, l: linea * 60 }; })() : null;
    const otDe = end => { if (!priv || !ventana) return 0; const h = Math.max(0, end - Math.max(ventana.a, ventana.l)) / 60; return cfg.topeExtra ? Math.min(cfg.topeExtra, h) : h; };
    const otH = ventana ? otDe(ventana.b) : 0;
    // The kitchen leaves once its food is out (21 dic 2026): by default one hour after the last course (calc.postre), or at
    // the time set by hand (calc.cocinaFin). Overtime is paid on those real hours; the dishwasher and the coordinator stay to
    // the end. Tip hours do NOT shrink: the kitchen's work is front-loaded (prep before the event, never counted), so it keeps
    // the full event hours in the pool and never earns less for leaving when the food is done (Eric, 21 dic 2026).
    let cocFin = -1;
    { const cf = minDe(calc.cocinaFin), po = minDe(calc.postre); let k = cf >= 0 ? cf : (po >= 0 ? po + 60 : -1);
      if (k >= 0 && ventana) { while (k < ventana.a) k += 1440; cocFin = Math.min(k, ventana.b); } }
    const COC = new Set(['chef', 'sous', 'cocinero', 'cocExt']), salidaCoc = cocFin >= 0 && cocFin < ventana?.b;
    const otK = salidaCoc ? otDe(cocFin) : otH, menosK = salidaCoc ? (ventana.b - cocFin) / 60 : 0;
    const horasDe = rol => rol === 'lavExt' ? H : rol === 'cocExt' ? Math.max(0, H - menosK) : COC.has(rol) ? otK : otH;   // externos: paid by the hour
    const hhmm = mm => `${Math.floor(mm / 60) % 24}:${String(Math.round(mm % 60)).padStart(2, '0')}`;
    const cocina = { sale: salidaCoc ? hhmm(cocFin) : '', hasta: ventana ? hhmm(ventana.b) : '', menos: menosK, auto: salidaCoc && minDe(calc.cocinaFin) < 0 };
    const filas = slots.map((s, i) => {
      const ext = s.rol === 'cocExt' || s.rol === 'lavExt', h = horasDe(s.rol);
      const base = ext ? h * cfg.externoHora : h * (cfg.extra[s.rol] || 0) * cfg.enManoExtra;   // en mano
      const pts = ptsDe(s.rol), hp = hSlot(s.rol), acciones = pts * hp;
      const tip = (acciones * punto + (ext ? 0 : pts * sitioH * puntoTour)) * tipMano, total = base + tip;
      const hn = (cfg.dia[s.rol] || 0) / (cfg.jornadaHoras || 8);
      // Guaranteed minimum (19 dic 2026): garantiaHora × the normal hour for each hour past the day's line (the event clock);
      // the hours before the line are the person's normal shift, already paid by salary. Externos have no guarantee.
      const minimo = ext || !priv ? 0 : cfg.garantiaHora ? cfg.garantiaHora * hn * h : dias * (cfg.dia[s.rol] || 0), paga = Math.max(total, minimo), comp = paga - total;
      const hEv = ext ? H : (h > 0 ? h : sitioH);   // per-hour measure: event hours (overtime) for ours, every hour for externos
      return { i, rol: s.rol, nombre: ROL[s.rol], ext, extra: s.extra, horas: h, base, pts, horasPunto: hp, acciones, tip, total, minimo, paga, comp,
        diasNormales: ext ? null : (cfg.dia[s.rol] ? paga / cfg.dia[s.rol] : null),
        // Per hour: what the event pays for each event hour (from the day's line), against a normal hour (normal day,
        // salary plus average tips, over jornadaHoras). This is the comparison the team reads.
        sitio: ext ? horasDe(s.rol) : sitioH - (COC.has(s.rol) ? menosK : 0), regulares: ext ? 0 : Math.max(0, sitioH - (COC.has(s.rol) ? menosK : 0) - h), horasEvento: hEv, porHora: hEv ? paga / hEv : 0, horaNormal: ext ? 0 : hn,
        veces: !ext && hEv && hn ? (paga / hEv) / hn : null };
    });
    // Waiters: the provider's (paid by the client) plus any mesero Dos Búhos (billed by us at the provider's rate, paid through
    // payroll). All of them share the waiters' part of the tip equally.
    const ext = meserosExt(calc.crew || {}, H, cfg, opts.proveedor);
    const parte = ptMes * punto, parteCena = ptMes * punto;   // a dinner-only waiter gets the same share
    const grupos = [{ n: nLino - nCena, horas: H, propina: parte }, ...(nCena ? [{ n: nCena, horas: hCena, propina: parteCena }] : [])]
      .filter(g => g.n > 0).map(g => Object.assign(g, { pago: g.horas * ext.hora, cadaUno: g.horas * ext.hora + g.propina, porHora: g.horas ? (g.horas * ext.hora + g.propina) / g.horas : 0 }));
    const lino = { n: nLino, horas: H, hora: ext.hora, porPersona: nLino ? ext.total / nLino : 0, total: ext.total, propina: parte, prov: ext.prov, det: ext, grupos, cena: nCena, cenaH: hCena };
    lino.cadaUno = lino.porPersona + lino.propina;
    const mdb = { n: nMdb, horas: H, porPersona: cfg.linoHora * H, propina: parte * tipMano, total: nMdb * cfg.linoHora * H,
      costo: nMdb * cfg.linoHora * H * cfg.costoNomina };
    mdb.cadaUno = mdb.porPersona * cfg.enManoNomina + mdb.propina;
    // Support staff paid in cash: counts and rates come from the quote (calc.apoyo); older quotes fall back to Ajustes.
    const ap = calc.apoyo || {}, nEst = ap.nVal ?? (calc.crew?.est || 0), tVal = ap.tVal ?? (cfg.valet || 0);
    const nBan = ap.nBan ?? (calc.crew?.ban ?? (nEst ? 1 : 0)), tBan = ap.tBan ?? (cfg.banos || 0);
    const efectivo = { valet: nEst * tVal, nValet: nEst, tValet: tVal, banos: nBan * tBan, nBanos: nBan, tBanos: tBan };
    efectivo.total = efectivo.valet + efectivo.banos; efectivo.cotizar = efectivo.total * cfg.efectivoFactor;
    // Transport (19 dic 2026): the quote decides whether we pay it and how much per person (calc.transporte); on the event
    // page anyone who doesn't need it (rides with Lalo, lives on site) is switched off (opts.sinTransporte, slot keys).
    { const tAmt = calc.transporte != null ? Number(calc.transporte) || 0 : (priv ? cfg.transporte || 0 : 0), sinT = new Set(opts.sinTransporte || []), cnt = {}; let xi = 0;
      filas.forEach(f => { f.key = f.extra ? 'x' + (xi++) : f.rol + '#' + (cnt[f.rol] = (cnt[f.rol] || 0) + 1); f.transp = !f.ext && tAmt && !sinT.has(f.key) ? tAmt : 0; }); }
    // Staff meal (19 dic 2026): we eat together when the event runs past the day's line (the same line that starts overtime;
    // Monday and Tuesday the restaurant is closed, so always). Never during restaurant hours. The quote (calc.comida) or the
    // event sheet (opts.comida) can force it on or off: 'auto' | 'si' | 'no'.
    const comidaAuto = otH > 0, comidaModo = (opts.comida && opts.comida !== 'auto') ? opts.comida : (calc.comida || 'auto');
    const comidaOn = comidaModo === 'si' || (comidaModo !== 'no' && comidaAuto);
    const comp = filas.reduce((s, f) => s + f.comp, 0);
    const poolEq = filas.reduce((s, f) => s + f.tip / tipMano, 0), poolMes = recibido - poolEq;
    // Real cost of our overtime: gross + ISN for the first extraExentasDia hours of the day; the hours past that also carry
    // IMSS/INFONAVIT (the full costoNomina factor). Plus any benefits accrual the accountants set (prestacionesEvento).
    const exentas = cfg.extraExentasDia ?? 3, isn = cfg.isn ?? 0.03, prest = 1 + (cfg.prestacionesEvento || 0);
    const extraCosto = filas.filter(f => !f.ext).reduce((s, f) => { const r = cfg.extra[f.rol] || 0, a = Math.min(f.horas, exentas), b = Math.max(0, f.horas - exentas);
      return s + r * (a * (1 + isn) + b * cfg.costoNomina) * prest; }, 0);
    const costo = {
      extraBruto: filas.filter(f => !f.ext).reduce((s, f) => s + f.horas * (cfg.extra[f.rol] || 0), 0), extraCosto,
      externos: filas.filter(f => f.ext).reduce((s, f) => s + f.base * cfg.costoExterno, 0),
      complementoMano: comp, complementoCosto: comp / cfg.enManoNomina * cfg.costoNomina * prest, meserosDB: mdb.costo,
      transporte: filas.reduce((s, f) => s + (f.transp || 0), 0), comida: comidaOn ? (slots.length + nMes) * cfg.comida : 0, comidaN: comidaOn ? slots.length + nMes : 0,
      comidaAuto, comidaModo,
    };
    // Waiters paid by Dos Búhos (21 dic 2026): normally the client pays the provider directly; on a deal where the price
    // already covers them (calc.meserosCasa, e.g. a cash deal made under older rules), their pay is a house cost.
    costo.meserosCasa = calc.meserosCasa ? lino.total : 0;
    costo.total = costo.extraCosto + costo.externos + costo.complementoCosto + costo.meserosDB + costo.transporte + costo.comida + costo.meserosCasa;
    // Commissions and rent. Melanie: comision % on food and drink; her rentaMelanie % of the space rent is a return on her
    // investment, not a commission, after the rentaFondo % maintenance fund. Luis: on events he sells ("Prepara" = Luis), on
    // what Dos Búhos bills before IVA without service, administrative charge or tips, at his three contract rates.
    const renta = calc.sp ? (calc.sp.renta ?? Math.max(0, (calc.sp.sub || 0) - (calc.sp.op || 0))) : 0;
    const baseCom = cfg.comisionBase === 'total' ? (calc.antesIva || consumo) : consumo;
    const enEspacio = calc.espacio === 'bodega' || calc.espacio === 'garden';
    const melRenta = enEspacio ? renta * (cfg.rentaMelanie || 0) / 100 : 0, fondo = enEspacio ? renta * (cfg.rentaFondo || 0) / 100 : 0;
    // Per event, Eric or Melanie can waive her food-and-drink commission (opts.sinComision, from the event sheet).
    const sinCom = !!(opts && opts.sinComision), otro = sinCom ? 0 : baseCom * (cfg.comision || 0) / 100;
    const comision = { pct: cfg.comision || 0, base: baseCom, otro, renta, enEspacio, melRenta, fondo, rentaPct: cfg.rentaMelanie || 0,
      fondoPct: cfg.rentaFondo || 0, monto: otro, pendiente: !cfg.comision, sin: sinCom };
    const vendioLuis = /luis/i.test(calc.por || ''), baseLuis = calc.baseComision ?? (consumo + renta), T = cfg.luisTramos || {};
    const opciones = [T.t1, T.t2, T.t3].map(pct => ({ pct: pct || 0, monto: vendioLuis ? baseLuis * (pct || 0) / 100 : 0 }));
    const comisionLuis = { aplica: vendioLuis, base: baseLuis, opciones, tramos: T, monto: 0 };   // monto: set by the accountants, not per event
    const margen = margenDe(calc, cfg, opts, { consumo, renta, costo, comision, comisionLuis, pax });
    return { corp, acordada, recibido, poolEq, poolMes, puntos, punto, dias, banda: bandaNombre(pax, cfg), cocina, filas, lino, mdb, efectivo, costo, comision, comisionLuis, margen };
  }

  // What Dos Búhos keeps from an event after every cost (18 dic 2026), before fixed overhead. Needs calc.costIn (saved by the
  // quoter from 18 dic 2026); older quotes return null. Luis's commission is counted at his top rate: in a month he misses
  // his target, the difference stays with the house (internal clawback fund, paid as a year-end bonus if he recovers).
  function margenDe(calc, cfg, opts, x) {
    const CI = calc.costIn; if (!CI) return null;
    const V = cfg.vino || {}, pb = V.prod > 0 ? V.prod : (V.dist || 0), pg = V.prodGR > 0 ? V.prodGR : (V.distGR || 0);
    const op = (calc.operacion && calc.operacion.cobro) || 0;
    // 21 dic 2026: the recorrido (sold IVA included) is income too; its wine is in the bottle count.
    const ingresos = x.consumo + x.renta + op + (calc.tourIngreso || 0);
    const tarjetaMonto = Math.max(0, Number(opts.tarjeta) || 0);
    const c = {
      alimentos: CI.alimentos || 0,
      vino: (CI.botellas || 0) * pb + (CI.botellasGR || 0) * pg,
      otros: CI.otros || 0,
      loza: (calc.loza && calc.loza.costo) || 0,
      personal: x.costo.total,
      insumos: (cfg.insumosPax || 0) * x.pax,
      tarjeta: tarjetaMonto * (cfg.tarjetaPct || 0) / 100,
      melanie: x.comision.otro,
      luis: x.comisionLuis.aplica ? (x.comisionLuis.opciones[2] || {}).monto || 0 : 0,
      melRenta: x.comision.melRenta,
      fondo: x.comision.fondo,
    };
    if (calc.incluido) { c.melanie = 0; c.melRenta = 0; c.fondo = 0;
      const pre = ingresos - Object.values(c).reduce((a, b) => a + b, 0);
      c.melanie = x.comision.sin ? 0 : Math.max(0, pre) * (cfg.melanieIncluido ?? 25) / 100; }
    const costos = Object.values(c).reduce((a, b) => a + b, 0), queda = ingresos - costos, pct = ingresos ? queda / ingresos * 100 : 0;
    const nota = pct >= 45 ? 'A' : pct >= 35 ? 'B' : pct >= 25 ? 'C' : 'D';
    return { ingresos, op, c, costos, queda, pct, nota, bajo: pct < (cfg.margenMin || 0), vinoEst: !(V.prod > 0),
      alimentosEst: CI.fuente !== 'lalo', tarjetaMonto, luisAplica: x.comisionLuis.aplica, incluido: !!calc.incluido };
  }

  // "Curso: a | b" lines → { cursos: [[curso, [platos]]], nota }
  function menuParse(txt) {
    const cursos = [], out = { cursos, nota: '' };
    String(txt || '').split(/\n+/).map(l => l.trim()).filter(Boolean).forEach(l => {
      const i = l.indexOf(':'), k = i > 0 ? l.slice(0, i).trim() : '', v = i > 0 ? l.slice(i + 1).trim() : l;
      if (/^nota$/i.test(k)) out.nota = v; else cursos.push([k, v.split('|').map(x => x.trim()).filter(Boolean)]);
    });
    return out;
  }

  // Plain-language rules for the team (Spanish), shared by the event page and /equipo.
  function lineasTexto(cfg) {
    const L = cfg.extraDesde || DEFAULTS.extraDesde, D = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], by = {};
    [1, 2, 3, 4, 5, 6, 0].forEach(i => { (by[L[i]] = by[L[i]] || []).push(D[i]); });
    const y = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a[0];
    return Object.entries(by).sort((a, b) => (+a[0] || 99) - (+b[0] || 99)).map(([h, ds]) => +h ? `${y(ds)}, desde las ${h}:00` : `${y(ds)} (cerrado), todas las horas`).join('; ');
  }
  const minimoTexto = cfg => cfg.garantiaHora ? `nunca menos de ${String(cfg.garantiaHora).replace('.', ',')} veces tu hora normal por cada hora de tiempo extra` : `nunca menos de ${cfg.bandas[0][1]} días normales por evento`;
  // PDF file names (19 dic 2026): "Propuesta - 2027-03-05 - Heather Jordan". Only the document, the date and the client's
  // name (first part, before any " - " or "·", at most 28 characters); the event name made them run on.
  function nombreArchivo(tipo, iso, cliente) {
    let c = String(cliente || '').split(/\s+[-–·|]\s+|,/)[0].trim();
    if (c.length > 28) c = c.slice(0, 28).replace(/\s+\S*$/, '').replace(/\s+(de|del|la|las|los|el|y)$/i, '');
    return [tipo, iso, c].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|.]+/g, '');
  }
  // Suggested deposit and late-stay rate for a number of guests (23 dic 2026).
  const deposito = (pax, cfg) => { const d = (cfg && cfg.deposito) || DEFAULTS.deposito, r = d.redondeo || 1; return Math.ceil(Math.max(d.min, d.pax * (+pax || 0)) / r) * r; };
  const tardeMedia = (pax, cfg) => { const t = (cfg && cfg.tarde) || DEFAULTS.tarde; return Math.max(t.min, t.pax * (+pax || 0)); };
  // "21:00" minus 30 minutes = "20:30"; wraps at midnight and keeps the hour unpadded like the quote's time picker. "" if no time.
  const horaMenos = (t, min) => { const mm = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); if (!mm) return ''; const x = (((+mm[1] * 60 + +mm[2] - (+min || 0)) % 1440) + 1440) % 1440; return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
  const api = { deposito, tardeMedia, horaMenos, nombreArchivo, lineasTexto, minimoTexto, linea: linea_, DEFAULTS, ROL, ORDER, config, merge, banda, bandaNombre, plantilla, pagos, menuParse, meserosExt, PROV };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.VELADA = api;
})(typeof window !== 'undefined' ? window : globalThis);
