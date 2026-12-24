"""Buduje atlas grafik: czyta spis.json i wycinki PNG, pisze public/img/{grafiki,towary}-{y,c}.webp i src/data/grafiki.js (z szablonu grafiki-dane.js).
Grupy z "atlas": 2 (wnętrza lokali) trafiają do drugiego pliku, który gra wczytuje po starcie.
Użycie: python3 scripts/grafiki/atlas.py [sucho]    (sucho = sam układ, bez zapisu)
Wycinki leżą poza gitem w robocze/grafiki/ciecie; inny katalog podaje zmienna GRAFIKI. Opis: docs/grafiki.md."""
import sys, json, os, shutil, re, subprocess, numpy as np
from pathlib import Path
from PIL import Image, ImageFilter
G = Path(__file__).resolve().parent; R = G.parents[1]; OBR = Path(os.environ.get('GRAFIKI', R / 'robocze/grafiki')); PAD = 8
SP = json.loads((G / 'spis.json').read_text())
ATLASY = {1: ('grafiki', 4096, 8192, 0.835), 2: ('towary', 4096, 2048, 1.0)}  # plik, szerokość, wysokość, największa skala (większa w pierwszym przekroczy 5 MB)
def pack(items, W, H):  # maxrects, najlepszy krótki bok
    free = [(0, 0, W, H)]; out = {}
    for n, w, h in sorted(items, key=lambda t: -max(t[1], t[2]) * 1000 - t[1] * t[2] / 1e4):
        best = None
        for (x, y, a, b) in free:
            if w <= a and h <= b:
                k = (min(a - w, b - h), max(a - w, b - h))
                if best is None or k < best[0]: best = (k, x, y)
        if best is None: return None
        _, x, y = best; out[n] = (x, y, w, h); nf = []
        for (a, b, c, d) in free:
            if x >= a + c or x + w <= a or y >= b + d or y + h <= b: nf.append((a, b, c, d)); continue
            if x > a: nf.append((a, b, x - a, d))
            if x + w < a + c: nf.append((x + w, b, a + c - x - w, d))
            if y > b: nf.append((a, b, c, y - b))
            if y + h < b + d: nf.append((a, y + h, c, b + d - y - h))
        nf = list(dict.fromkeys(nf)); free = [r for r in nf if not any(q != r and q[0] <= r[0] and q[1] <= r[1] and q[0] + q[2] >= r[0] + r[2] and q[1] + q[3] >= r[1] + r[3] for q in nf)]
    return out
def layout(k, SP, W, H):
    e = lambda v: int(round(v * k / 2)) * 2; it = []; info = {}
    for g, v in SP.items():
        n = len(v['lista'])
        if 'kol' in v:
            if not n: continue
            w, h = map(e, v['pole']); c = min(v['kol'], n); info[g] = (w, h, c); it.append((g, c * (w + PAD), -(-n // c) * (h + PAD)))
        else: it += [((g, r[0]), e(r[2][0]) + PAD, e(r[2][1]) + PAD) for r in v['lista']]
    r = pack(it, W, H); return r and (r, info)
p = PAD // 2; C = {}; GR = {}; NR = {}; missing = [q[1] for v in SP.values() for q in v['lista'] if not (OBR / 'ciecie' / (q[1] + '.png')).exists()]
for nr, (plik, W, H, k) in ATLASY.items():
    S = {g: v for g, v in SP.items() if v.get('atlas', 1) == nr}; NR[nr] = S
    while not (L := layout(k, S, W, H)): k -= 0.005
    r, info = L
    for g, v in S.items():
        if g in info:
            w, h, c = info[g]; x, y = r[g][:2]; GR[g] = dict(x=x + p, y=y + p, w=w, h=h, dx=w + PAD, dy=h + PAD, cols=c, n=len(v['lista']))
            for i, q in enumerate(v['lista']): C[q[0]] = (x + p + (i % c) * (w + PAD), y + p + i // c * (h + PAD), w, h)
        elif 'kol' in v: GR[g] = dict(x=0, y=0, w=1, h=1, dx=1, dy=1, cols=1, n=0)
        else:
            for q in v['lista']: x, y, w, h = r[(g, q[0])]; C[q[0]] = (x + p, y + p, w - PAD, h - PAD)
    pola = [C[q[0]] for v in S.values() for q in v['lista']]; print(plik, 'skala', round(k, 3), '| wolne pole', round(100 - 100 * sum((c[2] + PAD) * (c[3] + PAD) for c in pola) / W / H), '% |', {g: len(v['lista']) for g, v in S.items()})
names = [q[0] for v in SP.values() for q in v['lista']]; assert len(names) == len(set(names)), 'powtórzona nazwa: ' + str([n for n in names if names.count(n) > 1])
assert not missing, 'brak plików: ' + str(missing)
if 'sucho' in sys.argv: sys.exit()
T = OBR / 'gotowe'; T.mkdir(exist_ok=True); O = R / 'public/img'; O.mkdir(exist_ok=True)
for nr, (plik, W, H, _) in ATLASY.items():
    A = np.full((H, W, 3), 110, np.uint8)
    for v in NR[nr].values():
        for q in v['lista']:
            n, f = q[:2]; x, y, w, h = C[n]; im = Image.open(OBR / 'ciecie' / f'{f}.png').convert('RGB'); a, b = im.size; t = w / h
            if a / b > t: c = int(b * t); im = im.crop(((a - c) // 2, 0, (a - c) // 2 + c, b))
            else: c = int(a / t); im = im.crop((0, (b - c) // 2, a, (b - c) // 2 + c))
            im = im.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.7, 45, 1)); A[y - p:y + h + p, x - p:x + w + p] = np.pad(np.asarray(im), ((p, p), (p, p), (0, 0)), 'edge')
    a = A.astype(np.float32); Y = a @ [0.299, 0.587, 0.114]; half = lambda v: v.reshape(H // 2, 2, W // 2, 2).mean((1, 3)); q8 = lambda v: np.clip(np.round(v), 0, 255).astype(np.uint8)
    Cb, Cr = half(128 + (a[..., 2] - Y) * 0.564334), half(128 + (a[..., 0] - Y) * 0.713267)
    Image.fromarray(q8(Y)).convert('RGB').save(T / f'{plik}-y.webp', quality=84, method=6); Image.fromarray(q8(np.vstack([Cb, Cr]))).convert('RGB').save(T / f'{plik}-c.webp', quality=78, method=6)
    Image.fromarray(A).resize((W // 2, H // 2), Image.LANCZOS).save(OBR / f'atlas-podglad-{plik}.png')
ls = lambda l: '[' + ', '.join(f"'{n}'" for n in l) + ']'; head, tail = (G / 'grafiki-dane.js').read_text().split('//CELLS\n')
body = ''.join(f'export const ATLAS{"" if nr == 1 else nr} = {{ w: {a[1]}, h: {a[2]} }};\n' for nr, a in ATLASY.items()) + ''.join(f'export const {g} = {ls([q[0] for q in v["lista"]])};\n' for g, v in SP.items()) + '// Równe siatki pól: shader liczy położenie zdjęcia z numeru.\nexport const GRID = {\n' + ''.join(f'  {g}: {{ ' + ', '.join(f'{a}: {b}' for a, b in v.items()) + ' },\n' for g, v in GR.items()) + '};\nexport const CELLS = {\n' + ''.join('  ' + ', '.join(f'{q[0]}: [{", ".join(map(str, C[q[0]]))}]' for q in v['lista']) + ',\n' for v in NR[1].values() if v['lista']) + '};\n'
D = T / 'grafiki.js'; D.write_text(head + body + tail); subprocess.run(['node', '--check', str(D)], check=True)
def put(src, dst): tmp = dst.with_name('.' + dst.name + '.nowy'); shutil.copyfile(src, tmp); os.replace(tmp, dst)  # najpierw plik obok, potem podmiana nazwy
for f in [f'{a[0]}-{b}.webp' for a in ATLASY.values() for b in 'yc']: put(T / f, O / f)
put(D, R / 'src/data/grafiki.js'); print({f.name: round(f.stat().st_size / 1e6, 2) for f in O.glob('*.webp')})
