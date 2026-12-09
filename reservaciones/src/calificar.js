// Claude reads each finished conversation and grades it the way a demanding hospitality manager would: did the guest
// get what they came for, was every fact right, did it feel like talking to a person, and does the team need to step in.
// The grades and the suggested fixes are advice only: nothing here changes Tito Alba or Bonnie.
import { secreto } from './chatbase.js';

export const TIPOS = ['no_supo', 'incorrecto', 'verificar', 'no_dio_liga', 'confuso', 'repetitivo', 'largo', 'robotico', 'idioma', 'no_escalo'];
export const RESULTADOS = ['reservo_liga', 'informado', 'a_humano', 'abandono', 'sin_respuesta', 'fuera_de_tema'];
export const QUIEN = ['huesped', 'evento', 'operador', 'proveedor', 'prensa', 'otro'];
export const PRIORIDAD = ['alta', 'media', 'baja'];
export const TEMAS = ['reservas', 'horarios', 'precios', 'vinos', 'eventos', 'restaurante', 'ubicacion', 'otro'];
// The business line a conversation belongs to: the tag the team filters the follow-up list by.
export const AREAS = ['enoturismo', 'restaurante', 'eventos', 'vino', 'mayoreo', 'club', 'operador', 'proveedor', 'prensa', 'otro'];
/** The tag from the older fields, for grades that came back without one. */
export function areaDe({ tema, quien } = {}) {
  if (quien === 'evento' || tema === 'eventos') return 'eventos';
  if (['operador', 'proveedor', 'prensa'].includes(quien)) return quien;
  if (tema === 'restaurante') return 'restaurante';
  if (tema === 'vinos') return 'vino';
  if (['reservas', 'horarios', 'precios', 'ubicacion'].includes(tema)) return 'enoturismo';
  return 'otro';
}

const SISTEMA = (datos) => `Eres el gerente de experiencia de Bodega Dos Búhos y revisas, una por una, las conversaciones que tuvieron los asistentes automáticos de la casa con huéspedes reales. Al dueño le importa una cosa: que la gente reciba buena información de forma natural, porque hoy a la gente no le gusta hablar con bots que no responden bien. Califica con exigencia, como lo haría un buen anfitrión que escucha la conversación.

Dos Búhos: viñedo y bodega orgánica en San Miguel de Allende, con restaurante, tours, catas, picnic, petanca y eventos. OpenTable es la fuente de verdad de reservas.

DATOS VIGENTES (lo que el asistente debería decir; si contradice esto, es "incorrecto"):
${datos || '(No se pudieron leer los datos vigentes. No marques "incorrecto" por precios u horarios; usa "verificar" si algo te parece dudoso.)'}

Para cada conversación entrega:
- puntaje 1 a 5: 5 = respondió todo bien, rápido y con naturalidad; 4 = bien con detalles menores; 3 = la persona recibió parte de lo que buscaba o con fricción notable; 2 = mala experiencia o dato equivocado importante; 1 = no ayudó nada o dio información que le cuesta al huésped o a la casa.
- resuelta: true si la persona obtuvo lo que vino a buscar (respuesta correcta o la liga correcta para reservar).
- resultado: reservo_liga (recibió la liga correcta para reservar), informado (preguntó y quedó respondido), a_humano (se le mandó con el equipo o pidió persona), abandono (se fue sin respuesta útil), sin_respuesta (el asistente no contestó), fuera_de_tema (spam, saludo suelto, algo ajeno).
- tema: ${TEMAS.join(', ')}.
- area (la línea de negocio, para que el equipo filtre): enoturismo (visita guiada, catas, picnic, petanca, visitar la bodega), restaurante (comer, mesa, menú del restaurante, menú degustación), eventos (bodas, eventos privados o de empresa, grupos de más de 10, cumpleaños con montaje), vino (una persona que compra vino para ella: tienda, envíos, precios de botellas, dónde encontrar nuestros vinos), mayoreo (restaurante, hotel, tienda, distribuidor o importador que quiere comprar vino para revenderlo o servirlo; cajas por volumen, precios de mayoreo), club (El Círculo, membresía), operador (agencias y operadores de tours), proveedor (alguien que vende algo a la bodega), prensa, otro.
- nombre: el nombre de la persona si aparece en la conversación (el asistente la saluda por su nombre o ella lo escribe); si no, vacío.
- quien: huesped (quiere visitar, comer, comprar), evento (boda, evento privado o de empresa, grupo grande), operador (agencia u operador de tours), proveedor (vende algo a la bodega), prensa, otro.
- pregunta: qué quería la persona, en una línea, en español.
- resumen: cómo fue, en una o dos frases.
- problemas: lista (puede ir vacía). Cada uno con tipo, cita y arreglo.
  Tipos: no_supo (no tenía la información), incorrecto (dato equivocado contra los datos vigentes), verificar (dato dudoso que no puedes confirmar), no_dio_liga (debía dar la liga de reserva y no la dio), confuso, repetitivo (repite lo mismo o no avanza), largo (respuesta excesiva para la pregunta), robotico (frío, de plantilla, no responde lo que se preguntó), idioma (contestó en otro idioma), no_escalo (debía mandar con el equipo y no lo hizo: grupos de 11 o más, bodas, quejas, cambios).
  cita: la frase exacta del asistente que muestra el problema, máximo 25 palabras.
  arreglo: el cambio concreto a sus instrucciones o a su base de conocimiento que lo evitaría, máximo 40 palabras, en español, listo para pegar. Si falta un dato que no conoces, dilo ("agregar a la base: horario de la tienda").
- seguimiento: true solo si alguien del equipo debería contactar a esta persona (preguntó algo que quedó sin resolver, quería un evento o grupo, una queja, quería reservar y algo falló) y dejó un medio de contacto o es un canal donde se le puede responder (Instagram, Messenger, WhatsApp).
- motivo: si seguimiento es true, qué hacer y qué decirle, en una frase concreta ("Mandarle el paquete de bodas y pedir fecha"). Si no, vacío.
- prioridad (solo si seguimiento es true): alta = posible venta grande o urgente (evento, boda, grupo, operador de tours, reserva que falló, queja); media = huésped con una duda sin resolver; baja = lo demás.
Marca seguimiento true siempre que el asistente falló con alguien que quería algo real (reservar, cotizar, comprar, una queja) aunque no haya dejado teléfono, si escribió por Instagram o Messenger, porque ahí se le puede responder. Un proveedor que vende algo solo es seguimiento si pidió una respuesta concreta, con prioridad baja.
Si el asistente no supo o no pudo confirmar lo que preguntaron (horario especial, si abren un día, disponibilidad, un precio), la pregunta sigue sin resolver aunque haya dado el WhatsApp, el teléfono o haya tomado sus datos: seguimiento true, con el motivo de confirmarle esa respuesta. Tomar los datos no es resolverlo.

Reglas: no inventes problemas para llenar; una conversación buena va sin problemas. Una sola palabra o un saludo sin pregunta es fuera_de_tema con puntaje 3 y sin problemas. Califica al asistente, no al huésped.

Entrega el resultado llamando a la herramienta guardar_calificaciones, una sola vez, con una calificación por conversación y el mismo "i" que recibiste. Si no pudieras usar la herramienta, responde únicamente con JSON: [{"i": 0, ...}].`;

const HERRAMIENTA = { name: 'guardar_calificaciones', description: 'Guarda la calificación de cada conversación.',
  input_schema: { type: 'object', required: ['calificaciones'], properties: { calificaciones: { type: 'array', items: { type: 'object',
    required: ['i', 'puntaje', 'resuelta', 'resultado', 'tema', 'area', 'quien', 'pregunta', 'resumen', 'problemas', 'seguimiento'],
    properties: {
      i: { type: 'integer' }, puntaje: { type: 'integer', minimum: 1, maximum: 5 }, resuelta: { type: 'boolean' },
      resultado: { type: 'string', enum: RESULTADOS }, tema: { type: 'string', enum: TEMAS }, area: { type: 'string', enum: AREAS }, nombre: { type: 'string' }, quien: { type: 'string', enum: QUIEN },
      pregunta: { type: 'string' }, resumen: { type: 'string' },
      problemas: { type: 'array', items: { type: 'object', required: ['tipo', 'cita', 'arreglo'], properties: { tipo: { type: 'string', enum: TIPOS }, cita: { type: 'string' }, arreglo: { type: 'string' } } } },
      seguimiento: { type: 'boolean' }, motivo: { type: 'string' }, prioridad: { type: 'string', enum: PRIORIDAD } } } } } } };

/** Claude's answer as a list of grades, whether it used the tool or wrote JSON. Drops anything malformed. */
export function leerCalificaciones(j) {
  const uso = (j.content || []).find((c) => c.type === 'tool_use');
  let lista = uso && Array.isArray(uso.input?.calificaciones) ? uso.input.calificaciones : null;
  if (!lista) {
    const t = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join(''), a = t.indexOf('['), b = t.lastIndexOf(']');
    try { lista = a >= 0 && b > a ? JSON.parse(t.slice(a, b + 1)) : []; } catch { lista = []; }
  }
  const corta = (s, n) => String(s || '').trim().slice(0, n);
  return lista.filter((x) => x && Number.isInteger(x.i) && Number.isInteger(x.puntaje)).map((x) => ({
    i: x.i, puntaje: Math.min(5, Math.max(1, x.puntaje)), resuelta: !!x.resuelta,
    resultado: RESULTADOS.includes(x.resultado) ? x.resultado : 'informado', tema: TEMAS.includes(x.tema) ? x.tema : 'otro',
    nombre: corta(x.nombre, 80), quien: QUIEN.includes(x.quien) ? x.quien : 'otro',
    area: AREAS.includes(x.area) ? x.area : areaDe({ tema: x.tema, quien: x.quien }),
    pregunta: corta(x.pregunta, 200), resumen: corta(x.resumen, 400),
    problemas: (Array.isArray(x.problemas) ? x.problemas : []).filter((p) => p && TIPOS.includes(p.tipo)).slice(0, 6).map((p) => ({ tipo: p.tipo, cita: corta(p.cita, 220), arreglo: corta(p.arreglo, 320) })),
    seguimiento: !!x.seguimiento, motivo: x.seguimiento ? corta(x.motivo, 240) : '', prioridad: x.seguimiento ? (PRIORIDAD.includes(x.prioridad) ? x.prioridad : 'media') : '' }));
}

/** What Claude sees of a conversation: who spoke, in order, plus the channel. */
export function paraClaude(c, i) {
  const msgs = JSON.parse(c.transcripcion || '[]');
  return `### Conversación ${i} · ${c.canal === 'telefono' ? 'llamada' : 'chat'} por ${c.fuente || 'canal desconocido'}${c.contacto ? ' · dejó contacto' : ''}\n`
    + msgs.slice(0, 60).map((m) => `${m.r === 'u' ? 'HUÉSPED' : 'ASISTENTE'}: ${m.t.slice(0, 1200)}`).join('\n');
}

/** Grades one batch. Throws with a readable reason when nothing usable came back. */
export async function calificarLote(env, lote, datos, fetcher = fetch) {
  const key = await secreto(env.ANTHROPIC_API_KEY);
  if (!key) throw new Error('Falta ANTHROPIC_API_KEY.');
  const r = await fetcher('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 6000, system: SISTEMA(datos),
      thinking: { type: 'between_tools' },                                             // this model's way of saying "no extended thinking"
      tools: [HERRAMIENTA],                                                             // a forced tool_choice is not accepted; plain JSON is read as a fallback
      messages: [{ role: 'user', content: lote.map((c, i) => paraClaude(c, i)).join('\n\n') }] }) });
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 160)}`);
  const j = await r.json(), notas = leerCalificaciones(j).filter((x) => lote[x.i]);
  if (!notas.length) throw new Error(`Claude no devolvió calificaciones (stop: ${j.stop_reason}).`);
  return notas;
}
