// What the house knows of a guest who has been here before: what they spent, drank and ate on their earlier visits.
// OpenTable says who came and when (historial in src/manifiesto.js finds the guest's other bookings by email or phone);
// Parrot's checks, matched to those visits by table and time (src/cuentas.js), say what was spent and ordered. Parrot
// starts on 12 Aug 2026: earlier visits count as visits but carry no check, and a guest who never booked stays unknown.
// Everyone on the team sees these amounts (Eric, 17 Dec 2026: spend is an important metric and everybody should see
// it); the house's sales totals stay on Ventas.
import { cuentasDeFechas } from './cuentas.js';
import { sumarDias } from './fechas.js';
import { comensalesSql } from './comensales.js';

const todos = (db, sql, ...b) => db.prepare(sql).bind(...b).all().then((r) => r.results || []);
const n = (v) => Number(v) || 0;
const suma = (xs, f) => xs.reduce((s, x) => s + f(x), 0);

/** Parrot's first day on record. */
export const PARROT_DESDE = '2026-08-12';
/** Parrot's head counts are right from this day on (the floor types them since 4 Nov 2026). */
export const COMENSALES_DESDE = '2026-11-04';
/** The house's spend per person is measured over this many days before today. */
const REFERENCIA_DIAS = 90;
/** Spend per person within the checks' top tenth makes a guest "alto consumo". */
const ALTO = 0.9;
/** A bottle weighs as five glasses when telling which style a guest drinks. */
const COPAS_POR_BOTELLA = 5;
const ESTILOS = ['tinto', 'blanco', 'rosado', 'espumoso', 'naranja'];

/** Lower case, no accents; letters Parrot lost to a bad encoding ("Amre", "Crme") are dropped, not guessed. */
const llano = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// The house's wines as the team names them, and their style. Parrot spells one wine several ways ("Copa Tempranillo GR
// 2022", "Tempranillo GR 2022 Copa", "Botella Tempranillo GR 2022", "Tienda Tempranillo GR 2022"); the first pattern
// that matches names it, so a rosé or a sparkling wine of a red grape comes before the red, a vermouth before the orange.
const VINOS = [
  [/verjus/, null, null],                                                                 // sold with the wines, not one
  [/verm.*anaranjad|anaranjad.*verm/, '1524 Vermut Anaranjado', 'aperitivo'],
  [/vermou?th|vermut/, '1524 Vermut Rojo', 'aperitivo'],
  [/vin d.?orange/, "Vin d'Orange Amère", 'aperitivo'],
  [/montepulciano/, 'Montepulciano', 'fortificado'],
  [/pet.?nat/, 'Moscato Giallo Pet-Nat', 'espumoso'],
  [/(rosad|\brose\b).*espumos|espumos.*(rosad|\brose\b)/, '1524 Espumoso Rosé', 'espumoso'],
  [/espumos/, '1524 Espumoso Moscato', 'espumoso'],
  [/anaranjad|naranja/, 'Anaranjado', 'naranja'],
  [/(rosad|\brose\b).*(\bcab|franc)|(\bcab|franc).*(rosad|\brose\b)/, 'Rosé Cabernet Franc', 'rosado'],
  [/(rosad|\brose\b).*tempranillo|tempranillo.*(rosad|\brose\b)/, 'Rosé Tempranillo', 'rosado'],
  [/(rosad|\brose\b).*grenache|grenache.*(rosad|\brose\b)/, 'Rosé Grenache', 'rosado'],
  [/(rosad|\brose\b).*1524|1524.*(rosad|\brose\b)/, '1524 Rosé', 'rosado'],
  [/rosad|\brose\b/, 'Rosé', 'rosado'],
  [/\bcab.*espontane|espontane.*\bcab/, 'Cabernet Sauvignon Espontáneo', 'tinto'],
  [/semillon/, 'Semillón Sauvignon Blanc', 'blanco'],
  [/espontane/, 'Sauvignon Blanc Espontáneo', 'blanco'],
  [/sauvignon blanc|sauv blanc/, 'Sauvignon Blanc', 'blanco'],
  [/mosaico blanco/, 'Mosaico Blanco', 'blanco'],
  [/mosaico tinto/, 'Mosaico Tinto', 'tinto'],
  [/chardonnay/, 'Chardonnay', 'blanco'],
  [/chenin/, 'Chenin Blanc', 'blanco'],
  [/moscato|giallo/, '1524 Moscato Giallo', 'blanco'],
  [/\bcab(ernet)?\.? ?sauv.*\bgr\b/, 'Cabernet Sauvignon GR', 'tinto'],
  [/\bcab(ernet)?\.? ?sauv/, 'Cabernet Sauvignon', 'tinto'],
  [/\bcab(ernet)?\.? ?franc/, 'Cabernet Franc GR', 'tinto'],
  [/tempranillo.*\bgr\b|tempranillo gran reserva/, 'Tempranillo GR', 'tinto'],
  [/tempranillo.*1524|1524.*tempranillo/, '1524 Tempranillo', 'tinto'],
  [/tempranillo/, 'Tempranillo', 'tinto'],
  [/grenache/, 'Grenache GR', 'tinto'],
  [/aglianico/, 'Aglianico GR', 'tinto'],
  [/petite? syrah|buholais/, 'Buholais Petite Syrah', 'tinto'],
  [/syrah/, 'Syrah Joven', 'tinto'],
  [/sel(eccion|\.)? especial/, 'Selección Especial', 'tinto'],
  [/umbral/, 'Umbral', null],
  [/piquette/, 'Petit Piquette', null],
];
const CAT_VINO = new Set(['Vinos por Copa', 'Vinos por Botella', 'Vino Para Llevar']);
// Categories that hold a few wines among other things: a glass of Pet-Nat to start, a fortified wine with dessert.
const CAT_MEZCLA = new Set(['Para Empezar', 'Postres y Fortificados']);
const CAT_COMIDA = new Set(['Quesos y Charcutería', 'Ensaladas', 'Vegetales', 'Pizzas', 'Platos Fuertes', 'Acompañamientos', 'Especialidades de temporada', 'Postres y Fortificados', 'Paquete Familiar']);
const CAT_EXPERIENCIA = new Set(['Degustaciones', 'Enoturismo', 'Picnics']);

/** A wine's name without the glass, bottle, shop or vintage Parrot adds to it. */
const sinEnvase = (t) => String(t || '').replace(/\b(copa|botella|copeo|por copa|tienda|picnic|op)\b/gi, '').replace(/\b(19|20)\d{2}\b/g, '').replace(/\s+/g, ' ').trim();
/** A dish as the menu says it: "Kale Toscano Compartir" is the Kale Toscano. */
const plato = (t) => String(t || '').replace(/\s+(compartir|individual)$/i, '').replace(/\s+/g, ' ').trim();

/** A line of a check as a wine: its name, its style and how it was served (copa, botella, llevar); null for anything
 *  else. `precio` is the line's price per unit, in cents. */
export function vinoDe(nombre, categoria, precio = 0) {
  const t = llano(nombre), regla = VINOS.find(([re]) => re.test(t));
  if (regla && !regla[1]) return null;
  if (!CAT_VINO.has(categoria) && !(CAT_MEZCLA.has(categoria) && regla)) return null;
  const forma = categoria === 'Vino Para Llevar' || /^tienda\b/.test(t) ? 'llevar'
    : /\bcopa\b|copeo/.test(t) || categoria === 'Vinos por Copa' ? 'copa'
      : /botella/.test(t) || categoria === 'Vinos por Botella' || precio >= 50000 ? 'botella' : 'copa';
  return { nombre: regla ? regla[1] : sinEnvase(nombre) || String(nombre).trim(), estilo: regla ? regla[2] : null, forma };
}

/** What the lines of one visit's checks say: wines (glasses, bottles at the table, bottles to take home), dishes and
 *  experiences. Lines: { nombre, cat, q, t } with t in cents. A dish given for free (the birthday dessert) is left out. */
export function consumoDe(lineas) {
  const vinos = new Map(), platos = new Map(), experiencias = new Map();
  for (const l of lineas) {
    const q = n(l.q), t = n(l.t); if (q <= 0) continue;
    const v = vinoDe(l.nombre, l.cat, t / q);
    if (v) { const a = vinos.get(v.nombre) || { nombre: v.nombre, estilo: v.estilo, copa: 0, botella: 0, llevar: 0 }; a[v.forma] += q; vinos.set(v.nombre, a); continue; }
    if (CAT_EXPERIENCIA.has(l.cat)) { const a = experiencias.get(l.nombre) || { nombre: String(l.nombre).trim(), q: 0 }; a.q += q; experiencias.set(l.nombre, a); continue; }
    if (CAT_COMIDA.has(l.cat) && t > 0) { const k = plato(l.nombre), a = platos.get(k) || { nombre: k, q: 0, t: 0 }; a.q += q; a.t += t; platos.set(k, a); }
  }
  return { vinos: [...vinos.values()], platos: [...platos.values()], experiencias: [...experiencias.values()] };
}

const peso = (w) => w.copa + COPAS_POR_BOTELLA * (w.botella + w.llevar);
const entero = (x) => Math.round(x * 10) / 10;

/**
 * A guest's profile from their earlier visits that have a check, most recent first: { fecha, personas, mesa, neto,
 * vinos, platos, experiencias } each. `casa` is the house's reference (referencia below), null when unknown.
 */
export function perfilDe(visitas, casa) {
  const neto = suma(visitas, (v) => n(v.neto)), personas = suma(visitas, (v) => n(v.personas));
  const porPersona = personas ? Math.round(neto / personas) : null;
  const suyos = new Map(), estilos = new Map();
  let llevar = 0;
  for (const v of visitas) for (const w of v.vinos) {
    const a = suyos.get(w.nombre) || { nombre: w.nombre, estilo: w.estilo, veces: 0, peso: 0 };
    a.veces++; a.peso += peso(w); suyos.set(w.nombre, a);
    llevar += w.llevar;
    if (ESTILOS.includes(w.estilo)) estilos.set(w.estilo, (estilos.get(w.estilo) || 0) + peso(w));
  }
  const total = [...estilos.values()].reduce((s, x) => s + x, 0), [estilo, suyo] = [...estilos].sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const u = visitas[0];
  return {
    visitas: visitas.length, neto, personas, porPersona,
    alto: !!(casa && porPersona != null && porPersona >= casa.alto),
    // the style they drink, when at least two glasses tell and six in ten of them are of it
    estilo: total >= 2 && suyo / total >= 0.6 ? estilo : null,
    llevar: entero(llevar),
    vinos: [...suyos.values()].sort((a, b) => b.veces - a.veces || b.peso - a.peso || a.nombre.localeCompare(b.nombre)).slice(0, 3)
      .map(({ nombre, estilo: e, veces }) => ({ nombre, estilo: e, veces })),
    ultima: {
      fecha: u.fecha, personas: n(u.personas) || null, mesa: u.mesa || null, neto: n(u.neto),
      vinos: [...u.vinos].sort((a, b) => peso(b) - peso(a) || a.nombre.localeCompare(b.nombre)).slice(0, 4)
        .map((w) => ({ nombre: w.nombre, copas: entero(w.copa), botellas: entero(w.botella), llevar: entero(w.llevar) })),
      platos: [...u.platos].sort((a, b) => b.q - a.q || b.t - a.t || a.nombre.localeCompare(b.nombre)).slice(0, 4).map((p) => p.nombre),
      experiencias: u.experiencias.map((x) => x.nombre),
    },
  };
}

const referencias = new WeakMap();
/**
 * The house's spend per person on dine-in checks over the last REFERENCIA_DIAS days (from the day head counts are
 * right), without IVA, and the line of the top tenth: { porPersona, alto, cuentas, desde, hasta } in cents, or null with
 * too few checks to say. Read once a day per database binding.
 */
export async function referencia(g, hoy) {
  const ya = referencias.get(g); if (ya && ya.dia === hoy) return ya.valor;
  const desde = [COMENSALES_DESDE, sumarDias(hoy, -REFERENCIA_DIAS)].sort()[1], hasta = sumarDias(hoy, -1);
  // guests as src/comensales.js counts them: the later parts of a split bill have none and are left out
  const filas = (await todos(g, `SELECT total_minor - taxes_minor AS neto, ${comensalesSql()} AS c FROM pos_orders
    WHERE order_type = 'DINE_IN' AND status <> 'VOIDED' AND customers > 0 AND total_minor > 0 AND local_date BETWEEN ? AND ?`, desde, hasta)).filter((f) => n(f.c) > 0);
  let valor = null;
  if (filas.length >= 30) {
    const pp = filas.map((f) => n(f.neto) / n(f.c)).sort((a, b) => a - b);
    valor = { porPersona: Math.round(suma(filas, (f) => n(f.neto)) / suma(filas, (f) => n(f.c))), alto: Math.round(pp[Math.min(pp.length - 1, Math.ceil(ALTO * pp.length))]), cuentas: filas.length, desde, hasta };
  }
  referencias.set(g, { dia: hoy, valor });
  return valor;
}

/**
 * The profiles of the guests of some bookings. `historial`: Map(booking id -> { previas: [{ id, fecha, estado,
 * personas, mesa }] }), the guest's earlier bookings, most recent first. Returns { casa, porReserva: Map(booking id ->
 * profile), porVisita: Map(earlier visit id -> neto) }; a guest with no earlier visit that has a check has no profile.
 */
export async function perfiles(g, historial, hoy) {
  const casa = await referencia(g, hoy).catch((e) => { console.log('referencia', String(e)); return null; });
  const visitas = new Map();
  for (const h of historial.values()) for (const v of h.previas || []) if (v.estado === 'completed' && v.fecha >= PARROT_DESDE) visitas.set(v.id, v);
  if (!visitas.size) return { casa, porReserva: new Map(), porVisita: new Map() };
  const L = await cuentasDeFechas(g, [...visitas.values()].map((v) => v.fecha));
  const cuentas = [];
  for (const id of visitas.keys()) { const a = L.porVisita.get(id); if (a) cuentas.push(...a.ids); }
  // what was ordered on those checks, 90 at a time (D1 takes up to 100 bound values); pos_items_order keeps it cheap
  const lineas = new Map();
  for (let i = 0; i < cuentas.length; i += 90) {
    const p = cuentas.slice(i, i + 90);
    for (const l of await todos(g, `SELECT order_uuid AS cuenta, item_name AS nombre, category AS cat, SUM(quantity) AS q, SUM(total_minor) AS t FROM pos_items
        WHERE status = 'ACTIVE' AND order_uuid IN (${p.map(() => '?').join(',')}) GROUP BY order_uuid, item_name, category`, ...p)) {
      if (!lineas.has(l.cuenta)) lineas.set(l.cuenta, []);
      lineas.get(l.cuenta).push(l);
    }
  }
  const porVisita = new Map();
  for (const [id, v] of visitas) {
    const a = L.porVisita.get(id); if (!a) continue;
    porVisita.set(id, { ...v, neto: a.neto, personas: v.personas || a.comensales || 0, ...consumoDe(a.ids.flatMap((c) => lineas.get(c) || [])) });
  }
  const porReserva = new Map();
  for (const [id, h] of historial) {
    const con = (h.previas || []).map((v) => porVisita.get(v.id)).filter(Boolean);
    if (con.length) porReserva.set(id, perfilDe(con, casa));
  }
  return { casa, porReserva, porVisita: new Map([...porVisita].map(([id, v]) => [id, v.neto])) };
}
