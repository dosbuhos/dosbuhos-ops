// Tito Alba's conversations from Chatbase (API v2). Only the export endpoint returns every source (widget, Instagram,
// Messenger, WhatsApp); the list endpoints return API-created conversations only, so this reads the export.
// Read-only but for preguntarTito, which asks Tito a question from the team (an API conversation the sync leaves out).

const BASE = 'https://www.chatbase.co/api/v2';
/** Test and preview chats (dashboard and API): not guests. */
const NO_HUESPED = new Set(['Playground', 'Action preview', 'Qna preview', 'API']);   // API = our own tests; Tito has no API-facing guests

export async function secreto(v) { try { return typeof v === 'string' ? v : (v && typeof v.get === 'function' ? (await v.get()) || '' : ''); } catch { return ''; } }

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const TEL = /(?:\+?\d[\d\s().-]{8,}\d)/;

/** The winery's own lines: never a guest's contact, even when a guest pastes one back. */
const NUESTROS = new Set(['4151247583', '4151390978', '4151297583']);
/** An email, or a phone that is not one of ours, from a piece of text. */
export function deContacto(t) {
  const e = String(t).match(EMAIL); if (e) return e[0];
  for (const m of String(t).matchAll(new RegExp(TEL, 'g'))) { const d = m[0].replace(/\D/g, ''); if (d.length >= 10 && !NUESTROS.has(d.slice(-10))) return m[0].trim(); }
  return '';
}

/** One exported conversation as this app stores it, or null when it is not a guest's (dashboard tests, empty). */
export function normalizar(c) {
  if (!c || !c.id || NO_HUESPED.has(c.source)) return null;
  const msgs = [];
  let contacto = '';
  for (const m of c.messages || []) {
    const texto = (m.parts || []).filter((p) => p.type === 'text').map((p) => p.text).join('\n').trim();
    // The lead form's answer comes back as a tool result; a guest can also just type an email or phone.
    // Only the lead form's own result counts: other tools (knowledge lookups) return the winery's numbers, not the guest's.
    for (const p of m.parts || []) if (p.type === 'tool-result' && !contacto && /lead|contact|collect/i.test(p.toolName || '')) contacto = deContacto(JSON.stringify(p.input ?? p.output ?? ''));
    if (m.role === 'user' && texto && !contacto) contacto = deContacto(texto);
    if (!texto) continue;
    msgs.push({ r: m.role === 'user' ? 'u' : 'b', t: texto.slice(0, 2000), ...(m.role !== 'user' && m.metadata?.score != null ? { s: Math.round(m.metadata.score * 100) / 100 } : {}) });
  }
  const mensajes = msgs.filter((m) => m.r === 'u').length;
  if (!mensajes) return null;
  const creada = Number(c.createdAt) * 1000, actualizada = Number(c.updatedAt || c.createdAt) * 1000;
  return { id: `cb:${c.id}`, canal: 'chat', fuente: c.source || '', creada, actualizada, pais: c.country || '', mensajes,
    transcripcion: JSON.stringify(msgs), contacto: contacto.slice(0, 80), firma: `${actualizada}|${msgs.length}` };
}

/** Conversations created since `desde` (YYYY-MM-DD), every page, normalized. */
export async function leerChats(env, desde, { fetcher = fetch, maxPaginas = 15 } = {}) {
  const key = await secreto(env.CHATBASE_API_KEY), agente = env.CHATBASE_AGENT_ID;
  if (!key || !agente) return { ok: false, error: !key ? 'Falta CHATBASE_API_KEY en el Secrets Store.' : 'Falta CHATBASE_AGENT_ID.' };
  const out = [];
  let cursor = null, paginas = 0;
  do {
    const q = new URLSearchParams({ limit: '20', include: 'messages', startDate: desde });
    if (cursor) q.set('cursor', cursor);
    const r = await fetcher(`${BASE}/agents/${encodeURIComponent(agente)}/conversations/export?${q}`, { headers: { authorization: `Bearer ${key}`, accept: 'application/json' } });
    if (!r.ok) {
      const t = (await r.text().catch(() => '')).slice(0, 160);
      return { ok: false, error: r.status === 401 || r.status === 403 ? `Chatbase rechazó la clave (${r.status}). Revisa CHATBASE_API_KEY y que el plan incluya API.` : `Chatbase respondió ${r.status}: ${t}`, conversaciones: out };
    }
    const j = await r.json();
    for (const c of j.data || []) { const n = normalizar(c); if (n) out.push(n); }
    cursor = j.pagination?.hasMore ? j.pagination.cursor : null;
  } while (cursor && ++paginas < maxPaginas);
  return { ok: true, conversaciones: out, completo: !cursor };
}

/** The bot's own instructions: today they carry the current prices, hours and booking rules, so grading checks against them. */
export async function instruccionesTito(env, fetcher = fetch) {
  const key = await secreto(env.CHATBASE_API_KEY), agente = env.CHATBASE_AGENT_ID;
  if (!key || !agente) return '';
  try {
    const r = await fetcher(`${BASE}/agents/${encodeURIComponent(agente)}`, { headers: { authorization: `Bearer ${key}`, accept: 'application/json' } });
    if (!r.ok) return '';
    const j = await r.json();
    return String(j.instructions || j.data?.instructions || '').slice(0, 14000);
  } catch { return ''; }
}

/**
 * Asks Tito, as the team, what he knows for a guest's question. His answer comes from his own knowledge in Chatbase
 * (menus, prices, hours, policies, links), the one place it is kept up to date, so Pulso's drafts say what he says.
 * It is a conversation from the API, which the sync leaves out as not a guest. '' when it cannot.
 */
export async function preguntarTito(env, mensaje, fetcher = fetch) {
  const key = await secreto(env.CHATBASE_API_KEY), agente = env.CHATBASE_AGENT_ID;
  if (!key || !agente) return '';
  try {
    const r = await fetcher(`${BASE}/agents/${encodeURIComponent(agente)}/chat`, { method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ message: String(mensaje).slice(0, 4000), stream: false, userId: 'pulso-borradores' }) });
    if (!r.ok) return '';
    const j = await r.json(), d = j.data || j;
    const t = Array.isArray(d.parts) ? d.parts.filter((x) => x && x.type === 'text').map((x) => x.text).join('\n') : String(d.text || d.content || '');
    return t.trim().slice(0, 6000);
  } catch { return ''; }
}
