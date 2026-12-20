// The top of Reportes: four charts that answer the owner's questions in order. Is the money bringing reservations?
// Which campaign pays? Are sales up against last year? Do we pay for people who were already looking for us?
// Spend and reservations come from /api/charts; the per-campaign bars reuse /api/today, so they match Hoy exactly.
import { useApi } from '../api';
import { Loading, ErrorBox } from '../components';
import { BarChart, HBarChart, Legend } from '../charts';
import { money, microsMoney, int } from '../format';
import { campaignName } from './Today';

const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const short = (d: string) => `${Number(d.slice(8))} ${MES[Number(d.slice(5, 7)) - 1]}`;
/** Axis labels in thousands: MX$12k reads better than MX$12,000 on a narrow axis. */
const k = (pesos: number) => (pesos >= 1000 ? `$${(pesos / 1000).toLocaleString('en-US', { maximumFractionDigits: pesos >= 10_000 ? 0 : 1 })}k` : `$${Math.round(pesos)}`);
const pesosOf = (micros: number) => micros / 1e6;
const plural = (n: number) => `${int(n)} ${n === 1 ? 'reservación' : 'reservaciones'}`;

export function Summary() {
  const { data: ch, error } = useApi('charts', 300_000);
  const { data: t } = useApi('today', 300_000);
  if (!ch) return error ? <ErrorBox error={error} /> : <div className="section"><Loading /></div>;
  const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const gold = css('--s2'), rose = css('--s1'), blue = css('--info'), gray = css('--field'), ok = css('--ok'), warn = css('--warn'), bad = css('--bad');
  const weeks = ch.weeks as any[];
  const labels = weeks.map(w => short(w.from));
  const cur = t?.currency ?? 'MXN';

  // 1 · spend and reservations
  const spend = weeks.reduce((a, w) => a + w.googleSpendMicros + w.metaSpendMicros, 0);
  const tracked = weeks.filter(w => w.onlineReservations !== null);
  const resN = tracked.reduce((a, w) => a + w.onlineReservations, 0);
  // Reservations here come from every source (organic too), so no cost per reservation is derived from them.
  const sumRes = (ws: any[]) => ws.reduce((a, w) => a + w.onlineReservations, 0);
  const r4 = tracked.length >= 4 ? sumRes(tracked.slice(-4)) : null, p4 = tracked.length >= 8 ? sumRes(tracked.slice(-8, -4)) : null;

  // 2 · cost per reservation by campaign (same rows and numbers as Hoy)
  const contrib: number | null = t?.contributionPerReservationMinor ?? null, floor: number = t?.floor ?? 1.5;
  const camps = ((t?.campaigns ?? []) as any[]).filter(c => c.spendMicros > 0 && c.reservations !== null)
    .map(c => ({ c, v: c.costPerReservationMinor === null ? null : c.costPerReservationMinor / 100 }))
    .sort((a, b) => (a.v ?? Infinity) - (b.v ?? Infinity));
  const color = (v: number | null) => (v === null || contrib === null ? gray : v * 100 <= contrib / floor ? ok : v * 100 <= contrib ? warn : bad);

  // 3 · sales vs last year
  const both = weeks.filter(w => w.salesMinor !== null && w.salesLastYearMinor !== null);
  const sNow = both.reduce((a, w) => a + w.salesMinor, 0), sLy = both.reduce((a, w) => a + w.salesLastYearMinor, 0);
  const yoy = sLy > 0 ? Math.round(((sNow - sLy) / sLy) * 100) : null;

  // 4 · searches with and without our name
  const br = weeks.reduce((a, w) => ({ cost: a.cost + w.brand.costMicros, res: a.res + w.brand.reservations }), { cost: 0, res: 0 });
  const ot = weeks.reduce((a, w) => ({ cost: a.cost + w.other.costMicros, res: a.res + w.other.reservations }), { cost: 0, res: 0 });
  const termWeeks = weeks.filter(w => w.brand.costMicros + w.other.costMicros > 0);

  return (
    <section className="section" aria-labelledby="sum">
      <header><h2 id="sum">Últimas 12 semanas</h2><span className="small muted">semanas de lunes a domingo, del {short(weeks[0].from)} al {short(weeks[weeks.length - 1].to)}</span></header>
      <div className="grid charts">
        <div className="card chartcard">
          <h3>¿El gasto trae reservaciones?</h3>
          <p className="takeaway">{resN ? <>{microsMoney(spend, cur)} en anuncios y {int(resN)} reservaciones en línea de todas las fuentes{tracked.length < weeks.length ? ` (desde el ${short(ch.ga4From)})` : ''}.{r4 !== null && <> Últimas 4 semanas: <b>{int(r4)}</b> reservaciones{p4 !== null ? <>, contra {int(p4)} las 4 anteriores</> : ''}.</>}</> : 'Todavía no hay reservaciones en línea medidas.'}</p>
          <Legend items={[{ name: 'Google', color: gold }, { name: 'Meta', color: rose }, { name: 'Reservaciones en línea', color: blue, line: true }]} />
          <BarChart title="Gasto en anuncios y reservaciones en línea por semana" labels={labels}
            bars={[{ name: 'Google', color: gold, values: weeks.map(w => pesosOf(w.googleSpendMicros)) }, { name: 'Meta', color: rose, values: weeks.map(w => pesosOf(w.metaSpendMicros)) }]}
            line={{ name: 'Reservaciones en línea', color: blue, values: weeks.map(w => w.onlineReservations) }}
            fmtBar={k} fmtLine={v => int(v)} fmtTip={v => money(Math.round(v * 100), cur)} />
          <p className="tiny muted">Reservaciones del widget de OpenTable que cuenta GA4, de todas las fuentes. No incluye teléfono ni quien llega sin reservar.</p>
        </div>

        <div className="card chartcard">
          <h3>¿Qué campaña paga?</h3>
          <p className="takeaway">{contrib === null ? 'Falta definir cuánto deja una reservación (Ajustes → Controles).' : <>Cada reservación deja unos <b>{money(contrib, cur)}</b> después de costos. Una campaña que paga más que eso por reservación pierde dinero.</>}</p>
          {camps.length ? <>
            <Legend items={[{ name: `Rinde (≤ ${contrib === null ? '—' : money(Math.round(contrib / floor), cur)})`, color: ok }, { name: 'Cubre su costo', color: warn }, { name: 'Pierde dinero', color: bad }]} />
            <HBarChart title="Costo por reservación en línea por campaña, últimos 28 días" fmt={v => money(Math.round(v * 100), cur)}
              rows={camps.map(({ c, v }) => ({ label: campaignName(c.name), value: v, color: color(v) }))}
              refValue={contrib === null ? undefined : contrib / 100} refLabel="punto de equilibrio" />
          </> : <p className="small muted">Ninguna campaña con gasto tiene reservaciones medidas todavía.</p>}
          <p className="tiny muted">Últimos 28 días, los mismos números de “Cómo va cada campaña” en Hoy.</p>
        </div>

        <div className="card chartcard">
          <h3>¿Vendemos más que el año pasado?</h3>
          <p className="takeaway">{yoy === null ? 'Falta historial del año pasado para comparar.' : <>{both.length} semanas comparables: <b>{money(sNow, cur)}</b> contra {money(sLy, cur)}, <b className={yoy >= 0 ? 'up' : 'down'}>{yoy >= 0 ? '+' : ''}{yoy}%</b>.</>}</p>
          <Legend items={[{ name: 'Este año', color: gold }, { name: 'Mismas semanas del año pasado', color: gray }]} />
          <BarChart title="Ventas por semana contra el año pasado" labels={labels} grouped
            bars={[{ name: 'Este año', color: gold, values: weeks.map(w => (w.salesMinor === null ? null : w.salesMinor / 100)) }, { name: 'Año pasado', color: gray, values: weeks.map(w => (w.salesLastYearMinor === null ? null : w.salesLastYearMinor / 100)) }]}
            fmtBar={k} fmtTip={v => money(Math.round(v * 100), cur)} />
          <p className="tiny muted">Punto de venta (Parrot; antes Wansoft) más las visitas prepagadas en línea el día de la visita, sin IVA y sin eventos privados, que Wansoft no registraba.</p>
        </div>

        <div className="card chartcard">
          <h3>¿Pagamos por quien ya nos buscaba?</h3>
          <p className="takeaway">{termWeeks.length ? <>Búsquedas con nuestro nombre: <b>{microsMoney(br.cost, cur)}</b> y {plural(br.res)}. Todas las demás: <b>{microsMoney(ot.cost, cur)}</b> y {plural(ot.res)}.</> : 'Todavía no hay búsquedas de Google Ads con detalle.'}</p>
          <Legend items={[{ name: 'Con nuestro nombre', color: gold }, { name: 'Sin nuestro nombre', color: gray }]} />
          <BarChart title="Gasto en búsquedas de Google Ads con y sin nuestro nombre por semana" labels={labels}
            bars={[{ name: 'Con nuestro nombre', color: gold, values: weeks.map(w => pesosOf(w.brand.costMicros)) }, { name: 'Sin nuestro nombre', color: gray, values: weeks.map(w => pesosOf(w.other.costMicros)) }]}
            fmtBar={k} fmtTip={v => money(Math.round(v * 100), cur)} />
          <p className="tiny muted">Solo las búsquedas que Google Ads detalla (no todo el gasto). Las reservaciones son las que GA4 une a cada búsqueda.</p>
        </div>
      </div>
    </section>
  );
}
