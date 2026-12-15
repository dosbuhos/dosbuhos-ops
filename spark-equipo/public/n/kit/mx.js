// Written by diseno/kit/convierte.py from diseno/kit/mx.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as datos from './datos.js';

export const ST = datos.estados();

export const [LON0, LAT1, KX] = [-118.6, 32.9, Math.cos(py.radians(24))];

export function proj(lon, lat, k) {
  return [(lon - LON0) * KX * k, (LAT1 - lat) * k];
}

export function paths(k, fills, stroke = '#f6f4ee', sw = 1, only = null, default_ = '#e4dfd2') {
  let d, g, polys, pts;
  const out = [];
  for (const s of ST) {
    if (py.t(only) && (!only.has(s['zona']))) {
      continue;
    }
    g = JSON.parse(s['geom']);
    polys = (g['type'] === 'MultiPolygon') ? g['coordinates'] : [g['coordinates']];
    d = '';
    for (const p of polys) {
      for (const ring of p) {
        pts = ring.map(([x, y]) => proj(x, y, k));
        d += 'M' + pts.map(([x, y]) => `${py.fixed(x, 1)} ${py.fixed(y, 1)}`).join('L') + 'Z';
      }
    }
    out.push(`<path d="${d}" fill="${(fills[s['zona']] ?? default_)}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"></path>`);
  }
  return out.join('');
}
