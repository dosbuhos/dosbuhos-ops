// Reservaciones → De dónde vienen: every OpenTable booking by how it came in, the ads' share of them, a map of where
// visitors are, and the steps from "Reservar" to a booking. The day-by-day lives in Pulso.
import { useEffect, useRef, type ReactNode } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useApi } from '../api';
import { int, dayLabel, count } from '../format';
import { Band, Stat } from '../shell';
import { ErrorBox, Loading } from '../components';
import { adsShare, sharePct } from './Hoy';

// Kind colours (one meaning each), checked for separation and contrast on the beige ground.
const C = { google: '#0a6f7c', meta: '#00909e', direct: '#6f9ea4', organic: '#a6c4c7', other: '#c9d9da', lost: '#d9d3c4', phone: '#b88a3e', walkin: '#7a5a2c' };
const PULSO = 'https://apps.dosbuhos.com/reservaciones/#/reservas/semana';

export function Origen({ seg }: { seg: ReactNode }) {
  const { data: res, error } = useApi('reservations', 300_000);
  const { data: camps } = useApi('campaigns', 300_000);
  const { data: ov } = useApi('overview', 300_000);
  const { data: geo } = useApi('geo?days=28', 600_000);
  if (!res) return <><Band title="Reservaciones" right={seg}>{null}</Band><main className="page">{error ? <ErrorBox error={error} /> : <Loading />}</main></>;
  const m = res.made, by = (o: string) => (m.byOrigin as any[]).find(x => x.origin === o) ?? { count: 0, guests: 0 };
  const web = by('web'), phone = by('phone'), walk = by('walk-in'), other = by('');
  const share = adsShare(camps, res);
  const src = (g: string) => (camps?.sources ?? []).filter((s: any) => (g === 'meta' ? /Meta/.test(s.group) : s.group === g)).reduce((a: number, s: any) => a + s.reservations, 0);
  const seen = m.webSeenByGa4 ?? 0;
  const google = src('Google Ads'), meta = src('meta'), direct = src('Directo'), organic = src('Búsqueda (orgánica)');
  const restSeen = Math.max(0, seen - google - meta - direct - organic);
  const lost = Math.max(0, web.count - seen);
  const parts = [
    { k: 'Google Ads', n: google, c: C.google, b: true }, { k: 'Meta', n: meta, c: C.meta, b: true, note: meta ? '' : 'sin reservaciones medidas todavía' },
    { k: 'Directo a dosbuhos.com', n: direct, c: C.direct }, { k: 'Búsqueda en Google, sin anuncio', n: organic, c: C.organic },
    { k: 'Otras: IA, referencias, sin definir', n: restSeen, c: C.other }, { k: 'Web sin rastro (opentable.com, app)', n: lost, c: C.lost, hatch: true },
    { k: 'Teléfono o el equipo', n: phone.count + other.count, c: C.phone }, { k: 'Llegaron sin reservar', n: walk.count, c: C.walkin },
  ];
  const total = parts.reduce((a, p) => a + p.n, 0);
  const change = m.previous?.count ? Math.round(((m.count - m.previous.count) / m.previous.count) * 100) : null;
  const steps = ((ov?.funnel?.steps ?? []) as any[]).filter(s => s.event !== 'ot-booking-details-pageview');
  const top = steps[0]?.count || 0;
  const v = res.visits;

  return (
    <>
      <Band title="Reservaciones" sub={`${dayLabel(res.window.from)} – ${dayLabel(res.window.to)} · OpenTable`} right={seg}>
        <Stat label="Hechas en 28 días" value={int(m.count)} note={`${change === null ? '' : `${change < 0 ? '▼' : '▲'} ${Math.abs(change)}% · `}${int(m.guests)} personas`} tone={change === null ? undefined : change < 0 ? 'down' : 'up'} />
        <Stat label="Por la web" value={int(web.count)} note={`${int(web.guests)} personas`} />
        <Stat label="Por teléfono o el equipo" value={int(phone.count + other.count)} note={`${int(phone.guests + other.guests)} personas`} />
        <Stat label="Llegaron sin reservar" value={int(walk.count)} note={`${int(walk.guests)} personas`} />
        <Stat label="Las trajeron los anuncios" value={sharePct(share)} note={`${count(share.google + share.meta, 'segura', 'seguras')}; el resto de la web no deja rastro`} />
      </Band>
      <main className="page">
        <section style={{ marginBottom: 32 }}>
          <h2 className="h2">¿De dónde vienen las {int(total)}?</h2>
          <p className="small muted" style={{ margin: '0 0 12px' }}>Cada tramo es su parte del total. GA4 solo sabe la fuente de las que pasan por el botón de dosbuhos.com ({int(seen)} de {int(web.count)} por la web).</p>
          <div className="chanbar" role="img" aria-label={parts.map(p => `${p.k}: ${p.n}`).join(', ')}>
            {parts.filter(p => p.n > 0).map(p => <div key={p.k} title={`${p.k}: ${p.n}`} style={{ flex: p.n, background: p.hatch ? `repeating-linear-gradient(135deg, #e4dfd3 0 6px, ${p.c} 6px 12px)` : p.c }} />)}
          </div>
          <div className="legend2">
            {parts.map(p => (
              <div key={p.k} className="line"><span><i className="sw" aria-hidden="true" style={{ background: p.n || !p.b ? p.c : 'transparent', border: p.n ? 0 : `1.5px solid ${p.c}` }} />{p.b ? <b>{p.k}</b> : p.k}{p.note ? <span className="small muted"> · {p.note}</span> : null}</span><span>{p.b ? <b>{p.n}</b> : p.n}</span></div>))}
          </div>
        </section>

        <div className="twocol" style={{ marginBottom: 32 }}>
          <section>
            <h2 className="h2">¿De dónde nos visitan? <small>· 28 días, GA4</small></h2>
            {geo ? <GeoMap geo={geo} /> : <div className="map" />}
            <p className="tiny muted">Círculo = visitas a dosbuhos.com desde esa ciudad; el anillo teal marca las que llegaron por anuncios. Fuera del mapa: {int(geo?.unknownSessions ?? 0)} sin ciudad o desde servidores.</p>
          </section>
          <section>
            <h2 className="h2">Ciudades</h2>
            <div className="hbar">
              {(geo?.cities ?? []).slice(0, 10).map((c: any) => (
                <div key={c.city} style={{ display: 'contents' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.city}</span>
                  <span className="track"><i style={{ width: `${(c.sessions / (geo.cities[0]?.sessions || 1)) * 100}%` }} /></span>
                  <span style={{ textAlign: 'right' }}>{int(c.sessions)}{c.reservations ? <b> · {c.reservations}✓</b> : null}</span>
                </div>))}
            </div>
            {geo && !geo.cities.length && <p className="small muted">Las ciudades aparecen después de la siguiente lectura de GA4 (cada hora).</p>}
            <p className="tiny muted">Visitas · ✓ reservaciones en línea desde esa ciudad.</p>
          </section>
        </div>

        <div className="twocol">
          <section>
            <h2 className="h2">Del botón “Reservar” a la reservación</h2>
            {steps.length ? <div className="funnel">
              {steps.map((s, i) => (
                <div key={s.event} style={{ display: 'contents' }}>
                  <span>{s.label}</span>
                  <b style={{ textAlign: 'right' }}>{int(s.count)}</b>
                  <span className="track2"><span className="bar2" style={{ width: `${top ? Math.max(1, (s.count / top) * 100) : 0}%`, background: i === steps.length - 1 ? C.google : undefined }} /></span>
                </div>))}
            </div> : <p className="small muted">Sin datos de GA4 todavía.</p>}
            {steps.length >= 3 && steps[1]!.count > 0 && <p className="small" style={{ marginTop: 12 }}>{Math.round((1 - steps[2]!.count / steps[1]!.count) * 10)} de cada 10 que abren la disponibilidad no eligen horario: ahí se pierde más gente que en ningún otro paso.</p>}
          </section>
          <section style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
            <div className="panel">
              <h2 style={{ margin: '0 0 8px' }}>Cómo terminaron las visitas</h2>
              <div className="line"><span style={{ color: 'var(--ok)' }}>✓ Llegaron</span><span><b>{int(v.completed.count)}</b> · {int(v.completed.guests)} personas</span></div>
              <div className="line"><span>Cancelaron</span><span><b>{int(v.cancelled.count)}</b>{v.cancelledPct !== null ? ` · ${Math.round(v.cancelledPct)}%` : ''}</span></div>
              <div className="line"><span style={{ color: 'var(--bad)' }}>✕ No llegaron</span><span><b>{int(v.noShow.count)}</b>{v.noShowPct !== null ? ` · ${Math.round(v.noShowPct)}%` : ''}</span></div>
              {m.medianLeadDays !== null && <p className="small muted" style={{ marginBottom: 0 }}>La mitad de la web reserva con {m.medianLeadDays} días o menos de anticipación.</p>}
            </div>
            <div className="panel">
              <h2 style={{ margin: '0 0 6px' }}>El día a día está en Pulso</h2>
              <p className="small" style={{ margin: '0 0 12px' }}>Quién viene hoy, mesas, confirmaciones y lo que falta por reservar.</p>
              <a className="btn-line" href={PULSO} target="_blank" rel="noreferrer">Abrir la semana en Pulso ↗</a>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

function GeoMap({ geo }: { geo: any }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, { scrollWheelZoom: false, attributionControl: true, zoomControl: true }).setView([20.9, -100.7], 6);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 12, attribution: 'Mapa base © Esri' }).addTo(map);
    const pts = (geo.cities as any[]).filter(c => c.lat !== null);
    const max = Math.max(1, ...pts.map(c => c.sessions));
    for (const c of pts) {
      const r = 5 + Math.sqrt(c.sessions / max) * 26;
      const paid = c.paidSearch + c.paidSocial;
      L.circleMarker([c.lat, c.lng], { radius: r, color: paid ? '#0a6f7c' : '#7a7468', weight: paid ? 3 : 1, fillColor: c.reservations ? '#00909e' : '#b88a3e', fillOpacity: 0.45 })
        .bindTooltip(`<b>${c.city}</b><br>${c.sessions} visitas · ${paid} por anuncios${c.reservations ? ` · ${c.reservations} reservaciones` : ''}`)
        .addTo(map);
    }
    const local = pts.filter(c => c.lat > 14 && c.lat < 33 && c.lng < -86 && c.lng > -118);
    if (local.length > 1) map.fitBounds(L.latLngBounds(local.map(c => [c.lat, c.lng] as [number, number])).pad(0.3), { maxZoom: 7 });
    return () => { map.remove(); };
  }, [geo]);
  return <div className="map" ref={el} role="img" aria-label="Mapa de visitas por ciudad" />;
}
