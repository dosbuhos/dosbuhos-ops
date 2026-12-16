import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, DIR, REP, HOY } from './modelo.js';
import * as fy from '../public/n/kit/fy.js';
import { PHONES, DESKS } from '../public/n/kit/marcos.js';
import { leads, leadsComp, leadsTel, leadFichaTel, puedeAgregarLead, enPulso, lugares, lugarDe, valorLugar, prospectosComp, lugarFichaTel, zonas, zonasComp, zonasTel, zonasDirTel, estadosUsa, usaComp, usaTel, distribComp, distribTel } from '../public/n/prospectos.js';
import { FORMAS } from '../public/n/formas.js';
import { abreForma, falta } from '../public/n/forma.js';

test('fed its sample, each screen of Prospectos is its frame of the canvas', () => {
  const tel = { e_p_dir_leads: fy.leads_tel, e_p_lead_ficha: fy.lead_ficha_tel, e_p_zonas: fy.zonas_tel, e_p_dir_zonas: fy.zonas_dir_tel, e_p_dir_usa: fy.usa_tel, e_p_distrib: fy.distrib_tel, e_p_prosp_ficha: fy.prospecto_ficha_tel };
  const comp = { f_d_leads: fy.leads_comp, f_d_zonas: fy.zonas_comp, f_d_prospectos: fy.prospectos_comp, f_d_usa: fy.usa_comp, f_d_distrib: fy.distrib_comp };
  for (const [m, f] of Object.entries(tel)) assert.deepEqual(f(), PHONES[m](), m);
  for (const [m, f] of Object.entries(comp)) assert.equal(f(), DESKS[m](), m);
});

test('the leads: the oldest first, each worth what Pulso reckoned or a typical first order, and a rep sees his own', () => {
  const D = modelo(DIR), R = modelo(REP), L = leads(D);
  assert.deepEqual(L.map((x) => [x.id, x.canal, x.dias, x.de, x.sinAvance, x.contactado, x.valor, x.dePulso]), [['cb:3', 'Chat', 6, 'José Luis', false, true, 17500, false], ['cb:1', 'Chat', 4, '', true, false, 38000, true],
    ['mn:4', 'A mano', 2, 'Carlos', false, true, 4200, true], ['gm:2', 'Correo', 1, 'José Luis', true, false, 17500, false]]);
  assert.deepEqual([L[0].tel, L[1].mail, L[2].mail], ['4155550142', 'compras@montana.example', ''], 'a number or an address out of what the person left; never a piece of markup');
  const d = leadsComp(D);
  assert.deepEqual(d.banda.map((b) => [b.l, b.v, b.tono]), [['Sin dueño', '1', 'r'], ['En proceso', '2', null], ['Valor estimado abierto', '$55,500', null], ['Sin respuesta', '4 días', 'r']]);
  assert.deepEqual([d.filtros, d.filtro, d.boton, d.filas.map((f) => [f.llego, f.nombre, f.por, f.valor, f.dueno[0], f.sel, f.k])], [[['Sin avance', 2, 'r'], ['En proceso', 2, 'a'], ['Todos', 4, 'n']], 'Sin avance', 'Nuevo lead',
    [['hace 4 días', 'Grupo Montaña', 'Chat', '$38,000', 'Sin dueño', true, 'cb:1'], ['ayer', 'Andrea Solís', 'Correo', '$17,500', 'De José Luis', false, 'gm:2']]]);
  // Dirección hands a lead out, may say it was contacted, and sees its conversation in Pulso
  assert.deepEqual([d.ficha.principal, d.ficha.acciones, d.ficha.enlaces.map((e) => e[0]), d.ficha.descartar, d.ficha.celdas], [['Asignar a alguien', 'users'], [['Correo', 'mail']], ['Ya lo contacté', 'Ver la conversación', 'Pasarlo a cuenta'], 'No aplica',
    [['Valor estimado', '$38,000', 'según Pulso', false], ['Sin respuesta', '4 días', 'la meta es 1 día', true]]]);
  assert.equal(enPulso('cb:1'), 'https://apps.dosbuhos.com/reservaciones/#c/30/conv/cb%3A1');
  const p = leadsComp(D, { filtro: 'Todos', elegido: 'mn:4' }).ficha;
  assert.deepEqual([p.antes, p.sub, p.celdas[1], p.enlaces[0][0]], ['A mano · llegó el 14 dic', 'pablo@&lt;reyes&gt;.example', ['Estado', 'Contactado', '', false], 'Anotar otro contacto']);
  // with a task, the card says whose and for when, and there is nothing left to hand out
  D.tareas.push({ id: 99, persona: 'Daniel', titulo: 'Llamar a <Montaña>', vence: '2026-12-18', estado: 'pendiente', lead: 'cb:1' });
  const t = leadsComp(D, { filtro: 'Todos', elegido: 'cb:1' });
  assert.deepEqual([t.ficha.principal, t.ficha.hacer, t.ficha.celdas[1], t.filtros[0][1]], [null, 'Tarea de Daniel para el 18 dic: Llamar a &lt;Montaña&gt;', ['Estado', 'Con tarea', 'para el 18 dic', false], 1]);
  // a rep: only his, in his voice, and what he may do with one
  const r = leadsComp(R);
  assert.deepEqual([r.banda.map((b) => [b.l, b.v]), r.filas.map((f) => [f.nombre, f.dueno[0]]), r.ficha.principal, r.ficha.enlaces.map((e) => e[0]), r.pista], [[['Tus leads sin avance', '1'], ['En proceso', '1'], ['Valor estimado abierto', '$17,500'], ['Sin respuesta', '1 día']],
    [['Andrea Solís', 'Tuyo']], ['Ya lo contacté', 'check'], ['Pasarlo a cuenta'], 'Los tuyos, el más viejo primero.']);
  assert.deepEqual([leadFichaTel(R, 'cb:1'), leadFichaTel(R, 'gm:2').descartar, leadFichaTel(R, 'cb:3').principal, leadsTel(R).filas.map((f) => f[4])], [null, 'No aplica para ventas', ['Anotar otro contacto', 'check'], ['#/prospectos/leads/gm%3A2']]);
  assert.deepEqual([puedeAgregarLead(D), puedeAgregarLead(R), puedeAgregarLead(modelo({ ...REP, persona: 'Daniel' })), leadsComp(modelo({ ...REP, persona: 'Daniel' })).boton], [true, true, false, ''], 'who holds leads in Pulso may add one');
  for (const x of [d, r, t, leadsComp(D, { elegido: null }), leadsComp({ ...D, leads: [] })]) assert.ok(fy.leads_comp(x));
  for (const x of [leadsTel(D), leadsTel(R), leadsTel({ ...D, leads: [] })]) assert.ok(fy.leads_tel(x)[1]);
  assert.ok(fy.lead_ficha_tel(leadFichaTel(D, 'cb:3'))[1].includes('Anotar otro contacto'));
});

test('the prospects: where each stands, what it could be worth, and who may work it', () => {
  const D = modelo(DIR), R = modelo(REP), E = valorLugar(D, 'Abastos Sierra', 'dist');
  assert.deepEqual(lugares(D).map((x) => [x.nombre, x.estado, x.dias, x.quien, x.zonaNombre, x.valor.ajustado, x.frio, !!x.fila]), [['Vinos del <Pacífico>', 'En proceso', 272, 'Carlos', 'Noroeste', false, true, false], ['Selecta Occidente', 'En proceso', 12, 'José Luis', 'Bajío', false, false, false],
    ['Abastos Sierra', 'Por contactar', null, '', 'Noroeste', false, false, false], ['Bistró Corredor', 'En proceso', 2, 'José Luis', 'Bajío', false, false, true], ['Bodega Querétaro Gourmet', 'En proceso', 4, 'José Luis', 'Bajío', true, false, false]]);
  // the value: Spark's estimate for its kind, or what whoever carries it said
  assert.deepEqual([E.ajustado, E.anual, E.anual === E.estimado, valorLugar(D, 'BODEGA  querétaro gourmet', 'dist')].flat(), [false, 341211, true, { anual: 180000, primer: valorLugar(D, 'Bodega Querétaro Gourmet', 'dist').primer, ajustado: true, estimado: 341211,
    nota: 'Venden a 30 restaurantes de Querétaro y quieren los Clásicos y el Gran Reserva.', por: 'José Luis', fecha: '2026-12-12' }]);
  const d = prospectosComp(D);
  assert.deepEqual([d.vistas, d.vista, d.filtro, d.filtros, d.elige.map((e) => [e[0], e[1], e[2].length])], [['Zonas', 'Prospectos · 5', 'Estados Unidos'], 'Prospectos · 5', 'En proceso', [['Por contactar', 1, 'n'], ['En proceso', 4, 'a'], ['Ya compran', 0, 'g'], ['Rechazados', 0, 'n']], [['Tipo', 'Todos', 4], ['Zona', 'Todas', 4]]]);
  assert.deepEqual(d.banda.map((b) => [b.l, b.v]), [['En proceso', '$1,203,633'], ['Lo probable', '$421,272'], ['Ya compran', '0'], ['Prospectos trabajados', '4 <span style="font-size: 17px; color: #c9c4b7;">de 5</span>']]);
  assert.deepEqual(d.filas.map((f) => [f.nombre, f.ult, f.frio, f.valor, f.quien, f.clave]), [['Bistró Corredor', 'Hace 2 días', '', '$341,211', 'José Luis', 'bistro corredor'], ['Bodega Querétaro Gourmet', 'Hace 4 días', '', '$180,000', 'José Luis', 'bodega queretaro gourmet'],
    ['Selecta Occidente', 'Hace 12 días', '', '$341,211', 'José Luis', 'selecta occidente'], ['Vinos del &lt;Pacífico&gt;', '272 días', 'r', '$341,211', 'Carlos', 'vinos del &lt;pacifico&gt;']], 'the most recent contact first; a name is text, also in the key of its row');
  // the card of one that is an account of the CRM: what happened comes from its contacts, and it leads to its account
  assert.deepEqual([d.ficha.nombre, d.ficha.valor, d.ficha.historia, d.ficha.enlaces, d.ficha.estados, d.ficha.paso], ['Bistró Corredor', ['$341,211', 'Lo estima Spark: lo que nos compra en promedio un restaurante u hotel.', 'Ajustar'], [['14 dic, presencial (José Luis):', 'Pidieron la lista de precios.']],
    [['Abrir su cuenta', '#/cuentas/seguimiento/Bistr%C3%B3%20Corredor'], ['Hacerle tarea a José Luis', ''], ['Ver la zona Bajío', '#/prospectos/zonas/z~bajio']], [], []]);
  const b = prospectosComp(D, { elegido: 'Bodega Querétaro Gourmet' }).ficha, a = prospectosComp(D, { filtro: 'Por contactar' });
  assert.deepEqual([b.valor, b.paso, b.sinHistoria, b.acciones], [['$180,000', 'Lo ajustó José Luis el 12 dic. Spark estimaba $341,211. "Venden a 30 restaurantes de Querétaro y quieren los Clásicos y el Gran Reserva."', 'Ajustar'], ['Llevar muestras para su equipo.', '', 'n'],
    'Último contacto hace 4 días, de José Luis. No hay nota de él en Spark.', [['WhatsApp', 'wa'], ['Llamar', 'tel']]]);
  assert.deepEqual([a.filas.map((f) => f.nombre), a.ficha.sinHistoria, a.ficha.principal, a.ficha.enlaces], [['Abastos Sierra'], 'Sin contactos registrados todavía.', ['Registrar contacto', 'plus'], [['Ver la zona Noroeste', '#/prospectos/zonas/z~noroeste']]]);
  // the two lists narrow it; with none in process the list opens on the ones to contact
  assert.deepEqual([prospectosComp(D, { tipo: 'Distribuidores' }).filas.length, prospectosComp(D, { zonaF: 'Noroeste' }).filas.map((f) => f.nombre), prospectosComp(D, { zonaF: 'Noroeste', tipo: 'Tiendas' }).ficha, prospectosComp({ ...D, prospectos: [D.prospectos[2]] }).filtro],
    [2, ['Vinos del &lt;Pacífico&gt;'], null, 'Por contactar']);
  // a rep: the prospects he carries, his voice, and no view of the United States
  const r = prospectosComp(R), s = lugarFichaTel(R, 'p~bodega queretaro gourmet'.slice(2));
  assert.deepEqual([r.vistas, r.filas.map((f) => f.nombre), r.banda[0].l, r.ficha.enlaces.map((e) => e[0]), lugarDe(R, 'Vinos del <Pacífico>')], [['Zonas', 'Prospectos · 3'], ['Bistró Corredor', 'Bodega Querétaro Gourmet', 'Selecta Occidente'], 'En proceso', ['Abrir su cuenta', 'Ver la zona Bajío'], null]);
  assert.deepEqual([s.antes, s.sub, s.etiquetas, s.datos, s.enlaces, s.lugar], ['Distribuidor con tienda · Bajío', 'Querétaro, Qro. · Laura Mendiola, compras', [['En proceso', 'a']], [['Teléfono', '442 555 0121']], [['Ver la zona', '#/prospectos/zonas/z~bajio']], { nombre: 'Bodega Querétaro Gourmet', quien: 'José Luis', cuenta: '' }]);
  for (const x of [d, a, r, prospectosComp(D, { elegido: null }), prospectosComp({ ...D, prospectos: [], zonas: [] })]) assert.ok(fy.prospectos_comp(x));
  assert.ok(fy.prospecto_ficha_tel(s)[1].includes('Lo ajustó José Luis el 12 dic.'));
});

test('the zones before taxes, the rep\'s own zone, and the United States for Dirección only', () => {
  const D = modelo(DIR), R = modelo(REP);
  assert.deepEqual(zonas(D).map((z) => [z.k, z.nombre, z.estado, z.vendido, z.potencial, z.brecha, `${z.trabajados} de ${z.n}`, z.ultimo]), [['bajio', 'Bajío', 'g', 1284600, 1980000, 695400, '3 de 3', '14 dic'], ['centro', 'CDMX y Centro', 'a', 1059900, 3500000, 2440100, '0 de 0', 'Nunca'],
    ['noroeste', 'Noroeste', 'r', 0, 1900000, 1900000, '1 de 2', '19 mar']]);
  const d = zonasComp(D), n = zonasComp(D, { elegido: 'noroeste' });
  assert.deepEqual(d.banda.map((b) => [b.l, b.v, b.t]), [['Vendido 2026 en México', '$2,344,500', 'En 2 de 3 zonas. Lo facturado, antes de impuestos.'], ['Brecha más grande', 'CDMX y Centro', '$2.44 millones contra su potencial.'], ['Zonas sin presencia', '1', 'Noroeste: 15% del mercado.'],
    ['Prospectos trabajados', '4 <span style="font-size: 17px; color: #c9c4b7;">de 5</span>', 'Ya compran 0. Por contactar: 1.']]);
  assert.deepEqual([d.mapa, d.zona, d.ficha.nombre, d.ficha.antes, d.vivo], [{ bajio: 'g', centro: 'a', noroeste: 'r' }, 'centro', 'CDMX y Centro', 'Zona · Carlos · Daniel (distribuidores)', true], 'the widest gap is the zone in the card');
  assert.deepEqual([n.ficha.antes, n.ficha.sub, n.ficha.etiquetas, n.ficha.vendido, n.ficha.de, n.ficha.prospectos, n.zonaCorta, n.zonaNombre], ['Zona · sin vendedor', 'Baja California, Sonora, Sinaloa, Chihuahua, Durango y Zacatecas', [['Sin presencia', 'r'], ['14.5% del mercado', 'n']], '$0', '0% de $1,900,000 de potencial',
    { cuenta: '1 de 2 trabajados', vacio: 'Ningún prospecto por trabajar en esta zona.', filas: [['Vinos del &lt;Pacífico&gt;', 'Carlos · último contacto 272 días', 'En proceso', 'a', '#/prospectos/zonas/p~Vinos%20del%20%3CPac%C3%ADfico%3E'], ['Abastos Sierra', 'Sin primer contacto', 'Por contactar', 'n', '#/prospectos/zonas/p~Abastos%20Sierra']],
      enlaces: [['Ver los 2', ''], ['Prospecto nuevo en esta zona', '']] }, 'Noroeste', 'Noroeste (Tijuana, Sonora, Sinaloa, Chihuahua)']);
  // the rep's phone: his zone and his prospects on one screen; Dirección's: the zones, then the list
  const t = zonasTel(R), td = zonasTel(D, { zonaF: 'Noroeste' }), z = zonasDirTel(D);
  assert.deepEqual([t.zona, t.vistas, t.banda.map((b) => [b[0], b[1]]), t.filas.map((f) => [f[0], f[3], f[4]]), t.aviso], [['bajio', 'Tu zona', 'Bajío', 'Guanajuato, Querétaro, Aguascalientes y San Luis Potosí'], [], [['Vendido 2026 en la zona', '$1,284,600'], ['Tus prospectos en proceso', '$862,422'], ['Lo probable', '$301,848'],
    ['Prospectos trabajados', '3 de 3']], [['Bistró Corredor', '$341,211', '#/prospectos/zonas/p~Bistr%C3%B3%20Corredor'], ['Bodega Querétaro Gourmet', '$180,000', '#/prospectos/zonas/p~Bodega%20Quer%C3%A9taro%20Gourmet'], ['Selecta Occidente', '$341,211', '#/prospectos/zonas/p~Selecta%20Occidente']], null]);
  assert.deepEqual([td.zona, td.vistas, td.vista, td.filas.map((f) => f[0]), td.pista.endsWith('Solo Noroeste.'), td.aviso, z.vistas, z.banda.length, z.filas.length], [null, ['Zonas', 'Prospectos', 'Estados Unidos'], 'Prospectos', ['Vinos del &lt;Pacífico&gt;'], true, null, ['Zonas', 'Prospectos', 'Estados Unidos'], 3, 3]);
  // the United States: the states with a distributor, the accounts known in each, and what is not covered
  assert.deepEqual(estadosUsa(D).map((e) => [e.k, e.nombre, e.cob, e.cajas, e.dist.map((x) => x.nombre), e.cuentas.length]), [['TX', 'Texas', 'g', 60, ['Hill Country Wine Co.', 'Gulf Coast Spirits'], 2], ['CO', 'Colorado', 'a', 28, ['Front Range Beverage'], 0], ['IL', 'Illinois', 'a', 12, ['Prairie Wine Partners'], 0],
    ['LA', 'Louisiana', 'a', 7, ['Bayou Cellars'], 0]]);
  const u = usaComp(D), c = usaComp(D, { elegido: 'CO' }), ut = usaTel(D, { elegido: 'TX' });
  assert.deepEqual([u.banda.map((b) => [b.l, b.v]), u.cobertura, u.estado, u.columnas, u.tope, u.sin, u.ficha.cuentas[0], u.ficha.cuentas[2]], [[['Cajas enviadas en 2026', '107'], ['Estados con distribuidor', '4'], ['Cuentas conocidas', '2']], { TX: 'g', CO: 'a', IL: 'a', LA: 'a' }, 'TX', ['estado', 'cobertura', 'dist', 'cajas', 'cuentas'], 60,
    ['<b>Sin cobertura:</b> 46 estados y Washington D. C.', ''], '2', ['Verlas en el Directorio', '#/cuentas/directorio']]);
  assert.deepEqual([c.ficha.nombre, c.ficha.etiquetas, c.ficha.cuentas.slice(1), ut.abierto, ut.dentro.map((x) => x[0])], ['Colorado', [['Solo distribuidor', 'a'], ['28 cajas en 2026', 'n']], [[], null, 'No sabemos en qué lugares se vende en este estado.'], 'TX', ['Hill Country Wine Co.', 'Gulf Coast Spirits', 'Lone Star Vinos', 'Tejas Wine Bar']]);
  assert.deepEqual([zonasComp(R).vistas, zonasComp(R).fuera, usaComp({ ...D, usa_envios: [], directorio: [] }).ficha], [['Zonas', 'Prospectos · 3'], null, null]);
  // the report writes a state loosely ("Tenesse", "California-AL"): it is one state with its proper name; a directory line with no state is not on the map, and the band says so
  const M = modelo(DIR); M.usa_envios.push({ cliente: 'Music City Wines', estado: 'Tenesse', cajas: 3 }, { cliente: 'Bay Imports', estado: 'California-AL', cajas: 5 }, { cliente: 'Golden Gate', estado: 'california', cajas: 9 });
  M.directorio.push({ ...M.directorio.find((x) => x.pais === 'Estados Unidos'), clave: 'sin estado', nombre: 'Sin Estado Wines', estado: '' });
  assert.deepEqual([estadosUsa(M).map((e) => [e.k, e.nombre, e.cajas, e.dist.length, e.cuentas.length]).slice(2), usaComp(M).banda[2].t, usaComp(M).sin[0]], [[['CA', 'California', 14, 2, 0], ['IL', 'Illinois', 12, 1, 0], ['LA', 'Louisiana', 7, 1, 0], ['TN', 'Tennessee', 3, 1, 0]],
    'En Texas. En los otros 5 estados con distribuidor no sabemos dónde se vende. Hay 1 más sin estado en el Directorio.', '<b>Sin cobertura:</b> 44 estados y Washington D. C.']);
  for (const x of [d, n, zonasComp(R), zonasComp(D, { elegido: null }), zonasComp({ ...D, zonas: [], prospectos: [] })]) assert.ok(fy.zonas_comp(x));
  for (const x of [t, td, zonasTel(D), zonasTel({ ...R, zonas: [], prospectos: [] })]) assert.ok(fy.zonas_tel(x)[1]);
  for (const x of [u, c, usaComp(D, { elegido: null })]) assert.ok(fy.usa_comp(x));
  assert.ok(fy.usa_tel(ut)[1].includes('Tejas Wine Bar') && fy.usa_tel(usaTel(D))[1] && fy.zonas_dir_tel(z)[1]);
});

test('the distributors: the coldest first, and only the ones a rep carries', () => {
  const D = modelo(DIR), R = modelo(REP), d = distribComp(D);
  assert.deepEqual([d.banda.map((b) => [b.l, b.v, b.t]), d.frios, d.boton, d.filas.map((f) => [f.nombre, f.ult, f.frio, f.valor, f.quien])], [[['En proceso', '2', '1 frío: sin contacto en más de 30 días. Los 2 valen $521,211 al año.'], ['Catalogados', '0', 'Ninguno nos tiene en su catálogo todavía.'],
    ['Por contactar', '1', 'Identificados, sin primer contacto.'], ['Rechazados', '0', 'Dijeron que no, o no nos convienen.']], [1, false], 'Nuevo distribuidor', [['Vinos del &lt;Pacífico&gt;', '272 días', 'r', '$341,211', 'Carlos'], ['Bodega Querétaro Gourmet', 'Hace 4 días', '', '$180,000', 'José Luis']]]);
  assert.deepEqual([d.ficha.nombre, d.ficha.paso, d.ficha.enlaces.map((e) => e[0]), distribComp(D, { frios: true }).filas.map((f) => f.nombre), distribComp(D, { filtro: 'Por contactar' }).frios], ['Vinos del &lt;Pacífico&gt;', [], ['Hacerle tarea a Carlos', 'Ver la zona Noroeste'], ['Vinos del &lt;Pacífico&gt;'], null]);
  const t = distribTel(R);
  assert.deepEqual([t.banda.map((b) => [b[0], b[1], b[2]]), t.filas, t.pista], [[['Los que llevas, en proceso', '1', 'Vale $180,000 al año si compra.'], ['Catalogados', '0', 'Ninguno todavía.'], ['Por contactar', '0', 'Identificados, sin primer contacto.']],
    [['Bodega Querétaro Gourmet', 'Llevar muestras para su equipo.', 'Distribuidor con tienda · Querétaro, Qro. · hace 4 días', '$180,000', '#/prospectos/distribuidores/Bodega%20Quer%C3%A9taro%20Gourmet']], 'Solo los distribuidores que llevas tú. El que lleva más tiempo sin contacto primero.']);
  for (const x of [d, distribComp(R), distribComp(D, { elegido: null }), distribComp({ ...D, prospectos: [] })]) assert.ok(fy.distrib_comp(x));
  assert.ok(fy.distrib_tel(t)[1] && fy.distrib_tel(distribTel({ ...D, prospectos: [] }))[1]);
});

test('the forms of Prospectos: a value said and taken back, the leads, and a contact or an account that starts from what is known', () => {
  const D = modelo(DIR), R = modelo(REP), V = FORMAS.valor, ctx = { arg: 'p~Bodega%20Quer%C3%A9taro%20Gourmet', lugar: '#/prospectos/zonas' }, sin = { arg: encodeURIComponent('Abastos Sierra'), lugar: '#/prospectos/distribuidores' };
  // the value: it opens on what was said, saves a year's amount, and its second button goes back to the estimate
  const v = abreForma(V, 'valor', R, ctx), F = V.arma(R, ctx, v.v), n = abreForma(V, 'valor', D, sin), Fn = V.arma(D, sin, n.v);
  assert.deepEqual([v.v, F.titulo, F.segundo, n.v, Fn.segundo, Fn.sub], [{ valor: '180,000', nota: 'Venden a 30 restaurantes de Querétaro y quieren los Clásicos y el Gran Reserva.' }, 'Bodega Querétaro Gourmet', 'Volver al estimado de Spark', { valor: '', nota: '' }, '',
    'Spark estima $341,211 al año: lo que nos compra en promedio un distribuidor.']);
  assert.deepEqual([falta(Fn, n.v, V, D, sin), falta(Fn, { valor: '0', nota: '' }, V, D, sin), falta(Fn, { valor: '250,000', nota: '' }, V, D, sin), falta(Fn, { valor: '1', nota: '' }, V, D, { arg: 'p~No%20existe', lugar: '#/prospectos/zonas' })],
    [{ valor: 'Pon cuánto podría comprar en un año.' }, { valor: 'Pon cuánto podría comprar en un año.' }, {}, { valor: 'Ese prospecto ya no está en la lista.' }]);
  assert.deepEqual([V.guarda({ valor: '$250,000.40', nota: ' Surte a 12 hoteles. ' }, D, sin), V.segundo(v.v, R, ctx)], [['cuenta/valor', { nombre: 'Abastos Sierra', valor: 250000, nota: 'Surte a 12 hoteles.' }], ['cuenta/valor', { nombre: 'Bodega Querétaro Gourmet', valor: 0, nota: '' }]]);
  // a lead added by hand: Dirección says whose it is; a rep's is his own
  const N = FORMAS.lead_nuevo, nd = abreForma(N, 'lead_nuevo', D, {}), nr = abreForma(N, 'lead_nuevo', R, {});
  assert.deepEqual([N.arma(D, {}, nd.v).campos.map((c) => c.k), N.arma(R, {}, nr.v).campos.map((c) => c.k), nd.v.de, nr.v.de, falta(N.arma(D, {}, nd.v), nd.v, N, D, {})], [['nombre', 'pide', 'contacto', 'que', 'de', 'valor'], ['nombre', 'pide', 'contacto', 'que', 'valor'], 'José Luis', 'José Luis',
    { nombre: 'Falta este dato.', pide: 'Falta este dato.' }]);
  assert.deepEqual([N.guarda({ ...nd.v, nombre: ' Restaurante Nogal ', pide: ' El chef quiere probar el Chenin. ', contacto: '415 555 0188', que: 'Menudeo', de: 'Carlos', valor: '12,000' }), N.luego()],
    [['leads/nuevo', { nombre: 'Restaurante Nogal', pide: 'El chef quiere probar el Chenin.', contacto: '415 555 0188', area: 'vino', de: 'Carlos', valor: 12000 }], '#/prospectos/leads']);
  // a lead handed out as a task carries the lead; what its owner says of it goes to Pulso through the same route as today
  const T = FORMAS.lead_tarea, c = { arg: 'gm%3A2' }, t = abreForma(T, 'lead_tarea', D, c);
  assert.deepEqual([t.v, T.admin], [{ persona: 'José Luis', cuando: 'Viernes 18', cuando_f: '', titulo: 'Mandar propuesta', detalle: 'Visita con cata para 6 personas el sábado. Contacto: andrea@ejemplo.example. Llegó por correo.', prioridad: 'Normal' }, true]);
  assert.deepEqual(T.guarda(t.v, D, c), ['admin/tareas', { persona: 'José Luis', vence: '2026-12-18', titulo: 'Mandar propuesta', detalle: 'Visita con cata para 6 personas el sábado. Contacto: andrea@ejemplo.example. Llegó por correo.', cuenta: '', lote: 'Leads', prioridad: 'Normal', lead: 'gm:2' }]);
  assert.deepEqual(abreForma(T, 'lead_tarea', D, { arg: 'mn%3A4' }).v.detalle, 'Comprar 6 cajas para regalos de empresa. Contacto: pablo@<reyes>.example. Lo dio de alta el equipo.');
  assert.deepEqual([FORMAS.lead_contacte.guarda({ nota: ' Le mandé precios. ' }, R, c), FORMAS.lead_noaplica.guarda({ nota: '' }, D, c), FORMAS.lead_noaplica.luego(), falta(FORMAS.lead_contacte.arma(R, c, { nota: '' }), { nota: '' }, FORMAS.lead_contacte, R, c),
    falta(FORMAS.lead_noaplica.arma(D, { arg: 'cb%3A9' }, { nota: '' }), { nota: '' }, FORMAS.lead_noaplica, D, { arg: 'cb%3A9' }), FORMAS.lead_contacte.arma(R, { arg: 'cb%3A3' }, { nota: '' }).antes],
    [['leads', { id: 'gm:2', accion: 'contacte', nota: 'Le mandé precios.' }], ['leads', { id: 'gm:2', accion: 'descartar', nota: '' }], '#/prospectos/leads', { nota: 'Falta este dato.' }, { nota: 'Ese lead ya no está abierto.' }, 'Anotar otro contacto']);
  // a contact with a prospect: under its account of the CRM when it has one, under its own name when this is the first
  const C = FORMAS.contacto, p1 = { arg: 'p~Abastos%20Sierra', lugar: '#/prospectos/zonas', persona: '' }, p2 = { arg: 'p~Bistr%C3%B3%20Corredor', lugar: '#/prospectos/zonas' }, a1 = abreForma(C, 'contacto', D, p1), a2 = abreForma(C, 'contacto', D, p2);
  assert.deepEqual([a1.v.cuenta, a1.v.persona, a2.v.cuenta, a2.v.persona, C.arma(D, p1, a1.v).campos.some((x) => x.k === 'cuenta'), C.valida({ ...a1.v, nota: 'Hablé con compras.' }, D, p1)], ['Abastos Sierra', 'José Luis', 'Bistró Corredor', 'José Luis', false, {}]);
  assert.deepEqual(C.guarda({ ...a1.v, persona: 'Carlos', nota: 'Hablé con compras.' }, D, p1)[1].cuenta, 'Abastos Sierra');
  assert.deepEqual(abreForma(C, 'contacto', R, { arg: encodeURIComponent('Bodega Querétaro Gourmet'), lugar: '#/prospectos/distribuidores' }).v.cuenta, 'Bodega Querétaro Gourmet');
  // a new account from a lead, a zone or the distributors' list starts from what is known
  const A = FORMAS.cuenta_nueva;
  assert.deepEqual([A.inicial(D, { nombre: 'Lucía Benítez', telefono: '4155550142', lleva: 'José Luis' }), A.inicial(D, { tipo: 'Distribuidor', zona: 'Noroeste (Tijuana, Sonora, Sinaloa, Chihuahua)' }).zona, A.inicial(D, { tipo: 'Distribuidor' }).tipo, A.inicial(R, { lleva: 'Carlos', zona: 'No existe' })].map((x) => (typeof x === 'string' ? x : [x.nombre, x.tipo, x.zona, x.telefono, x.persona])),
    [['Lucía Benítez', 'Restaurante', 'Bajío', '4155550142', 'José Luis'], 'Noroeste (Tijuana, Sonora, Sinaloa, Chihuahua)', 'Distribuidor', ['', 'Restaurante', 'Bajío', '', 'José Luis']]);
  assert.equal(HOY, '2026-12-16');
});
