// Reservas, one day at a time (redesign, Dec 2026). The week still loads in one GET (/api/semana); the page shows the
// day that is picked in the strip of days at the top:
//   header       "Reservas", the day's date, and + for a new reservation
//   day strip    the open days of the week with their covers; a dot marks days with something to know; week arrows
//   warnings     guest names are not updating
//   the day      covers and tables, confirmed against still to confirm, the next (or first) arrival
//   por resolver only what someone has to act on and the list does not make obvious (rules below), each one with
//                what to do, each one hidden until tomorrow with its ✕
//   the list     the day's bookings: time, people, kind, name, table, status, what the guest asked; contact buttons
// Phones read it top to bottom; wide screens put "to know" in a rail on the right and show the tables timeline under
// the list. Everything a guest or OpenTable wrote is escaped.

export function crearReservas(H) {
  const { esc, num, cuantos, pesos, IC, pf, sumar, DIAS, DIA_C, MESES, mayus, fLargo, hace, S, estadoDe, nombreDe, telDe, mensajeConfirmar, notaCorta,
    lineaMesas, GRANDE, ORIGEN_C, EXP_C, minutosDe, ahoraMin, duracion, ruta, ir, hoyLocal, repintar, api, avisoC, hoja, ligaCorreo, atrCorreo,
    TIPOS_R, tipoReserva, ocupacion, mesasDe, avisosCerrados, minDelDia, RESET_MESA, MES_C } = H;

  // ---------- Which day is shown ----------
  const enSemana = (d, f) => f >= d.desde && f <= d.hasta;
  // Closed days (Monday, Tuesday) are never shown unless something is booked on them: landing on one (a week arrow,
  // a link, today being Monday) moves to the next day with service that week, else the last one before it.
  const conServicio = (x) => x.abierto || x.reservas.length > 0;
  function diaElegido(d) {
    const f = enSemana(d, S.fecha) ? S.fecha : enSemana(d, d.hoy) ? d.hoy : d.desde;
    const dia = d.dias.find((x) => x.fecha === f);
    if (dia && conServicio(dia)) return dia;
    return d.dias.find((x) => x.fecha > f && conServicio(x)) || [...d.dias].reverse().find((x) => x.fecha < f && conServicio(x)) || dia || d.dias[0];
  }
  const vivas = (dia) => dia.reservas.filter((r) => r.estado !== 'cancelled' && r.estado !== 'no_show');
  const personas = (rs) => rs.reduce((a, r) => a + (r.personas || 0), 0);
  const etiqueta = (d, f) => (f === d.hoy ? 'Hoy' : `${DIA_C[pf(f).w]} ${pf(f).d}`);

  // ---------- Por resolver ----------
  // Eric, 6 Dec 2026: "make sure that it's actionable and important and isn't just cluttering the app". An item shows only
  // when someone has to do something the list does not make obvious, while it can still be done, and it says what to do.
  // What a card already shows (party size, table, kind, occasion, the guest's request and notes) is never repeated here.
  // Each item hides until tomorrow with its ✕ and comes back if it is still true. The rules, most urgent first:
  //   mesa      two restaurant parties on one table at once: the later one arrives before the earlier one would leave
  //             (the usual stay, ESTANCIA, plus RESET minutes to clear the table) and has not arrived yet. Move one.
  //             A guided visit's "table" is the tour slot, shared by every party on that tour: never a clash.
  //   doble     one guest, two bookings of the same kind that day (a guided visit and lunch is not a duplicate).
  //   reagenda  a guest cancelled one booking and the other one is still unconfirmed.
  //   falto     a guest who did not show up before, this booking still unconfirmed.
  //   sinmesa   a restaurant booking for today or tomorrow without a table.
  //   sintel    bookings still unconfirmed with no phone on file: nobody can confirm them, or call when the table sits
  //             empty (Dec 2026: one in five of these did not show up, against one in twelve with a phone). One item
  //             per day, naming each booking; with only an email, it says to ask for the number there.
  //   prepago   an online payment for an experience with no booking to match it.
  //   sinconf   today's or tomorrow's bookings still unconfirmed, when that day is not the one on screen.
  //   abiertas  bookings of past days nobody closed in OpenTable.
  //   grupos    groups of six or more booked beyond this week, unconfirmed and with no phone: one item for all of them,
  //             while there is still time to find the number (the server lists them: d.sinTelefono).
  // Days after the one on screen add their mesa, doble, reagenda, sintel and prepago items (worth fixing ahead of time).
  const RESET = RESET_MESA;
  const ORDEN = { mesa: 1, doble: 2, reagenda: 3, falto: 4, sinmesa: 5, sintel: 6, prepago: 7, sinconf: 8, abiertas: 9, grupos: 10 };
  const ADELANTE = new Set(['mesa', 'doble', 'reagenda', 'prepago', 'sintel']);
  // A guest is the same person across bookings when the phone (last ten digits), the email or the full name match.
  const quien = (r) => {
    const h = r.huesped; if (!h) return null;
    const t = String(h.telefono || '').replace(/\D/g, '').slice(-10);
    if (t.length >= 8) return `t${t}`;
    if (h.correo) return `c${String(h.correo).toLowerCase()}`;
    return h.nombre ? `n${String(h.nombre).trim().toLowerCase()}` : null;
  };
  const nombre = (r) => `<b>${nombreDe(r)}</b>`;
  const ocasion = (r) => String(r.huesped?.ocasion || '').trim().toLowerCase();
  const sinConf = (r, dia) => estadoDe(r, dia).c === 'reservada';

  function porResolverDia(dia, hoy) {
    if (dia.pasado) return [];
    const items = [], vs = vivas(dia);
    const item = (tipo, rs, txt) => items.push({ tipo, orden: ORDEN[tipo], r: rs[0], ids: rs.map((r) => r.id), dia: dia.fecha, clave: `pr:${tipo}:${dia.fecha}:${rs.map((r) => r.id).join('+')}`, txt });
    // mesa: walk each table in time order
    const enMesa = new Map();
    for (const r of vs) { const o = ocupacion(r); if (!o || !r.mesa || tipoReserva(r) !== 'restaurante') continue; for (const m of mesasDe(r.mesa)) { if (!enMesa.has(m)) enMesa.set(m, []); enMesa.get(m).push({ r, ...o }); } }
    const vistos = new Set();
    for (const [m, xs] of [...enMesa].sort()) {
      xs.sort((x, y) => x.a - y.a);
      for (let i = 1; i < xs.length; i++) {
        const sig = xs[i]; if (sig.r.llego || sig.r.sentado) continue;
        const antes = xs.slice(0, i).filter((x) => !(x.r.salio && minDelDia(x.r.salio) <= sig.a) && x.b + RESET > sig.a).pop();
        if (!antes || vistos.has(`${antes.r.id}|${sig.r.id}`)) continue;
        vistos.add(`${antes.r.id}|${sig.r.id}`);
        const p = (x) => num(x.r.personas || 0);
        item('mesa', [sig.r, antes.r], antes.a === sig.a
          ? `<b>${esc(m)} a las ${esc(sig.r.hora || 's/h')}</b>: tiene dos reservaciones a la misma hora, ${nombre(antes.r)} (${p(antes)}) y ${nombre(sig.r)} (${p(sig)}). Cambia una de mesa.`
          : `<b>${esc(m)} a las ${esc(sig.r.hora || 's/h')}</b>: llega ${nombre(sig.r)} (${p(sig)}) y ${nombre(antes.r)} (${p(antes)}, desde las ${esc(antes.r.hora || 's/h')}) seguiría en la mesa. Cambia una de mesa.`);
      }
    }
    // doble
    const porQuien = new Map();
    for (const r of vs) { const k = quien(r); if (!k) continue; const kk = `${tipoReserva(r)}|${k}`; if (!porQuien.has(kk)) porQuien.set(kk, []); porQuien.get(kk).push(r); }
    for (const [kk, rs] of porQuien) {
      if (rs.length < 2) continue;
      item('doble', rs, `${nombre(rs[0])} tiene ${rs.length === 2 ? 'dos reservaciones' : `${num(rs.length)} reservaciones`} de ${TIPOS_R[kk.split('|')[0]].toLowerCase()}: ${rs.map((r) => `${esc(r.hora || 's/h')} para ${num(r.personas || 0)}`).join(' y ')}. Si es una sola, cancela la otra en OpenTable.`);
    }
    // reagenda
    for (const c of dia.reservas.filter((r) => r.estado === 'cancelled')) {
      const k = quien(c), otra = k && vs.find((r) => quien(r) === k && sinConf(r, dia));
      if (otra) item('reagenda', [otra, c], `${nombre(otra)} canceló la de las ${esc(c.hora || 's/h')} y tiene otra a las ${esc(otra.hora || 's/h')} para ${num(otra.personas || 0)} sin confirmar. Confírmala.`);
    }
    // falto
    for (const r of vs) if (r.historial?.faltas && sinConf(r, dia)) item('falto', [r], `${nombre(r)} no llegó ${r.historial.faltas === 1 ? 'una vez' : `${num(r.historial.faltas)} veces`} antes y esta reservación no está confirmada. Confirma que sí viene.`);
    // sinmesa
    if (dia.fecha <= sumar(hoy, 1)) for (const r of vs) if (!r.mesa && tipoReserva(r) === 'restaurante') item('sinmesa', [r], `${nombre(r)}, ${esc(r.hora || 's/h')} para ${num(r.personas || 0)}, no tiene mesa. Asígnala en OpenTable.`);
    // sintel: only once the guest's data has arrived (a booking made a minute ago is not "without a phone" yet); not
    // for a booking that already arrived, nor for one whose time passed half an hour ago. One booking opens its sheet;
    // several open the day, where each card carries the flag.
    const ya = dia.fecha === hoy ? ahoraMin() : -1;
    const mudas = vs.filter((r) => r.huesped && !telDe(r.huesped) && sinConf(r, dia) && !r.llego && !r.sentado && !(r.hora && minutosDe(r.hora) < ya - 30));
    const muda = (r) => `${nombre(r)}, ${esc(r.hora || 's/h')} para ${num(r.personas || 0)}, no tiene teléfono${r.huesped.correo ? '. Pídeselo por correo y captúralo en OpenTable.' : ' ni correo: no hay cómo confirmarla. Consigue su número y captúralo en OpenTable.'}`;
    if (mudas.length === 1) item('sintel', mudas, muda(mudas[0]));
    else if (mudas.length) items.push({ tipo: 'sintel', orden: ORDEN.sintel, ids: mudas.map((r) => r.id), dia: dia.fecha, clave: `pr:sintel:${dia.fecha}:${mudas.map((r) => r.id).join('+')}`,
      txt: `<b>${num(mudas.length)} reservaciones sin teléfono</b>: ${mudas.map((r) => `${nombre(r)} (${esc(r.hora || 's/h')}, ${num(r.personas || 0)})`).join(', ')}. No hay cómo confirmarlas por WhatsApp. Consigue los números y captúralos en OpenTable.`,
      de: Object.fromEntries(mudas.map((r) => [r.id, muda(r)])) });                  // what each booking's own sheet says
    // prepago (no amounts here: sales figures stay with management)
    for (const c of dia.prepagos || []) if (c.motivo === 'sin_reserva') items.push({ tipo: 'prepago', orden: ORDEN.prepago, dia: dia.fecha, hora: c.hora, clave: `pr:prepago:${dia.fecha}:${c.hora}:${c.experiencia}`, txt: `Hay un pago en línea de «${esc(c.experiencia)}» para las ${esc(c.hora)} sin reservación que coincida. Búscala o créala en OpenTable.` });
    const hora = (x) => (x.r?.hora ? minutosDe(x.r.hora) : x.hora ? minutosDe(x.hora) : 9999);
    return items.sort((a, b) => a.orden - b.orden || hora(a) - hora(b));
  }

  const vigente = (x) => avisosCerrados()[x.clave] !== hoyLocal();
  function porResolver(d, sel) {
    const items = porResolverDia(sel, d.hoy).map((x) => ({ ...x, cuando: `${sel.fecha === d.hoy ? 'Hoy' : etiqueta(d, sel.fecha)}${x.r?.hora || x.hora ? ` ${x.r?.hora || x.hora}` : ''}` }));
    for (const f of [d.hoy, sumar(d.hoy, 1)]) {
      if (f === sel.fecha) continue;
      const dia = d.dias.find((x) => x.fecha === f); if (!dia || dia.pasado) continue;
      const n = vivas(dia).filter((r) => sinConf(r, dia)).length;
      if (n) items.push({ tipo: 'sinconf', orden: ORDEN.sinconf, dia: f, clave: `pr:sinconf:${f}`, cuando: f === d.hoy ? 'Hoy' : 'Mañana', txt: `${cuantos(n, 'reservación sigue', 'reservaciones siguen')} sin confirmar. ${f === d.hoy ? 'Escríbeles ya.' : 'Escríbeles hoy.'}` });
    }
    for (const dia of d.dias) {
      if (dia.fecha <= sel.fecha || dia.pasado) continue;
      for (const x of porResolverDia(dia, d.hoy)) if (ADELANTE.has(x.tipo)) items.push({ ...x, cuando: `${etiqueta(d, dia.fecha)}${x.r?.hora || x.hora ? ` ${x.r?.hora || x.hora}` : ''}` });
    }
    if (enSemana(d, d.hoy) && d.sinTelefono?.length) {
      const xs = d.sinTelefono, gente = xs.reduce((a, x) => a + (x.personas || 0), 0);
      const cada = xs.map((x) => { const p = pf(x.fecha); return `<b>${x.nombre ? esc(x.nombre) : 'Huésped sin nombre'}</b> (${p.d} ${MES_C[p.m - 1]}, ${num(x.personas || 0)})`; }).join(', ');
      items.push({ tipo: 'grupos', orden: ORDEN.grupos, dia: xs[0].fecha, clave: `pr:grupos:${xs.map((x) => x.id).join('+')}`, cuando: 'Más adelante',
        txt: xs.length === 1
          ? `${cada} es un grupo sin teléfono y sin confirmar. Consigue su número con tiempo y captúralo en OpenTable.`
          : `<b>${num(xs.length)} grupos sin teléfono</b> y sin confirmar, ${cuantos(gente, 'persona', 'personas')}: ${cada}. Consigue los números con tiempo y captúralos en OpenTable.` });
    }
    if (enSemana(d, d.hoy)) {
      const abiertas = d.dias.filter((x) => x.pasado).flatMap((x) => x.reservas.filter((r) => estadoDe(r, x).c === 'sincerrar').map(() => x.fecha));
      if (abiertas.length) items.push({ tipo: 'abiertas', orden: ORDEN.abiertas, dia: abiertas[0], clave: `pr:abiertas:${abiertas.length}`, cuando: 'Días pasados', txt: `${cuantos(abiertas.length, 'reservación sigue abierta', 'reservaciones siguen abiertas')} en OpenTable. Márcalas como atendidas o que no llegaron.` });
    }
    return S.verOcultos ? items : items.filter(vigente);
  }
  // Hidden is not solved (Eric, 6 Dec 2026): what was hidden today is counted and can be shown again; tomorrow it is back.
  const ocultosHoy = (d, sel) => { const v = S.verOcultos; S.verOcultos = true; const n = porResolver(d, sel).filter((x) => !vigente(x)).length; S.verOcultos = v; return n; };
  // A day in the strip gets a dot when it has something to resolve (still showing), or unconfirmed bookings today or tomorrow.
  const diaConPendiente = (d, x) => !x.pasado && (porResolverDia(x, d.hoy).some(vigente)
    || (x.fecha <= sumar(d.hoy, 1) && vigente({ clave: `pr:sinconf:${x.fecha}` }) && vivas(x).some((r) => sinConf(r, x))));
  // What the card itself flags next to its status, from the same rules, in two or three words.
  const MARCA = { mesa: 'Choca en la mesa', doble: '¿Duplicada?', reagenda: 'Canceló otra', falto: 'No llegó antes', sintel: 'Sin teléfono' };
  function marcas(dia) {
    const out = new Map();
    for (const x of porResolverDia(dia, S.datos?.hoy || hoyLocal())) {
      if (!MARCA[x.tipo]) continue;
      for (const id of x.tipo === 'mesa' || x.tipo === 'doble' || x.tipo === 'sintel' ? x.ids : [x.ids[0]]) if (!out.has(id)) out.set(id, MARCA[x.tipo]);
    }
    return out;
  }

  // ---------- Pieces ----------
  function cabecera(d, sel) {
    const nueva = sel.fecha >= d.hoy ? sel.fecha : d.hoy, lejos = !enSemana(d, d.hoy);
    return `<div class="r2-top">
      <div class="r2-t"><h1>Reservas</h1>
      </div>
      <p class="r2-fl"><button type="button" class="r2-fecha" data-calendario aria-haspopup="dialog" aria-label="${esc(`${mayus(fLargo(sel.fecha))}. Abrir el calendario`)}">${IC.calendario || ''}<span>${esc(mayus(fLargo(sel.fecha)))}</span>${IC.abajo}</button>${lejos ? `<button type="button" class="r2-ahora" data-rdia="${d.hoy}">Hoy</button>` : ''}</p>
      ${tira(d, sel)}
      <button class="r2-nueva" type="button" data-nueva="${nueva}" aria-label="Nueva reservación">${IC.mas}<span>Nueva reservación</span></button>
    </div>`;
  }

  function tira(d, sel) {
    const dias = d.dias.filter((x) => conServicio(x) || x.fecha === sel.fecha);
    const chip = (x) => {
      // Days already served count everyone who came (Parrot); today and ahead, the people booked (Eric, 7 Dec 2026).
      const tiene = diaConPendiente(d, x), elegido = x.fecha === sel.fecha, vino = x.pasado && x.vinieron, n = vino ? x.vinieron.total : x.totales.personas;
      return `<button type="button" class="r2-dia${elegido ? ' si' : ''}${x.fecha === d.hoy ? ' hoy' : ''}" data-rdia="${x.fecha}" aria-pressed="${elegido}" aria-label="${esc(`${mayus(fLargo(x.fecha))}: ${x.abierto ? `${cuantos(n, 'persona', 'personas')}${vino ? ' vinieron' : ''}` : 'sin servicio'}${tiene ? ', hay algo por resolver' : ''}`)}">
        ${tiene ? '<i aria-hidden="true"></i>' : ''}<small>${x.fecha === d.hoy ? 'Hoy' : `${DIA_C[pf(x.fecha).w]} ${pf(x.fecha).d}`}</small><b class="${n ? '' : 'cero'}">${x.abierto ? num(n) : '–'}</b></button>`;
    };
    // Every service day of the week fits on screen (no scrolling, no arrows). Swipe it, or tap the date, for other weeks.
    const entra = S.rDir ? (S.rDir > 0 ? ' entra-der' : ' entra-izq') : ''; S.rDir = 0;
    return `<nav class="r2-dias${dias.length > 5 ? ' apretado' : ''}${entra}" style="--n:${dias.length}" aria-label="Días de esta semana; desliza para cambiar de semana" data-deslizar>${dias.map(chip).join('')}</nav>`;
  }

  function avisos(d) {
    let h = '';
    if (d.fresco?.errorHuespedes) h += avisoC('huespedes', `${IC.alerta}<p><b>Los nombres de los huéspedes no se están actualizando.</b> Se reintenta solo.</p>`, 'r2-aviso mal');
    return h;
  }

  // The day at a glance (Eric, 6 Dec 2026). One color per kind of booking, the same as the cards and the tables, so the
  // bar is split by kind and never by status; the people expected without a booking are their own striped piece, with
  // the number said outright; the status of the bookings is words with icons (✕ red: unconfirmed), not more colors.
  function resumen(d, sel) {
    const vs = vivas(sel), total = personas(vs);
    if (!sel.abierto && !sel.reservas.length) return `<section class="r2-hoy"><p class="r2-vacio">${mayus(DIAS[pf(sel.fecha).w])}: sin servicio.</p></section>`;
    // Today: the next arrival. Another day: the first one.
    let lado = '';
    const conHora = vs.filter((r) => r.hora).sort((a, b) => minutosDe(a.hora) - minutosDe(b.hora));
    if (sel.fecha === d.hoy) {
      const ya = ahoraMin(), sig = conHora.find((r) => !(r.sentado || r.llego || r.estado === 'completed') && minutosDe(r.hora) >= ya - 20);
      if (sig) { const falta = minutosDe(sig.hora) - ya; lado = `<button type="button" class="r2-sig" data-abrir="${esc(sig.id)}"><small>Siguiente llegada</small><b>${esc(sig.hora)}</b><span>${falta > 0 ? `en ${duracion(falta * 60_000)}` : 'ahora'}</span></button>`; }
    } else if (!sel.pasado && conHora[0]) lado = `<div class="r2-sig"><small>Primera llegada</small><b>${esc(conHora[0].hora)}</b></div>`;

    const porTipo = Object.keys(TIPOS_R).map((k) => { const rs = vs.filter((r) => tipoReserva(r) === k); return { k, n: personas(rs), g: rs.length }; }).filter((x) => x.g);
    // Walk-ins: what usually comes on this weekday (Parrot's guests minus the bookings, averaged over recent weeks), or,
    // once people arrive, what came. Who came is Parrot's (Eric, 7 Dec 2026): guests at restaurant tables beyond the
    // reserved ones seated there, plus tour tickets sold at the store beyond the reserved tour visitors. Without Parrot
    // for the day, the walk-ins the hosts typed into OpenTable.
    const ll = sel.vinieron, pRest = ll?.sinRest || 0, pVis = ll?.sinTours || 0;
    const pr = sel.pronostico, ya = ll ? pRest + pVis : sel.sinReservar?.personas || 0, dia = DIAS[pf(sel.fecha).w];
    const espera = !sel.pasado && pr?.sinReservar != null ? Math.max(pr.sinReservar, ya) : null;
    const walk = espera ?? ya;
    // A day already served splits the people without a booking into restaurant and tours, each its own line.
    const partido = !!ll && espera == null;
    const sueltos = partido ? [pRest ? { n: pRest, t: 'Sin reservación', s: 'en el restaurante' } : null, pVis ? { n: pVis, t: 'Tour sin reservación', s: 'boletos en la tienda' } : null].filter(Boolean) : [];
    const piezas = [...porTipo.map((x) => ({ cls: `t-${x.k}`, n: x.n, txt: `${num(x.n)} ${TIPOS_R[x.k].toLowerCase()}` })),
      ...(partido ? sueltos.map((x) => ({ cls: 'walk', n: x.n, txt: `${num(x.n)} ${x.t.toLowerCase()} ${x.s}` })) : walk ? [{ cls: 'walk', n: walk, txt: `${num(walk)} sin reservación` }] : [])];
    const barra = piezas.length ? `<div class="r2-barra" role="img" aria-label="${esc(piezas.map((x) => x.txt).join(', '))}">${piezas.map((x) => `<i class="${x.cls}" style="flex:${x.n}"></i>`).join('')}</div>` : '';
    const leyenda = `<ul class="r2-leyenda">${porTipo.map((x) => `<li class="t-${x.k}"><i aria-hidden="true"></i><span>${TIPOS_R[x.k]}<small>${cuantos(x.g, x.k === 'restaurante' ? 'mesa' : 'grupo', x.k === 'restaurante' ? 'mesas' : 'grupos')}</small></span><b>${num(x.n)}</b></li>`).join('')}${partido
      ? sueltos.map((x) => `<li class="walk"><i aria-hidden="true"></i><span>${x.t}<small>${x.s}</small></span><b>${num(x.n)}</b></li>`).join('')
      : walk
      ? `<li class="walk"><i aria-hidden="true"></i><span>Sin reservación<small>${espera != null ? `lo normal un ${dia}${ya ? `; ya llegaron ${num(ya)}` : ''}` : ll ? `${sel.pasado ? '' : 'ya llegaron: '}${[pRest ? `${num(pRest)} en el restaurante` : '', pVis ? `${num(pVis)} en tours` : ''].filter(Boolean).join(' y ')}` : sel.pasado ? 'llegaron sin reservar' : 'ya llegaron'}</small></span><b>${espera != null ? '≈ ' : ''}${num(walk)}</b></li>` : ''}</ul>`;
    const esperado = espera != null ? `<p class="r2-esperado">Espera unas <b>${num(total + espera)}</b> personas en total.<small>${num(total)} con reservación y unas ${num(espera)} sin reservación: el promedio de ${pr.muestras > 1 ? `los últimos ${num(pr.muestras)} ${dia === 'sábado' || dia === 'domingo' ? `${dia}s` : dia}` : `el último ${dia}`}.${pr.anio != null ? ` El mismo ${dia} del año pasado vinieron ${num(pr.anio)}.` : ''}</small></p>` : '';

    // The day's real total, once people have come: everyone who reserved and came, plus the walk-ins above.
    const vinieron = partido ? `<p class="r2-esperado"><small>Sin reservación, por Parrot: ${cuantos(ll.mesas, 'persona', 'personas')} en mesas del restaurante y ${cuantos(ll.tours, 'boleto', 'boletos')} de tour${sel.pasado ? '' : ' cobrados hasta ahora'}, menos los que llegaron con reservación.</small></p>` : '';
    const c = { reservada: 0, confirmada: 0, enmesa: 0, atendida: 0, sincerrar: 0 };
    for (const r of vs) { const e = estadoDe(r, sel).c; if (e in c) c[e]++; }
    const pl = (n, uno, varios) => `<b>${num(n)}</b> ${n === 1 ? uno : varios}`;
    const estados = [
      c.reservada ? `<button type="button" class="r2-e nc" data-sinconf>${IC.equis}${pl(c.reservada, 'sin confirmar', 'sin confirmar')}</button>` : '',
      c.confirmada ? `<span class="r2-e ok">${IC.palomita}${pl(c.confirmada, 'confirmada', 'confirmadas')}</span>` : '',
      c.enmesa ? `<span class="r2-e ok">${IC.punto}${pl(c.enmesa, 'en mesa', 'en mesa')}</span>` : '',
      c.atendida ? `<span class="r2-e ok">${IC.palomita}${pl(c.atendida, 'atendida', 'atendidas')}</span>` : '',
      c.sincerrar ? `<span class="r2-e warn">${IC.reloj}${pl(c.sincerrar, 'sin cerrar', 'sin cerrar')}</span>` : '',
      sel.totales.noLlegaron ? `<span class="r2-e mal">${IC.alerta}${pl(sel.totales.noLlegaron, 'no llegó', 'no llegaron')}</span>` : '',
      sel.totales.canceladas ? `<span class="r2-e">${IC.prohibido}${pl(sel.totales.canceladas, 'cancelada', 'canceladas')}</span>` : '',
    ].filter(Boolean).join('');
    return `<section class="r2-hoy" aria-label="El día">
      <div class="r2-hoy-a"><p class="r2-total">${partido
        ? `<b>${num(ll.total)}</b><span>${sel.pasado ? (ll.total === 1 ? 'persona vino' : 'personas vinieron') : 'personas han llegado'}, ${num(ll.conReserva)} con reservación</span>`
        : `<b>${num(total)}</b><span>${total === 1 ? 'persona' : 'personas'} en ${cuantos(vs.length, 'reservación', 'reservaciones')}</span>`}</p>${lado}</div>
      ${barra}${leyenda}${esperado}${vinieron}
      ${estados ? `<div class="r2-estados" role="group" aria-label="Las reservaciones">${estados}</div>` : ''}
    </section>`;
  }

  function tenerEnCuenta(d, sel) {
    const items = porResolver(d, sel), ocultos = S.verOcultos ? 0 : ocultosHoy(d, sel);
    const pieOcultos = ocultos ? `<button type="button" class="r2-mas" data-ver-ocultos>${cuantos(ocultos, 'oculto hasta mañana, sin resolver', 'ocultos hasta mañana, sin resolver')}: verlos</button>` : '';
    if (!items.length && ocultos) return '';                         // said in a notice at the top instead (Eric, 6 Dec 2026)
    if (!items.length) return `<section class="r2-tener vacio" aria-label="Por resolver">${`<p class="r2-nada">${IC.palomita}Nada por resolver ${sel.fecha === d.hoy ? 'hoy' : 'este día'} ni el resto de la semana.</p>`}</section>`;
    const ver = S.pendTodos ? items : items.slice(0, 5);
    return `<section class="r2-tener" aria-label="Por resolver">
      <div class="r2-sec"><h2>Por resolver</h2><span>${sel.fecha === d.hoy ? 'Hoy y esta semana' : 'Este día y lo que sigue'}</span></div>
      <ul>${ver.map((x) => `<li class="cerrable" data-aviso="${esc(x.clave)}"><button type="button" ${x.r ? `data-abrir="${esc(x.r.id)}"` : `data-rdia="${x.dia}"`}><span class="w">${esc(x.cuando)}</span><span class="t">${x.txt}</span></button><button type="button" class="aviso-x" data-cerrar-aviso="${esc(x.clave)}" aria-label="Ocultar hasta mañana (sigue sin resolver)">${IC.equis}</button></li>`).join('')}</ul>
      ${items.length > 5 ? `<button type="button" class="r2-mas" data-pendientes>${S.pendTodos ? 'Ver menos' : `Ver ${num(items.length - 5)} más`}</button>` : ''}${pieOcultos}
    </section>`;
  }

  // One booking per row. The row opens the booking; an unconfirmed one carries its WhatsApp button on the right.
  // Names arrive as typed ("maggie bolin", "JOHN SMITH"): shown in title case, in full, never cut (Eric, 6 Dec 2026).
  const titulo = (t) => (t === t.toLowerCase() || t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : t);
  // One card per reservation (Eric, 6 Dec 2026): the top line says when, how many and what for (colored tag); then
  // the name in full, the table and visits, the status and what to know; then the same contact buttons on every card
  // still to come (WhatsApp, which asks for confirmation when it is still unconfirmed, and Llamar).
  function fila(r, dia, notas) {
    const e = estadoDe(r, dia), t = telDe(r.huesped), tipo = tipoReserva(r), fuera = r.estado === 'cancelled' || r.estado === 'no_show';
    const confirmar = e.c === 'reservada' && !dia.pasado ? mensajeConfirmar(r, dia) : null;
    const meta = [r.mesa ? esc(r.mesa) : 'Sin mesa', r.origen && r.origen !== 'web' && ORIGEN_C[r.origen] ? ORIGEN_C[r.origen].toLowerCase().replace('walk-in', 'sin reservación') : '', r.historial?.visitas ? `${num(r.historial.visitas + 1)}ª visita` : '', r.experiencia ? `prepagada` : '']
      .filter(Boolean).join(' · ');
    const nota = notas.get(r.id), pide = [ocasion(r) ? mayus(ocasion(r)) : '', r.huesped?.solicitud ? `“${r.huesped.solicitud}”` : '', notaCorta(r)].filter(Boolean);
    const st = `<span class="st s-${e.c}">${e.c === 'confirmada' || e.c === 'atendida' ? IC.palomita : ''}${esc(e.t)}</span>`;
    const nombre = r.huesped?.nombre ? esc(titulo(r.huesped.nombre)) : nombreDe(r);
    const primero = String(r.huesped?.nombre || '').split(' ')[0];
    const hola = t ? `https://wa.me/${t.wa}?text=${encodeURIComponent(t.wa.startsWith('52') ? `Hola${primero ? ` ${titulo(primero)}` : ''}, le escribimos de Bodega Dos Búhos sobre su reservación${r.hora ? ` de las ${r.hora}` : ''}.` : `Hi${primero ? ` ${titulo(primero)}` : ''}, this is Bodega Dos Búhos about your reservation${r.hora ? ` at ${r.hora}` : ''}.`)}` : '';
    const correo = !t && r.huesped?.correo ? r.huesped.correo : '';
    const contacto = dia.pasado || fuera ? '' : t
      ? `<div class="r2-con">${confirmar ? `<a class="btn wa" href="${esc(confirmar)}" target="_blank" rel="noopener">${IC.chat}Confirmar</a>` : `<a class="btn" href="${esc(hola)}" target="_blank" rel="noopener">${IC.chat}WhatsApp</a>`}<a class="btn" href="tel:${esc(t.tel)}">${IC.tel}Llamar</a></div>`
      : correo ? `<div class="r2-con"><a class="btn" href="${esc(ligaCorreo(correo, 'Su reservación en Dos Búhos'))}"${atrCorreo()}>${IC.correo}Correo</a></div>` : '';
    return `<li class="r2-fila t-${tipo} s-${e.c}${fuera ? ' fuera' : ''}${nota ? ' ojo' : ''}">
      <button type="button" class="r2-f" data-abrir="${esc(r.id)}" aria-haspopup="dialog">
        <span class="r2-arr"><span class="r2-h">${r.hora ? esc(r.hora) : 's/h'}</span><span class="r2-pax${r.personas >= GRANDE ? ' grande' : ''}">${r.personas ? cuantos(r.personas, 'persona', 'personas') : 'personas sin dato'}</span><span class="r2-tipo">${esc(TIPOS_R[tipo])}</span></span>
        <span class="n">${nombre}</span>
        <span class="m">${meta}</span>
        <span class="r2-l2">${st}${nota ? `<span class="o">${esc(nota)}</span>` : ''}</span>${pide.length ? `<span class="r2-pide">${pide.map(esc).join(' · ')}</span>` : ''}
      </button>${contacto}</li>`;
  }

  function lista(d, sel) {
    if (!sel.reservas.length) return `<section class="r2-lista" aria-label="Lista del día"><div class="r2-sec"><h2>Lista del día</h2></div><p class="r2-vacio">${sel.pasado ? 'No hubo reservaciones.' : 'Sin reservaciones por ahora.'}</p></section>`;
    const notas = marcas(sel);
    const activas = sel.reservas.filter((r) => r.estado !== 'cancelled'), canceladas = sel.reservas.filter((r) => r.estado === 'cancelled');
    const conMesas = activas.length + (sel.sinReservar?.visitas || 0) >= 2, enMesas = conMesas && S.mesasDe.has(sel.fecha);
    return `<section class="r2-lista${enMesas ? ' ver-mesas' : ''}" aria-label="Lista del día">
      <div class="r2-sec"><h2>Lista del día</h2>${conMesas ? `<div class="r2-modo" role="group" aria-label="Ver como"><button type="button" data-ver-dia="${sel.fecha}" data-modo="lista" aria-pressed="${!enMesas}">Lista</button><button type="button" data-ver-dia="${sel.fecha}" data-modo="mesas" aria-pressed="${enMesas}">Mesas</button></div>` : ''}</div>
      <ul class="r2-filas">${activas.map((r) => fila(r, sel, notas)).join('')}</ul>
      ${canceladas.length ? `<details class="r2-canc"><summary>${cuantos(canceladas.length, 'cancelada', 'canceladas')}: ${canceladas.map((r) => `${nombreDe(r)}, ${esc(r.hora || 's/h')}`).join('; ')}</summary><ul class="r2-filas">${canceladas.map((r) => fila(r, sel, notas)).join('')}</ul></details>` : ''}
      ${conMesas ? `<div class="r2-mesas"><div class="r2-sec"><h2>Mesas por hora</h2><span>Cada reservación, unas dos horas desde que llega</span></div>${lineaMesas(sel)}</div>` : ''}
    </section>`;
  }

  // Managers: what Parrot sold that day, under the list.
  function parrot(d, sel) {
    if (!S.yo?.ventas || !('ventas' in sel) || sel.fecha > d.hoy) return '';
    const v = sel.ventas;
    if (!v || !v.cuentas) return '';
    return `<section class="r2-parrot" aria-label="Parrot ese día"><div class="r2-sec"><h2>Lo que se vendió ese día</h2><a href="${ruta('v', sel.fecha, 'dia')}">Ver ventas</a></div>
      <div class="r2-cifras"><div><b>${pesos(v.neto)}</b><span>venta neta</span></div><div><b>${num(v.cuentas)}</b><span>cuentas</span></div><div><b>${v.comensales != null ? num(v.comensales) : '–'}</b><span>comensales</span></div><div><b>${v.ticket != null ? pesos(v.ticket) : '–'}</b><span>por comensal</span></div></div>
      ${sel.sinRegistro?.cuentas ? `<p class="r2-espera">${cuantos(sel.sinRegistro.cuentas, 'mesa', 'mesas')} en Parrot sin registro en OpenTable: probablemente walk-ins que no se anotaron.</p>` : ''}</section>`;
  }

  function pintar(d, main) {
    const sel = diaElegido(d);
    if (sel && sel.fecha !== S.fecha && enSemana(d, sel.fecha)) { S.fecha = sel.fecha; if (location.hash.startsWith('#r')) history.replaceState(null, '', ruta('r', sel.fecha)); }
    requestAnimationFrame(() => { const tira = main.querySelector('.r2-dias'), si = tira?.querySelector('.r2-dia.si'); if (tira && si && tira.scrollWidth > tira.clientWidth) tira.scrollLeft = Math.max(0, si.offsetLeft - tira.clientWidth / 2 + si.offsetWidth / 2); });
    requestAnimationFrame(() => deslizable(main.querySelector('.r2-dias')));
    const soloOcultos = !S.verOcultos && !porResolver(d, sel).length ? ocultosHoy(d, sel) : 0;
    const avisoOcultos = soloOcultos ? avisoC(`ocultos-${soloOcultos}`, `${IC.alerta}<p><b>${cuantos(soloOcultos, 'pendiente sigue', 'pendientes siguen')} sin resolver</b>, oculto${soloOcultos === 1 ? '' : 's'} hasta mañana. <button type="button" class="enlace" data-ver-ocultos>Ver</button></p>`, 'r2-aviso') : '';
    main.innerHTML = `<div class="r2">${cabecera(d, sel)}${avisos(d)}${avisoOcultos}<div class="r2-cuerpo"><div class="r2-izq">${resumen(d, sel)}${lista(d, sel)}${parrot(d, sel)}</div>${tenerEnCuenta(d, sel)}</div>
      ${proximos(d)}
      <div class="pie"><p>Reservaciones de OpenTable${d.fresco.reservas ? `, actualizadas ${hace(d.fresco.reservas)}` : ''}${d.fresco.huespedes ? `; huéspedes ${hace(d.fresco.huespedes)}` : ''}.</p></div></div>`;
  }

  // ---------- Próximos meses (Eric, 6 Dec 2026: "January has nothing; we should already be promoting it") ----------
  // At the bottom: the next three months in full (booked so far against the same month last year, and promotion ideas
  // with the number that says if each one worked), then months four to six in one line each. Read once per visit.
  function proximos(d) {
    if (!S.meses) { if (!S.mesesPidiendo) { S.mesesPidiendo = true; api('/meses?v=1').then((m) => { S.meses = m; repintar(); }).catch(() => { S.mesesPidiendo = false; }); } return ''; }
    const nombre = (m) => mayus(MESES[Number(m.slice(5)) - 1]) + (m.slice(0, 4) !== d.hoy.slice(0, 4) ? ` ${m.slice(0, 4)}` : '');
    const barra = (x) => {
      if (x.anioPasado == null) return `<p class="pm-dato"><b>${num(x.personas)}</b> ${x.personas === 1 ? 'persona reservada' : 'personas reservadas'} en ${cuantos(x.reservas, 'reservación', 'reservaciones')}. Sin dato del año pasado para comparar.</p>`;
      const pct = x.anioPasado ? Math.min(100, Math.round((x.personas / x.anioPasado) * 100)) : 0, falta = Math.max(0, x.anioPasado - x.personas);
      return `<p class="pm-dato"><b>${num(x.personas)}</b> reservadas de las <b>${num(x.anioPasado)}</b> personas que vinieron en ${MESES[Number(x.mes.slice(5)) - 1]} del año pasado${falta ? `: faltan unas ${num(falta)}` : ': ya se igualó'}.</p>
        <div class="pm-barra" role="img" aria-label="${pct}% de lo del año pasado"><i style="width:${pct}%"></i></div>
        <p class="pm-pie">El año pasado cuenta a todos, también a quien llegó sin reservar.</p>`;
    };
    const cerca = S.meses.meses.slice(0, 3), lejos = S.meses.meses.slice(3);
    return `<section class="pm" aria-label="Próximos meses"><div class="r2-sec"><h2>Próximos meses</h2><span>Lo reservado y qué promover</span></div>
      <div class="pm-cerca">${cerca.map((x) => `<article class="pm-mes"><h3>${esc(nombre(x.mes))}</h3>${barra(x)}
        ${x.ideas.length ? `<div class="pm-ideas"><b>Ideas para promover</b>${x.ideas.map((i) => `<div class="pm-idea${i.agenda ? ' agenda' : ''}"><p class="t">${esc(i.t)}${i.f ? `<small>${esc(mayus(fLargo(i.f)))}</small>` : ''}${i.agenda ? '<span class="pm-ya">Ya en agenda</span>' : ''}</p><p>${esc(i.idea)}</p><p class="m"><b>Cómo medirla:</b> ${esc(i.medir)}</p></div>`).join('')}</div>` : ''}</article>`).join('')}</div>
      <ul class="pm-lejos">${lejos.map((x) => `<li><b>${esc(nombre(x.mes))}</b><span>${num(x.personas)} reservadas${x.anioPasado != null ? ` · el año pasado ${num(x.anioPasado)}` : ''}</span>${x.ideas.length ? `<small>Ideas: ${esc(x.ideas.slice(0, 3).map((i) => i.t).join(' · '))}</small>` : ''}</li>`).join('')}</ul>
    </section>`;
  }

  // The notes for one booking, for its sheet.
  // ---------- Other weeks: swipe the strip, arrow keys, or the month calendar ----------
  function cambiarSemana(dir, nav) {
    S.rDir = dir;
    nav?.classList.add(dir > 0 ? 'sale-izq' : 'sale-der');
    ir('r', sumar(S.fecha, 7 * dir));
  }
  function deslizable(nav) {
    if (!nav || nav.dataset.listo) return;
    nav.dataset.listo = '1';
    let x0 = null, y0 = 0;
    nav.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    nav.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) cambiarSemana(dx < 0 ? 1 : -1, nav);
    }, { passive: true });
    // Left and right move a day; past either end, to the week before or after.
    nav.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const chips = [...nav.querySelectorAll('[data-rdia]')], i = chips.indexOf(document.activeElement), j = i + (e.key === 'ArrowRight' ? 1 : -1);
      e.preventDefault();
      if (j >= 0 && j < chips.length) { chips[j].focus(); chips[j].click(); } else cambiarSemana(j < 0 ? -1 : 1, nav);
    });
  }

  // The month at a glance: each day shaded by how many people are booked (darker = busier), closed days blank.
  async function abrirCalendario(mes = S.fecha.slice(0, 7)) {
    hoja.dataset.tipo = 'calendario';
    if (!hoja.open) {
      hoja.innerHTML = `<div class="asa" aria-hidden="true"></div><div class="cuerpo cal"><h2 class="nombre" id="hoja-nombre">${esc(mayus(MESES[Number(mes.slice(5)) - 1]))} ${mes.slice(0, 4)}</h2><p class="nota">Cargando…</p></div>`;
      hoja.showModal(); history.pushState({ hoja: true }, '');
    } else hoja.querySelector('.cal')?.classList.add('cargando');
    let c;
    try { c = await api(`/calendario?mes=${mes}`); } catch (e) { const n = hoja.querySelector('.cal .nota'); if (n) n.textContent = e.message; return; }
    if (!hoja.open || hoja.dataset.tipo !== 'calendario') return;
    const [y, m] = mes.split('-').map(Number), otro = (k) => { const t = new Date(Date.UTC(y, m - 1 + k, 1)); return t.toISOString().slice(0, 7); };
    // Days already served carry everyone who came (x.vinieron); the days ahead, the people booked.
    const max = Math.max(1, ...c.dias.map((x) => x.personas)), sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0);
    const idos = c.dias.filter((x) => x.vinieron), vienen = c.dias.filter((x) => !x.vinieron && x.fecha >= c.hoy);
    // Past days before Parrot kept guest counts (4 Nov 2026) only have their bookings.
    const viejos = c.dias.filter((x) => !x.vinieron && x.fecha < c.hoy && x.personas);
    const vino = sum(idos, (x) => x.personas), conRes = sum(idos, (x) => x.vinieron.conReserva), reservadas = sum(vienen, (x) => x.personas), reservas = sum(vienen, (x) => x.reservas), soloRes = sum(viejos, (x) => x.personas);
    const vacios = (pf(`${mes}-01`).w + 6) % 7;
    const celda = (x) => {
      const p = pf(x.fecha), nivel = x.personas ? Math.max(0.14, x.personas / max) : 0;
      if (!x.abierto) return `<span class="cal-d cerrado"><small>${p.d}</small></span>`;
      const cls = `${x.fecha === S.fecha ? ' si' : ''}${x.fecha === c.hoy ? ' hoy' : ''}${x.fecha < c.hoy ? ' pasado' : ''}${nivel >= 0.55 ? ' fuerte' : ''}`;
      return `<button type="button" class="cal-d${cls}" data-rdia="${x.fecha}" style="--nivel:${nivel.toFixed(2)}" aria-label="${esc(`${mayus(fLargo(x.fecha))}: ${x.personas ? `${cuantos(x.personas, 'persona', 'personas')}${x.vinieron ? ' vinieron' : x.fecha < c.hoy ? ' con reservación' : ' reservadas'}` : 'sin reservaciones'}`)}"><small>${p.d}</small><b>${x.personas ? num(x.personas) : ''}</b></button>`;
    };
    hoja.innerHTML = `<div class="asa" aria-hidden="true"></div><button class="ico cierra" type="button" data-cerrar aria-label="Cerrar">${IC.equis}</button>
      <div class="cuerpo cal">
        <div class="cal-cab"><h2 class="nombre" id="hoja-nombre">${esc(mayus(MESES[m - 1]))} ${y}</h2>
          <div class="cal-nav"><button type="button" class="ico" data-rmes="${otro(-1)}" aria-label="Mes anterior">${IC.der.replace('<svg', '<svg style="transform:scaleX(-1)"')}</button><button type="button" class="ico" data-rmes="${otro(1)}" aria-label="Mes siguiente">${IC.der}</button></div></div>
        ${idos.length ? `<p class="cal-total"><b>${num(vino)}</b> ${vino === 1 ? 'persona vino' : 'personas vinieron'}<small>${num(conRes)} con reservación y ${num(vino - conRes)} sin reservación</small></p>` : ''}
        ${viejos.length ? `<p class="cal-total"><b>${num(soloRes)}</b> ${soloRes === 1 ? 'persona vino' : 'personas vinieron'} con reservación${idos.length ? ' los demás días' : ''}<small>Antes del 4 de noviembre Parrot no anotaba cuántas personas había en cada mesa: esos días solo cuentan las reservaciones.</small></p>` : ''}
        ${vienen.length ? `<p class="cal-total"><b>${num(reservadas)}</b> ${reservadas === 1 ? 'persona reservada' : 'personas reservadas'}${idos.length ? ' de hoy en adelante' : ''} en ${cuantos(reservas, 'reservación', 'reservaciones')}</p>` : !idos.length && !viejos.length ? '<p class="cal-total">Sin reservaciones este mes.</p>' : ''}
        <div class="cal-sem" aria-hidden="true">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="cal-mes">${'<span class="cal-d vacio"></span>'.repeat(vacios)}${c.dias.map(celda).join('')}</div>
        <div class="cal-pie"><span class="cal-escala" aria-hidden="true"><i></i>Menos gente<b></b>Más</span>${c.hoy.slice(0, 7) !== mes || S.fecha !== c.hoy ? `<button type="button" class="btn" data-rdia="${c.hoy}">Ir a hoy</button>` : ''}</div>
      </div>`;
  }

  function avisosDe(id) {
    for (const dia of S.datos?.dias || []) {
      if (!dia.reservas.some((r) => r.id === id)) continue;
      return porResolverDia(dia, S.datos.hoy).filter((x) => x.ids?.includes(id)).map((x) => ({ orden: x.orden, txt: x.de?.[id] || x.txt }));
    }
    return [];
  }

  function alTocar(el) {
    const x = el.dataset;
    if ('calendario' in x) { abrirCalendario(); return true; }
    if ('verOcultos' in x) { S.verOcultos = true; repintar(); return true; }
    if ('sinconf' in x) { document.querySelector('.r2-fila.s-reservada')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return true; }
    if ('rmes' in x) { abrirCalendario(x.rmes); return true; }
    if ('rdia' in x) {
      const f = x.rdia, ver = () => { if (S.datos && enSemana(S.datos, f)) { S.fecha = f; history.replaceState(null, '', ruta('r', f)); repintar(); } else ir('r', f); };
      // From the calendar: close it first, and move once its history entry is gone (or the move would be undone).
      if (hoja.open && hoja.contains(el)) {
        const conHistoria = !!history.state?.hoja;
        if (conHistoria) addEventListener('popstate', () => setTimeout(ver, 0), { once: true });
        hoja.close();
        if (!conHistoria) ver();
      } else ver();
      return true;
    }
    return false;
  }

  return { pintar, avisosDe, alTocar, selector: '[data-rdia]:not([data-abrir]),[data-calendario],[data-rmes],[data-sinconf],[data-ver-ocultos]' };
}
