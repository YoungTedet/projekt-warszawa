"""Pakuje zatwierdzone prace graffiti do atlasów: public/img/graffiti-mury.webp, graffiti-wlepki.webp i src/data/graffiti-atlas.js.
Użycie: python3 scripts/graffiti/atlas.py <folder z arkuszami .webp, lista.json, lista-2.json i lista-3.json>   (wymaga numpy, scipy, Pillow, rectpack)
Numery prac są takie jak na planszach pokazanych Tadeuszowi; wyrzucenie pracy = dopisanie numeru do BEZ."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from rectpack import newPacker
from wytnij import spis, prace

IN = sys.argv[1]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SERIE = [(1, ['tagi-1', 'tagi-2', 'tagi-3', 'tagi-4', 'throw-1', 'throw-2', 'throw-3', 'praca-wawa', 'praca-syrena', 'praca-jutro', 'praca-praga', 'praca-nocny', 'praca-pyza', 'praca-cisza', 'praca-oddychaj',
              'postac-golab', 'postac-syrena', 'postac-babcia', 'postac-paczek', 'postac-szczur', 'postac-tramwaj', 'milosc-1', 'milosc-2', 'pierdoly-1', 'pierdoly-2', 'pierdoly-3', 'polityka-1', 'polityka-2', 'polityka-3', 'polityka-4', 'szablon-1', 'szablon-2', 'vlepki-1']),
         (201, ['s2-chaos', 'w2-skate', 's2-dzieciaki', 's2-logo', 's2-parodie', 's2-tagi-1', 's2-tagi-2', 's2-bable-1', 's2-bable-2', 's2-wild', 's2-polityka-1', 's2-polityka-2']),
         (401, ['s3-legia-duza', 's3-legia-wild', 's3-legia-bable', 's3-legia-hasla', 's3-legia-tagi', 's3-legia-wlepki', 's3-legia-postacie', 's3-tagi-1', 's3-tagi-2', 's3-tagi-3', 's3-tagi-4', 's3-tagi-5', 's3-tagi-6',
                's3-potwory', 's3-ksero', 's3-parodie', 's3-zderzak', 's3-imiona', 's3-wawa', 's3-bable-1', 's3-bable-2', 's3-wild', 's3-szablony'])]
BEZ = {*range(1, 45), 50, *range(79, 95), *range(103, 115), 216, 233}
# Barwy farb prac jednokolorowych; te same numery ma src/data/graffiti-atlas.js (FARBY) i scripts/graffiti/rozmiesc.mjs.
FARBY = [[22, 22, 25], [38, 44, 110], [88, 40, 128], [168, 30, 34], [18, 104, 58], [96, 58, 34], [206, 208, 212], [240, 238, 228], [236, 198, 50], [232, 112, 160], [92, 178, 220], [236, 120, 40]]
# rodzaj arkusza → [nazwa w grze, dłuższy bok w atlasie w pikselach, atlas]
RODZAJ = {'duża praca': ['praca', 1040, 0], 'postać': ['postac', 640, 0], 'bąble': ['babel', 540, 0], 'wildstyle': ['praca', 860, 0], 'tagi': ['tag', 400, 2], 'miłość': ['wyznanie', 460, 0], 'pierdoły': ['napis', 460, 0],
          'polityka': ['haslo', 560, 2], 'szablon': ['szablon', 380, 2], 'wlepki': ['wlepka', 236, 1]}
BOK = [4096, 4096, 4096]; PLIK = ['graffiti-mury.webp', 'graffiti-wlepki.webp', 'graffiti-tagi.webp']; ODSTEP = 10  # trzeci atlas to samo krycie w odcieniach szarości, bo barwę farby dostaje każda kopia osobno


def recznie(w, seed):
    """Litery z generatora wyglądały jak z czcionki: każda dostaje własny przechył, wielkość i drżenie ręki, farba nierówne krycie i zacieki."""
    r = np.random.default_rng(seed); pad = 46; a = np.pad(np.asarray(w).astype(np.float32), ((pad, pad + 50), (pad, pad), (0, 0))); A = a[..., 3] / 255; H, W = A.shape
    ink = a[A > .6][:, :3].mean(0); lab, n = nd.label(A > .3); out = np.zeros_like(A); boxes = nd.find_objects(lab); med = np.median([b[0].stop - b[0].start for b in boxes if b[0].stop - b[0].start > 12] or [40])
    near = nd.distance_transform_edt(lab == 0, return_distances=False, return_indices=True); lab = lab[near[0], near[1]]  # miękki brzeg należy do najbliższej litery
    wave = r.uniform(0, 6.28)
    for i, b in enumerate(boxes):
        h, wd = b[0].stop - b[0].start, b[1].stop - b[1].start; cy, cx = (b[0].start + b[0].stop) / 2, (b[1].start + b[1].stop) / 2; big = h > med * .55
        t = np.deg2rad(r.normal(0, 4.2 if wd < h * 1.8 else 1.6)) if big else 0; k = np.clip(r.normal(1, .07), .86, 1.14) if big else 1; dy = r.normal(0, med * .045) + np.sin(cx / W * 7 + wave) * med * .05; dx = r.normal(0, med * .02)
        m = 14; y0, y1, x0, x1 = max(0, b[0].start - m), min(H, b[0].stop + m), max(0, b[1].start - m), min(W, b[1].stop + m); yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        u, v = (xx - cx - dx) / k, (yy - cy - dy) / k; sx, sy = u * np.cos(t) + v * np.sin(t) + cx, -u * np.sin(t) + v * np.cos(t) + cy; src = np.where(lab == i + 1, A, 0)
        out[y0:y1, x0:x1] = np.maximum(out[y0:y1, x0:x1], nd.map_coordinates(src, [sy, sx], order=1))
    noise = lambda s: (lambda q: q / (np.abs(q).max() + 1e-6))(nd.gaussian_filter(r.normal(size=(H, W)), s))
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); out = nd.map_coordinates(out, [yy + noise(9) * 4.2 + noise(3) * 1.1, xx + noise(9) * 4.2 + noise(3) * 1.1], order=1)
    solid = out > .6; ys, xs = np.where(solid & ~np.roll(solid, -2, 0)); drip = np.zeros_like(out)  # dolne krawędzie kresek
    for q in r.choice(len(ys), min(len(ys), int(r.integers(4, 10))), replace=False) if len(ys) else ():
        L = int(r.gamma(2, 13)) + 8; wd = r.uniform(1.1, 2.1); x = xs[q]
        for s in range(L):
            y = ys[q] + s
            if y >= H - 3: break
            hw = wd * (1 - .45 * s / L) + (1.0 if s > L - 5 else 0); x0, x1 = max(0, int(x - 5)), min(W, int(x + 6)); drip[y, x0:x1] = np.maximum(drip[y, x0:x1], np.clip(hw - np.abs(np.arange(x0, x1) - x) + .5, 0, 1))
    mist = nd.gaussian_filter(out, 7) * .2 * np.clip(.55 + noise(2) * 1.3, 0, 1.3)  # mgiełka farby wokół kreski
    al = np.clip(np.maximum(np.maximum(out * np.clip(.94 + noise(14) * .16 + noise(1.2) * .1, 0, 1), drip * .92), mist), 0, 1); al[al < .02] = 0
    ys, xs = np.where(al > .05); C = np.broadcast_to(ink, (H, W, 3)); return Image.fromarray(np.dstack([C, al * 255]).astype(np.uint8), 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def rozlej(im):
    """Barwa pod przezroczystym tłem z najbliższej farby, żeby mniejsze mipmapy nie dostały ciemnej obwódki."""
    a = np.asarray(im).copy(); m = a[..., 3] > 100; ix = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); c = a[ix[0], ix[1], :3]; a[..., :3] = np.where(m[..., None], a[..., :3], c); return a


L = spis(IN); W = []
for n, ids in SERIE:
    for id in ids:
        if id not in L: continue
        got = prace(L[id], IN) if any(i not in BEZ for i in range(n, n + 12)) or n > 200 else [None] * (8 if 'tagi' in id else 4)
        for w in got:
            if n not in BEZ:
                name, big, at = RODZAJ[L[id]['rodzaj']]; w = recznie(w, n) if name == 'haslo' else w; k = min(1, big / max(w.size)); W.append((n, name, at, w.resize((max(1, round(w.width * k)), max(1, round(w.height * k))), Image.LANCZOS)))
            n += 1
    print(n - 1, end=' ')
spec = {}; WYS = []
for at in (0, 1, 2):
    size = [(i, w) for i, (_, _, q, w) in enumerate(W) if q == at]
    for wys in range(512, BOK[at] + 1, 256):  # najniższy atlas, w którym wszystko się mieści
        p = newPacker(rotation=False); p.add_bin(BOK[at], wys)
        for i, w in size: p.add_rect(w.width + ODSTEP, w.height + ODSTEP, i)
        p.pack()
        if len(p.rect_list()) == len(size): break
    A = np.zeros((BOK[at], BOK[at], 4), np.uint8); rects = p.rect_list(); need = len(size); used = sum(r[3] * r[4] for r in rects) / BOK[at] / wys
    if len(rects) != need: sys.exit(f'{PLIK[at]}: mieści się {len(rects)} z {need}, zmniejsz rozmiary w RODZAJ')
    for _, x, y, w, h, i in rects:
        n, name, _, im = W[i]; x += ODSTEP // 2; y += ODSTEP // 2; a = np.asarray(im); al = a[..., 3] / 255.; A[y:y + im.height, x:x + im.width] = rozlej(im)
        spec[n] = [name, at, x, y, im.width, im.height, round(float(al.mean()), 2), round(float((a[..., :3].mean(2) * al).sum() / al.sum() / 255), 2)]
        if at == 2: ink = (a[..., :3] * al[..., None]).sum((0, 1)) / al.sum(); spec[n].append(int(np.argmin(((np.array(FARBY) - ink) ** 2).sum(1))))
    A = A[:-(-(max(r[2] + r[4] for r in rects)) // 64) * 64]; WYS.append(A.shape[0])  # puste dno atlasu nie zajmuje pamięci karty
    (Image.fromarray(A[..., 3], 'L').convert('RGB') if at == 2 else Image.fromarray(A, 'RGBA')).save(os.path.join(ROOT, 'public', 'img', PLIK[at]), quality=86, method=6, exact=True); print(PLIK[at], need, 'prac, zajęte', round(used, 2), os.path.getsize(os.path.join(ROOT, 'public', 'img', PLIK[at])) // 1024, 'KB')
js = ',\n'.join('  ' + ', '.join(f"{n}: {str(spec[n])}" for n in g) for g in [sorted(spec)[i:i + 5] for i in range(0, len(spec), 5)])
open(os.path.join(ROOT, 'src', 'data', 'graffiti-atlas.js'), 'w').write("// Plik generowany przez scripts/graffiti/atlas.py. Numer pracy z plansz → [rodzaj, atlas (0 mury, 1 wlepki, 2 jednym kolorem), x, y, szerokość, wysokość w pikselach, krycie, jasność farby, w atlasie 2 numer jej barwy z FARBY]; ATLAS: plik, szerokość, wysokość.\n"
    f"export const ATLAS = {[[f, b, h] for f, b, h in zip(PLIK, BOK, WYS)]};\nexport const FARBY = {FARBY};\nexport const PRACE = {{\n{js},\n}};\n")
