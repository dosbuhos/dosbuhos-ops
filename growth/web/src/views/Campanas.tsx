// Campañas: one list in a steady order (verdict, then spend), status tabs, and a card that opens on the right on a
// computer or as a sheet on a phone. The card shows the ad people read, its keywords and the searches it paid for.
import { useState } from 'react';
import { useApi } from '../api';
import { microsMoney, money, int, dayLabel, count } from '../format';
import { Band, Stat, VerdictChip, Sheet, wide } from '../shell';
import { ErrorBox, Loading } from '../components';

type Tab = 'activas' | 'pausa' | 'todas';
const veces = (x: number | null | undefined) => (x === null || x === undefined ? '—' : `${x.toFixed(1)}×`);
const kw = (t: string, m: string) => (m === 'EXACT' ? `[${t}]` : m === 'PHRASE' ? `“${t}”` : t);
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'dosbuhos.com'; } };

export function Campanas({ selected, onSelect }: { selected: string; onSelect: (ref: string) => void }) {
  const { data: t, error } = useApi('today', 120_000);
  const { data: v } = useApi('campaigns', 300_000);
  const [tab, setTab] = useState<Tab>('activas');
  if (!t) return <><Band title="Campañas">{null}</Band><main className="page">{error ? <ErrorBox error={error} /> : <Loading />}</main></>;
  const cur = t.currency ?? 'MXN';
  const all = t.campaigns as any[];
  const byProv = (p: string) => all.filter(c => c.provider === p).reduce((a, c) => a + c.spendMicros, 0);
  const st = v?.searchTerms;
  const brandShare = st && st.brand.costMinor !== null && st.other.costMinor !== null && st.brand.costMinor + st.other.costMinor > 0 ? Math.round((st.brand.costMinor / (st.brand.costMinor + st.other.costMinor)) * 100) : null;
  const seen = (v?.sources ?? []).filter((s: any) => s.group === 'Google Ads' || /Meta/.test(s.group)).reduce((a: number, s: any) => a + s.reservations, 0);
  const running = (c: any) => c.status === 'ENABLED' || c.status === 'ACTIVE';
  const list = all.filter(c => tab === 'todas' || (tab === 'pausa' ? !running(c) : running(c)));
  const nActive = all.filter(running).length;
  const sel = all.find(c => c.ref === selected) ?? null;
  const card = sel ? <CampaignCard c={sel} cur={cur} floor={t.floor} contribution={t.contributionPerReservationMinor} onClose={() => onSelect('')} /> : null;

  return (
    <>
      <Band title="Campañas" sub={`${dayLabel(t.window.from)} – ${dayLabel(t.window.to)}, 28 días`}>
        <Stat label="Gasto en Google" value={microsMoney(byProv('google_ads'), cur)} note={count(all.filter(c => c.provider === 'google_ads').length, 'campaña', 'campañas')} />
        <Stat label="Gasto en Meta" value={microsMoney(byProv('meta_ads'), cur)} note={count(all.filter(c => c.provider === 'meta_ads').length, 'campaña', 'campañas')} />
        <Stat label="Reservaciones que se les ven" value={int(seen)} note="en línea, por la página de reservar" />
        <Stat label="Búsquedas con nuestro nombre" value={brandShare === null ? '—' : `${brandShare}% del gasto`} note={st ? `traen ${st.brand.reservations} de ${st.brand.reservations + st.other.reservations} reservaciones de búsqueda` : undefined} />
      </Band>
      <main className="page">
        {error && <ErrorBox error={error} stale />}
        <div className="split">
          <div className="main">
            <div className="chips" role="tablist">
              {([['activas', `Activas ${nActive}`], ['pausa', `En pausa ${all.length - nActive}`], ['todas', `Todas ${all.length}`]] as [Tab, string][]).map(([k, l]) =>
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
            </div>
            <div className="rowlist">
              <div className="crow head" aria-hidden="true"><span>Veredicto</span><span>Campaña</span><span className="num">Gasto</span><span className="num">Reserv.</span><span className="num">Costo c/u</span><span className="num">Deja</span></div>
              {list.map(c => (
                <button key={c.ref} className="crow" aria-current={c.ref === selected} onClick={() => onSelect(c.ref === selected ? '' : c.ref)}>
                  <VerdictChip k={running(c) ? c.verdict.key : 'pausada'} />
                  <span className="nm"><b>{c.name}</b><span>{c.provider === 'meta_ads' ? 'Meta' : 'Google'}{c.budgetMicros ? ` · ${microsMoney(c.budgetMicros, cur)}/día` : ''}{c.endDate ? ` · termina el ${dayLabel(c.endDate)}` : ''}</span></span>
                  <span className="num">{microsMoney(c.spendMicros, cur)}</span>
                  <span className="num">{c.reservations ?? '—'}</span>
                  <span className="num">{c.costPerReservationMinor ? money(c.costPerReservationMinor, cur) : '—'}</span>
                  <span className="num"><b>{veces(c.verdict.contributionReturn)}</b></span>
                  <span className="mob">{microsMoney(c.spendMicros, cur)} · {c.reservations ?? 0} reservaciones{c.verdict.contributionReturn !== null ? ` · deja ${veces(c.verdict.contributionReturn)}` : ''}</span>
                </button>))}
              {!list.length && <p className="small muted">No hay campañas aquí.</p>}
            </div>
            <p className="small muted">“Deja” = lo que dejan sus reservaciones después de costos{t.contributionPerReservationMinor ? ` (${money(t.contributionPerReservationMinor, cur)} cada una)` : ''} entre lo que costó. El mínimo para seguir es {t.floor}×. <a href="#ajustes/controles">Cambiar en Ajustes</a></p>
          </div>
          {sel && wide() && <aside className="side panel">{card}</aside>}
        </div>
      </main>
      {sel && !wide() && <Sheet label={sel.name} onClose={() => onSelect('')}>{card}</Sheet>}
    </>
  );
}

function CampaignCard({ c, cur, onClose }: { c: any; cur: string; floor: number; contribution: number | null; onClose: () => void }) {
  const { data: d, error } = useApi(`campaign-detail?ref=${encodeURIComponent(c.ref)}`);
  const ad = d?.ads?.find((a: any) => a.status === 'ENABLED' && a.headlines?.length) ?? d?.ads?.find((a: any) => a.headlines?.length) ?? null;
  const google = c.provider === 'google_ads';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="small muted">{google ? 'Google' : 'Meta'} · {c.status === 'ENABLED' || c.status === 'ACTIVE' ? 'activa' : 'en pausa'}{c.budgetMicros ? ` · ${microsMoney(c.budgetMicros, cur)} al día` : ''}{c.endDate ? ` · hasta el ${dayLabel(c.endDate)}` : ''}</div>
          <h2 style={{ margin: '2px 0 0' }}>{c.name}</h2>
        </div>
        <button className="closebtn" aria-label="Cerrar" onClick={onClose}>✕</button>
      </div>
      <div><VerdictChip k={c.verdict.key} /> <span className="small">{c.verdict.reason}</span></div>
      <div className="kvs">
        <div><div className="l">Gasto, 28 días</div><div className="v">{microsMoney(c.spendMicros, cur)}</div></div>
        <div><div className="l">Clics</div><div className="v">{int(c.clicks)}</div><div className="n">{c.clicks ? `${microsMoney(c.spendMicros / c.clicks, cur)} por clic` : ''}</div></div>
        <div><div className="l">Abrieron OpenTable</div><div className="v">{c.openedAvailability ?? '—'}</div></div>
        <div><div className="l">Reservaciones en línea</div><div className="v">{c.reservations ?? '—'}</div><div className="n">{c.costPerReservationMinor ? `${money(c.costPerReservationMinor, cur)} cada una` : ''}</div></div>
      </div>

      <section>
        <h3 className="h2" style={{ fontSize: 16 }}>Así se ve el anuncio</h3>
        {google && ad && (
          <div className="serp" aria-label="Vista del anuncio en Google">
            <div className="sp"><b>Patrocinado</b></div>
            <div className="url">{host(ad.finalUrl)}{ad.path1 ? ` › ${ad.path1}` : ''}{ad.path2 ? ` › ${ad.path2}` : ''}</div>
            <div className="ttl">{ad.headlines.slice(0, 3).join(' | ')}</div>
            <div className="dsc">{ad.descriptions.slice(0, 2).join(' ')}</div>
          </div>)}
        {google && ad && (
          <details style={{ marginTop: 8 }}>
            <summary className="small" style={{ cursor: 'pointer', minHeight: 32 }}>Los {ad.headlines.length} títulos y {ad.descriptions.length} descripciones que Google combina</summary>
            <ol className="small" style={{ paddingLeft: 20 }}>{ad.headlines.map((h: string, i: number) => <li key={i}>{h}</li>)}</ol>
            <ul className="small" style={{ paddingLeft: 20 }}>{ad.descriptions.map((h: string, i: number) => <li key={i}>{h}</li>)}</ul>
          </details>)}
        {google && !ad && <p className="small muted">{d ? 'El texto de los anuncios llega con el script de Google Ads actualizado (Ajustes → Conexiones).' : error ? error : 'Cargando…'}</p>}
        {!google && <p className="small muted">Los anuncios de Meta (foto o video) se ven en Ads Manager. <a href="https://adsmanager.facebook.com/adsmanager/manage/ads" target="_blank" rel="noreferrer">Abrir Ads Manager ↗</a></p>}
      </section>

      {google && (d?.keywords?.length ?? 0) > 0 && (
        <section>
          <h3 className="h2" style={{ fontSize: 16 }}>Palabras clave <small>· {d.keywords.length}</small></h3>
          {d.keywords.slice(0, 12).map((k: any, i: number) => (
            <div key={i} className="line"><span>{kw(k.text, k.matchType)}{k.status !== 'ENABLED' ? <span className="pill comp">en pausa</span> : null}</span><span>{int(k.clicks)} clics · {microsMoney(k.costMicros, cur)}</span></div>))}
          <p className="tiny muted">[exacta] · “frase” · amplia. Números de los últimos 28 días.</p>
        </section>)}

      {google && (d?.terms?.length ?? 0) > 0 && (
        <section>
          <h3 className="h2" style={{ fontSize: 16 }}>Búsquedas que pagamos</h3>
          {d.terms.slice(0, 8).map((t: any, i: number) => (
            <div key={i} className="line"><span>{t.query}{t.brand && <span className="pill mk">marca</span>}</span><span>{t.costMicros !== null ? microsMoney(t.costMicros, cur) : '—'}{t.reservations ? ` · ${t.reservations} reserv.` : ''}</span></div>))}
        </section>)}

      <a className="btn-line" href={google ? `https://ads.google.com/aw/campaigns?campaignId=${d?.externalId ?? ''}` : 'https://adsmanager.facebook.com/adsmanager/manage/campaigns'} target="_blank" rel="noreferrer">Abrir en {google ? 'Google Ads' : 'Meta'} ↗</a>
    </div>
  );
}
