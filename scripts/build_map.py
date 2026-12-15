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
  3) Arka plan için komşu ilçeleri indir (aynı sorgu, ad listesi: Arnavutköy|Ataşehir|Avcılar|Bahçelievler|Bayrampaşa|
     Bağcılar|Başakşehir|Beykoz|Esenler|Eyüpsultan|Gaziosmanpaşa|Güngören|Kâğıthane|Küçükçekmece|Maltepe|Sarıyer|
     Sultangazi|Çekmeköy|Ümraniye)
  4) python scripts/build_map.py ov.json neighbors.json src/components/map/geoData.ts

Bakırköy, oyun kurallarına göre Zeytinburnu'nu da kapsar (iki ilçe birleştirilir).
"""
import json
import math
import random
import sys

import shapely
from shapely.geometry import LineString, Point, box
from shapely.ops import polygonize, unary_union, polylabel

CODES = {
    'Fatih': 'fatih', 'Bakırköy': 'bakirkoy', 'Zeytinburnu': 'bakirkoy', 'Beyoğlu': 'beyoglu',
    'Şişli': 'sisli', 'Beşiktaş': 'besiktas', 'Üsküdar': 'uskudar', 'Kadıköy': 'kadikoy',
}
WIDTH = 640
SIMPLIFY_DEG = 0.00045  # ~40 m
PAD_LON = 0.022
PAD_LAT = 0.03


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


# Komşu ilçelerin görünümü: (bina yoğunluğu, ağaç yoğunluğu) — sembolik, "şehirleşme" ve "orman" hissi için
LOOK = {
    'Bağcılar': (1.0, 0), 'Bahçelievler': (1.0, 0), 'Güngören': (1.0, 0), 'Esenler': (1.0, 0), 'Bayrampaşa': (1.0, 0),
    'Gaziosmanpaşa': (0.9, 0.1), 'Küçükçekmece': (0.8, 0.1), 'Avcılar': (0.9, 0), 'Kâğıthane': (0.9, 0.1),
    'Ataşehir': (1.0, 0), 'Ümraniye': (0.9, 0.1), 'Maltepe': (0.8, 0.1), 'Başakşehir': (0.5, 0.3),
    'Sultangazi': (0.6, 0.3), 'Eyüpsultan': (0.4, 0.8), 'Sarıyer': (0.35, 1.0), 'Beykoz': (0.2, 1.0),
    'Çekmeköy': (0.3, 0.9), 'Arnavutköy': (0.15, 0.8),
}

# (ad, enlem, boylam) — sembolik tepe ve su öğeleri
HILLS = [('Yuşa Tepesi', 41.1130, 29.0890), (None, 41.105, 28.925), (None, 41.118, 28.945), (None, 41.075, 29.120), (None, 41.125, 29.015)]
RIVERS = [
    ('Kâğıthane Deresi', [(41.128, 28.998), (41.105, 28.985), (41.085, 28.972), (41.066, 28.962), (41.050, 28.952)]),
    ('Alibeyköy Deresi', [(41.108, 28.905), (41.090, 28.912), (41.072, 28.930), (41.056, 28.944)]),
    ('Göksu', [(41.070, 29.125), (41.078, 29.100), (41.083, 29.082), (41.0845, 29.066)]),
]
LAKE = [(40.985, 28.736), (40.999, 28.744), (41.004, 28.768), (40.996, 28.790), (40.985, 28.778), (40.980, 28.755)]


def main(src, neighbors_src, dst):
    names, geoms = load(src)
    nb_names, nb_geoms = load(neighbors_src)
    all_geoms = list(shapely.coverage_simplify(geoms + nb_geoms, SIMPLIFY_DEG))  # ortak kenarlar bozulmadan sadeleşir
    geoms, nb_geoms = all_geoms[: len(geoms)], all_geoms[len(geoms):]

    merged = {}
    for name, g in zip(names, geoms):
        code = CODES[name]
        merged[code] = unary_union([merged[code], g]) if code in merged else g

    minx, miny, maxx, maxy = unary_union(list(merged.values())).bounds
    minx, miny, maxx, maxy = minx - PAD_LON, miny - PAD_LAT, maxx + PAD_LON, maxy + PAD_LAT
    kx = math.cos(math.radians((miny + maxy) / 2))
    scale = WIDTH / ((maxx - minx) * kx)
    height = round((maxy - miny) * scale)
    window = box(minx, miny, maxx, maxy)

    def xy(lon, lat):
        return (round((lon - minx) * kx * scale, 1), round((maxy - lat) * scale, 1))

    def parts_of(g):
        if g.is_empty:
            return []
        return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon']

    def to_path(g):
        d = ''
        for p in parts_of(g):
            d += 'M' + 'L'.join(f'{x} {y}' for x, y in (xy(*c) for c in p.exterior.coords[:-1])) + 'Z'
        return d

    def label_of(g):
        ps = parts_of(g)
        c = polylabel(max(ps, key=lambda p: p.area), tolerance=0.0005)
        return list(xy(c.x, c.y))

    out = {code: {'d': to_path(g), 'label': label_of(g)} for code, g in merged.items()}
    game_union = unary_union(list(merged.values()))

    # --- arka plan: komşu ilçeler
    rng = random.Random(7)
    land, houses, trees = [], [], []
    for name, g in zip(nb_names, nb_geoms):
        clipped = g.intersection(window)
        if clipped.is_empty or clipped.area < 1e-6:
            continue
        label = label_of(clipped) if clipped.area > 6e-5 else None
        land.append({'name': name, 'd': to_path(clipped), 'label': label})
        urban, forest = LOOK.get(name, (0.5, 0.3))
        minx_, miny_, maxx_, maxy_ = clipped.bounds
        target_h, target_t = int(clipped.area * 1e4 * 5.2 * urban), int(clipped.area * 1e4 * 3.2 * forest)
        for kind, count in (('h', target_h), ('t', target_t)):
            placed, tries = 0, 0
            while placed < count and tries < count * 40:
                tries += 1
                pt = Point(rng.uniform(minx_, maxx_), rng.uniform(miny_, maxy_))
                if not clipped.buffer(-0.0015).contains(pt):
                    continue
                x, y = xy(pt.x, pt.y)
                if label and math.hypot(x - label[0], y - label[1]) < 26:
                    continue
                if kind == 'h':
                    houses.append(f'M{x} {y}h4.4v-3.4l-2.2-2l-2.2 2z')
                else:
                    trees.append(f'M{x} {y}l-3 6h6z')
                placed += 1

    hills = []
    for name, lat, lon in HILLS:
        if window.contains(Point(lon, lat)) and not game_union.contains(Point(lon, lat)):
            hills.append({'name': name, 'x': xy(lon, lat)[0], 'y': xy(lon, lat)[1]})

    rivers = []
    for name, pts in RIVERS:
        proj = [xy(lon, lat) for lat, lon in pts if window.contains(Point(lon, lat))]
        if len(proj) < 2:
            continue
        d = 'M' + proj[0][0].__str__() + ' ' + str(proj[0][1])
        for (x0, y0), (x1, y1) in zip(proj, proj[1:]):  # yumuşak kıvrımlar
            d += f'Q{(x0 + x1) / 2 + (y1 - y0) * 0.12:.1f} {(y0 + y1) / 2 - (x1 - x0) * 0.12:.1f} {x1} {y1}'
        mid = proj[len(proj) // 2]
        rivers.append({'name': name, 'd': d, 'label': list(mid)})

    lake_pts = [xy(lon, lat) for lat, lon in LAKE]
    lake = 'M' + 'L'.join(f'{x} {y}' for x, y in lake_pts) + 'Z' if any(window.contains(Point(lon, lat)) for lat, lon in LAKE) else ''

    seas = [
        {'text': 'Marmara Denizi', 'at': list(xy(28.90, 40.945))},
        {'text': '↑ Karadeniz', 'at': list(xy(29.058, maxy - 0.006))},
    ]

    bg = {
        'land': land, 'houses': ' '.join(houses), 'trees': ' '.join(trees), 'hills': hills,
        'rivers': rivers, 'lake': lake, 'seas': seas,
    }

    def js(obj):
        return json.dumps(obj, ensure_ascii=False, indent=1)

    ts = [
        '// Otomatik üretildi: scripts/build_map.py. Veri: © OpenStreetMap contributors (ODbL).',
        "import type { DistrictCode } from '@/types/api'",
        '',
        f'export const MAP_VIEW = {{ width: {WIDTH}, height: {height} }}',
        '',
        'export const DISTRICT_GEO: Record<DistrictCode, { d: string; label: [number, number] }> = ' + js(out),
        '',
        'export interface MapBackground {',
        '  land: { name: string; d: string; label: [number, number] | null }[]',
        '  houses: string',
        '  trees: string',
        '  hills: { name: string | null; x: number; y: number }[]',
        '  rivers: { name: string; d: string; label: [number, number] }[]',
        '  lake: string',
        '  seas: { text: string; at: [number, number] }[]',
        '}',
        'export const BACKGROUND: MapBackground = ' + js(bg),
        '',
    ]
    open(dst, 'w').write('\n'.join(ts))
    print('view', WIDTH, height, 'districts bytes', sum(len(v['d']) for v in out.values()), 'houses', len(houses), 'trees', len(trees), 'land', len(land), 'hills', len(hills), 'rivers', len(rivers))


if __name__ == '__main__':
    main(*sys.argv[1:4])
