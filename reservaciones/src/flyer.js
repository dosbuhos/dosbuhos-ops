// Flyers (Eric, 19 Dec 2026): Pulso makes a program's flyer the way the January ads were made in chat, so the team
// gets the same work and not generic images. The knowledge is lechuza/PLAYBOOK.md and the graded examples in
// lechuza/lotes (generated into src/lechuza-saber.js), plus the Lechuza guide in src/lechuza.js.
//   1. nuevo     Claude (Opus 5.5 at xhigh effort; Eric: "whatever we have in this chat has been working") reads the
//                program, finds the one idea, writes the headline, the copy and the exact image prompt
//   2. imagen    OpenAI's image model (gpt-image-2.6-sunburst) makes the picture; a real estate photo is edited instead
//                when the direction asks for one (Enfoque 2)
//   3. maquetar  Claude looks at the picture: fixes it once if it is wrong (an exact "change only X" edit), and places
//                the type, the closing block and the logo where the picture leaves room
//   4. revisar   the app draws the flyer with the Lechuza fonts and sends it back; Claude checks it like the playbook's
//                section 6 and corrects the layout (up to two rounds)
//   cambiar      the team asks for a change in plain Spanish; Claude turns it into an image edit or a layout change
//   guardar      the team's own edits to the words; aprobar: Eric or Diana grade it, and the next flyers read the grades
// Each long step answers as a stream of JSON lines ({etapa}, {latido}, then {fin: true, ...}) so a phone keeps the
// connection while Claude thinks and the picture is made.
import { GUIA, MEDIDAS, CHATGPT, FOTOS } from './lechuza.js';
import { PLAYBOOK, EJEMPLOS, PROMPTS_MUESTRA, EDICION_MUESTRA } from './lechuza-saber.js';
import { fichaFlyer } from './programas.js';
import { secreto } from './chatbase.js';
import { CAMPOS, guardarDatos, pedidoDatos } from './flyer-datos.js';

// Opus 5.5 on every step. At xhigh everywhere a flyer took 12 to 14 minutes (20 Dec 2026: idea and picture 6½, the
// layout alone 7), and Eric: "14 minutes seems like it's too long". So the idea and the layout think at high and the
// last check and a change at medium; the detail comes from the playbook and the recipe check (faltaReceta), not from
// unbounded thinking. FLYER_EFFORT_IDEA / FLYER_EFFORT can raise them again (max once thought 10.5 min and wrote nothing).
export const MODELO = 'claude-opus-5-5', ESFUERZO = 'high', ESFUERZO_IDEA = 'high', ESFUERZO_REVISION = 'medium', IMAGEN = 'gpt-image-2.6-sunburst', TAM = '1088x1360';
export const W = 1080, H = 1350;
const PARTE = 900_000;                                 // base64 characters per row (D1 rows stay under 2 MB)
const BASE_FOTOS = 'https://hola.dosbuhos.com';
export const FUENTES = ['bodoni', 'bodoni-italica', 'bodoni-grabado', 'archivo-cartel', 'archivo-datos', 'archivo-texto', 'caveat'];
export const CIERRE = 'DOSBUHOS.COM · WHATSAPP 415 124 7583 · @VINEDODOSBUHOS';
// the sheet of the fifteen January ads Claude is shown as the bar, in its order
const HOJA = 'fila 1: ¿Le salió el niño? (rosca y nuestro pet-nat), LA CATA DE LAS 11 (dos flautas son el 11), Jueves de huerta (lámina de hierbas), PODA de invierno (grabado), Partes iguales (Negroni en tres capas); fila 2: Cuatro vinos, cuatro luces (la capilla de noche), CINCO KILÓMETROS y chilaquiles (figuritas sobre un tronco de vid), Noche de búhos (constelación), Sin etiqueta (copa con los ojos vendados), Póngale nombre (etiqueta escrita a lápiz); fila 3: ANTES DE SER VINO (sellado en la barrica), TODO UVA. Nada de alcohol. (la sombra es un racimo), Doce lugares (plano a lápiz con caja de datos), A cuatro manos (dos mandiles, un gancho), Escriba el año (cuaderno con propósitos a lápiz)';

const DIBUJO = `CÓMO SE DIBUJA EL FLYER EN LA APP (tú das la maqueta; la app la dibuja con las fuentes Lechuza)
- Lienzo de 1080 × 1350 px. La imagen del modelo (1088 × 1360) lo llena entera: sus px × 0.993 son px del lienzo.
- Coordenadas en px del lienzo desde arriba a la izquierda. En los textos, "y" es la línea base de la PRIMERA línea (no el tope). Margen de 84 px por lado.
- "subir": cuántos px sube la imagen (0 a 220) cuando el bloque de abajo no cabe; la app rellena abajo con la misma superficie de la imagen en espejo. Sirve con muro, papel, madera o piedra lisos abajo; nunca si abajo hay objetos.
- "elementos" se dibujan en ese orden:
  · texto: {id, nombre, tipo:"texto", texto, x, y, tam, fuente, color, alinear: izq|centro|der, ancho (px máximos: el texto se parte en líneas a ese ancho; el titular se achica para caber), interlinea (× tam), espaciado (tracking en em: 0.12 a 0.16 en mayúsculas chicas), mayusculas, mezcla: normal|multiply, opacidad}. En el texto, *palabra* va en itálica (bodoni pasa a bodoni-italica) y \\n parte la línea.
  · mano: {id, nombre, tipo:"mano", texto, x, y, tam (34 a 48), rot (grados, -3 a 3), color (grafito #3e3c3e), interlinea}: lápiz (Caveat) multiplicado sobre el papel, para escribir sobre una etiqueta o una página en blanco.
  · logo: {id:"logo", tipo:"logo", x, y, ancho (100 a 170), color: negro|blanco, ancla: izq-arriba|der-arriba|izq-abajo|der-abajo|centro-abajo}.
  · linea: {id, tipo:"linea", x, y, x2, y2, grosor, color, mezcla} y caja: {id, tipo:"caja", x, y, w, h, grosor, color, relleno ("" o color), mezcla}: para dispositivos como la caja de datos de un plano.
- Fuentes: bodoni (Bodoni Moda recta: titulares y precio), bodoni-italica, bodoni-grabado (itálica negra, voz Grabado), archivo-cartel (Archivo extracondensada negra, voz Cartel), archivo-datos (Archivo seminegra: datos, fechas, cierre), archivo-texto (Archivo regular), caveat (lápiz).
- Anchos aproximados por letra, para no chocar: bodoni 0.47 × tam (itálica 0.42), archivo-cartel en mayúsculas 0.43 × tam, archivo-datos en mayúsculas con espaciado 0.14 = 0.80 × tam, caveat 0.38 × tam.
- Ids fijos de lo que el equipo puede editar: titular, subtitulo, datos, precio, precio_nota, cierre; logo. Los demás (mano1, caja1, linea1…) libres. "nombre" es cómo ve el equipo ese campo ("Titular", "Fecha y hora", "Escrito en la etiqueta").
- Siempre: el cierre (${CIERRE} · EVITE EL EXCESO; sin EVITE EL EXCESO solo si no se sirve nada de alcohol) y el logo. El precio como "$3,200" en bodoni, su nota ("POR PERSONA · 12 LUGARES") en archivo-datos.`;

const SISTEMA = `Eres el director de arte de Bodega Dos Búhos. Haces sus flyers con el sistema Lechuza exactamente como se hicieron los quince anuncios de enero de 2027 que Eric calificó como listos para producción ("just brilliant"). La vara: que salgan bien a la primera.
En esta app: tú escribes la idea, el titular, el subtítulo y el prompt; el modelo de imagen de OpenAI (gpt-image-2.6-sunburst, por API, cada pedido es nuevo y sin chat) hace la imagen; tú la ves y das la maqueta del texto (la app la dibuja con las fuentes Lechuza); luego ves el flyer terminado y lo corriges. Nadie del equipo escribe prompts: cuando piden un cambio, tú lo traduces.
Todo lo que el equipo lee va en español. Los prompts de imagen, en inglés.

=== PLAYBOOK (lechuza/PLAYBOOK.md) ===
${PLAYBOOK}

=== LOS ANUNCIOS DE ENERO Y SUS CALIFICACIONES (lechuza/lotes/README.md) ===
${EJEMPLOS}

=== GUÍA LECHUZA (Pulso) ===
${GUIA}

${MEDIDAS}

${CHATGPT}

FOTOS REALES DE LA FINCA (Enfoque 2: el modelo edita la foto; usa la clave en "foto"):
${FOTOS.map((f) => `- ${f.k}: ${f.es} (${f.tiempo || 'todo el año'})`).join('\n')}

=== TRES PROMPTS QUE SALIERON BIEN A LA PRIMERA (el nivel de detalle a igualar) ===
${Object.entries(PROMPTS_MUESTRA).map(([k, v]) => `--- ${k} ---\n${v}`).join('\n\n')}

=== UN PROMPT Y LA EDICIÓN QUE LO ARREGLÓ (el modelo de "change only X") ===
${EDICION_MUESTRA}

${DIBUJO}`;

// ---- the tools Claude answers with ----
const ELEMENTO = { type: 'object', additionalProperties: true, required: ['id', 'tipo', 'x', 'y'], properties: {
  id: { type: 'string' }, nombre: { type: 'string' }, tipo: { type: 'string', enum: ['texto', 'mano', 'logo', 'linea', 'caja'] }, texto: { type: 'string' },
  x: { type: 'number' }, y: { type: 'number' }, x2: { type: 'number' }, y2: { type: 'number' }, w: { type: 'number' }, h: { type: 'number' },
  tam: { type: 'number' }, fuente: { type: 'string', enum: FUENTES }, color: { type: 'string' }, relleno: { type: 'string' },
  alinear: { type: 'string', enum: ['izq', 'centro', 'der'] }, ancho: { type: 'number' }, interlinea: { type: 'number' }, espaciado: { type: 'number' },
  mayusculas: { type: 'boolean' }, mezcla: { type: 'string', enum: ['normal', 'multiply'] }, opacidad: { type: 'number' }, rot: { type: 'number' },
  grosor: { type: 'number' }, ancla: { type: 'string', enum: ['izq-arriba', 'der-arriba', 'izq-abajo', 'der-abajo', 'centro-abajo'] } } };
const LISTA = { type: 'array', items: ELEMENTO, description: 'Todos los elementos del flyer, en el orden en que se dibujan.' };
export const T_DIRECCION = { name: 'direccion', description: 'La dirección del flyer: la idea, el texto y el prompt de la imagen.', input_schema: { type: 'object', required: ['notas', 'idea', 'truco', 'voz', 'titular', 'subtitulo', 'datos', 'precio', 'precio_nota', 'alcohol', 'prompt'], properties: {
  notas: { type: 'string', description: 'Para el equipo, en español: la idea y por qué funciona, en dos o tres frases.' },
  idea: { type: 'string', description: 'La idea en una frase.' },
  truco: { type: 'string', description: 'El truco de la bolsa de Lechuza.' },
  voz: { type: 'string', enum: ['editorial', 'cartel', 'grabado'] },
  foto: { type: 'string', description: 'Solo en Enfoque 2: la clave de la foto real que el modelo edita. Si no, vacío.' },
  titular: { type: 'string', description: 'En español, 2 a 4 palabras; en la voz editorial, *una palabra* en itálica.' },
  subtitulo: { type: 'string', description: 'Una o dos líneas: qué pasa y quién lo hace, de usted.' },
  datos: { type: 'array', items: { type: 'string' }, description: 'Las líneas de datos, en mayúsculas: el día con su día de la semana real, la hora, el lugar; lugares y lo que se lleva.' },
  precio: { type: 'string', description: '"$3,200", o vacío si el programa no tiene precio.' },
  precio_nota: { type: 'string', description: 'Por ejemplo "POR PERSONA · 12 LUGARES".' },
  alcohol: { type: 'boolean', description: 'Si se sirve alcohol: entonces el cierre lleva EVITE EL EXCESO.' },
  prompt: { type: 'string', description: 'El prompt completo de la imagen, en inglés, con la receta del playbook.' } } } };
const REVISION = { type: 'object', required: ['ok', 'problemas', 'arreglo'], properties: { ok: { type: 'boolean' }, problemas: { type: 'array', items: { type: 'string' }, description: 'En español, uno por problema.' },
  arreglo: { type: 'string', description: 'Si la imagen tiene un error que se arregla editándola: la edición en inglés ("Edit the last image. Change only …"). Si no, vacío.' } } };
export const T_MAQUETA = { name: 'maqueta', description: 'La revisión de la imagen y la maqueta del texto sobre ella.', input_schema: { type: 'object', required: ['revision', 'subir', 'elementos'], properties: { revision: REVISION, subir: { type: 'number' }, elementos: LISTA } } };
export const T_REVISION = { name: 'revision', description: 'La revisión del flyer terminado y su maqueta corregida.', input_schema: { type: 'object', required: ['ok', 'problemas', 'subir', 'elementos'], properties: {
  ok: { type: 'boolean' }, problemas: { type: 'array', items: { type: 'string' }, description: 'En español: lo que estaba mal y lo que cambiaste.' }, subir: { type: 'number' }, elementos: LISTA,
  arreglo_imagen: { type: 'string', description: 'Solo si el problema está en el dibujo y no se arregla con el texto: la edición en inglés. Si no, vacío.' } } } };
export const T_CAMBIO = { name: 'cambio', description: 'Cómo se hace el cambio que pidió el equipo.', input_schema: { type: 'object', required: ['que', 'explicacion'], properties: {
  que: { type: 'string', enum: ['imagen', 'texto', 'ambos', 'nada'] }, explicacion: { type: 'string', description: 'Al equipo, en una frase en español.' },
  arreglo: { type: 'string', description: 'Si cambia la imagen: la edición en inglés.' }, subir: { type: 'number' }, elementos: LISTA } } };

// ---- small helpers ----
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const corto = (s, n) => String(s ?? '').slice(0, n);
export function aBase64(buf) { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }
export function deBase64(t) { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
const imagenB = (b64) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } });
const leerJson = (t, def) => { try { return JSON.parse(t); } catch { return def; } };
const num = (v, a, b, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : def; };
const color = (c, def) => (/^#[0-9a-f]{3}([0-9a-f]{3})?([0-9a-f]{2})?$/i.test(String(c || '')) ? String(c) : def);

/** A layout from Claude, kept to what the app can draw: known kinds, numbers inside the canvas, short texts. */
export function limpiarMaqueta(m) {
  const els = (Array.isArray(m && m.elementos) ? m.elementos : []).slice(0, 40).map((e, i) => {
    const tipo = ['texto', 'mano', 'logo', 'linea', 'caja'].includes(e && e.tipo) ? e.tipo : null; if (!tipo) return null;
    const o = { id: corto(e.id || `${tipo}${i + 1}`, 40), nombre: corto(e.nombre || '', 60), tipo, x: num(e.x, -200, W + 200, 84), y: num(e.y, -200, H + 200, 84) };
    if (tipo === 'texto' || tipo === 'mano') Object.assign(o, { texto: corto(e.texto, 700), tam: num(e.tam, 8, 320, 30), color: color(e.color, '#1c1a18'),
      alinear: ['izq', 'centro', 'der'].includes(e.alinear) ? e.alinear : 'izq', interlinea: num(e.interlinea, 0.7, 2.5, tipo === 'mano' ? 1.25 : 1.15) });
    if (tipo === 'texto') Object.assign(o, { fuente: FUENTES.includes(e.fuente) ? e.fuente : 'archivo-datos', ancho: num(e.ancho, 40, W, W - 168), espaciado: num(e.espaciado, -0.05, 0.5, 0),
      mayusculas: !!e.mayusculas, mezcla: e.mezcla === 'multiply' ? 'multiply' : 'normal', opacidad: num(e.opacidad, 0.1, 1, 1) });
    if (tipo === 'mano') Object.assign(o, { rot: num(e.rot, -10, 10, 0) });
    if (tipo === 'logo') Object.assign(o, { ancho: num(e.ancho, 60, 400, 130), color: e.color === 'blanco' ? 'blanco' : 'negro', ancla: ['izq-arriba', 'der-arriba', 'izq-abajo', 'der-abajo', 'centro-abajo'].includes(e.ancla) ? e.ancla : 'der-abajo' });
    if (tipo === 'linea') Object.assign(o, { x2: num(e.x2, -200, W + 200, o.x), y2: num(e.y2, -200, H + 200, o.y), grosor: num(e.grosor, 0.5, 20, 1.5), color: color(e.color, '#3e3c3e'), mezcla: e.mezcla === 'multiply' ? 'multiply' : 'normal' });
    if (tipo === 'caja') Object.assign(o, { w: num(e.w, 1, W + 400, 100), h: num(e.h, 1, H + 400, 100), grosor: num(e.grosor, 0, 20, 1.5), color: color(e.color, '#3e3c3e'), relleno: e.relleno ? color(e.relleno, '') : '', mezcla: e.mezcla === 'multiply' ? 'multiply' : 'normal' });
    return o;
  }).filter(Boolean);
  return { subir: Math.round(num(m && m.subir, 0, 260, 0)), elementos: els };
}

// ---- Claude: one streamed request; the answer is the named tool's input ----
/** Reads Anthropic's server-sent events: the tool's JSON, any text, the stop reason; tells the caller it is thinking. */
async function leerEventos(cuerpo, nombre, aviso) {
  const lector = cuerpo.getReader(), dec = new TextDecoder(); let resto = '', texto = '', stop = '', error = '';
  const bloques = new Map(); let ultimo = 0;
  for (;;) {
    const { value, done } = await lector.read(); if (done) break;
    resto += dec.decode(value, { stream: true });
    let i; while ((i = resto.indexOf('\n\n')) >= 0) {
      const ev = resto.slice(0, i); resto = resto.slice(i + 2);
      const linea = ev.split('\n').find((l) => l.startsWith('data:')); if (!linea) continue;
      const d = leerJson(linea.slice(5).trim(), null); if (!d) continue;
      if (d.type === 'content_block_start') bloques.set(d.index, { tipo: d.content_block.type, nombre: d.content_block.name || '', json: '' });
      else if (d.type === 'content_block_delta') {
        const b = bloques.get(d.index);
        if (d.delta.type === 'input_json_delta' && b) b.json += d.delta.partial_json || '';
        else if (d.delta.type === 'text_delta') texto += d.delta.text || '';
        if (aviso && Date.now() - ultimo > 4000) { ultimo = Date.now(); aviso(d.delta.type === 'input_json_delta' ? 'escribiendo' : 'pensando'); }
      } else if (d.type === 'message_delta' && d.delta) stop = d.delta.stop_reason || stop;
      else if (d.type === 'error') error = (d.error && d.error.message) || 'error';
    }
  }
  const uso = [...bloques.values()].find((b) => b.tipo === 'tool_use' && b.nombre === nombre);
  return { input: uso ? leerJson(uso.json, null) : null, texto, stop, error };
}
// max_tokens caps thinking plus answer together, and at max effort the thinking alone can run long: use the model's ceiling.
// Thinking is streamed as a summary (Opus 5.5 omits it by default), so the screen can show it is still thinking.
export async function claude(env, { herramienta, contenido, max = 128000, esfuerzo, aviso, fetcher = fetch }) {
  const key = await secreto(env.ANTHROPIC_API_KEY); if (!key) throw new Error('Falta la clave de Claude.');
  const cuerpo = JSON.stringify({ model: env.FLYER_MODEL || MODELO, max_tokens: max, stream: true, output_config: { effort: esfuerzo || env.FLYER_EFFORT || ESFUERZO }, thinking: { type: 'adaptive', display: 'summarized' },
    system: [{ type: 'text', text: SISTEMA, cache_control: { type: 'ephemeral' } }], tools: [herramienta], tool_choice: { type: 'auto' },
    messages: [{ role: 'user', content: contenido }] });
  let ultimo = '';
  for (let intento = 0; intento < 3; intento++) {
    if (intento) await espera(5000 * intento);
    const r = await fetcher('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: cuerpo })
      .catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
    if (!r.ok) { const t = await r.text().catch(() => ''), m = (leerJson(t, {}).error || {}).message || t; ultimo = `Claude ${r.status}: ${corto(m, 160)}`; console.log('flyer claude', r.status, corto(m, 300));
      if ([0, 429, 500, 502, 503, 529].includes(r.status)) continue; throw new Error(ultimo); }
    const res = await leerEventos(r.body, herramienta.name, aviso);
    if (res.error) { ultimo = `Claude: ${corto(res.error, 160)}`; console.log('flyer claude evento', res.error); continue; }
    if (res.input) return res.input;
    const a = res.texto.indexOf('{'), b = res.texto.lastIndexOf('}'), j = a >= 0 && b > a ? leerJson(res.texto.slice(a, b + 1), null) : null; if (j) return j;
    console.log('flyer claude vacío', res.stop);
    // Out of tokens: the same request would run out again, so say so instead of paying for it twice more.
    if (res.stop === 'max_tokens') throw new Error('Claude pensó tanto que se acabó el espacio antes de escribir la respuesta. Intenta de nuevo, o pide algo más concreto.');
    ultimo = `Claude no entregó la respuesta (${res.stop || 'sin motivo'}).`;
  }
  throw new Error(`${ultimo} Intenta de nuevo.`);
}

// ---- OpenAI images ----
async function openai(env, ruta, init, fetcher) {
  const key = await secreto(env.OPENAI_API_KEY); if (!key) throw new Error('Falta la clave de OpenAI (OPENAI_API_KEY en el Secrets Store).');
  const r = await fetcher(`https://api.openai.com/v1/images/${ruta}`, { method: 'POST', body: init.body, headers: { authorization: `Bearer ${key}`, ...(init.headers || {}) } })
    .catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
  const t = await r.text().catch(() => ''), j = leerJson(t, {});
  if (!r.ok) { const m = (j.error && j.error.message) || t; console.log('flyer openai', r.status, corto(m, 300));
    // no credit left is not a passing error: name it and who fixes it (the account's billing page, not this app)
    if (r.status === 429 && /credit|quota|billing/i.test(m)) throw new Error('La cuenta de OpenAI se quedó sin saldo, así que no puede hacer la imagen. Eric carga crédito en platform.openai.com → Settings → Billing y luego tocas "Seguir".');
    const e = new Error(`La imagen no salió (OpenAI ${r.status}: ${corto(m, 180)}).`); e.status = r.status; e.detalle = m; throw e; }
  const b64 = j.data && j.data[0] && j.data[0].b64_json; if (!b64) throw new Error('OpenAI no devolvió la imagen.');
  return b64;
}
const tamMalo = (e) => e.status === 400 && /size/i.test(String(e.detalle || ''));
/** A new picture from the prompt; with a real photo (Enfoque 2) the photo is edited instead. */
export async function generar(env, prompt, foto, fetcher = fetch) {
  const f = foto && FOTOS.find((x) => x.k === foto);
  if (f) { const r = await fetcher(BASE_FOTOS + f.ruta).catch(() => null); if (r && r.ok) return editar(env, await r.blob(), prompt, fetcher); }
  const pedir = (size) => openai(env, 'generations', { headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.FLYER_IMAGE_MODEL || IMAGEN, prompt, size, quality: 'high', output_format: 'jpeg', output_compression: 88, n: 1 }) }, fetcher);
  try { return await pedir(TAM); } catch (e) { if (tamMalo(e)) return pedir('1024x1536'); throw e; }
}
/** The picture changed by one exact edit ("Edit the last image. Change only …"). */
export async function editar(env, imagen, prompt, fetcher = fetch) {
  const blob = typeof imagen === 'string' ? new Blob([deBase64(imagen)], { type: 'image/jpeg' }) : imagen;
  const pedir = (size) => { const fd = new FormData(); fd.append('model', env.FLYER_IMAGE_MODEL || IMAGEN); fd.append('image', blob, 'imagen.jpg'); fd.append('prompt', prompt);
    fd.append('size', size); fd.append('quality', 'high'); fd.append('output_format', 'jpeg'); fd.append('output_compression', '88'); return openai(env, 'edits', { body: fd }, fetcher); };
  try { return await pedir(TAM); } catch (e) { if (tamMalo(e)) return pedir('1024x1536'); throw e; }
}

// ---- storage ----
async function guardarPartes(db, tabla, claves, b64, extra, ahora) {
  const partes = []; for (let i = 0; i < b64.length; i += PARTE) partes.push(b64.slice(i, i + PARTE));
  if (tabla === 'flyer_imagenes') await db.batch(partes.map((d, i) => db.prepare('INSERT INTO flyer_imagenes (flyer_id, n, parte, pedido, prompt, datos, creado) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(claves.id, claves.n, i, i ? '' : corto(extra.pedido, 2000), i ? '' : corto(extra.prompt, 20000), d, ahora)));
  else await db.batch([db.prepare('DELETE FROM flyer_finales WHERE flyer_id=?').bind(claves.id), ...partes.map((d, i) => db.prepare('INSERT INTO flyer_finales (flyer_id, parte, datos, creado) VALUES (?, ?, ?, ?)').bind(claves.id, i, d, ahora))]);
}
export async function leerImagen(db, id, n) {
  const rs = (await db.prepare('SELECT datos FROM flyer_imagenes WHERE flyer_id=? AND n=? ORDER BY parte').bind(id, n).all()).results || [];
  return rs.map((r) => r.datos).join('');
}
async function leerFinal(db, id) { return ((await db.prepare('SELECT datos FROM flyer_finales WHERE flyer_id=? ORDER BY parte').bind(id).all()).results || []).map((r) => r.datos).join(''); }
async function nuevaVersion(db, f, b64, pedido, prompt, ahora) {
  const n = (((await db.prepare('SELECT MAX(n) AS n FROM flyer_imagenes WHERE flyer_id=?').bind(f.id).first()) || {}).n || 0) + 1;
  await guardarPartes(db, 'flyer_imagenes', { id: f.id, n }, b64, { pedido, prompt }, ahora);
  await db.prepare('UPDATE flyers SET version=?, actualizado=? WHERE id=?').bind(n, ahora, f.id).run();
  return n;
}
/** A flyer as the app gets it: its direction and layout parsed, and the list of its pictures. */
export async function publico(db, f) {
  const vs = (await db.prepare('SELECT n, pedido, creado FROM flyer_imagenes WHERE flyer_id=? AND parte=0 ORDER BY n').bind(f.id).all()).results || [];
  const fin = await db.prepare('SELECT 1 AS si FROM flyer_finales WHERE flyer_id=? LIMIT 1').bind(f.id).first();
  return { id: f.id, llave: f.llave, titulo: f.titulo, mes: f.mes, estado: f.estado, pedido: f.pedido, direccion: leerJson(f.direccion, null), maqueta: leerJson(f.maqueta, null),
    version: f.version, versiones: vs.map((v) => ({ n: v.n, pedido: v.pedido, creado: v.creado })), calificacion: f.calificacion, nota: f.nota, aprobadoPor: f.aprobado_por,
    aprobado: f.aprobado, por: f.por, creado: f.creado, actualizado: f.actualizado, final: !!fin,
    delChat: delChat(f), trabajo: f.trabajo || '', trabajoDesde: f.trabajo_desde || null, trabajoError: f.trabajo_error || '', revision: leerJson(f.revision, null), listo: f.listo || null };
}
// An ad imported from the chat (POST /flyer/archivo) has its type drawn into the picture and no layout of its own, so
// a change here would stack a second set of text on it or redraw the lettering: it can be seen, downloaded and approved.
/** 's:exp:tarde-vermut:2027-01:2027-01' → 'exp:tarde-vermut' (and 's:exp:reyes:2027-01-06:2027-01' → 'exp:reyes'); a program → ''. */
export const ideaBase = (llave) => { const m = /^s:(.+):\d{4}-\d{2}$/.exec(String(llave || '')); return m ? m[1].replace(/:\d{4}-\d{2}(-\d{2})?$/, '') : ''; };
const delChat = (f) => String(f.instancia || '').startsWith('archivo:');
export const NO_CAMBIA_CHAT = 'Este anuncio se hizo en el chat con Eric y el texto ya viene dentro de la imagen, así que aquí no se puede cambiar. Para uno que sí, toca "+ Otra idea".';
const uno = (db, id) => db.prepare('SELECT * FROM flyers WHERE id=?').bind(Number(id) || 0).first();

// ---- what Claude is told at each step ----
async function hoja(env) {
  try { const r = await env.ASSETS.fetch(new Request('https://pulso.local/n/flyer/ejemplos.jpg')); return r.ok ? aBase64(await r.arrayBuffer()) : ''; } catch { return ''; }
}
const conHoja = (b64, texto) => [...(b64 ? [{ ...imagenB(b64), cache_control: { type: 'ephemeral' } }, { type: 'text', text: `Arriba: los quince anuncios de enero (${HOJA}). Esa es la vara.` }] : []), { type: 'text', text: texto }];
/** What the month and the house already did: tricks used this month, the latest grades, earlier ideas for this program. */
async function memoria(db, f) {
  const mes = (await db.prepare("SELECT direccion FROM flyers WHERE mes=? AND id != ? AND estado != 'descartado' AND direccion != ''").bind(f.mes, f.id).all()).results || [];
  const trucos = [...new Set(mes.map((x) => (leerJson(x.direccion, {}) || {}).truco).filter(Boolean))];
  const ap = (await db.prepare("SELECT titulo, direccion, calificacion, nota FROM flyers WHERE estado='aprobado' ORDER BY aprobado DESC LIMIT 12").all()).results || [];
  const antes = (await db.prepare("SELECT direccion FROM flyers WHERE llave=? AND id != ? AND direccion != '' ORDER BY creado DESC LIMIT 6").bind(f.llave, f.id).all()).results || [];
  const d = (x) => leerJson(x.direccion, {}) || {};
  return [trucos.length ? `Trucos ya usados en otros flyers de este mes: ${trucos.join(', ')}. Elige otro, salvo que ninguno sirva a esta idea.` : '',
    ap.length ? `Flyers aprobados en la app, con la calificación y las palabras de quien aprobó (aprende de ellos):\n${ap.map((x) => `- ${x.titulo}: "${d(x).titular || ''}" (${d(x).truco || ''}: ${d(x).idea || ''}) → ${x.calificacion}${x.nota ? `, "${x.nota}"` : ''}`).join('\n')}` : '',
    antes.length ? `Ideas que ya se hicieron para este programa (no las repitas):\n${antes.map((x) => `- "${d(x).titular || ''}": ${d(x).idea || ''}`).join('\n')}` : ''].filter(Boolean).join('\n\n');
}
const PIDE_DIRECCION = (ficha, memo, pedido) => `Haz el flyer de este programa como se hicieron los anuncios de enero. Sigue el loop del playbook, pasos 1 a 4:
1. Los datos primero: usa solo los de abajo y nunca inventes uno. Si abajo hay DATOS OFICIALES, esos van en el flyer tal cual. Si no hay, el flyer va con datos genéricos (el mes o el día de la semana, "Cupo limitado", sin precio ni hora exacta), como dice abajo: el equipo pone los oficiales después y el flyer se rehace con ellos. Nunca escribas [DEFINIR].
2. La idea: piensa tres candidatas y quédate con la que imagen y titular se necesitan.
3. El truco y la voz.
4. El prompt con la receta exacta y el nivel de detalle de los prompts de muestra.
En la app la imagen se pide por API a gpt-image-2.6-sunburst en 1088 × 1360 (4:5), un pedido nuevo cada vez: el prompt va completo, nunca "Edit the last image". La app todavía no envuelve nuestra etiqueta real en una botella: evita botellas de vino con la etiqueta a la vista (una etiqueta en blanco donde luego se escribe a lápiz sí sirve, como en "Póngale nombre").
Deja vacías la zona de arriba (titular) y la de abajo (datos), como dice la receta.

PROGRAMA
${ficha.datos}
${memo ? `\n${memo}\n` : ''}
${pedido ? `Lo que pidió el equipo para este flyer: "${pedido}"` : 'El equipo no pidió nada en especial.'}

Entrega la dirección con la herramienta direccion.`;
const PIDE_MAQUETA = (dir, ficha) => `DIRECCIÓN (la escribiste tú):
${JSON.stringify(dir)}

DATOS DEL PROGRAMA
${ficha ? ficha.datos : '(sin cambios)'}

Abajo está la imagen que devolvió el modelo para este flyer.
1. Revísala como en la sección 6 del playbook, contra el prompt y contra el mundo real: la forma y el tamaño de cada objeto, los conteos, nada asqueroso, ninguna letra ni marca. Si algo está mal y se arregla con una edición, escribe en revision.arreglo la edición en inglés ("Edit the last image. Change only X. Keep everything else exactly the same: …") con la geometría exacta, una sola cosa. Si está bien, ok y arreglo vacío.
2. Da la maqueta (secciones 4 y 5 del playbook, y CÓMO SE DIBUJA): titular, subtítulo, datos, precio, cierre y logo en las zonas que la imagen deja libres, con colores tomados de la imagen, a 20 px o más de cualquier objeto. Si se puede, que el texto pertenezca al mundo de la imagen (sellado en la madera con multiply, lápiz sobre papel, la caja de un plano). Si hay una etiqueta o una página en blanco, escríbele algo a lápiz (tipo mano) que cuente la historia.
Usa la herramienta maqueta.`;
const PIDE_REVISION = (dir, maq, cajas) => `DIRECCIÓN: ${JSON.stringify(dir)}

MAQUETA QUE DISTE: ${JSON.stringify(maq)}

CAJAS MEDIDAS POR LA APP (px del lienzo, [x0, y0, x1, y1] de cada elemento como quedó dibujado): ${JSON.stringify(cajas || {})}

Abajo está el flyer terminado tal como lo dibuja la app (1080 × 1350). Revísalo como en la sección 6 del playbook: cada letra del titular completa; nada se toca (20 px o más entre letras y objetos, y entre bloques de texto); se lee bien sobre texturas y sombras; los datos son los correctos (fechas con su día, hora, precio, lugares, el cierre y EVITE EL EXCESO si hay alcohol); el logo está y no estorba; la jerarquía se entiende de un vistazo. Mira también el dibujo: si hay algo mal en él que no se arregla moviendo texto, escribe arreglo_imagen.
Si está listo para Eric, ok y devuelve los mismos elementos. Si no, devuelve la lista completa corregida y di en "problemas" qué cambiaste.
Usa la herramienta revision.`;
const PIDE_CAMBIO = (dir, maq, pedido) => `El equipo pide este cambio: "${pedido}"

DIRECCIÓN: ${JSON.stringify(dir)}

MAQUETA: ${JSON.stringify(maq)}

Abajo está la imagen actual. Decide si el cambio es de la imagen, del texto (palabras o posiciones) o de ambos.
- Imagen: escribe "arreglo" en inglés ("Edit the last image. Change only …. Keep everything else exactly the same: …") con la geometría exacta; una sola cosa.
- Texto o posiciones: devuelve la lista completa de elementos con el cambio hecho y nada más cambiado.
En "explicacion" dile al equipo, en una frase, qué vas a hacer. Si el pedido rompe Lechuza (letras dibujadas por el modelo, comida generada de cerca, un dato que no es cierto), explica por qué no, ofrece la alternativa y usa que = "nada".
Usa la herramienta cambio.`;

/** The parts of the playbook's prompt recipe missing from a prompt, judged on what every worked prompt in lechuza/lotes
 *  has whatever its trick: what it is for (USE or TASK), how it looks (SCENE, STYLE or what to keep of a photo), the
 *  frame zones in percent, the NEVER and CHECK lists and the no-letters rule; a photograph also states its scale and the
 *  real size of things in cm. Empty when it is complete. */
export function faltaReceta(prompt) {
  const t = String(prompt || ''), falta = [], linea = (re) => new RegExp(`(^|\\n)\\s*(${re})\\b`).test(t);
  if (!linea('USE|TASK') && !/\bImage 1\b/.test(t)) falta.push('para qué es (USE)');
  if (!linea('SCENE|STYLE|KEEP')) falta.push('cómo se ve (SCENE o STYLE)');
  if ((t.match(/\d+\s*%/g) || []).length < 6) falta.push('las zonas y los lugares en % del cuadro (LAYOUT)');
  if (!linea('NEVER')) falta.push('la lista NEVER');
  if (!linea('CHECK')) falta.push('la lista CHECK');
  if (!/no (text|letters)|text, letters/i.test(t)) falta.push('la regla de cero letras en la imagen');
  if (/make a photograph/i.test(t)) {
    if (!/1\s*%\s*of the frame height\s*=/i.test(t)) falta.push('la línea de escala ("1% of the frame height = X cm")');
    if ((t.match(/\d+(\.\d+)?\s*cm\b/g) || []).length < 3) falta.push('la medida real en cm de cada objeto');
  }
  return falta;
}

// ---- the steps ----
export async function nuevo(env, { llave, pedido = '', id }, hoy, quien, ahora, aviso, fetcher = fetch) {
  const ficha = await fichaFlyer(env, llave, hoy); if (!ficha) throw new Error('Ese programa ya no existe.');
  const db = env.DB;
  // "Seguir" on a draft cut off before its idea was written (the page closed, the phone slept) picks up that same draft
  let f = id ? await uno(db, id) : null;
  if (f && (f.llave !== String(llave) || f.direccion || f.estado === 'descartado')) f = null;
  if (f) { if (pedido) await db.prepare('UPDATE flyers SET pedido=?, actualizado=? WHERE id=?').bind(corto(pedido, 1000), ahora, f.id).run(); f = await uno(db, f.id); }
  else { const r = await db.prepare('INSERT INTO flyers (llave, titulo, mes, pedido, por, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(String(llave), corto(ficha.titulo, 200), ficha.mes, corto(pedido, 1000), corto(quien, 120), ahora, ahora).run(); f = await uno(db, r.meta.last_row_id); }
  const pedidoF = f.pedido || '';
  // a failed idea keeps its draft: "Seguir" fills it in later
  aviso({ etapa: 'idea' });
  const pide = conHoja(await hoja(env), PIDE_DIRECCION(ficha, await memoria(db, f), corto(pedidoF, 1000))), esfuerzo = env.FLYER_EFFORT_IDEA || ESFUERZO_IDEA;
  let dir = await claude(env, { herramienta: T_DIRECCION, contenido: pide, esfuerzo, aviso: (a) => aviso({ etapa: 'idea', a }), fetcher });
  // the prompt is what makes the picture right the first time: a missing part of the recipe goes back once
  const falta = dir && dir.prompt ? faltaReceta(dir.prompt) : ['todo el prompt'];
  if (falta.length) {
    aviso({ etapa: 'idea', a: 'reescribiendo' });
    dir = await claude(env, { herramienta: T_DIRECCION, esfuerzo, fetcher, aviso: (a) => aviso({ etapa: 'idea', a }),
      contenido: [...pide, { type: 'text', text: `Una primera versión de la dirección dejó el prompt sin: ${falta.join(', ')}. Entrega la dirección completa otra vez, con el prompt completo según la receta del playbook (sección 3) y al nivel de detalle de los prompts de muestra.` }] });
  }
  if (!dir || !dir.prompt || !dir.titular) throw new Error('Claude no entregó la dirección completa. Intenta de nuevo.');
  await db.prepare('UPDATE flyers SET direccion=?, actualizado=? WHERE id=?').bind(JSON.stringify(dir), Date.now(), f.id).run();
  return { flyer: await publico(db, await uno(db, f.id)) };
}
export async function imagen(env, { id }, aviso, fetcher = fetch) {
  const db = env.DB, f = await uno(db, id); if (!f) throw new Error('Ese flyer no existe.');
  const dir = leerJson(f.direccion, null); if (!dir || !dir.prompt) throw new Error('Este flyer todavía no tiene dirección.');
  aviso({ etapa: 'imagen' });
  const b64 = await generar(env, dir.prompt, dir.foto || '', fetcher);
  await nuevaVersion(db, f, b64, '', dir.prompt, Date.now());
  return { flyer: await publico(db, await uno(db, f.id)) };
}
export async function maquetar(env, { id }, hoy, aviso, fetcher = fetch) {
  const db = env.DB, f = await uno(db, id); if (!f || !f.version) throw new Error('Ese flyer no tiene imagen todavía.');
  const dir = leerJson(f.direccion, {}), ficha = await fichaFlyer(env, f.llave, hoy), img = await leerImagen(db, f.id, f.version);
  aviso({ etapa: 'maqueta' });
  const m = await claude(env, { herramienta: T_MAQUETA, contenido: [...conHoja(await hoja(env), PIDE_MAQUETA(dir, ficha)), imagenB(img)], aviso: (a) => aviso({ etapa: 'maqueta', a }), fetcher });
  const maq = limpiarMaqueta(m); if (!maq.elementos.length) throw new Error('Claude no entregó la maqueta. Intenta de nuevo.');
  await db.prepare('UPDATE flyers SET maqueta=?, actualizado=? WHERE id=?').bind(JSON.stringify(maq), Date.now(), f.id).run();
  const rev = m.revision || {};
  return { flyer: await publico(db, await uno(db, f.id)), revision: { ok: rev.ok !== false, problemas: (rev.problemas || []).map((p) => corto(p, 300)).slice(0, 8), arreglo: corto(rev.arreglo || '', 6000) } };
}
// ---- an ad from the chat made editable (tipo 'rehacer') ----
const SIN_TEXTO = 'Edit the last image. Remove every letter, word, number, logo and line of type from the picture, and fill where they were with the surface behind them (the same color, texture, light and grain). Change nothing else: keep every object, the photograph, the composition, the light and the colors exactly the same.';
export const T_LEER = { name: 'anuncio', description: 'Lo que dice y propone el anuncio de la imagen.', input_schema: { type: 'object', properties: {
  titular: { type: 'string', description: 'El titular tal como está escrito, con *asteriscos* donde va en itálica.' },
  subtitulo: { type: 'string' }, idea: { type: 'string', description: 'La idea del anuncio en una o dos frases.' },
  truco: { type: 'string', description: 'El truco visual o de palabras que usa.' }, voz: { type: 'string', description: 'El tono del texto.' },
  textos: { type: 'string', description: 'Todo el texto que se lee en el anuncio, renglón por renglón.' } }, required: ['titular', 'idea'] } };
/** The picture of a chat-made ad without its letters, as a new version; the chat's own stay as they were. Most were
 *  imported with ChatGPT's picture before the type ("Imagen de ChatGPT, sin texto"): that one is used as it is; only
 *  without it are the letters edited out. The ad's own version is noted (direccion.anuncio) for Claude to read. */
async function sinTexto(env, id, fetcher) {
  const db = env.DB, f = await uno(db, id); if (!f || !f.version) throw definitivo('Ese anuncio no tiene imagen.');
  const dir = leerJson(f.direccion, {}) || {}; if (!dir.anuncio) dir.anuncio = f.version;
  await db.prepare('UPDATE flyers SET direccion=? WHERE id=?').bind(JSON.stringify(dir), f.id).run();
  const limpia = await db.prepare("SELECT n FROM flyer_imagenes WHERE flyer_id=? AND parte=0 AND n < ? AND lower(pedido) LIKE '%sin texto%' ORDER BY n DESC LIMIT 1").bind(f.id, dir.anuncio).first();
  if (limpia) { await nuevaVersion(db, f, await leerImagen(db, f.id, limpia.n), 'La foto sin texto, para poner los datos', '', Date.now()); return; }
  const b64 = await editar(env, await leerImagen(db, f.id, dir.anuncio), SIN_TEXTO, fetcher);
  await nuevaVersion(db, f, b64, 'Sin el texto del chat, para poner los datos', SIN_TEXTO, Date.now());
}
/** Claude reads the finished ad (with its type) for its headline, idea, voice and every line: the layout's brief. What
 *  the import already knew (titular, idea, truco, voz) is kept. */
async function leerAnuncio(env, id, fetcher) {
  const db = env.DB, f = await uno(db, id); if (!f) throw definitivo('Ese anuncio ya no existe.');
  const viejo = leerJson(f.direccion, {}) || {}, n = viejo.anuncio || 1;
  const r = await claude(env, { herramienta: T_LEER, esfuerzo: 'medium', fetcher, contenido: [{ type: 'text', text: `Este anuncio de Bodega Dos Búhos se hizo en el chat, con el texto dibujado en la imagen. Léelo: el titular tal cual, la idea, el truco, la voz y todo el texto que se ve. Se va a volver a maquetar con texto editable sobre la misma foto sin letras. Usa la herramienta anuncio.` }, imagenB(await leerImagen(db, f.id, n))] });
  const dir = { ...viejo, titular: corto(viejo.titular || r.titular || f.titulo, 200), subtitulo: corto(viejo.subtitulo || r.subtitulo || '', 300), idea: corto(viejo.idea || r.idea || '', 600),
    truco: corto(viejo.truco || r.truco || '', 200), voz: corto(viejo.voz || r.voz || '', 200), textos: corto(r.textos || '', 900), deChat: true };
  await db.prepare("UPDATE flyers SET direccion=?, maqueta='', actualizado=? WHERE id=?").bind(JSON.stringify(dir), Date.now(), f.id).run();
}
export async function editarFlyer(env, { id, arreglo, pedido = '' }, aviso, fetcher = fetch) {
  const db = env.DB, f = await uno(db, id); if (!f || !f.version) throw new Error('Ese flyer no tiene imagen todavía.');
  if (!String(arreglo || '').trim()) throw new Error('Falta qué cambiar.');
  aviso({ etapa: 'edicion' });
  const b64 = await editar(env, await leerImagen(db, f.id, f.version), String(arreglo), fetcher);
  await nuevaVersion(db, f, b64, corto(pedido || 'Arreglo de Claude', 2000), String(arreglo), Date.now());
  return { flyer: await publico(db, await uno(db, f.id)) };
}
export async function revisar(env, { id, render, cajas }, aviso, fetcher = fetch) {
  const db = env.DB, f = await uno(db, id); if (!f) throw new Error('Ese flyer no existe.');
  const b64 = String(render || '').replace(/^data:image\/jpeg;base64,/, ''); if (b64.length < 1000) throw new Error('Falta el flyer dibujado.');
  aviso({ etapa: 'revision' });
  const r = await claude(env, { herramienta: T_REVISION, esfuerzo: env.FLYER_EFFORT_REVISION || ESFUERZO_REVISION, contenido: [...conHoja(await hoja(env), PIDE_REVISION(leerJson(f.direccion, {}), leerJson(f.maqueta, {}), cajas)), imagenB(b64)], aviso: (a) => aviso({ etapa: 'revision', a }), fetcher });
  const maq = limpiarMaqueta(r);
  if (r.ok === false && maq.elementos.length) await db.prepare('UPDATE flyers SET maqueta=?, actualizado=? WHERE id=?').bind(JSON.stringify(maq), Date.now(), f.id).run();
  return { flyer: await publico(db, await uno(db, f.id)), revision: { ok: r.ok !== false, problemas: (r.problemas || []).map((p) => corto(p, 300)).slice(0, 8), arreglo: corto(r.arreglo_imagen || '', 6000) } };
}
export async function cambiar(env, { id, pedido }, aviso, fetcher = fetch) {
  const db = env.DB, f = await uno(db, id); if (!f || !f.version) throw new Error('Ese flyer no tiene imagen todavía.');
  const p = corto(String(pedido || '').trim(), 1000); if (!p) throw new Error('Escribe qué cambiar.');
  aviso({ etapa: 'cambio' });
  const c = await claude(env, { herramienta: T_CAMBIO, esfuerzo: env.FLYER_EFFORT_REVISION || ESFUERZO_REVISION, contenido: [{ type: 'text', text: PIDE_CAMBIO(leerJson(f.direccion, {}), leerJson(f.maqueta, {}), p) }, imagenB(await leerImagen(db, f.id, f.version))], aviso: (a) => aviso({ etapa: 'cambio', a }), fetcher });
  const que = ['imagen', 'texto', 'ambos', 'nada'].includes(c.que) ? c.que : 'nada';
  if ((que === 'texto' || que === 'ambos') && Array.isArray(c.elementos) && c.elementos.length) await db.prepare('UPDATE flyers SET maqueta=?, actualizado=? WHERE id=?').bind(JSON.stringify(limpiarMaqueta(c)), Date.now(), f.id).run();
  if ((que === 'imagen' || que === 'ambos') && c.arreglo) {
    aviso({ etapa: 'edicion' });
    const b64 = await editar(env, await leerImagen(db, f.id, f.version), String(c.arreglo), fetcher);
    await nuevaVersion(db, f, b64, p, String(c.arreglo), Date.now());
  }
  return { flyer: await publico(db, await uno(db, f.id)), que, explicacion: corto(c.explicacion || '', 400) };
}

// ---- the background job (Eric, 20 Dec 2026: "come back here in 5 minutes and you'll see it") ----
// src/flyer-flujo.js runs trabajar() inside a Cloudflare Workflow: every step is saved as it finishes, keeps going with
// the window closed and is retried once after a passing failure. paso(nombre, fn) is the Workflow's step.do: anything
// outside it runs again whenever the Workflow wakes up, so it only adds up what the steps returned. pintar() draws the
// flyer in Cloudflare's headless browser with the studio's own renderer (public/n/flyer/pintar.html) for the last check.
export const TRABAJO = { idea: 'Claude piensa la idea y escribe el prompt', imagen: 'Se hace la imagen', maqueta: 'Claude acomoda el texto', revision: 'Claude revisa el flyer terminado', cambio: 'Claude hace el cambio', limpiar: 'Se quita el texto de la imagen', leer: 'Claude lee el anuncio' };
const nada = () => {};
const marcar = (db, id, trabajo) => db.prepare('UPDATE flyers SET trabajo=?, actualizado=? WHERE id=?').bind(trabajo, Date.now(), id).run();
export async function trabajar(env, { id, tipo = 'hacer', pedido = '', quien = '', hoy }, { paso, pintar, fetcher = fetch }) {
  const db = env.DB, problemas = [];
  let autos = 0, explicacion = '';
  // Claude checks the flyer as drawn, up to `rondas` times; one automatic fix of the picture per job
  const revisarRondas = async (rondas, nombre) => {
    for (let i = 1; i <= rondas; i++) {
      const r = await paso(`${nombre}-${i}`, async () => {
        await marcar(db, id, 'revision');
        const f = await uno(db, id), maq = leerJson(f.maqueta, null); if (!maq || !f.version) return { ok: true, problemas: [], arreglo: '' };
        const { jpeg, cajas } = await pintar({ imagen64: await leerImagen(db, id, f.version), maqueta: maq });
        return (await revisar(env, { id, render: jpeg, cajas }, nada, fetcher)).revision;
      });
      problemas.push(...(r.problemas || []));
      if (r.arreglo && autos < 1) {
        autos++;
        await paso(`${nombre}-${i}-arreglo`, async () => { await marcar(db, id, 'revision'); await editarFlyer(env, { id, arreglo: r.arreglo, pedido: 'Claude, al revisar el flyer' }, nada, fetcher); return 1; });
        continue;
      }
      if (r.ok) break;
    }
  };
  if (tipo === 'rehacer') {
    // an ad made in the chat, its type painted into the picture (Eric, 20 Dec 2026: no fields for price and times): the
    // picture without its letters as a new version (the chat's stays), Claude reads the ad for its idea and wording, then
    // lays it out as editable text with the official facts, and checks it once
    await paso('limpiar', async () => { await marcar(db, id, 'limpiar'); await sinTexto(env, id, fetcher); return 1; });
    await paso('leer', async () => { await marcar(db, id, 'leer'); await leerAnuncio(env, id, fetcher); return 1; });
    const m = await paso('maqueta', async () => { await marcar(db, id, 'maqueta'); return (await maquetar(env, { id }, hoy, nada, fetcher)).revision; });
    problemas.push(...(m.problemas || []));
    autos = 1;                                                          // its picture is the chat's: no automatic edit of it
    await revisarRondas(1, 'revision');
  } else if (tipo === 'cambio') {
    autos = 1;                                                          // a change asked for is not followed by an automatic one
    const c = await paso('cambio', async () => { await marcar(db, id, 'cambio'); const r = await cambiar(env, { id, pedido }, nada, fetcher); return { que: r.que, explicacion: r.explicacion }; });
    explicacion = c.explicacion || '';
    if (c.que === 'imagen' || c.que === 'ambos') await revisarRondas(1, 'revision-cambio');
  } else {
    await paso('idea', async () => {
      const f = await uno(db, id); if (!f) throw definitivo('Ese flyer ya no existe.'); if (f.direccion) return 0;
      await marcar(db, id, 'idea'); await nuevo(env, { llave: f.llave, id }, hoy, quien, Date.now(), nada, fetcher); return 1;
    });
    await paso('imagen', async () => { const f = await uno(db, id); if (f.version) return 0; await marcar(db, id, 'imagen'); await imagen(env, { id }, nada, fetcher); return 1; });
    const m = await paso('maqueta', async () => {
      const f = await uno(db, id); if (f.maqueta) return { arreglo: '', problemas: [] };
      await marcar(db, id, 'maqueta'); return (await maquetar(env, { id }, hoy, nada, fetcher)).revision;
    });
    if (m.arreglo) {
      autos++; problemas.push(...(m.problemas || []));
      await paso('maqueta-arreglo', async () => { await marcar(db, id, 'maqueta'); await editarFlyer(env, { id, arreglo: m.arreglo, pedido: `Claude: ${(m.problemas || []).join(' ')}`.slice(0, 900) }, nada, fetcher); return 1; });
      await paso('maqueta-2', async () => { await marcar(db, id, 'maqueta'); await maquetar(env, { id }, hoy, nada, fetcher); return 1; });
    }
    await revisarRondas(2, 'revision');
  }
  await paso('listo', async () => {
    const ahora = Date.now();
    await db.prepare("UPDATE flyers SET trabajo='', trabajo_error='', revision=?, listo=?, actualizado=? WHERE id=?")
      .bind(JSON.stringify({ problemas: problemas.slice(0, 12), explicacion: corto(explicacion, 400) }), ahora, ahora, id).run();
    return 1;
  });
}
/** A failure a retry would not fix (no credit, the program gone, out of tokens): the Workflow stops instead of paying twice. */
export const definitivo = (m) => Object.assign(new Error(m), { definitivo: true });
export const esDefinitivo = (e) => !!(e && (e.definitivo || /sin saldo|se acabó el espacio|ya no existe|no existe|Falta qué cambiar|Escribe qué cambiar/i.test(String(e.message || ''))));
/** The job stopped: the flyer keeps what it has, says why, and offers "Seguir". */
export async function falloTrabajo(env, id, e) {
  const m = corto(String((e && e.message) || e || 'El trabajo se detuvo.').replace(/^Error:\s*/, ''), 400);
  await env.DB.prepare("UPDATE flyers SET trabajo='', trabajo_error=?, listo=?, actualizado=? WHERE id=?").bind(m, Date.now(), Date.now(), id).run();
}
const PRIMERO = { hacer: 'idea', cambio: 'cambio', rehacer: 'limpiar' };
// at most this many flyers per program (Eric, 20 Dec 2026: "a maximum of like 5 or 10 slots", then "maybe 6 is too much")
export const MAX_FLYERS = 5;
const atorado = (f, ahora) => f.trabajo && f.trabajo_desde && ahora - f.trabajo_desde > 60 * 60000;   // an hour with no end
/** Starts the job on a flyer (its first step written right away, so the screen and the card show it at once). */
async function empezar(env, f, { tipo, pedido = '', quien, email, hoy, ahora }) {
  const db = env.DB, inst = `flyer-${f.id}-${ahora}`;
  await db.prepare("UPDATE flyers SET trabajo=?, trabajo_desde=?, trabajo_error='', instancia=?, por_email=CASE WHEN por_email='' THEN ? ELSE por_email END, actualizado=? WHERE id=?")
    .bind(PRIMERO[tipo], ahora, inst, String(email || '').toLowerCase(), ahora, f.id).run();
  try { await env.FLYER_FLUJO.create({ id: inst, params: { id: f.id, tipo, pedido: corto(pedido, 1000), quien, hoy } }); }
  catch (e) { await falloTrabajo(env, f.id, new Error(`No arrancó el trabajo de fondo: ${String(e.message || e).slice(0, 200)}`)); }
  return publico(db, await uno(db, f.id));
}
/** A job that says it is running but whose Workflow ended without saying so (rare) is put right when the flyer is read. */
async function alDia(env, f, ahora) {
  if (!f.trabajo) return f;
  let fin = atorado(f, ahora) ? 'Se quedó atorado más de una hora.' : '';
  if (!fin && f.instancia && env.FLYER_FLUJO) {
    try { const s = await (await env.FLYER_FLUJO.get(f.instancia)).status(); if (['errored', 'terminated'].includes(s.status)) fin = (s.error && (s.error.message || s.error)) || 'El trabajo se detuvo.'; } catch { /* ask again next read */ }
  }
  if (!fin) return f;
  await falloTrabajo(env, f.id, new Error(String(fin))); return uno(env.DB, f.id);
}

// ---- routes: /api/flyer… ----
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
/** A long step as a stream of JSON lines: progress while it works, then { fin: true, … } or { fin: true, error }. */
export function flujo(trabajo) {
  const { readable, writable } = new TransformStream(), w = writable.getWriter(), enc = new TextEncoder();
  let cerrado = false; const enviar = (o) => (cerrado ? Promise.resolve() : w.write(enc.encode(`${JSON.stringify(o)}\n`)).catch(() => {}));
  const latido = setInterval(() => enviar({ latido: Date.now() }), 8000);
  (async () => {
    try { const r = await trabajo(enviar); await enviar({ fin: true, ...r }); }
    catch (e) { console.log('flyer', String(e && e.stack || e).slice(0, 400)); await enviar({ fin: true, error: String((e && e.message) || e).slice(0, 400) }); }
    finally { clearInterval(latido); cerrado = true; w.close().catch(() => {}); }
  })();
  return new Response(readable, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}
const lista = (s) => String(s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
export const puedeAprobar = (env, yo) => !!yo.admin || lista(env.FLYER_APROBAR || 'marketing@dosbuhos.com').includes(String(yo.email || '').toLowerCase());

export async function api(request, env, { ruta, url, yo, hoy, ahora, fetcher = fetch }) {
  const M = request.method, db = env.DB;
  const puede = yo.rol !== 'Anfitrión';                      // the same people who change programs
  if (M === 'GET' && ruta === '/flyer') {
    const llave = String(url.searchParams.get('llave') || ''); if (!llave) return json({ error: 'Falta el programa.' }, 400);
    const fs = await Promise.all(((await db.prepare("SELECT * FROM flyers WHERE llave=? AND estado != 'descartado' ORDER BY creado DESC LIMIT 12").bind(llave).all()).results || []).map((f) => alDia(env, f, ahora)));
    // a suggested idea comes back every month (s:<idea>:<YYYY-MM>:<mes>); the flyers made for it in other months come along
    // as `otros`, so the December card shows the ones made in January (Eric, 20 Dec 2026: "I don't see the vermut flyer")
    const base = ideaBase(llave); let otros = [];
    if (base) otros = ((await db.prepare("SELECT * FROM flyers WHERE llave LIKE ? ESCAPE '\\' AND llave != ? AND estado != 'descartado' ORDER BY creado DESC LIMIT 12")
      .bind(`s:${base.replace(/[\\%_]/g, (c) => '\\' + c)}:%`, llave).all()).results || []).filter((f) => ideaBase(f.llave) === base).slice(0, MAX_FLYERS);
    return json({ flyers: await Promise.all(fs.map((f) => publico(db, f))), otros: await Promise.all(otros.map((f) => publico(db, f))), puede, aprueba: puedeAprobar(env, yo) });
  }
  // the official facts of a program's flyers (src/flyer-datos.js): saved ones, and the program's own as a start
  if (M === 'GET' && ruta === '/flyer/datos') {
    const llave = String(url.searchParams.get('llave') || ''), ficha = llave ? await fichaFlyer(env, llave, hoy) : null;
    if (!ficha) return json({ error: 'Ese programa ya no existe.' }, 404);
    return json({ guardados: ficha.oficiales, sugeridos: ficha.sugeridos, campos: CAMPOS, puede });
  }
  if (M === 'GET' && (ruta === '/flyer/img' || ruta === '/flyer/final')) {
    const id = Number(url.searchParams.get('id')) || 0, b64 = ruta === '/flyer/final' ? await leerFinal(db, id) : await leerImagen(db, id, Number(url.searchParams.get('n')) || 0);
    if (!b64) return new Response('No existe', { status: 404 });
    return new Response(deBase64(b64), { headers: { 'content-type': 'image/jpeg', 'cache-control': ruta === '/flyer/img' ? 'private, max-age=31536000, immutable' : 'no-store' } });
  }
  if (M !== 'POST') return null;
  if (!puede) return json({ error: 'Tu cuenta no hace flyers.' }, 403);
  const b = await request.json().catch(() => ({})), quien = yo.nombre || yo.email || '';
  if (b.id && (ruta === '/flyer/cambiar' || ruta === '/flyer/hacer')) { const g = await uno(db, b.id); if (g && delChat(g)) return json({ error: NO_CAMBIA_CHAT }, 400); }
  if (ruta === '/flyer/datos') {
    const llave = String(b.llave || ''); if (!(await fichaFlyer(env, llave, hoy))) return json({ error: 'Ese programa ya no existe.' }, 404);
    const g = await guardarDatos(db, llave, b.datos || {}, quien, ahora);
    return json({ ok: true, guardados: g, pedido: g ? pedidoDatos(g) : '' });
  }
  // an ad from the chat (its type painted in) made editable, with the official facts: a background job, tipo 'rehacer'
  if (ruta === '/flyer/rehacer') {
    if (!env.FLYER_FLUJO) return json({ error: 'Falta el trabajo de fondo (binding FLYER_FLUJO).' }, 500);
    const f = await uno(db, b.id); if (!f || !f.version) return json({ error: 'Ese anuncio no tiene imagen.' }, 400);
    if (!delChat(f)) return json({ error: 'Este flyer ya tiene su texto aparte: cambia los datos y toca "Rehacer con estos datos".' }, 400);
    if (f.trabajo && !atorado(f, ahora)) return json({ error: 'Ese flyer ya se está haciendo. Espera a que termine.' }, 409);
    return json({ flyer: await empezar(env, f, { tipo: 'rehacer', quien, email: yo.email || '', hoy, ahora }) });
  }
  // the background job: start a flyer (or finish one that stopped), or ask for a change; answers at once
  if (ruta === '/flyer/hacer' || (ruta === '/flyer/cambiar' && env.FLYER_FLUJO)) {
    if (!env.FLYER_FLUJO) return json({ error: 'Falta el trabajo de fondo (binding FLYER_FLUJO).' }, 500);
    const email = yo.email || '';
    if (ruta === '/flyer/cambiar') {
      const f = await uno(db, b.id); if (!f || !f.version) return json({ error: 'Ese flyer no tiene imagen todavía.' }, 400);
      if (f.trabajo && !atorado(f, ahora)) return json({ error: 'Ese flyer ya se está haciendo. Espera a que termine.' }, 409);
      const pedido = String(b.pedido || '').trim(); if (!pedido) return json({ error: 'Escribe qué cambiar.' }, 400);
      return json({ flyer: await empezar(env, f, { tipo: 'cambio', pedido, quien, email, hoy, ahora }) });
    }
    let f = b.id ? await uno(db, b.id) : null;
    if (f && (f.llave !== String(b.llave || f.llave) || f.estado === 'descartado')) f = null;      // "Seguir": the steps already done are skipped
    if (f && f.trabajo && !atorado(f, ahora)) return json({ flyer: await publico(db, f) });      // already on it
    if (!f) {
      const ficha = await fichaFlyer(env, b.llave, hoy); if (!ficha) return json({ error: 'Ese programa ya no existe.' }, 404);
      const n = ((await db.prepare("SELECT COUNT(*) AS n FROM flyers WHERE llave=? AND estado != 'descartado'").bind(String(b.llave)).first()) || {}).n || 0;
      if (n >= MAX_FLYERS) return json({ error: `Este programa ya tiene ${MAX_FLYERS} flyers. Quita uno para hacer otro.` }, 409);
      const r = await db.prepare('INSERT INTO flyers (llave, titulo, mes, pedido, por, por_email, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(String(b.llave), corto(ficha.titulo, 200), ficha.mes, corto(b.pedido || '', 1000), corto(quien, 120), String(email).toLowerCase(), ahora, ahora).run();
      f = await uno(db, r.meta.last_row_id);
    }
    return json({ flyer: await empezar(env, f, { tipo: 'hacer', quien, email, hoy, ahora }) });
  }
  // The ads made in the chat before the flyer maker existed (Eric, 20 Dec 2026: "load them into the app ... so the
  // initial work we did can populate the app"), each under its program with every picture as a version and his verdict
  // in the notes. public/flyer-archivo/manifest.json lists them; admins only, one ad per call; an ad already imported
  // (instancia 'archivo:<clave>') is skipped, so running it again adds nothing.
  if (ruta === '/flyer/archivo') {
    if (!yo.admin) return json({ error: 'Solo un administrador.' }, 403);
    const leer = async (p) => { const r = await env.ASSETS.fetch(new Request(`https://pulso.local/flyer-archivo/${p}`)); if (!r.ok) throw new Error(`Falta ${p} en el archivo.`); return r; };
    const man = await (await leer('manifest.json')).json();
    const hechos = new Set(((await db.prepare("SELECT instancia FROM flyers WHERE instancia LIKE 'archivo:%'").all()).results || []).map((x) => x.instancia.slice(8)));
    if (!b.clave) return json({ lista: man.map((e) => ({ clave: e.clave, titulo: e.titulo, hecho: hechos.has(e.clave) })) });
    const e = man.find((x) => x.clave === b.clave); if (!e) return json({ error: 'Ese anuncio no está en el archivo.' }, 404);
    if (hechos.has(e.clave)) {
      // `reemplazar` redoes an imported ad with the archive's newer pictures, only while nobody has touched it in the app
      if (!b.reemplazar) return json({ ya: true });
      const viejo = await db.prepare('SELECT * FROM flyers WHERE instancia=?').bind(`archivo:${e.clave}`).first();
      if (viejo.estado !== 'borrador' || viejo.aprobado || viejo.calificacion || viejo.nota || viejo.trabajo) return json({ error: 'Ese anuncio ya se tocó en la app; no se reemplaza.' }, 409);
      for (const t of ['flyer_imagenes', 'flyer_finales']) await db.prepare(`DELETE FROM ${t} WHERE flyer_id=?`).bind(viejo.id).run();
      await db.prepare('DELETE FROM flyers WHERE id=?').bind(viejo.id).run();
    }
    const ficha = await fichaFlyer(env, e.llave, hoy); if (!ficha) return json({ error: `No encontré el programa ${e.llave}.` }, 404);
    const dir = { notas: e.notas, idea: e.idea, truco: e.truco, voz: e.voz, titular: e.titular, subtitulo: '', datos: [], precio: '', precio_nota: '', alcohol: true, foto: '', prompt: e.prompt || '' };
    const r = await db.prepare("INSERT INTO flyers (llave, titulo, mes, pedido, direccion, maqueta, por, instancia, creado, actualizado) VALUES (?, ?, ?, '', ?, ?, ?, ?, ?, ?)")
      .bind(e.llave, corto(ficha.titulo, 200), ficha.mes, JSON.stringify(dir), JSON.stringify({ subir: 0, elementos: [] }), 'Lechuza · chat con Eric', `archivo:${e.clave}`, ahora, ahora).run();
    const f = await uno(db, r.meta.last_row_id);
    for (const v of e.versiones) await nuevaVersion(db, f, aBase64(await (await leer(v.archivo)).arrayBuffer()), v.pedido, '', ahora);
    return json({ id: f.id, versiones: e.versiones.length });
  }
  if (ruta === '/flyer/nuevo') return flujo((av) => nuevo(env, { llave: b.llave, pedido: b.pedido, id: Number(b.id) || 0 }, hoy, quien, ahora, av, fetcher));
  if (ruta === '/flyer/imagen') return flujo((av) => imagen(env, b, av, fetcher));
  if (ruta === '/flyer/maquetar') return flujo((av) => maquetar(env, b, hoy, av, fetcher));
  if (ruta === '/flyer/editar') return flujo((av) => editarFlyer(env, b, av, fetcher));
  if (ruta === '/flyer/revisar') return flujo((av) => revisar(env, b, av, fetcher));
  if (ruta === '/flyer/cambiar') return flujo((av) => cambiar(env, b, av, fetcher));
  const f = await uno(db, b.id); if (!f) return json({ error: 'Ese flyer no existe.' }, 404);
  if (ruta === '/flyer/guardar') {
    const maq = limpiarMaqueta(b.maqueta || {}); if (!maq.elementos.length) return json({ error: 'La maqueta está vacía.' }, 400);
    await db.prepare('UPDATE flyers SET maqueta=?, actualizado=? WHERE id=?').bind(JSON.stringify(maq), ahora, f.id).run();
    return json({ ok: true });
  }
  if (ruta === '/flyer/version') {
    const n = Number(b.n) || 0, hay = await db.prepare('SELECT 1 AS si FROM flyer_imagenes WHERE flyer_id=? AND n=? LIMIT 1').bind(f.id, n).first();
    if (!hay) return json({ error: 'Esa versión no existe.' }, 400);
    await db.prepare('UPDATE flyers SET version=?, actualizado=? WHERE id=?').bind(n, ahora, f.id).run();
    return json({ ok: true, flyer: await publico(db, await uno(db, f.id)) });
  }
  if (ruta === '/flyer/descartar') { await db.prepare("UPDATE flyers SET estado='descartado', actualizado=? WHERE id=?").bind(ahora, f.id).run(); return json({ ok: true }); }
  if (ruta === '/flyer/aprobar') {
    if (!puedeAprobar(env, yo)) return json({ error: 'Solo Eric o Diana aprueban flyers.' }, 403);
    const cal = corto(String(b.calificacion || '').trim(), 4); if (!/^[A-D][+-]?$/.test(cal)) return json({ error: 'Pon una calificación (A, B+, C…).' }, 400);
    if (/DEFINIR/i.test(f.maqueta || '')) return json({ error: 'Todavía dice [DEFINIR] en el texto: complétalo antes de aprobar.' }, 400);
    const r64 = String(b.render || '').replace(/^data:image\/jpeg;base64,/, '');
    if (r64.length > 1000) await guardarPartes(db, 'flyer_finales', { id: f.id }, r64, {}, ahora);
    await db.prepare("UPDATE flyers SET estado='aprobado', calificacion=?, nota=?, aprobado_por=?, aprobado=?, actualizado=? WHERE id=?").bind(cal, corto(b.nota || '', 1000), quien, ahora, ahora, f.id).run();
    return json({ ok: true, flyer: await publico(db, await uno(db, f.id)) });
  }
  return null;
}
