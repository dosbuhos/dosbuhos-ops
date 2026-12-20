// Reportes → Informe del mes: one page to read or forward. What the ads cost, what they brought, how bookings came in,
// sales against a year earlier, the searches with and without our name, and where visitors are. Each number is
// compared with the same days of the month before. The sentences come from the numbers; nothing is estimated here.
import { type ReactNode } from 'react';
import { useApi } from '../api';
import { microsMoney, money, int, count } from '../format';
import { Band, Stat } from '../shell';
import { ErrorBox, Loading } from '../components';
import { monthName } from './Hoy';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const delta = (a: number | null, b: number | null) => (a === null || b === null || b === 0 ? null : Math.round(((a - b) / b) * 100));
const shiftMonth = (m: string, n: number) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y!, mo! - 1 + n, 1)).toISOString().slice(0, 7); };
const ORIGIN: Record<string, string> = { web: 'Por la web', phone: 'Por teléfono o el equipo', 'walk-in': 'Sin reservar', '': 'Otro', otro: 'Otro' };

function Change({ d, good = 'up' }: { d: number | null; good?: 'up' | 'down' }) {
  if (d === null) return null;
  const better = good === 'up' ? d > 0 : d < 0;
  return <span className={`n ${d === 0 ? '' : better ? 'up' : 'down'}`}>{d > 0 ? '▲' : d < 0 ? '▼' : '='} {Math.abs(d)}% contra el mes anterior</span>;
}
function Tile({ l, v, children }: { l: string; v: ReactNode; children?: ReactNode }) {
  return <div className="tile"><div className="l">{l}</div><div className="v">{v}</div>{children}</div>;
}

export function Informe({ seg, month, onMonth }: { seg: ReactNode; month: string; onMonth: (m: string) => void }) {
  const ok = /^\d{4}-\d{2}$/.test(month);
  const { data: r, error } = useApi(`month${ok ? `?month=${month}` : ''}`, 600_000);
  if (!r) return <><Band title="Informe del mes" right={seg}>{null}</Band><main className="page">{error ? <ErrorBox error={error} /> : <Loading />}</main></>;
  const c = r.current, p = r.previous, now = new Date().toISOString().slice(0, 7);
  const spend = c.googleSpendMicros + c.metaSpendMicros, pSpend = p.googleSpendMicros + p.metaSpendMicros;
  const ads = c.googleAds + c.metaAds, pAds = p.googleAds + p.metaAds;
  const cpr = ads ? spend / 10_000 / ads : null, pCpr = pAds ? pSpend / 10_000 / pAds : null;
  const share = c.bookings ? Math.round((ads / c.bookings) * 100) : null;
  const sales = delta(c.salesMinor, c.salesLastYearMinor);
  const brandTotal = c.brand.costMicros + c.other.costMicros;
  const maxOrigin = Math.max(1, ...c.byOrigin.map((o: any) => o.count));

  // What the numbers say, in plain sentences: wins first, then what to watch, then what to do.
  const wins: string[] = [], risks: string[] = [], next: string[] = [];
  const bd = delta(c.bookings, p.bookings);
  if (bd !== null && bd > 0) wins.push(`${int(c.bookings)} reservaciones, ${bd}% más que en los mismos días del mes anterior.`);
  if (bd !== null && bd < 0) risks.push(`${int(c.bookings)} reservaciones, ${Math.abs(bd)}% menos que en los mismos días del mes anterior.`);
  if (sales !== null) (sales >= 0 ? wins : risks).push(`Ventas ${sales >= 0 ? `${sales}% arriba` : `${Math.abs(sales)}% abajo`} del mismo periodo de ${Number(r.month.slice(0, 4)) - 1}.`);
  if (c.brand.reservations > 0) wins.push(`Las búsquedas con nuestro nombre trajeron ${count(c.brand.reservations, 'reservación', 'reservaciones')} con ${microsMoney(c.brand.costMicros)}.`);
  if (c.other.costMicros > 0 && c.other.reservations === 0) { risks.push(`${microsMoney(c.other.costMicros)} en búsquedas sin nuestro nombre, sin reservaciones.`); next.push('Seguir bloqueando búsquedas genéricas y de otros viñedos que no reservan.'); }
  if (c.metaSpendMicros > 0 && c.metaAds === 0) { risks.push(`Meta gastó ${microsMoney(c.metaSpendMicros)} y no se le ve ninguna reservación.`); next.push('Medir Meta con reservaciones reales (Conversions API) antes de subirle o quitarle dinero.'); }
  if (c.online < c.bookings * 0.5) next.push('Más de la mitad de las reservaciones no deja rastro de su fuente: mandar las de OpenTable a Google y Meta como conversiones.');
  if (!next.length) next.push('Mantener el presupuesto en lo que rinde y revisar de nuevo en una semana.');

  return (
    <>
      <Band title={`Informe de ${monthName(r.month)}`} sub={r.complete ? 'mes completo' : `${r.days} días, hasta ayer`} prev={() => onMonth(shiftMonth(r.month, -1))} next={r.month < now ? () => onMonth(shiftMonth(r.month, 1)) : null} right={seg}>
        <Stat label="Gasto en anuncios" value={microsMoney(spend)} note={<>Google {microsMoney(c.googleSpendMicros)} · Meta {microsMoney(c.metaSpendMicros)}</>} />
        <Stat label="Reservaciones" value={int(c.bookings)} note={`${bd === null ? '' : `${bd < 0 ? '▼' : '▲'} ${Math.abs(bd)}% · `}${int(c.guests)} personas`} tone={bd === null ? undefined : bd < 0 ? 'down' : 'up'} />
        <Stat label="Que se ven de anuncios" value={int(ads)} note={share === null ? '' : `${share}% de todas · Google ${c.googleAds}, Meta ${c.metaAds}`} />
        <Stat label="Ventas contra el año pasado" value={sales === null ? '—' : `${sales >= 0 ? '+' : '−'}${Math.abs(sales)}%`} note={c.salesMinor !== null ? `${money(c.salesMinor)} sin eventos privados` : 'sin datos completos'} tone={sales === null ? undefined : sales < 0 ? 'down' : 'up'} />
      </Band>
      <main className="page report">
        <section>
          <h2>Resumen</h2>
          <div className="twocol" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))' }}>
            <div className="panel"><h2 style={{ fontSize: 16, margin: '0 0 8px', color: 'var(--ok)' }}>Lo que salió bien</h2>{wins.length ? <ul>{wins.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="small muted">Nada destacado todavía.</p>}</div>
            <div className="panel"><h2 style={{ fontSize: 16, margin: '0 0 8px', color: 'var(--bad)' }}>Lo que hay que vigilar</h2>{risks.length ? <ul>{risks.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="small muted">Nada en rojo.</p>}</div>
            <div className="panel"><h2 style={{ fontSize: 16, margin: '0 0 8px' }}>Siguientes pasos</h2><ul>{next.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
          </div>
        </section>

        <section>
          <h2>Anuncios</h2>
          <div className="big">
            <Tile l="Gasto" v={microsMoney(spend)}><Change d={delta(spend, pSpend)} good="down" /></Tile>
            <Tile l="Reservaciones de anuncios" v={int(ads)}><Change d={delta(ads, pAds)} /></Tile>
            <Tile l="Costo por reservación" v={cpr === null ? '—' : money(Math.round(cpr))}><Change d={delta(cpr, pCpr)} good="down" /></Tile>
          </div>
        </section>

        <section>
          <h2>Cómo llegaron las reservaciones</h2>
          <div className="hbar">
            {c.byOrigin.map((o: any) => (
              <div key={o.origin} style={{ display: 'contents' }}>
                <span>{ORIGIN[o.origin] ?? o.origin}</span><span className="track"><i style={{ width: `${(o.count / maxOrigin) * 100}%` }} /></span><span style={{ textAlign: 'right' }}>{int(o.count)}</span>
              </div>))}
          </div>
          <p className="small muted">De las reservaciones por la web, GA4 siguió {int(c.online)} hasta su fuente.</p>
        </section>

        <section>
          <h2>Búsquedas pagadas: con y sin nuestro nombre</h2>
          {brandTotal > 0 ? <>
            <div className="chanbar" role="img" aria-label={`Con nuestro nombre ${microsMoney(c.brand.costMicros)}, otras ${microsMoney(c.other.costMicros)}`}>
              <div style={{ flex: c.brand.costMicros, background: '#0a6f7c' }} /><div style={{ flex: c.other.costMicros, background: '#b88a3e' }} />
            </div>
            <div className="legend2">
              <div className="line"><span><i className="sw" style={{ background: '#0a6f7c' }} />Con “Dos Búhos”</span><span>{microsMoney(c.brand.costMicros)} · <b>{c.brand.reservations}</b> reserv.</span></div>
              <div className="line"><span><i className="sw" style={{ background: '#b88a3e' }} />Otras búsquedas</span><span>{microsMoney(c.other.costMicros)} · <b>{c.other.reservations}</b> reserv.</span></div>
            </div></> : <p className="small muted">Sin búsquedas pagadas registradas este mes.</p>}
        </section>

        {r.topCities.length > 0 && <section>
          <h2>De dónde nos visitan</h2>
          <div className="hbar">
            {r.topCities.map((x: any) => (
              <div key={x.city} style={{ display: 'contents' }}>
                <span>{x.city}</span><span className="track"><i style={{ width: `${(x.sessions / (r.topCities[0].sessions || 1)) * 100}%` }} /></span><span style={{ textAlign: 'right' }}>{int(x.sessions)}{x.reservations ? ` · ${x.reservations}✓` : ''}</span>
              </div>))}
          </div>
          <p className="small"><a href="#reservaciones/origen">Ver el mapa en Reservaciones</a></p>
        </section>}
        <p className="tiny muted">{cap(monthName(r.month))}: {c.from} a {c.to}. Comparado con {p.from} a {p.to}. Reservaciones de OpenTable sin canceladas; las de anuncios, según GA4. Ventas del punto de venta más las visitas prepagadas en línea, sin eventos privados.</p>
        <button className="btn-line" style={{ marginTop: 12 }} onClick={() => print()}>Imprimir o guardar en PDF</button>
      </main>
    </>
  );
}
