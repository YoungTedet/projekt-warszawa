#!/usr/bin/env python3
"""Drzewa z modeli 3D GUGiK (CityGML LoD1) → scripts/drzewa/drzewa-gugik.json.
Użycie: python3 -I scripts/drzewa/gugik.py <folder z plikami .gml>. Opis i licencja: drzewa-gugik.md"""
import glob, json, os, re, sys
from math import atan, cos, pi, radians, sin, sqrt, tan
S, W, N, E, LAT0, LON0 = 52.2251, 20.99403, 52.2379, 21.01597, 52.2318, 21.0060  # config/area.js: bbox i origin
R = 6378137.0; KX = R * pi / 180 * cos(radians(LAT0)); KZ = R * pi / 180

def tm(la, lo):  # WGS84 → EPSG:2180, zwraca (wschód, północ)
    f = 1 / 298.257222101; e2 = f * (2 - f); ep = e2 / (1 - e2); k = .9993; p = radians(la); n = R / sqrt(1 - e2 * sin(p) ** 2); t = tan(p) ** 2; c = ep * cos(p) ** 2; a = radians(lo - 19) * cos(p)
    m = R * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * sin(4 * p) - 35 * e2 ** 3 / 3072 * sin(6 * p))
    return 5e5 + k * n * (a + (1 - t + c) * a ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep) * a ** 5 / 120), -5.3e6 + k * (m + n * tan(p) * (a * a / 2 + (5 - t + 9 * c + 4 * c * c) * a ** 4 / 24))

def geo(e, n):  # odwrotność metodą Newtona
    la, lo = LAT0, LON0
    for _ in range(6):
        x, y = tm(la, lo); d = 1e-5; xa, ya = tm(la + d, lo); xo, yo = tm(la, lo + d); a, b, c, g = (xa - x) / d, (xo - x) / d, (ya - y) / d, (yo - y) / d; q = a * g - b * c; dx, dy = e - x, n - y
        la += (dx * g - b * dy) / q; lo += (a * dy - c * dx) / q
    return la, lo

T, daty, wszystkie = {}, {}, 0
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.gml'))):
    for o in open(f, encoding='utf8').read().split('<core:cityObjectMember>')[1:]:
        wszystkie += 1; h = float(re.search(r'<veg:height[^>]*>([\d.]+)', o)[1]); d = re.search(r'aktZrodla">\s*<gen:value>([^<]+)', o)[1]; g = float(re.search(r'h_nmt">\s*<gen:value>([\d.]+)', o)[1])
        p = list(map(float, re.search(r'<gml:posList>([^<]+)', o)[1].split()))[:-3]; la, lo = geo(sum(p[0::3]) / (len(p) / 3), sum(p[1::3]) / (len(p) / 3))
        if S < la < N and W < lo < E: k = (round((lo - LON0) * KX, 1), round(-(la - LAT0) * KZ, 1)); T[k] = (round(h, 1), round(g, 1)); daty[d] = daty.get(d, 0) + 1
L = [[*k, *v] for k, v in sorted(T.items())]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'drzewa-gugik.json')
open(out, 'w').write('{"zrodlo":"GUGiK, modele 3D drzew LoD1 2023, CC BY 4.0","pola":["x","z","wysokosc_m","teren_m_npm"],\n"drzewa":[\n' + ',\n'.join(json.dumps(t, separators=(',', ':')) for t in L) + '\n]}\n')
print('w plikach', wszystkie, 'w bboxie', len(L), 'daty', daty)
