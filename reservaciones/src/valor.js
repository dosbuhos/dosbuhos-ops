// What each follow-up could be worth: the online channel's pipeline in pesos. Claude estimates every open conversation
// from what the person asked for and our own prices (below, plus the restaurant's real spend per guest from Parrot);
// anyone on the team can raise or lower it, and then the estimator leaves it alone. A value is an order of magnitude to
// rank and total the pipeline, not a quote.
import { secreto } from './chatbase.js';
import { comensalesSql } from './comensales.js';

const DIA = 86_400_000, LOTE = 20, POR_CORRIDA = 60;

// Our price sheet for the estimator (MXN, IVA included). Kept here so anyone can correct it in one place.
export const PRECIOS = `Precios de Dos Búhos (MXN, IVA incluido):
- Visita guiada + degustación de 4 vinos: $700 por adulto, $150 por niño. Degustación de 4 vinos sin visita: $450.
- Picnic: $850 por persona. Tarde de petanca y espumoso: $400 por persona. Menú degustación de 5 tiempos con maridaje: $1,950 ($1,250 sin maridaje).
- Restaurante a la carta: gasto promedio por comensal {comensal}.
- Eventos privados (bodas, empresas, cumpleaños con montaje): mínimo de consumo $30,000 antes de servicio e IVA por hasta 3 horas; una boda o evento completo con menú, barra libre y espacio suele quedar entre $1,200 y $1,800 por invitado, más 15% de servicio. Grupos de 10 a 30 con visita y comida: $1,000 a $1,500 por persona.
- Operadores y agencias: cada grupo vale como visitas o comidas por persona; si es una alianza sin grupo concreto, valor de un primer grupo típico (10 personas de visita).
- Vino para una persona: botella $350 a $650 en tienda; una caja de 12 ≈ $5,500.
- Vino mayoreo (restaurante, hotel, tienda, distribuidor): un primer pedido típico es de 3 a 10 cajas a precio de mayoreo, unos $4,000 por caja.
- Club de vino (El Círculo): unos $9,000 al año por socio.`;

const SISTEMA = `Eres el analista comercial de Dos Búhos, una bodega con restaurante, visitas y eventos en San Miguel de Allende.
Para cada conversación, estima cuánto dinero representaría si se cierra: el monto total en pesos que pagaría el cliente.
${'{precios}'}

Reglas:
- Usa la cantidad de personas, cajas o botellas que dice la conversación. Si no la dice, usa lo típico de ese tipo de pedido y dilo en la base.
- Si es una duda sin compra posible (horarios, ubicación, una queja ya resuelta), alguien que nos quiere vender algo, prensa o spam: valor 0.
- Redondea: a $50 para montos menores a $5,000, a $500 hasta $50,000 y a $1,000 arriba de eso.
- base: cómo lo calculaste, corto y claro, por ejemplo "200 invitados × $1,500" o "Mesa de 12 × gasto promedio $650" o "Sin compra: pregunta de horarios".`;

const HERRAMIENTA = { name: 'valores', description: 'El valor estimado de cada conversación.', input_schema: { type: 'object', required: ['valores'], properties: {
  valores: { type: 'array', items: { type: 'object', required: ['i', 'valor', 'base'], properties: { i: { type: 'integer' }, valor: { type: 'integer' }, base: { type: 'string' } } } } } } };

/** The restaurant's real average spend per guest over the last 90 days (Parrot), for the price sheet. */
async function gastoComensal(env, ahora) {
  if (!env.GROWTH) return null;
  const desde = new Date(ahora - 90 * DIA - 6 * 3_600_000).toISOString().slice(0, 10);
  const r = await env.GROWTH.prepare(`SELECT SUM(${comensalesSql()}) AS c, SUM(total_minor) AS t FROM pos_orders WHERE status='FINISHED' AND order_type='DINE_IN' AND customers > 0 AND local_date >= ?`)
    .bind(desde).first().catch(() => null);
  return r?.c ? Math.round(r.t / r.c / 100 / 10) * 10 : null;
}
export const conPrecios = (comensal) => SISTEMA.replace('{precios}', PRECIOS.replace('{comensal}', comensal ? `$${comensal.toLocaleString('en-US')}` : 'unos $650'));

/** Reads Claude's answer; only whole, non-negative pesos and a short basis get through. */
export function leerValores(json, n) {
  const uso = (json.content || []).find((b) => b.type === 'tool_use' && b.name === 'valores');
  return (uso?.input?.valores || []).filter((x) => Number.isInteger(x.i) && x.i >= 0 && x.i < n && Number.isFinite(x.valor))
    .map((x) => ({ i: x.i, valor: Math.max(0, Math.min(50_000_000, Math.round(x.valor))), base: String(x.base || '').trim().slice(0, 140) }));
}

/** Estimates the open (and recently closed) follow-ups that have no value yet. */
export async function estimarValores(env, ahora, { fetcher = fetch, max = POR_CORRIDA } = {}) {
  const db = env.DB;
  const cola = (await db.prepare(`SELECT id, area, nombre, quien, pregunta, resumen, motivo, nota FROM conversaciones
      WHERE valor IS NULL AND valor_fijo = 0 AND valor_intentos < 3 AND creada >= ? AND (seguimiento = 1 OR estado <> '') AND (calificada IS NOT NULL OR canal = 'manual')
      ORDER BY actualizada DESC LIMIT ?`).bind(ahora - 120 * DIA, max).all()).results || [];
  if (!cola.length) return { estimadas: 0 };
  const key = await secreto(env.ANTHROPIC_API_KEY);
  if (!key) return { estimadas: 0, error: 'Falta ANTHROPIC_API_KEY.' };
  const sistema = conPrecios(await gastoComensal(env, ahora));
  let estimadas = 0, error = '';
  for (let k = 0; k < cola.length; k += LOTE) {
    const lote = cola.slice(k, k + LOTE);
    const texto = lote.map((c, i) => `#${i} · tema ${c.area || 'otro'} · ${c.quien || ''}\nQuiere: ${c.pregunta}\n${c.resumen}${c.motivo ? `\nQué hacer: ${c.motivo}` : ''}${c.nota ? `\nNota del equipo: ${c.nota}` : ''}`).join('\n\n');
    try {
      const r = await fetcher('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 8000, system: sistema, thinking: { type: 'between_tools' }, tools: [HERRAMIENTA], messages: [{ role: 'user', content: `${texto}\n\nEntrega el valor de cada conversación con la herramienta valores.` }] }) });
      if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 160)}`);
      const vs = leerValores(await r.json(), lote.length);
      if (vs.length) await db.batch(vs.map((v) => db.prepare('UPDATE conversaciones SET valor=?, valor_base=? WHERE id=? AND valor_fijo=0').bind(v.valor, v.base, lote[v.i].id)));
      estimadas += vs.length;
      const sin = lote.filter((_, i) => !vs.some((v) => v.i === i));
      if (sin.length) await db.batch(sin.map((c) => db.prepare('UPDATE conversaciones SET valor_intentos = valor_intentos + 1 WHERE id=?').bind(c.id)));
    } catch (e) {
      error = String(e.message || e).slice(0, 200);
      await db.batch(lote.map((c) => db.prepare('UPDATE conversaciones SET valor_intentos = valor_intentos + 1 WHERE id=?').bind(c.id)));
    }
  }
  return { estimadas, ...(error ? { error } : {}) };
}

/** A person's value wins over the estimate from then on. */
export async function fijarValor(env, id, valor, quien) {
  const v = Math.round(Number(valor));
  if (!Number.isFinite(v) || v < 0 || v > 50_000_000) return false;
  return (await env.DB.prepare('UPDATE conversaciones SET valor=?, valor_fijo=1, valor_base=? WHERE id=?').bind(v, `Puesto por ${String(quien || 'el equipo').slice(0, 60)}`, id).run()).meta.changes > 0;
}
