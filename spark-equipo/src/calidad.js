// Quality of the contacts, for the KPI page: once a week Claude reads each rep's CRM notes for the week that just ended and
// scores how much they moved accounts forward (0-100), with two or three concrete reasons. It explains a number, it does not
// decide pay alone: it weighs 15% of the scorecard and Dirección can override it (POST /api/admin/calidad).
import { GENTE } from './calc.js';
import { sumaDias } from '../public/regla.js';

const SISTEMA = `Eres el director comercial de Bodega Dos Búhos, bodega boutique orgánica de San Miguel de Allende que vende a restaurantes, hoteles, tiendas y distribuidores en México. Revisas los contactos que un vendedor registró en el CRM durante una semana y calificas, de 0 a 100, qué tanto hicieron avanzar las cuentas.

Califica la calidad, no la cantidad (la cantidad se mide aparte):
- Sube: siguiente paso concreto con fecha y persona; citas, catas, capacitaciones o visitas a la bodega agendadas o hechas; pedidos o cotizaciones; cuentas nuevas o distribuidores prospectados; cobranza con fecha de pago; notas que dicen qué pasó y qué sigue.
- Baja: notas vacías o genéricas ("seguimiento", "sin respuesta") sin plan para destrabar; puras entregas o trámites; el mismo pendiente repetido semana tras semana; pretextos sin alternativa.
Guía: 85 o más, semana que mueve cuentas de verdad; 60 a 84, buena con huecos; 40 a 59, mucha actividad que no avanza; menos de 40, notas que no permiten saber qué pasó. Sin contactos: 0.

Entrega el resultado llamando a la herramienta calificar, una sola vez. Las razones: dos o tres, de máximo 25 palabras cada una, concretas (nombra cuentas), en español de México, de tú, sin regaños.`;

const HERRAMIENTA = { name: 'calificar', description: 'Guarda la calificación de la semana.',
  input_schema: { type: 'object', required: ['puntos', 'razones'], properties: { puntos: { type: 'integer', minimum: 0, maximum: 100 }, razones: { type: 'array', items: { type: 'string' }, maxItems: 3 } } } };

async function secreto(v) { try { return typeof v === 'string' ? v : (v && typeof v.get === 'function' ? (await v.get()) || '' : ''); } catch { return ''; } }

// Scores one week for every rep not yet scored (or for all, with rehacer). `contactos` is the model's contact list.
export async function calificaSemana(env, contactos, lunes, { rehacer = false } = {}) {
  const key = await secreto(env.ANTHROPIC_API_KEY);
  if (!key) return { skipped: 'Falta ANTHROPIC_API_KEY' };
  const dom = sumaDias(lunes, 6), out = {};
  const ya = new Set((await env.DB.prepare('SELECT persona FROM kpi_calidad WHERE semana = ?').bind(lunes).all()).results.map((r) => r.persona));
  for (const p of GENTE) {
    if (ya.has(p) && !rehacer) continue;
    const L = contactos.filter((c) => c.persona === p && c.fecha >= lunes && c.fecha <= dom)
      .map((c) => ({ fecha: c.fecha, cuenta: c.cuenta, actividad: c.actividad, medio: c.medio || undefined, resultado: c.resultado || undefined, siguiente_paso: c.siguiente_paso || undefined, proximo: c.proximo || undefined }));
    let puntos = 0, razones = ['Ningún contacto registrado en la semana.'];
    if (L.length) {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 1500, system: SISTEMA, thinking: { type: 'between_tools' }, tools: [HERRAMIENTA],
          messages: [{ role: 'user', content: `Vendedor: ${p}. Semana del ${lunes} al ${dom}. ${L.length} contactos (JSON):\n` + JSON.stringify(L.slice(0, 120)) }] }) });
      if (!r.ok) { out[p] = { error: `Claude ${r.status}` }; continue; }
      const j = await r.json(), uso = (j.content || []).find((c) => c.type === 'tool_use');
      if (!uso || !Number.isInteger(uso.input?.puntos)) { out[p] = { error: 'Claude no calificó' }; continue; }
      puntos = Math.max(0, Math.min(100, uso.input.puntos)); razones = (uso.input.razones || []).filter((x) => typeof x === 'string').slice(0, 3);
    }
    await env.DB.prepare(`INSERT INTO kpi_calidad (semana, persona, puntos, razones, contactos, creado) VALUES (?,?,?,?,?,?)
      ON CONFLICT(semana, persona) DO UPDATE SET puntos = excluded.puntos, razones = excluded.razones, contactos = excluded.contactos, creado = excluded.creado`)
      .bind(lunes, p, puntos, JSON.stringify(razones), L.length, new Date().toISOString()).run();
    out[p] = { puntos, contactos: L.length };
  }
  return out;
}
