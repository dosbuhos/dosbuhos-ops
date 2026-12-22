// Is each factura still valid? The SAT answers in public for anyone holding the factura's own data (no e.firma, no password).
// A vendor can cancel one weeks later: then it stops counting, and the purchase goes back to whoever asks for facturas.
import { all, run, cambia, anota, ajustes } from './comun.js';
import { parseXML } from './cfdi.js';

const URL_SAT = 'https://consultaqr.facturaelectronica.sat.gob.mx/ConsultaCFDIService.svc', DIA = 86_400_000;
const amp = (s) => String(s || '').replace(/&/g, '&amp;');
/** The line printed under a factura's QR. */
export const expresion = ({ emisor, receptor, total, uuid, sello }) => `?re=${amp(emisor)}&rr=${amp(receptor)}&tt=${Number(total).toFixed(2)}&id=${uuid}${sello ? `&fe=${sello.slice(-8)}` : ''}`;
export function lee(xml) {
  const v = (k) => (String(xml).match(new RegExp(`<(?:\\w+:)?${k}>([^<]*)<`)) || [])[1]?.trim() || '', e = v('Estado').toLowerCase();
  if (e === 'cancelado') return 'cancelado'; if (e === 'vigente') return /proceso/i.test(v('EstatusCancelacion')) ? 'en_proceso' : 'vigente';
  return e === 'no encontrado' && /^N - 602/.test(v('CodigoEstatus')) ? 'no_encontrado' : '';       // anything else (bad data, a change on their side) says nothing
}
export async function pregunta(expr, busca = fetch) {
  const r = await busca(URL_SAT, { method: 'POST', headers: { 'content-type': 'text/xml; charset=utf-8', SOAPAction: 'http://tempuri.org/IConsultaCFDIService/Consulta' }, signal: AbortSignal.timeout(20_000),
    body: `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tem="http://tempuri.org/"><soapenv:Header/><soapenv:Body><tem:Consulta><tem:expresionImpresa><![CDATA[${expr}]]></tem:expresionImpresa></tem:Consulta></soapenv:Body></soapenv:Envelope>` });
  if (!r.ok) throw new Error('SAT ' + r.status); return lee(await r.text());
}
/** New ones every day until the SAT has them; valid ones weekly for three months, then monthly. A few per run. */
export async function revisaSAT(env, { ahora = Date.now(), busca = fetch, tope = 8 } = {}) {
  const rfc = (await ajustes(env)).f_rfc; if (!rfc) return { omitido: true };
  const ts = await all(env, `SELECT * FROM tickets WHERE estado='facturado' AND uuid<>'' AND rfc_emisor<>'' AND factura_total IS NOT NULL AND sat_visto < ? - CASE WHEN sat_estado<>'vigente' THEN ${DIA - 3_600_000} WHEN creado > ? THEN ${7 * DIA} ELSE ${30 * DIA} END ORDER BY sat_visto, id LIMIT ?`, ahora, ahora - 90 * DIA, tope);
  let vistas = 0, canceladas = 0;
  for (const t of ts) {
    let s = ''; try { const o = t.xml_key && await env.ARCHIVO.get(t.xml_key), sello = o ? parseXML(new TextDecoder().decode(new Uint8Array(await o.arrayBuffer()))).children.find((c) => c.name === 'Comprobante')?.attrs.Sello || '' : '';
      s = await pregunta(expresion({ emisor: t.rfc_emisor, receptor: rfc, total: t.factura_total, uuid: t.uuid, sello }), busca); vistas++; }
    catch (e) { console.log('timbre sat', t.folio, String(e).slice(0, 200)); }
    await run(env, 'UPDATE tickets SET sat_visto=? WHERE id=?', ahora, t.id); if (!s || s === t.sat_estado) continue;
    if (s === 'cancelado') {
      canceladas++; const texto = 'El comercio canceló esta factura en el SAT. Hay que pedir otra.';
      await cambia(env, t.id, { sat_estado: s, estado: 'manual', motivo: 'cancelada', motivo_texto: texto }); await anota(env, t.id, `${texto} (${t.uuid.slice(0, 8)}…)`, 'SAT');
    } else { await cambia(env, t.id, { sat_estado: s }); if (s !== 'vigente' || t.sat_estado) await anota(env, t.id, { vigente: 'Vigente en el SAT.', en_proceso: 'El comercio pidió cancelarla en el SAT.', no_encontrado: 'El SAT todavía no la encuentra.' }[s], 'SAT'); }
  }
  return { vistas, canceladas };
}
