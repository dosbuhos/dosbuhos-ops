// Calls to Claude. This model takes no forced tool_choice (see reservaciones/), so the one tool is offered and plain JSON is read as a fallback.
import { secreto } from './comun.js';
export async function pide(env, { system, content, tools, max_tokens = 3000, tope = 90_000 }) {
  const key = await secreto(env.ANTHROPIC_API_KEY); if (!key) throw new Error('Falta ANTHROPIC_API_KEY.');
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: AbortSignal.timeout(tope),
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens, system, thinking: { type: 'between_tools' }, tools, messages: [{ role: 'user', content }] }) });
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
export function herramienta(j, nombre) {
  const u = (j.content || []).find((x) => x.type === 'tool_use' && (!nombre || x.name === nombre)); if (u) return u.input;
  const t = (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join(''), m = t.match(/\{[\s\S]*\}/);
  try { return m ? JSON.parse(m[0]) : null; } catch { return null; }
}
export const texto = (j) => (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('\n');
