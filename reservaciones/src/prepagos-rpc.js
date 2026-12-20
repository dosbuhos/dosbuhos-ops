// PrepagosRead: the door through which Growth Terminal reads the day's prepaid income, so both apps count it the same
// way (Eric, 20 Dec 2026: "All systems including growth terminal should be the same"). Bound in growth's wrangler.jsonc
// as PULSO (entrypoint PrepagosRead). Read-only: it computes from the growth database and returns per visit day the
// prepaid money no Parrot check holds, with IVA, in minor units: [{ d, exp, cocina }].
import { WorkerEntrypoint } from 'cloudflare:workers';
import { prepagosPorDia } from './recorridos.js';

export class PrepagosRead extends WorkerEntrypoint {
  async porDia(desde, hasta) {
    const ok = (x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x));
    if (!ok(desde) || !ok(hasta) || desde > hasta) return [];
    const m = await prepagosPorDia(this.env.GROWTH, desde, hasta);
    return [...m].map(([d, x]) => ({ d, exp: x.exp, cocina: x.cocina })).sort((a, b) => a.d.localeCompare(b.d));
  }
}
