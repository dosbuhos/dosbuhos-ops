// An invented /api/data for the tests and for walking the new app without Spark (diseno/comparar: DATOS=modelo). Every
// name and figure is made up: the accounts are the ones of the canvas sample. The day is Wednesday 16 December 2026.
export const HOY = '2026-12-16', LUNES = '2026-12-14';
export const REP = { admin: false, dueno: false, persona: 'José Luis', nombre: 'José Luis' }, DIR = { admin: true, dueno: true, persona: null, nombre: 'Tito Alba' };
const CLIENTES = ['Hotel Piedra Viva', 'Fonda Ámbar', 'Rosa de Sal', 'Vinoteca Salto', 'Bar Mezquite', 'Casa Olmo', 'Norvin'];
const IVA = 1.4674, bruto = (n) => Math.round(n * IVA);      // Zoho totals carry taxes; the app shows them without
const ms = (dia) => Date.parse(dia + 'T18:00:00Z');

const sem = (semana, persona, contactos, meta, mas = {}) => ({ semana, persona, en_curso: semana === LUNES, meta, contactos, veredicto: persona === 'Tito' ? 'Casa' : contactos >= meta ? 'Productiva' : 'A medias',
  cuentas: contactos, habiles: semana === LUNES ? 3 : 5, por_dia: 5, presencial: 4, llamadas: 3, mensajes: 5, horas: 12, horas_habiles: 24, con_tiempo: 0, prospeccion: 2, cobranza: 1, catas: 0, entregas: 0, ventas: 0, ordenes: 0, ...mas });
const con = (id, persona, fecha, cuenta, mas = {}) => ({ id, persona, fecha, zona: '', cuenta, tipo: 'Restaurante', distribuidor: '', actividad: 'Seguimiento', medio: 'Presencial', etapa: 'Compra regular', contacto: '', telefono: '',
  muestras: '', resultado: 'Pidieron la lista de precios.', siguiente_paso: 'Llamar', proximo: '2026-12-22', pedido: '', origen: 'hoja', minutos: 0, botellas_mes: 0, registrado: fecha + 'T20:00:00Z', en_hoja: true, semana: '', ...mas });
const seg = (cuenta, persona, proximo, mas = {}) => { const d = Math.round((Date.parse(HOY) - Date.parse(proximo)) / 864e5);
  return { cuenta, persona, cliente: CLIENTES.includes(cuenta) ? cuenta : '', ultimo_contacto: '2026-12-01', dias_sin_contacto: 15, proximo, dias_vencido: Math.max(0, d), estado: !proximo ? 'sin fecha' : d > 0 ? 'vencida' : 'al día', etapa: 'Compra regular', ultima_nota: '', de_archivo: false, sugerencia: '', pausa: '', ...mas }; };
const ord = (fecha, vendedor, cliente, neto, n) => ({ fecha, semana: '', orden: `SO-${n}`, cliente, vendedor, total: bruto(neto), facturacion: 'Facturado', pago: 'Pagado' });
const fac = (cliente, vendedor, saldo, dias) => ({ fecha: '2026-08-01', vence: '2026-08-31', factura: `F-${saldo}`, cliente, saldo, vendedor, pronostico: 0, comentario: '', dias, conciliar: false });
const cli = (cliente, vendedor, actual, pasado, cada_dias, ultima_factura, mas = {}) => ({ cliente, vendedor, antepasado: Math.round(pasado * .8), pasado, pasado_mp: pasado, actual, cambio_pct: pasado ? Math.round((actual - pasado) / pasado * 1000) / 10 : null, ultima_factura,
  pedidos_12m: cada_dias ? Math.round(365 / cada_dias) : 1, cada_dias, dias_sin_pedir: 10, ritmo: 'Al corriente', ...mas });
// what the orders say about one person's clients (src/calc.js: metricasPedidos), with nothing in it
const res = (vendedor, mas = {}) => ({ vendedor, activos_90: 0, clientes: 0, nuevos_semana: [], nuevos_mes: [], nuevos_por_mes: [], nuevos_anio: Array(12).fill(0), nuevos_anio_volvieron: 0, recompra_base: 0, recompra_n: 0, recompra_pct: null,
  ticket: null, pedidos_90: 0, ya_les_tocaba: [], ...mas });
const FASES = ['Contacto inicial', 'En proceso', 'Catalogado', 'Compra regular'];
const tar = (id, persona, vence, titulo, mas = {}) => ({ id, persona, titulo, detalle: '', cuenta: '', lote: '', vence, estado: 'pendiente', nota: '', hecha_fecha: '', hecha_por: '', creada_por: 'Eric', creada: '2026-12-11', lead: '', prioridad: 'Normal', ...mas });

export function modelo(yo = DIR) {
  const semanas = [
    sem(LUNES, 'José Luis', 14, 18), sem(LUNES, 'Carlos', 19, 18), sem(LUNES, 'Daniel', 9, 18), sem(LUNES, 'Tito', 6, 0),
    sem('2026-12-07', 'José Luis', 31, 30), sem('2026-12-07', 'Carlos', 29, 30), sem('2026-12-07', 'Daniel', 27, 30), sem('2026-12-07', 'Tito', 4, 0),
    sem('2026-08-31', 'José Luis', 265, 420), sem('2026-08-31', 'Carlos', 221, 420), sem('2026-08-31', 'Daniel', 262, 420), sem('2026-08-31', 'Tito', 78, 0)];
  const contactos = [
    con(1, 'José Luis', '2026-12-14', 'Bistró Corredor', { proximo: '', siguiente_paso: '' }), con(2, 'José Luis', '2026-12-14', 'Café Arriero', { proximo: '', siguiente_paso: '' }),
    con(3, 'José Luis', '2026-12-15', 'Rosa de Sal', { resultado: 'Agradecieron la <visita> y piden capacitación.' }), con(4, 'José Luis', '2026-12-15', 'Cantina Los Arcos', { resultado: 'Pidieron Rosado para Navidad, falta confirmar cajas.' }),
    con(5, 'Carlos', '2026-12-15', 'Bistró Lumbre, Roma Norte', { resultado: 'Quieren el Chenin Blanc por copa desde enero. Cata el 22.', origen: 'app' }),
    con(6, 'Carlos', '2026-12-15', 'Norvin, Monterrey', { medio: 'Llamada', resultado: 'Acepta la cata para restaurantes en enero; propone el 21.', origen: 'app' }),
    con(7, 'Carlos', '2026-12-14', 'Casa Olmo'), con(8, 'Daniel', '2026-12-15', 'Ópalo Polanco', { medio: 'WhatsApp' }), con(9, 'Daniel', '2026-12-14', 'Ópalo Condesa'),
    con(10, 'José Luis', '2026-12-03', 'Hotel Faro Azul', { actividad: 'Capacitación' }),
    con(11, 'José Luis', '2026-11-30', 'Hotel Piedra Viva', { resultado: 'Con Mariana y el chef. Quieren un tinto con más cuerpo; pidieron muestras.', proximo: '2026-11-26', siguiente_paso: 'Llevar muestras' }),
    con(12, 'José Luis', '2026-11-18', 'Hotel Piedra Viva', { medio: 'WhatsApp', resultado: 'Confirmó que el Rosado se vende bien en la terraza.', proximo: '2026-11-30' }),
    con(13, 'José Luis', '2026-11-10', 'Hotel Piedra Viva', { medio: 'Llamada', resultado: 'Pidió la lista de precios.', proximo: '2026-11-14' })];
  const seguimiento = [
    seg('Hotel Piedra Viva', 'José Luis', '2026-11-26', { sugerencia: 'Llevar muestras del Tempranillo Gran Reserva.' }), seg('Hostal Cuatro Vientos', 'José Luis', '2026-12-12', { etapa: 'Contacto inicial' }),
    seg('La Mezcalera del Jardín', 'José Luis', HOY, { sugerencia: 'Confirmar fecha de la cata con el equipo de piso.', etapa: 'En proceso' }), seg('Vinoteca Salto', 'José Luis', HOY, { ultima_nota: 'Ofrecer el resurtido antes de Navidad.' }),
    seg('Rosa de Sal', 'José Luis', HOY, { sugerencia: 'Agradecer el pedido y ofrecer la capacitación de enero.' }), seg('Fonda Ámbar', 'José Luis', HOY, { sugerencia: 'Llevar la lista de precios 2027.' }),
    seg('Bar Mezquite', 'José Luis', '2026-12-17', { etapa: 'Catalogado' }), seg('Bistró Corredor', 'José Luis', '', { ultimo_contacto: LUNES, dias_sin_contacto: 2, etapa: 'Contacto inicial' }), seg('Casa Olmo', 'Carlos', '2026-12-20'), seg('Norvin', 'Carlos', '2026-12-19'),
    seg('Ópalo Polanco', 'Daniel', '2026-12-01', { etapa: '' }), seg('Ópalo Condesa', 'Daniel', '2026-12-03', { etapa: '' }), seg('Ópalo Roma', 'Daniel', '2026-12-05', { etapa: 'Catalogado' }), seg('Ópalo Coyoacán', 'Daniel', '2026-12-21', { etapa: 'Catalogado' })];
  const ordenes = [
    ord('2026-12-15', 'José Luis', 'Rosa de Sal', 13600, 1201), ord('2026-12-09', 'José Luis', 'Fonda Ámbar', 98700, 1190), ord('2026-12-10', 'Carlos', 'Casa Olmo', 121700, 1192), ord('2026-12-15', 'Carlos', 'Norvin', 0, 1202),
    ord('2026-12-08', 'Tito', 'Público en general', 34400, 1188), ord('2026-06-10', 'José Luis', 'Hotel Piedra Viva', 1172300, 900), ord('2026-06-12', 'Carlos', 'Casa Olmo', 1594600, 901), ord('2026-05-02', 'Tito', 'Público en general', 377600, 880)];
  const meses = (anual) => [...Array(11).fill(Math.round(anual / 12)), anual - 11 * Math.round(anual / 12)];
  return { hoy: HOY, semana_actual: LUNES, yo, semanas, semanas_regla: [], contactos, seguimiento, ordenes, hechos: [],
    presupuesto: { anio: 2026, meses: { 'José Luis': meses(1350000).map((x, i) => (i === 11 ? 160000 : x)), Carlos: meses(1850000).map((x, i) => (i === 11 ? 180000 : x)) } },
    tareas: [tar(1, 'José Luis', '2026-12-14', 'Pasar tus clientes a tu correo de la bodega'), tar(2, 'José Luis', HOY, 'Enviar cotización a Casa Olmo', { lote: 'Seguimientos vencidos', detalle: '12 cajas de Rosado para eventos, con precio por caja y entrega en la hacienda', cuenta: 'Casa Olmo' }),
      tar(3, 'José Luis', '2026-12-18', 'Nube Baja: propuesta de carta de invierno', { lote: 'Crecer 2027', prioridad: 'Alta' }), tar(4, 'José Luis', '2026-12-23', 'Lista de 15 restaurantes de lujo en San Miguel con comprador y teléfono de cada uno'),
      tar(5, 'José Luis', '2026-12-28', 'Completar el directorio de tus cuentas', { prioridad: 'Baja' }), tar(6, 'Carlos', '2026-12-10', 'Proponer los vinos de cierre de inicio de año'), tar(7, 'Carlos', '2026-12-19', 'Agendar tres catas virtuales'),
      tar(8, 'José Luis', '2026-12-05', 'Visitar Hotel Faro Azul', { estado: 'hecha', hecha_fecha: '2026-12-04', nota: 'Visita agendada' }), tar(9, 'José Luis', '2026-12-08', 'Mandar precios a Bar Mezquite', { estado: 'hecha', hecha_fecha: '2026-12-11', nota: 'Tarde' }),
      tar(10, 'Daniel', '2026-12-22', 'Reporte de venta por cuenta de Ópalo')],
    preguntas: [{ id: 1, para: 'José Luis', texto: 'Sobre los $28,600 a "Público en general": ¿ventas o muestras?', creada: '2026-12-15', creada_por: 'Tito Alba', respuesta: '', respondio: '', respondida: '', fecha: HOY, vista: '2026-12-16T00:05:00Z', vista_en: 'teléfono' },
      { id: 2, para: 'Carlos', texto: '¿Qué vinos van en los cierres de inicio de año?', creada: '2026-12-11', creada_por: 'Eric', respuesta: 'Chenin Blanc 2023 y <Rosado> 2024.\nMando la lista el 19.', respondio: 'carlos', respondida: '2026-12-14', fecha: '', vista: '2026-12-11T20:00:00Z', vista_en: 'computadora' }],
    notas: [{ id: 1, para: 'José Luis', texto: 'Bien: Rosa de Sal pidió $13,600', creada: '2026-12-16T15:10:00Z', creada_por: 'Tito Alba', vista: '', vista_en: '' },
      { id: 2, para: 'José Luis', texto: 'La propuesta de Nube Baja la revisa Diane antes', creada: '2026-12-14T17:00:00Z', creada_por: 'Tito Alba', vista: '2026-12-14T18:30:00Z', vista_en: 'teléfono' },
      { id: 3, para: 'Carlos', texto: 'Bien: Bistró Lumbre quiere el Chenin Blanc por copa', creada: '2026-12-15T22:00:00Z', creada_por: 'Tito Alba', vista: '', vista_en: '' }],
    foco: [{ persona: 'José Luis', orden: 1, tipo: 'cliente', titulo: 'Fonda Ámbar está a un pedido del bono', detalle: 'Le faltan $4,200.', vista: 'estrategia' }, { persona: 'José Luis', orden: 2, tipo: 'bien', titulo: 'Rosa de Sal volvió a pedir', detalle: 'Tercer pedido del año.', vista: 'clientes' }],
    leads: [{ id: 'cb:1', nombre: 'Grupo Montaña', canal: 'chat', fuente: 'web', creada: ms('2026-12-12'), actualizada: ms('2026-12-12'), contacto: 'compras@montana.example', pregunta: 'Lista de precios para 4 restaurantes en San Pedro.', motivo: '', resumen: '', estado: '', prioridad: '', valor: 38000, area: '', asignado: 'ventas', de: '' },
      { id: 'gm:2', nombre: 'Lucía Benítez', canal: 'correo', fuente: '', creada: ms('2026-12-15'), actualizada: ms('2026-12-15'), contacto: 'lucia@ejemplo.example', pregunta: 'Vino para una boda en marzo.', motivo: 'Mandar propuesta', resumen: '', estado: '', prioridad: '', valor: 0, area: '', asignado: 'ventas', de: 'José Luis' },
      { id: 'cb:3', nombre: 'Andrea Solís', canal: 'chat', fuente: 'web', creada: ms('2026-12-10'), actualizada: ms('2026-12-11'), contacto: '', pregunta: 'Mayoreo para una tienda.', motivo: '', resumen: '', estado: 'contactado', prioridad: '', valor: 0, area: '', asignado: 'ventas', de: 'José Luis' }],
    crecimiento: [{ persona: 'José Luis', total: 1, crecimiento_pct: 24, nuevos: [{ cliente: 'Rosa de Sal', monto: bruto(60000) }, { cliente: 'Fonda Ámbar', monto: bruto(119300) }], perdidos: [{ cliente: 'Café del Parque', monto: bruto(31200) }] },
      { persona: 'Carlos', total: 1, crecimiento_pct: 9, nuevos: [{ cliente: 'Bistró Lumbre', monto: bruto(136900) }], perdidos: [] }, { persona: 'Daniel', total: 0, crecimiento_pct: 0, nuevos: [], perdidos: [] }],
    efectividad: [], calidad: [{ semana: '2026-12-07', persona: 'José Luis', puntos: 86, razones: [], contactos: 31, ajuste: null }, { semana: '2026-12-07', persona: 'Carlos', puntos: 93, razones: [], contactos: 29, ajuste: null }],
    pedidos: [res('José Luis', { activos_90: 4, clientes: 5, nuevos_mes: ['Fonda Ámbar'], nuevos_anio: [0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1], nuevos_anio_volvieron: 3, recompra_base: 3, recompra_n: 2, recompra_pct: 67, ticket: 18400, pedidos_90: 9,
        ya_les_tocaba: [{ cliente: 'Vinoteca Salto', vendedor: 'José Luis', pedidos_12m: 4, total_12m: bruto(48000), dias_sin_pedir: 70, cada_dias: 45 }, { cliente: 'Café Arriero', vendedor: 'José Luis', pedidos_12m: 2, total_12m: bruto(15400), dias_sin_pedir: 95, cada_dias: 60 }] }),
      res('Carlos', { activos_90: 2, clientes: 2, ticket: 96000, pedidos_90: 4, ya_les_tocaba: [{ cliente: 'Casa Olmo', vendedor: 'Carlos', pedidos_12m: 6, total_12m: bruto(129600), dias_sin_pedir: 50, cada_dias: 30 }] }), res('Tito', { activos_90: 1, clientes: 1 })],
    clientes: [cli('Hotel Piedra Viva', 'José Luis', 300000, 246000, 25, '2026-12-02'), cli('Fonda Ámbar', 'José Luis', 280000, 0, 30, '2026-12-09', { ritmo: 'Nuevo', cambio_pct: null }), cli('Rosa de Sal', 'José Luis', 260000, 290000, 20, '2026-12-15'),
      cli('Vinoteca Salto', 'José Luis', 250000, 240000, 45, '2026-10-07', { ritmo: 'Ya le tocaba', dias_sin_pedir: 70 }), cli('Bar Mezquite', 'José Luis', 194600, 300000, 0, '2026-08-01', { ritmo: 'Inactivo', dias_sin_pedir: 137 }),
      cli('Casa Olmo', 'Carlos', 900000, 700000, 30, '2026-12-10'), cli('Norvin', 'Carlos', 816300, 900000, 40, '2026-12-15'), cli('Lone Star Vinos', 'Tito', 412000, 0, 0, '2026-05-02', { ritmo: 'Nuevo', cambio_pct: null })],
    directorio: [{ clave: 'hotel piedra viva', nombre: 'Hotel Piedra Viva', pais: 'México', zona: 'bajio', zona_nombre: 'Bajío', vendedor: 'José Luis', tipo: 'Hotel', contacto: 'Mariana Ruiz', puesto: 'compras', telefono: '415 555 0100', email: '', ciudad: 'San Miguel', estado: 'Guanajuato', notas: '', vendido: 300000, ritmo: 'Al corriente', dias_sin_pedir: 14, ultimo_contacto: '2026-11-30', pausa: '' },
      { clave: 'casa olmo', nombre: 'Casa Olmo', pais: 'México', zona: 'centro', zona_nombre: 'Centro', vendedor: 'Carlos', tipo: 'Restaurante', contacto: 'Raúl <Peña>', puesto: 'sommelier', telefono: '55 5555 0142', email: 'raul@casaolmo.example', ciudad: 'CDMX', estado: 'CDMX', notas: '', vendido: 900000, ritmo: 'Al corriente', dias_sin_pedir: 6, ultimo_contacto: LUNES, pausa: '' }],
    cobertura: [{ cliente: 'Hotel Piedra Viva', vendedor: 'José Luis', actual: 300000, cambio_pct: 22, ultimo_contacto: '2026-11-30', dias: 16, estado: 'amarillo', contacto_por: 'José Luis', ultima_nota: '', pausa: '' },
      { cliente: 'Casa Olmo', vendedor: 'Carlos', actual: 900000, cambio_pct: 28.6, ultimo_contacto: LUNES, dias: 2, estado: 'verde', contacto_por: 'Carlos', ultima_nota: '', pausa: '' },
      { cliente: 'Lone Star Vinos', vendedor: 'Tito', actual: 412000, cambio_pct: null, ultimo_contacto: null, dias: null, estado: 'sin registro', contacto_por: '', ultima_nota: '', pausa: '' }],
    cobranza: { fuente: 'Zoho', corte: HOY, gestiones: [{ id: 1, cliente: 'Bar Mezquite', factura: '', nota: 'Pagan cuando cierre el mes; cambiaron de <dueño>', promesa: '', monto: null, por: 'José Luis', creado: '2026-11-02' },
      { id: 2, cliente: 'Norvin', factura: '', nota: 'Pago parcial en enero, piden quitar recargos.', promesa: '2027-01-15', monto: 50000, por: 'Carlos Tapia', creado: '2026-11-15' },
      { id: 3, cliente: 'La Barra de Ana', factura: '', nota: 'Paga con transferencia', promesa: '2026-12-19', monto: null, por: 'José Luis', creado: '2026-12-14' }], facturas: [{ ...fac('Público en general', 'José Luis', 41900, 40), conciliar: true }, fac('Bar Mezquite', 'José Luis', 21500, 97), fac('La Barra de Ana', 'José Luis', 16200, 95), fac('Hostal Cuatro Vientos', 'José Luis', 12400, 91), fac('Rosa de Sal', 'José Luis', 9000, 12),
      fac('Norvin', 'Carlos', 135900, 140)] },
    revision: [{ numero: 'SO-1188', fecha: '2026-12-08', cliente: 'Público en general', vendedor: 'José Luis', total: bruto(20000), motivo: 'Cliente genérico', estado: 'pendiente', tipo: '', cuenta: '', nota: '' },
      { numero: 'SO-1189', fecha: '2026-12-09', cliente: 'Público en general', vendedor: 'José Luis', total: bruto(8600), motivo: 'Cliente genérico', estado: 'pendiente', tipo: '', cuenta: '', nota: '' }],
    plan: [{ id: 1, persona: 'Carlos', titulo: 'Lista de precios 2027', medida: '', fecha: '2026-12-15', etapa: '', estado: 'pendiente', hecho_fecha: '', nota: '', visible: 0, origen: '' }, { id: 2, persona: 'José Luis', titulo: 'Dos fechas fijas de capacitación', medida: '', fecha: '2027-01-15', etapa: '', estado: 'pendiente', hecho_fecha: '', nota: '', visible: 1, origen: '' }],
    promociones: [{ id: 1, nombre: 'Bonificación 8%', detalle: 'Por llegar al objetivo del semestre.', aplica: 'Cuentas con objetivo', inicio: '2026-07-01', fin: '2026-12-31', visible: 1, resumen: '', avance: [
      { cuenta: 'Fonda Ámbar', vendedor: 'José Luis', base: 100000, objetivo: 120000, lleva: 115800, pedidos: 4, vencido: 0 }, { cuenta: 'Rosa de Sal', vendedor: 'José Luis', base: 50000, objetivo: 60000, lleva: 61000, pedidos: 3, vencido: 0 },
      { cuenta: 'Casa Olmo', vendedor: 'Carlos', base: 100000, objetivo: 130000, lleva: 40000, pedidos: 1, vencido: 0 }] },
      { id: 2, nombre: 'Cierres de inicio de año', detalle: 'Vinos con poca existencia a precio de cierre.', aplica: '', inicio: '2027-01-05', fin: '2027-01-31', visible: 0, resumen: 'Carlos entrega la lista el 19.', avance: [] }],
    eventos: [{ id: 1, persona: 'José Luis', nombre: 'Cata para el piso de Casa Olmo', tipo: 'Cata o cena maridaje', fecha: '2026-12-22', estado: 'solicitado', costo: 3000, botellas: 6 }, { id: 2, persona: 'Carlos', nombre: 'Capacitación en Ópalo', tipo: 'Capacitación', fecha: '2027-01-12', estado: 'solicitado', costo: 0, botellas: 4 }],
    cierres: [], reglas: { plan_gente: [], evento_tope: 10000, botella_muestra: 200, aplica_ajuste: 'Carlos' }, sync: {}, lunes: { numeros: [], personas: {}, publicado: false }, meses: [], mes: [],
    embudo: ['José Luis', 'Carlos', 'Daniel'].map((v) => ({ persona: v, fases: FASES.map((f) => { const L = seguimiento.filter((r) => r.persona === v && r.etapa === f); return { fase: f, n: L.length, cuentas: L.map((r) => r.cuenta) }; }),
      sin_fase: seguimiento.filter((r) => r.persona === v && !FASES.includes(r.etapa)).length })), zonas: [], prospectos: [], copeo: [{ persona: 'José Luis', cuenta: 'Hotel Piedra Viva', fecha: '2026-11-30', nota: 'Rosado por copa en la terraza', menciones: 2 }, { persona: 'José Luis', cuenta: 'Rosa de Sal', fecha: '2026-12-15', nota: 'Les propuse el Chenin por copa', menciones: 1 }],
    cuentas: [{ clave: 'hotel piedra viva', nombre: 'Hotel Piedra Viva', contacto: '', puesto: '', email: '', telefono: '', ciudad: '', estado: '', tipo: '', notas: '', copeo: 'si', copeo_vino: 'Rosado', fase: '', botellas_mes: null, pausa: '' }],
    encuestas: [{ token: 't1', cliente: 'Hotel Piedra Viva', clave: 'hotel piedra viva', persona: 'José Luis', creada: '2026-09-10', respuesta: 'contenta', comentario: 'Quisiéramos más capacitación al piso.', respondida: '2026-09-14' }], materiales: [], usa_envios: [], prosp_carlos: [], estrategia: [] };
}
