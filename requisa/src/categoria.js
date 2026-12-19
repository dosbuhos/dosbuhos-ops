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

// Layer 4 — descripción para artículos sin clave útil.
// Vendors who don't know the SAT catalogue bill under 01010101 ("no existe en el
// catálogo"), so the code layers have nothing to say. These rules only run when no
// code matched, which is why they can use broad food and hardware words that would
// misfile correctly-coded items if they sat in layer 3. First match wins; the
// non-insumo buckets come first so "pintura y mano de obra" lands in obra, not
// mantenimiento.
const SIN_CATALOGO = [
  [/\b(donativ\w*|patronato|a\.?\s?c\.?)$|\bpatronato\b|casas? de cuidado|nutrici[oó]n y vida/i, ['donativos', 0]],
  [/mano de obra|impermeabiliz(aci[oó]n|ado)|aplanado|\bmuros? de\b|tablaroca|durock|trabajos de|\bviaje\b.*(tepetate|grava|arena)|\bviaje de\b|renta de contenedor/i, ['obra', 0]],
  [/^entrega$|env[ií]o|transporte de personas/i, ['fletes', 0]],
  [/aportaci[oó]n s\/? ?cr[eé]dito|aportaci[oó]n/i, ['impuestos', 0]],
  [/promocional|serigraf[ií]a/i, ['empaque', 1]],
  [/servicio|reparaci[oó]n|mantenimiento de|atenci[oó]n dental|manejo de muestras|membres[ií]a|\bplan\b.*renovaci[oó]n|acceso a sal[oó]n|recargas? telef|cargo por pago|descuento o bonificaci[oó]n/i, ['servicios', 0]],
  [/equipo de purificaci[oó]n|refrigerador|lector de huella|escalera de/i, ['capex', 0]],
  // Bodega: tiras de prueba, botella, tapones de vino y conexiones sanitarias tri-clamp.
  [/\btest de\b|\btiras\b|botella vac[ií]a|bordalesa|tap[oó]n (scott|diam)|\bdiam\b|tri[- ]?clamp|probeta/i, ['bodega', 1]],
  [/\b(gorra|camisa|playera|mandil|filipina|delantal)\b/i, ['uniformes', 1]],
  [/alimento para (perro|gato|dog)|alime?to para gato|whiskas|wiskas|croqueta|mature dog|nature.?s dom/i, ['jardin', 1]],
  [/scotch brite|\bfibra\b|guantes?\b|axion|mr\.? m[uú]sculo|clorizide|papel higi[eé]nico|aromatizante|cortina de ba[ñn]o/i, ['limpieza', 1]],
  [/opalina|couche|cuaderno|\bclip\b/i, ['oficina', 1]],
  [/estuco|sika|impersika|elasto|vaportite|v[aá]lvula|materiales hidr[aá]ulicos|\bpija\b|broca|\bdisco\b|yeso|no m[aá]s clavos|resistol|poliflex|reducci[oó]n pvc|tap[oó]n (hembra|macho)|galvanizado|extensi[oó]n el[eé]ctrica|l[aá]mpara|lente de seguridad|carga sif[oó]n|carb[oó]n|mecate/i, ['mantenimiento', 1]],
  [/contenedor|reyma|aluminio|ziploc|charola|coctelera|decantador|sacacorchos|saca corchos|termo\b|term[oó]metro de refrigerador|canasta|palillos/i, ['cocina', 1]],
  // Comida: la cocina compra por nombre de producto, sin clave. Lista amplia a propósito.
  [/\b(pato|pollo|pechuga|pavo|milanesa|res|cerdo|chicharr[oó]n|jam[oó]n|charcuter\w*|pastrami|corned beef|sabanita|filete|salm[oó]n|at[uú]n|anchoas?|camar[oó]n|caviar|quesos?|naranjas?|r[aá]banos?|azafr[aá]n|tamarindo|piloncillo|frutas|foie gras+|almejas?|albahaca|eneldo|pl[aá]tanos?|camote|habas?|granadas?|leche|lechera|crema|mantequilla|huevos?|tofu|lim[oó]n|guayaba|manzana|higo|fresa|frambuesa|zarzamora|mora|pi.a|mango|betabel|calabaza|jitomate|tomate|zanahoria|ch[ií]charo|edamame|col de bruselas|coliflor|pepino|pimiento|jud[ií]a|ajo|hongo|nuez|maracuy[aá]|pulpa|cous ?cous|arroz|pasta|udon|tortellon\w*|tortillas?|masa|pan|bollos|sourdough|croissant|gorditas|churr\w*|chocolate|az[uú]car|jarabe|mayonesa|tahini|tzatziki|chiles?|alcaparras|pepinillo|sazonador|caldo|gomitas|papas|jugo)\b/i, ['cocina', 1]],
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

  for (const [patron, [categoria, es_insumo]] of SIN_CATALOGO) {
    if (patron.test(texto)) {
      return { categoria, es_insumo, regla: 'sin_catalogo:' + patron.source.slice(0, 24) };
    }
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

// A hand assignment from the item sheet. The client says which bucket; whether that
// bucket is an insumo is decided here, so a sheet can't put a service in the price list
// by sending es_insumo: 1. sin_clasificar is where the rules leave things, not a choice.
export function asignacion(categoria) {
  if (AREAS.some(([k]) => k === categoria)) return { categoria, es_insumo: 1 };
  if (NO_INSUMO.some(([k]) => k === categoria) && categoria !== 'sin_clasificar') return { categoria, es_insumo: 0 };
  return null;
}
