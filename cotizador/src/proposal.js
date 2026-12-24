// Proposal PDF template — five Letter pages (cover, the evening, the setting, the numbers, next steps), six with the menu card rendered by Browser Rendering (see worker.js /pdf).
// Takes the quote the app computed (public/index.html → proposalData()) and returns a self-contained HTML document.
import { FONT_CSS, LOGO_DARK, LOGO_LIGHT, PHOTOS } from './assets.js';
const photo = f => PHOTOS[f] || '';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const para = s => esc(s).split(/\n\s*\n/).filter(Boolean).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

const SPACE = {
  bodega: { name: 'La Bodega de Arte', photo: 'bodega-arte.jpg', cap: 'La Bodega de Arte, lista para la mesa' },
  garden: { name: 'El Winegarden', photo: 'winegarden-night.jpg', cap: 'El Winegarden al caer la tarde' },
  rest: { name: 'El restaurante', photo: 'lunch-table.jpg', cap: 'Nuestra mesa bajo los mezquites' },
};

// Who signs the proposal (19 dic 2026): Melanie's own email; the events WhatsApp line (Luis checks it) is the only phone.
const contacto = por => { const n = String(por || '').trim(); return { n: n || 'Eventos Dos Búhos', mail: /^melanie/i.test(n) ? 'melanie@dosbuhos.com' : 'eventos@dosbuhos.com' }; };
const WA = '+52 415 139 0978';
const lc1 = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
// The vineyard by month (21 dic 2026): one line that sells the date, not just the price. Month comes from the quote's date text.
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const TEMPORADA = [
  'En enero el viñedo descansa: días de sol limpio y tardes frescas, buenas para caminar entre las vides.',
  'En febrero podamos el viñedo y las tardes ya se sienten templadas.',
  'En marzo brotan las vides: el viñedo se llena de verde nuevo y las tardes son cálidas.',
  'En abril el viñedo está en plena brotación y las tardes son largas y cálidas.',
  'En mayo el viñedo está verde y en flor, con tardes cálidas y secas antes de las lluvias: un gran momento para caminarlo.',
  'En junio llegan las primeras lluvias y los racimos se forman en la vid.',
  'En julio el viñedo está en su punto más verde y los racimos empiezan a cambiar de color.',
  'En agosto los racimos maduran y se acerca la vendimia.',
  'Septiembre es temporada de vendimia: el viñedo huele a uva madura y la bodega está en plena actividad.',
  'En octubre los vinos nuevos reposan en la bodega y las tardes son claras y templadas.',
  'En noviembre el viñedo se pinta de dorado y las tardes son templadas.',
  'En diciembre el viñedo descansa; las noches son frescas y la bodega se vuelve el lugar para reunirse.'];
export function temporada(d) { const f = String(d.fecha || '').toLowerCase(), i = MESES.findIndex(m => f.includes(' de ' + m)); return i >= 0 ? TEMPORADA[i] : ''; }
// Lunch or dinner, from the start time: a 14:00 event is not a "velada".
export function deDia(d) { const h = /(\d{1,2}):/.exec(String(d.hora || '')); return h ? +h[1] < 17 : false; }
export function introText(d) {
  // Template opening (also the fallback when the AI note is unavailable): it sells the day, not the price list.
  const who = d.cliente ? esc(String(d.cliente).split(' · ')[0]) + ', gracias' : 'Gracias';
  const evn = String(d.evento || '').split(' · ')[0].trim(), ev = evn ? ` para su ${esc(lc1(evn.replace(/^(la|el|su|una?)\s+/i, '')))}` : '';
  const its = (d.it || []).map(r => String(r[1] || '')), tour = its.some(x => /recorrido/i.test(x)), mesa = its.some(x => /mesa|men[uú]/i.test(x));
  const sitio = d.space?.est ? 'la hacienda completa' : ({ bodega: 'la Bodega de Arte', garden: 'el Winegarden', rest: '' }[d.space?.key] || '');
  const parts = [];
  if (sitio) parts.push(`${sitio.charAt(0).toUpperCase() + sitio.slice(1)} será solo para ${d.pax ? `sus ${d.pax} invitados` : 'su grupo'}.`);
  if (tour && mesa) parts.push('Empiezan caminando el viñedo con quien hace nuestros vinos y terminan en la mesa, con la cocina de la casa y los vinos de nuestro viñedo orgánico.');
  else if (mesa) parts.push('La mesa la pone nuestra cocina, con ingredientes de la huerta y del Bajío y los vinos de nuestro viñedo orgánico.');
  else if (tour) parts.push('Caminan el viñedo y entran a la bodega con quien hace nuestros vinos.');
  const t = temporada(d);
  return `${who} por pensar en Dos Búhos${ev}. ` + (t ? t + ' ' : '') + (parts.length ? parts.join(' ') : 'Todo lo que ve aquí lo hace nuestro equipo en casa: la cocina, los vinos de nuestro viñedo orgánico y la coordinación del día.');
}

const num = s => Number(String(s ?? '').replace(/[^0-9.-]/g, '')) || 0;
const money = n => '$' + Math.round(n).toLocaleString('en-US');
// "Barra libre con alcohol · 5 h · 90 pers." → main text plus a quieter detail; parentheses trimmed to a short "estimado"
const lineParts = a => { let t = String(a || '').replace(/\s*\(([^)]*)\)/g, (x, y) => /estimad/i.test(y) ? ', estimado' : ''); const i = t.indexOf(' · '); return i > 0 ? [t.slice(0, i), t.slice(i + 3)] : [t, '']; };
const vigencia = () => { const d = new Date(Date.now() + 15 * 864e5); return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Mexico_City' }); };

export function proposalHTML(d, base, note) {
  const sp = SPACE[d.space?.key] || null;
  const isBoda = /boda|wedding|matrimonio/i.test(d.evento || '');
  // 21 dic 2026 (Eric, text audit): "celebración" only for celebrations; a summit or a business lunch is "su evento".
  const fiesta = /boda|wedding|matrimonio|cumplea|aniversario|fiesta|xv|quince|posada|bautizo|graduaci|despedida|celebra/i.test(d.evento || '');
  const SU = fiesta ? 'Su celebración' : 'Su evento';
  // The cover sets the mood; the booked space's own photo goes under "El espacio" on page 2, with its name (19 dic 2026:
  // page 2 was picking a photo of another space, so a Bodega de Arte quote showed the Winegarden).
  const coverF = isBoda ? 'wedding-toast.jpg' : 'hacienda.jpg';
  const cover = photo(coverF);
  const used = new Set([coverF]);
  const pick = (...cands) => { const c = cands.find(x => !used.has(x)); used.add(c); return photo(c); };
  const title = d.cliente || d.evento || 'Su evento';
  const sub = [d.evento && d.cliente ? d.evento : '', d.fecha, d.hora, d.pax ? `${d.pax} invitados` : ''].filter(Boolean).join('  ·  ');
  const hasTour = (d.it || []).some(r => /recorrido/i.test(r[1]));
  const lines = (L) => (L || []).map(([a, b, k]) => `<div class="ln ${k || ''}"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('');
  // 21 dic 2026 (Eric): say up front, under what's included, that the waiters come separately, so they're no surprise under the price.
  // Waiters and tip paid directly by the client (lines in d.aparte); explained in the client's terms, never as our staffing problem.
  const apL = d.aparte?.lines || [], mesAparte = apL.some(x => /meseros|bartenders/i.test(x[0])), tipAparte = apL.some(x => /^Propina/.test(x[0]));
  // 21 dic 2026 (Eric): waiters and gratuity get their own block on the next-steps page, next to the payments, with the
  // client's choice for the gratuity on its own lines (cash to the team, or on our invoice with the 4 % charge).
  const apAmt = re => { const r = apL.find(x => re.test(x[0])); return r ? r[1] : ''; };
  const mesAmt = apAmt(/meseros|bartenders/i), tipAmt = apAmt(/^Propina/), tipN = num(tipAmt), pct = esc(String(d.propinaPct || 15));
  const ackOn = !!(d.aparte?.check && (!d.contrato || d.contrato.adjunto));
  // Wording (21 dic 2026, Eric chose it): the local custom first, then who, how much, when and to whom, then the total in cash.
  const mesRow = apL.find(x => /meseros|bartenders/i.test(x[0])) || [''], nMes = (/(\d+)\s*personas?/.exec(mesRow[0]) || [])[1];
  const quien = nMes ? `${nMes} ${/barra|bartender/i.test(mesRow[0]) ? 'meseros y bartenders' : 'meseros'}` : '';
  const svc = (mesAparte || tipAparte) ? `<div class="svc"><h3>El día del evento: servicio y propina, en efectivo</h3>
    <p class="lead">En México se acostumbra pagarle directo, y en efectivo, al equipo de servicio de un evento.</p><div class="two">
    ${mesAparte ? `<div><b>Meseros${mesAmt ? ' · ' + esc(mesAmt) : ''}</b>El servicio lo da un equipo profesional de meseros banqueteros, de una de las empresas de servicio con las que trabajamos. Su tarifa${mesAmt ? `, ${esc(mesAmt)}${quien ? ' por ' + quien : ''},` : ''} se les paga directo, en efectivo, el día del evento.</div>` : ''}
    ${tipAparte ? `<div><b>Propina${tipAmt ? ' · ' + esc(tipAmt) : ''}</b>La propina de ${pct} %${tipAmt ? `, ${esc(tipAmt)},` : ''} es para todo el equipo que trabaja su evento, cocina y meseros. También se entrega en efectivo, para que les llegue completa.</div>` : ''}
    </div>${d.directo ? `<p class="tot">En total, consideren <b>${esc(d.directo)} en efectivo</b>, que se entregan a su coordinador de evento al llegar. Una semana antes les enviamos un recordatorio con el monto exacto.</p>` : ''}${ackOn ? `<div class="ack">${tipAparte ? `Para la propina, marquen una opción:<div>&#9744;&nbsp; Entiendo que la propina${tipAmt ? ' de ' + esc(tipAmt) : ''} se paga en efectivo, directo al equipo, el día del evento.</div><div>&#9744;&nbsp; Prefiero incluirla en la factura de Dos Búhos, más un cargo administrativo de 4 %${tipN ? ' (' + money(tipN * 0.04) + ')' : ''}.</div>` : `<div>&#9744;&nbsp; Entiendo que la tarifa de los meseros${mesAmt ? ', ' + esc(mesAmt) + ',' : ''} se paga en efectivo, directo a ellos, el día del evento.</div>`}</div>` : ''}</div>` : '';
  // 23 dic 2026 (Eric): closing time, late stay, security deposit and permits, always on the proposal. The deposit is the
  // quote's override or Velada's suggestion; the late-stay rate grows with the guests so it never feels cheap to stay.
  // Later that day (Eric, after BNI stayed 75 minutes past its end): the end time is when guests are already off the property,
  // not when the music stops. The last round is served and the music ends `antesMin` minutes earlier, so people can say goodbye;
  // D.musica (the quote's "el cliente trae música" switch) adds the line about their DJ or band. A restaurant table in regular
  // hours follows the restaurant's own sobremesa rule, so it gets the deposit only: no closing, late-stay or permit text.
  const D = d.deposito || { monto: '$20,000', media: money(Math.max(5000, 100 * (+d.pax || 0))), porInv: '$100', minMedia: '$5,000', maxHoras: 1 };
  const finH = D.fin || (String(d.hora || '').match(/–\s*(\d{1,2}:\d{2})/) || [])[1] || '';
  const aLas = t => (/^0?1:/.test(t) ? 'a la ' : 'a las ') + esc(t), deLas = t => (/^0?1:/.test(t) ? 'de la ' : 'de las ') + esc(t);
  const antesMin = D.antesMin ?? 30, antesTxt = antesMin === 30 ? 'media hora antes' : `${antesMin} minutos antes`;
  const musH = (() => { const mm = /^(\d{1,2}):(\d{2})/.exec(finH); if (!mm) return ''; const x = (((+mm[1] * 60 + +mm[2] - antesMin) % 1440) + 1440) % 1440; return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); })();
  const unaH = (D.maxHoras || 1) === 1 ? 'una hora' : `${D.maxHoras} horas`, esRest = d.space?.key === 'rest';
  const cierreTxt = `Su evento termina ${finH ? aLas(finH) : 'a la hora contratada'}, y para esa hora sus invitados ya se han retirado de la propiedad. Por eso, ${antesTxt}${musH ? `, ${aLas(musH)},` : ''} servimos la última ronda y termina la música, para que puedan despedirse con calma.${D.musica ? ' Les pedimos acordarlo desde ahora con su DJ o sus músicos.' : ''} Si después ${finH ? deLas(finH) : 'de esa hora'} aún hay invitados en la propiedad, cada media hora adicional o fracción tiene un costo de ${esc(D.porInv)} por invitado (mínimo ${esc(D.minMedia)}), más IVA${D.media && D.media !== D.minMedia ? `: ${esc(D.media)} para su evento` : ''}, que se descuenta del depósito. Podemos extender, como máximo, ${unaH}.`;
  const depTxt = `En efectivo, en sobre cerrado, que se entrega a su coordinador al llegar. Cubre ${esRest ? '' : 'el tiempo después del cierre, '}daños, faltantes y limpieza extraordinaria. Si no hay cargos, se lo devolvemos intacto el día hábil siguiente; si los hay, le devolvemos el saldo con el detalle firmado.`;
  // The hidden line is the subtitle of the page this block moves to (see the fit script): kept in the page so the English
  // proposal translates it with everything else.
  const dep = (esRest ? `<div class="svc dep"><h3>Depósito de seguridad · ${esc(D.monto)}</h3><p class="lead" style="margin:0">${depTxt}</p></div>`
    : `<div class="svc dep"><h3>Horario, depósito y permisos</h3><div class="two">
    <div><b>Horario y cierre</b>${cierreTxt}</div>
    <div><b>Depósito de seguridad · ${esc(D.monto)}</b>${depTxt}</div>
    </div><p class="tot">El permiso municipal que requiera su evento lo tramita y cubre el cliente; les pedimos una copia 15 días antes.</p></div>`)
    + `<span class="s6" style="display:none">${esRest ? 'Depósito y contacto' : 'Horario, depósito y contacto'}</span>`;
  const incl = d.space?.key && d.space.key !== 'rest'
    ? ['Coordinación de Dos Búhos de principio a fin', 'Montaje y desmontaje', 'Mobiliario, mantelería y vajilla', 'Cristalería de la casa', d.space.valet === false ? '' : 'Estacionamiento atendido', d.space.banos === false ? '' : 'Sanitarios atendidos', `${d.space.hrs || 3} horas de evento`].filter(Boolean)
    : d.space?.key === 'rest' ? ['Mesa reservada en horario regular', 'Hasta 3 horas', 'Servicio de nuestro equipo'] : [];
  const pageHead = (k) => `<div class="ph"><img src="${LOGO_DARK}" alt="Dos Búhos"><span>${esc(k)}</span></div>`;
  // 19 dic 2026: a menu sheet after "El lugar" when the quote has a menu or bites; the pages after it shift by one.
  const MS = d.menu && (d.menu.cursos || []).length ? d.menu : null, mo = MS ? 1 : 0;
  const pages = (d.contrato && !d.contrato.adjunto ? 6 : 5) + mo;   // with the real contract attached, the placeholder page goes away
  const pageFoot = (n) => `<div class="pf"><span>Bodega Dos Búhos · Viñedo orgánico certificado · San Miguel de Allende, Guanajuato</span><span>${n} / ${pages}</span></div>`;
  const K = d.contrato;

  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Propuesta · ${esc(title)}</title>
<style>
${FONT_CSS}
@page{size:letter;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Lato,sans-serif;font-weight:300;color:#2b2420;font-size:10.5pt;line-height:1.5}
.pg{width:8.5in;height:11in;position:relative;overflow:hidden;page-break-after:always;background:#f6f2e7}
.pg:last-child{page-break-after:auto}
.k{font-size:8pt;letter-spacing:.26em;text-transform:uppercase;color:#a0783a}
h1,h2,h3,.serif{font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;line-height:1.05}
/* cover */
.hero{position:relative;height:6.2in;background:#5c1e33 url("${cover}") center/cover no-repeat}
.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(43,20,30,.25) 0%,rgba(43,20,30,0) 35%,rgba(70,22,40,.78) 78%,rgba(92,30,51,.96) 100%)}
.hero img{position:absolute;top:.6in;left:.7in;height:.46in;z-index:2}
.hero .tx{position:absolute;left:.7in;right:.7in;bottom:.6in;z-index:2;color:#f6f2e7}
.hero .k{color:#e6cfa0}
.hero h1{font-size:38pt;margin:.1in 0 .08in;color:#fffef8;font-weight:500;letter-spacing:-.005em}
.hero .sub{font-size:10.5pt;font-weight:300;opacity:.9;letter-spacing:.02em}
.cv{padding:.5in .7in 0}
.cv .intro{font-family:"Cormorant Garamond",Georgia,serif;font-size:15.5pt;line-height:1.38;color:#2b2420;max-width:6.6in}
.stats{display:grid;grid-template-columns:1fr 1fr 1fr;margin-top:.42in;border-top:1px solid #d9cfb8;border-bottom:1px solid #d9cfb8}
.stats > div{padding:.2in .2in .2in 0;border-right:1px solid #d9cfb8}
.stats > div + div{padding-left:.25in}
.stats > div:last-child{border-right:0}
.stats .v{font-family:"Cormorant Garamond",Georgia,serif;font-size:26pt;color:#5c1e33;line-height:1.05;margin-top:.06in;font-weight:500}
.stats .s{font-size:8.5pt;color:#7d7466;margin-top:.04in}
.cvf{position:absolute;left:.7in;right:.7in;bottom:.5in;display:flex;justify-content:space-between;font-size:8pt;color:#7d7466;letter-spacing:.04em}
/* inner pages */
.ph{display:flex;justify-content:space-between;align-items:center;padding:.5in .7in 0;height:1.05in}
.ph img{height:.34in}
.ph span{font-size:8pt;letter-spacing:.24em;text-transform:uppercase;color:#7d7466}
.pf{position:absolute;left:.7in;right:.7in;bottom:.45in;display:flex;justify-content:space-between;font-size:7.5pt;color:#9a9184;letter-spacing:.04em;border-top:1px solid #e4dccb;padding-top:.1in}
.bd{padding:0 .7in}
h2{font-size:24pt;color:#5c1e33;margin:.05in 0 .18in}
h2 small{display:block;font-family:Lato,sans-serif;font-weight:300;font-size:9.5pt;color:#7d7466;margin-top:.04in;letter-spacing:.02em}
h3{font-size:14pt;color:#5c1e33;margin:.24in 0 .1in}
/* itinerary */
.it{display:grid;grid-template-columns:1.05in 1fr;row-gap:.09in;column-gap:.15in;margin-bottom:.2in}
.it .t{font-size:8pt;letter-spacing:.2em;text-transform:uppercase;color:#a0783a;padding-top:.07in;border-top:1px solid #e4dccb}
.it .d{border-top:1px solid #e4dccb;padding-top:.06in}
.it .d b{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:15pt;color:#5c1e33;line-height:1.05;margin-bottom:.02in}
.it .d span{font-size:9.5pt;color:#2b2420;line-height:1.4}
/* space */
.spc{display:grid;grid-template-columns:2.75in 1fr;column-gap:.32in;align-items:start}
.spc .im{height:1.75in;background:#ccc center/cover no-repeat}
.spc .cap{font-size:7.5pt;color:#9a9184;margin-top:.06in;letter-spacing:.04em}
.spc p{font-size:9.5pt;margin-bottom:.08in}
.inc{display:grid;grid-template-columns:1fr 1fr;column-gap:.25in;row-gap:.04in;margin-top:.1in}
.inc div{font-size:9pt;color:#2b2420;padding-left:.16in;position:relative}
.inc div:before{content:"";position:absolute;left:0;top:.09in;width:5px;height:5px;background:#a0783a;border-radius:50%}
/* 19 dic 2026: story, place and next-steps pages */
.story{margin-top:.1in;font-family:"Cormorant Garamond",Georgia,serif;font-size:14pt;line-height:1.45;color:#2b2420;max-width:6.4in}
.story p{margin-bottom:.12in}
.hero3{height:3.1in;background:#ccc center/cover no-repeat}
.cap3{font-size:7.5pt;color:#9a9184;margin-top:.06in;letter-spacing:.04em}
.spc2{display:grid;grid-template-columns:1.35fr 1fr;column-gap:.4in;margin-top:.22in}
.spc2 p{font-size:10pt;margin-bottom:.09in}
.inc1 div{font-size:9.5pt;padding:.035in 0 .035in .17in;position:relative;border-bottom:1px solid #e9e2d2}
.inc1 div:before{content:"";position:absolute;left:0;top:.12in;width:5px;height:5px;background:#a0783a;border-radius:50%}
.pnx .pay{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.3in;margin-top:.1in;padding-top:.18in;border-top:1px solid #d8c9a9}
.pnx .pay .k,.pnx .nc .k{font-size:8pt;letter-spacing:.2em;color:#8a6a2f}
.pnx .pay .v{font-family:"Cormorant Garamond",Georgia,serif;font-size:22pt;color:#5a1f2b;margin:.05in 0 .03in}
.pnx .pay .s{font-size:9.5pt;color:#5c4a4d;line-height:1.45}
.pnx .pay.p4{grid-template-columns:repeat(4,minmax(0,1fr));gap:.22in}.pnx .pay.p4 .v{font-size:19pt}.pnx .pay.p4 .s{font-size:9pt}
.svc{margin-top:.24in;background:#efe6d2;border-left:3px solid #a0783a;padding:.16in .22in .18in}
.svc h3{font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:15pt;color:#5a1f2b;margin:0 0 .1in}
.svc .two{display:grid;grid-template-columns:1fr 1fr;gap:.3in;font-size:9.5pt;line-height:1.45;color:#3a2a2d}
.svc .two b{display:block;font-family:Lato,sans-serif;font-weight:400;font-size:8pt;letter-spacing:.2em;text-transform:uppercase;color:#8a6a2f;margin-bottom:.04in}
.svc .lead{font-size:9.5pt;color:#3a2a2d;margin:0 0 .1in}.svc .tot{margin-top:.12in;font-size:9.5pt;color:#3a2a2d}.svc .tot b{font-weight:700;color:#5a1f2b}
.svc .ack{margin-top:.14in;padding-top:.11in;border-top:1px solid #d8c9a9;font-size:9.5pt;color:#3a2a2d}
.svc .ack div{margin-top:.06in}
.pnx.t1 .cierre{display:none}.pnx.t2 .band{display:none}
.pnx.t3 .svc{margin-top:.14in;padding:.11in .18in .12in}.pnx.t3 .svc h3{font-size:13.5pt;margin-bottom:.06in}.pnx.t3 .svc .two,.pnx.t3 .svc .lead,.pnx.t3 .svc .tot{font-size:9pt;line-height:1.38}.pnx.t3 .svc .tot{margin-top:.08in}.pnx.t3 .nc{margin-top:.16in}
.pnx .nc{display:grid;grid-template-columns:1.5fr 1fr;gap:.4in;margin-top:.32in;padding-top:.2in;border-top:1px solid #d8c9a9;font-size:10pt;line-height:1.5}
.pnx .nc p{margin-bottom:.07in}
.pnx .firma{font-family:"Cormorant Garamond",Georgia,serif;font-size:17pt;color:#5a1f2b;margin:.12in 0 0}
.pnx .cierre{margin-top:.34in;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:15pt;line-height:1.4;color:#5a1f2b;border-left:2px solid #a0783a;padding-left:.2in;max-width:6.2in}
/* investment */
.ln{display:flex;justify-content:space-between;gap:.3in;padding:.075in 0;border-bottom:1px solid #e9e2d2;font-size:10pt;font-weight:400}
.ln.sub{font-weight:300;color:#7d7466;font-size:9.5pt;padding:.045in 0;border-bottom:0}
.ln.tot{border-bottom:0;border-top:1px solid #c9bd9f;margin-top:.04in;padding-top:.09in;font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:13.5pt;color:#5c1e33}
.cols{display:grid;grid-template-columns:1fr 1fr;column-gap:.45in}
.grand{margin:.28in 0 .22in;background:#5c1e33;color:#f6f2e7;padding:.22in .3in;display:flex;justify-content:space-between;align-items:center}
.grand .l{font-size:8pt;letter-spacing:.24em;text-transform:uppercase;color:#e6cfa0}
.grand .n{font-size:9pt;opacity:.85;margin-top:.04in}
.grand .v{font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:30pt;line-height:1;text-align:right}
.grand .pp{font-size:9pt;opacity:.85;text-align:right;margin-top:.05in}
.min{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:11.5pt;line-height:1.35;color:#5c1e33;border-left:2px solid #a0783a;padding-left:.18in;margin:.1in 0 .18in}
.notes p{font-size:9.5pt;margin-bottom:.08in}
.nx3{display:grid;grid-template-columns:1.3fr 1fr 1fr;column-gap:.35in;margin-top:.26in;padding-top:.2in;border-top:1px solid #d9cfb8}
.nx3 b{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:13pt;color:#5c1e33;margin-bottom:.06in}
.nx3 > div{font-size:9.5pt}
.nx3 a{color:inherit;text-decoration:none}
.notes p{font-size:9.5pt;margin-bottom:.07in}
.band{position:absolute;left:0;right:0;bottom:.85in;height:1.4in;background:#ccc center/cover no-repeat}
.band.tall{height:2.3in}
.band span{position:absolute;left:.7in;bottom:.18in;color:#fffef8;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:12pt;text-shadow:0 1px 6px rgba(0,0,0,.45)}
.band:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(43,20,30,0) 45%,rgba(43,20,30,.55) 100%)}
.dense .ln{padding:.05in 0;font-size:9.5pt}
.dense .ln.sub{padding:.03in 0;font-size:9pt}
.dense .ln.tot{font-size:12.5pt;padding-top:.07in}
.dense h2{margin-bottom:.14in}
.dense .grand{margin:.2in 0 .14in;padding:.17in .3in}
.dense .grand .v{font-size:26pt}
.dense .nx3{margin-top:.18in;padding-top:.16in}
.dense .nx3 > div,.dense .notes p{font-size:9pt}
.dense .min{font-size:10.5pt;margin:.06in 0 .1in}
.apt{border:1px solid #d9c9a3;background:#faf6ec;padding:.12in .18in;margin:.04in 0 .16in;font-size:9.5pt}
.apt>b{display:block;font-size:7.5pt;letter-spacing:.2em;text-transform:uppercase;color:#a0783a;margin-bottom:.04in}
.apn{font-size:8.5pt;color:#555;margin:.02in 0 .1in;line-height:1.35}
.ln.dir span:first-child{font-weight:300}
.split{display:flex;justify-content:space-between;gap:.3in;font-size:9pt;color:#7d7466;margin:-.12in 0 .16in;padding:0 .02in}
.split b{font-weight:500;color:#5c1e33}
.apc{font-size:9.5pt;color:#5c1e33;margin-top:.07in}
.dense .apt{padding:.08in .16in;margin:.02in 0 .1in}
.ctr{border:1px dashed #a0783a;background:#fbf7ec;padding:.2in .26in;margin:.06in 0 .22in;font-size:10.5pt;color:#4a423b}
.ctr b{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-size:18pt;font-weight:500;color:#5c1e33;margin-bottom:.04in}
.ckv{border-top:1px solid #e4dccb;margin-bottom:.22in}
.ckv div{display:flex;justify-content:space-between;gap:.2in;padding:.07in 0;border-bottom:1px solid #e4dccb;font-size:10.5pt}
.ckv div span:first-child{color:#7d7466}
.ctk{font-size:10.5pt;color:#5c1e33;margin:.1in 0 .2in}
.sigs{display:grid;grid-template-columns:1fr 1fr;gap:.5in;margin-top:.7in}
.sigs .ln2{border-top:1px solid #2b2420;margin-bottom:.07in}
.sigs b{display:block;font-weight:400;font-size:11pt}
.sigs span{display:block;font-size:8.5pt;color:#7d7466;margin-top:.02in}
.fecha{margin-top:.45in;font-size:9.5pt;color:#7d7466}
.nx{display:grid;grid-template-columns:1fr 1fr;column-gap:.45in;margin-top:.1in}
.nx b{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:13pt;color:#5c1e33;margin-bottom:.05in}
.nx div{font-size:9.5pt}
.nx a{color:inherit;text-decoration:none}
/* cover, 19 dic 2026: photo of the space, wine band with the name, three numbers, three lines on what is included */
.c2 .hero2{position:relative;height:5in;background:#5c1e33 center/cover no-repeat}
.c2 .hero2 img{position:absolute;top:.5in;left:.67in;height:.42in}
.c2 .wb{position:absolute;left:0;right:0;bottom:0;min-height:1.33in;padding-top:.28in;background:rgba(90,31,43,.93);padding:0 .67in;display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:.25in;color:#f6f2e7}
.c2 .wb .k{color:#e9d9b6;font-size:8pt;letter-spacing:.22em}
.c2 .wb h1{font-size:38pt;line-height:1.05;color:#fffef8;margin-top:.05in}
.c2 .wb h1.lg{font-size:30pt}
.c2 .cb{padding:.36in .67in 0}
.c2 .sb{font-size:11pt;color:#5c4a4d}
.c2 .intro{font-family:"Cormorant Garamond",Georgia,serif;font-size:16pt;line-height:1.42;margin-top:.18in}
.c2 .st3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid #d8c9a9;border-bottom:1px solid #d8c9a9;margin-top:.22in}
.c2 .st3 > div{padding:.19in .19in .19in 0}
.c2 .st3 > div + div{padding-left:.19in;border-left:1px solid #d8c9a9}
.c2 .st3 .k{font-size:8pt;letter-spacing:.2em;color:#8a6a2f}
.c2 .st3 .v{font-family:"Cormorant Garamond",Georgia,serif;font-size:26pt;color:#5a1f2b;margin-top:.05in;line-height:1.05}
.c2 .st3 .s{font-size:9pt;color:#6b5a5d}
.c2 .in3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.22in;font-size:10.5pt;line-height:1.42;color:#3d2d30;margin-top:.22in}
.c2 .in3 .k{font-size:8pt;letter-spacing:.2em;color:#8a6a2f;margin-bottom:.05in}
.c2.t1 .intro{font-size:14pt;margin-top:.12in}.c2.t1 .st3{margin-top:.16in}.c2.t1 .st3 > div{padding-top:.13in;padding-bottom:.13in}.c2.t1 .in3{font-size:9.5pt;margin-top:.16in}
.c2.t2 .hero2{height:4.4in}.c2.t2 .intro{font-size:13pt}.c2.t2 .in3{font-size:9pt}.c2.t2 .cb{padding-top:.26in}
.c2 .cf{position:absolute;left:.67in;right:.67in;bottom:.3in;border-top:1px solid #d8c9a9;padding-top:.19in;font-size:9.5pt;color:#6b5a5d;line-height:1.5}
/* investment, 19 dic 2026: every line with its detail, IVA and subtotal per group, then the three payments */
.iv .ivs{font-size:10pt;color:#6b5a5d;margin:-.12in 0 .1in}
.iv .g{font-family:"Cormorant Garamond",Georgia,serif;font-size:15pt;font-weight:600;color:#5a1f2b;padding:.14in 0 .04in}
.iv .l{display:flex;justify-content:space-between;gap:.22in;padding:.055in 0;border-bottom:1px solid #e3d8c0;font-size:10.5pt;font-weight:400}
.iv .l > span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}
.iv .l .d{color:#6b5a5d;font-weight:300}
.iv .l.iva span{color:#6b5a5d;font-weight:300}
.iv .stt{display:flex;justify-content:space-between;padding:.07in 0 0;font-size:10.5pt;font-weight:700}
.iv .gt{margin:.22in 0 .12in;background:#5a1f2b;color:#f6f2e7;padding:.2in .26in;display:flex;justify-content:space-between;align-items:center}
.iv .gt .k{color:#e9d9b6;font-size:8pt;letter-spacing:.22em}
.iv .gt .n{font-size:9.5pt;opacity:.9;margin-top:.04in}
.iv .gt .v{font-family:"Cormorant Garamond",Georgia,serif;font-size:30pt;line-height:1;text-align:right}
.iv .gt .pp{font-size:9pt;opacity:.85;text-align:right;margin-top:.04in}
.iv .ap{font-size:9pt;color:#5c4a4d;line-height:1.45;margin-top:.06in}.iv .ap b{color:#3a2a2d}
.iv .min2{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:11pt;color:#5a1f2b;border-left:2px solid #a0783a;padding-left:.15in;margin:.08in 0}
.iv .pay{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.25in;margin-top:.18in;padding-top:.16in;border-top:1px solid #d8c9a9}
.iv .pay .k,.iv .nc .k{font-size:8pt;letter-spacing:.2em;color:#8a6a2f}
.iv .pay .v{font-family:"Cormorant Garamond",Georgia,serif;font-size:17pt;color:#5a1f2b;margin:.03in 0 .02in}
.iv .pay .s{font-size:9pt;color:#5c4a4d;line-height:1.4}
.iv .nc{display:grid;grid-template-columns:1.4fr 1fr;gap:.35in;margin-top:.18in;font-size:9.5pt;line-height:1.45}
.iv .nc p{margin-bottom:.05in}
.iv.dense .l{padding:.032in 0;font-size:9.5pt}
.iv.dense .stt{padding-top:.04in;font-size:9.5pt}
.iv.dense h2{margin-bottom:.12in}
.iv.dense .g{font-size:13.5pt;padding:.09in 0 .02in}
.iv.dense .gt{margin:.14in 0 .08in;padding:.14in .26in}
.iv.dense .pay,.iv.dense .nc{margin-top:.12in}
.iv.xd .l{padding:.02in 0;font-size:9pt}.iv.xd .g{font-size:12pt;padding:.06in 0 0}.iv.xd .stt{font-size:9pt;padding-top:.02in}
.iv.xd .gt{margin:.1in 0 .06in;padding:.1in .22in}.iv.xd .gt .v{font-size:24pt}.iv.xd .ap,.iv.xd .pay .s{font-size:8pt}
.iv.xd .pay{margin-top:.08in;padding-top:.08in}.iv.xd .pay .v{font-size:14pt}.iv.xd .nc{margin-top:.08in;font-size:8.5pt}.iv.xd h2{font-size:21pt;margin-bottom:.1in}
/* menu sheet, 19 dic 2026 (Melanie): the menu as a printed card, no prices; tightens itself (m1, m2) if a long menu would reach the footer */
.mnu .card{position:absolute;left:.55in;right:.55in;top:.5in;bottom:.95in;border:1px solid #d8c9a9;padding:.42in .6in .3in;text-align:center;display:flex;flex-direction:column;justify-content:safe center}
.mnu .card:before{content:"";position:absolute;inset:.06in;border:1px solid #ece3cf;pointer-events:none}
.mnu .lg{height:.4in;margin:0 auto .2in;display:block}
.mnu .kk{font-size:7.5pt;letter-spacing:.28em;text-transform:uppercase;color:#a0783a}
.mnu h2{font-size:30pt;margin:.08in 0 .06in;color:#5a1f2b}
.mnu .ld{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:12.5pt;color:#6b5a5d;max-width:5.2in;margin:0 auto}
.mnu .cu{margin-top:.24in}
.mnu .ct{display:flex;align-items:center;gap:.14in;justify-content:center;font-size:7.5pt;letter-spacing:.28em;text-transform:uppercase;color:#a0783a;margin-bottom:.08in}
.mnu .ct:before,.mnu .ct:after{content:"";width:.45in;height:1px;background:#d8c9a9}
.mnu .ds{margin:.05in 0}
.mnu .ds b{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:15pt;color:#2b2420;line-height:1.15}
.mnu .ds span{display:block;font-size:9pt;color:#7d7466;line-height:1.35;max-width:5in;margin:.02in auto 0}
.mnu .or{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:11pt;color:#a0783a;margin:.02in 0}
.mnu .nt{margin:.24in auto 0;max-width:5.4in;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:11pt;color:#6b5a5d}
.mnu .ex{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:.3in;margin-top:.24in;padding-top:.18in;border-top:1px solid #e4dccb}
.mnu .ex .ct{display:block;letter-spacing:.22em}.mnu .ex .ct:before,.mnu .ex .ct:after{display:none}
.mnu .ex p{font-size:9pt;color:#4a3f38;line-height:1.45}
.mnu.m1 .card{padding-top:.3in}.mnu.m1 .lg{margin-bottom:.12in}.mnu.m1 h2{font-size:26pt}.mnu.m1 .cu{margin-top:.16in}.mnu.m1 .ds b{font-size:13.5pt}.mnu.m1 .nt,.mnu.m1 .ex{margin-top:.16in}
.mnu.m2 .ds{margin:.025in 0}.mnu.m2 .ds b{font-size:12.5pt}.mnu.m2 .ds span{font-size:8.5pt}.mnu.m2 .cu{margin-top:.11in}.mnu.m2 h2{font-size:23pt}.mnu.m2 .ld,.mnu.m2 .nt{font-size:10.5pt}
</style></head><body>

<!-- 1 · Portada (19 dic 2026, the approved "Nueva · portada") -->
<section class="pg c2">
  <div class="hero2" style="background-image:url('${cover}')"><img src="${LOGO_LIGHT}" alt="Dos Búhos">
    <div class="wb"><div class="k">Propuesta de evento${sp ? ' · ' + esc(d.space?.est ? 'Hacienda completa' : sp.name.replace(/^(La|El) /, '')) : ''}</div><h1${title.length > 26 ? ' class="lg"' : ''}>${esc(title)}</h1></div>
  </div>
  <div class="cb">
    <div class="sb">${esc([d.evento, d.fecha, d.hora ? d.hora.replace(' – ', ' a ') : '', d.pax ? d.pax + ' invitados' : ''].filter(Boolean).join(' · '))}</div>
    <div class="intro">${esc(note || '').trim() ? esc(note) : introText(d)}</div>
    <div class="st3">
      <div><div class="k">Total del evento</div><div class="v">${esc(d.grand || '$0')}</div><div class="s">${d.directo ? 'IVA incluido · con meseros y propina' : d.fact ? 'Servicio e IVA incluidos' : 'IVA incluido'}</div></div>
      <div><div class="k">Por invitado</div><div class="v">${esc(d.pp || '—')}</div><div class="s">${d.pax ? esc(d.pax) + ' invitados' : '&nbsp;'}</div></div>
      <div><div class="k">Para apartar la fecha</div><div class="v">${money(num(d.dbTotal || d.grand) * 0.5)}</div><div class="s">50 % del pago a Dos Búhos</div></div>
    </div>
    <div class="in3">${[...(d.it || []).filter(r => r[3] !== 'cierre').slice(0, 2).map(([t, h, x]) => [h, x]), ['El espacio', d.space?.key === 'rest' ? 'Una mesa en nuestro restaurante, en horario regular' : sp ? `${d.space?.est ? 'La hacienda completa' : sp.name} en exclusiva para su grupo, con nuestro equipo` : 'Por definir juntos']].map(([h, x]) => `<div><div class="k">${esc(h)}</div>${esc(String(x || '').replace(/,? con ingredientes de nuestra huerta y del Bajío,?/, '').replace(/: /, ', ').replace(/\.$/, ''))}</div>`).join('')}</div>
  </div>
  <div class="cf">Vigente hasta el ${esc(vigencia())} · precios en pesos mexicanos<br>${esc(contacto(d.por).n)} · ${contacto(d.por).mail} · WhatsApp de eventos ${WA}</div>
</section>

<!-- 2 · La velada (19 dic 2026: the evening gets its own page, the place its own; five pages in all) -->
<section class="pg">
  ${pageHead('Propuesta · ' + title)}
  <div class="bd">
    <h2>Así imaginamos su ${deDia(d) ? 'tarde' : 'velada'}<small>${deDia(d) ? 'De la llegada a la sobremesa' : 'De la llegada a la última copa'}</small></h2>
    <div class="it">${(d.it || []).length ? d.it.map(([t, h, x]) => `<div class="t">${esc(t)}&nbsp;</div><div class="d"><b>${esc(h)}</b><span>${esc(x)}</span></div>`).join('') : `<div class="t">&nbsp;</div><div class="d"><span>Afinamos juntos el menú, la barra y los tiempos.</span></div>`}</div>
    <div class="story">
      <p>Todo lo que llega a su mesa sale de nuestra cocina y de nuestra tierra: verduras de la huerta, productores del Bajío que conocemos por su nombre y el fuego como manera de cocinar. Los vinos son nuestros, de un viñedo orgánico certificado a 2,000 metros de altura, y los sirve el mismo equipo que los cuida todo el año.</p>
      <p>Nuestro trabajo es que ustedes no tengan que pensar en nada más que en su gente.</p>
    </div>
  </div>
  <div class="band tall" style="background-image:url('${pick(isBoda ? 'lunch-table.jpg' : 'wedding-toast.jpg', 'lunch-table.jpg', 'recorrido.jpg')}')"><span>La mesa larga, el vino de la casa y la ${deDia(d) ? 'tarde' : 'noche'} que se alarga</span></div>
  ${pageFoot(2)}
</section>

<!-- 3 · El lugar -->
<section class="pg">
  ${pageHead('Propuesta · ' + title)}
  <div class="bd">
    <h2>El lugar<small>${esc(sp ? (d.space?.est ? 'La hacienda completa, con ' + lc1(sp.name) + ' como espacio principal' : sp.name) : 'Por definir juntos')}</small></h2>
    <div class="hero3" style="background-image:url('${sp ? (used.add(sp.photo), photo(sp.photo)) : pick(hasTour ? 'recorrido.jpg' : 'hacienda.jpg', 'lunch-table.jpg')}')"></div>
    <div class="cap3">${esc(sp ? sp.cap : 'Bodega Dos Búhos')}</div>
    <div class="spc2">
      <div>${para(d.space?.text || 'Elegimos juntos el espacio que mejor le vaya a su grupo: la Bodega de Arte, el Winegarden o una mesa en nuestro restaurante.')}</div>
      ${incl.length ? `<div><div class="k" style="margin-bottom:.08in">Incluye</div><div class="inc1">${incl.map(x => `<div>${esc(x)}</div>`).join('')}</div>${mesAparte ? `<div class="k" style="margin:.16in 0 .06in">Aparte</div><div class="inc1"><div>${tipAparte ? 'Meseros banqueteros y propina, que ustedes pagan directo en efectivo' : 'Meseros banqueteros, que ustedes pagan directo en efectivo'} (detalle en la página de precios)</div></div>` : ''}</div>` : ''}
    </div>
  </div>
  ${pageFoot(3)}
</section>

${MS ? `<!-- 4 · Su menú (19 dic 2026): the menu card, no prices -->
<section class="pg mnu">
  <div class="card">
    <img class="lg" src="${LOGO_DARK}" alt="Dos Búhos">
    <div class="kk">${esc(MS.kicker || 'Su menú')}</div>
    <h2>${esc(MS.titulo || 'Su menú')}</h2>
    ${MS.lead ? `<div class="ld">${esc(MS.lead)}</div>` : ''}
    ${MS.cursos.map(c => `<div class="cu">${c.c ? `<div class="ct">${esc(c.c)}</div>` : ''}${c.ds.map(x => `<div class="ds"><b>${esc(x.n)}</b>${x.d ? `<span>${esc(x.d)}</span>` : ''}</div>`).join(c.alt ? '<div class="or">o</div>' : '')}</div>`).join('')}
    ${MS.nota ? `<div class="nt">${esc(MS.nota)}</div>` : ''}
    ${(MS.extras || []).length ? `<div class="ex">${MS.extras.map(x => `<div><div class="ct">${esc(x.t)}</div><p>${esc((x.items || []).join(' · '))}</p></div>`).join('')}</div>` : ''}
  </div>
  ${pageFoot(4)}
</section>` : ''}

<!-- 4 · Su evento / Su celebración, en detalle (the numbers; was "La inversión") -->
${(() => {
  const grp = (L, tot) => { const rows = (L || []).filter(x => !(x[2] === 'sub' && /^subtotal/i.test(x[0])));
    return rows.map(([a, b, k]) => { const iva = /^IVA/i.test(a), [x, y] = lineParts(a);
      return `<div class="l${iva ? ' iva' : ''}"><span>${esc(x)}${y ? ` <span class="d">· ${esc(y)}</span>` : ''}</span><span>${esc(b)}</span></div>`; }).join('') + (tot ? `<div class="stt"><span>Subtotal</span><span>${esc(tot)}</span></div>` : ''); };
  const nl = (d.fb?.lines || []).length + (d.sp?.lines || []).length + (d.otros?.lines || []).length + (d.aparte?.lines || []).length;
  const db = num(d.dbTotal || d.grand), half = db * 0.5;
  // The quoter's default payments paragraph is already the three payment boxes; anything Melanie writes or changes stays.
  const DEFPAG = 'Anticipo de 50% para apartar la fecha; saldo 30 días antes del evento. Depósito de seguridad de $20,000 en efectivo, reembolsable. Pagos por transferencia bancaria. Propuesta vigente por 15 días naturales.';
  const notas = String(d.notas || '').split(/\n\s*\n/).filter(p => p.trim() && p.trim().replace(/\s+/g, ' ') !== DEFPAG).map(p => p.replace(/\s*Dep[oó]sito de seguridad[^.]*\.(\s*)/i, '$1').trim()).filter(Boolean).join('\n\n');
  return `<section class="pg iv${nl > 8 || d.minNote ? ' dense' : ''}">
  ${pageHead('Propuesta · ' + title)}
  <div class="bd">
    <h2>${SU}, en detalle</h2>
    <div class="ivs">${esc([d.pax ? d.pax + ' invitados' : '', lc1(d.fecha || ''), 'precios en pesos mexicanos'].filter(Boolean).join(' · '))}</div>
    ${(d.fb?.lines || []).length ? `<div class="g">La mesa y la copa</div>${grp(d.fb.lines, d.fb.total)}` : ''}
    ${d.sp ? `<div class="g">El lugar</div>${grp(d.sp.lines, d.sp.total)}` : ''}
    ${d.otros ? `<div class="g">Para completar la fiesta</div>${grp(d.otros.lines, d.otros.total)}${d.otros.nota ? `<div class="ap" style="margin-top:.05in">${esc(d.otros.nota)}</div>` : ''}` : ''}
    ${(d.aparte?.lines || []).length ? `<div class="g">${(d.aparte.lines || []).some(x => /proveedor/.test(x[0])) ? 'Directo a los proveedores' : 'Directo al equipo de servicio, en efectivo'}</div>${grp(d.aparte.lines, d.directo)}` : ''}
    <div class="gt"><div><div class="k">${fiesta ? 'Su celebración completa' : 'Su evento completo'}</div><div class="n">${d.dbSinIva ? `Antes de IVA ${esc(d.todoSinIva)} · IVA ${esc(d.ivaTot)} · con IVA ${esc(d.grand)}<br>Pago a Dos Búhos: ${esc(d.dbSinIva)} + IVA = ${esc(d.dbTotal)}` : ''}${d.directo ? `${d.dbSinIva ? '<br>' : `Pago a Dos Búhos ${esc(d.dbTotal)} · `}Directo al equipo, en efectivo: ${esc(d.directo)}` : (d.dbSinIva ? '' : `${d.fact ? 'Servicio e ' : ''}IVA incluido`)}</div></div><div><div class="v">${esc(d.grand || '$0')}</div><div class="pp">${esc(d.pp ? d.pp + ' por invitado' : '')}</div></div></div>
    ${d.minNote ? `<div class="min2">${esc(d.minNote)}</div>` : ''}
    ${''/* 21 dic 2026 (Eric): waiters and gratuity moved to their own block on "Cómo seguimos", next to the payments */}
  </div>
  <div class="pf"><span>Bodega Dos Búhos · Viñedo orgánico certificado · San Miguel de Allende, Guanajuato</span><span>${4 + mo} / ${pages}</span></div>
</section>

<!-- 5 · Cómo seguimos -->
<section class="pg pnx">
  ${pageHead('Propuesta · ' + title)}
  <div class="bd">
    <h2>Cómo seguimos<small>${d.directo ? 'Los pagos, paso a paso' : 'Tres pasos para que la fecha sea suya'}</small></h2>
    <div class="pay${d.directo ? ' p4' : ''}">
      <div><div class="k">1 · Apartar la fecha</div><div class="v">${money(half)}</div><div class="s">50 % del pago a Dos Búhos y la firma del contrato</div></div>
      <div><div class="k">2 · Saldo</div><div class="v">${money(db - half)}</div><div class="s">30 días antes; número final de invitados 14 días antes</div></div>
      <div><div class="k">3 · Depósito de seguridad</div><div class="v">${esc((d.deposito || {}).monto || '$20,000')}</div><div class="s">En efectivo, en sobre cerrado, a su coordinador al llegar; se devuelve al día hábil siguiente</div></div>
      ${d.directo ? `<div><div class="k">4 · El día del evento</div><div class="v">${esc(d.directo)}</div><div class="s">En efectivo, directo al equipo de servicio</div></div>` : ''}
    </div>
    ${svc}${dep}
    <div class="nc">
      <div><div class="k">Notas</div>${notas ? para(notas) : '<p>Opción vegetariana en todos los menús. Compártannos alergias 14 días antes.</p>'}</div>
      <div><div class="k">Su contacto</div><p>Para cualquier duda o ajuste, con gusto le atendemos.</p><p class="firma">${esc(contacto(d.por).n)}</p><p>${contacto(d.por).n === 'Eventos Dos Búhos' ? 'Bodega Dos Búhos' : 'Eventos · Bodega Dos Búhos'}<br><a href="mailto:${contacto(d.por).mail}" style="color:inherit;text-decoration:none">${contacto(d.por).mail}</a><br>WhatsApp de eventos ${WA}</p></div>
    </div>
    <div class="cierre">Aquí la tierra pone el vino y la cocina pone la mesa. Ustedes traen lo único que no podemos sembrar: a su gente. Será un gusto recibirlos.</div>
  </div>
  <div class="band" style="background-image:url('${pick('hacienda.jpg', 'recorrido.jpg', 'lunch-table.jpg')}')"><span>Viñedo orgánico certificado a 2,000 metros · San Miguel de Allende</span></div>
  ${pageFoot(5 + mo)}
</section>`; })()}
${K && !K.adjunto ? `<!-- 6 · Contrato (placeholder, only when the real contract is not attached) -->
<section class="pg">
  ${pageHead('Contrato · ' + title)}
  <div class="bd">
    <h2>Contrato de servicios<small>Se adjunta a esta propuesta</small></h2>
    <div class="ctr"><b>Contrato adjunto</b>${esc(K.nota)}</div>
    <h3>Lo que se contrata</h3>
    <div class="ckv">
      ${[['Cliente', d.cliente], ['Evento', d.evento], ['Fecha', d.fecha], ['Horario', d.hora], ['Invitados', d.pax ? String(d.pax) : ''], ['Espacio', d.space ? (d.space.est ? 'Hacienda completa en exclusiva' : d.space.name) : ''], ['Total del evento', d.grand], ['Pago a Dos Búhos', d.directo ? d.dbTotal : ''], ['Directo, en efectivo (meseros y propina)', d.directo], ['Anticipo para apartar la fecha', d.directo ? '50 % del pago a Dos Búhos' : '50 %'], ['Saldo', '30 días antes del evento']].filter(r => r[1]).map(([a, b]) => `<div><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}
    </div>
    ${K.check ? `<div class="ctk">&#9744;&nbsp; ${esc(K.check)}</div>` : ''}
    <div class="sigs">
      <div><div class="ln2"></div><b>${esc(K.cliente || ' ')}</b><span>Por el cliente</span></div>
      <div><div class="ln2"></div><b>${esc(K.db)}</b><span>Por ${esc(K.razon)}</span></div>
    </div>
    <div class="fecha">Lugar y fecha: San Miguel de Allende, Guanajuato, ____ de ______________ de 20___</div>
  </div>
  ${pageFoot(6 + mo)}
</section>` : ''}
<script>
// The menu card tightens itself (m1, then m2) if a long menu would run past its frame.
(() => { const pg = document.querySelector('.pg.mnu'); if (!pg) return; const c = pg.querySelector('.card');
  const over = () => { let mx = 0; c.querySelectorAll(':scope > *').forEach(e => mx = Math.max(mx, e.getBoundingClientRect().bottom)); return mx > c.getBoundingClientRect().bottom - 18; };
  const fit = () => { pg.classList.remove('m1', 'm2'); if (over()) pg.classList.add('m1'); if (over()) pg.classList.add('m2'); };
  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); })();
// The cover tightens itself if the summary under the totals would reach the validity line (long English text, long menus).
(() => { const pg = document.querySelector('.pg.c2'); if (!pg) return; const f = pg.querySelector('.cf');
  const over = () => { let mx = 0; pg.querySelectorAll('.cb > *').forEach(e => mx = Math.max(mx, e.getBoundingClientRect().bottom)); return mx > f.getBoundingClientRect().top - 14; };
  const fit = () => { pg.classList.remove('t1', 't2'); if (over()) pg.classList.add('t1'); if (over()) pg.classList.add('t2'); };
  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); })();
// The next-steps page (21 dic 2026): with the service block it can run into the photo band; drop the closing line first,
// then the band, so nothing overlaps.
(() => { const pg = document.querySelector('.pg.pnx'); if (!pg) return; const band = pg.querySelector('.band'), f = pg.querySelector('.pf');
  const lim = () => (band && getComputedStyle(band).display !== 'none' ? band : f).getBoundingClientRect().top - 14;
  const over = () => { let mx = 0; pg.querySelectorAll('.bd > *').forEach(e => { if (getComputedStyle(e).display !== 'none') mx = Math.max(mx, e.getBoundingClientRect().bottom); }); return mx > lim(); };
  // 23 dic 2026: with the closing/deposit block a large quote can still run long; tighten the boxes, and as a last resort
  // move the closing/deposit block to a page of its own, right after.
  const split = () => {
    const dep = pg.querySelector('.dep'); if (!over() || !dep || document.querySelector('.pg.pnx2')) return;
    const np = document.createElement('section'); np.className = 'pg pnx pnx2';
    const head = pg.querySelector('.ph'); if (head) np.appendChild(head.cloneNode(true));
    const bd = document.createElement('div'); bd.className = 'bd'; np.appendChild(bd);
    const h0 = pg.querySelector('.bd > h2'), s6 = pg.querySelector('.s6'), h = document.createElement('h2'), sm = document.createElement('small');
    h.textContent = h0 && h0.firstChild ? h0.firstChild.textContent : ''; sm.textContent = s6 ? s6.textContent : ''; h.appendChild(sm); bd.appendChild(h);
    [dep, pg.querySelector('.nc'), pg.querySelector('.cierre')].forEach(x => { if (x) bd.appendChild(x); });
    np.appendChild(f.cloneNode(true)); pg.after(np); pg.classList.remove('t1', 't2', 't3');
    document.querySelectorAll('.pg').forEach((pp, i, all) => { const l = pp.querySelector('.pf span:last-child'); if (l) l.textContent = l.textContent.replace(/^\\d+ \\/ \\d+/, (i + 1) + ' / ' + all.length); });
  };
  const fit = () => { if (document.querySelector('.pg.pnx2')) return;
    for (const c of [[], ['t1'], ['t2'], ['t1', 't2'], ['t1', 't2', 't3']]) { pg.classList.remove('t1', 't2', 't3'); pg.classList.add(...c); if (!over()) return; }
    split(); };
  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); })();
// The investment page tightens itself until it clears the footer (long quotes: many extras, notes, contract).
// If it still does not fit, the notes and the contact move to a page of their own, so nothing is cut at the bottom.
(() => { const pg = document.querySelector('.pg.iv'); if (!pg) return; const f = pg.querySelector('.pf');
  const over = () => { let mx = 0; pg.querySelectorAll('.bd > *').forEach(e => mx = Math.max(mx, e.getBoundingClientRect().bottom)); return mx > f.getBoundingClientRect().top - 16; };
  const split = () => {
    if (!over() || document.querySelector('.pg.iv2')) return;
    // 21 dic 2026: the numbers page holds no notes block; when it still overflows (long English text), the closing
    // paragraphs (minimum, waiters, gratuity) move to a page of their own instead of running into the footer.
    const nc = pg.querySelector('.nc'), pay = pg.querySelector('.pay');
    if (!nc) {
      const np = document.createElement('section'); np.className = 'pg iv iv2';
      const head = pg.querySelector('.ph'); if (head) np.appendChild(head.cloneNode(true));
      const bd = document.createElement('div'); bd.className = 'bd'; np.appendChild(bd);
      const h = document.createElement('h2'); h.textContent = pg.querySelector('.bd > h2') ? pg.querySelector('.bd > h2').textContent : ''; h.style.marginBottom = '.1in'; bd.appendChild(h);
      const tail = [...pg.querySelectorAll('.bd > .ap, .bd > .min2')];
      while (over() && tail.length) bd.insertBefore(tail.pop(), h.nextSibling);
      if (bd.children.length < 2) return;
      pg.classList.remove('dense', 'xd'); if (over()) pg.classList.add('dense'); if (over()) pg.classList.add('xd');
      const f2 = f.cloneNode(true); np.appendChild(f2); pg.after(np);
      document.querySelectorAll('.pf span:last-child').forEach(x => { x.textContent = x.textContent.replace(/(\\d+) \\/ (\\d+)/, (m, a, b) => a + ' / ' + (+b + 1)); });
      document.querySelectorAll('.pg').forEach((pp, i) => { const l = pp.querySelector('.pf span:last-child'); if (l) l.textContent = l.textContent.replace(/^\\d+/, String(i + 1)); });
      return;
    }
    const np = document.createElement('section'); np.className = 'pg iv iv2';
    const head = pg.querySelector('.ph'); if (head) np.appendChild(head.cloneNode(true));
    const bd = document.createElement('div'); bd.className = 'bd'; np.appendChild(bd);
    const h = document.createElement('h2'); h.textContent = pg.querySelector('.bd > h2') ? pg.querySelector('.bd > h2').textContent : ''; h.style.marginBottom = '.1in'; bd.appendChild(h);
    pg.classList.remove('xd'); pg.classList.add('dense');
    if (over() && pay) bd.appendChild(pay);   // the three payments go too only if the page still overflows
    nc.style.gridTemplateColumns = '1fr'; nc.style.fontSize = '10.5pt'; bd.appendChild(nc);
    const f2 = f.cloneNode(true); np.appendChild(f2); pg.after(np);
    // Page numbers: one more page everywhere.
    document.querySelectorAll('.pf span:last-child').forEach(x => { x.textContent = x.textContent.replace(/(\\d+) \\/ (\\d+)/, (m, a, b) => a + ' / ' + (+b + 1)); });
    const last = f2.querySelector('span:last-child'); if (last) last.textContent = last.textContent.replace(/^\\d+/, (+last.textContent.match(/\\/ (\\d+)/)[1]) + '');
  };
  const fit = () => {
    if (document.querySelector('.pg.iv2')) pg.classList.remove('dense', 'xd');   // after the split, use the room it freed
    if (over()) pg.classList.add('dense'); if (over()) pg.classList.add('xd'); split(); };
  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); })();
</script>
</body></html>`;
}
