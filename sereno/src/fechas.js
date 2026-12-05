// Days and times in San Miguel de Allende: UTC-6 all year, no daylight saving. Epochs are in seconds.
export const DESFASE_S = 6 * 3600;

const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

/** True for a real calendar day written YYYY-MM-DD. */
export function esFecha(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const ms = Date.parse(`${s}T00:00:00Z`);
  return !Number.isNaN(ms) && iso(ms) === s;
}

/** Local day (YYYY-MM-DD) of an epoch. */
export const diaLocal = (ts) => iso((ts - DESFASE_S) * 1000);

/** Epoch of the local midnight that starts the day. */
export const inicioDia = (dia) => Date.parse(`${dia}T00:00:00Z`) / 1000 + DESFASE_S;

export const sumarDias = (dia, n) => iso(Date.parse(`${dia}T00:00:00Z`) + n * 86_400_000);

/** Days from a to b, both included (0 when b is before a). */
export const diasEntre = (a, b) => Math.max(0, Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000) + 1);

/** YYYYMMDD, the way the source wants a day. */
export const compacta = (dia) => dia.replaceAll('-', '');
