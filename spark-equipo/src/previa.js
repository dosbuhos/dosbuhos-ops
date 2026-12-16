// Since the switch (16 Dec 2026) the redesign under /n/ is Spark for everyone. The address the team knows (/) sends to
// it, and today's app stays reachable at /?hoy=1 for two weeks (until 30 Dec 2026), then it is removed.
// The pages are public files of a public repo: every figure comes from /api/*, which checks who is asking on its own.
// Redirects are written from the app's own root ('/', '/n/'): the Hub re-roots them under the app's prefix (hub/src/proxy.js),
// so adding the prefix here would double it.
const ir = (a) => new Response(null, { status: 302, headers: { location: a, 'cache-control': 'no-store' } });

// p is /, /index.html, /n, /n/ or /n/index.html.
export async function puerta(request, env, p) {
  const antes = new URL(request.url).searchParams.has('hoy');
  if (p === '/' && antes) return env.ASSETS.fetch(request);      // today's app, for two weeks
  if (p === '/' || p === '/index.html') return ir(antes ? '/?hoy=1' : '/n/');
  if (p !== '/n/') return ir('/n/');      // relative links in the page need the trailing slash
  const r = await env.ASSETS.fetch(request), h = new Headers(r.headers);
  h.set('cache-control', 'private, no-store');
  return new Response(r.body, { status: r.status, headers: h });
}
