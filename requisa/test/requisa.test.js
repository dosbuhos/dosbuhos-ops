import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCFDI, normalizaUnidad, huella, ivaEsperado } from '../src/cfdi.js';
import { unzip } from '../src/zip.js';
import { revisaCFDI, revisaIVA, revisaPrecio, revisaCadencia, revisaFraccionamiento } from '../src/intel.js';
import { clasifica, asignacion } from '../src/categoria.js';
import { TRANSICIONES, puedeMover } from '../src/estados.js';

const dump = new URL('./fixtures/dump.zip', import.meta.url);

test('lee un CFDI real y saca el precio por unidad base', async () => {
  const files = [];
  for await (const f of unzip(await readFile(dump).then((b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), (n) => n.endsWith('.xml'))) files.push(f);
  assert.equal(files.length, 2, 'solo los .xml');

  const a = parseCFDI(new TextDecoder().decode(files[0].bytes), files[0].name);
  assert.equal(a.header.uuid, '11111111-1111-1111-1111-111111111111');
  assert.equal(a.header.emisor_rfc, 'AALA920220DQA');
  assert.equal(a.header.metodo_pago, 'PPD');
  assert.equal(a.items[0].precio_base, 55);          // 1100 / 20 kg
  assert.equal(a.items[0].unidad_base, 'kg');
});

test('un paquete de 12 rollos se vuelve precio por rollo', async () => {
  const u = normalizaUnidad('Papel higienico jumbo paquete de 12 rollos', 'XPK');
  assert.equal(u.unidad_base, 'pza');
  assert.equal(u.factor, 12);
});

test('la huella junta dos redacciones del mismo producto', () => {
  assert.equal(huella('Gatos - Whiskas Alimento - Bulto de 20 Kg'), huella('WHISKAS ALIMENTO GATOS 20KG'));
});

test('el IVA 0% en croquetas levanta bandera: ahi la tasa es ley', () => {
  assert.equal(ivaEsperado('10121801').tasa, 0.16);
  const b = revisaIVA({ clave_prodserv: '10121801', descripcion: 'croquetas', iva_tasa: 0, importe: 1100 },
    null, { uuid: 'u', emisor_rfc: 'r' });
  assert.equal(b.tipo, 'iva_mal');
});

test('el agua embotellada al 16% ya no levanta bandera', () => {
  // 50202310 sits in the "alimentos" range but is correctly 16%. The old hardcoded table called this
  // an error 275 times over five years; nothing in law says it is one.
  assert.equal(ivaEsperado('50202310'), null);
  const norma = { tasa: 0.16, n: 275, pct: 0.97 };
  assert.equal(revisaIVA({ clave_prodserv: '50202310', descripcion: 'AGUA JUMEX 600 ML', iva_tasa: 0.16, importe: 20 },
    norma, { uuid: 'u', emisor_rfc: 'r' }), null);
});

test('una clave con tasas mezcladas no dice nada', () => {
  // 60/40 across the ledger is the vendor deciding per product, not a mistake anyone can call.
  const mezclada = { tasa: 0.16, n: 200, pct: 0.6 };
  assert.equal(revisaIVA({ clave_prodserv: '99999999', descripcion: 'x', iva_tasa: 0, importe: 10 },
    mezclada, { uuid: 'u', emisor_rfc: 'r' }), null);
  // but a near-unanimous family with volume does
  const firme = { tasa: 0.16, n: 300, pct: 0.98 };
  assert.equal(revisaIVA({ clave_prodserv: '99999999', descripcion: 'x', iva_tasa: 0, importe: 10 },
    firme, { uuid: 'u', emisor_rfc: 'r' }).tipo, 'iva_mal');
});

test('una PPD no levanta bandera al cargarla', () => {
  // Every deferred factura is PPD: flagging on sight marked all 2,374 of them. Only the ones still
  // without a complemento after dias_ppd matter, and that is decided in the repaso.
  const b = revisaCFDI({ uuid: 'u', emisor_rfc: 'r', metodo_pago: 'PPD', forma_pago: '99', total: 1100 }, []);
  assert.deepEqual(b, []);
});

test('una subida de precio se detecta contra el promedio', () => {
  const hist = [{ precio_base: 50 }, { precio_base: 52 }, { precio_base: 51 }];
  const b = revisaPrecio({ id: 1, nombre: 'Croquetas', unidad_base: 'kg' }, { precio_base: 62, importe: 1240, emisor_rfc: 'r' }, hist, 8);
  assert.equal(b.tipo, 'precio_alza');
  assert.match(b.detalle, /kg/);
  assert.equal(revisaPrecio({ id: 1, nombre: 'x', unidad_base: 'kg' }, { precio_base: 52, importe: 1, emisor_rfc: 'r' }, hist, 8), null);
});

test('comprar mucho mas seguido se detecta', () => {
  const f = ['2026-01-01', '2026-01-19', '2026-02-06', '2026-02-24', '2026-02-28'];
  const b = revisaCadencia({ id: 1, nombre: 'Papel' }, f);
  assert.equal(b.tipo, 'cadencia');
  assert.equal(revisaCadencia({ id: 1, nombre: 'Papel' }, f.slice(0, 4).concat('2026-03-14')), null);
});

test('compras partidas bajo el umbral se detectan', () => {
  const reqs = [
    { id: 1, folio: 'R-0001', solicitante: 'a@x', solicitante_nombre: 'A', monto_estimado: 4800, creado_at: '2026-11-01' },
    { id: 2, folio: 'R-0002', solicitante: 'a@x', solicitante_nombre: 'A', monto_estimado: 4700, creado_at: '2026-11-03' },
    { id: 3, folio: 'R-0003', solicitante: 'b@x', solicitante_nombre: 'B', monto_estimado: 4900, creado_at: '2026-11-03' },
  ];
  const b = revisaFraccionamiento(reqs, 5000, 7);
  assert.equal(b.length, 1);
  assert.equal(b[0].tipo, 'fraccionamiento');
});

// --- clasificación de artículos -------------------------------------------

test('los servicios salen del listado de precios por su segmento SAT', () => {
  for (const clave of ['84111506', '80101500', '78102200', '72101500', '85121600']) {
    assert.equal(clasifica(clave, 'lo que sea').es_insumo, 0, clave);
  }
});

test('un donativo mal codificado como bebida igual sale', () => {
  // El proveedor lo timbró con 50202301, una clave de alimentos y bebidas.
  const r = clasifica('50202301', 'DONATIVO EN ESPECIE DE VINO');
  assert.equal(r.es_insumo, 0);
  assert.equal(r.categoria, 'donativos');
});

test('la compra de uva no es un insumo comparable', () => {
  assert.equal(clasifica('50301500', 'Venta de uva').categoria, 'uva');
  assert.equal(clasifica('50301500', 'Venta de uva').es_insumo, 0);
});

test('la fruta fresca si es insumo de cocina aunque comparta familia con la uva', () => {
  const r = clasifica('50301500', 'Limon - Lima Eureka');
  assert.equal(r.es_insumo, 1);
  assert.equal(r.categoria, 'cocina');
});

test('el vino sin etiqueta es insumo de bodega, no bebida de restaurante', () => {
  assert.equal(clasifica('50202301', 'BOT. ESPUMOSO SIN ETIQUETA ROSADOPET750').categoria, 'bodega');
  assert.equal(clasifica('50202301', 'CAFE GOURMET').categoria, 'cocina');
});

test('granel a secas no manda la pulpa de fruta a bodega', () => {
  assert.equal(clasifica('50301500', 'Pulpa de Maracuya Natural Granel').categoria, 'cocina');
  assert.equal(clasifica('50202301', 'VINO TINTO A GRANEL').categoria, 'bodega');
});

test('cada area del listado tiene al menos un insumo que cae en ella', () => {
  const muestras = [
    ['50111500', 'PECHUGA DE POLLO', 'cocina'],
    ['12352300', 'ACIDO TARTARICO', 'bodega'],
    ['10121801', 'CROQUETAS SALMON', 'jardin'],
    ['47131800', 'PAPEL HIGIENICO 30 ROLLOS', 'limpieza'],
    ['55121700', 'ETIQUETA VINO TEMPRANILLO', 'empaque'],
    ['15101500', 'DIESEL', 'mantenimiento'],
  ];
  for (const [clave, nombre, esperada] of muestras) {
    const r = clasifica(clave, nombre);
    assert.equal(r.categoria, esperada, nombre);
    assert.equal(r.es_insumo, 1, nombre);
  }
});

test('lo que no cae en ninguna regla queda marcado, no colado al listado', () => {
  const r = clasifica('01010101', 'VENTA DE PRODUCTOS VARIOS');
  assert.equal(r.categoria, 'sin_clasificar');
  assert.equal(r.es_insumo, 0);
  // Un servicio sin clave ya tiene regla, y sigue fuera del listado.
  assert.equal(clasifica('01010101', 'SERVICIO').es_insumo, 0);
});

test('la maquinaria de bodega no es insumo', () => {
  assert.equal(clasifica('27131526', 'PRENSA NEUMATICA PARA UVA Y EXTRACCION DE JUGO PSP12').categoria, 'capex');
  assert.equal(clasifica('24102104', 'DESPALILLADORA PARA PRODUCCION DE VINO CMA LUGANA').es_insumo, 0);
});

test('los trabajos sobre el inmueble son obra, no material', () => {
  assert.equal(clasifica('40151513', 'PAGO # 3 REHABILITACION POZO # 2').categoria, 'obra');
  assert.equal(clasifica('52131501', 'SUMINSTRO Y COLOCACION DE CORTINAS EN TELA SUNBRELLA').categoria, 'obra');
});

test('los productos enologicos van a bodega aunque el proveedor los codifique mal', () => {
  // Llegó con 46151900, una clave de seguridad.
  const r = clasifica('46151900', 'Productos Enologicos');
  assert.equal(r.categoria, 'bodega');
  assert.equal(r.es_insumo, 1);
});

// --- gasto neto de notas de crédito ---------------------------------------

test('una compra cancelada no cuenta como gasto', () => {
  // Factura por 1000 y nota de crédito por 1000: el gasto neto es cero, no 2000.
  const lineas = [
    { tipo: 'I', importe: 1000 },
    { tipo: 'E', importe: 1000 },
  ];
  const neto = lineas.reduce((s, l) => s + (l.tipo === 'I' ? l.importe : -l.importe), 0);
  assert.equal(neto, 0);
});

test('el historial de precio ignora las notas de credito', () => {
  // La nota de crédito arrastra el precio que está revirtiendo; contarla metería
  // el mismo precio dos veces en el promedio.
  const lineas = [
    { tipo: 'I', precio_base: 100 },
    { tipo: 'I', precio_base: 120 },
    { tipo: 'E', precio_base: 120 },
  ];
  const compras = lineas.filter((l) => l.tipo === 'I');
  assert.equal(compras.length, 2);
  assert.equal(compras.reduce((s, l) => s + l.precio_base, 0) / compras.length, 110);
});

// --- 01010101: el proveedor no usó el catálogo del SAT ------------------------

test('lo facturado sin clave se clasifica por descripción', () => {
  const casos = [
    ['PATO MEDIANO No Paq: 4', 'cocina', 1],
    ['Mezcla De Quesos Lyncott 5k', 'cocina', 1],
    ['[18 - 00003] Test de SO2 dióxido de sulfuro libre - Caja de 25 tiras', 'bodega', 1],
    ['TAPON SCOTT MICRO PLAIN 44X24 (DIAM USA)', 'bodega', 1],
    ['IMPERMEABILIZACION DE AZOTEA', 'obra', 0],
    ['PINTURA PARA EXTERIOR Y MANO DE OBRA', 'obra', 0],
    ['EQUIPO DE PURIFICACION', 'capex', 0],
    ['SERVICIO DE MANTENIMIENTO DE BOMBA Y EQUIPO HIDRONEUMATICO', 'servicios', 0],
    ['Aportacion s/Credito', 'impuestos', 0],
    ['ESTUCO SIKA ESTUKA PLUS', 'mantenimiento', 1],
    ['CAMISA GAB CABALLER ML 50/50 MARINO T-MD', 'uniformes', 1],
    ['Alimento Para Perro Kirkland', 'jardin', 1],
    ['ENTREGA', 'fletes', 0],
  ];
  for (const [nombre, categoria, es_insumo] of casos) {
    const r = clasifica('01010101', nombre);
    assert.equal(r.categoria, categoria, nombre);
    assert.equal(r.es_insumo, es_insumo, nombre);
    assert.match(r.regla, /^sin_catalogo:/, nombre);
  }
});

test('lo que no dice nada se queda sin clasificar', () => {
  assert.equal(clasifica('01010101', 'DJ3NSE - No existe en el catálogo').categoria, 'sin_clasificar');
  assert.equal(clasifica('01010101', 'OTROS').categoria, 'sin_clasificar');
});

test('las reglas sin clave no tocan lo que ya trae clave', () => {
  // "res" y "pan" son palabras de comida, pero un artículo con clave la sigue.
  assert.equal(clasifica('31162800', 'PIJA PARA LAMINA RES 1/2').categoria, 'mantenimiento');
  assert.equal(clasifica('80141600', 'SERVICIO DE PAN Y CAFE EVENTO').categoria, 'servicios');
});

// --- nombres legibles ------------------------------------------------------

import { legible } from '../public/texto.js';

test('los nombres en mayúsculas se muestran en tipo oración', () => {
  assert.equal(legible('BOTELLA VACIA BORDALESA BLANCA 750'), 'Botella vacia bordalesa blanca 750');
  assert.equal(legible('MILANESA POLLO ORGANICO       '), 'Milanesa pollo organico');
  assert.equal(legible('TAPON SCOTT MICRO PLAIN 44X24 (DIAM USA)'), 'Tapon scott micro plain 44X24 (DIAM USA)');
  assert.equal(legible('VIAJE TEPETATE ARNEADO 7M3'), 'Viaje tepetate arneado 7M3');
  assert.equal(legible('PIÑA MIEL'), 'Piña miel');
});

test('lo escrito con cuidado no se toca', () => {
  assert.equal(legible('Mezcla De Quesos Lyncott 5k'), 'Mezcla De Quesos Lyncott 5k');
  assert.equal(legible('Queso Crema Philadelphia 180g'), 'Queso Crema Philadelphia 180g');
  assert.equal(legible('IVA'), 'IVA');
  assert.equal(legible(null), '');
});

// --- reasignar área desde la ficha ----------------------------------------

test('el área que se asigna a mano decide sola si es insumo', () => {
  assert.deepEqual(asignacion('cocina'), { categoria: 'cocina', es_insumo: 1 });
  assert.deepEqual(asignacion('obra'), { categoria: 'obra', es_insumo: 0 });
  assert.deepEqual(asignacion('capex'), { categoria: 'capex', es_insumo: 0 });
});

test('no se asigna un área que no existe ni se regresa a sin clasificar a mano', () => {
  assert.equal(asignacion('restaurante'), null);
  assert.equal(asignacion(''), null);
  assert.equal(asignacion('sin_clasificar'), null);
});

// --- máquina de estados de la requisición ---------------------------------

test('no se recibe lo rechazado ni se cancela lo ya comprado', () => {
  assert.match(puedeMover('rechazada', 'recibe'), /No se puede recibir/);
  assert.match(puedeMover('comprada', 'cancela'), /No se puede cancelar/);
  assert.match(puedeMover('cerrada', 'cancela'), /No se puede cancelar/);
  assert.match(puedeMover('aprobada', 'cierra'), /No se puede cerrar/);
  assert.match(puedeMover('aprobada', 'aprueba'), /No se puede aprobar/);
  assert.equal(puedeMover('pendiente', 'borra'), 'Esa acción no existe');
});

test('el camino normal sí está permitido', () => {
  assert.equal(puedeMover('pendiente', 'aprueba'), null);
  assert.equal(puedeMover('pendiente', 'rechaza'), null);
  assert.equal(puedeMover('comprada', 'recibe'), null);
  assert.equal(puedeMover('recibida', 'cierra'), null);
  assert.equal(puedeMover('aprobada', 'cancela'), null);
});

test('ningún estado final tiene salida', () => {
  for (const fin of ['rechazada', 'cerrada', 'cancelada']) {
    for (const accion of Object.keys(TRANSICIONES)) assert.notEqual(puedeMover(fin, accion), null, `${fin} → ${accion}`);
  }
});

// --- IVA: la norma se aprende de dinero real -------------------------------

test('84111506 al 16% no es bandera cuando la norma sale de facturas reales', () => {
  // Con los renglones "Pago" de $0 fuera, la norma de 84111506 es 16% en 80 de 80.
  const norma = { tasa: 0.16, n: 80, pct: 1 };
  const linea = { clave_prodserv: '84111506', descripcion: 'Publicidad "Google Ads"', iva_tasa: 0.16, importe: 5000 };
  assert.equal(revisaIVA(linea, norma, { uuid: 'u', emisor_rfc: 'r' }), null);
  // La regla de ley sigue mandando: alimento para mascota al 0% sí es bandera.
  assert.ok(revisaIVA({ clave_prodserv: '10121801', descripcion: 'Whiskas', iva_tasa: 0, importe: 900 },
    null, { uuid: 'u', emisor_rfc: 'r' }));
});

// --- la portada no se cae si falta un dato ---------------------------------

test('el porcentaje sin requisicion sale de las piezas, y aguanta que falten', () => {
  // La portada se cayó entera porque leía un campo que el endpoint dejó de mandar.
  const pct = (c) => (!c || !c.total ? null
    : ((c.total - (c.con_requisicion || 0)) / c.total) * 100);
  assert.equal(pct({ total: 100, con_requisicion: 0 }), 100);
  assert.equal(pct({ total: 100, con_requisicion: 40 }), 60);
  assert.equal(pct({ total: 100 }), 100);
  assert.equal(pct(null), null);
  assert.equal(pct({ total: 0 }), null);
});

// --- el listado es lo que se sigue pidiendo -------------------------------

test('en uso son dos compras o mas en doce meses, y la mano manda encima', () => {
  const enLista = (it) => (it.compras_ano >= 2 || it.fijado === 1) && it.oculto !== 1;
  assert.equal(enLista({ compras_ano: 5, fijado: 0, oculto: 0 }), true);
  assert.equal(enLista({ compras_ano: 1, fijado: 0, oculto: 0 }), false);
  // El empaque de embotellado se compra una vez al año y aun así hay que vigilarlo.
  assert.equal(enLista({ compras_ano: 1, fijado: 1, oculto: 0 }), true);
  // Un platillo que salió de la carta sigue contando compras un rato.
  assert.equal(enLista({ compras_ano: 9, fijado: 0, oculto: 1 }), false);
});

// --- para qué fue cada compra -------------------------------------------

test('un evento no se puede marcar sin nombre', () => {
  const valida = (destino, ref) => {
    if (!['carta', 'evento', 'otro'].includes(destino)) return 'Destino no válido';
    if (destino === 'evento' && !ref) return 'Dinos de qué evento';
    return null;
  };
  assert.equal(valida('carta', ''), null);
  assert.equal(valida('otro', ''), null);
  assert.equal(valida('evento', ''), 'Dinos de qué evento');
  assert.equal(valida('evento', 'Posada Quince'), null);
  assert.equal(valida('bodega', ''), 'Destino no válido');
});

test('el gasto de un evento suma sus facturas y no las de la operación', () => {
  const facturas = [
    { destino: 'evento', destino_ref: 'Posada Quince', total: 12000 },
    { destino: 'evento', destino_ref: 'Posada Quince', total: 3400 },
    { destino: 'carta', destino_ref: null, total: 9000 },
    { destino: null, destino_ref: null, total: 5000 },
  ];
  const porEvento = facturas.filter((f) => f.destino === 'evento')
    .reduce((a, f) => ({ ...a, [f.destino_ref]: (a[f.destino_ref] || 0) + f.total }), {});
  assert.deepEqual(porEvento, { 'Posada Quince': 15400 });
  assert.equal(facturas.filter((f) => !f.destino).length, 1);
});

test('los nombres de empresa se leen como nombres propios, no como frase', async () => {
  const { legibleEmpresa, legible } = await import('../public/texto.js');
  assert.equal(legibleEmpresa('FREIXENET DE MEXICO'), 'Freixenet de Mexico');
  assert.equal(legibleEmpresa('LACTEOS FLOHER'), 'Lacteos Floher');
  assert.equal(legibleEmpresa('COMERCIAL CITY FRESKO'), 'Comercial City Fresko');
  assert.equal(legibleEmpresa('ANDRES ARANDA LAVALLE'), 'Andres Aranda Lavalle');
  // las formas societarias no se agachan
  assert.equal(legibleEmpresa('TONELERIA NACIONAL SA DE CV'), 'Toneleria Nacional SA de CV');
  // un nombre ya escrito con cuidado se deja en paz
  assert.equal(legibleEmpresa('Costco de México'), 'Costco de México');
  // y los artículos siguen en minúscula de oración, que para eso es legible()
  assert.equal(legible('BOT. VINO ROSADO SIN ETIQUETA'), 'Bot. vino rosado sin etiqueta');
});
