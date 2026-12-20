// The flyer as a background job (Eric, 20 Dec 2026: "would it be better for it to generate and then it appears somewhere
// when it's done? ... come back here in 5 minutes and you'll see it"). A Cloudflare Workflow runs the steps in
// src/flyer.js (trabajar): idea and prompt, picture, layout, the check of the drawn flyer. Each step is saved as it ends,
// so the studio can be closed, the phone can sleep and a deploy cannot cut it. Started by POST /api/flyer/hacer and
// /api/flyer/cambiar; where it is goes into the flyers table (trabajo, trabajo_error, listo).
// Workers-only modules live here and in flyer-pintar.js, outside src/worker.js, so the tests can load the Worker.
import { WorkflowEntrypoint } from 'cloudflare:workers';
import { NonRetryableError } from 'cloudflare:workflows';
import { trabajar, falloTrabajo, esDefinitivo } from './flyer.js';
import { pintarEnServidor } from './flyer-pintar.js';

// Claude at xhigh can think for several minutes on one step; a passing failure (a 529, a dropped connection) is tried
// once more after a minute. A failure that would only repeat (no credit, out of tokens) is not retried.
const PASO = { retries: { limit: 1, delay: '1 minute', backoff: 'constant' }, timeout: '30 minutes' };

export class FlyerFlujo extends WorkflowEntrypoint {
  async run(event, step) {
    const env = this.env, p = event.payload || {};
    const paso = (nombre, fn) => step.do(nombre, PASO, async () => {
      try { return await fn(); } catch (e) { if (esDefinitivo(e)) throw new NonRetryableError(String(e.message || e)); throw e; }
    });
    try {
      await trabajar(env, p, { paso, pintar: (x) => pintarEnServidor(env, x) });
    } catch (e) {
      console.log('flyer trabajo', p.id, String((e && e.stack) || e).slice(0, 500));
      await step.do('fallo', async () => { await falloTrabajo(env, p.id, e); return 1; });
    }
  }
}
