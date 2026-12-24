// Velada · orden de servicio: the texts Velada writes by itself (schedule, menu, bar, closing, staff meal) and the document.
// Used by evento.html and by the Worker (src/orden.js), which builds the copy without amounts for the salesperson to send to
// the team: sinMontos leaves out every price, cost and budget, and the quote's internal notes.
(function (root) {
root.ORDEN = function ({ C, E, CFG, V, sinMontos = false }) {
const m = x => (x < 0 ? "-" : "") + "$" + Math.round(Math.abs(x || 0)).toLocaleString("en-US");
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const get = (o, path) => path.split(".").reduce((a, k) => (a == null ? undefined : a[k]), o);
const limpio = t => sinMontos ? String(t).replace(/\s*[·(]?\s*\$\s?\d[\d,.]*( ?(p\/p|por persona|por invitado|c\/u|MXN|más IVA|\+ IVA))?\)?/g, "") : t;
const KV = pairs => `<div class="kv">${pairs.filter(p => p[1] !== "" && p[1] != null).map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("")}</div>`;
// 23 dic 2026 (Eric, after BNI stayed 75 min past its end): the end time is when guests are off the property. The last round
// and the end of the music come `antesMin` minutes earlier. Returns null when the quote has no end time or it is a restaurant
// table in regular hours (the restaurant's own closing applies).
function cierreEv() {
  if (!C || C.priv === false) return null;
  const fin = C.fin || (String(C.hora || "").match(/–\s*(\d{1,2}:\d{2})/) || [])[1] || ""; if (!fin) return null;
  const a = C.antesMin ?? CFG.tarde?.antesMin ?? 30, mx = C.tardeMax ?? CFG.tarde?.maxHoras ?? 1;
  return { fin, ronda: V.horaMenos(fin, a), tope: V.horaMenos(fin, -60 * mx), mx, media: C.tardeMedia || V.tardeMedia(C.pax, CFG), musica: !!C.musica };
}
const laS = t => (/^0?1:/.test(String(t)) ? "la " : "las ") + t;   // Spanish: "la 1:00", "las 21:00"
function cierreTxt() {
  const K = cierreEv(); if (!K) return "";
  return [`${K.ronda} · ÚLTIMA RONDA. La barra cierra con esta ronda y SE APAGA LA MÚSICA.${K.musica ? " El cliente trae música (DJ, grupo o bocinas): avísales 10 minutos antes." : ""}`,
    `${K.fin} · FIN DEL EVENTO. Para esta hora los invitados ya salieron de la propiedad: no es la hora de apagar la música, es la hora de cerrar.`,
    `Si a ${laS(K.fin)} siguen invitados: avísales que corre el tiempo después del cierre, ${sinMontos ? "que se cobra de su depósito; la coordinación les dice cuánto." : `${m(K.media)} más IVA por cada media hora o fracción, que sale de su depósito.`} Máximo ${K.mx} h (${K.tope}): a esa hora se cierra, sin excepción. Anota en el cierre del evento a qué hora salió el último invitado.`].join("\n");
}
function DEF(k) {
  if (!C) return "";
  const NO = C.notasOrden || {};   // the quote's per-section notes for the service order (21 dic 2026)
  if (k === "menu") { const MK = { "Menú Esencial": "esencial", "Menú Selección": "seleccion", "Menú Reserva": "reserva", "Parrillada de la huerta": "huerta", "Parrillada fuego y bodega": "fuego" }, M = V.menuParse((CFG.menus || {})[MK[C.menu]] || "");
    return [C.menu, ...M.cursos.map(([c, ds]) => `${c}: ${ds.join(/^(entrada|fuerte|postre)$/i.test(c) ? " o " : ", ")}`), M.nota, C.bocados, C.copa && C.copa !== "Sin selección" ? "Bienvenida: " + C.copa : ""].filter(Boolean).join("\n") + (C.pax ? `\n${C.pax} invitados` : "") + (NO.menu ? "\n" + NO.menu : ""); }
  if (k === "barra") return (C.bar ? `Barra libre ${C.bar}${C.sinAlcohol ? ` · ${C.sinAlcohol} sin alcohol` : ""}` : "Sin barra libre") + (NO.barra ? "\n" + NO.barra : "");
  if (k === "montaje") return NO.montaje || "";
  if (k === "crono") {
    // 21 dic 2026 (Eric, Melanie): tables and chairs take 10 min per table of 10 and must be done before the day or before
    // the place settings; the place settings take another 10 min per table, from the floor call.
    const mesas = Math.ceil((C.pax || 0) / 10), m = /^(\d{1,2}):(\d{2})/.exec(C.inicio || ""), ant = C.montajeAntes ?? 1;
    const hh = x => `${String(Math.floor(((x % 1440) + 1440) % 1440 / 60)).padStart(2, "0")}:${String(Math.round(((x % 60) + 60) % 60)).padStart(2, "0")}`;
    const antes = C.priv && mesas ? [`ANTES DEL DÍA, o a más tardar antes del montaje · Mesas y sillas: mover y acomodar ${mesas} mesas de 10 (unos ${mesas * 10} min). Tiene que estar listo antes de poner la loza.`,
      m ? `${hh(+m[1] * 60 + +m[2] - ant * 60)} · Llamado de piso. Montaje de mesas: mantelería, loza, cristalería y cubiertos (${mesas} mesas × 10 min, unos ${mesas * 10} min).` : ""].filter(Boolean) : [];
    const K = cierreEv(), fin = K ? [`${K.ronda} · Última ronda y se apaga la música`, `${K.fin} · Fin del evento: invitados fuera de la propiedad (ver Cierre)`] : [];
    return antes.concat((C.it || []).filter(x => x[3] !== "cierre").map(([t, h, d]) => `${t || "—"} · ${h}: ${d}`), fin).join("\n");
  }
  if (k === "prov") return C.lino?.n ? `Meseros banqueteros externos: ${V.PROV[get(E, "lino.prov") || C.lino?.tier || "premium"] || ""} · ${C.crew?.cena ? `${C.lino.n - C.crew.cena} × ${C.H} h y ${C.crew.cena} × ${C.crew.cenaH} h (llegan para la cena)` : `${C.lino.n} personas × ${C.H} h`}` : "";
  if (k === "contactos") return `Coordinación Dos Búhos: \nChef: \nCapitán del proveedor de meseros: `;
  return "";
}
// Kitchen leaves once its food is out (21 dic 2026); the service order says when, so nobody waits around.
function cocinaTxt(P) {
  const k = P.cocina || {}; if (!k.sale) return "";
  return `Cocina (chef, sous y cocineros): sale a las ${k.sale}, después de dejar limpia y ordenada su área${C.postre ? ` (el postre sale a las ${C.postre})` : ""}.\n` +
    `Lavaloza y coordinación: hasta las ${k.hasta}.`;
}
function comidaTxt(P) {
  const K = P.costo, n = K.comidaN || 0, own = n - (P.lino.n || 0) - (P.mdb.n || 0);
  if (!n || !CFG.comida) return "";
  return `Lalo prepara UNA sola comida para todo el equipo: ${n} personas (${own} nuestros${P.lino.n ? ` y ${P.lino.n} meseros externos` : ""}${P.mdb.n ? ` y ${P.mdb.n} meseros Dos Búhos` : ""}).\n` +
    `Qué: un plato fuerte grande, sencillo y que llene, con tortillas y agua. Lalo decide qué; por ejemplo, un arroz, un guisado o una sopa (son ejemplos, no un menú).\n` +
    (sinMontos ? "" : `Presupuesto: ${m(CFG.comida)} por persona, ${m(K.comida)} en total. Es tope: no se pasa.\n`) +
    `Nada del menú del evento: es comida aparte. Se come antes del servicio; quien llega más tarde come al llegar.`;
}
// Transport (19 dic 2026): budgeted for all of ours, paid only to whoever needs a ride home, and it's a contribution, not the
// whole taxi. The service order says so, so the coordinator pays it right on the night.
function transpTxt(P) {
  const q = P.filas.filter(f => f.transp); if (!q.length) return "";
  if (sinMontos) return "Hay apoyo para quien necesite que lo lleven a casa. Lo entrega la coordinación al final del evento, contra firma.";
  const amt = Math.max(...q.map(f => f.transp));
  return `${m(amt)} por persona para quien necesite que lo lleven a casa. Es una aportación al taxi, no el taxi completo.\n` +
    `Presupuesto: hasta ${m(P.costo.transporte)} (${q.length} de los nuestros). No se le paga a todos: solo a quien lo necesite; quien se va en su carro o con alguien no lo cobra.\n` +
    `Lo entrega la coordinación al final del evento, contra firma.`;
}
function cuerpo(P) {
  const v = k => get(E, "orden." + k) ?? DEF(({ menu: "menu", barra: "barra", montaje: "montaje", cronograma: "crono", proveedores: "prov", contactos: "contactos" })[k] || "");
  const box = (h, k) => v(k) ? `<h2>${h}</h2><div class="box">${esc(limpio(v(k)))}</div>` : "";
  return KV([["Cliente", C.cliente], ["Evento", C.evento], ["Fecha", C.fecha], ["Horario", C.hora], ["Invitados", get(E, "orden.paxFinal") || C.pax], ["Niños", get(E, "orden.ninos") || ""], ["Espacio", C.space + (C.estate ? " · hacienda completa" : "")], ["Espacios adicionales", (C.aux || []).length ? C.aux.join(", ") + (C.auxNota ? ` (${C.auxNota})` : "") : ""], ["Contacto el día", get(E, "orden.contacto") || ""], ["Llamado cocina", get(E, "orden.llamadoCocina") || ""], ["Llamado piso", get(E, "orden.llamadoPiso") || ""],
    ["Personal", `${C.crew.lider} coordinación · ${C.crew.coc} cocina · ${C.crew.lav} lavaloza · ${C.lino.n} del proveedor`], ["Prepara", C.por]]) +
    box("Montaje", "montaje") + box("Menú", "menu") + box("Alergias y restricciones", "alergias") + box("Barra", "barra") + box("Cronograma", "cronograma") + (cierreTxt() ? `<h2>Cierre</h2><div class="box">${esc(cierreTxt())}</div>` : "") + (cocinaTxt(P) ? `<h2>Salida de cocina</h2><div class="box">${esc(cocinaTxt(P))}</div>` : "") + (comidaTxt(P) ? `<h2>Comida del equipo</h2><div class="box">${esc(comidaTxt(P))}</div>` : "") + (transpTxt(P) ? `<h2>Apoyo para transporte</h2><div class="box">${esc(transpTxt(P))}</div>` : "") + box("Peticiones especiales", "especiales") + box("Proveedores externos", "proveedores") + box("Contactos del día", "contactos") +
    (C.loza ? `<h2>Loza rentada</h2><div class="box">Pedir ${C.loza.juegos} juegos al proveedor (piezas por invitado en la hoja de Lalo, pestaña Loza rentada).${sinMontos ? "" : ` Costo estimado ${m(C.loza.costo)}; va cobrado dentro del precio por persona del ${C.loza.en}.`} Se raspa y regresa en sus cajas; el lavaloza se queda con ollas y cocina.</div>` : "") +
    (C.mobExterno ? `<h2>Mesas y sillas</h2><div class="box">Las nuestras alcanzan para ${C.pax - C.mobExterno} invitados. Las de ${C.mobExterno} invitados las renta el cliente con un proveedor externo: confirmar quién las trae y a qué hora llegan.</div>` : "") +
    (C.sobremesa ? `<h2>Sobremesa</h2><div class="box">Incluye ${C.sobremesa.incluidas} h. Cotizadas ${C.sobremesa.h} h más: ${C.sobremesa.barra ? "las cubre la barra libre" : C.sobremesa.cortesia ? "cortesía de la casa" : `${sinMontos ? "" : `${m(C.sobremesa.monto)} antes de IVA de `}consumo mínimo (una copa por invitado por hora); lo que no consuman se entrega en botellas para llevar`}. Si se quedan más de lo cotizado, el capitán ofrece la sobremesa a la misma tarifa.</div>` : "") +
    (C.notasInternas && !sinMontos ? `<h2>Notas internas de la cotización</h2><div class="box">${esc(C.notasInternas)}</div>` : "");
}
return { cierreEv, laS, cierreTxt, DEF, cocinaTxt, comidaTxt, transpTxt, cuerpo };
};
})(globalThis);
