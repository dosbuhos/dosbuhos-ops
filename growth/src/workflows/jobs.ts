// Scheduled work. The cron handler claims each logical run key once (job_runs.run_key is UNIQUE), runs the cheap
// deterministic jobs inline, and starts a Workflow instance (instance id = run key) for daily/weekly reviews.
// The watchdog never calls the model.
import { syncPrepaid } from '../connectors/prepaid.ts';
import { proposeFindings, queuedAlert, reviewNow, type ActionLite } from '../read/suggestions.ts';
import type { Snapshot } from '../policy/validate.ts';
import type { Env } from '../env.ts';
import { dueJobs, DEFAULT_SCHEDULE, DAILY_REVIEW_GRACE_MINUTES, type DueJob, type ScheduleSettings } from '../domain/scheduler.ts';
import { localParts, zonedToUtc, addDays, localDate } from '../domain/time.ts';
import { loadRaw, computeOverview } from '../read/facts.ts';
import { buildSnapshot } from '../read/snapshot.ts';
import { buildFacts, templateNarrative, allowedNumbers } from './reports.ts';
import { narrate, runReview, PROMPT_VERSION } from '../ai/claude.ts';
import { readyCoordinator } from '../coordinator/do.ts';
import { readSecret } from '../ai/key.ts';
import { syncAvailability, availabilityOnHold } from '../connectors/opentable-availability.ts';
import { runVisibilityCheck } from '../ai/visibility.ts';
import { syncParrot, ParrotError } from '../connectors/parrot.ts';
import { syncStripePayments } from '../connectors/stripe-payments.ts';
import { syncKlaviyoReservations, KlaviyoError } from '../connectors/klaviyo-reservations.ts';
import { syncKlaviyoRecords } from '../connectors/klaviyo-records.ts';
import { buildWeeklyEmail, sendViaResend } from '../report/weekly-email.ts';
export const APP_URL = 'https://apps.dosbuhos.com/growth/';
// Resend's shared sender works without verifying dosbuhos.com (no DNS change), but only delivers to the Resend account's own address.
export const EMAIL_FROM = 'Growth Dos Búhos <onboarding@resend.dev>';
import { mirrorFromHub } from '../connectors/hub-mirror.ts';
import { syncGa4, syncAdsQueries, syncGeo, parseServiceAccount } from '../connectors/ga4.ts';

/** GA4 online reservations, if the key and property ID are configured. First run backfills 120 days, then a 14-day
 *  overlap window each hour (GA4 revises recent days). Returns null when not configured. */
export async function syncGa4IfConfigured(env: Env, now: number): Promise<{ rows: number; reservations: number; queries: string } | null> {
  const sa = parseServiceAccount(env.GA4_SA_KEY);
  const conn = await env.DB.prepare("SELECT account_ref FROM connections WHERE id = 'conn_ga4'").first<{ account_ref: string | null }>();
  if (!sa || !conn?.account_ref) return null;
  const today = localDate(now, env.WINERY_TZ);
  const any = await env.DB.prepare('SELECT 1 FROM ga4_reservations_daily LIMIT 1').first();
  const from = addDays(today, any ? -14 : -120);
  const r = await syncGa4(env.DB, sa, conn.account_ref, now, from, today);
  // Search terms: non-fatal; first run backfills 120 days. The outcome goes into the job detail.
  let queries = '';
  try {
    const anyQ = await env.DB.prepare('SELECT 1 FROM ga4_ads_queries LIMIT 1').first();
    const q = await syncAdsQueries(env.DB, sa, conn.account_ref, now, addDays(today, anyQ ? -14 : -120), today);
    queries = `Búsquedas: ${q.rows} guardadas de ${q.seen} filas (${q.notSet} sin campaña o búsqueda de Google Ads)${q.costError ? `; costo no disponible: ${q.costError}` : ''}`;
  } catch (e) { queries = `Búsquedas fallaron: ${(e as Error).message.slice(0, 200)}`; }
  // Cities for the map: non-fatal, same windows as the search terms.
  try {
    const anyG = await env.DB.prepare('SELECT 1 FROM ga4_geo_daily LIMIT 1').first();
    const g = await syncGeo(env.DB, sa, conn.account_ref, now, addDays(today, anyG ? -14 : -120), today);
    queries += `; ciudades: ${g.rows} filas`;
  } catch (e) { queries += `; ciudades fallaron: ${(e as Error).message.slice(0, 160)}`; }
  return { ...r, queries };
}

export async function claim(db: D1Database, job: DueJob, now: number): Promise<boolean> {
  const r = await db.prepare("INSERT OR IGNORE INTO job_runs (run_key, job, status, attempts, started_at) VALUES (?, ?, 'claimed', 1, ?)").bind(job.runKey, job.job, now).run();
  return (r.meta.changes ?? 0) > 0;
}
export async function finishJob(db: D1Database, runKey: string, status: 'succeeded' | 'failed' | 'skipped', detail: string, usage?: { in: number; out: number; cost: number }) {
  await db.prepare('UPDATE job_runs SET status = ?, detail = ?, finished_at = ?, ai_input_tokens = ai_input_tokens + ?, ai_output_tokens = ai_output_tokens + ?, ai_cost_micro_usd = ai_cost_micro_usd + ? WHERE run_key = ?')
    .bind(status, detail.slice(0, 1000), Date.now(), usage?.in ?? 0, usage?.out ?? 0, usage?.cost ?? 0, runKey).run();
}

export async function scheduleSettings(db: D1Database, env: Env): Promise<ScheduleSettings> {
  const s = await db.prepare('SELECT winery_tz, notification_tz, notification_local_time FROM business_settings WHERE id = 1').first<{ winery_tz: string; notification_tz: string | null; notification_local_time: string | null }>();
  const [h, m] = (s?.notification_local_time ?? '').split(':').map(Number);
  return { ...DEFAULT_SCHEDULE, wineryTz: s?.winery_tz ?? env.WINERY_TZ, notificationTz: s?.notification_tz ?? null, notifyLocal: s?.notification_tz && Number.isFinite(h) ? { hour: h!, minute: m ?? 0 } : null };
}

export async function defaultAccount(db: D1Database): Promise<{ id: string; currency: 'MXN' | 'USD' } | null> {
  return db.prepare("SELECT id, currency FROM ad_accounts WHERE provider = 'google_ads' ORDER BY created_at LIMIT 1").first();
}

/** The cron entry point: every 5 minutes, UTC. Each job keeps its own pace through its run key (scheduler.ts). */
export async function runSchedule(env: Env, now: number): Promise<{ ran: string[] }> {
  await assertDataKind(env);
  const ran: string[] = [];
  const jobs = dueJobs(now, await scheduleSettings(env.DB, env));
  // The watchdog goes last, so it sees the reviews this same tick has just started.
  for (const job of [...jobs.filter(j => j.job !== 'watchdog'), ...jobs.filter(j => j.job === 'watchdog')]) {
    if (!(await claim(env.DB, job, now))) continue;
    ran.push(job.runKey);
    try {
      switch (job.job) {
        case 'watchdog': await finishJob(env.DB, job.runKey, 'succeeded', JSON.stringify(await watchdog(env, now))); break;
        case 'ads_ingest': {
          const acct = await defaultAccount(env.DB);
          if (env.HUB_DB && acct && env.DATA_KIND === 'real') {
            const r = await mirrorFromHub(env.HUB_DB, env.DB, acct.id, now, env.WINERY_TZ);
            let ga4 = 'GA4 no configurado';
            try { const g = await syncGa4IfConfigured(env, now); if (g) ga4 = `GA4: ${g.reservations} reservaciones en línea en ${g.rows} filas. ${g.queries}`; } catch (e) { ga4 = `GA4 falló: ${(e as Error).message}`; }
            await finishJob(env.DB, job.runKey, 'succeeded', `Feed del Hub: ${r.campaigns} campañas, ${r.days} días, datos al ${r.dataAsOf ? new Date(r.dataAsOf).toISOString() : 'desconocido'}. ${ga4}`);
          } else await finishJob(env.DB, job.runKey, 'skipped', env.ADS_PROVIDER === 'mock' ? 'Proveedor simulado: los datos de demo no cambian' : 'No hay una fuente de Google Ads conectada');
          break;
        }
        case 'pos_sync': {
          if (!env.PARROT_API_KEY) { await finishJob(env.DB, job.runKey, 'skipped', 'Falta PARROT_API_KEY'); break; }
          try {
            const r = await syncParrot(env.DB, env.PARROT_API_KEY, now, env.WINERY_TZ);
            // Prepayments as Pulso counts them, right after the checks they are matched against (own try: never fails the sync).
            let pre = '';
            if (env.PULSO) try { const p = await syncPrepaid(env.DB, env.PULSO, localDate(now, env.WINERY_TZ), now); pre = ` Prepagos: ${p.days} día(s)${p.full ? ', todo el historial' : ''}.`; } catch (e) { pre = ` Prepagos no se actualizaron: ${(e as Error).message}`; }
            await env.DB.prepare("UPDATE connections SET health = 'connected', health_reason = ?, last_success_at = ?, freshness_at = ?, last_error = NULL, updated_at = ? WHERE id = 'conn_parrot'")
              .bind(r.complete ? 'Ventas, comensales y pagos de Parrot, cada 15 minutos' : `Cargando historial: hasta ${r.oldestDone ?? '—'} (se completa solo)`, now, now, now).run();
            await finishJob(env.DB, job.runKey, 'succeeded', `Parrot: ${r.recentRows} filas recientes, ${r.backfilled} ventanas de historial; datos desde ${r.oldestDone ?? '—'}${r.complete ? '' : ' (cargando)'}${pre}${r.payKeys?.length ? ` Campos de Parrot Pay: ${r.payKeys.join(', ')}.` : ''}`);
          } catch (e) {
            const status = e instanceof ParrotError ? e.status : 0;
            await env.DB.prepare('UPDATE connections SET health = ?, last_error = ?, updated_at = ? WHERE id = ?').bind(status === 401 || status === 403 ? 'reconnect' : 'limited', (e as Error).message.slice(0, 300), now, 'conn_parrot').run();
            await finishJob(env.DB, job.runKey, status === 429 ? 'skipped' : 'failed', (e as Error).message);
          }
          break;
        }
        case 'payments_sync': {
          if (!env.STRIPE || env.DATA_KIND !== 'real') { await finishJob(env.DB, job.runKey, 'skipped', 'Sin enlace con la app del club de vinos (Stripe)'); break; }
          try {
            const r = await syncStripePayments(env.DB, env.STRIPE, now, env.WINERY_TZ);
            await env.DB.prepare("UPDATE connections SET health = 'connected', health_reason = ?, last_success_at = ?, freshness_at = COALESCE(?, freshness_at), last_error = NULL, updated_at = ? WHERE id = 'conn_stripe'")
              .bind(r.complete ? 'Pagos con tarjeta de Stripe, cada 15 minutos, a través de la app del club de vinos' : `Cargando historial: hasta ${r.oldest ?? '—'} (se completa solo)`, now, r.newestAt, now).run();
            await finishJob(env.DB, job.runKey, 'succeeded', `Stripe: ${r.recent} pagos recientes, ${r.refunded} con reembolso, ${r.history} de historial; datos desde ${r.oldest ?? '—'}${r.complete ? '' : ' (cargando)'}`);
          } catch (e) {
            const msg = (e as Error).message.slice(0, 300);
            // A refused key means someone has to act; anything else (a timeout, Stripe busy) is retried at the next tick.
            await env.DB.prepare('UPDATE connections SET health = ?, health_reason = ?, last_error = ?, updated_at = ? WHERE id = ?').bind(/Stripe 40[13]/.test(msg) ? 'reconnect' : 'limited', /Stripe 40[13]/.test(msg) ? 'Stripe rechazó la llave de la app del club de vinos' : 'La última lectura de Stripe falló; se reintenta sola', msg, now, 'conn_stripe').run();
            await finishJob(env.DB, job.runKey, 'failed', msg);
          }
          break;
        }
        case 'weekly_email': {
          if (!env.RESEND_API_KEY || !env.REPORT_EMAIL_TO) { await finishJob(env.DB, job.runKey, 'skipped', 'Falta RESEND_API_KEY o REPORT_EMAIL_TO'); break; }
          const mail = await buildWeeklyEmail(env.DB, now, env.WINERY_TZ, APP_URL);
          await sendViaResend(env.RESEND_API_KEY, EMAIL_FROM, env.REPORT_EMAIL_TO.split(',').map(s => s.trim()).filter(Boolean), mail);
          await finishJob(env.DB, job.runKey, 'succeeded', `Resumen semanal enviado: ${mail.subject}`);
          break;
        }
        case 'ai_visibility': {
          const apiKey = await readSecret(env.ANTHROPIC_API_KEY);
          if (!apiKey || env.DATA_KIND !== 'real') { await finishJob(env.DB, job.runKey, 'skipped', 'Sin ANTHROPIC_API_KEY o sin datos reales'); break; }
          const r = await runVisibilityCheck({ db: env.DB, apiKey, model: env.ANTHROPIC_MODEL, runKey: job.runKey, now });
          await finishJob(env.DB, job.runKey, 'succeeded', `Visibilidad en IA: ${r.mentioned} de ${r.asked} respuestas mencionan a Dos Búhos${r.stoppedForCost ? ' (se detuvo por el límite de costo)' : ''}`, { in: 0, out: 0, cost: r.costMicroUsd });
          break;
        }
        case 'ot_availability': {
          if (!env.OPENTABLE_RID || env.DATA_KIND !== 'real') { await finishJob(env.DB, job.runKey, 'skipped', 'No hay ID de restaurante de OpenTable configurado'); break; }
          const held = await env.DB.prepare("SELECT health, last_error, updated_at FROM connections WHERE id = 'conn_ot_availability'").first<{ health: string; last_error: string | null; updated_at: number }>();
          if (availabilityOnHold(held, now)) { await finishJob(env.DB, job.runKey, 'skipped', 'OpenTable rechaza estas lecturas; se vuelve a probar una vez al día'); break; }
          const r = await syncAvailability(env.DB, Number(env.OPENTABLE_RID), now, env.WINERY_TZ);
          // A refusal is OpenTable's known limit, not a failure of the run: it is logged as skipped, and the connection says why.
          const refusedAll = !r.read && /respondió (403|429)/.test(r.firstError ?? '');
          await finishJob(env.DB, job.runKey, refusedAll ? 'skipped' : r.failed && !r.read ? 'failed' : 'succeeded', refusedAll ? `OpenTable rechazó la lectura (${r.firstError}); se vuelve a probar una vez al día` : `Disponibilidad de OpenTable: ${r.read} leídas, ${r.failed} fallidas${r.firstError ? ` (${r.firstError})` : ''}`);
          break;
        }
        case 'spend_poll':
          await finishJob(env.DB, job.runKey, 'skipped', env.ADS_PROVIDER === 'mock' ? 'Proveedor simulado: los datos de demo no cambian' : 'El gasto llega cada hora con el feed de Google Ads; consultar cada 15 minutos necesita acceso a la API de Google Ads'); break;
        case 'booking_sync': {
          if (!env.KLAVIYO_API_KEY || env.DATA_KIND !== 'real') { await finishJob(env.DB, job.runKey, 'skipped', 'Falta KLAVIYO_API_KEY: las reservaciones de OpenTable llegan por Klaviyo'); break; }
          try {
            const r = await syncKlaviyoReservations(env.DB, env.KLAVIYO_API_KEY, now, env.WINERY_TZ, { restaurantId: env.OPENTABLE_RID });
            // Then the Reservation records: phone bookings without contact, walk-ins, and the current date of each
            // booking. A key without the custom-objects scope only skips this part.
            let records = '';
            try {
              const k = await syncKlaviyoRecords(env.DB, env.KLAVIYO_API_KEY, now, env.WINERY_TZ, { restaurantId: env.OPENTABLE_RID });
              records = k.ready ? ` Registros de reservación: ${k.records} leídos, ${k.written} cambios${k.lapDone ? ' (vuelta completa)' : ''}.` : ' Klaviyo no tiene el objeto Reservation.';
            } catch (e) {
              const st = e instanceof KlaviyoError ? e.status : 0;
              records = st === 401 || st === 403 ? ' La llave no puede leer Custom Objects: faltan teléfono sin contacto y walk-ins.' : ` Registros de reservación: ${(e as Error).message.slice(0, 120)}`;
            }
            const waiting = r.missing.length ? ` Klaviyo todavía no tiene: ${r.missing.join(', ')}.` : '';
            await env.DB.prepare("UPDATE connections SET health = 'connected', health_reason = ?, last_success_at = ?, freshness_at = COALESCE(?, freshness_at), last_error = NULL, updated_at = ? WHERE id = 'conn_klaviyo'")
              .bind(r.complete ? `Reservaciones de OpenTable por Klaviyo: cada 5 minutos de 9:00 a 20:00, cada 30 el resto del día.${waiting}` : `Cargando historial de reservaciones (se completa solo).${waiting}`, now, r.newestAt, now).run();
            await finishJob(env.DB, job.runKey, 'succeeded', `Klaviyo: ${r.events} eventos leídos, ${r.reservations} reservaciones en total${r.complete ? '' : ' (cargando historial)'}.${records}`);
          } catch (e) {
            const status = e instanceof KlaviyoError ? e.status : 0, msg = (e as Error).message.slice(0, 300);
            const refused = status === 401 || status === 403;
            await env.DB.prepare('UPDATE connections SET health = ?, health_reason = ?, last_error = ?, updated_at = ? WHERE id = ?').bind(refused ? 'reconnect' : 'limited', refused ? 'Klaviyo rechazó la llave: debe ser privada y poder leer Events y Metrics' : 'La última lectura de Klaviyo falló; se reintenta sola', msg, now, 'conn_klaviyo').run();
            await finishJob(env.DB, job.runKey, status === 429 ? 'skipped' : 'failed', msg);
          }
          break;
        }
        case 'daily_review': await env.DAILY_REVIEW.create({ id: job.runKey.replace(/:/g, '-'), params: { runKey: job.runKey, kind: 'daily', logicalDate: job.logicalDate } }); break;
        case 'weekly_review': await env.WEEKLY_REVIEW.create({ id: job.runKey.replace(/:/g, '-'), params: { runKey: job.runKey, kind: 'weekly', logicalDate: job.logicalDate } }); break;
        case 'notify_daily': case 'notify_weekly': await finishJob(env.DB, job.runKey, 'skipped', 'No hay proveedor de notificaciones configurado; los reportes están en la app'); break;
      }
    } catch (e) {
      await finishJob(env.DB, job.runKey, 'failed', (e as Error).message);
    }
  }
  return { ran };
}

/** Demo and real data must never share a database: the Worker refuses to run against the wrong kind. */
export async function assertDataKind(env: Env): Promise<void> {
  const s = await env.DB.prepare('SELECT data_kind FROM business_settings WHERE id = 1').first<{ data_kind: string }>();
  if (!s) throw new Error('Falta la fila de business_settings: corre las migraciones y la configuración');
  if (s.data_kind !== env.DATA_KIND) throw new Error(`La base de datos tiene datos ${s.data_kind}, pero este Worker está configurado para ${env.DATA_KIND}`);
}

// ---------------- watchdog (no LLM) ----------------

interface AlertIn { key: string; severity: 'critical' | 'warning' | 'info'; title: string; detail: string; link: string }

export async function watchdog(env: Env, now: number): Promise<{ open: number }> {
  const alerts: AlertIn[] = [];
  const settings = await scheduleSettings(env.DB, env);
  const acct = await defaultAccount(env.DB);
  if (acct) {
    try {
      const stub = await readyCoordinator(env, acct.id);
      const st = await stub.state();
      if (st.unknownOutcomes > 0) alerts.push(queuedAlert(st.unknownOutcomes, st.providerKind, st.oldestUnknownAt, now));
      if (st.restoredLocked) alerts.push({ key: 'restored_locked', severity: 'warning', title: 'Restaurado desde respaldo: automatización bloqueada', detail: 'Concilia el estado real en Controles antes de cualquier cambio.', link: '#controls' });
      for (const s of st.suspensions) alerts.push({ key: `suspended:${s.resourceKey}`, severity: 'warning', title: 'Se detectó un cambio externo', detail: `${s.reason}. La automatización en ${s.resourceKey} está suspendida hasta que lo marques como visto.`, link: '#activity' });
      const drained = await stub.drainOutbox();
      if (drained.pending > 0) alerts.push({ key: 'outbox_backlog', severity: 'warning', title: 'El feed de actividad va atrasado', detail: 'Algunos eventos del coordinador todavía no llegan al tablero.', link: '#activity' });
      const spend = await env.DB.prepare('SELECT * FROM spend_readings WHERE account_id = ? ORDER BY read_at DESC LIMIT 1').bind(acct.id).first<Record<string, number>>();
      const ageMin = spend ? (now - spend.data_as_of!) / 60_000 : Infinity;
      if (env.DATA_KIND === 'real' && ageMin > st.policy.maxSpendDataAgeMinutes) alerts.push({ key: 'stale_spend', severity: st.mode === 'LIMITED_AUTO' ? 'critical' : 'warning', title: spend ? `Los datos de gasto tienen ${Math.round(ageMin / 60)} h de antigüedad` : 'Todavía no hay datos de gasto', detail: 'Los cambios de crecimiento están bloqueados hasta que llegue gasto reciente. Los anuncios activos siguen gastando durante una falla; revisa Google Ads directamente.', link: '#connections' });
      const ceiling = st.policy.monthlyAdSpendCeilingNative;
      if (spend && ceiling) {
        const pct = (spend.month_to_date_micros! / (ceiling * 1e6)) * 100;
        if (st.policy.protectiveStopPctOfCeiling !== null && pct >= st.policy.protectiveStopPctOfCeiling) alerts.push({ key: 'spend_protective_stop', severity: 'critical', title: `Gasto del mes al ${pct.toFixed(0)}% del tope`, detail: 'Llegó o pasó el paro de protección. Usa “Pausar anuncios administrados” en Controles. La app no pausa las campañas no administradas.', link: '#controls' });
        else if (st.policy.warningPctOfCeiling !== null && pct >= st.policy.warningPctOfCeiling) alerts.push({ key: 'spend_warning', severity: 'warning', title: `Gasto del mes al ${pct.toFixed(0)}% del tope`, detail: 'Se acerca al tope que definió el dueño.', link: '#overview' });
      }
    } catch (e) {
      alerts.push({ key: 'coordinator_unreachable', severity: 'critical', title: 'El coordinador de la cuenta no respondió', detail: `${(e as Error).message}. No puede haber cambios mientras esté caído; los anuncios activos siguen corriendo.`, link: '#controls' });
    }
  }
  // Missed daily review (checked without the model).
  const lp = localParts(now, settings.wineryTz);
  const due = zonedToUtc(lp.date, settings.dailyReviewLocal.hour, settings.dailyReviewLocal.minute, settings.wineryTz);
  if (now > due + DAILY_REVIEW_GRACE_MINUTES * 60_000) {
    const r = await env.DB.prepare('SELECT status, started_at FROM job_runs WHERE run_key = ?').bind(`daily_review:${lp.date}`).first<{ status: string }>();
    const startedAt = r ? Number((r as { started_at?: number }).started_at ?? 0) : 0;
    const stuck = r && (r.status === 'claimed' || r.status === 'running') && now - startedAt > 2 * 3_600_000;
    if (!r || r.status === 'failed' || stuck) alerts.push({ key: `missed_daily:${lp.date}`, severity: 'warning', title: 'La revisión diaria no se ha completado hoy', detail: !r ? 'Nunca empezó.' : r.status === 'failed' ? 'Falló: ve Sugerencias → Ejecuciones programadas.' : 'Empezó hace más de 2 h y no ha terminado.', link: '#activity' });
  }
  for (const c of (await env.DB.prepare("SELECT provider, health, health_reason FROM connections WHERE health IN ('reconnect', 'limited')").all<{ provider: string; health: string; health_reason: string }>()).results)
    alerts.push({ key: `connection:${c.provider}`, severity: c.health === 'reconnect' ? 'warning' : 'info', title: `${c.provider}: ${c.health === 'reconnect' ? 'hay que volver a conectar' : 'limitada'}`, detail: c.health_reason, link: '#connections' });
  const capUpd = await env.DB.prepare("SELECT MAX(source_updated_at) AS t FROM capacity_slots WHERE date >= ?").bind(lp.date).first<{ t: number | null }>();
  const otAvail = await env.DB.prepare('SELECT MAX(checked_at) AS t FROM ot_availability WHERE slots IS NOT NULL').first<{ t: number | null }>().catch(() => null);
  const autoFresh = !!otAvail?.t && now - otAvail.t < 8 * 3_600_000; // automatic availability from OpenTable counts as capacity information
  // Never set up is not the same as stale: the first is a to-do (info), the second a warning.
  if (!capUpd?.t && !autoFresh) alerts.push({ key: 'capacity_not_set_up', severity: 'info', title: 'Capacidad sin configurar', detail: 'No hay horarios capturados para las próximas fechas. Los reportes funcionan sin esto; los aumentos de presupuesto por capacidad siguen apagados.', link: '#capacity' });
  else if (capUpd?.t && now - capUpd.t > 36 * 3_600_000) alerts.push({ key: 'stale_capacity', severity: 'warning', title: 'El calendario de capacidad no se ha actualizado en 36 h', detail: 'El escalamiento por capacidad está bloqueado hasta que el personal actualice el calendario o confirme que sigue correcto.', link: '#capacity' });

  // Upsert seen alerts; resolve the ones not seen this run (dedupe = no alert storms).
  const seen = new Set(alerts.map(a => a.key));
  const stmts = alerts.map(a => env.DB.prepare(`INSERT INTO alerts (dedupe_key, severity, title, detail, link, opened_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(dedupe_key) DO UPDATE SET severity = excluded.severity, title = excluded.title, detail = excluded.detail, last_seen_at = excluded.last_seen_at, occurrences = occurrences + 1,
      resolved_at = NULL, opened_at = CASE WHEN alerts.resolved_at IS NOT NULL THEN excluded.opened_at ELSE alerts.opened_at END`).bind(a.key, a.severity, a.title, a.detail, a.link, now, now));
  const open = (await env.DB.prepare('SELECT dedupe_key FROM alerts WHERE resolved_at IS NULL').all<{ dedupe_key: string }>()).results;
  for (const o of open) if (!seen.has(o.dedupe_key)) stmts.push(env.DB.prepare('UPDATE alerts SET resolved_at = ? WHERE dedupe_key = ?').bind(now, o.dedupe_key));
  if (stmts.length) await env.DB.batch(stmts);
  return { open: alerts.length };
}

// ---------------- reviews ----------------

export interface ReviewParams { runKey: string; kind: 'daily' | 'weekly'; logicalDate?: string }

/** Step 1: deterministic report. Always succeeds without the model. */
export async function writeReport(env: Env, p: ReviewParams, now: number): Promise<{ reportId: string; narrativeSource: 'model' | 'template'; usage: { in: number; out: number; cost: number } }> {
  await assertDataKind(env);
  const acct = await defaultAccount(env.DB);
  const currency = acct?.currency ?? 'MXN';
  const raw = await loadRaw({ db: env.DB, now, wineryTz: env.WINERY_TZ, currency });
  const o = computeOverview(raw, now, env.WINERY_TZ, currency);
  const since = now - (p.kind === 'daily' ? 1 : 7) * 86_400_000;
  const activity = (await env.DB.prepare(`SELECT label, to_state AS state, actor, json_extract(detail_json, '$.reason') AS reason FROM action_ledger_projection WHERE at >= ? AND to_state IN ('VERIFIED','PARTIALLY_APPLIED','REJECTED','APPROVAL_REQUIRED','SHADOWED') ORDER BY at`).bind(since).all<{ label: string; state: string; actor: string; reason: string | null }>()).results.map(a => ({ ...a, reason: a.reason ?? undefined }));
  const alerts = (await env.DB.prepare('SELECT severity, title FROM alerts WHERE resolved_at IS NULL').all<{ severity: string; title: string }>()).results;
  const facts = buildFacts(p.kind, o, currency, activity, alerts);
  let narrative = templateNarrative(facts), source: 'model' | 'template' = 'template';
  const usage = { in: 0, out: 0, cost: 0 };
  const apiKey = await readSecret(env.ANTHROPIC_API_KEY);
  if (apiKey) {
    const lang = (await env.DB.prepare('SELECT report_language FROM business_settings WHERE id = 1').first<{ report_language: string | null }>())?.report_language ?? 'es';
    const n = await narrate({ apiKey, model: env.ANTHROPIC_MODEL, facts: facts as unknown as Record<string, unknown>, allowedNumbers: allowedNumbers(facts), language: lang });
    await env.DB.prepare('UPDATE connections SET health = ?, last_success_at = COALESCE(?, last_success_at), last_error = ?, updated_at = ? WHERE id = ?')
      .bind(n ? 'connected' : 'limited', n ? now : null, n ? null : 'La última narrativa falló o agregó números que no están en los datos; se usó la plantilla', now, 'conn_anthropic').run();
    if (n) { narrative = `${n.text}\n\n${facts.dataKind === 'demo' ? 'DATOS DE DEMO. ' : ''}Los números de arriba se repiten de la tabla de datos de abajo.`; source = 'model'; usage.in = n.usage.inputTokens; usage.out = n.usage.outputTokens; usage.cost = n.usage.costMicroUsd; }
  }
  const id = `${p.kind}:${p.logicalDate ?? o.today}`;
  await env.DB.prepare(`INSERT INTO reports (id, kind, period_from, period_to, cutoff_at, data_quality_json, facts_json, narrative, narrative_source, revision, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?) ON CONFLICT(id) DO UPDATE SET facts_json = excluded.facts_json, data_quality_json = excluded.data_quality_json, narrative = excluded.narrative,
    narrative_source = excluded.narrative_source, cutoff_at = excluded.cutoff_at, revision = reports.revision + 1`)
    .bind(id, p.kind, facts.period.from, facts.period.to, now, JSON.stringify(o.quality), JSON.stringify(facts), narrative, source, now).run();
  return { reportId: id, narrativeSource: source, usage };
}

/** Step 2: the fixed rules, then the optional model review → proposals → policy → (LIMITED_AUTO/DEMO) execution.
 *  What it said is kept in full in review_notes; the job log gets a short copy. */
export async function reviewAndPropose(env: Env, p: ReviewParams, now: number): Promise<{ summary: string; submitted: number; executed: string[]; usage: { in: number; out: number; cost: number } }> {
  const r = await review(env, p, now);
  await env.DB.prepare('INSERT OR REPLACE INTO review_notes (run_key, kind, created_at, rules_summary, model_summary, submitted) VALUES (?, ?, ?, ?, ?, ?)').bind(p.runKey, p.kind, now, r.rules, r.model, r.submitted).run().catch(() => { /* the job log still has the short copy */ });
  return { summary: `${r.rules} ${r.model}`.trim(), submitted: r.submitted, executed: r.executed, usage: r.usage };
}

async function review(env: Env, p: ReviewParams, now: number): Promise<{ rules: string; model: string; submitted: number; executed: string[]; usage: { in: number; out: number; cost: number } }> {
  const acct = await defaultAccount(env.DB);
  const usage = { in: 0, out: 0, cost: 0 };
  if (!acct) return { rules: '', model: 'No hay cuenta de anuncios registrada', submitted: 0, executed: [], usage };
  const stub = await readyCoordinator(env, acct.id);
  const st = await stub.state();
  if (!['SHADOW', 'LIMITED_AUTO', 'DEMO'].includes(st.mode) || st.aiStopped || st.emergencyLock) return { rules: '', model: `Sin propuestas: modo ${st.mode}${st.aiStopped ? ', IA detenida' : ''}${st.emergencyLock ? ', bloqueo de emergencia' : ''}`, submitted: 0, executed: [], usage };
  const maxLag = Math.max(...(await env.DB.prepare("SELECT maturation_lag_days AS d FROM products WHERE id IN ('restaurant_visit','tour_tasting')").all<{ d: number }>()).results.map(r => r.d));
  const { snapshot } = await buildSnapshot(env.DB, acct.id, now, env.WINERY_TZ, maxLag);
  // Fixed rules first: they find the known situations and write the pitch from the numbers, with or without the model.
  const found = await proposeFromFindings(env, stub, acct.id, snapshot, p.runKey, now);
  const apiKey = await readSecret(env.ANTHROPIC_API_KEY);
  if (!apiKey) return { rules: found.summary, model: 'Sin revisión del modelo: ANTHROPIC_API_KEY no está configurada', submitted: found.submitted, executed: [], usage };
  const raw = await loadRaw({ db: env.DB, now, wineryTz: env.WINERY_TZ, currency: acct.currency });
  const o = computeOverview(raw, now, env.WINERY_TZ, acct.currency);
  const experiments = (await env.DB.prepare('SELECT title, hypothesis, status, primary_metric, result, limitations, start_date, end_date FROM experiments ORDER BY created_at DESC LIMIT 20').all()).results;
  const brand = await env.DB.prepare('SELECT brand_facts_json FROM business_settings WHERE id = 1').first<{ brand_facts_json: string }>();
  // What the owner sees today, read after the rules ran so the model knows what was already sent for approval.
  const actions = (await stub.actions(200).catch(() => [])) as unknown as ActionLite[];
  const current = await reviewNow(env.DB, { now, tz: env.WINERY_TZ, currency: acct.currency, policy: st.policy, actions }).catch(e => ({ error: `No se pudo leer el mes actual: ${(e as Error).message}` }));
  const executed: string[] = [];
  const result = await runReview({
    apiKey, model: env.ANTHROPIC_MODEL,
    ctx: { snapshot, now: current, performance: { totals: o.tickers.map(t => ({ key: t.key, value: t.metric.value, provisional: t.metric.provisional, reason: t.metric.reason })) }, dataQuality: o.quality, capacity: o.capacity.days.slice(0, 40), experiments, brandFacts: JSON.parse(brand?.brand_facts_json ?? '[]') },
    onSubmit: async raw => {
      const r = await stub.submitProposal(raw, snapshot.snapshotId, 'model');
      await env.DB.prepare('INSERT INTO proposals (id, action_id, account_id, snapshot_id, run_key, raw_json, validation_errors_json, decision, reasons_json, model, prompt_version, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(`prop_${crypto.randomUUID().slice(0, 18)}`, r.actionId ?? null, acct.id, snapshot.snapshotId, p.runKey, JSON.stringify(raw).slice(0, 20_000), JSON.stringify(r.errors ?? []), r.state ?? 'invalid', JSON.stringify(r.reasons ?? []), env.ANTHROPIC_MODEL, PROMPT_VERSION, Date.now()).run();
      if (r.state === 'APPROVED' && r.actionId) { const ex = await stub.execute(r.actionId); executed.push(`${r.actionId}:${ex.state}`); }
      return { accepted: r.accepted, state: r.state, errors: r.errors, reasons: r.reasons };
    },
  });
  usage.in = result.usage.inputTokens; usage.out = result.usage.outputTokens; usage.cost = result.usage.costMicroUsd;
  return { rules: found.summary, model: result.summary, submitted: result.submitted + found.submitted, executed, usage };
}

/** The fixed rules' findings, submitted through the coordinator (see proposeFindings). */
export async function proposeFromFindings(env: Env, stub: Awaited<ReturnType<typeof readyCoordinator>>, accountKey: string, snapshot: Snapshot, runKey: string, now: number): Promise<{ summary: string; submitted: number; found: number }> {
  const actions = (await stub.actions(200).catch(() => [])) as unknown as ActionLite[];
  return proposeFindings({ db: env.DB, accountKey, snapshot, actions, approved: new Set((await stub.state()).policy.approvedCampaignIds), today: localDate(now, env.WINERY_TZ), now, runKey, submit: raw => stub.submitProposal(raw, snapshot.snapshotId, 'model') });
}
