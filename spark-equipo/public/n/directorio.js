// Cuentas, Directorio on real data, in the shape the kit's screens take (kit/fw.js: directorio_tel, directorio_comp).
// The book: the Zoho clients in Mexico, the prospects typed in Spark and the accounts in the United States, each with who
// to talk to there. What somebody corrects in Spark (the account's record) is already merged in by the worker.
// Pure; what a person typed is escaped here.
import { esc, plural, MES, DIA, utc, buzon, quien, masDias, primerTel, hiloCuenta } from './vivo.js';
import { GENTE, CASA, pc } from './num.js';
import { norm, claveDe, copeoDe, deDirectorio, encuestaDe, tocaEncuesta } from './cuentas.js';

const dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, enc = encodeURIComponent, may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const deQuien = (p) => (p === CASA ? 'Tito · casa' : p || 'Sin dueño');
export const faltan = (d) => [!d.contacto && 'persona de contacto', !d.telefono && 'teléfono', !d.email && 'correo'].filter(Boolean);
const mx = (d) => d.pais === 'México';
/** Who may change an account's record or send its survey: Dirección, whoever carries it, and anybody when nobody does. */
export const puedeCon = (D, d) => !!D.yo.admin || d.vendedor === D.yo.persona || !d.vendedor;
/** The survey of an account that still waits for its answer (sent in the last 90 days), if any: sending again sends that same link. */
export const pendienteDe = (D, nombre) => { const u = encuestaDe(D, nombre).ultima; return u && !u.respondida && u.creada >= masDias(D.hoy, -90) ? u : null; };
/** The address of a survey: the one the worker gave when it made it, or the one its token makes. */
export const ligaDe = (D, e) => e.url || `${D.encuesta_base || ''}/e/${e.token}`;
/** The words of the survey message for an account, before the link: who is greeted, who writes, and where they pour us.
 *  otraVez: the survey was already sent and is sent again. */
export function mensajeEncuesta(D, d, otraVez = false) {
  const yo = D.yo, soy = yo.dueno ? 'Eric' : yo.persona || String(yo.nombre || '').trim().split(/\s+/)[0], de = soy ? `soy ${soy}, de Dos Búhos` : 'te escribimos de Dos Búhos', nombre = String(d.contacto || '').trim().split(/\s+/)[0];
  const LUGAR = { hotel: 'el hotel', restaurante: 'el restaurante', bar: 'el bar', cantina: 'la cantina', tienda: 'la tienda', vinoteca: 'la vinoteca', distribuidor: 'tu portafolio', grupo: 'el grupo' }, lugar = LUGAR[String(d.tipo || '').toLowerCase()];
  if (otraVez) return `Hola${nombre ? ` ${nombre}` : ''}, ${de}. Te dejo otra vez la encuesta: son 20 segundos para decirnos cómo te hemos atendido. Es una carita y un comentario.`;
  return `Hola${nombre ? ` ${nombre}` : ''}, ${de}. Gracias por tenernos ${lugar ? `en ${lugar}` : 'con ustedes'} este año. ¿Me regalas 20 segundos para decirnos cómo te hemos atendido? Es una carita y un comentario.`;
}

// The book this person sees, each line with what the screens say of it. What is missing (person, phone, mail) is asked only of the
// accounts in Mexico, the ones the team carries: the ones in the United States are the importer's to keep, and are listed as they are.
function libro(D) {
  const yo = D.yo, A = (D.directorio || []).filter((d) => yo.admin || d.vendedor === yo.persona || !d.vendedor).map((d) => { const s = deDirectorio(D, d), cp = copeoDe(D, s || { cuenta: d.nombre, cliente: d.nombre, persona: d.vendedor }), en = mx(d) ? encuestaDe(D, d.nombre, d) : { tag: null, frase: '', ultima: null, resp: null };
    return { d, s, cp, en, falta: mx(d) ? faltan(d) : [], k: d.clave || norm(d.nombre) }; }).sort((a, b) => a.d.nombre.localeCompare(b.d.nombre, 'es'));
  // the day the directory has to be complete: the task that asks for it, if there is one
  const meta = (D.tareas || []).filter((t) => t.estado !== 'hecha' && /directorio/i.test(t.titulo || '') && t.vence >= D.hoy).sort((a, b) => (a.vence < b.vence ? -1 : 1))[0];
  return { A, meta: meta ? `el ${DIA[utc(meta.vence).getUTCDay()]} ${+meta.vence.slice(8)}` : '' };
}
const FILTROS = [['Todas', 'n', () => true], ['Incompletas', 'a', (x) => x.falta.length > 0], ['México', 'n', (x) => mx(x.d)], ['Estados Unidos', 'n', (x) => !mx(x.d)], ['Con copeo', 'n', (x) => !!x.cp], ['Les toca encuesta', 'a', (x) => !!x.en.tag && x.en.tag[0] === 'Le toca']];
function listas(D, B, est, tel) {
  const hayUsa = B.A.some((x) => !mx(x.d)), C = FILTROS.filter(([t]) => (hayUsa && !tel) || (t !== 'México' && t !== 'Estados Unidos')).map(([t, k, es]) => [t, k, B.A.filter(es)]), filtro = C.some(([t]) => t === est.filtro) ? est.filtro : 'Todas';
  // The search: anywhere in the account's name; at the start of a word in its person, city, state or mail (so "ana" finds Ana and not
  // every account in Guanajuato); and in its phone when only a number is typed.
  const q = norm(est.busca), qp = palabras(est.busca), qd = /^[\d\s()+.-]+$/.test(est.busca || '') ? q.replace(/\D/g, '') : '';
  const L = C.find(([t]) => t === filtro)[2].filter((x) => !q || norm(x.d.nombre).includes(q) || (qp.length > 1 && palabras(`${x.d.contacto} ${x.d.puesto} ${x.d.ciudad} ${x.d.estado} ${x.d.email}`).includes(qp))
    || (qd && String(x.d.telefono || '').replace(/\D/g, '').includes(qd)));
  return { filtros: C.map(([t, k, X]) => [t, X.length, tel && t === 'Con copeo' ? 'acc' : k]), filtro, lista: L };
}
const contactoDe = (d) => [d.contacto, d.puesto].filter(Boolean).join(', ');
const ruta = (x) => `#/cuentas/directorio/${enc(x.k)}`;

// ---------------- Directorio, phone (kit: fw.directorio_tel). est: { filtro, busca, todas } ----------------
export function dirTel(D, est = {}) {
  const yo = D.yo, B = libro(D), V = listas(D, B, est, true), ver = est.todas || est.busca ? V.lista : V.lista.slice(0, 30), M = B.A.filter((x) => mx(x.d)), comp = M.filter((x) => !x.falta.length).length, n = M.length, conf = B.A.filter((x) => x.cp && x.cp[1] === 'acc').length;
  return { titulo: 'Directorio', buzon: buzon(D), vivo: true, busca: esc(est.busca || ''),
    banda: [['Directorio completo', `${comp} de ${n}`, B.meta ? `Meta: ${n} de ${n} ${B.meta}.` : 'Persona de contacto, teléfono y correo.', pc(comp, n) || 0, null], ['Sirven por copa', String(conf), conf ? 'Confirmado en su ficha.' : 'Ninguna lo tiene anotado.', null, null]],
    filtros: V.filtros, filtro: V.filtro, nota: 'Por nombre. Toca una cuenta para ver a su gente, llamar o escribir.', vacio: est.busca ? 'Ninguna cuenta con eso.' : 'Ninguna cuenta en esta lista.',
    resto: V.lista.length > ver.length ? `Ver las ${V.lista.length}` : '',
    filas: ver.map((x) => { const d = x.d;
      return [esc(d.nombre), esc(contactoDe(d)) || (mx(d) ? 'Falta el comprador' : esc(d.zona_nombre || '')), esc(d.telefono || ''), [...(yo.admin ? [d.vendedor ? [esc(deQuien(d.vendedor)), 'n'] : ['Sin dueño', 'a']] : []), ...(x.cp ? [[x.cp[0], x.cp[1]]] : []),
        ...(x.en.tag ? [[`Encuesta: ${x.en.tag[0].split(' · ')[0].toLowerCase()}`, x.en.tag[1]]] : []), ...x.falta.map((f) => [`Falta ${f === 'persona de contacto' ? 'comprador' : f}`, 'a'])], ruta(x)]; }) };
}

// ---------------- Directorio with the card, computer (kit: fw.directorio_comp). est: { filtro, busca, todas, usa, elegida: a key or null } ----------------
export function dirComp(D, est = {}) {
  const yo = D.yo, B = libro(D), V = listas(D, B, est, false), n = B.A.length, enMx = B.A.filter((x) => mx(x.d)), m = enMx.length, comp = enMx.filter((x) => !x.falta.length).length, inc = enMx.filter((x) => x.falta.length);
  const hace = new Date(utc(D.hoy).getTime() - 90 * 864e5).toISOString().slice(0, 10), R = (D.encuestas || []).filter((e) => e.respondida && e.respondida >= hace && B.A.some((x) => x.k === e.clave)), felices = R.filter((e) => e.respuesta === 'feliz').length, no = R.length - felices;
  const tocan = B.A.filter((x) => tocaEncuesta(D, x.d)).length;
  // by zone, the United States last; a zone keeps its heading and its count when its accounts are past the cut
  const zona = (x) => x.d.zona_nombre || 'Sin zona', Z = [...new Set(V.lista.map(zona))].sort((a, b) => (a.startsWith('Estados') ? 1 : 0) - (b.startsWith('Estados') ? 1 : 0) || a.localeCompare(b, 'es'));
  const orden = Z.flatMap((z) => V.lista.filter((x) => zona(x) === z)), ver = est.todas || est.busca ? orden : orden.slice(0, 40), vistos = new Set(ver);
  const el = est.elegida === null ? null : (est.elegida && B.A.find((x) => x.k === est.elegida)) || ver[0] || null;
  const fila = (x) => { const d = x.d; return { k: x.k, cuenta: esc(d.nombre), lugar: esc([d.tipo, d.ciudad].filter(Boolean).join(' · ')), contacto: esc(contactoDe(d)), tel: esc(d.telefono || ''), correo: !!d.email, atiende: esc(deQuien(d.vendedor)),
    copeo: x.cp ? [may(x.cp[0].replace(/^Copeo:? ?/, '')) || 'Sí', x.cp[1]] : null, no: ((D.cuentas || []).find((c) => c.clave === x.k) || {}).copeo === 'no' ? 'No' : '—', pide: mx(d), encuesta: x.en.tag, sel: !!el && el === x }; };
  let fichaD = null;
  if (el) { const d = el.d, tel = primerTel(d.telefono), puede = puedeCon(D, d), pend = pendienteDe(D, d.nombre), a = (D.cuentas || []).find((c) => c.clave === el.k) || {};
    const copeo = a.copeo === 'si' ? `${esc(a.copeo_vino || 'Sí')}.`
      : a.copeo === 'propuesto' ? 'Propuesto, sin respuesta.' : a.copeo === 'no' ? 'No sirve por copa.' : el.cp ? 'Por confirmar: lo dicen las notas.' : 'No sabemos.';
    const partes = mx(d) ? [[esc(d.telefono) || 'teléfono', !d.telefono], [esc(d.email) || 'correo', !d.email]] : [d.telefono, d.email].filter(Boolean).map((t) => [esc(t), false]);
    fichaD = { hilo: hiloCuenta(D, d.nombre, est), sin: mx(d) ? '' : 'Sin contacto anotado.', antes: esc([d.tipo, d.ciudad || d.zona_nombre, d.vendedor ? `la atiende ${deQuien(d.vendedor)}` : 'nadie la atiende todavía'].filter(Boolean).join(' · ')), nombre: esc(d.nombre), acciones: tel ? [['WhatsApp', 'wa'], ['Llamar', 'tel']] : [], editar: puede,
      gente: d.contacto || d.telefono || d.email ? [[esc(d.contacto) || 'Sin nombre', esc(d.puesto || ''), partes.length ? partes : [['Sin teléfono ni correo', false]]]] : [],
      // the bottles a month are what somebody reckons the account could buy, not what it pours by the glass; and the record says who touched it last, not who noted what
      datos: [['Copeo', copeo], ...(a.botellas_mes ? [['Podría comprar', `${a.botellas_mes} botellas al mes.`]] : []), ...(mx(d) ? [['Encuesta', el.en.frase]] : []), ...(d.notas ? [['Notas', esc(d.notas)]] : []),
        ...(a.por && a.actualizado ? [['Actualizada', `El ${dm(a.actualizado)}, por ${esc(String(a.por).split(' ')[0])}.`]] : [])],
      encuesta: mx(d) && puede && (d.vendido > 0 || d.dias_sin_pedir != null) ? { para: `Encuesta para ${esc(d.contacto || d.nombre)}`, texto: esc(mensajeEncuesta(D, d, !!pend)), enviar: pend ? 'Volver a enviar por WhatsApp' : 'Enviar por WhatsApp', cambiar: 'Cambiar el mensaje',
        nota: pend ? `Va la misma liga que se mandó el ${dm(pend.creada)}. Abre WhatsApp con el mensaje; la respuesta queda en esta ficha.` : 'La puede mandar quien lleva la cuenta o Dirección. Abre WhatsApp con el mensaje y la liga; la respuesta queda en esta ficha.' } : null,
      enlaces: el.s && !el.s.sinCRM ? ['Abrir su seguimiento'] : [], tel, irCuenta: el.s ? `#/cuentas/seguimiento/${enc(claveDe(D, el.s))}` : '' }; }
  const U = D.usa_envios || [];
  return { titulo: 'Directorio', panel: '', buzon: buzon(D), quien: quien(yo).etiqueta, vivo: true, busca: esc(est.busca || ''), nueva: true,
    banda: [{ l: 'Cuentas en el libro', v: String(n), de: '', t: n - enMx.length ? `${enMx.length} en México · ${n - enMx.length} en Estados Unidos.` : 'Todas en México.', pct: null, tono: null, barras: null, que: '' },
      { l: 'Con datos completos', v: String(comp), de: `de ${m}`, t: B.meta ? `Meta: ${m} de ${m} ${B.meta}.` : 'Persona de contacto, teléfono y correo.', pct: pc(comp, m) || 0, tono: null, barras: null, que: '' },
      { l: 'Sin correo', v: String(enMx.filter((x) => !x.d.email).length), de: '', t: `Sin persona de contacto: ${enMx.filter((x) => !x.d.contacto).length}.`, pct: null, tono: enMx.some((x) => !x.d.email) ? 'a' : null, barras: null, que: '' },
      { l: 'Encuestas del trimestre', v: R.length ? plural(felices, 'contento', 'contentos') : 'Sin respuestas', de: '', t: R.length ? `De ${plural(R.length, 'respuesta', 'respuestas')}.${no ? ` ${no === 1 ? '1 no contento: hay que llamarle' : `${no} no contentos: hay que llamarles`}.` : ''}` : 'En los últimos 90 días.', pct: null, tono: null, barras: null, que: '' },
      { l: 'Les toca encuesta', v: String(tocan), de: '', t: 'Clientes activos sin encuesta en 90 días.', pct: null, tono: tocan ? 'a' : null, barras: null, que: '' }],
    falta: inc.length ? [yo.admin ? `Faltan datos en ${plural(inc.length, 'cuenta', 'cuentas')}.` : `Te faltan datos en ${inc.length} de tus ${plural(enMx.length, 'cuenta', 'cuentas')}.`, 'Cada una necesita persona de contacto, teléfono y correo.',
      yo.admin ? [...GENTE, CASA, ''].map((p) => [p, inc.filter((x) => (x.d.vendedor || '') === p).length]).filter(([, k]) => k).map(([p, k]) => `${p === CASA ? 'La casa' : p || 'Sin dueño'}: ${k}`) : []] : null,
    filtros: V.filtros, filtro: V.filtro, nota: 'Por zona y por nombre. Una fila abre a su gente, su copeo y su encuesta.', vacio: est.busca ? 'Ninguna cuenta con eso.' : 'Ninguna cuenta en esta lista.',
    resto: V.lista.length > ver.length ? `Ver las ${V.lista.length}` : '', grupos: Z.map((z) => { const G = V.lista.filter((x) => zona(x) === z); return [esc(z), G.length, G.filter((x) => vistos.has(x)).map(fila)]; }),
    usa: yo.admin && U.length ? { titulo: 'Distribuidores en Estados Unidos', nota: `Cajas enviadas en ${D.hoy.slice(0, 4)}, del reporte del importador`, filas: (est.usa ? U : U.slice(0, 4)).map((e) => [esc(e.cliente), esc(e.estado || ''), String(e.cajas)]), resto: !est.usa && U.length > 4 ? `Ver los ${U.length}` : '' } : null,
    ficha: fichaD, elegida: el ? el.k : '', tel: fichaD ? fichaD.tel : '', irCuenta: fichaD ? fichaD.irCuenta : '', nombre: el ? el.d.nombre : '' };
}
/** The line of the book a key names, among the ones this person sees. */
const palabras = (s) => ` ${norm(s).replace(/[^a-z0-9]+/g, ' ').trim()}`;
export const lineaPorClave = (D, k) => (D.directorio || []).find((d) => (d.clave || norm(d.nombre)) === k && (D.yo.admin || d.vendedor === D.yo.persona || !d.vendedor)) || null;
