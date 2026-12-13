// Velada · reglas de pago de eventos (decididas el 11–13 de diciembre de 2026).
// The quote fixes the crew; this file turns the crew into pay: the 15% tip (10% our team by points, 5% the provider's
// waiters), our overtime, the guaranteed minimum in normal days, the provider's waiters, cash helpers and the commission.
// Shared by index.html (summary under the quote) and evento.html (the event page). Defaults below; Ajustes overrides them.
(function (root) {
  const DEFAULTS = {
    propina: 15, equipo: 10, meseros: 5,          // % del consumo antes de IVA
    puntos: { coordinador: 1.5, chef: 1.5, sous: 1.25, cocinero: 1, lavaloza: 1, externo: 0.5 },
    bandas: [[60, 1.5], [150, 2], [100000, 3]],    // hasta N invitados → días normales garantizados
    dia: { coordinador: 1087, chef: 1217, sous: 1147, cocinero: 1008, lavaloza: 923 },     // día normal: base + propinas
    extra: { coordinador: 143, chef: 142, sous: 129, cocinero: 104, lavaloza: 89 },       // tiempo extra por hora (al doble)
    topeExtra: 4,          // horas extra al día como máximo
    enManoExtra: 0.90,     // lo que queda en mano del tiempo extra tras retención
    enManoNomina: 0.76,    // lo que queda en mano de un bono por nómina (servicio corporativo, complemento al mínimo)
    costoNomina: 1.26,     // costo para la casa por peso bruto de nómina
    externoHora: 150,      // cocinero o lavaloza externo que contratamos, por hora en mano
    costoExterno: 1.57,    // costo por peso en mano de un externo en nómina
    linoHora: 150,         // mesero o bartender del proveedor, por hora (lo paga el cliente)
    linoNombre: '',       // se imprime en la cotización; vacío = "nuestro proveedor"
    valet: 0, banos: 0,    // pago en efectivo por evento (pendiente de definir)
    efectivoFactor: 1.67,  // se cotiza en efectivo × 1.67 (no es deducible)
    transporte: 150, comida: 50,
    comision: 0, comisionBase: 'consumo',   // comisión de Melanie: % y base (pendiente)
    equipoMax: { coordinador: 2, chef: 1, sous: 1, cocinero: 2, lavaloza: 1 },
    plantilla: { coordinador: ['Jess', 'Fer', 'Michael'], chef: ['Lalo'], sous: [], cocinero: ['Issa', 'Liz', 'Pepe'], lavaloza: ['Ana'] },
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

  // Everything the event pays. opts.recibido: tip actually received (cierre); default = the full agreed tip.
  function pagos(calc, cfg, opts) {
    opts = opts || {};
    const pax = calc.pax || 0, consumo = calc.consumo || 0, priv = !!calc.priv, hrs = calc.hrs || 0, H = calc.H || hrs;
    const corp = !!calc.fact;
    const acordada = consumo * cfg.propina / 100;
    const recibido = opts.recibido == null || opts.recibido === '' ? acordada : Math.max(0, Number(opts.recibido) || 0);
    const poolEq = cfg.propina ? recibido * cfg.equipo / cfg.propina : 0, poolMes = cfg.propina ? recibido * cfg.meseros / cfg.propina : 0;
    const tipMano = corp ? cfg.enManoNomina : 1;     // corporate: the servicio goes through payroll
    const slots = plantilla(calc, cfg, opts.extras);
    const ptsDe = rol => (rol === 'cocExt' || rol === 'lavExt') ? cfg.puntos.externo : (cfg.puntos[rol] || 0);
    const puntos = slots.reduce((s, x) => s + ptsDe(x.rol), 0), punto = puntos ? poolEq / puntos : 0;
    const dias = banda(pax, cfg);
    const horasDe = rol => {
      if (rol === 'cocExt' || rol === 'lavExt') return H;   // externos: event + set-up, paid by the hour
      if (!priv) return 0;
      const h = rol === 'coordinador' ? hrs + 1 : rol === 'lavaloza' ? hrs + 2 : hrs;
      return Math.min(cfg.topeExtra, h);
    };
    const filas = slots.map((s, i) => {
      const ext = s.rol === 'cocExt' || s.rol === 'lavExt', h = horasDe(s.rol);
      const base = ext ? h * cfg.externoHora : h * (cfg.extra[s.rol] || 0) * cfg.enManoExtra;   // en mano
      const pts = ptsDe(s.rol), tip = pts * punto * tipMano, total = base + tip;
      const minimo = ext ? 0 : dias * (cfg.dia[s.rol] || 0), paga = Math.max(total, minimo), comp = paga - total;
      return { i, rol: s.rol, nombre: ROL[s.rol], ext, extra: s.extra, horas: h, base, pts, tip, total, minimo, paga, comp,
        diasNormales: ext ? null : (cfg.dia[s.rol] ? paga / cfg.dia[s.rol] : null) };
    });
    // Waiters: the provider's (paid by the client) plus any mesero Dos Búhos (billed by us at the provider's rate, paid through
    // payroll). All of them share the waiters' part of the tip equally.
    const nLino = (calc.crew?.meseros || 0) + (calc.crew?.bar || 0), nMdb = calc.crew?.mdb || 0, nMes = nLino + nMdb;
    const parte = nMes ? poolMes / nMes : 0;
    const lino = { n: nLino, horas: H, hora: cfg.linoHora, porPersona: cfg.linoHora * H, total: nLino * cfg.linoHora * H, propina: parte };
    lino.cadaUno = lino.porPersona + lino.propina;
    const mdb = { n: nMdb, horas: H, porPersona: cfg.linoHora * H, propina: parte * tipMano, total: nMdb * cfg.linoHora * H,
      costo: nMdb * cfg.linoHora * H * cfg.costoNomina };
    mdb.cadaUno = mdb.porPersona * cfg.enManoNomina + mdb.propina;
    const nEst = calc.crew?.est || 0;
    const efectivo = { valet: nEst * (cfg.valet || 0), nValet: nEst, banos: cfg.banos || 0 };
    efectivo.total = efectivo.valet + efectivo.banos; efectivo.cotizar = efectivo.total * cfg.efectivoFactor;
    const comp = filas.reduce((s, f) => s + f.comp, 0);
    const costo = {
      extraBruto: filas.filter(f => !f.ext).reduce((s, f) => s + f.horas * (cfg.extra[f.rol] || 0), 0),
      externos: filas.filter(f => f.ext).reduce((s, f) => s + f.base * cfg.costoExterno, 0),
      complementoMano: comp, complementoCosto: comp / cfg.enManoNomina * cfg.costoNomina, meserosDB: mdb.costo,
      transporte: priv ? slots.length * cfg.transporte : 0, comida: slots.length * cfg.comida,
    };
    costo.total = costo.extraBruto * 1.03 + costo.externos + costo.complementoCosto + costo.meserosDB + costo.transporte + costo.comida;
    const baseCom = cfg.comisionBase === 'total' ? (calc.antesIva || consumo) : consumo;
    const comision = { pct: cfg.comision || 0, base: baseCom, monto: baseCom * (cfg.comision || 0) / 100, pendiente: !cfg.comision };
    return { corp, acordada, recibido, poolEq, poolMes, puntos, punto, dias, banda: bandaNombre(pax, cfg), filas, lino, mdb, efectivo, costo, comision };
  }

  const api = { DEFAULTS, ROL, ORDER, config, merge, banda, bandaNombre, plantilla, pagos };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.VELADA = api;
})(typeof window !== 'undefined' ? window : globalThis);
