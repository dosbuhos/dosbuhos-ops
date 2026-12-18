import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { useApi } from './api';
import { MODE_INFO, ago } from './format';
import { Band } from './shell';
import { Hoy } from './views/Hoy';
import { Campanas } from './views/Campanas';
import { Origen } from './views/Origen';
import { Informe } from './views/Informe';
import { Payments } from './views/Payments';
import { Overview } from './views/Overview';
import { Summary } from './views/Summary';
import { Capacity } from './views/Capacity';
import { Activity, Controls } from './views/Operate';
import { Experiments, Reports, Connections, AiVisibility } from './views/Data';

// Five places plus Ajustes (the gear), the same on a computer (tabs in the top bar) and a phone (bar at the bottom).
// Each page opens with the dark band holding its key numbers. Addresses from before keep working.
type Place = 'hoy' | 'campanas' | 'sugerencias' | 'reservaciones' | 'reportes' | 'ajustes';
const PLACES: { k: Place; label: string; short: string; icon: ReactNode }[] = [
  { k: 'hoy', label: 'Hoy', short: 'Hoy', icon: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></> },
  { k: 'campanas', label: 'Campañas', short: 'Campañas', icon: <><path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z" /><path d="M16 9a3 3 0 0 1 0 6" /></> },
  { k: 'sugerencias', label: 'Sugerencias', short: 'Sugerencias', icon: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.5h6c0-1.1.4-1.9 1-2.5A6 6 0 0 0 12 3z" /> },
  { k: 'reservaciones', label: 'Reservaciones', short: 'Reservas', icon: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></> },
  { k: 'reportes', label: 'Reportes', short: 'Reportes', icon: <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /> },
];
const SUBS: Partial<Record<Place, [string, string][]>> = {
  reservaciones: [['origen', 'De dónde vienen'], ['pagos', 'Pagos'], ['capacidad', 'Capacidad']],
  reportes: [['informe', 'Informe del mes'], ['tendencias', 'Tendencias'], ['reportes', 'Informes escritos'], ['experimentos', 'Experimentos']],
  ajustes: [['controles', 'Controles'], ['conexiones', 'Conexiones']],
};
const ALIAS: Record<string, [Place, string?]> = {
  overview: ['hoy'], campaigns: ['campanas'], capacity: ['reservaciones', 'capacidad'], experiments: ['reportes', 'experimentos'],
  activity: ['sugerencias'], reports: ['reportes', 'reportes'], connections: ['ajustes', 'conexiones'], controls: ['ajustes', 'controles'],
};
const TITLE: Record<Place, string> = { hoy: 'Hoy', campanas: 'Campañas', sugerencias: 'Sugerencias', reservaciones: 'Reservaciones', reportes: 'Reportes', ajustes: 'Ajustes' };

function route(): { place: Place; sub: string; rest: string } {
  const fromPath = location.pathname.replace(/^\/growth\/?/, '').replace(/\/$/, '');
  const [a = '', b = '', ...more] = (location.hash.replace(/^#/, '') || fromPath).split('/');
  const [place, sub0] = ALIAS[a] ?? [(a in TITLE ? a : 'hoy') as Place, b];
  const subs = SUBS[place];
  if (!subs) return { place, sub: '', rest: decodeURIComponent(sub0 ?? '') };
  return { place, sub: subs.find(s => s[0] === sub0)?.[0] ?? subs[0]![0], rest: decodeURIComponent(more.join('/')) };
}
const go = (h: string) => { location.hash = h; };

function App() {
  const [r, setR] = useState(route);
  const session = useApi('session', 120_000);
  const overview = useApi('overview', 90_000);
  useEffect(() => { const f = () => setR(route()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { document.documentElement.dataset.theme = 'light'; }, []);
  useEffect(() => { document.title = `${TITLE[r.place]} · Growth`; }, [r.place]);
  useEffect(() => { window.scrollTo(0, 0); }, [r.place, r.sub]);

  const s = session.data, o = overview.data;
  const demo = (s?.dataKind ?? o?.dataKind) === 'demo';
  const mode = s?.coordinator?.mode ?? o?.coordinator?.mode;
  const mi = mode ? MODE_INFO[mode] : null;
  const needsMe = (o?.alerts ?? []).filter((a: any) => a.severity !== 'info').length;
  const isAdmin = s?.user?.role === 'admin';
  const subs = SUBS[r.place];
  const reloadAll = () => { void session.reload(); void overview.reload(); };
  const seg = subs ? <div className="seg" role="tablist">{subs.map(([k, label]) => <a key={k} role="tab" href={`#${r.place}/${k}`} aria-selected={r.sub === k}>{label}</a>)}</div> : null;
  const simpleBand = (title: string, sub?: string) => <Band title={title} sub={sub}>{null}</Band>;

  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <a className="brand" href="#hoy"><img src="./favicon.svg" alt="" width="22" height="22" />Growth</a>
          <nav aria-label="Secciones">
            {PLACES.map(p => <a key={p.k} href={`#${p.k}`} aria-current={r.place === p.k ? 'page' : undefined}>{p.label}{p.k === 'hoy' && needsMe > 0 && <i className="dot" aria-label={`${needsMe} requieren atención`} />}</a>)}
          </nav>
          {demo && <span className="badge demo" title="Datos sintéticos">Demo</span>}
          {mi && !demo && mode !== 'limited_auto' && <span className={`state ${mi.cls}`} title={mi.text}>{mi.label}</span>}
          <span className="fresh">Datos de {ago(o?.lastRefresh).replace(/^hace /, 'hace ')}</span>
          <a className="gear" href="#ajustes" aria-label="Ajustes" aria-current={r.place === 'ajustes' ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
          </a>
        </div>
      </header>

      {r.place === 'hoy' && <Hoy />}
      {r.place === 'campanas' && <Campanas selected={r.rest} onSelect={ref => go(ref ? `campanas/${encodeURIComponent(ref)}` : 'campanas')} />}
      {r.place === 'sugerencias' && <>{simpleBand('Sugerencias', 'lo que se propone, lo que decidiste y lo que pasó después')}<main className="page"><Activity isAdmin={isAdmin} session={s} /></main></>}
      {r.place === 'reservaciones' && r.sub === 'origen' && <Origen seg={seg} />}
      {r.place === 'reservaciones' && r.sub !== 'origen' && <>
        <Band title="Reservaciones" right={seg}>{null}</Band>
        <main className="page">
          {r.sub === 'pagos' && <Payments />}
          {r.sub === 'capacidad' && <Capacity canEdit={s?.user?.role !== 'viewer'} />}
        </main></>}
      {r.place === 'reportes' && r.sub === 'informe' && <Informe seg={seg} month={r.rest} onMonth={m => go(`reportes/informe/${m}`)} />}
      {r.place === 'reportes' && r.sub !== 'informe' && <>
        <Band title="Reportes" right={seg}>{null}</Band>
        <main className="page">
          {r.sub === 'tendencias' && <><Summary /><Overview o={o} error={overview.error} session={s} needs={false} /></>}
          {r.sub === 'reportes' && <><Reports /><AiVisibility /></>}
          {r.sub === 'experimentos' && <Experiments />}
        </main></>}
      {r.place === 'ajustes' && <>
        <Band title="Ajustes" right={seg}>{null}</Band>
        <main className="page">
          {r.sub === 'controles' && <Controls session={s} reload={reloadAll} />}
          {r.sub === 'conexiones' && <Connections isAdmin={isAdmin} />}
        </main></>}

      <nav className="bottomnav" aria-label="Secciones">
        {PLACES.map(p => (
          <a key={p.k} href={`#${p.k}`} aria-current={r.place === p.k ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{p.icon}</svg>{p.short}
          </a>))}
      </nav>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
