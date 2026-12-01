// The 48-hour rule as plain functions with no page state, so the tests can run them.

// Working days from one date to another: Saturdays and Sundays do not count, so a Friday contact logged on Monday is one
// day old, not three. The 48 hours of the rule are two working days.
export const dHab = (a, b) => { let n = 0; for (let t = new Date(a + 'T12:00:00'), f = new Date(b + 'T12:00:00'); t < f;) { t.setDate(t.getDate() + 1); if (t.getDay() % 6) n++; } return n; };

// contactos: newest first, each { persona, fecha, registrado }. hoy: today. desde: the day the rule started.
//   n, tarde  this month's contacts since the rule started that carry a logged-on date, and how many of those were logged
//             more than two working days after they happened. A contact with no logged-on date is neither.
//   sin       working days since the day of the last logged contact. It goes by the day the contact happened, never by the
//             day it was typed in: catching up on old contacts, or a sync that dates old rows, must not make the log look current.
//   cumple    the log is current (two working days at most) and nothing this month was logged late.
export function regla48de(contactos, p, hoy, desde) {
  const mes = hoy.slice(0, 7), L = contactos.filter((c) => c.persona === p && c.fecha >= desde && c.fecha.slice(0, 7) === mes && c.registrado);
  const tarde = L.filter((c) => dHab(c.fecha, c.registrado.slice(0, 10)) > 2).length;
  const ult = contactos.find((c) => c.persona === p && c.fecha <= hoy), sin = ult ? dHab(ult.fecha, hoy) : null;
  return { n: L.length, tarde, sin, cumple: sin != null && sin <= 2 && tarde === 0 };
}

// The day the 48-hour rule started, and the first month whose commission it adjusts (earlier closes are dry runs).
export const REGLA_DESDE = '2026-11-21', AJUSTE_DESDE = '2026-12';
// Percent taken off the month's commission: 90% or more on time pays in full, 70 to 89% pays 15% less, under 70% (or a
// month with nothing logged) pays 30% less.
export const ajusteDe = (pc) => (pc == null ? 30 : pc >= 90 ? 0 : pc >= 70 ? 15 : 30);
// One person's month for the close: contacts judged, how many were logged late, the percent on time, the adjustment,
// and the late ones themselves (the reason, shown to the person).
export function cierreDe(contactos, p, mes, desde = REGLA_DESDE) {
  const L = contactos.filter((c) => c.persona === p && c.fecha >= desde && c.fecha.slice(0, 7) === mes && c.registrado);
  const tardios = L.map((c) => ({ fecha: c.fecha, cuenta: c.cuenta || '', registrado: c.registrado.slice(0, 10), dias: dHab(c.fecha, c.registrado.slice(0, 10)) })).filter((c) => c.dias > 2)
    .sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  const pc = L.length ? Math.round((L.length - tardios.length) / L.length * 100) : null;
  return { n: L.length, tarde: tardios.length, pc, ajuste: ajusteDe(pc), tardios };
}

// ---- The weekly rule (replaces the 48-hour rule from December 2026) ----
// Each week, Monday to Sunday, a rep's CRM has to be up to date by the end of the following Monday. Each week that is not
// costs 5% of that month's commission, at most 20%. A week belongs to the month of its Thursday. Up to date means:
//   1. at least one contact of the week is logged;
//   2. every contact of the week was logged by that Monday (the sheet is read every hour until 21:00);
//   3. every contact of the week has a next-contact date, or closes the account ("Cerrado" as the next step);
//   4. no account of theirs is more than 7 days past its next-contact date.
// Point 4 is judged on the follow-up list as it stood on Tuesday morning, which the Worker freezes (table semanas_regla).
export const SEMANAL_DESDE = '2026-11-30', SEMANAL_MES = '2026-12', SEMANA_PCT = 5, SEMANA_TOPE = 20, VENCIDA_DIAS = 7;
export const sumaDias = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const lunesDe = (d) => sumaDias(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
export const mesDeSemana = (lunes) => sumaDias(lunes, 3).slice(0, 7);
const conFecha = (c) => /^cerrado/i.test(c.siguiente_paso || '') || (/^\d{4}-\d{2}-\d{2}$/.test(c.proximo || '') && c.proximo >= c.fecha);
export function semanaDe(contactos, seguimiento, p, lunes) {
  const dom = sumaDias(lunes, 6), limite = sumaDias(lunes, 7);
  const L = contactos.filter((c) => c.persona === p && c.fecha >= lunes && c.fecha <= dom);
  const tarde = L.filter((c) => c.registrado && c.registrado.slice(0, 10) > limite).map((c) => ({ fecha: c.fecha, cuenta: c.cuenta || '', registrado: c.registrado.slice(0, 10) }));
  const sin_fecha = L.filter((c) => !conFecha(c)).map((c) => ({ fecha: c.fecha, cuenta: c.cuenta || '' }));
  const vencidas = (seguimiento || []).filter((r) => r.persona === p && r.estado === 'vencida' && r.dias_vencido > VENCIDA_DIAS).map((r) => ({ cuenta: r.cuenta, proximo: r.proximo, dias: r.dias_vencido }));
  const razones = [];
  if (!L.length) razones.push('Ningún contacto registrado en la semana');
  if (tarde.length) razones.push(`${tarde.length} ${tarde.length === 1 ? 'contacto registrado' : 'contactos registrados'} después del lunes`);
  if (sin_fecha.length) razones.push(`${sin_fecha.length} ${sin_fecha.length === 1 ? 'contacto' : 'contactos'} sin fecha de próximo contacto`);
  if (vencidas.length) razones.push(`${vencidas.length} ${vencidas.length === 1 ? 'cuenta' : 'cuentas'} con más de ${VENCIDA_DIAS} días de vencido el seguimiento`);
  return { semana: lunes, hasta: dom, limite, contactos: L.length, tarde, sin_fecha, vencidas, al_dia: !razones.length, razones };
}
// The Mondays of the weeks that belong to a month, from the day the weekly rule started.
export function semanasDelMes(mes) {
  const out = []; for (let l = lunesDe(mes + '-01'); l <= mes + '-31'; l = sumaDias(l, 7)) if (mesDeSemana(l) === mes && l >= SEMANAL_DESDE) out.push(l);
  return out;
}
// The month for one person: each week's verdict (frozen when there is one), how many were not up to date, the adjustment.
export function mesSemanal(contactos, seguimiento, congeladas, p, mes, hoy) {
  const S = semanasDelMes(mes).map((l) => { const f = (congeladas || []).find((x) => x.semana === l && x.persona === p);
    const s = f || semanaDe(contactos, seguimiento, p, l); return { ...s, terminada: s.limite < hoy, congelada: !!f }; });
  const T = S.filter((s) => s.terminada), malas = T.filter((s) => !s.al_dia);
  return { semanas: S, juzgadas: T.length, malas: malas.length, ajuste: Math.min(malas.length * SEMANA_PCT, SEMANA_TOPE), completo: S.length > 0 && T.length === S.length };
}
