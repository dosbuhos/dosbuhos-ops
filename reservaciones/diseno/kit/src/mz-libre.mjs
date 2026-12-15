// Free tables (Eric, 15 Dec 2026): "when the next table is likely going to be available", from when each party sat down
// and how long a table usually stays. The approved computer Mesas page already lists it ("Mesas que se desocupan").
// Here: the day page's header gains two facts, on computer and phone, and the phone gets its Mesas view as lists.
// These are drawn NEXT to the approved frames (Hibrido-reservas, Hibrido-tel-reservas), which stay as they are.
import { html as htmlD, css as cssD, bandaDia, enLinea } from './hibrido-d.mjs';
import { paginas as HB, cuerpoTel, B, FR, corta } from './hib.mjs';
import { html as htmlRM } from './reservas-m.mjs';
import { IC as IC2, barraTel, navTel } from '../u/base.mjs';
import { ocupadas, LIBRES, mesas, AHORA } from '../u/r-datos.mjs';
import { esc } from './kit.mjs';

const min = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const en = (m) => (m < 60 ? `en ${m} min` : `en ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] || '');
// Free now, the one that stays free longest first: that is the table a host offers.
const libres = LIBRES.map(([mesa, hasta]) => { const sig = mesas.find((f) => f.mesa === mesa).bloques.find((b) => b.a > AHORA && b.r); return { mesa, hasta, sig: sig ? sig.r : null }; }).sort((a, b) => (b.hasta ? min(b.hasta) : 1440) - (a.hasta ? min(a.hasta) : 1440));
const sale = ocupadas[0];   // the next table to free up (ocupadas is sorted by that)

// ---- the two facts, in the header's own pattern: a figure, then what it is ----
const datos = [['Mesas libres ahora', String(libres.length), lista(libres.map((l) => l.mesa))], ['Siguiente mesa libre', sale.hasta, `${en(sale.falta)}, ${sale.mesa}`]];
const pc = datos.map(([e, v, u]) => `\n        <div class="marcha-f"><span class="marcha-e">${e}</span><span class="marcha-v cif tab">${v} <span class="marcha-u">${u}</span></span></div>`).join('');
const viejaPc = bandaDia('lista'); if (!htmlD.includes(viejaPc)) throw new Error('the day band is not in the page as built');
const htmlPc = htmlD.replace(viejaPc, bandaDia('lista', pc));

const filaTel = /<div class="m-fila" style="padding-bottom: 0">(<span>Siguiente llegada<\/span>.*?)<\/div>\n/s;
const bandaTel0 = corta(htmlRM, '<section class="m-banda"'); if (!filaTel.test(bandaTel0)) throw new Error('the phone header rows changed');
export const bandaTel = bandaTel0.replace(filaTel, (_, dentro) => `<div class="m-fila">${dentro}</div>\n${datos.map(([e, v, u], i) => `    <div class="m-fila"${i === datos.length - 1 ? ' style="padding-bottom: 0"' : ''}><span>${e}</span><span class="m-fila-v cif tab">${v} <span class="m-fila-u">${u}</span></span></div>\n`).join('')}`);
export const armar = (banda, cuerpo) => `<div class="pg movil">
${enLinea(barraTel(B, ['Día', 'Semana', 'Meses'], 'Día', 'Qué días ver'), FR.css)}
${banda}
${enLinea(cuerpo, FR.css)}
${enLinea(navTel('reservas'), FR.css)}
</div>`;
if (armar(bandaTel0, cuerpoTel) !== HB['Hibrido-tel-reservas'].html) throw new Error('this module no longer assembles the phone day page as hib.mjs does');

// ---- the phone's Mesas view: what is free, then what frees up, in the order a host needs it ----
const ladoLista = '<button class="seg-b seg-on" type="button" aria-pressed="true">', ladoMesas = '<button class="seg-b" type="button">';
const arriba = cuerpoTel.slice(0, cuerpoTel.indexOf('<div style="padding: 18px 16px 0"><h2'));
const carta = (hora, junto, mesa, quien, meta, ultima) => `<div class="cd" role="listitem"${ultima ? ' style="border-bottom: 0"' : ''}>
  <div class="cd-a">
    <span class="cd-1"><span class="cd-h"><span class="fig cd-hora">${hora}</span><span class="cd-per">${junto}</span>${mesa ? `<span class="cd-mesa tab">${mesa}</span>` : ''}</span></span>
    ${quien ? `<span class="tit">${esc(quien)}</span>\n    ` : ''}<span class="cd-meta">${meta.map((m) => `<span>${m}</span>`).join('')}</span>
  </div>
</div>`;
const cuerpoMesas = `${arriba}<div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Mesas ahora</h2></div>
    <div class="p-herr"><span class="sm mut">${ocupadas.length} ocupadas y ${libres.length} libres</span><div class="seg" role="group" aria-label="Cómo verlas"><button class="seg-b" type="button">${IC2.lista(17)}Lista</button><button class="seg-b seg-on" type="button" aria-pressed="true">${IC2.mesas(17)}Mesas</button></div></div>
    <div class="gh"><h2 class="gh-t">Libres ahora<span class="gh-n tab">${libres.length}</span></h2></div>
    <div role="list">
${libres.map((l, i) => carta(l.mesa, l.hasta ? `libre hasta las ${l.hasta}` : 'libre el resto del día', '', '', [l.sig ? `Después, ${esc(l.sig.apellido)} para ${l.sig.personas}` : 'Sin reservación después'], i === libres.length - 1)).join('\n')}
    </div>
    <div class="gh" style="border-top: 1px solid ${B.raya}"><h2 class="gh-t">Se desocupan<span class="gh-n tab">${ocupadas.length}, la primera ${en(sale.falta)}</span></h2></div>
    <div role="list">
${ocupadas.map((o, i) => carta(o.hasta, en(o.falta), o.mesa, o.tipo ? o.quien : '', [...(o.tipo ? [] : ['Sin reservación']), `${o.personas} personas`, `Se sentaron a las ${o.desde}`, o.sig ? `Después, ${esc(o.sig)}` : 'Después queda libre'], i === ocupadas.length - 1)).join('\n')}
    </div>
    <div class="pie" style="border-top: 1px solid ${B.raya}"><span>Estimación: la hora en que se sentaron más lo que suele durar cada tipo de visita.</span><span>Una mesa que nadie marcó en OpenTable aparece libre.</span></div>
  </section>
</main></div>`;
if (!cuerpoTel.includes(ladoLista) || !cuerpoTel.includes(ladoMesas)) throw new Error('the Lista / Mesas switch changed');

export const paginas = {
  'Hibrido-reservas-2': { css: cssD, html: htmlPc, meta: { archivo: 'Hibrido-reservas-2', titulo: 'Reservas, híbrido: con mesas libres', w: 1440, pagina: true } },
  'Hibrido-tel-reservas-2': { css: HB['Hibrido-tel-reservas'].css, html: armar(bandaTel, cuerpoTel), meta: { archivo: 'Hibrido-tel-reservas-2', titulo: 'Reservas en teléfono, híbrido: con mesas libres', w: 390 } },
  'Hibrido-tel-mesas': { css: HB['Hibrido-tel-reservas'].css, html: armar(bandaTel, cuerpoMesas), meta: { archivo: 'Hibrido-tel-mesas', titulo: 'Reservas en teléfono, híbrido: mesas', w: 390 } },
};
