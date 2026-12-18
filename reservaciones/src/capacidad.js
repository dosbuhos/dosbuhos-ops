// How many people the kitchen can take care of in a day (Eric, 18 Dec 2026: "our capacity is more based on our kitchen
// capacity" than on the barn's tables; "do your best job estimating... put a little asterisk there that we can click on
// and shows how you got the estimate... and maybe even has a Claude button where you can analyze the latest information").
// The seats in OpenTable (180, about 270 people a day at one and a half seatings) are the room, not the limit. The limit
// is what the kitchen fires in its busiest hour, turned into a day by how much of the day arrives in that hour.
//   leerCapacidad(db) -> the estimate in force: { personasDia, personasHora, platosHora, platosPersona, partePico, metodo, datos, por, creada }
//   datosCocina(g, hoy) -> what Parrot and OpenTable say now (the latest ten weeks), for the method and for Claude
//   revisarCapacidad(env, hoy, quien, ahora, claude) -> Claude reads those and the estimate in force; a new version is kept
import { sumarDias } from './fechas.js';

const todos = async (db, sql, ...b) => (await db.prepare(sql).bind(...b).all()).results || [];
// what goes through the kitchen (not drinks, wine, desserts and fortified wines, the shop or the tastings)
export const COCINA = ['Platos Fuertes', 'Pizzas', 'Vegetales', 'Quesos y Charcutería', 'Ensaladas', 'Acompañamientos', 'Para Empezar', 'Paquete Familiar', 'Picnics'];

/** The first estimate (18 Dec 2026), in case the table is empty: the same as migration 0025's. */
export const INICIAL = {
  personasDia: 150, personasHora: 58, platosHora: 52, platosPersona: 0.9, partePico: 0.39,
  metodo: [
    'El salón no es el límite: los 180 lugares de OpenTable a vuelta y media darían unas 270 personas al día, pero la cocina no las saca.',
    'Con tres cocineros (análisis de mayo de 2026, Wansoft): el pico fue de 57 platillos en una hora y la cocina se rebasó con 43 (viernes 2 de mayo, 4 pm). Lo sostenible: unos 40 platillos por hora.',
    'Ahora hay un lavaloza nuevo y el anterior cocina: cuatro cocineros con experiencia y nadie de la línea lavando. Un cuarto cocinero no suma un tercio entero, porque comparten horno de pizza, plancha y pase: +25%. El lavaloza propio evita que falte loza y que alguien deje la línea: +5%. Unos 52 platillos por hora.',
    'Cada persona pide de 0.8 a 1 platillo de cocina (Parrot, noviembre y diciembre): 0.9. Así, 52 ÷ 0.9 ≈ 58 personas que llegan a comer en la hora más fuerte.',
    'En los días con 40 o más reservados, el 39% llega en la hora más fuerte, casi siempre a la 1. 58 ÷ 0.39 ≈ 150 personas al día. Si la anfitriona reparte las llegadas en bloques de 15 minutos y la hora fuerte baja a un tercio, caben unas 175.',
    'No cuentan los recorridos ni las catas en la barra: no pasan por la cocina. "Casi lleno" empieza en el 85%: unas 128.',
    'Para comparar: el día con más platillos desde noviembre fue el sábado 15 de noviembre, con 156 personas y 128 platillos, unos 40 en su hora más fuerte.',
  ],
  supuestos: 'Cuatro cocineros con experiencia y un lavaloza propio (desde diciembre de 2026).',
  por: 'Claude', creada: 0,
};

export async function leerCapacidad(db) {
  const r = await db.prepare('SELECT * FROM capacidad ORDER BY id DESC LIMIT 1').first().catch(() => null);
  if (!r) return { ...INICIAL };
  const j = (s, d) => { try { return JSON.parse(s); } catch { return d; } };
  return { id: r.id, personasDia: r.personas_dia, personasHora: r.personas_hora, platosHora: r.platos_hora, platosPersona: r.platos_persona, partePico: r.parte_pico,
    metodo: j(r.metodo, []), datos: j(r.datos, null), supuestos: r.supuestos || '', cambio: r.cambio || '', por: r.por || '', creada: r.creada };
}

const mediana = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const r2 = (x) => (x == null ? null : Math.round(x * 100) / 100);
/** The kitchen as the data show it, the latest ten weeks: dishes per guest (days whose guests were counted), the busiest
 *  hours (the dishes of each check at the hour it was opened: an upper bound, rounds ordered later count early), the
 *  busiest days, and how much of a busy day's bookings arrive in its busiest hour. Counts only, no names. */
export async function datosCocina(g, hoy) {
  const desde = sumarDias(hoy, -70), ayer = sumarDias(hoy, -1), lista = COCINA.map(() => '?').join(', ');
  const [horas, gente, llegadas] = await Promise.all([
    todos(g, `SELECT i.local_date AS d, strftime('%H', o.created_at / 1000 - 6 * 3600, 'unixepoch') AS h, SUM(i.quantity) AS platos FROM pos_items i JOIN pos_orders o ON o.uuid = i.order_uuid
      WHERE i.status = 'ACTIVE' AND o.status = 'FINISHED' AND i.local_date BETWEEN ? AND ? AND i.category IN (${lista}) GROUP BY 1, 2`, desde, ayer, ...COCINA),
    todos(g, `SELECT local_date AS d, SUM(CASE WHEN order_type = 'DINE_IN' THEN COALESCE(customers, 0) ELSE 0 END) AS personas FROM pos_orders WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ? GROUP BY local_date`, desde, ayer),
    todos(g, `SELECT service_date AS d, strftime('%H', COALESCE(seated_at, scheduled_at) / 1000 - 6 * 3600, 'unixepoch') AS h, SUM(party_size) AS p FROM ot_reservations
      WHERE status NOT IN ('cancelled', 'no_show') AND service_date BETWEEN ? AND ? AND UPPER(table_name) NOT LIKE 'REC%' AND UPPER(table_name) NOT LIKE 'PIC%' GROUP BY 1, 2`, desde, ayer),
  ]);
  const porDia = new Map();
  for (const x of horas) { const d = porDia.get(x.d) || { d: x.d, platos: 0, pico: 0, hora: '' }; d.platos += Number(x.platos) || 0; if (Number(x.platos) > d.pico) { d.pico = Number(x.platos); d.hora = x.h; } porDia.set(x.d, d); }
  const pers = new Map(gente.map((x) => [x.d, Number(x.personas) || 0]));
  const dias = [...porDia.values()].map((d) => ({ ...d, personas: pers.get(d.d) || 0 }));
  // a day counts for dishes per guest only when its guests were counted (Parrot's guest count filled in)
  const ratios = dias.filter((d) => d.personas >= 15 && d.platos / d.personas >= 0.4 && d.platos / d.personas <= 1.6).map((d) => d.platos / d.personas);
  const llegaPorDia = new Map();
  for (const x of llegadas) { const d = llegaPorDia.get(x.d) || { total: 0, pico: 0, hora: '' }; d.total += Number(x.p) || 0; if (Number(x.p) > d.pico) { d.pico = Number(x.p); d.hora = x.h; } llegaPorDia.set(x.d, d); }
  const fuertes = [...llegaPorDia.values()].filter((d) => d.total >= 40), horasPico = fuertes.map((d) => d.hora);
  const comun = horasPico.sort((a, b) => horasPico.filter((x) => x === b).length - horasPico.filter((x) => x === a).length)[0] || null;
  return {
    desde, hasta: ayer,
    platosPersona: r2(mediana(ratios)), diasConConteo: ratios.length,
    platosHoraMax: Math.max(0, ...dias.map((d) => d.pico)),
    diasMasPlatos: [...dias].sort((a, b) => b.platos - a.platos).slice(0, 5).map((d) => ({ fecha: d.d, platos: d.platos, personas: d.personas, platosHoraPico: d.pico, horaPico: d.hora ? `${d.hora}:00` : '' })),
    diasMasGente: [...dias].sort((a, b) => b.personas - a.personas).slice(0, 5).map((d) => ({ fecha: d.d, personas: d.personas, platos: d.platos, platosHoraPico: d.pico })),
    partePico: fuertes.length ? r2(fuertes.reduce((s, d) => s + d.pico / d.total, 0) / fuertes.length) : null, diasFuertes: fuertes.length, horaPicoComun: comun ? `${comun}:00` : null,
  };
}

const HERRAMIENTA = { name: 'capacidad_cocina', description: 'La capacidad estimada de la cocina y cómo se llegó a ella.',
  input_schema: { type: 'object', required: ['personas_dia', 'personas_hora', 'platos_hora', 'platos_persona', 'parte_pico', 'metodo', 'cambio'], properties: {
    personas_dia: { type: 'integer', description: 'Personas que la cocina puede atender en un día normal de servicio, sin repartir las llegadas.' },
    personas_hora: { type: 'integer', description: 'Personas que llegan a comer en la hora más fuerte sin rebasar la cocina.' },
    platos_hora: { type: 'integer', description: 'Platillos de cocina por hora sostenibles.' },
    platos_persona: { type: 'number' }, parte_pico: { type: 'number', description: 'Parte de las personas del día que llega en la hora más fuerte, de 0 a 1.' },
    metodo: { type: 'array', minItems: 4, maxItems: 9, items: { type: 'string' }, description: 'Los pasos del cálculo en español sencillo, uno por renglón, con los números de cada uno.' },
    cambio: { type: 'string', description: 'Una o dos frases: qué cambió contra el estimado anterior y por qué, o que se mantiene.' } } } };

/** Claude reads the latest data and the estimate in force, and answers a new estimate; it is kept as a new version. */
export async function revisarCapacidad(env, hoy, quien, ahora, claude) {
  const [actual, datos] = await Promise.all([leerCapacidad(env.DB), datosCocina(env.GROWTH, hoy)]);
  const prompt = `Eres el analista de operación de Bodega Dos Búhos (San Miguel de Allende): viñedo con restaurante de un solo servicio, de 11:00 a 17:30, de miércoles a domingo. Estima cuántas personas puede atender la cocina en un día, con los datos de abajo. El salón tiene 180 lugares en OpenTable, pero el límite es la cocina. Recorridos y catas en la barra no pasan por la cocina. La cuenta: platillos por hora sostenibles ÷ platillos por persona = personas por hora en la hora más fuerte; eso ÷ la parte del día que llega en esa hora = personas por día.

Ojo con los datos: los platillos de cada cuenta se cuentan en la hora en que se abrió la cuenta, así que el máximo por hora exagera (las rondas que se piden después caen antes); y el conteo de personas de Parrot solo es confiable desde mediados de noviembre de 2026.

Estimado vigente (${actual.creada ? new Date(actual.creada).toISOString().slice(0, 10) : '18 de diciembre de 2026'}): ${actual.personasDia} personas al día, ${actual.personasHora} por hora en la hora fuerte, ${actual.platosHora} platillos por hora, ${actual.platosPersona} platillos por persona, ${Math.round((actual.partePico || 0) * 100)}% del día en la hora fuerte.
Supuestos: ${actual.supuestos || INICIAL.supuestos}
Método vigente:
- ${(actual.metodo || []).join('\n- ')}

Datos de Parrot y OpenTable del ${datos.desde} al ${datos.hasta}:
${JSON.stringify(datos)}

Responde con la herramienta capacidad_cocina. Cambia el estimado solo si los datos lo sostienen; si no, mantenlo y dilo en «cambio». En el método, sé concreto, con los números, en el tono de una nota interna, sin frases de relleno.`;
  const r = await claude(env, prompt, { herramienta: HERRAMIENTA, max: 2500 });
  if (r.error) return r;
  const d = r.datos || {}, n = (x, a, b) => { const v = Number(x); return Number.isFinite(v) && v >= a && v <= b ? v : null; };
  const v = { personasDia: n(d.personas_dia, 30, 600), personasHora: n(d.personas_hora, 5, 300), platosHora: n(d.platos_hora, 5, 400), platosPersona: n(d.platos_persona, 0.2, 4), partePico: n(d.parte_pico, 0.05, 1) };
  if (!v.personasDia) return { error: 'Claude no dio un número que se pueda usar. Intenta de nuevo.' };
  const metodo = (Array.isArray(d.metodo) ? d.metodo : []).map((x) => String(x).slice(0, 500)).filter(Boolean).slice(0, 9);
  await env.DB.prepare(`INSERT INTO capacidad (personas_dia, personas_hora, platos_hora, platos_persona, parte_pico, metodo, datos, supuestos, cambio, por, creada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(Math.round(v.personasDia), v.personasHora && Math.round(v.personasHora), v.platosHora && Math.round(v.platosHora), v.platosPersona, v.partePico, JSON.stringify(metodo.length ? metodo : actual.metodo),
      JSON.stringify(datos), actual.supuestos || INICIAL.supuestos, String(d.cambio || '').slice(0, 500), `Claude, a pedido de ${String(quien || '').slice(0, 60)}`, ahora).run();
  return { ok: true, capacidad: await leerCapacidad(env.DB) };
}
