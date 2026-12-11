// Atalaya — one screen across the business units.
//
// Served behind the Hub at /atalaya/. It is READ ONLY by design: it binds the other apps' databases and only
// SELECTs (src/datos.js). Each lead, order and initiative keeps one home, and clicking a unit sends you to the
// app that owns it. Nothing here is ever typed in by hand.

import { hubUser, withPrefix } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import {
  UNIDADES, ETAPAS, periodo, tableroLeads, sinMovimiento, leadsDeUnidad,
  ingresoPorUnidad, club, anuncios, iniciativas, kpisPorPersona, salud,
} from './datos.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

// Atalaya shows every unit's money and every person's numbers, so it is a short list on purpose: Hub admins
// plus ADMIN_EMAILS. Everyone else gets a plain refusal rather than a half-empty screen.
function puedeVer(who, env) {
  if (!who) return false;
  if (who.hubAdmin) return true;
  const lista = String(env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return lista.includes(String(who.email || '').toLowerCase());
}

export default {
  async fetch(request, rawEnv) {
    const env = await withHubSecret(rawEnv);
    const url = new URL(request.url);
    const path = url.pathname;

    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return json({ error: 'Solo lectura' }, 405);

    const who = await hubUser(request, env);
    if (!who) return json({ error: 'Entra por el Hub' }, 401);
    if (!puedeVer(who, env)) return json({ error: 'Atalaya es solo para dirección' }, 403);

    const p = periodo(env, url.searchParams);

    try {
      if (path === '/api/tablero') {
        const [leads, quietos, ingreso, socios, ads, ini, estado] = await Promise.all([
          tableroLeads(env, p), sinMovimiento(env, 7), ingresoPorUnidad(env, p),
          club(env), anuncios(env, p), iniciativas(env), salud(env, p),
        ]);
        const unidades = leads.map((u) => ({
          ...u,
          sin_movimiento: quietos[u.slug] || 0,
          ingreso: ingreso[u.slug] || null,
        }));
        return json({
          periodo: p,
          prefijo: withPrefix(request),
          etapas: ETAPAS,
          unidades,
          resumen: {
            leads: unidades.reduce((a, u) => a + u.total, 0),
            valor: unidades.reduce((a, u) => a + u.valor, 0),
            ingreso: unidades.reduce((a, u) => a + (u.ingreso ? u.ingreso.total : 0), 0),
            sin_movimiento: unidades.reduce((a, u) => a + u.sin_movimiento, 0),
            club: socios,
            anuncios: ads,
            iniciativas: ini,
          },
          salud: estado,
          version: env.VERSION ? env.VERSION.id : '',
        });
      }

      if (path === '/api/kpis') {
        const [personas, leads, ingreso, estado] = await Promise.all([
          kpisPorPersona(env, p), tableroLeads(env, p), ingresoPorUnidad(env, p), salud(env, p),
        ]);
        const unidades = leads.map((u) => {
          const ing = ingreso[u.slug] || null;
          return {
            slug: u.slug, codigo: u.codigo, nombre: u.nombre, color: u.color, liga: u.liga,
            leads: u.total, valor: u.valor, ganadas: u.ganadas,
            con_dueno: u.con_dueno,
            pct_con_dueno: u.total ? Math.round((u.con_dueno / u.total) * 100) : null,
            sin_estado: u.etapas.sin.n,
            pct_con_estado: u.total ? Math.round(((u.total - u.etapas.sin.n) / u.total) * 100) : null,
            cerrados: u.etapas.resuelto.n,
            pct_cerrados: u.total ? Math.round((u.etapas.resuelto.n / u.total) * 100) : null,
            ingreso: ing,
            personas: personas.filter((x) => (x.unidades || []).includes(u.slug)),
          };
        });
        return json({ periodo: p, prefijo: withPrefix(request), unidades, personas, salud: estado });
      }

      const m = path.match(/^\/api\/unidad\/([a-z-]+)$/);
      if (m) {
        const slug = m[1];
        if (!UNIDADES.some((u) => u.slug === slug)) return json({ error: 'Unidad desconocida' }, 404);
        return json({ periodo: p, slug, leads: await leadsDeUnidad(env, slug, p) });
      }

      if (path === '/api/salud') return json({ periodo: p, ...(await salud(env, p)) });

      return json({ error: 'No existe' }, 404);
    } catch (e) {
      console.log('atalaya api error', path, String(e));
      return json({ error: 'No se pudo leer una de las fuentes', detalle: String(e) }, 500);
    }
  },
};
