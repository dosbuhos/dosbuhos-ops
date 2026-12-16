// Ajustes on real data, in the shape the kit's screens take (kit/fa.js): how fresh the data is (D.sync), who sees what (the
// logins of GET /api/admin/people), the rules, how Spark estimates (D.estimados) and the mails it sends. For Dirección:
// an administrator who carries accounts of his own does not give logins. Pure; what a person typed is escaped here.
import { esc, plural, MES, quien, buzon } from './vivo.js';
import { peso } from './num.js';
import { estimados } from '../estima.js';
import { reglas } from './recursos.js';

/** Who may open Ajustes: Dirección, or an administrator with no accounts of his own. */
// Today's app stays reachable for two weeks after the switch (until 30 Dec 2026): src/worker.js serves it at /?hoy=1.
export const HOY = ['Abrir la app de antes', '../?hoy=1'];

export const puedeAjustes = (D) => !!D.yo.admin && (!!D.yo.dueno || !D.yo.persona);
const TZ = 'America/Mexico_City';
// "Hoy, 6:00", "Ayer, 18:00", "14 dic, 6:00": when a reading ran, in San Miguel's time
export function cuandoCorrio(iso, hoy) {
  if (!iso) return 'Nunca';
  const t = new Date(iso), dia = t.toLocaleDateString('en-CA', { timeZone: TZ }), hora = t.toLocaleTimeString('es-MX', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(/^0(\d)/, '$1');
  const ayer = new Date(Date.parse(`${hoy}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);
  return `${dia === hoy ? 'Hoy' : dia === ayer ? 'Ayer' : `${+dia.slice(8)} ${MES[+dia.slice(5, 7) - 1].slice(0, 3)}`}, ${hora}`;
}
const estado = (s) => (!s ? ['Nunca', 'n'] : s.ok ? (s.aviso ? ['Con aviso', 'a'] : ['Bien', 'g']) : ['Falló', 'r']);
const tono = (s) => (!s ? null : !s.ok ? 'r' : s.aviso ? 'a' : 'g');
const miles = (n) => Number(n || 0).toLocaleString('en-US');
/** What a login sees, said in a line. */
export const queVe = (p) => (p.rol === 'admin' ? (p.persona ? 'Administrador con cartera: ve a todos, no da accesos' : 'Administrador: ve y cambia todo') : 'Vendedor: ve lo suyo');
const GENTE_ALTA = (P) => [...((P && P.gente) || []), 'Administrador'];
/** The choices of whose a new login is: the people Spark knows, and an administrator. */
export const opcionesAcceso = GENTE_ALTA;
/** What the people route takes for a new login. */
export const cuerpoAcceso = (correo, persona) => ({ email: String(correo || '').trim().toLowerCase(), persona: persona === 'Administrador' ? '' : persona, rol: persona === 'Administrador' ? 'admin' : 'rep' });

function partes(D, P, est) {
  const S = D.sync || {}, h = S.hoja, z = S.zoho, ia = S.ia, q = S.calidad, hoy = D.hoy, E = D.estimados || estimados(D);
  const gente = P ? P.people : null, reps = gente ? gente.filter((p) => p.rol !== 'admin').length : 0;
  const pct = (x) => `${Math.round((x || 0) * 100)}%`;
  const hojaSin = P && P.correo_hoja && !(h && h.ok) ? ` Debe estar compartida (lector) con ${esc(P.correo_hoja)}.` : '';
  const pend = h && h.a_la_hoja && h.a_la_hoja.pendientes ? ` ${plural(h.a_la_hoja.pendientes, 'contacto de la app espera', 'contactos de la app esperan')} subir a la hoja.` : '';
  return {
    banda: [['Hoja del CRM', cuandoCorrio(h && h.at, hoy), h ? (h.ok ? `Cada hora de 7:00 a 21:00. ${miles(h.rows)} renglones.` : esc(h.error || 'La última lectura falló.')) : 'Todavía no corre.', tono(h)],
      ['Zoho', cuandoCorrio(z && z.at, hoy), z ? (z.ok ? `A las 6:00, 12:00 y 18:00. ${miles(z.orders)} órdenes.${z.aviso ? ' Sin acceso a facturas.' : ''}` : esc(z.error || 'La última lectura falló.')) : 'Todavía no corre.', tono(z)],
      ['Siguientes pasos sugeridos', cuandoCorrio(ia && ia.at, hoy), ia ? (ia.ok ? `Después de la lectura de las 6:00. Para ${plural(ia.escritas || 0, 'cuenta', 'cuentas')}.` : esc(ia.error || 'Falló.')) : 'Todavía no corre.', tono(ia)],
      ['Accesos', gente ? plural(gente.length, 'persona', 'personas') : '—', gente ? `${reps} del equipo de ventas y ${gente.length - reps} ${gente.length - reps === 1 ? 'administrador' : 'administradores'}.` : est.errorGente ? 'No se pudo leer quién entra.' : 'Leyendo quién entra…', null]],
    datos: [['Hoja del CRM', `Lee la hoja de Drive a las 6:00 y cada hora de 7:00 a 21:00. Última vez: ${cuandoCorrio(h && h.at, hoy).toLowerCase()}${h && h.ok ? `, ${miles(h.rows)} renglones` : ''}.${pend}${hojaSin}`, estado(h), ''],
      ['Zoho', `Lee órdenes y cobranza a las 6:00, 12:00 y 18:00. Última vez: ${cuandoCorrio(z && z.at, hoy).toLowerCase()}${z && z.ok ? `, ${miles(z.orders)} órdenes` : ''}.${z && z.aviso ? ` ${esc(z.aviso)}` : ''}`, estado(z), ''],
      ['Siguientes pasos sugeridos', `Claude los escribe después de la lectura de las 6:00. Última vez: ${cuandoCorrio(ia && ia.at, hoy).toLowerCase()}${ia && ia.ok ? `, para ${plural(ia.escritas || 0, 'cuenta', 'cuentas')}` : ''}.`, estado(ia), ''],
      ['Calidad de los contactos', `Califica la semana cerrada cada mañana a las 6:00.${q && q.semana ? ` Última: semana del ${+q.semana.slice(8)} de ${MES[+q.semana.slice(5, 7) - 1]}.` : ''}`, estado(q), '']],
    reglas: [...reglas(D).map(([t, x]) => [t, x, null]), ['Presupuesto 2026 y metas 2027', 'El presupuesto de 2026 está en Spark; las metas de 2027 todavía no.', ['Abrir', '#/plan/estrategia']]],
    valor: [['Valor al año de un prospecto', `Lo que nos compra al año en promedio una cuenta de su tipo: distribuidor ${peso(E.anual.dist)}, restaurante u hotel ${peso(E.anual.horeca)}, cualquier otra ${peso(E.anual.directo)}. Dice Estimado hasta que quien lo lleva lo ajusta.`, ['Ver los prospectos', '#/prospectos/zonas']],
      ['Lo probable, por etapa', `Lead 10%, contacto inicial ${pct(E.prob.inicial)} y en proceso ${pct(E.prob.proceso)}: nuestra historia, mezclada con 15% y 35% de partida. Se vuelve a calcular con cada lectura.`, null],
      ['Próximo pedido de un cliente', 'Su pedido promedio en la fecha que marca su ritmo, por la temporada de esas semanas. Los que compran por un distribuidor no tienen estimado.', ['Ver Lo que viene', '#/ventas/viene']]],
    correos: [['Resumen diario', 'Todos los días a las 7:30, a Dirección.'], ['Resumen de la semana', 'Los martes a las 7:30, con la semana ya cerrada.'], ['Al equipo', 'Spark no le manda correos: lo suyo le aparece en su Inicio y en el Buzón.']],
  };
}
const boton = (est) => (est.sincronizando ? 'Sincronizando…' : 'Sincronizar ahora');
/** Ajustes on the computer (kit: fa.ajustes_comp). P: what GET /api/admin/people answered, or null while it is read. est: { quitar, correo, persona, error } */
export function ajustesComp(D, P, est = {}) {
  const X = partes(D, P, est), ops = GENTE_ALTA(P);
  return { titulo: 'Ajustes', buzon: buzon(D), quien: quien(D.yo).etiqueta, boton: boton(est), error: esc(est.error || ''), banda: X.banda, datos: X.datos,
    accesos: { enlace: '', pista: 'Un vendedor ve lo suyo, más el total del equipo contra la meta. Los administradores ven a todo el equipo; uno con cartera propia (Carlos) no da accesos, no reasigna ventas ni verifica pedidos. Quien administra el Hub entra siempre como Dirección.',
      filas: P ? P.people.map((p) => [esc(p.email), esc(p.persona || 'Dirección'), queVe(p), esc(p.email)]) : [], correo: esc(est.correo || ''), persona: ops.includes(est.persona) ? est.persona : ops[0], ops, quitar: esc(est.quitar || '') },
    reglas: X.reglas, valor: X.valor, correos: { filas: X.correos, enlace: '' }, hoy: HOY, version: [['Versión', esc(String(D.v || '').slice(0, 8)) || '—'], ['Entraste como', quien(D.yo).etiqueta]] };
}
/** Ajustes on the phone (kit: fa.ajustes_tel). */
export function ajustesTel(D, P, est = {}) {
  const X = partes(D, P, est);
  return { titulo: 'Ajustes', buzon: buzon(D), boton: boton(est), error: esc(est.error || ''), banda: X.banda.slice(0, 3),
    accesos: { cuenta: P ? plural(P.people.length, 'persona', 'personas') : '', quitar: esc(est.quitar || ''), filas: P ? P.people.map((p) => [esc(p.persona || 'Dirección'), `${esc(p.email)} · ${queVe(p).toLowerCase()}`, esc(p.email)]) : [] },
    reglas: X.reglas.map(([t, x]) => [t, x]), valor: X.valor.map(([t, x]) => [t, x]), correos: X.correos, hoy: HOY };
}
