// Where a tap leads in the preview: from the frame on screen and what was tapped, to the frame that shows the result.
// Pure functions, tested without a browser (test/ruta.test.js). Each frame says where it stands in marcos.json (section,
// page tab, the choices that are on, sheet, role), which diseno/kit/exporta.py reads from the frame's own markup.
// When a screen is wired to real data its own code takes over; this is only how the sample screens connect.

/** 'Por confirmar · 2' and 'Fichas 12' without their count. */
export const sinCuenta = (t) => t.replace(/\s+/g, ' ').trim().replace(/(\s*·)?\s*\d+$/, '');

// Each screen once, in the order of the app: a stage 0 frame takes the place of the Final frame it replaced.
const ORDEN = new WeakMap();
export function enOrden(marcos) {
  if (!ORDEN.has(marcos)) {
    const por = new Map(marcos.map((m) => [m.marco, m])), puestos = new Set(marcos.map((m) => m.sustituido_por).filter(Boolean));
    ORDEN.set(marcos, marcos.filter((m) => m.sustituido_por || !puestos.has(m.marco)).map((m) => por.get(m.sustituido_por) || m));
  }
  return ORDEN.get(marcos);
}

// The frame the app would rather show: same role as the screen in view, the plain view before its variants, then the
// order of the app (Array.prototype.sort is stable).
function mejor(marcos, actual, sirve) {
  const peso = (m) => (m.rol === actual.rol ? 0 : 2) + (m.variante ? 1 : 0);
  return enOrden(marcos).filter(sirve).sort((a, b) => peso(a) - peso(b))[0] || null;
}

/** An item of the bar (phone), of the top menu (computer), or of the "Más" sheet. */
export function aSeccion(marcos, actual, seccion) {
  const es = (m) => m.tipo === actual.tipo && !m.hoja && m.seccion === seccion;
  // a section opens on one of its tabbed pages, not on a page reached from inside it ("Lo que viene", "Efectividad" on the phone)
  return mejor(marcos, actual, (m) => es(m) && m.pestana) || mejor(marcos, actual, es);
}

/** A page tab of the section in view. Dirección's phone says "Promociones" where the rep's page says "Promociones y estrategia". */
export function aPestana(marcos, actual, pestana) {
  const p = sinCuenta(pestana), aqui = (m) => m.tipo === actual.tipo && !m.hoja && m.seccion === actual.seccion && m.pestana;
  return mejor(marcos, actual, (m) => aqui(m) && m.pestana === p) || mejor(marcos, actual, (m) => aqui(m) && (m.pestana.startsWith(p) || p.startsWith(m.pestana)));
}

/** One of several choices of the page in view ("Esta semana | El año"): the frame of the same page with that one on. */
export const aEleccion = (marcos, actual, eleccion) => mejor(marcos, actual, (m) => m.marco !== actual.marco && m.tipo === actual.tipo && !m.hoja
  && m.seccion === actual.seccion && m.pestana === actual.pestana && (m.prendidos || []).includes(sinCuenta(eleccion)));

/** The "Más" sheet or the Registrar sheet, for the role in view. */
export const aHoja = (marcos, actual, hoja) => mejor(marcos, actual, (m) => m.tipo === actual.tipo && m.hoja === hoja);

/** A row of the sheet in view. */
export function enHoja(marcos, actual, texto) {
  const t = texto.replace(/\s+/g, ' ').trim(), por = (n) => marcos.find((m) => m.marco === n) || null;
  if (actual.hoja === 'Más') { const s = ['Prospectos', 'Plan', 'Ajustes'].find((x) => t.startsWith(x)); return s ? aSeccion(marcos, actual, s) : null; }
  if (actual.hoja !== 'Registrar') return null;
  const forma = [['Tarea para', 'e_p_f_tarea'], ['Cliente o prospecto nuevo', 'e_p_f_cuenta_nueva'], ['Lead para', 'f_p_lead'], ['Evento', 'e_p_f_evento_pedir']].find(([x]) => t.startsWith(x));
  if (actual.tipo === 'comp') return forma ? null : por('e_d_regpanel');      // on the computer only the contact form is drawn
  return por(forma ? forma[1] : 'f_p_reg');                                    // any other row is an account: register a contact
}

/** Where the preview opens: Inicio as Dirección sees it, on the phone or on the computer. */
export const inicio = (marcos, tel) => marcos.find((m) => m.marco === (tel ? 'e_p_dir_inicio' : 'e_d_inicio'));
