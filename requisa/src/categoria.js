// Clasificación de artículos: ¿es un insumo que compramos, y de qué área?
//
// Precios only makes sense for things we buy repeatedly and can compare on price.
// Services, donations, advances, well-drilling estimates and the grape contract all
// carry a price in the CFDI but none of them belongs in a price list.
//
// Three layers. A manual assignment beats a description rule, which beats a code,
// because vendors miscode constantly: DONATIVO EN ESPECIE DE VINO arrives under
// 5020, a food-and-drink code. Within the description layer the first match wins,
// so the exclusions are listed before the winery reclassifications.
//
// Every assignment records which rule produced it, so a wrong call is traceable
// instead of mysterious.

// Layer 1 — SAT segment (first 2 digits of ClaveProdServ).
// 70 through 94 are the services block in the SAT catalogue. None of it is a good.
const SEGMENTO = {
  '10': ['jardin', 1],      // material vivo vegetal y animal: planta, fertilizante, alimento de animales
  '11': ['mantenimiento', 1],
  '12': ['bodega', 1],      // productos químicos: enología y tratamiento
  '13': ['mantenimiento', 1],
  '14': ['limpieza', 1],    // papel
  '15': ['mantenimiento', 1], // combustibles, lubricantes
  '20': ['capex', 0],
  '21': ['capex', 0],
  '22': ['capex', 0],
  '23': ['capex', 0],
  '24': ['empaque', 1],
  '25': ['capex', 0],
  '26': ['capex', 0],
  '27': ['mantenimiento', 1],
  '30': ['mantenimiento', 1],
  '31': ['mantenimiento', 1],
  '32': ['mantenimiento', 1],
  '39': ['mantenimiento', 1],
  '40': ['mantenimiento', 1],
  '41': ['bodega', 1],      // laboratorio y medición
  '42': ['capex', 0],
  '43': ['oficina', 1],
  '44': ['oficina', 1],
  '45': ['oficina', 1],
  '46': ['mantenimiento', 1],
  '47': ['limpieza', 1],
  '48': ['cocina', 1],
  '50': ['cocina', 1],      // alimentos y bebidas; la familia de 4 dígitos afina
  '52': ['cocina', 1],
  '53': ['uniformes', 1],
  '55': ['empaque', 1],     // impresos: etiquetas, corchos impresos
  '56': ['capex', 0],
  '60': ['capex', 0],     // instrumentos, arte y material educativo
  '49': ['capex', 0],
  '51': ['mantenimiento', 1], // farmacia y veterinaria
  '54': ['capex', 0],
  '95': ['obra', 0],          // terrenos, edificios y estructuras
};

// Layer 2 — familia (first 4 digits), where the segment is too coarse.
const FAMILIA = {
  '5020': ['cocina', 1],    // bebidas: café, cerveza y refrescos del restaurante
  '5030': ['cocina', 1],    // frutas y verduras frescas
  '4710': ['limpieza', 1],
  '1010': ['jardin', 1],
  '1011': ['jardin', 1],
  '1012': ['jardin', 1],    // alimento para animales
  '1017': ['jardin', 1],    // fertilizantes
};

// Layer 3 — descripción. Catches what the codes get wrong.
// Order matters: first match wins within this layer.
const DESCRIPCION = [
  [/donativ|donaci[oó]n/i, ['donativos', 0]],
  [/anticipo/i, ['anticipos', 0]],
  [/estimaci[oó]n|perforaci[oó]n del pozo|obra civil/i, ['obra', 0]],
  [/\bflete\b|paqueter[ií]a|freight|transporte de pasajeros/i, ['fletes', 0]],
  [/venta de uva|^uva$|^uvas?\b.*(cab|sav|syrah|tempranillo|merlot|malbec)/i, ['uva', 0]],
  [/servicios? contables|asesor[ií]a|honorarios|prestaci[oó]n de servicio/i, ['servicios', 0]],
  [/cuotas? (imss|infonavit)|impuesto|predial|derechos? de/i, ['impuestos', 0]],
  [/renta del|arrendamiento|comisiones/i, ['servicios', 0]],
  [/propina|gratificaci[oó]n/i, ['servicios', 0]],
  // Obra y trabajos sobre el inmueble, aunque el proveedor los codifique como material.
  // "SUMINSTRO" sin la i aparece tal cual en las facturas: las reglas aguantan el typo.
  [/rehabilitaci[oó]n|y colocaci[oó]n|colocaci[oó]n de|instalaci[oó]n de|^pago\s*#/i, ['obra', 0]],
  // Maquinaria de bodega: se compra una vez y no se compara contra el mercado.
  [/\b(prensa|despalilladora|despalillad|llenadora|etiquetadora|encorchadora|bomba de trasiego|molino|chiller|tanque de acero)\b/i, ['capex', 0]],
  // Vino sin etiqueta y a granel es insumo de bodega, no bebida de restaurante.
  // "granel" por sí solo no basta: también hay pulpa de fruta a granel para cocina.
  [/sin etiqueta|s\/etiq/i, ['bodega', 1]],
  [/(vino|espumoso|tinto|blanco|rosado|mosto)[^,;]{0,30}granel/i, ['bodega', 1]],
  [/\b(mosto|barrica|levadura|corcho|c[aá]psula|tap[oó]n corona)\b/i, ['bodega', 1]],
  [/enol[oó]gic|bentonita|anh[ií]drido sulfuroso|metabisulfito|[aá]cido t[aá]rtarico|[aá]cido tart[aá]rico/i, ['bodega', 1]],
];

// Items whose spend is large enough that a wrong call costs real money.
// Keyed by the exact item name so a hand decision survives re-classification.
const MANUAL = {
  'Venta de uva': ['uva', 0],
};

const SIN_CLASIFICAR = ['sin_clasificar', 0];

export function clasifica(clave, nombre) {
  const texto = nombre || '';

  if (Object.prototype.hasOwnProperty.call(MANUAL, texto)) {
    const [categoria, es_insumo] = MANUAL[texto];
    return { categoria, es_insumo, regla: 'manual' };
  }

  for (const [patron, [categoria, es_insumo]] of DESCRIPCION) {
    if (patron.test(texto)) {
      return { categoria, es_insumo, regla: 'descripcion:' + patron.source.slice(0, 24) };
    }
  }

  const c = (clave || '').padEnd(8, '0');
  const seg = c.slice(0, 2);
  const fam = c.slice(0, 4);

  if (seg >= '70' && seg <= '94') {
    return { categoria: 'servicios', es_insumo: 0, regla: 'segmento:' + seg };
  }
  if (Object.prototype.hasOwnProperty.call(FAMILIA, fam)) {
    const [categoria, es_insumo] = FAMILIA[fam];
    return { categoria, es_insumo, regla: 'familia:' + fam };
  }
  if (Object.prototype.hasOwnProperty.call(SEGMENTO, seg)) {
    const [categoria, es_insumo] = SEGMENTO[seg];
    return { categoria, es_insumo, regla: 'segmento:' + seg };
  }

  const [categoria, es_insumo] = SIN_CLASIFICAR;
  return { categoria, es_insumo, regla: 'sin_regla' };
}

// Areas people pick from in the app, in the order they appear.
export const AREAS = [
  ['cocina', 'Cocina'],
  ['bodega', 'Bodega'],
  ['jardin', 'Jardín y viñedo'],
  ['mantenimiento', 'Mantenimiento'],
  ['limpieza', 'Limpieza'],
  ['empaque', 'Empaque y etiquetas'],
  ['oficina', 'Oficina'],
  ['uniformes', 'Uniformes'],
];

// Buckets that are not insumos, shown only in the "Fuera del listado" view.
export const NO_INSUMO = [
  ['servicios', 'Servicios'],
  ['obra', 'Obra'],
  ['uva', 'Compra de uva'],
  ['fletes', 'Fletes'],
  ['donativos', 'Donativos'],
  ['anticipos', 'Anticipos'],
  ['impuestos', 'Impuestos y cuotas'],
  ['capex', 'Equipo y activo fijo'],
  ['sin_clasificar', 'Sin clasificar'],
];
