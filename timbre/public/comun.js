// Shared by the app and the signed list page.
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const pesos = (n, m = 'MXN') => (n == null ? 'Sin monto' : `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${m === 'MXN' ? '' : ' ' + m}`);
export const dia = (f, largo = false) => (f ? new Date(f + 'T12:00:00Z').toLocaleDateString('es-MX', { day: 'numeric', month: largo ? 'long' : 'short', timeZone: 'UTC' }).replace('.', '') : 'Sin fecha');
export const faltan = (f, hoy) => Math.round((Date.parse(f + 'T12:00:00Z') - Date.parse(hoy + 'T12:00:00Z')) / 86400000);
export const PLAZOS = [['no', 'Normal, varios días'], ['hoy', 'Solo el mismo día'], ['24', '24 horas'], ['48', '48 horas'], ['72', '72 horas']];
/** `vence`: the exact moment, for vendors that give only hours. */
export const plazo = (f, hoy, vence = 0) => { if (!f) return ''; if (vence) { const d = faltan(f, hoy), h = new Date(vence).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Mexico_City' }), q = d === 0 ? 'hoy' : d === 1 ? 'mañana' : `el ${dia(f)}`; return vence < Date.now() ? `El plazo pasó ${q} a las ${h}` : `Vence ${q} a las ${h}`; } const d = faltan(f, hoy); return d < 0 ? `El plazo pasó el ${dia(f)}` : d === 0 ? 'Vence hoy' : d === 1 ? 'Vence mañana' : `Vence en ${d} días`; };
/** A short message; each `accion` = [texto, fn] is a button on it (Deshacer, Otro ticket). */
export function toast(msg, clase = '', ...acciones) { const accion = acciones.find(Boolean);
  const t = $('#toast'); t.textContent = msg; t.className = 'toast ' + clase; for (const a of acciones) if (a) { const b = document.createElement('button'); b.type = 'button'; b.textContent = a[0]; b.onclick = () => { t.hidden = true; a[1](); }; t.append(b); }
  t.hidden = false; try { t.hidePopover(); t.showPopover(); } catch { /* old phone: shows under the sheet */ } clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, clase === 'mal' || accion ? 6000 : 2600);
}
export async function pide(ruta, opc = {}) {
  const { tope, ...o } = opc, c = tope && new AbortController(), reloj = c && setTimeout(() => c.abort(), tope);   // `tope`: ms before a signal that never answers counts as none
  let r; try { r = await fetch(ruta, c ? { ...o, signal: c.signal } : o); } catch { throw Object.assign(new Error('Sin conexión. Revisa la señal e intenta otra vez.'), { sinRed: true }); } finally { clearTimeout(reloj); }
  pide.guardado = Number(r.headers.get('x-guardado')) || 0;   // the phone's own copy, when there is no signal (sw.js)
  // Signed out, the Hub answers with its sign-in page.
  if (r.status === 401 || /html/.test(r.headers.get('content-type') || '')) throw Object.assign(new Error('Tu sesión terminó. Vuelve a entrar.'), { sesion: true });
  let d; try { d = await r.json(); } catch { throw Object.assign(new Error('El servidor no contestó bien. Intenta otra vez.'), { sinRed: r.status >= 500 }); }
  if (!r.ok) throw Object.assign(new Error(d.error || `Error ${r.status}`), { estado: r.status, sinRed: r.status >= 502 }); return d;
}
export const manda = (ruta, cuerpo, method = 'POST') => pide(ruta, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo ?? {}) });
export const NOMBRE = { razon_social: 'Razón social', rfc: 'RFC', cp: 'Código postal', regimen: 'Régimen fiscal', uso_cfdi: 'Uso de CFDI', correo: 'Correo', calle: 'Calle', num_ext: 'Número exterior', num_int: 'Número interior', colonia: 'Colonia', municipio: 'Municipio', estado: 'Estado' };
/** Fiscal data and ticket codes, one tap to copy each. */
export const copiables = (pares) => `<div class="copia">${pares.filter(([, v]) => v).map(([k, v]) => `<button type="button" data-copia="${esc(v)}"><small>${esc(k)}</small><strong>${esc(v)}</strong><em>Copiar</em></button>`).join('')}</div>`;
export const paresFiscales = (f) => Object.keys(NOMBRE).map((k) => [NOMBRE[k], k === 'regimen' && f.regimen_clave ? `${f.regimen_clave} ${f.regimen}` : k === 'uso_cfdi' && f.uso_cfdi_clave ? `${f.uso_cfdi_clave} ${f.uso_cfdi}` : f[k]]);
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copia]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copia); const m = b.querySelector('em'); m.textContent = 'Copiado'; setTimeout(() => { m.textContent = 'Copiar'; }, 1500); } catch { toast('No se pudo copiar. Mantén presionado el texto para copiarlo.', 'mal'); }
});
const PARA_FACTURAR = ['Razón social', 'RFC', 'Código postal', 'Régimen fiscal', 'Uso de CFDI', 'Correo'];
/** The same request for WhatsApp. Without a number, WhatsApp asks which chat to use. */
export function whatsVendedor(t, f) {
  const m = ['Buen día. Les pido por favor la factura de esta compra:', '', [t.comercio, dia(t.fecha, true)].filter(Boolean).join(', '), `Total: ${pesos(t.total, t.moneda)}`, ...Object.entries(t.datos || {}).map(([k, v]) => `${k}: ${v}`), '', '*Datos para facturar*', ...paresFiscales(f).filter(([k, v]) => v && PARA_FACTURAR.includes(k)).map(([k, v]) => `${k}: ${v}`), '', `¿Me mandan el XML y el PDF${f.correo ? ` a ${f.correo}` : ''}, por favor? Gracias.`].join('\n');
  return `https://wa.me/${t.whatsapp || ''}?text=${encodeURIComponent(m)}`;
}
/** Every way to ask this vendor directly, best one first. */
export const pedirDirecto = (t, f, pri = true) => { const l = [];
  if (t.whatsapp || !t.correo) l.push([whatsVendedor(t, f), t.whatsapp ? 'Pedirla por WhatsApp' : 'Escribirle por WhatsApp']);
  if (t.correo) l.push([correoVendedor(t, f), 'Pedirla por correo']); if (t.telefono) l.push([`tel:${t.telefono.replace(/[^\d+]/g, '')}`, `Llamar al ${t.telefono}`]);
  return l.map(([u, x], i) => `<a class="btn ${pri && !i ? 'pri' : ''} grande ancho" href="${esc(u)}" ${u.startsWith('tel:') ? '' : 'target="_blank" rel="noopener" data-correo'}>${esc(x)}</a>`).join('') + (t.foto && t.foto !== 'pdf' && puedeMandar ? `<button type="button" class="btn grande ancho" data-manda="${esc(t.fotoUrl)}" data-cuantas="${t.fotos || 1}">Mandar la foto del ticket</button>` : '') + (t.constancia ? puedeMandar ? `<button type="button" class="btn grande ancho" data-manda="${esc(t.constancia)}" data-pdf>Mandar la constancia</button>` : `<a class="btn grande ancho" href="${esc(t.constancia)}" download="Constancia de situacion fiscal.pdf">Descargar la constancia</a>` : ''); };
export const pideContacto = (t) => `<form class="pila" data-contacto="${t.id}"><p class="note">Si sabes a quién se le pide, guárdalo. Timbre lo usa también la próxima vez.</p><label>WhatsApp del comercio<input name="whatsapp" inputmode="tel" autocomplete="off" placeholder="415 123 4567"></label><label>Correo del comercio<input name="correo_vendedor" type="email" autocomplete="off"></label><button class="btn ancho">Guardar contacto</button></form>`;
// wa.me carries text only, so on a phone the photo goes through the share sheet.
const puedeMandar = (() => { try { return matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch { return false; } })();
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-manda]'); if (!b) return; b.disabled = true;
  try { const pdf = 'pdf' in b.dataset, files = await Promise.all(Array.from({ length: Number(b.dataset.cuantas) || 1 }, async (_, i) => { const r = await fetch(b.dataset.manda + (i ? `?n=${i}` : '')); if (!r.ok) throw new Error(); const x = await r.blob(); return new File([x], pdf ? 'Constancia de situacion fiscal.pdf' : `ticket${i ? ' ' + (i + 1) : ''}.jpg`, { type: x.type || 'image/jpeg' }); })); await navigator.share({ files }); } catch (x) { if (x?.name !== 'AbortError') toast('No se pudo mandar. Intenta otra vez.', 'mal'); } finally { b.disabled = false; }
});
/** A ready email to the vendor, opened in Gmail for the person to review and send. */
export function correoVendedor(t, f) {
  const d = Object.entries(t.datos || {}).map(([k, v]) => `${k}: ${v}`);
  const cuerpo = ['Buen día:', '', 'Les pido por favor la factura (CFDI 4.0) de esta compra:', '', `Fecha: ${dia(t.fecha, true)}${t.fecha ? ' de ' + t.fecha.slice(0, 4) : ''}`, `Total: ${pesos(t.total, t.moneda)}`, ...d, '', 'Datos para facturar:', ...paresFiscales(f).filter(([k, v]) => v && PARA_FACTURAR.includes(k)).map(([k, v]) => `${k}: ${v}`), '', 'Necesitamos el XML y el PDF. Muchas gracias.'].join('\n');
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(t.correo_vendedor || t.correo)}&su=${encodeURIComponent(`Solicitud de factura · ${t.comercio}${t.fecha ? ' · ' + t.fecha : ''}`)}&body=${encodeURIComponent(cuerpo)}`;
}
