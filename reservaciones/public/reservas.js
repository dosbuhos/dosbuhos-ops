// Reservas, one day at a time (redesign, Dec 2026). The week still loads in one GET (/api/semana); the page shows the
// day that is picked in the strip of days at the top:
//   header       "Reservas", the day's date, and + for a new reservation
//   day strip    the open days of the week with their covers; a dot marks days with something to know; week arrows
//   warnings     the Guest Center import is stale, guest names are not updating
//   the day      covers and tables, confirmed against still to confirm, the next (or first) arrival
//   to know      what a host should know before service, pulled up from the guests' words and the bookings
//                themselves: special requests and occasions, two bookings from the same guest, a rebooking after a
//                cancellation, big tables, no-shows before, tables not assigned, prepaid visits without a booking
//   the list     the day's bookings: time, covers, name, table; unconfirmed ones carry their WhatsApp button
// Phones read it top to bottom; wide screens put "to know" in a rail on the right and show the tables timeline under
// the list. Everything a guest or OpenTable wrote is escaped.

export function crearReservas(H) {
  const { esc, num, cuantos, pesos, IC, pf, sumar, DIAS, DIA_C, MESES, mayus, fLargo, hace, S, estadoDe, nombreDe, telDe, mensajeConfirmar, notaCorta,
    lineaMesas, GRANDE, ORIGEN_C, EXP_C, minutosDe, ahoraMin, duracion, ruta, ir, hoyLocal, repintar } = H;

  // ---------- Which day is shown ----------
  const enSemana = (d, f) => f >= d.desde && f <= d.hasta;
  function diaElegido(d) {
    if (enSemana(d, S.fecha)) return d.dias.find((x) => x.fecha === S.fecha);
    if (enSemana(d, d.hoy)) return d.dias.find((x) => x.fecha === d.hoy);
    return d.dias.find((x) => x.abierto) || d.dias[0];
  }
  const vivas = (dia) => dia.reservas.filter((r) => r.estado !== 'cancelled' && r.estado !== 'no_show');
  const personas = (rs) => rs.reduce((a, r) => a + (r.personas || 0), 0);
  const etiqueta = (d, f) => (f === d.hoy ? 'Hoy' : `${DIA_C[pf(f).w]} ${pf(f).d}`);

  // ---------- What a host should know: one list, built from the guests' words and the bookings ----------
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

  function avisosDia(dia) {
    const items = [], vs = vivas(dia), canceladas = dia.reservas.filter((r) => r.estado === 'cancelled'), enGrupo = new Set();
    const porQuien = new Map();
    for (const r of vs) { const k = quien(r); if (!k) continue; if (!porQuien.has(k)) porQuien.set(k, []); porQuien.get(k).push(r); }
    for (const rs of porQuien.values()) {
      if (rs.length < 2) continue;
      const oc = rs.map(ocasion).find(Boolean);
      for (const r of rs) enGrupo.add(r.id);
      items.push({ orden: 1, r: rs[0], ids: rs.map((r) => r.id), txt: `${nombre(rs[0])} tiene ${rs.length === 2 ? 'dos reservaciones' : `${rs.length} reservaciones`}: ${rs.map((r) => `${esc(r.hora || 's/h')} para ${num(r.personas || 0)}`).join(' y ')}${oc ? ` (${esc(oc)})` : ''}. ¿Es una sola?` });
    }
    for (const c of canceladas) {
      const k = quien(c), otra = k && vs.find((r) => quien(r) === k);
      if (!otra) continue;
      const falta = estadoDe(otra, dia).c === 'reservada';
      items.push({ orden: 2, r: otra, txt: `${nombre(otra)} canceló la de las ${esc(c.hora || 's/h')} y tiene otra a las ${esc(otra.hora || 's/h')} para ${num(otra.personas || 0)}.${falta ? ' Confirma que sí viene.' : ''}` });
    }
    for (const r of vs) {
      const h = r.huesped || {}, sol = String(h.solicitud || '').trim(), oc = ocasion(r), nota = notaCorta(r);
      if (sol) items.push({ orden: 3, r, txt: `${nombre(r)}${oc ? ` (${esc(oc)})` : ''}: “${esc(sol)}”` });
      else if (oc && !enGrupo.has(r.id)) items.push({ orden: 3, r, txt: `${nombre(r)} celebra ${esc(oc)}.` });
      if (nota) items.push({ orden: 3, r, txt: `${nombre(r)}: ${esc(nota)}` });
      if (r.personas >= GRANDE) {
        const antes = r.mesa && vs.find((x) => x !== r && x.mesa && x.mesa === r.mesa && x.hora && r.hora && minutosDe(x.hora) < minutosDe(r.hora));
        items.push({ orden: 4, r, txt: `${nombre(r)}, mesa de ${num(r.personas)}${r.mesa ? ` en ${esc(r.mesa)}` : ''}.${antes ? ` Antes la ocupa ${nombreDe(antes)} a las ${esc(antes.hora)}.` : ''}` });
      }
      if (r.historial?.faltas) items.push({ orden: 5, r, txt: `${nombre(r)} no llegó ${r.historial.faltas === 1 ? 'una vez' : `${num(r.historial.faltas)} veces`} antes.` });
      if (!r.mesa && !dia.pasado) items.push({ orden: 6, r, txt: `${nombre(r)}, ${esc(r.hora || 's/h')}, todavía sin mesa.` });
    }
    for (const c of dia.prepagos || []) if (c.motivo === 'sin_reserva') items.push({ orden: 7, dia: dia.fecha, txt: `Prepago sin reservación: ${esc(c.experiencia)}, ${esc(c.hora)}, ${pesos(c.monto)}. Búscala en OpenTable.` });
    const hora = (x) => (x.r?.hora ? minutosDe(x.r.hora) : 9999);
    return items.sort((a, b) => a.orden - b.orden || hora(a) - hora(b));
  }

  // The day's items first, then the rest of the week ahead; unconfirmed bookings for today and tomorrow as one line
  // each; past days still open in OpenTable as one line.
  function paraTenerEnCuenta(d, sel) {
    const items = avisosDia(sel).map((x) => ({ ...x, cuando: `${sel.fecha === d.hoy ? 'Hoy ' : ''}${x.r?.hora || ''}`.trim() || etiqueta(d, sel.fecha) }));
    const manana = sumar(d.hoy, 1);
    for (const f of [d.hoy, manana]) {
      if (f === sel.fecha) continue;
      const dia = d.dias.find((x) => x.fecha === f); if (!dia) continue;
      const n = vivas(dia).filter((r) => estadoDe(r, dia).c === 'reservada').length;
      if (n) items.push({ orden: 0, dia: f, cuando: f === d.hoy ? 'Hoy' : 'Mañana', txt: `${cuantos(n, 'reservación', 'reservaciones')} sin confirmar. Toca para verlas.` });
    }
    for (const dia of d.dias) {
      if (dia.fecha <= sel.fecha || dia.pasado) continue;
      for (const x of avisosDia(dia)) if (x.orden <= 4) items.push({ ...x, cuando: etiqueta(d, dia.fecha), dia: dia.fecha });
    }
    if (enSemana(d, d.hoy)) {
      const abiertas = d.dias.filter((x) => x.pasado).flatMap((x) => x.reservas.filter((r) => estadoDe(r, x).c === 'sincerrar').map(() => x.fecha));
      if (abiertas.length) items.push({ orden: 8, dia: abiertas[0], cuando: 'Antes', txt: `${cuantos(abiertas.length, 'reservación de días pasados sigue', 'reservaciones de días pasados siguen')} abierta${abiertas.length === 1 ? '' : 's'} en OpenTable. Márcalas como atendidas o que no llegaron.` });
    }
    return items;
  }

  // ---------- Pieces ----------
  function cabecera(d, sel) {
    const nueva = sel.fecha >= d.hoy ? sel.fecha : d.hoy;
    return `<div class="r2-top">
      <div class="r2-t"><h1>Reservas</h1><p>${esc(mayus(fLargo(sel.fecha)))}</p></div>
      ${tira(d, sel)}
      <button class="r2-nueva" type="button" data-nueva="${nueva}" aria-label="Nueva reservación">${IC.mas}<span>Nueva reservación</span></button>
    </div>`;
  }

  function tira(d, sel) {
    const dias = d.dias.filter((x) => x.abierto || x.reservas.length || x.fecha === sel.fecha);
    const chip = (x) => {
      const tiene = avisosDia(x).some((a) => a.orden <= 4), elegido = x.fecha === sel.fecha, n = x.totales.personas;
      return `<button type="button" class="r2-dia${elegido ? ' si' : ''}${x.fecha === d.hoy ? ' hoy' : ''}" data-rdia="${x.fecha}" aria-pressed="${elegido}" aria-label="${esc(`${mayus(fLargo(x.fecha))}: ${x.abierto ? cuantos(n, 'persona', 'personas') : 'sin servicio'}${tiene ? ', hay algo que saber' : ''}`)}">
        ${tiene ? '<i aria-hidden="true"></i>' : ''}<small>${x.fecha === d.hoy ? 'Hoy' : `${DIA_C[pf(x.fecha).w]} ${pf(x.fecha).d}`}</small><b class="${n ? '' : 'cero'}">${x.abierto ? num(n) : '–'}</b></button>`;
    };
    return `<nav class="r2-dias" aria-label="Días">
      <button type="button" class="r2-sem" data-rsem="${d.anterior}" aria-label="Semana anterior">${IC.der.replace('<svg', '<svg style="transform:scaleX(-1)"')}</button>
      ${dias.map(chip).join('')}
      <button type="button" class="r2-sem" data-rsem="${d.siguiente}" aria-label="Semana siguiente">${IC.der}</button>
    </nav>`;
  }

  function avisos(d) {
    let h = '';
    const gc = d.fresco?.guestcenter;
    if (gc && Date.now() - gc > 36 * 3_600_000) {
      const f = new Date(gc - 6 * 3_600_000), dia = f.getUTCDate(), mes = MESES[f.getUTCMonth()];
      h += `<div class="r2-aviso">${IC.alerta}<p><b>Guest Center no se importa desde el ${dia} de ${mes}.</b> Faltan los walk-ins y las reservaciones por teléfono de estos días.</p></div>`;
    }
    if (d.fresco?.errorHuespedes) h += `<div class="r2-aviso mal">${IC.alerta}<p><b>Los nombres de los huéspedes no se están actualizando.</b> Se reintenta solo.</p></div>`;
    return h;
  }

  function resumen(d, sel) {
    const vs = vivas(sel), total = personas(vs);
    if (!sel.abierto && !sel.reservas.length) return `<section class="r2-hoy"><p class="r2-vacio">${mayus(DIAS[pf(sel.fecha).w])}: sin servicio.</p></section>`;
    const grupos = { hecha: 0, conf: 0, res: 0 };
    for (const r of vs) { const e = estadoDe(r, sel).c; if (e === 'atendida' || e === 'enmesa' || e === 'sincerrar') grupos.hecha += r.personas || 0; else if (e === 'confirmada') grupos.conf += r.personas || 0; else grupos.res += r.personas || 0; }
    const barra = total ? `<div class="r2-barra" role="img" aria-label="${esc([grupos.hecha && `${grupos.hecha} ya llegaron`, grupos.conf && `${grupos.conf} confirmadas`, grupos.res && `${grupos.res} sin confirmar`].filter(Boolean).join(', '))}">
        ${grupos.hecha ? `<i class="hecha" style="flex:${grupos.hecha}"></i>` : ''}${grupos.conf ? `<i class="conf" style="flex:${grupos.conf}"></i>` : ''}${grupos.res ? `<i class="res" style="flex:${grupos.res}"></i>` : ''}</div>
      <p class="r2-clave">${grupos.hecha ? `<span><b class="hecha">${num(grupos.hecha)}</b> ${sel.pasado ? 'atendidas' : 'ya llegaron'}</span>` : ''}${grupos.conf ? `<span><b class="conf">${num(grupos.conf)}</b> confirmadas</span>` : ''}${grupos.res ? `<span><b class="res">${num(grupos.res)}</b> sin confirmar</span>` : ''}${sel.totales.canceladas ? `<span>${cuantos(sel.totales.canceladas, 'cancelada', 'canceladas')}</span>` : ''}${sel.totales.noLlegaron ? `<span class="mal">${cuantos(sel.totales.noLlegaron, 'no llegó', 'no llegaron')}</span>` : ''}</p>` : '';
    // Today: the next arrival. Another day: the first one.
    let lado = '';
    const conHora = vs.filter((r) => r.hora).sort((a, b) => minutosDe(a.hora) - minutosDe(b.hora));
    if (sel.fecha === d.hoy) {
      const ya = ahoraMin(), sig = conHora.find((r) => !(r.sentado || r.llego || r.estado === 'completed') && minutosDe(r.hora) >= ya - 20);
      if (sig) { const falta = minutosDe(sig.hora) - ya; lado = `<button type="button" class="r2-sig" data-abrir="${esc(sig.id)}"><small>Siguiente llegada</small><b>${esc(sig.hora)}</b><span>${falta > 0 ? `en ${duracion(falta * 60_000)}` : 'ahora'}</span></button>`; }
    } else if (!sel.pasado && conHora[0]) lado = `<div class="r2-sig"><small>Primera llegada</small><b>${esc(conHora[0].hora)}</b></div>`;
    const pr = sel.pronostico, espera = pr && pr.sinReservar != null && !sel.pasado ? `<p class="r2-espera">≈ ${num(total + pr.sinReservar)} con los que suelen llegar sin reservar${pr.anio != null ? `. Hace un año: ${num(pr.anio)}` : ''}.</p>` : '';
    const sinRes = sel.sinReservar?.personas ? `<p class="r2-espera">+${num(sel.sinReservar.personas)} llegaron sin reservar.</p>` : '';
    return `<section class="r2-hoy" aria-label="El día">
      <div class="r2-hoy-a"><p class="r2-total"><b>${num(total)}</b><span>${total === 1 ? 'persona' : 'personas'} en ${cuantos(vs.length, 'mesa', 'mesas')}</span></p>${lado}</div>
      ${barra}${espera}${sinRes}
    </section>`;
  }

  function tenerEnCuenta(d, sel) {
    const items = paraTenerEnCuenta(d, sel);
    if (!items.length) return `<section class="r2-tener vacio" aria-label="Para tener en cuenta"><h2>Para tener en cuenta</h2><p class="r2-nada">${IC.palomita}Nada especial ${sel.fecha === d.hoy ? 'hoy' : 'este día'} ni el resto de la semana.</p></section>`;
    const ver = S.pendTodos ? items : items.slice(0, 5);
    return `<section class="r2-tener" aria-label="Para tener en cuenta">
      <div class="r2-sec"><h2>Para tener en cuenta</h2><span>${sel.fecha === d.hoy ? 'Hoy y esta semana' : 'Este día y lo que sigue'}</span></div>
      <ul>${ver.map((x) => `<li><button type="button" ${x.r ? `data-abrir="${esc(x.r.id)}"` : `data-rdia="${x.dia}"`}><span class="w">${esc(x.cuando)}</span><span class="t">${x.txt}</span></button></li>`).join('')}</ul>
      ${items.length > 5 ? `<button type="button" class="r2-mas" data-pendientes>${S.pendTodos ? 'Ver menos' : `Ver ${num(items.length - 5)} más`}</button>` : ''}
    </section>`;
  }

  // One booking per row. The row opens the booking; an unconfirmed one carries its WhatsApp button on the right.
  function fila(r, dia, notas) {
    const e = estadoDe(r, dia), wa = e.c === 'reservada' && !dia.pasado ? mensajeConfirmar(r, dia) : null;
    const meta = [r.mesa ? esc(r.mesa) : 'Sin mesa', r.origen && r.origen !== 'web' && ORIGEN_C[r.origen] ? ORIGEN_C[r.origen].toLowerCase().replace('walk-in', 'sin reservación') : '', r.historial?.visitas ? `${num(r.historial.visitas + 1)}ª visita` : '', r.experiencia ? `prepagada: ${esc((EXP_C[r.experiencia.nombre] || r.experiencia.nombre).toLowerCase())}` : '']
      .filter(Boolean).join(', ').replace(/^(.)/, (m) => m.toUpperCase());
    const nota = notas.get(r.id);
    const estado = wa ? `<a class="r2-wa" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="Confirmar por WhatsApp">${IC.chat}</a>`
      : `<span class="r2-st s-${e.c}">${e.c === 'confirmada' || e.c === 'atendida' ? IC.palomita : ''}${e.t}</span>`;
    return `<li class="r2-fila s-${e.c}${r.estado === 'cancelled' || r.estado === 'no_show' ? ' fuera' : ''}${nota ? ' ojo' : ''}">
      <button type="button" class="r2-f" data-abrir="${esc(r.id)}" aria-haspopup="dialog">
        <span class="r2-h">${r.hora ? esc(r.hora) : 's/h'}</span><span class="r2-pax${r.personas >= GRANDE ? ' grande' : ''}" aria-label="${r.personas ? cuantos(r.personas, 'persona', 'personas') : 'personas sin dato'}">${r.personas ? num(r.personas) : '?'}</span>
        <span class="r2-q"><span class="n">${nombreDe(r)}</span><span class="m">${meta}</span>${nota ? `<span class="o">${nota}</span>` : ''}</span>
      </button>${estado}</li>`;
  }

  function lista(d, sel) {
    if (!sel.reservas.length) return `<section class="r2-lista" aria-label="Lista del día"><div class="r2-sec"><h2>Lista del día</h2></div><p class="r2-vacio">${sel.pasado ? 'No hubo reservaciones.' : 'Sin reservaciones por ahora.'}</p></section>`;
    // A short note on the row for what matters most: the guest's own request first, then the occasion, then the flags.
    const notas = new Map();
    for (const x of avisosDia(sel)) {
      if (!x.r) continue;
      const corta = x.orden === 1 ? '¿Duplicada?' : x.orden === 2 ? 'Canceló otra hoy' : x.orden === 3 ? esc(ocasion(x.r) ? mayus(ocasion(x.r)) : 'Pidió algo especial') : x.orden === 4 ? 'Mesa grande' : x.orden === 5 ? 'No llegó antes' : 'Sin mesa';
      for (const id of x.ids || [x.r.id]) if (!notas.has(id)) notas.set(id, corta);
    }
    const activas = sel.reservas.filter((r) => r.estado !== 'cancelled'), canceladas = sel.reservas.filter((r) => r.estado === 'cancelled');
    const conMesas = activas.length + (sel.sinReservar?.visitas || 0) >= 2, enMesas = conMesas && S.mesasDe.has(sel.fecha);
    return `<section class="r2-lista${enMesas ? ' ver-mesas' : ''}" aria-label="Lista del día">
      <div class="r2-sec"><h2>Lista del día</h2>${conMesas ? `<div class="r2-modo" role="group" aria-label="Ver como"><button type="button" data-ver-dia="${sel.fecha}" data-modo="lista" aria-pressed="${!enMesas}">Lista</button><button type="button" data-ver-dia="${sel.fecha}" data-modo="mesas" aria-pressed="${enMesas}">Mesas</button></div>` : ''}</div>
      <ul class="r2-filas">${activas.map((r) => fila(r, sel, notas)).join('')}</ul>
      ${canceladas.length ? `<details class="r2-canc"><summary>${cuantos(canceladas.length, 'cancelada', 'canceladas')}: ${canceladas.map((r) => `${nombreDe(r)}, ${esc(r.hora || 's/h')}`).join('; ')}</summary><ul class="r2-filas">${canceladas.map((r) => fila(r, sel, notas)).join('')}</ul></details>` : ''}
      ${conMesas ? `<div class="r2-mesas"><div class="r2-sec"><h2>Mesas por hora</h2><span>Cada visita, dos horas desde que llega</span></div>${lineaMesas(sel)}</div>` : ''}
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
    if (sel && sel.fecha !== S.fecha && enSemana(d, sel.fecha)) S.fecha = sel.fecha;
    requestAnimationFrame(() => { const tira = main.querySelector('.r2-dias'), si = tira?.querySelector('.r2-dia.si'); if (tira && si && tira.scrollWidth > tira.clientWidth) tira.scrollLeft = Math.max(0, si.offsetLeft - tira.clientWidth / 2 + si.offsetWidth / 2); });
    main.innerHTML = `<div class="r2">${cabecera(d, sel)}${avisos(d)}<div class="r2-cuerpo"><div class="r2-izq">${resumen(d, sel)}${lista(d, sel)}${parrot(d, sel)}</div>${tenerEnCuenta(d, sel)}</div>
      <div class="pie"><p>Reservaciones de OpenTable${d.fresco.reservas ? `, actualizadas ${hace(d.fresco.reservas)}` : ''}${d.fresco.guestcenter ? `; Guest Center ${hace(d.fresco.guestcenter)}` : ''}${d.fresco.huespedes ? `; huéspedes ${hace(d.fresco.huespedes)}` : ''}.</p></div></div>`;
  }

  // The notes for one booking, for its sheet.
  function avisosDe(id) {
    for (const dia of S.datos?.dias || []) {
      if (!dia.reservas.some((r) => r.id === id)) continue;
      return avisosDia(dia).filter((x) => x.r?.id === id || x.ids?.includes(id)).map((x) => ({ orden: x.orden, txt: x.txt }));
    }
    return [];
  }

  function alTocar(el) {
    const x = el.dataset;
    if ('rdia' in x) {
      const f = x.rdia;
      if (S.datos && enSemana(S.datos, f)) { S.fecha = f; history.replaceState(null, '', ruta('r', f)); repintar(); }
      else ir('r', f);
      return true;
    }
    if ('rsem' in x) { ir('r', x.rsem); return true; }
    return false;
  }

  return { pintar, avisosDe, alTocar, selector: '[data-rdia]:not([data-abrir]),[data-rsem]' };
}
