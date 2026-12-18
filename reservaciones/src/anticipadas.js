// Rewards for booking ahead (Eric, 18 Dec 2026, from the promotions strategy: "Reserve Ahead", a complimentary glass for
// a Thursday or Friday lunch booked 14 days or more before). A running program with anticipacion_min sets the rule; the
// day page marks each booking that qualifies, so the server offers it without checking dates by hand.
import { horaLocal, OFFSET_S } from './fechas.js';

const DIA = 86_400_000;
/** The running programs with a reward for booking ahead that touch [desde, hasta]. */
export async function premiosAnticipados(db, desde, hasta) {
  if (!db) return [];
  const r = await db.prepare(`SELECT id, titulo, desde, hasta, dia_semana, dias, hora_desde, hora_hasta, anticipacion_min FROM programas
    WHERE estado = 'activo' AND anticipacion_min > 0 AND desde <= ? AND (hasta IS NULL OR hasta >= ?)`).bind(hasta, desde).all().catch(() => ({ results: [] }));
  return (r.results || []).map((p) => ({ ...p, lista: String(p.dias || '').split(',').filter((x) => /^[0-6]$/.test(x)).map(Number).concat(!p.dias && p.dia_semana != null ? [p.dia_semana] : []) }));
}
/** The reward a booking earns: { programa, dias } (days between booking and visit) or null. Walk-ins never qualify. */
export function premioDe(r, programas) {
  if (!programas.length || !r.created_at || r.origin === 'walk-in' || r.status === 'cancelled') return null;
  const f = r.service_date, w = new Date(`${f}T12:00:00Z`).getUTCDay(), hora = r.scheduled_at == null ? null : horaLocal(r.scheduled_at);
  const hecha = new Date(Number(r.created_at) - OFFSET_S * 1000).toISOString().slice(0, 10);
  const dias = Math.round((Date.parse(`${f}T12:00:00Z`) - Date.parse(`${hecha}T12:00:00Z`)) / DIA);
  for (const p of programas) {
    if (p.desde > f || (p.hasta && p.hasta < f)) continue;
    if (p.lista.length && !p.lista.includes(w)) continue;
    if (hora && ((p.hora_desde && hora < p.hora_desde) || (p.hora_hasta && hora >= p.hora_hasta))) continue;
    if (dias >= p.anticipacion_min) return { programa: p.titulo, dias };
  }
  return null;
}
