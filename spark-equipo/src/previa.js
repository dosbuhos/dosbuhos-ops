// The preview of the redesign (public/n/). Until the team is switched over, only the Hub's admins (the owner's logins)
// and the addresses in the PREVIEW_EMAILS var open its page: anyone else, signed in or not, lands on today's app and sees
// no change. Only the page itself is guarded.
// Its scripts, styles and fonts are public files of a public repo, and every figure still comes from /api/*, which checks
// who is asking on its own.
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';

export const enPrevia = (email, env) => !!email && (env.PREVIEW_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).includes(String(email).toLowerCase());

// p is /n, /n/ or /n/index.html. Fails closed, like the API: without the Hub's secret nobody passes.
// Redirects are written from the app's own root ('/', '/n/'): the Hub re-roots them under the app's prefix (hub/src/proxy.js),
// so adding the prefix here would double it.
export async function previa(request, env, p) {
  const ir = (a) => new Response(null, { status: 302, headers: { location: a, 'cache-control': 'no-store' } });
  env = await withHubSecret(env);
  let who = null;
  if (env.ENVIRONMENT === 'dev' && env.DEV_USER) who = { email: env.DEV_USER, hubAdmin: env.DEV_ADMIN === '1' };
  else if (env.HUB_SECRET) who = await hubUser(request, env);
  // The owner signs in with more than one address; the Hub says which sessions are its admins.
  if (!who || !(who.hubAdmin || enPrevia(who.email, env))) return ir('/');
  if (p !== '/n/') return ir('/n/');      // relative links in the page need the trailing slash
  const r = await env.ASSETS.fetch(request), h = new Headers(r.headers);
  h.set('cache-control', 'private, no-store');
  return new Response(r.body, { status: r.status, headers: h });
}
