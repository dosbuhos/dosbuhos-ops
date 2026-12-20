// Prepaid income that no Parrot check holds, read from Pulso (reservaciones' PrepagosRead entrypoint), so Growth
// Terminal counts online prepayments on the day of the visit exactly as Pulso does (Eric, 20 Dec 2026: "Prepayments
// should apply everywhere"). Pulso matches each prepayment to the Parrot check that re-rang it; only the rest is added.
// Stored per day in prepaid_daily so every reader is a plain query and Growth keeps working if Pulso is down.
import { addDays, type LocalDate } from '../domain/time.ts';

export interface PrepaidReader { porDia(desde: LocalDate, hasta: LocalDate): Promise<{ d: LocalDate; exp: number; cocina: number }[]> }

/** Before the Wansoft history starts (Sep 2022), so every day it covers gets its prepayments. */
export const PREPAID_FROM: LocalDate = '2022-01-01';
/** Recent days are redone every sync (Parrot re-reads 48 h; a check can arrive late and absorb a prepayment). */
const RECENT_DAYS = 10;
const FULL_EVERY_MS = 24 * 3600e3;

/** Net of IVA, per column, rounded like Pulso. */
export const prepaidNet = (r: { tours_minor: number; kitchen_minor: number }) => Math.round((Number(r.tours_minor) || 0) / 1.16) + Math.round((Number(r.kitchen_minor) || 0) / 1.16);

export async function syncPrepaid(db: D1Database, pulso: PrepaidReader, today: LocalDate, now: number): Promise<{ days: number; full: boolean }> {
  const old = await db.prepare('SELECT MIN(updated_at) AS u, COUNT(*) AS n FROM prepaid_daily').first<{ u: number | null; n: number }>();
  const full = !old?.n || (old.u ?? 0) < now - FULL_EVERY_MS;
  const from = full ? PREPAID_FROM : addDays(today, -RECENT_DAYS);
  const rows = (await pulso.porDia(from, today)).filter(r => r.d >= from && r.d <= today && (r.exp || r.cocina));
  const up = db.prepare(`INSERT INTO prepaid_daily (local_date, tours_minor, kitchen_minor, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(local_date) DO UPDATE SET tours_minor = excluded.tours_minor, kitchen_minor = excluded.kitchen_minor, updated_at = excluded.updated_at`);
  await db.batch([
    db.prepare('DELETE FROM prepaid_daily WHERE local_date BETWEEN ? AND ?').bind(from, today),
    ...rows.map(r => up.bind(r.d, Math.round(r.exp), Math.round(r.cocina), now)),
  ]);
  return { days: rows.length, full };
}
