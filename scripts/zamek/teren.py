# Siatka wysokości okolic Zamku: NMT (numeryczny model terenu) GUGiK co 1 m → public/data/zamek-teren.bin, siatka co 2 m w układzie gry.
# Uruchom: python3 scripts/zamek/teren.py [plik.tif]. Bez pliku pobiera wycinek z usługi WCS (ok. 3 MB). Wymaga Pillow i numpy. Źródło i warunki: docs/zamek/teren.md.
import json, math, os, re, struct, subprocess, sys, tempfile
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
cfg = open(os.path.join(ROOT, 'config/zamek.js')).read()
num = lambda k: float(re.search(k + r':\s*(-?[0-9.]+)', cfg)[1])
LAT, LON, ZERO = num('lat'), num('lon'), num('zero'); BB = [num(k) for k in ('south', 'west', 'north', 'east')]; KROK, ZAPAS = 2, 30
R = 6378137 * math.pi / 180; KX = R * math.cos(math.radians(LAT))
def p92(lat, lon):  # WGS84 → PUWG 1992 (EPSG:2180): wschód, północ
    a = 6378137.0; f = 1 / 298.257222101; e2 = 2 * f - f * f; k = 0.9993; la = np.radians(lat); dl = np.radians(lon - 19)
    N = a / np.sqrt(1 - e2 * np.sin(la) ** 2); t = np.tan(la) ** 2; ep = e2 / (1 - e2); c = ep * np.cos(la) ** 2; A = dl * np.cos(la)
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * la - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * np.sin(2 * la) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * np.sin(4 * la) - (35 * e2 ** 3 / 3072) * np.sin(6 * la))
    return k * N * (A + (1 - t + c) * A ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep) * A ** 5 / 120) + 500000, k * (M + N * np.tan(la) * (A * A / 2 + (5 - t + 9 * c + 4 * c * c) * A ** 4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * ep) * A ** 6 / 720)) - 5300000
x0 = math.floor(((BB[1] - LON) * KX - ZAPAS) / KROK) * KROK; x1 = math.ceil(((BB[3] - LON) * KX + ZAPAS) / KROK) * KROK; z0 = math.floor((-(BB[2] - LAT) * R - ZAPAS) / KROK) * KROK; z1 = math.ceil((-(BB[0] - LAT) * R + ZAPAS) / KROK) * KROK
X, Z = np.meshgrid(np.arange(x0, x1 + 1, KROK, dtype=float), np.arange(z0, z1 + 1, KROK, dtype=float)); E, N = p92(LAT - Z / R, LON + X / KX)
r = [math.floor(E.min()) - 4, math.floor(N.min()) - 4, math.ceil(E.max()) + 4, math.ceil(N.max()) + 4]
tif = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.mkdtemp(), 'nmt.tif')
if len(sys.argv) < 2:
    u = f'https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=DTM_PL-KRON86-NH_TIFF&CRS=EPSG:2180&BBOX={r[0]},{r[1]},{r[2]},{r[3]}&WIDTH={r[2]-r[0]}&HEIGHT={r[3]-r[1]}&FORMAT=image/tiff'
    subprocess.run(['curl', '-sf', '-m', '90', '-o', tif, u], check=True); 
G = np.asarray(Image.open(tif), dtype=float); assert G.shape == (r[3] - r[1], r[2] - r[0]) and G.min() > 60 and G.max() < 130, (G.shape, G.min(), G.max())
c, w = E - r[0] - 0.5, r[3] - N - 0.5; i, j = np.floor(c).astype(int), np.floor(w).astype(int); u, v = c - i, w - j
H = (G[j, i] * (1 - u) + G[j, i + 1] * u) * (1 - v) + (G[j + 1, i] * (1 - u) + G[j + 1, i + 1] * u) * v - ZERO
# Uskoki przy murach oporowych są węższe niż oczko siatki, więc na skos wychodziły z nich zęby. Łagodzimy tylko strome miejsca, reszta terenu zostaje co do centymetra.
def rozmyj(A, s):
    k = np.exp(-np.arange(-3 * math.ceil(s), 3 * math.ceil(s) + 1) ** 2 / (2 * s * s)); k /= k.sum(); m = len(k) // 2
    for os_ in (0, 1): A = np.apply_along_axis(lambda v: np.convolve(np.pad(v, m, 'edge'), k, 'valid'), os_, A)
    return A
def wygladz(H, prog=0.9, s=1.6):
    P = np.pad(H, 1, 'edge'); O = [P[1 + a:P.shape[0] - 1 + a, 1 + b:P.shape[1] - 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)]; roznica = np.max(O, 0) - np.min(O, 0)
    w = np.clip(rozmyj((roznica > prog * 2).astype(float), 1.2) * 2.2, 0, 1); return H * (1 - w) + rozmyj(H, s) * w
def stromo(H): return float((np.abs(np.diff(H, axis=0)) > 1.6).sum() + (np.abs(np.diff(H, axis=1)) > 1.6).sum())
SUROWE = H; przed = stromo(H)
H = wygladz(H, 0.9, 1.1)
print('strome krawędzie siatki', przed, '→', stromo(H), '| zmienione punkty', round(float((np.abs(H - SUROWE) > 0.05).mean()) * 100, 1), '%, największa zmiana', round(float(np.abs(H - SUROWE).max()), 2), 'm')
assert H.min() >= 0, H.min(); q = np.round(H * 100).astype('<u2'); out = os.path.join(ROOT, 'public/data/zamek-teren.bin')
with open(out, 'wb') as f: f.write(struct.pack('<6i', x0, z0, KROK, H.shape[1], H.shape[0], int(ZERO * 100))); f.write(q.tobytes())
print('siatka', H.shape[1], '×', H.shape[0], 'od', x0, z0, 'wysokości', round(H.min(), 2), '–', round(H.max(), 2), 'plik', os.path.getsize(out))
