// An invented /api/data for the tests and for walking the new app without Spark (diseno/comparar: DATOS=modelo). Every
// name and figure is made up: the accounts are the ones of the canvas sample. The day is Wednesday 16 December 2026.
export const HOY = '2026-12-16', LUNES = '2026-12-14';
export const REP = { admin: false, dueno: false, persona: 'José Luis', nombre: 'José Luis' }, DIR = { admin: true, dueno: true, persona: null, nombre: 'Tito Alba' };
const IVA = 1.4674, bruto = (n) => Math.round(n * IVA);      // Zoho totals carry taxes; the app shows them without
const ms = (dia) => Date.parse(dia + 'T18:00:00Z');

const sem = (semana, persona, contactos, meta, mas = {}) => ({ semana, persona, en_curso: semana === LUNES, meta, contactos, veredicto: persona === 'Tito' ? 'Casa' : contactos >= meta ? 'Productiva' : 'A medias',
  cuentas: contactos, habiles: semana === LUNES ? 3 : 5, por_dia: 5, presencial: 4, llamadas: 3, mensajes: 5, horas: 12, horas_habiles: 24, con_tiempo: 0, prospeccion: 2, cobranza: 1, catas: 0, entregas: 0, ventas: 0, ordenes: 0, ...mas });
const con = (id, persona, fecha, cuenta, mas = {}) => ({ id, persona, fecha, zona: '', cuenta, tipo: 'Restaurante', distribuidor: '', actividad: 'Seguimiento', medio: 'Presencial', etapa: 'Compra regular', contacto: '', telefono: '',
  muestras: '', resultado: 'Pidieron la lista de precios.', siguiente_paso: 'Llamar', proximo: '2026-12-22', pedido: '', origen: 'hoja', minutos: 0, botellas_mes: 0, registrado: fecha + 'T20:00:00Z', en_hoja: true, semana: '', ...mas });
const seg = (cuenta, persona, proximo, mas = {}) => { const d = Math.round((Date.parse(HOY) - Date.parse(proximo)) / 864e5);
  return { cuenta, persona, ultimo_contacto: '2026-12-01', dias_sin_contacto: 15, proximo, dias_vencido: Math.max(0, d), estado: d > 0 ? 'vencida' : 'al día', etapa: 'Compra regular', ultima_nota: '', de_archivo: false, sugerencia: '', pausa: false, ...mas }; };
const ord = (fecha, vendedor, cliente, neto, n) => ({ fecha, semana: '', orden: `SO-${n}`, cliente, vendedor, total: bruto(neto), facturacion: 'Facturado', pago: 'Pagado' });
const fac = (cliente, vendedor, saldo, dias) => ({ fecha: '2026-08-01', vence: '2026-08-31', factura: `F-${saldo}`, cliente, saldo, vendedor, pronostico: 0, comentario: '', dias, conciliar: false });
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
    con(10, 'José Luis', '2026-12-03', 'Hotel Faro Azul', { actividad: 'Capacitación' })];
  const seguimiento = [
    seg('Hotel Piedra Viva', 'José Luis', '2026-11-26', { sugerencia: 'Llevar muestras del Tempranillo Gran Reserva.' }), seg('Hostal Cuatro Vientos', 'José Luis', '2026-12-12'),
    seg('La Mezcalera del Jardín', 'José Luis', HOY, { sugerencia: 'Confirmar fecha de la cata con el equipo de piso.' }), seg('Vinoteca Salto', 'José Luis', HOY, { ultima_nota: 'Ofrecer el resurtido antes de Navidad.' }),
    seg('Rosa de Sal', 'José Luis', HOY, { sugerencia: 'Agradecer el pedido y ofrecer la capacitación de enero.' }), seg('Fonda Ámbar', 'José Luis', HOY, { sugerencia: 'Llevar la lista de precios 2027.' }),
    seg('Bar Mezquite', 'José Luis', '2026-12-17'), seg('Casa Olmo', 'Carlos', '2026-12-20'), seg('Norvin', 'Carlos', '2026-12-19'),
    seg('Ópalo Polanco', 'Daniel', '2026-12-01'), seg('Ópalo Condesa', 'Daniel', '2026-12-03'), seg('Ópalo Roma', 'Daniel', '2026-12-05'), seg('Ópalo Coyoacán', 'Daniel', '2026-12-21')];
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
    pedidos: [{ vendedor: 'José Luis', ya_les_tocaba: [{ cliente: 'Vinoteca Salto', vendedor: 'José Luis', pedidos_12m: 4, total_12m: bruto(48000), dias_sin_pedir: 70, cada_dias: 45 }, { cliente: 'Café Arriero', vendedor: 'José Luis', pedidos_12m: 2, total_12m: bruto(15400), dias_sin_pedir: 95, cada_dias: 60 }] },
      { vendedor: 'Carlos', ya_les_tocaba: [{ cliente: 'Casa Olmo', vendedor: 'Carlos', pedidos_12m: 6, total_12m: bruto(129600), dias_sin_pedir: 50, cada_dias: 30 }] }, { vendedor: 'Tito', ya_les_tocaba: [] }],
    clientes: [{ cliente: 'Hotel Piedra Viva', vendedor: 'José Luis', actual: 300000 }, { cliente: 'Fonda Ámbar', vendedor: 'José Luis', actual: 280000 }, { cliente: 'Rosa de Sal', vendedor: 'José Luis', actual: 260000 }, { cliente: 'Vinoteca Salto', vendedor: 'José Luis', actual: 250000 }, { cliente: 'Bar Mezquite', vendedor: 'José Luis', actual: 194600 },
      { cliente: 'Casa Olmo', vendedor: 'Carlos', actual: 900000 }, { cliente: 'Norvin', vendedor: 'Carlos', actual: 816300 }],
    cobranza: { fuente: 'Zoho', corte: HOY, gestiones: [], facturas: [fac('Bar Mezquite', 'José Luis', 21300, 120), fac('La Barra de Ana', 'José Luis', 15800, 101), fac('Hostal Cuatro Vientos', 'José Luis', 13000, 96), fac('Rosa de Sal', 'José Luis', 9000, 12),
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
    directorio: [], embudo: [], zonas: [], prospectos: [], copeo: [], cobertura: [], cuentas: [], encuestas: [], materiales: [], usa_envios: [], prosp_carlos: [], estrategia: [] };
}
