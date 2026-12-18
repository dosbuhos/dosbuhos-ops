// Hoy: where the month's spend lands, what share of bookings the ads brought, what needs a decision, and one line
// per campaign. A campaign row opens its card in Campañas.
import { useApi } from '../api';
import { microsMoney, money, int, dayLabel, count, pitchTitle, sentences } from '../format';
import { Band, Stat, VerdictChip } from '../shell';
import { ErrorBox, Loading } from '../components';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const monthName = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[(m ?? 1) - 1]} ${y}`; };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const veces = (x: number | null | undefined) => (x === null || x === undefined ? '—' : `${x.toFixed(1)}×`);

/** Online reservations GA4 credits to Google Ads and Meta, and every booking OpenTable has, for the ads' share. */
export function adsShare(campaigns: any, res: any): { google: number; meta: number; total: number | null; low: number | null; high: number | null } {
  const g = (campaigns?.sources ?? []).find((s: any) => s.group === 'Google Ads')?.reservations ?? 0;
  const m = (campaigns?.sources ?? []).find((s: any) => s.group === 'Anuncios de Meta (etiquetados)')?.reservations ?? 0;
  const total = res?.made?.count ?? null, seen = res?.made?.webSeenByGa4 ?? null;
  const web = (res?.made?.byOrigin ?? []).find((o: any) => o.origin === 'web')?.count ?? null;
  if (!total) return { google: g, meta: m, total, low: null, high: null };
  const low = (g + m) / total;
  // If the web bookings GA4 couldn't follow split like the ones it could, the ads would have brought this many.
  const high = seen && web ? Math.min(1, ((g + m) / seen) * web / total) : low;
  return { google: g, meta: m, total, low, high: Math.max(low, high) };
}
export const sharePct = (s: { low: number | null; high: number | null }) =>
  s.low === null ? '—' : Math.round((s.high ?? s.low) * 100) - Math.round(s.low * 100) >= 2 ? `${Math.round(s.low * 100)}–${Math.round((s.high ?? s.low) * 100)}%` : `${Math.round(s.low * 100)}%`;

export function Hoy() {
  const { data: t, error } = useApi('today', 90_000);
  const { data: res } = useApi('reservations', 300_000);
  const { data: camps } = useApi('campaigns', 300_000);
  if (!t) return <><Band title="Hoy">{null}</Band><main className="page">{error ? <ErrorBox error={error} /> : <Loading />}</main></>;
  const cur = t.currency ?? 'MXN', m = t.month;
  const ceiling = m.ceilingMicros as number | null;
  const pctSpent = ceiling ? Math.min(100, (m.spentMicros.total / ceiling) * 100) : null;
  const pctProj = ceiling ? Math.min(100, (m.projectedMicros.total / ceiling) * 100) : null;
  const share = adsShare(camps, res);
  const made = res?.made, prev = made?.previous?.count;
  const change = made && prev ? Math.round(((made.count - prev) / prev) * 100) : null;
  const google = (t.campaigns as any[]).filter(c => c.provider === 'google_ads' && c.status !== 'PAUSED');
  const gSpend = google.reduce((a, c) => a + (c.trackedSpendMicros ?? 0), 0), gRes = google.reduce((a, c) => a + (c.reservations ?? 0), 0);
  const running = (c: any) => c.status === 'ENABLED' || c.status === 'ACTIVE';
  const active = (t.campaigns as any[]).filter(running);
  const paused = (t.campaigns as any[]).filter(c => !running(c));
  const pending = (t.pending as any[]) ?? [];
  const ending = active.filter(c => c.endDate && c.endDate >= t.today);

  return (
    <>
      <Band title={cap(monthName(m.month))} sub={`${dayLabel(t.today)}, día ${m.dayOfMonth} de ${m.daysInMonth}`}>
        <Stat label="Gasto del mes, Google y Meta" value={microsMoney(m.spentMicros.total, cur)}
          note={<>Google {microsMoney(m.spentMicros.google, cur)}{ceiling ? ` de su tope de ${microsMoney(ceiling, cur)}` : ''} · Meta {microsMoney(m.spentMicros.meta, cur)}. Al ritmo de 7 días cierra en {microsMoney(m.projectedMicros.total, cur)}.</>}>
          {pctSpent !== null && <div className="pace" aria-hidden="true"><i style={{ width: `${pctSpent}%` }} /><b style={{ left: `${pctProj}%` }} /></div>}
        </Stat>
        <Stat label="Reservaciones, 28 días" value={made ? int(made.count) : '—'} note={change === null ? 'OpenTable' : `${change < 0 ? '▼' : '▲'} ${Math.abs(change)}% contra los 28 días anteriores`} tone={change === null ? undefined : change < 0 ? 'down' : 'up'} />
        <Stat label="Las trajeron los anuncios" value={sharePct(share)} note={`${count(share.google, 'segura de Google', 'seguras de Google')}${share.meta ? `, ${share.meta} de Meta` : ''}. Ver Reservaciones.`} />
        <Stat label="Costo por reservación, Google" value={gRes ? money(Math.round(gSpend / 10_000 / gRes), cur) : '—'} note={gRes && t.contributionPerReservationMinor ? `Deja ${veces((gRes * t.contributionPerReservationMinor) / (gSpend / 10_000))} lo que cuesta` : 'sin reservaciones medidas'} />
      </Band>
      <main className="page">
        {error && <ErrorBox error={error} stale />}
        <div className="split">
          <div className="main">
            <section style={{ marginBottom: 28 }}>
              <h2 className="h2">Por resolver <small>· {pending.length + ending.length}</small></h2>
              {pending.length + ending.length === 0 && <p className="small muted" style={{ margin: 0 }}>Nada espera una decisión.</p>}
              <div style={{ display: 'grid', gap: 10 }}>
                {pending.map(p => (
                  <div key={p.id} className="todo">
                    <span className="tag">Decidir</span>
                    <div className="what"><b>{p.title || pitchTitle(p.actionType, p, p.label)}</b>
                      <div className="small muted">{p.impact ? `${count(p.impact.clicks, 'clic', 'clics')} y ${microsMoney(p.impact.costMicros, cur)} en 28 días, sin reservaciones.` : sentences(p.hypothesis).slice(0, 1).join(' ')}</div></div>
                    <a className="btn-line" href="#sugerencias">Revisar</a>
                  </div>))}
                {ending.map(c => (
                  <div key={c.ref} className="todo">
                    <span className="tag">Decidir</span>
                    <div className="what"><b>{c.name} termina el {dayLabel(c.endDate)}: ¿sigue, cambia o se apaga?</b>
                      <div className="small muted">{microsMoney(c.spendMicros, cur)} gastados · {int(c.clicks)} clics · {c.reservations ?? 0} reservaciones</div></div>
                    <a className="btn-line" href={`#campanas/${encodeURIComponent(c.ref)}`}>Ver campaña</a>
                  </div>))}
              </div>
              {t.review && <p className="small muted" style={{ margin: '10px 0 0' }}>Revisión del {dayLabel(t.review.date)}: {t.review.submitted ? `${count(t.review.submitted, 'cambio propuesto', 'cambios propuestos')}.` : 'sin cambios propuestos.'} <a href="#sugerencias">Ver por qué</a></p>}
            </section>
            <section>
              <h2 className="h2">Cómo va cada campaña <small>· 28 días, reservaciones en línea</small></h2>
              <div className="rowlist">
                <div className="crow head" aria-hidden="true"><span>Veredicto</span><span>Campaña</span><span className="num">Gasto</span><span className="num">Reserv.</span><span className="num">Costo c/u</span><span className="num">Deja</span></div>
                {active.map(c => (
                  <a key={c.ref} className="crow" href={`#campanas/${encodeURIComponent(c.ref)}`} style={{ textDecoration: 'none' }}>
                    <VerdictChip k={c.verdict.key} />
                    <span className="nm"><b>{c.name}</b><span>{c.provider === 'meta_ads' ? 'Meta' : 'Google'} · {c.verdict.reason}</span></span>
                    <span className="num">{microsMoney(c.spendMicros, cur)}</span>
                    <span className="num">{c.reservations ?? '—'}</span>
                    <span className="num">{c.costPerReservationMinor ? money(c.costPerReservationMinor, cur) : '—'}</span>
                    <span className="num"><b>{veces(c.verdict.contributionReturn)}</b></span>
                    <span className="mob">{microsMoney(c.spendMicros, cur)} · {c.reservations ?? 0} reservaciones{c.verdict.contributionReturn !== null ? ` · deja ${veces(c.verdict.contributionReturn)}` : ''}</span>
                  </a>))}
              </div>
              {paused.length > 0 && <p className="small muted">{count(paused.length, 'campaña en pausa', 'campañas en pausa')}: {paused.map(c => c.name).join(', ')}. <a href="#campanas">Ver todas</a></p>}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
