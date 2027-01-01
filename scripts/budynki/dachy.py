#!/usr/bin/env python3
"""Połacie dachów z modeli LoD2 GUGiK przycięte do obrysów z OSM -> scripts/budynki/dachy-gugik.json.
Kolejność: node scripts/budynki/dachy.mjs <folder z plikami .gml>, potem python3 scripts/budynki/dachy.py <folder>. Wymaga shapely (BSD). Opis: docs/geoportal-wysokosci.md.
Wynik dla bryły: z = dawna wysokość, t = nowa wysokość ścian (cm), p = połacie [x, z, wysokość nad t ...], s = uskoki [x1, z1, x2, z2, góra1, góra2, dół1, dół2]; x i z liczone od pierwszego rogu bryły."""
import json, math, sys, os
import numpy as np
from shapely.geometry import Polygon, MultiPolygon, Point, LineString, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import make_valid, set_precision

F = sys.argv[1]; TU = os.path.dirname(os.path.abspath(__file__))
BRYLY = json.load(open(os.path.join(F, 'bryly.json'))); LOD = json.load(open(os.path.join(F, 'lod2.json')))
SKOS = 7  # stopnie: mniejsze nachylenie to dach płaski
wielokaty = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > 0.02] if not g.is_empty else []
dobry = lambda g: g if g.is_valid else make_valid(g)

POL = []
for b in LOD:
    for r in b['roof']:
        A = np.array(r[0], float); o = A.mean(0); q = A - o
        zew = dobry(Polygon(A[:, :2], [np.array(h)[:, :2] for h in r[1:] if len(h) > 2]))
        if zew.area < 0.3: continue
        k, *_ = np.linalg.lstsq(np.c_[q[:, 0], q[:, 1]], q[:, 2], rcond=None) if len(A) > 2 else ([0, 0],)
        if math.hypot(*k) > 5: continue  # prawie pionowa ścianka, nie dach
        POL.append((zew, k[0], k[1], o[2] - b['y0'] - k[0] * o[0] - k[1] * o[1]))
DRZEWO = STRtree([p[0] for p in POL])
kat = lambda p: math.degrees(math.atan(math.hypot(p[1], p[2])))

def wyciagnij(g, d):
    """Pas szerokości d na zewnątrz krawędzi wielokąta, prostopadle do każdej z nich."""
    out = []
    for w in wielokaty(g):
        c = list(w.exterior.coords); zn = 1 if w.exterior.is_ccw else -1
        for a, b in zip(c, c[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            if L < 0.05: continue
            n = ((b[1] - a[1]) / L * d * zn, -(b[0] - a[0]) / L * d * zn)
            out.append(Polygon([a, b, (b[0] + n[0], b[1] + n[1]), (a[0] + n[0], a[1] + n[1])]))
    return unary_union(out) if out else Polygon()

def polplaszczyzna(a, b, c, bb):
    """Część prostokąta bb, w której a*x + b*z + c > 0."""
    x0, z0, x1, z1 = bb; R = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]; o = []
    for i, p in enumerate(R):
        q = R[(i + 1) % 4]; fp, fq = a * p[0] + b * p[1] + c, a * q[0] + b * q[1] + c
        if fp >= 0: o.append(p)
        if (fp >= 0) != (fq >= 0): t = fp / (fp - fq); o.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return Polygon(o) if len(o) > 2 else Polygon()

def dach(b):
    P = Polygon(b['r'][0], b['r'][1:]); P = dobry(P)
    if P.area < 25: return 'mały'
    cz = []
    for i in DRZEWO.query(P):
        g = dobry(P.intersection(POL[i][0]))
        if g.area > 0.25: cz.append([unary_union(wielokaty(g)), POL[i]])
    if not cz: return 'brak w LoD2'
    cz.sort(key=lambda c: -c[0].area); wolne = P; zajete = []
    for c in cz:  # nakładające się połacie: wygrywa większa
        c[0] = dobry(c[0].intersection(wolne)); wolne = dobry(wolne.difference(c[0]))
    cz = [c for c in cz if c[0].area > 0.2]; pokryte = sum(c[0].area for c in cz)
    if pokryte < 0.75 * P.area: return 'pokrycie poniżej 75%'
    skos = sum(c[0].area for c in cz if kat(c[1]) > SKOS)
    if skos < max(18, 0.25 * P.area): return 'dach płaski'
    # Brzegi obrysu OSM poza obrysem LoD2 dostają przedłużoną połać z boku.
    for d in (0.5, 1.3):
        for c in cz:
            if wolne.area < 0.02: break
            g = dobry(wolne.intersection(wyciagnij(c[0], d)))
            if g.area > 0.005: c[0] = dobry(c[0].union(g.buffer(0.002, join_style='mitre')).intersection(P)); wolne = dobry(wolne.difference(c[0]))
    H = lambda p, x, z: p[1] * x + p[2] * z + p[3]
    nad = [c for c in cz]
    def wys(x, z):
        q = Point(x, z); k = min(nad, key=lambda c: c[0].distance(q)); return H(k[1], x, z)
    # Okap: poziom dachu przy ścianach od ulicy, a gdy ich nie ma, przy ścianach odsłoniętych.
    okap = {'s': [], 'y': [], 'b': []}; n = 0
    for r in b['r']:
        for i, p in enumerate(r):
            q = r[(i + 1) % len(r)]; L = math.hypot(q[0] - p[0], q[1] - p[1]); t = b['f'][n] if n < len(b['f']) else 'y'; n += 1
            if L < 1.2: continue
            m = ((q[1] - p[1]) / L * -0.35, (q[0] - p[0]) / L * 0.35)
            for k in range(int(L / 0.7) + 1):
                u = (k + 0.5) / (int(L / 0.7) + 1); okap[t].append(wys(p[0] + (q[0] - p[0]) * u + m[0], p[1] + (q[1] - p[1]) * u + m[1]))
    pr = okap['s'] if len(okap['s']) > 5 else okap['y'] if len(okap['y']) > 5 else okap['b']
    top = float(np.percentile(pr, 25)); stare = b['y1'] / 100; W = sorted((h, c[0].area) for c in cz for h in [H(c[1], *c[0].representative_point().coords[0])]); s = 0
    for h, a in W:
        s += a
        if s > 0.8 * pokryte: break
    if abs(stare - h) > 4.5: return f'wysokość inna niż w skanie ({stare:.1f} i {h:.1f} m)'
    if top < 3.2: return 'okap za nisko'
    ruch = 0
    if b.get('stala') or abs(top - stare) < 0.6:
        if abs(top - stare) > 1.6: return 'wysokość ze zdjęcia inna niż okap'
        ruch = stare - top; top = stare
    # Połacie nad poziomem okapu, reszta zostaje płaska.
    out = []; plaskie = [wolne] if wolne.area > 0.02 else []; bb = P.buffer(5).bounds
    for g, p in cz:
        a, bq, c = p[1], p[2], p[3] - top + ruch
        if kat(p) < 2.5: c = H(p, *g.representative_point().coords[0]) - top + ruch; a = bq = 0; c = 0 if abs(c) < 0.25 else c
        if a == 0 and bq == 0:
            if c <= 0: plaskie.append(g)
            else: out += [(w, 0, 0, c) for w in wielokaty(g)]
            continue
        n = polplaszczyzna(a, bq, c, bb); up = dobry(g.intersection(n)); out += [(w, a, bq, c) for w in wielokaty(up)]; plaskie.append(dobry(g.difference(n)))
    dol = dobry(unary_union([dobry(g.buffer(0.004, join_style='mitre')) for g in plaskie if not g.is_empty])) if plaskie else Polygon()
    dol = dobry(dol.difference(unary_union([o[0] for o in out]))); out += [(w, 0, 0, 0) for w in wielokaty(dol) if w.area > 0.03]
    if not any(math.hypot(o[1], o[2]) > 0.1 and o[0].area > 4 for o in out): return 'nic nie wystaje nad okap'
    # Siatka centymetrowa i wspólne wysokości we wspólnych rogach, żeby między połaciami nie było szpar.
    out = [(w, *o[1:]) for o in out for w in wielokaty(dobry(set_precision(o[0], 0.01).simplify(0.015)))]
    rogi = {}
    for i, o in enumerate(out):
        for r in [o[0].exterior, *o[0].interiors]:
            for x, z in r.coords[:-1]: rogi.setdefault((round(x * 100), round(z * 100)), []).append(max(0, o[1] * x + o[2] * z + o[3]))
    klucze = list(rogi); RT = STRtree([Point(k[0] / 100, k[1] / 100) for k in klucze])
    def h2(x, z, o):
        v = max(0, o[1] * x + o[2] * z + o[3]); l = [u for i in RT.query(Point(x, z).buffer(0.03)) for u in rogi[klucze[i]] if abs(u - v) < 0.15]; return sum(l) / len(l) if l else v
    x0, z0 = b['r'][0][0]; cm = lambda v: int(round(v * 100)); polacie = []; uskoki = []; T = STRtree([o[0] for o in out])
    for i, o in enumerate(out):
        zapis = []
        for nr, r in enumerate([o[0].exterior, *o[0].interiors]):
            c = list(r.coords)[:-1]; ccw = r.is_ccw; zapis.append([v for x, z in c for v in (cm(x - x0), cm(z - z0), cm(h2(x, z, o)))])
            zn = (1 if ccw else -1) * (-1 if nr else 1)
            for a, q in zip(c, c[1:] + c[:1]):
                L = math.hypot(q[0] - a[0], q[1] - a[1])
                if L < 0.03: continue
                nx, nz = (q[1] - a[1]) / L * zn, -(q[0] - a[0]) / L * zn; pas = LineString([a, q]).buffer(0.04); podz = {0.0, 1.0}; sas = [j for j in T.query(pas) if j != i]
                for j in sas:
                    for rr in [out[j][0].exterior, *out[j][0].interiors]:
                        for x, z in rr.coords[:-1]:
                            t = ((x - a[0]) * (q[0] - a[0]) + (z - a[1]) * (q[1] - a[1])) / L / L
                            if 0.01 < t < 0.99 and abs((x - a[0]) * nx + (z - a[1]) * nz) < 0.04: podz.add(t)
                podz = sorted(podz); lad = []
                for t0, t1 in zip(podz, podz[1:]):
                    if (t1 - t0) * L < 0.03: continue
                    tm = (t0 + t1) / 2; m = Point(a[0] + (q[0] - a[0]) * tm + nx * 0.05, a[1] + (q[1] - a[1]) * tm + nz * 0.05); s = next((j for j in sas if out[j][0].distance(m) < 0.012), None)
                    A = (a[0] + (q[0] - a[0]) * t0, a[1] + (q[1] - a[1]) * t0); B = (a[0] + (q[0] - a[0]) * t1, a[1] + (q[1] - a[1]) * t1); g = [h2(*A, o), h2(*B, o)]; d = [h2(*A, out[s]), h2(*B, out[s])] if s is not None else [0, 0]
                    e0, e1 = g[0] - d[0], g[1] - d[1]
                    if max(e0, e1) < 0.06: continue
                    if e0 < 0: k = e0 / (e0 - e1); A = (A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k); g[0] = d[0] = g[0] + (g[1] - g[0]) * k
                    elif e1 < 0: k = e0 / (e0 - e1); B = (A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k); g[1] = d[1] = g[0] + (g[1] - g[0]) * k
                    if lad:  # przedłużenie poprzedniego kawałka, jeśli góra i dół biegną dalej prosto
                        A0, B0, g0, d0 = lad[-1]; l0, l1 = math.dist(A0, B0), math.dist(A0, B); k = l0 / l1
                        if math.dist(B0, A) < 0.02 and abs(g0[0] + (g[1] - g0[0]) * k - g0[1]) + abs(g0[1] - g[0]) < 0.05 and abs(d0[0] + (d[1] - d0[0]) * k - d0[1]) + abs(d0[1] - d[0]) < 0.05: lad[-1] = (A0, B, [g0[0], g[1]], [d0[0], d[1]]); continue
                    lad.append((A, B, g, d))
                for A, B, g, d in lad:
                    if zn < 0: A, B, g, d = B, A, g[::-1], d[::-1]
                    uskoki.append([cm(A[0] - x0), cm(A[1] - z0), cm(B[0] - x0), cm(B[1] - z0), cm(g[0]), cm(g[1]), cm(d[0]), cm(d[1])])
        polacie.append(zapis)
    return {'z': b['y1'], 't': cm(top), 'p': polacie, 's': [v for u in uskoki for v in u]}

# `--nowe`: po poszerzeniu mapy liczy tylko budynki, których jeszcze nie ma w dachy-gugik.json, a stojące w głębi mapy (rdzen w bryly.json) zostawia.
NOWE = '--nowe' in sys.argv; RDZEN = json.load(open(os.path.join(F, 'rdzen.json'))) if NOWE else []
wynik, powody = (dict(json.load(open(os.path.join(TU, 'dachy-gugik.json')))['dachy']) if NOWE else {}), {}
for b in BRYLY:
    if b['id'] in wynik or b['id'] in RDZEN: continue
    if b.get('pomin'): powody.setdefault('pominięte: ' + b['pomin'][:40], []).append(b['id']); continue
    try: w = dach(b)
    except Exception as e: w = 'błąd przecinania połaci'  # GEOS potrafi się wywrócić na prawie równoległych krawędziach; budynek zostaje z płaskim dachem
    if isinstance(w, str): powody.setdefault(w.split(' (')[0], []).append(b['id'])
    else: wynik[b['id']] = w
tekst = '{"zrodlo":"Główny Urząd Geodezji i Kartografii, modele budynków 3D LoD2 (stan 2012, paczka z 2018), dane bezpłatne do dowolnego wykorzystania","jednostka":"cm","dachy":{\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in sorted(wynik.items())) + '}}\n'
open(os.path.join(TU, 'dachy-gugik.json'), 'w').write(tekst)
print(f'dachy {len(wynik)}, połacie {sum(len(w["p"]) for w in wynik.values())}, uskoki {sum(len(w["s"]) // 8 for w in wynik.values())}, {len(tekst) / 1e3:.0f} kB'); print({k: len(v) for k, v in powody.items()})
