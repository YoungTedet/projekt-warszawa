#!/usr/bin/env python3
"""Atlas liści bliskich drzew: public/tex/liscie.webp (4 × 2 pola po 1024 px) i pojedyncze liście public/tex/listek.webp (8 pól po 128 px).

Użycie: python3 -I scripts/drzewa/liscie.py <liscie-3.webp> <folder z ash.png aspen.png oak.png pine.png> <folder wyjściowy>
  liscie-3.webp: poprzedni atlas z trzema polami ze zdjęć ambientCG (CC0): git show fb472c9:public/tex/liscie.webp
  png: gałązki z EZ-Tree (Daniel Greenheck, MIT), src/app/public/textures/leaves
Kanały: R jasność liścia, G los liścia (odcień), B pochylenie (0,5 = płasko), A przezroczystość. Średnia jasność i pokrycie pól
są jak w atlasie rysowanym (flowers-atlas.js), więc przejście w dalszy model nie skacze.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ni

BASE, SRC, OUT = sys.argv[1:4]
N = 1024
rng = np.random.default_rng(12)
rr = lambda a, b: float(a + (b - a) * rng.random())

# Pola nowe: nazwa, pokrycie i średnia jasność z atlasu rysowanego
GOAL = {'dab': (0.44, 0.612), 'jesion': (0.34, 0.575), 'okragly': (0.37, 0.603), 'kasztan': (0.47, 0.618), 'swierk': (0.26, 0.60)}


def load(name):
    im = Image.open(f'{SRC}/{name}.png').convert('RGBA')
    p = np.asarray(im).astype(np.float32) / 255
    a = p[..., 3]
    c = p[..., :3]
    lum = (c ** 2.2) @ np.array([0.3, 0.6, 0.1], np.float32)
    lum = lum ** (1 / 2.2)
    return lum, c, a


def parts(lum, a, step):
    """Dzieli gałązkę na liście: zlewiska jasności wokół lokalnych maksimów."""
    m = a > 0.5
    dist = np.minimum(ni.distance_transform_edt(m), step * 0.5) / (step * 0.5)
    s = ni.gaussian_filter(lum * m, step * 0.16) * 0.8 + 0.6 * ni.gaussian_filter(dist, step * 0.10)
    top = (s == ni.maximum_filter(s, size=int(step * 0.72))) & m
    ys, xs = np.nonzero(top)
    # przydział jak w superpikselach: najbliższy środek w odległości i jasności
    soft = ni.gaussian_filter(lum, 2.0)
    best, lab, R = np.full(lum.shape, 1e9, np.float32), np.zeros(lum.shape, np.int32), int(step * 1.3)
    for i, (cy, cx) in enumerate(zip(ys, xs)):
        o = (slice(max(0, cy - R), cy + R), slice(max(0, cx - R), cx + R))
        yy, xx = np.ogrid[o[0].start:min(N, cy + R), o[1].start:min(N, cx + R)]
        d = ((yy - cy) ** 2 + (xx - cx) ** 2) / (step * 0.5) ** 2 + ((soft[o] - soft[cy, cx]) / 0.10) ** 2 * 0.35
        w = d < best[o]
        best[o] = np.where(w, d, best[o])
        lab[o] = np.where(w, i + 1, lab[o])
    lab[~m] = 0
    return lab, len(ys)


class Tile:
    def __init__(self):
        self.k = [np.zeros((N, N), np.float32) for _ in range(4)]

    def put(self, sprite, x, y, ang, scale, z, flip=False, shade=0.42, base=None):
        """Wkleja duszka (r, g, b, a) punktem zaczepienia base w (x, y); rzuca miękki cień na to, co pod spodem."""
        r, g, b, a = sprite
        h, w = a.shape
        bx, by = base
        c, s = np.cos(ang) / scale, np.sin(ang) / scale
        f = -1 if flip else 1
        # obraz wyjściowy → źródło; środek pola w (x, y)
        mat = (f * c, f * s, bx - f * (c * x + s * y), -s, c, by - (-s * x + c * y))
        warp = lambda q: np.asarray(Image.fromarray(q).transform((N, N), Image.AFFINE, mat, Image.BICUBIC))
        al = np.clip(warp(a), 0, 1)
        if al.max() < 0.1:
            return
        fill = lambda q: np.clip(warp(q), 0, 1)
        cast = np.roll(ni.gaussian_filter(al, 5), (5, 3), (0, 1))
        R, G, B, A = self.k
        R *= 1 - shade * cast
        t = np.clip((al - 0.35) / 0.3, 0, 1)
        off = rng.random()
        gg = 0.18 + 0.58 * ((fill(g) + off) % 1.0)
        bb = fill(b)
        if flip:
            bb = 1 - bb
        R += (fill(r) * (0.66 + 0.48 * z) - R) * t
        G += (gg - G) * t
        B += (bb - B) * t
        np.maximum(A, al, out=A)

    def finish(self, cover, mean):
        R, G, B, A = self.k
        y, x = np.mgrid[0:N, 0:N]
        rim = np.minimum(np.minimum(x, N - 1 - x), np.minimum(y, N - 1 - y))
        A *= np.clip((rim - 4) / 3, 0, 1)
        m = A > 0.5
        R *= mean / R[m].mean()
        R[:] = np.clip(R, 0.06, 0.99)
        R *= mean / R[m].mean()
        # poza liśćmi rozlana barwa najbliższych liści, bez ciemnych obwódek na mipmapach
        w = m.astype(np.float32)
        for q, void in ((R, mean * 0.95), (G, 0.47), (B, 0.5)):
            v, acc, wt = q * w, np.zeros_like(q), np.zeros_like(q)
            for s in (2, 6, 18):
                k = ni.gaussian_filter(w, s) + 1e-5
                f = 0.5 ** s ** 0.5
                acc += ni.gaussian_filter(v, s) / k * np.minimum(k, 0.2) * f
                wt += np.minimum(k, 0.2) * f
            far = np.clip(wt * 40, 0, 1)
            q[~m] = (acc / (wt + 1e-9) * far + void * (1 - far))[~m]
        print(f'  pokrycie {m.mean():.3f} (cel {cover}), jasność {R[m].mean():.3f} ±{R[m].std():.3f}, G {G[m].mean():.2f} ±{G[m].std():.2f}, B {B[m].mean():.2f} ±{B[m].std():.2f}')
        return self.k


def spray(name, step, gamma=1.0, flat=False):
    lum, c, a = load(name)
    m = a > 0.5
    lab, n = parts(lum, a, step)
    los, tilt = rng.random(n + 2).astype(np.float32), rng.random(n + 2).astype(np.float32)
    mean = lum[m].mean()
    own = ni.mean(lum, lab, np.arange(n + 2))
    own = np.nan_to_num(own, nan=mean).astype(np.float32)
    # jasność: zdjęcie ma własne cienie, zostają nerwy i połowa różnic między liśćmi
    r = np.clip(0.60 * (lum / mean) ** gamma, 0, 1.3)
    high = lum - ni.gaussian_filter(lum * m, step * 0.22) / (ni.gaussian_filter(m.astype(np.float32), step * 0.22) + 1e-3)
    b = np.clip(0.5 + (tilt[lab] - 0.5) * (0.35 if flat else 0.62) + high * 1.5, 0.04, 0.96)
    # drewno: ciemne i brązowe, zostaje ciemne
    wood = m & (c[..., 1] < c[..., 0] * 1.02) & (lum < mean * 0.75) if not flat else np.zeros_like(m)
    r = np.where(wood, np.minimum(r, 0.30), r).astype(np.float32)
    ys, xs = np.nonzero(m)
    low = ys > ys.max() - 6
    return (r, los[lab], b.astype(np.float32), a.astype(np.float32)), (float(xs[low].mean()), float(ys.max()))


def rosette(sprite, base, n, reach, inner=(0.02, 0.10), wobble=0.35):
    """Gałązki od środka karty na zewnątrz: dolne ciemne, wierzchnie jasne."""
    t = Tile()
    h = base[1]
    order = rng.permutation(n)
    for i in range(n):
        z = i / max(1, n - 1)
        a = 6.2832 * (order[i] + rr(-0.25, 0.25)) / n
        d = (rr(-0.30, -0.16) if i % 3 == 0 else rr(*inner)) * N  # co trzecia gałązka przechodzi przez środek, żeby karta nie wyglądała jak pierścień
        x, y = N / 2 + np.sin(a) * d, N / 2 - np.cos(a) * d
        s = rr(*reach) * N / h
        t.put(sprite, x, y, a + rr(-wobble, wobble), s, z, rng.random() < 0.5, base=base)
    return t


fields = {}
old = np.asarray(Image.open(BASE).convert('L')).astype(np.float32) / 255
for k, name in enumerate(('lipa', 'klon', 'mlode')):
    fields[name] = [old[c * N:(c + 1) * N, k * N:(k + 1) * N].copy() for c in range(4)]


def singles(field, count, lo=900, hi=3200, spread=0.02):
    """Pojedyncze, niezasłonięte liście wycięte z pola: lista (r, b, a), każdy na własnym tle."""
    r, g, b, a = field
    m = ni.binary_opening(a > 0.5, iterations=4)
    lab, n = ni.label(m)
    out = []
    for i, o in enumerate(ni.find_objects(lab)):
        q = lab == i + 1
        area = int(q[o].sum())
        if not lo < area < hi or g[q].std() > spread:
            continue
        sl = (slice(max(0, o[0].start - 6), o[0].stop + 6), slice(max(0, o[1].start - 6), o[1].stop + 6))
        if sl[0].start < 4 or sl[1].start < 4 or sl[0].stop > N - 4 or sl[1].stop > N - 4:
            continue
        w = ni.binary_dilation(q[sl], iterations=2) & (a[sl] > 0.3)
        out.append((float(g[q].std()), r[sl].copy(), b[sl].copy(), w.astype(np.float32)))
    out.sort(key=lambda t: t[0])
    return [t[1:] for t in out[:count]]


def upright(leaf, size):
    """Liść ustawiony wzdłuż osi pionowej i wycentrowany w kwadracie size."""
    r, b, a = leaf
    ys, xs = np.nonzero(a > 0.5)
    cx, cy = xs.mean(), ys.mean()
    cov = np.cov(np.stack([xs - cx, ys - cy]))
    val, vec = np.linalg.eigh(cov)
    ax = vec[:, 1]
    ang = np.arctan2(ax[0], -ax[1])
    along = (xs - cx) * ax[0] + (ys - cy) * ax[1]
    L = along.max() - along.min()
    s = L / (size * 0.90)
    # szerszy koniec na dole (nasada)
    wide = np.mean(along ** 3)
    if wide < 0:
        ang += np.pi
    c, si = np.cos(ang) * s, np.sin(ang) * s
    mid = (along.max() + along.min()) / 2
    ox, oy = cx + ax[0] * mid, cy + ax[1] * mid
    mat = (c, -si, ox - c * size / 2 + si * size / 2, si, c, oy - si * size / 2 - c * size / 2)
    warp = lambda q: np.asarray(Image.fromarray(q.astype(np.float32)).transform((size, size), Image.AFFINE, mat, Image.BICUBIC))
    al = np.clip(ni.gaussian_filter(np.clip(warp(a), 0, 1), size / 128), 0, 1)
    al = np.clip((al - 0.35) / 0.3, 0, 1)
    w = a > 0.5
    k = ni.gaussian_filter(w.astype(np.float32), 3) + 1e-4
    grow = lambda q: np.where(w, q, ni.gaussian_filter(q * w, 3) / k)
    return np.clip(warp(grow(r)), 0, 1), np.clip(warp(grow(b)), 0, 1), al


def middle(name, lo, hi, n, size):
    """Dokłada pojedyncze liście w pustym środku trzech starszych pól (pod to, co już jest)."""
    f = fields[name]
    cut = sorted(singles(f, 30, lo, hi, 0.03), key=lambda t: -t[2].sum())[:12]
    t = Tile()
    mean = f[0][f[3] > 0.5].mean()
    gy, gx = np.mgrid[0:N, 0:N].astype(np.float32)
    occ = ni.gaussian_filter(f[3].astype(np.float32), 26)
    for i in range(n):
        r, b, al = upright(cut[rng.integers(len(cut))], 128)
        spots = [(rng.random() * 6.2832, N * 0.27 * rng.random() ** 0.5) for _ in range(40)]  # w najbardziej pustym z losowych miejsc
        a, d = min(spots, key=lambda s: occ[int(N / 2 + np.sin(s[0]) * s[1]), int(N / 2 + np.cos(s[0]) * s[1])])
        occ += 1.3 * np.exp(-((gx - N / 2 - np.cos(a) * d) ** 2 + (gy - N / 2 - np.sin(a) * d) ** 2) / (0.5 * size) ** 2)
        t.put([(r * rr(0.75, 1.1)).astype(np.float32), np.full_like(r, rng.random()), b.astype(np.float32), al.astype(np.float32)], N / 2 + np.cos(a) * d, N / 2 + np.sin(a) * d, a + (np.pi / 2 if i % 2 else -np.pi / 2) + rr(-0.9, 0.9), size * rr(0.8, 1.15) / 118, i / n, base=(64, 122), shade=0.30)
    R, G, B, A = t.k
    m = A > 0.5
    R *= mean * 0.92 / max(1e-3, R[m].mean())
    add = (A > 0.35) & (f[3] < 0.35)
    for q, w in zip(f[:3], (R, G, B)):
        q[add] = np.clip(w[add], 0.05, 0.99)
    f[3] = np.maximum(f[3], A)
    m = f[3] > 0.5
    print(f'  {name}: pokrycie {m.mean():.3f}, jasność {f[0][m].mean():.3f}')


for name, lo, hi, n, size in (('lipa', 900, 3200, 34, 74), ('klon', 1200, 3200, 26, 92), ('mlode', 900, 3200, 36, 72)):
    middle(name, lo, hi, n, size)
print('dąb'); s, b = spray('oak', 105, 0.8); fields['dab'] = rosette(s, b, 12, (0.42, 0.50), wobble=0.12).finish(*GOAL['dab'])
print('jesion'); s, b = spray('ash', 48, 0.8); fields['jesion'] = rosette(s, b, 12, (0.42, 0.51), wobble=0.15).finish(*GOAL['jesion'])
print('okrągły'); s, b = spray('aspen', 85, 0.9); fields['okragly'] = rosette(s, b, 14, (0.40, 0.50), wobble=0.15).finish(*GOAL['okragly'])
print('świerk'); s, b = spray('pine', 40, 0.9, True); fields['swierk'] = rosette(s, b, 8, (0.36, 0.49), wobble=0.3).finish(*GOAL['swierk'])

# Kasztanowiec: liść dłoniasty z 5–7 listków; listki to owalne liście z ząbkami z pola „mlode”.
print('kasztan')
blades = [upright(q, 128) for q in singles(fields['mlode'], 14, 900, 2200)]
t, put_at = Tile(), []
for i in range(84):
    z = i / 83
    tries = [(6.2832 * rng.random(), N * 0.42 * rng.random() ** 0.5) for _ in range(5)]  # równomiernie po kole: najdalej od już położonych
    a, d = max(tries, key=lambda t: min([9e9] + [(np.cos(t[0]) * t[1] - u) ** 2 + (np.sin(t[0]) * t[1] - v) ** 2 for u, v in put_at]))
    put_at.append((np.cos(a) * d, np.sin(a) * d))
    x, y, out = N / 2 + np.cos(a) * d, N / 2 + np.sin(a) * d, a + np.pi / 2 + rr(-0.7, 0.7)
    r0, los, L, open_ = rr(0.92, 1.08), rng.random(), rr(66, 92), rr(0.72, 1.0)
    for j in sorted(range(7), key=lambda j: -abs(j - 3)):
        q = (j - 3) / 3
        r, b, al = blades[rng.integers(len(blades))]
        # listek najszerszy przy końcu: czubek i nasada zamienione, zwężony
        sp = (r[::-1] / 0.60 * 0.60 * r0, np.full_like(r, los), b[::-1], al[::-1])
        t.put([v.astype(np.float32).copy() for v in sp], x, y, out + q * 1.95 * open_, L * (1 - 0.36 * abs(q)) / 118, z, base=(64, 122), shade=0.22)
fields['kasztan'] = t.finish(*GOAL['kasztan'])

ORDER = ['lipa', 'klon', 'mlode', 'dab', 'jesion', 'okragly', 'kasztan', 'swierk']
atlas = np.zeros((4 * 2 * N, 4 * N), np.float32)
for i, name in enumerate(ORDER):
    for c in range(4):
        y, x = c * 2 * N + (i // 4) * N, (i % 4) * N
        atlas[y:y + N, x:x + N] = fields[name][c]
Image.fromarray((np.clip(atlas, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{OUT}/liscie.webp', quality=80, method=6)

# Pojedyncze liście na ziemię i spadające: 2 lipy, 2 klony, owalny, okrągły (zdjęcia), dąb i miłorząb (rysowane).
# W poziomie pola po 128 px, w pionie jasność, pochylenie i przezroczystość. Nasada na dole.
def alone(name, lo, hi):
    """Najpełniejszy osobny liść z gałązki EZ-Tree."""
    lum, c, a = load(name)
    m = ni.binary_opening(a > 0.5, iterations=5)
    lab, n = ni.label(m)
    got = []
    for i, o in enumerate(ni.find_objects(lab)):
        q = lab[o] == i + 1
        if lo < q.sum() < hi:
            P = 8
            fill = q.sum() / (ni.distance_transform_edt(np.pad(q, 1)).max() ** 2 * np.pi)
            got.append((abs(fill - 1.25), np.pad(lum[o] / lum[o][q].mean() * 0.6, P, mode='edge'), np.full((q.shape[0] + 2 * P, q.shape[1] + 2 * P), 0.5, np.float32), np.pad(q.astype(np.float32), P)))
    got.sort(key=lambda t: t[0])
    return got[0][1:]


def drawn(kind, size):
    """Liść dębu (klapy) albo miłorzębu (wachlarz z wcięciem) z nerwami, rysowany czterokrotnie większy."""
    Z = size * 4
    im, ve = Image.new('L', (Z, Z)), Image.new('L', (Z, Z))
    d, v = ImageDraw.Draw(im), ImageDraw.Draw(ve)
    P = lambda x, y: (Z / 2 + x * Z, Z * 0.97 - y * Z)
    if kind == 'dab':
        t = np.linspace(0, 1, 160)
        env = 0.33 * np.sin(np.pi * t ** 1.25) ** 0.8 + 0.012
        w = env * (0.76 + 0.26 * np.cos(2 * np.pi * (5.2 * t + 0.35)))
        y = 0.10 + 0.84 * t
        d.polygon([P(-a, b) for a, b in zip(w, y)] + [P(a * 0.94, b + 0.012) for a, b in zip(w[::-1], y[::-1])], fill=255)
        d.line([P(0.01, 0), P(0, 0.2)], fill=255, width=Z // 40)
        v.line([P(0.01, 0), P(0, 0.9)], fill=255, width=Z // 70)
        for k in range(5):
            y0 = 0.16 + k * 0.145
            for q in (-1, 1):
                v.line([P(0, y0), P(q * 0.21, y0 + 0.13)], fill=170, width=Z // 130)
    else:
        a = np.linspace(-1.12, 1.12, 120)
        r = 0.60 + 0.015 * np.sin(a * 23) + 0.012 * np.sin(a * 11 + 1) - 0.20 * np.exp(-(a / 0.10) ** 2)
        d.polygon([P(0, 0.30)] + [P(np.sin(q) * k * 0.82, 0.30 + np.cos(q) * k) for q, k in zip(a, r)], fill=255)
        d.line([P(0.04, 0), P(0, 0.34)], fill=255, width=Z // 45)
        for q in np.linspace(-1.05, 1.05, 30):
            v.line([P(0, 0.32), P(np.sin(q) * 0.82 * 0.6, 0.32 + np.cos(q) * 0.6)], fill=90, width=Z // 200)
    k = lambda q: np.asarray(q.resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
    al, vein = k(im), ni.gaussian_filter(k(ve), 0.6)
    yy, xx = np.mgrid[0:size, 0:size] / size - 0.5
    cloud = ni.gaussian_filter(rng.random((size, size)), 7)
    cloud = (cloud - cloud.mean()) / cloud.std()
    return (0.5 + 0.35 * vein + 0.05 * cloud).astype(np.float32), np.clip(0.5 + np.sign(xx) * 0.16 + xx * 0.3, 0, 1).astype(np.float32), al


big = lambda L: sorted(L, key=lambda t: -t[2].sum())
S = 128
photo = big(singles(fields['lipa'], 40))[:2] + big(singles(fields['klon'], 40, 1200, 3200, 0.03))[:2] + big(singles(fields['mlode'], 40))[:1] + [alone('aspen', 2500, 12000)]
sheet = np.zeros((3 * S, 8 * S), np.float32)
for i, q in enumerate([upright(q, S) for q in photo] + [drawn('dab', S), drawn('milorzab', S)]):
    r, b, al = q
    r = np.clip(0.5 + (r - r[al > 0.5].mean()) * 1.3, 0, 1)
    r = np.where(al > 0.2, r, 0.5)
    for c, v in enumerate((r, b, al)):
        sheet[c * S:(c + 1) * S, i * S:(i + 1) * S] = v
Image.fromarray((sheet * 255 + 0.5).astype(np.uint8)).save(f'{OUT}/listek.webp', quality=88, method=6)
