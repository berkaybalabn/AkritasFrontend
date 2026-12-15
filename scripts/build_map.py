"""İlçe sınırlarından `src/components/map/geoData.ts` üretir.

Veri: © OpenStreetMap contributors (ODbL). Harita bileşeni bu atfı gösterir.

Kullanım:
  1) Overpass'tan ilçe sınırlarını indir (kendi User-Agent'ınla):
       [out:json][timeout:90];
       area["name"="İstanbul"]["admin_level"="4"]->.a;
       relation(area.a)["boundary"="administrative"]["admin_level"="6"]
         ["name"~"^(Fatih|Bakırköy|Beyoğlu|Şişli|Beşiktaş|Üsküdar|Kadıköy|Zeytinburnu)$"];
       out geom;
  2) pip install shapely
  3) python scripts/build_map.py ov.json src/components/map/geoData.ts

Bakırköy, oyun kurallarına göre Zeytinburnu'nu da kapsar (iki ilçe birleştirilir).
"""
import json
import math
import sys

import shapely
from shapely.geometry import LineString
from shapely.ops import polygonize, unary_union, polylabel

CODES = {
    'Fatih': 'fatih', 'Bakırköy': 'bakirkoy', 'Zeytinburnu': 'bakirkoy', 'Beyoğlu': 'beyoglu',
    'Şişli': 'sisli', 'Beşiktaş': 'besiktas', 'Üsküdar': 'uskudar', 'Kadıköy': 'kadikoy',
}
WIDTH = 640
SIMPLIFY_DEG = 0.00045  # ~40 m
PAD_DEG = 0.012


def load(path):
    names, geoms = [], []
    for e in json.load(open(path))['elements']:
        lines = [
            LineString([(p['lon'], p['lat']) for p in m['geometry']])
            for m in e['members']
            if m['type'] == 'way' and m['role'] == 'outer' and m.get('geometry')
        ]
        rings = list(polygonize(unary_union(lines)))
        names.append(e['tags']['name'])
        geoms.append(unary_union(rings))
    return names, geoms


def main(src, dst):
    names, geoms = load(src)
    geoms = list(shapely.coverage_simplify(geoms, SIMPLIFY_DEG))  # ortak kenarlar bozulmadan sadeleşir
    merged = {}
    for name, g in zip(names, geoms):
        code = CODES[name]
        merged[code] = unary_union([merged[code], g]) if code in merged else g

    minx, miny, maxx, maxy = unary_union(list(merged.values())).bounds
    minx, miny, maxx, maxy = minx - PAD_DEG, miny - PAD_DEG, maxx + PAD_DEG, maxy + PAD_DEG
    kx = math.cos(math.radians((miny + maxy) / 2))
    scale = WIDTH / ((maxx - minx) * kx)
    height = round((maxy - miny) * scale)

    def xy(lon, lat):
        return (round((lon - minx) * kx * scale, 1), round((maxy - lat) * scale, 1))

    out = {}
    for code, g in merged.items():
        parts = list(g.geoms) if hasattr(g, 'geoms') else [g]
        d = ''
        for p in parts:
            pts = [xy(*c) for c in p.exterior.coords[:-1]]
            d += 'M' + 'L'.join(f'{x} {y}' for x, y in pts) + 'Z'
        biggest = max(parts, key=lambda p: p.area)
        c = polylabel(biggest, tolerance=0.0005)
        out[code] = {'d': d, 'label': list(xy(c.x, c.y))}

    ts = [
        '// Otomatik üretildi: scripts/build_map.py. Veri: © OpenStreetMap contributors (ODbL).',
        "import type { DistrictCode } from '@/types/api'",
        '',
        f'export const MAP_VIEW = {{ width: {WIDTH}, height: {height} }}',
        '',
        'export const DISTRICT_GEO: Record<DistrictCode, { d: string; label: [number, number] }> = '
        + json.dumps(out, ensure_ascii=False, indent=2).replace('"d"', 'd').replace('"label"', 'label') + '',
        '',
    ]
    open(dst, 'w').write('\n'.join(ts))
    print('view', WIDTH, height, 'bytes', sum(len(v['d']) for v in out.values()))


if __name__ == '__main__':
    main(*sys.argv[1:3])
