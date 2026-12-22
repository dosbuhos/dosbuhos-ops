// One run per ticket, as a Cloudflare Workflow: it keeps going with the phone in a pocket and survives a deploy.
//   read the photo → find the portal → try → (a passing failure) wait 20 min, 5 h, 20 h → a person
import { WorkflowEntrypoint } from 'cloudflare:workers';
import puppeteer from '@cloudflare/puppeteer';
import { withHubSecret } from './hub-secret.js';
import { leer, intentar, aManual, dondePedir } from './proceso.js';
import { pideSolo } from './pide.js';
import { avisaUrgentes } from './resumen.js';
import { leeEstado } from './tarjetas.js';
import { one, run, cambia } from './comun.js';

const ESPERAS = ['20 minutes', '5 hours', '20 hours'], UNA = { retries: { limit: 1, delay: '30 seconds' }, timeout: '4 minutes' };

export class FacturaFlujo extends WorkflowEntrypoint {
  async run(event, step) {
    try { return await this.corre(event, step); }
    // With only hours to ask, whoever does it by hand hears about it the moment the robot cannot.
    finally { await step.do('correo', { retries: { limit: 0, delay: '1 second' }, timeout: '2 minutes' }, async () => pideSolo(await withHubSecret(this.env), event.payload.id || 0)).catch((e) => console.log('timbre pide', String(e).slice(0, 200)));
      await step.do('urgente', { retries: { limit: 1, delay: '20 seconds' }, timeout: '1 minute' }, async () => { await avisaUrgentes(await withHubSecret(this.env)); return 1; }).catch((e) => console.log('timbre urgente', String(e).slice(0, 200))); }
  }
  async corre(event, step) {
    const env = await withHubSecret(this.env), { id, corrida } = event.payload;
    // A card statement (src/tarjetas.js).
    if (event.payload.estado_cuenta) { const e = event.payload.estado_cuenta; try { await step.do('estado de cuenta', { retries: { limit: 1, delay: '20 seconds' }, timeout: '6 minutes' }, async () => { await leeEstado(env, e); return 1; }); }
      catch (x) { await step.do('fallo', async () => { const r = await one(env, 'SELECT archivo_key FROM estados_cuenta WHERE id=?', e); if (r?.archivo_key) await env.ARCHIVO.delete(r.archivo_key); await run(env, "UPDATE estados_cuenta SET estado='error', error=?, archivo_key='' WHERE id=?", String(x.message || x).slice(0, 200), e); return 1; }); } return; }
    // A newer run (someone pressed Intentar otra vez), or a person already closed it: this one stops.
    const vigente = async () => { const t = await one(env, 'SELECT corrida, estado FROM tickets WHERE id=?', id); return !!t && t.corrida === corrida && !['facturado', 'sin_factura', 'duplicado', 'pedida', 'recibo', 'espera'].includes(t.estado); };
    try {
      if (!(await step.do('leer', UNA, () => leer(env, id)))) return;
      if (!(await step.do('portal', UNA, () => dondePedir(env, id)))) return;
      for (let n = 0; n <= ESPERAS.length; n++) {
        const r = await step.do(`intento ${n + 1}`, { retries: { limit: 0, delay: '1 second' }, timeout: '7 minutes' }, async () => {
          if (!(await vigente())) return 'fin';
          let browser; try { browser = await puppeteer.launch(env.BROWSER, { keep_alive: 60_000 }); return await intentar(env, id, browser, { ultimo: n === ESPERAS.length }); }
          finally { await browser?.close().catch(() => {}); }
        }).catch((e) => { console.log('timbre intento', id, String(e).slice(0, 300)); return 'otra'; });
        if (r === 'fin') return; if (r === 'ya') continue;
        // Two failures (one, if urgent): a person gets it now, and the robot looks again every day (every three hours).
        if (r !== 'archivo' && await step.do(`prisa ${n + 1}`, async () => { const t = await one(env, 'SELECT vence FROM tickets WHERE id=?', id); if ((!t?.vence && n < 1) || !(await vigente())) return false; await aManual(env, id, 'error', 'El portal falló.'); return true; })) return;
        if (n < ESPERAS.length) await step.sleep(`espera ${n + 1}`, r === 'archivo' ? '15 minutes' : ESPERAS[n]);
      }
      await step.do('a persona', async () => { if (await vigente()) await aManual(env, id, 'error', 'El portal falló en cuatro intentos.'); return 1; });
    } catch (e) {
      console.log('timbre flujo', id, String((e && e.stack) || e).slice(0, 500));
      await step.do('fallo', async () => { if (await vigente()) { await aManual(env, id, 'error', 'Algo falló de nuestro lado: ' + String(e.message || e).slice(0, 160)); } return 1; });
    }
  }
}
