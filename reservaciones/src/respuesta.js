// How fast the team answers people who write by email, from Gmail metadata only: who wrote, to whom, when. The text is
// never read, and addresses are stored hashed (Eric, 16 Dec 2026, for a six-month review of response times).
//   leerBuzon(env, buzon, { desde, max })  read one inbox a page at a time (resume with the stored page token)
//   medir(env, { desde, hasta })           first replies to each inquiry, by month and by who answered
// An inquiry is a message from someone outside the team, not a newsletter or an automatic notice, with no earlier
// message from the same person in the 14 days before. Its reply is the first email any of our inboxes sent to that
// person within 14 days after.
import { secreto } from './chatbase.js';
import { tokenPara, direcciones } from './correo.js';
import { tokenDe, BUZON_BODEGA } from './bodega.js';

const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me', H = 3_600_000, DIA = 86_400_000, VENTANA = 14 * DIA;
const NUESTRO = /@dosbuhos\.com$/;
const AUTOMATICO = /^(no-?reply|noreply|mailer-daemon|postmaster|notifications?|notificaciones|info-?noreply|donotreply|do-not-reply|bounce|alerts?|news|newsletter|marketing|hello|support)\b|@(.*\.)?(opentable\.com|google\.com|googlemail\.com|facebookmail\.com|instagram\.com|meta\.com|zoho\.com|klaviyo\.com|stripe\.com|paypal\.com|mercadopago\.com|airbnb\.com|booking\.com|tripadvisor\.com|wix\.com|shopify\.com|apple\.com|microsoft\.com|amazon\.com|amazonses\.com|linkedin\.com|canva\.com|chatbase\.co|cloudflare\.com|github\.com|sat\.gob\.mx|bonnie\.ai|godaddy\.com|hostinger\.com|calendly\.com|zoom\.us|whatsapp\.com|wordpress\.com|squarespace\.com|mailchimp\.com|hubspot\.com|sendgrid\.net|uber\.com|rappi\.com|parrot\.rest)$/i;
const CATEGORIAS = new Set(['CATEGORY_PROMOTIONS', 'CATEGORY_SOCIAL', 'CATEGORY_UPDATES', 'CATEGORY_FORUMS', 'SPAM', 'TRASH', 'DRAFT']);

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const huella = async (correo) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`db-resp:${String(correo).trim().toLowerCase()}`))).slice(0, 24);

async function tokenBuzon(env, buzon, ahora, fetcher) {
  if (buzon === BUZON_BODEGA) { const c = await env.DB.prepare('SELECT * FROM cuentas_correo WHERE buzon=?').bind(BUZON_BODEGA).first(); if (!c?.token) throw new Error('bodega@ no está conectado'); return tokenDe(env, c, fetcher); }
  const raw = await secreto(env.GMAIL_SA_KEY); if (!raw) throw new Error('Falta GMAIL_SA_KEY');
  return tokenPara(JSON.parse(raw), buzon, ahora, fetcher);
}

/** What one message is, from its headers: ['envio', [recipients outside the team], who sent it] | ['entrada', sender] | null. */
export function clasificar(m, buzon) {
  const hs = m.payload?.headers || [], h = (n) => (hs.find((x) => x.name.toLowerCase() === n) || {}).value || '';
  const labels = new Set(m.labelIds || []), de = (direcciones(h('from'))[0] || ''), propio = (x) => x === buzon || NUESTRO.test(x) || x === BUZON_BODEGA;
  // a website form or a notice that carries the person in Reply-To
  const resp = direcciones(h('reply-to')).find((x) => !propio(x) && !AUTOMATICO.test(x));
  if (labels.has('SENT') || (propio(de) && !resp)) {
    const para = direcciones([h('to'), h('cc')].join(',')).filter((x) => !propio(x) && !AUTOMATICO.test(x));
    // who answered: the colleague's own address when the copy landed here, this inbox otherwise
    return para.length ? ['envio', para, propio(de) && de !== BUZON_BODEGA && NUESTRO.test(de) ? de : buzon] : null;
  }
  if ([...labels].some((l) => CATEGORIAS.has(l)) || h('list-unsubscribe') || /bulk|list|junk/i.test(h('precedence')) || (h('auto-submitted') && !/^no$/i.test(h('auto-submitted')))) return null;
  const quien = AUTOMATICO.test(de) || propio(de) ? resp : de;
  return quien && !propio(quien) ? ['entrada', quien] : null;
}

/** Reads one inbox, newest first, up to `max` messages per call, and stores what it finds. Call again to go on. */
export async function leerBuzon(env, buzon, { ahora = Date.now(), desde, max = 250, fetcher = fetch } = {}) {
  const db = env.DB, st = (await db.prepare('SELECT * FROM resp_lectura WHERE buzon=?').bind(buzon).first()) || { pagina: '', leidos: 0, terminado: 0 };
  if (st.terminado) return { buzon, terminado: true, leidos: st.leidos };
  const token = await tokenBuzon(env, buzon, ahora, fetcher), h = { authorization: `Bearer ${token}` };
  let pagina = st.pagina, leidos = 0, viejo = false, entradas = 0, envios = 0;
  while (leidos < max && !viejo) {
    // bodega@ (read-only access, which can search) skips the promotions, social and update tabs: its project's Gmail
    // quota per minute is small. The team inboxes (metadata access, which cannot search) are read whole.
    const q = buzon === BUZON_BODEGA ? `&q=${encodeURIComponent(`after:${Math.floor(desde / 1000)} -category:promotions -category:social -category:updates -category:forums`)}` : '';
    const r = await fetcher(`${GMAIL}/messages?maxResults=100${q}${pagina ? `&pageToken=${pagina}` : ''}`, { headers: h }), j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Gmail ${r.status}: ${j.error?.message || ''}`);
    const ids = (j.messages || []).map((x) => x.id);
    for (let i = 0; i < ids.length; i += 10) {
      // ten at a time, each retried when Gmail says to slow down: a message that cannot be read stops the page, so
      // nothing is skipped without notice (the page is read again on the next call)
      const ms = await Promise.all(ids.slice(i, i + 10).map((id) => uno(`${GMAIL}/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Reply-To&metadataHeaders=List-Unsubscribe&metadataHeaders=Precedence&metadataHeaders=Auto-Submitted`, h, fetcher)));
      const stmts = [];
      for (const m of ms) {
        if (!m || !m.internalDate) continue; const fecha = Number(m.internalDate); leidos++;
        if (fecha < desde) { viejo = true; continue; }
        const c = clasificar(m, buzon); if (!c) continue;
        if (c[0] === 'envio') for (const p of c[1]) { envios++; stmts.push(db.prepare('INSERT OR IGNORE INTO resp_envio (buzon, para, fecha) VALUES (?,?,?)').bind(c[2], await huella(p), fecha)); }
        else { entradas++; stmts.push(db.prepare('INSERT OR IGNORE INTO resp_entrada (buzon, de, fecha, dominio) VALUES (?,?,?,?)').bind(buzon, await huella(c[1]), fecha, c[1].split('@')[1] || '')); }
      }
      if (stmts.length) await db.batch(stmts);
    }
    pagina = j.nextPageToken || ''; if (!pagina) viejo = true;
    await db.prepare(`INSERT INTO resp_lectura (buzon, pagina, hasta, leidos, terminado) VALUES (?,?,?,0,0) ON CONFLICT(buzon) DO UPDATE SET pagina=excluded.pagina, error=''`).bind(buzon, pagina, desde).run();
  }
  await db.prepare(`INSERT INTO resp_lectura (buzon, pagina, hasta, leidos, terminado) VALUES (?,?,?,?,?) ON CONFLICT(buzon) DO UPDATE SET pagina=excluded.pagina,
    hasta=excluded.hasta, leidos=resp_lectura.leidos + ?, terminado=excluded.terminado`).bind(buzon, pagina, desde, leidos, viejo ? 1 : 0, leidos).run();
  return { buzon, terminado: viejo, leidos: (st.leidos || 0) + leidos, entradas, envios };
}

async function uno(u, h, fetcher) {
  for (let i = 0; ; i++) {
    const r = await fetcher(u, { headers: h }), j = await r.json().catch(() => ({}));
    if (r.ok && j.internalDate) return j;
    if (r.status === 404) return null;                                   // deleted since the list
    if (i >= 4) throw new Error(`Gmail ${r.status}: ${(j.error?.message || '').slice(0, 120)}`);
    await new Promise((ok) => setTimeout(ok, /quota|rate/i.test(j.error?.message || '') ? 15_000 : 800 * (i + 1)));
  }
}

const mediana = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
const MES = (t) => new Date(t - 6 * H).toISOString().slice(0, 7);         // San Miguel is UTC-6

/** First replies to each inquiry between `desde` and `hasta`. Only numbers come out: no address, hashed or not. */
// Inquiries are what reaches the shared inboxes; people's own inboxes are read only for the replies they send.
export const COMPARTIDOS = [BUZON_BODEGA, 'reservaciones@dosbuhos.com', 'marketing@dosbuhos.com', 'eventos@dosbuhos.com'];
export async function medir(env, { desde, hasta, ahora = Date.now(), compartidos = COMPARTIDOS }) {
  const db = env.DB, deCompartido = new Set(compartidos);
  const ent = (await db.prepare('SELECT buzon, de, fecha, dominio FROM resp_entrada WHERE fecha >= ? AND fecha < ? ORDER BY de, fecha').bind(desde - VENTANA, hasta).all()).results.filter((e) => deCompartido.has(e.buzon));
  const env_ = (await db.prepare('SELECT buzon, para, fecha FROM resp_envio WHERE fecha >= ? AND fecha < ? ORDER BY para, fecha').bind(desde - VENTANA, hasta + VENTANA).all()).results;
  const envios = new Map(); for (const e of env_) { if (!envios.has(e.para)) envios.set(e.para, []); envios.get(e.para).push(e); }
  // people who write often (suppliers, the accountants, partners) are not guests: more than 6 inquiries in the window
  const porPersona = new Map();
  const consultas = [];
  for (const e of ent) {
    const prev = porPersona.get(e.de);
    if (prev && e.fecha - prev < VENTANA) { porPersona.set(e.de, e.fecha); continue; }
    porPersona.set(e.de, e.fecha);
    if (e.fecha >= desde) consultas.push(e);
  }
  const cuantas = new Map(); for (const c of consultas) cuantas.set(c.de, (cuantas.get(c.de) || 0) + 1);
  const meses = {}, quien = {}, buzones = {}, dominios = {}; const horas = []; let frecuentes = 0;
  const fila = (o, k) => (o[k] ||= { consultas: 0, contestadas: 0, en4h: 0, en24h: 0, en72h: 0, sinRespuesta: 0, pendientes: 0, horas: [] });
  for (const c of consultas) {
    if (cuantas.get(c.de) > 6) { frecuentes++; continue; }
    dominios[c.dominio] = (dominios[c.dominio] || 0) + 1;
    const r = (envios.get(c.de) || []).find((x) => x.fecha > c.fecha && x.fecha - c.fecha <= VENTANA);
    for (const o of [fila(meses, MES(c.fecha)), fila(buzones, c.buzon), fila(meses, 'total')]) {
      o.consultas++;
      if (r) { const hr = (r.fecha - c.fecha) / H; o.contestadas++; o.horas.push(hr); if (hr <= 4) o.en4h++; if (hr <= 24) o.en24h++; if (hr <= 72) o.en72h++; }
      else if (ahora - c.fecha < VENTANA) o.pendientes++; else o.sinRespuesta++;
    }
    if (r) { quien[r.buzon] = (quien[r.buzon] || 0) + 1; horas.push((r.fecha - c.fecha) / H); }
  }
  const cerrar = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { ...v, horas: undefined, medianaH: v.horas.length ? Math.round(mediana(v.horas) * 10) / 10 : null }]));
  const top = Object.entries(dominios).sort((a, b) => b[1] - a[1]).slice(0, 25);
  return { desde, hasta, meses: cerrar(meses), buzones: cerrar(buzones), contesto: quien, frecuentes, dominios: top,
    lectura: (await db.prepare('SELECT buzon, leidos, terminado, error FROM resp_lectura').all()).results };
}
