# Mexico map for the Zonas page, drawn from the app's own estados.json (state outlines with their sales zone).
import json, math
import datos
from collections import defaultdict
ST = datos.estados()
LON0, LAT1, KX = -118.6, 32.9, math.cos(math.radians(24))


def proj(lon, lat, k):
    return ((lon - LON0) * KX * k, (LAT1 - lat) * k)


def zone_info():
    z = defaultdict(lambda: {'n': 0, 'states': [], 'sx': 0.0, 'sy': 0.0, 'w': 0.0})
    for s in ST:
        g = json.loads(s['geom']); polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        for p in polys:
            ring = p[0]; a = 0.0; cx = 0.0; cy = 0.0
            for i in range(len(ring) - 1):
                x0, y0 = ring[i][0], ring[i][1]; x1, y1 = ring[i + 1][0], ring[i + 1][1]
                c = x0 * y1 - x1 * y0; a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c
            if abs(a) < 1e-9:
                continue
            cx /= (3 * a); cy /= (3 * a); w = abs(a) / 2
            d = z[s['zona']]; d['sx'] += cx * w; d['sy'] += cy * w; d['w'] += w
        z[s['zona']]['states'].append(s['nombre'])
    return {k: {'states': v['states'], 'c': (v['sx'] / v['w'], v['sy'] / v['w'])} for k, v in z.items()}


def paths(k, fills, stroke='#f6f4ee', sw=1, only=None, default='#e4dfd2'):
    out = []
    for s in ST:
        if only and s['zona'] not in only:
            continue
        g = json.loads(s['geom']); polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        d = ''
        for p in polys:
            for ring in p:
                pts = [proj(x, y, k) for x, y in ring]
                d += 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'
        out.append(f'<path d="{d}" fill="{fills.get(s["zona"], default)}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"></path>')
    return ''.join(out)


if __name__ == '__main__':
    zi = zone_info()
    for k, v in zi.items():
        print(k, [round(c, 1) for c in v['c']], v['states'])
