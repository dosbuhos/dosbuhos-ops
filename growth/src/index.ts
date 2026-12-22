// Worker entry: static dashboard + private API (behind the Hub), the single 15-minute cron, the coordinator Durable
// Object and the review Workflows.
import type { Env } from './env.ts';
import { app } from './api/app.ts';
import { runSchedule } from './workflows/jobs.ts';
import { authenticate } from './api/auth.ts';
import { withHubSecret } from './api/hub-secret.ts';

export { AccountCoordinator } from './coordinator/do.ts';
export { DailyReviewWorkflow, WeeklyReviewWorkflow } from './workflows/workflows.ts';
// Guest names and contact details for the Reservaciones app, over a service binding only (src/guests.ts).
export { KlaviyoGuests } from './guests.ts';

const SECURITY_HEADERS: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'x-robots-tag': 'noindex, nofollow',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://server.arcgisonline.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
const withHeaders = (res: Response) => { const r = new Response(res.body, res); for (const [k, v] of Object.entries(SECURITY_HEADERS)) r.headers.set(k, v); return r; };

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    env = await withHubSecret(env);   // HUB_SECRET from the Secrets Store
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/') || url.pathname === '/healthz') return withHeaders(await app.fetch(request, env, ctx));
    // The dashboard itself is private too: no page without a valid Hub identity (or dev).
    const auth = await authenticate(request, env);
    if (!auth.ok) return withHeaders(new Response(auth.status === 503 ? 'Esta app todavía no está configurada.' : 'Inicia sesión a través del Hub de Dos Búhos.', { status: auth.status, headers: { 'content-type': 'text/plain; charset=utf-8' } }));
    const res = await env.ASSETS.fetch(request);
    const r = withHeaders(res);
    r.headers.set('cache-control', url.pathname.startsWith('/assets/') ? 'private, max-age=31536000, immutable' : 'no-store');
    return r;
  },
  async scheduled(_c: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runSchedule(env, Date.now()).then(() => undefined));
  },
} satisfies ExportedHandler<Env>;
