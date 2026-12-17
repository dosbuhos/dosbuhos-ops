// Programas (Eric, 17 Dec 2026): what Dos Búhos is running this month and whether it is picking up, the calendar's
// suggestions to activate, and for each program a brief for marketing and a prompt for an AI image (Claude writes both).
// The page has no frame on the canvas yet: the chrome (top bar, phone tabs) comes from the day page the kit draws, and
// the rest is drawn here with the house colours (UX.md): dark band, beige ground, rows on rules, no white cards.
//   pagina(r, { tel, dinero, puede })   the page's HTML (the band and the body), from /api/programas
//   ficha(p, { puede })                 the sheet of one program (edit, brief, image prompt)
const C = { banda: '#444340', papel: '#f1ecdf', tenue: '#c9c3b6', fondo: '#f6f4ee', tinta: '#1c1a18', tinta2: '#4a4540', mut: '#69635a', raya: '#dcd6c8',
  acento: '#0a6f7c', rojo: '#a3301e', ambar: '#855600', verde: '#2a6a3c', continuo: '#0a6f7c', promocion: '#7d5a9c', terminado: '#9b958a' };
const F = "font-family: Archivo, system-ui, sans-serif", BOD = "font-family: 'Bodoni Moda', Georgia, serif";
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fc = (f) => (f ? `${Number(f.slice(8))} ${MES_C[Number(f.slice(5, 7)) - 1]}` : '');
const pesos = (n) => `$${Math.round(n).toLocaleString('es-MX')}`;
const miles = (n) => (n >= 10000 ? `$${Math.round(n / 1000)} mil` : pesos(n));
const der = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`;
const mas = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
export const MEGAFONO = (s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M8 15l1.2 4.2"/></svg>`;

/** A change against last year as words and a colour: "+40% contra el año pasado". */
function contra(ahora, antes, que = 'el año pasado') {
  if (antes == null) return ['Sin dato del año pasado para comparar.', C.mut];
  if (!antes) return [ahora ? `El año pasado: nada en esas fechas.` : 'Tampoco hubo el año pasado.', C.mut];
  const p = Math.round(((ahora - antes) / antes) * 100);
  return [`${p > 0 ? '+' : ''}${p}% contra ${que} (${antes})`, p >= 5 ? C.verde : p <= -5 ? C.rojo : C.mut];
}
/** The program's headline number: [big, what it is, comparison, colour], from what the server measured. */
export function numero(p, dinero) {
  const m = p.numeros || {};
  if (p.empieza) return [fc(p.desde), 'empieza', 'Se mide desde que empiece.', C.mut];
  if (m.descuento) { const d = m.descuento;
    if (!dinero) return [d.cuentas, `cuentas con ${d.pct}% de descuento`, m.ventana, C.mut];
    const dif = d.promedioResto ? Math.round(((d.promedio - d.promedioResto) / d.promedioResto) * 100) : 0;
    return [miles(d.regalado), `en descuentos, ${d.cuentas} ${d.cuentas === 1 ? 'cuenta' : 'cuentas'} (${m.ventana})`,
      d.cuentas ? `Su cuenta promedio, ${pesos(d.promedio)}: ${dif >= 0 ? `${dif}% más` : `${-dif}% menos`} que una cuenta sin descuento (${pesos(d.promedioResto)}).` : 'Nadie lo usó en estas fechas.', d.cuentas && dif < 0 ? C.rojo : C.mut]; }
  if (m.vendido) { const v = m.vendido, [t, col] = contra(v.u, v.antes && v.antes.u);
    return [v.u, `vendidos en Parrot, ${m.ventana}${dinero && v.neto ? ` (${miles(v.neto)})` : ''}`, t, col]; }
  if (m.personas) { const x = m.personas, [t, col] = contra(x.n, x.antes && x.antes.n);
    return [x.n, `personas los ${x.dia}, ${m.ventana}`, t, col]; }
  if (p.descuento) return ['–', 'sin cuentas con ese descuento', '', C.mut];
  return ['–', 'sin número todavía', 'Dile a Pulso qué producto de Parrot o qué día de la semana medir.', C.ambar];
}
const fechas = (p) => (p.tipo === 'continuo' ? (p.cuando || 'Cada semana') : `${fc(p.desde)} al ${fc(p.hasta)}${p.cuando && !/^\d{4}-/.test(p.cuando) ? `, ${p.cuando}` : ''}`);
const estadoTxt = (p) => (p.empieza ? `Empieza el ${fc(p.desde)}` : p.estado === 'pausado' ? 'Pausado' : p.estado === 'terminado' ? 'Terminó' : 'Corriendo');

const fila = (p, dinero, tel) => { const [n, que, comp, col] = numero(p, dinero), color = p.estado === 'activo' && !p.empieza ? C[p.tipo] : C.terminado;
  return `<a href="#/programas/p/${p.id}" data-programa="${p.id}" style="display: flex; ${tel ? 'flex-direction: column; gap: 10px;' : 'align-items: flex-start; gap: 24px;'} padding: 18px 0 18px 14px; border-top: 1px solid ${C.raya}; box-shadow: inset 4px 0 0 ${color}; color: ${C.tinta};">
  <span style="display: flex; flex-direction: column; gap: 5px; flex: 1 1 auto; min-width: 0;">
    <span style="font-size: 13px; font-weight: 650; color: ${color};">${p.tipo === 'continuo' ? 'Continuo' : 'Promoción'} · ${estadoTxt(p)}</span>
    <span style="font-size: 19px; font-weight: 700; line-height: 1.25;">${esc(p.titulo)}</span>
    <span style="font-size: 14px; color: ${C.tinta2};">${esc(fechas(p))}${p.responsable ? ` · ${esc(p.responsable)}` : ''}</span>
    ${p.idea ? `<span style="font-size: 14px; color: ${C.mut}; line-height: 1.4;">${esc(p.idea)}</span>` : ''}
  </span>
  <span style="display: flex; ${tel ? 'align-items: baseline; gap: 10px; flex-wrap: wrap;' : 'flex-direction: column; align-items: flex-end; text-align: right; gap: 3px; flex: 0 0 300px;'}">
    <span style="font-size: ${tel ? 30 : 34}px; font-weight: 750; line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: -0.01em;">${esc(n)}</span>
    <span style="font-size: 14px; color: ${C.tinta2};">${esc(que)}</span>
    ${comp ? `<span style="font-size: 13px; color: ${col}; font-weight: ${col === C.mut ? 400 : 650}; ${tel ? 'flex-basis: 100%;' : ''}">${esc(comp)}</span>` : ''}
  </span>
  ${tel ? '' : `<span style="color: #9b958a; padding-top: 22px;">${der}</span>`}
</a>`; };

const sugerencia = (s, puede, tel) => `<div style="display: flex; ${tel ? 'flex-direction: column; gap: 10px;' : 'align-items: center; gap: 24px;'} padding: 16px 0; border-top: 1px solid ${C.raya};">
  <span style="flex: 0 0 auto; ${tel ? '' : 'width: 84px;'} font-size: 15px; font-weight: 700; color: ${C.acento};">${s.f ? fc(s.f) : `Todo ${MESES[Number(s.mes.slice(5)) - 1]}`}</span>
  <span style="display: flex; flex-direction: column; gap: 4px; flex: 1 1 auto; min-width: 0;">
    <span style="font-size: 17px; font-weight: 700;">${esc(s.t)}</span>
    <span style="font-size: 14px; color: ${C.tinta2}; line-height: 1.4;">${esc(s.idea)}</span>
    <span style="font-size: 13px; color: ${C.mut};">Se mide: ${esc(s.medir)}</span>
  </span>
  ${puede ? `<button type="button" data-activar="${esc(s.clave)}" style="flex: 0 0 auto; min-height: 44px; padding: 0 18px; border: 1.5px solid ${C.acento}; border-radius: 22px; background: transparent; color: ${C.acento}; font: 650 15px Archivo, system-ui, sans-serif; cursor: pointer; ${tel ? 'width: 100%;' : ''}">Activar</button>` : ''}
</div>`;

const h2 = (t, sub) => `<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 6px 16px; flex-wrap: wrap; padding-bottom: 10px;"><h2 style="${BOD}; font-size: 28px; font-weight: 500; line-height: 1.15; margin: 0;">${t}</h2>${sub ? `<span style="font-size: 14px; color: ${C.mut};">${sub}</span>` : ''}</div>`;

export function pagina(r, { tel = false, dinero = false, puede = false } = {}) {
  const hoy = r.hoy, mes = `${MESES[Number(hoy.slice(5, 7)) - 1]} ${hoy.slice(0, 4)}`;
  const corren = r.programas.filter((p) => p.estado === 'activo' && !p.empieza), vienen = r.programas.filter((p) => p.estado === 'activo' && p.empieza),
    otros = r.programas.filter((p) => p.estado !== 'activo');
  const prox = r.sugerencias.find((s) => s.f), regalado = r.programas.reduce((s, p) => s + ((p.numeros && p.numeros.descuento && p.numeros.descuento.regalado) || 0), 0);
  const pad = tel ? '0 16px' : '0 24px';
  const banda = `<section aria-label="Programas de ${mes}" style="${F}; background: ${C.banda}; color: ${C.papel};"><div style="max-width: 1366px; margin: 0 auto; padding: ${tel ? '18px 16px 24px' : '28px 24px 32px'}; display: flex; flex-direction: column; gap: ${tel ? 18 : 22}px;">
  <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 14px; flex-wrap: wrap;">
    <div><div style="font-size: 14px; color: ${C.tenue};">Lo que está corriendo y lo que conviene preparar</div><h1 style="${BOD}; font-size: ${tel ? 32 : 44}px; line-height: 1.1; font-weight: 500; margin: 4px 0 0; text-transform: capitalize;">${mes}</h1></div>
    ${puede ? `<button type="button" data-nuevo style="display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 18px; border: 0; border-radius: 22px; background: ${C.papel}; color: ${C.tinta}; font: 650 15px Archivo, system-ui, sans-serif; cursor: pointer;">${mas}Nuevo programa</button>` : ''}
  </div>
  <div style="display: flex; gap: ${tel ? '16px 28px' : '24px 56px'}; flex-wrap: wrap;">
    <div style="display: flex; align-items: center; gap: 14px;"><span style="font-size: ${tel ? 56 : 72}px; font-weight: 750; line-height: .9;">${corren.length}</span><span><span style="display: block; font-size: 18px; font-weight: 650;">${corren.length === 1 ? 'programa corriendo' : 'programas corriendo'}</span><span style="display: block; font-size: 14px; color: ${C.tenue}; margin-top: 3px;">${vienen.length ? `${vienen.length} ${vienen.length === 1 ? 'empieza' : 'empiezan'} pronto.` : 'Ninguno programado para después.'}</span></span></div>
    ${prox ? `<div style="display: flex; flex-direction: column; gap: 3px; padding-left: ${tel ? 0 : 28}px; ${tel ? '' : `border-left: 1px solid #5c5a55;`}"><span style="font-size: 14px; color: ${C.tenue};">Siguiente fecha del calendario</span><span style="font-size: 22px; font-weight: 700;">${esc(prox.t)}</span><span style="font-size: 14px; color: ${C.tenue};">${fc(prox.f)}: prepárala unas dos semanas antes</span></div>` : ''}
    ${dinero && regalado ? `<div style="display: flex; flex-direction: column; gap: 3px; padding-left: ${tel ? 0 : 28}px; ${tel ? '' : `border-left: 1px solid #5c5a55;`}"><span style="font-size: 14px; color: ${C.tenue};">En descuentos, últimas 4 semanas</span><span style="font-size: 22px; font-weight: 700; color: #f2a490;">${miles(regalado)}</span><span style="font-size: 14px; color: ${C.tenue};">lo que cuestan los programas con descuento</span></div>` : ''}
  </div>
</div></section>`;
  const bloque = (t, sub, cuerpo) => `<section aria-label="${t}" style="display: flex; flex-direction: column;">${h2(t, sub)}${cuerpo}<div style="border-top: 1px solid ${C.raya};"></div></section>`;
  const meses = [...new Set(r.sugerencias.map((s) => s.mes))];
  const cuerpo = `<main style="${F}; background: ${C.fondo}; color: ${C.tinta}; padding: ${tel ? '20px 0 40px' : '32px 0 56px'};"><div style="max-width: 1366px; margin: 0 auto; padding: ${pad}; display: flex; flex-direction: column; gap: ${tel ? 32 : 44}px;">
  ${bloque('Corriendo', corren.length ? 'El número de cada uno, contra el año pasado cuando hay con qué comparar' : '', corren.length ? corren.map((p) => fila(p, dinero, tel)).join('') : `<p style="padding: 16px 0; border-top: 1px solid ${C.raya}; color: ${C.mut}; margin: 0;">Nada corriendo. Activa una de las sugerencias de abajo.</p>`)}
  ${vienen.length ? bloque('Ya programados', '', vienen.map((p) => fila(p, dinero, tel)).join('')) : ''}
  ${bloque('Para preparar', 'Del calendario: activa la que vayan a hacer y queda aquí con su número', meses.map((m) => `<h3 style="margin: 14px 0 0; padding: 0 0 6px; font-size: 14px; font-weight: 700; color: ${C.mut}; text-transform: capitalize;">${MESES[Number(m.slice(5)) - 1]}</h3>${r.sugerencias.filter((s) => s.mes === m).map((s) => sugerencia(s, puede, tel)).join('')}`).join('') || `<p style="padding: 16px 0; border-top: 1px solid ${C.raya}; color: ${C.mut}; margin: 0;">Todas las fechas del calendario ya están activas.</p>`)}
  ${otros.length ? bloque('Pausados y terminados', '', otros.map((p) => fila(p, dinero, tel)).join('')) : ''}
</div></main>`;
  return banda + cuerpo;
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
/** The sheet of one program: what it is and how it's measured (editable unless the account is a host's), the brief and the image prompt. */
export function ficha(p, { puede = false } = {}) {
  const campo = 'display: block; width: 100%; min-height: 44px; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 10px; background: #fdfcf9; color: #1c1a18; font: 400 16px/1.4 Archivo, system-ui, sans-serif';
  const eti = (t, h, ayuda = '') => `<label style="display: flex; flex-direction: column; gap: 6px; min-width: 0;"><span style="font: 650 14px/1.2 Archivo, system-ui, sans-serif; color: ${C.tinta2};">${t}</span>${h}${ayuda ? `<span style="font: 400 13px/1.35 Archivo, system-ui, sans-serif; color: ${C.mut};">${ayuda}</span>` : ''}</label>`;
  const dis = puede ? '' : ' disabled';
  const sel = (n, ops, v) => `<select name="${n}"${dis} style="${campo}">${ops.map(([k, t]) => `<option value="${k}"${String(v ?? '') === String(k) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const txt = (n, v, filas = 3, max = 1200) => `<textarea name="${n}" rows="${filas}" maxlength="${max}"${dis} style="${campo}; resize: vertical;">${esc(v)}</textarea>`;
  const inp = (n, v, tipo = 'text', extra = '') => `<input name="${n}" type="${tipo}" value="${esc(v)}"${dis}${extra} autocomplete="off" style="${campo}">`;
  const escrito = (que, titulo, valor, ayuda) => `<section aria-label="${titulo}" style="display: flex; flex-direction: column; gap: 8px; padding-top: 16px; border-top: 1px solid ${C.raya};">
    <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px;"><h3 style="margin: 0; ${BOD}; font-size: 22px; font-weight: 500;">${titulo}</h3><span style="font: 400 13px Archivo, sans-serif; color: ${C.mut};">${ayuda}</span></div>
    <textarea name="${que === 'brief' ? 'brief' : 'prompt_imagen'}" rows="${valor ? 9 : 3}"${dis} placeholder="${puede ? 'Pídeselo a Claude o escríbelo aquí.' : 'Todavía no hay.'}" style="${campo}; resize: vertical; font-size: 15px;">${esc(valor)}</textarea>
    <div style="display: flex; flex-direction: column; gap: 8px;">${puede ? `<button type="button" data-escribir="${que}" style="min-height: 44px; border: 1.5px solid ${C.acento}; border-radius: 12px; background: transparent; color: ${C.acento}; font: 650 15px Archivo, sans-serif; cursor: pointer;">${valor ? 'Otra versión con Claude' : 'Escribir con Claude'}</button>` : ''}<button type="button" data-copiar="${que === 'brief' ? 'brief' : 'prompt_imagen'}" style="min-height: 44px; border: 1px solid #c9c2b2; border-radius: 12px; background: #fdfcf9; color: ${C.tinta}; font: 650 15px Archivo, sans-serif; cursor: pointer;">Copiar</button></div>
  </section>`;
  const nuevo = !p.id;
  return `<form role="dialog" aria-label="${nuevo ? 'Nuevo programa' : esc(p.titulo)}" data-ficha="${p.id || ''}" style="width: min(640px, 100%); max-height: 94vh; overflow: auto; background: ${C.fondo}; border-radius: 16px 16px 0 0; padding: 20px 20px 28px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 -8px 30px rgba(0,0,0,.2);">
  <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;"><h2 style="margin: 0; ${BOD}; font-size: 28px; font-weight: 500; line-height: 1.15;">${nuevo ? 'Nuevo programa' : esc(p.titulo)}</h2><button type="button" data-cerrar aria-label="Cerrar" style="flex: none; width: 44px; height: 44px; border: 0; background: none; font-size: 26px; cursor: pointer;">×</button></div>
  ${eti('Nombre', inp('titulo', p.titulo, 'text', ' maxlength="120" required'))}
  ${eti('Tipo', sel('tipo', [['promocion', 'Promoción, con fechas'], ['continuo', 'Continuo, cada semana']], p.tipo || 'promocion'))}
  ${eti('Estado', sel('estado', [['activo', 'Corriendo'], ['pausado', 'Pausado'], ['terminado', 'Terminado']], p.estado === 'terminado' && !p.hasta ? 'terminado' : p.estado || 'activo'))}
  ${eti('Empieza', inp('desde', p.desde, 'date'))}
  ${eti('Termina', inp('hasta', p.hasta || '', 'date'), 'Solo las promociones; un programa continuo no termina.')}
  ${eti('Cuándo, en palabras', inp('cuando', /^\d{4}-/.test(p.cuando || '') ? '' : p.cuando, 'text', ' maxlength="80" placeholder="Todos los viernes a las 18:00"'))}
  ${eti('Qué es', txt('idea', p.idea, 3))}
  ${eti('Quién lo lleva', inp('responsable', p.responsable, 'text', ' maxlength="80"'))}
  <div style="display: flex; flex-direction: column; gap: 12px; padding-top: 16px; border-top: 1px solid ${C.raya};">
    <h3 style="margin: 0; ${BOD}; font-size: 22px; font-weight: 500;">Cómo se mide</h3>
    ${eti('Qué mirar, en palabras', txt('medir', p.medir, 2, 400))}
    ${eti('Producto en Parrot', inp('producto', p.producto, 'text', ' maxlength="60" placeholder="contrapunto"'), 'Una palabra del nombre del producto en Parrot: Pulso cuenta cuántos se vendieron.')}
    ${eti('Día de la semana', sel('dia_semana', [['', 'Ninguno'], ...[2, 3, 4, 5, 6, 0].map((d) => [d, DIAS[d]])], p.diaSemana ?? ''), 'Pulso cuenta las personas con reservación ese día.')}
    ${eti('Descuento que da (%)', inp('descuento', p.descuento ?? '', 'number', ' min="1" max="99" inputmode="numeric"'), 'Si es un descuento en Parrot: cuántas cuentas lo usan y cuánto cuesta.')}
  </div>
  ${nuevo ? '' : escrito('brief', 'Para marketing', p.brief, 'Qué es, para quién y cómo difundirlo')}
  ${nuevo ? '' : escrito('imagen', 'Imagen con IA', p.imagen, 'El texto para el generador de imágenes')}
  <p data-aviso role="status" style="margin: 0; min-height: 1em; font: 600 14px/1.3 Archivo, sans-serif; color: ${C.rojo};"></p>
  ${puede ? `<button type="submit" style="min-height: 48px; border: 0; border-radius: 12px; background: ${C.acento}; color: #fff; font: 650 16px Archivo, sans-serif; cursor: pointer;">${nuevo ? 'Crear' : 'Guardar'}</button>` : ''}
</form>`;
}
