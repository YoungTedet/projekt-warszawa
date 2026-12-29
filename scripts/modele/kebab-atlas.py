#!/usr/bin/env python3
"""Atlas powierzchni do budy z kebabem → public/modele/kebab-barwa.webp i kebab-relief.webp (R, G: normalna, B: szorstkość).
Zdjęciowe pola (bułki, deska, cebula, ścierka) pochodzą z Poly Haven (CC0) i Google Scanned Objects (CC BY 4.0), pozostałe liczy ten skrypt.
Użycie: python3 -I kebab-atlas.py <folder food-and-kitchen z Poly Haven> <folder models ze Scanned Objects>. Pola: POLA, te same w src/misje/kebab/material.js."""
import sys, pathlib
import numpy as np
from PIL import Image, ImageFilter
PH, GSO = map(pathlib.Path, sys.argv[1:3]); OUT = pathlib.Path(__file__).resolve().parents[2] / 'public/modele'; N = 2048
POLA = {'kurczak': (0, 0, 1024, 512), 'wolowina': (0, 512, 1024, 512), 'bulka': (1024, 0, 512, 512), 'deska': (1536, 0, 512, 512), 'cebulaCala': (1024, 512, 512, 512), 'recznik': (1536, 512, 512, 512),
        'pomidor': (0, 1024, 512, 512), 'ogorek': (512, 1024, 512, 512), 'cienkie': (1024, 1024, 512, 512), 'salata': (1536, 1024, 512, 512),
        'papryczka': (0, 1536, 256, 256), 'smazone': (256, 1536, 256, 256), 'styropian': (512, 1536, 256, 256), 'kafel': (768, 1536, 256, 256), 'rekawiczka': (1024, 1536, 256, 256), 'skora': (1280, 1536, 256, 256), 'dres': (1536, 1536, 256, 256), 'biel': (1792, 1536, 256, 256)}
C = np.ones((N, N, 3), np.float32); R = np.dstack([np.full((N, N), .5), np.full((N, N), .5), np.full((N, N), .5)]).astype(np.float32); G = np.random.default_rng(7)
def szum(w, h, kx, ky, okt=4, seed=0):
    """Gładki szum 0–1, zawija się w obu osiach."""
    g = np.random.default_rng(seed); s = np.zeros((h, w), np.float32); a = 1; suma = 0
    for o in range(okt):
        nx, ny = max(1, int(kx * 2 ** o)), max(1, int(ky * 2 ** o)); t = g.random((ny, nx)).astype(np.float32); y = np.arange(h) / h * ny; x = np.arange(w) / w * nx; yi, xi = y.astype(int), x.astype(int); fy, fx = y - yi, x - xi; fy, fx = (fy * fy * (3 - 2 * fy))[:, None], (fx * fx * (3 - 2 * fx))[None]
        q = lambda b, c: t[np.ix_((yi + b) % ny, (xi + c) % nx)]
        s += a * ((q(0, 0) * (1 - fx) + q(0, 1) * fx) * (1 - fy) + (q(1, 0) * (1 - fx) + q(1, 1) * fx) * fy); suma += a; a *= .5
    return s / suma
kol = lambda h: np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], np.float32) / 255
mix = lambda a, b, k: a + (b - a) * k[..., None]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def wstaw(p, barwa, wys=None, sila=1., szorst=.5, norm=None):
    x, y, w, h = POLA[p]; C[y:y+h, x:x+w] = np.clip(barwa, 0, 1)
    if wys is not None:
        dx = (np.roll(wys, -1, 1) - np.roll(wys, 1, 1)) * sila; dy = (np.roll(wys, -1, 0) - np.roll(wys, 1, 0)) * sila; l = np.sqrt(dx * dx + dy * dy + 1); R[y:y+h, x:x+w, 0] = -dx / l * .5 + .5; R[y:y+h, x:x+w, 1] = dy / l * .5 + .5
    if norm is not None: R[y:y+h, x:x+w, :2] = norm[..., :2]
    R[y:y+h, x:x+w, 2] = szorst
def foto(p, d, n=None, a=None):
    q = lambda f: np.asarray(Image.open(f).convert('RGB').resize(POLA[p][2:], Image.LANCZOS), np.float32) / 255
    wstaw(p, q(d), norm=q(n) if n else None, szorst=q(a)[..., 1] if a else .85)
for p, f in (('bulka', 'hamburger_buns'), ('deska', 'wooden_cutting_board'), ('cebulaCala', 'yellow_onion')): t = PH / f / '1k/textures'; foto(p, *[t / f'{f}_{k}_1k.jpg' for k in ('diff', 'nor_gl', 'arm')])
foto('recznik', GSO / 'Cole_Hardware_Dishtowel_Red/texture.png')
# Mięso z rożna: cienkie plastry jeden na drugim, ścięte nożem; góra pola = góra rożna.
def mieso(p, jasne, srednie, ciemne, wegiel, tluszcz, seed):
    w, h = 1024, 512; y = np.arange(h)[:, None] / h; fala = (szum(w, h, 6, 4, 4, seed) - .5) * .07 + (szum(w, h, 30, 12, 3, seed + 1) - .5) * .011; t = (y + fala + .014 * np.sin(y * 23) + .006 * np.sin(y * 71)) * 48; n = np.floor(t); f = t - n
    los = np.random.default_rng(seed).random(200)[(n.astype(int) % 200)]; szpara = 1 - (1 - sm(.0, .2, f) * sm(1.0, .84, f)) * np.clip(szum(w, h, 14, 30, 3, seed + 7) * 2.2 - .45, 0, 1); wl = szum(w, h, 60, 150, 3, seed + 2); wl2 = szum(w, h, 150, 60, 2, seed + 3); plamy = szum(w, h, 9, 12, 4, seed + 4); duze = szum(w, h, 4, 3, 3, seed + 5)
    b = mix(kol(jasne)[None, None], kol(srednie), np.clip(.15 + los * .55 + (wl - .5) * .9, 0, 1)); pal = sm(.46, .74, plamy * .62 + duze * .38 + (los - .5) * .2 + (1 - szpara) * .07); b = mix(b, kol(ciemne), pal * .9); b = mix(b, kol(wegiel), sm(.6, .82, plamy * .55 + duze * .35 + wl * .16) * .85)
    b = mix(b, kol(tluszcz), sm(.62, .74, szum(w, h, 34, 90, 3, seed + 6)) * .55 * (1 - pal)); b *= (.68 + .32 * szpara)[..., None] * (.88 + .24 * wl2)[..., None]
    wys = szpara * 1.5 + los * 1.4 + wl * 2.2 + wl2 * 1.6 + plamy * 5 - pal * .5; wstaw(p, b, wys, 1.15, np.clip(.34 + .3 * pal + .25 * (wl - .5) + .2 * (1 - szpara), .2, .9))
mieso('kurczak', 0xe9b878, 0xcf8a45, 0x9a5423, 0x4a230f, 0xf6deb0, 11); mieso('wolowina', 0xa8694a, 0x84472d, 0x582a18, 0x27120a, 0xd9b08a, 41)
def kolo(w):
    a = (np.arange(w) + .5) / w * 2 - 1; X, Y = np.meshgrid(a, a); return X, Y, np.hypot(X, Y) / .97, np.arctan2(Y, X)
# Plaster pomidora: skórka, ścianka, komory z galaretką i pestkami.
X, Y, r, a = kolo(512); z = szum(512, 512, 40, 40, 3, 3); z2 = szum(512, 512, 7, 7, 3, 4); K = 5; ka = (a + .25 * (z2 - .5)) / (2 * np.pi) * K; kf = np.abs(ka - np.floor(ka) - .5) * 2; kom = sm(.24, .34, r + .1 * (z2 - .5)) * sm(.8, .72, r + .07 * (z2 - .5)) * sm(.84, .7, kf + .16 / np.maximum(r, .2) - .2)
b = mix(kol(0xe2563c)[None, None], kol(0xee7a5a), np.clip(z * 1.1 - .2, 0, 1)); b = mix(b, kol(0xf2a184), sm(.26, .05, r) * .8); b = mix(b, kol(0xc9331a), kom * .9); wys = 2.2 * (1 - kom) + z * .7
for i in range(46):
    k = i % K; ang = (k + .5 + G.uniform(-.27, .27)) / K * 2 * np.pi; rr = G.uniform(.38, .68); cx, cy = np.cos(ang) * rr, np.sin(ang) * rr; q = ang + G.uniform(-.6, .6); dx, dy = X - cx, Y - cy; u, v = dx * np.cos(q) + dy * np.sin(q), -dx * np.sin(q) + dy * np.cos(q); d = np.hypot(u / .044, v / .024); m = sm(1.15, .75, d) * kom; b = mix(b, kol(0xeb9a4a), sm(1.7, 1., d) * kom * .5); b = mix(b, kol(0xf4dc9a), m); wys += m * 1.6
b = mix(b, kol(0xc41f12), sm(.9, .95, r)); wstaw('pomidor', b, wys, 1.3, .16 + .16 * z + .1 * (1 - kom))
# Ogórek: ciemna skórka, jasny miąższ, trzy komory z pestkami.
z = szum(512, 512, 50, 50, 3, 13); b = mix(kol(0xdfe8b4)[None, None], kol(0xc3d68c), np.clip(z, 0, 1)); b = mix(b, kol(0xeef0cf), sm(.62, .5, r) * .7); b = mix(b, kol(0x9dbb62), sm(.8, .92, r)); wys = z * .6; sr = sm(.14, 0, np.abs(np.sin(a * 1.5)) * r) * sm(.55, .4, r); b = mix(b, kol(0xf4f4dd), sr * .8)
for i in range(36):
    k = i % 3; ang = (k * 2 + 1) * np.pi / 3 + G.uniform(-.75, .75); rr = G.uniform(.2, .5); cx, cy = np.cos(ang) * rr, np.sin(ang) * rr; dx, dy = X - cx, Y - cy; u, v = dx * np.cos(ang) + dy * np.sin(ang), -dx * np.sin(ang) + dy * np.cos(ang); d = np.hypot(u / .066, v / .023); b = mix(b, kol(0xb9c98a), sm(1.5, 1., d) * .7); m = sm(1.1, .8, d); b = mix(b, kol(0xf3f1d2), m); wys += m * 1.3
b = mix(b, kol(0x2f6424), sm(.93, .96, r)); wstaw('ogorek', b, wys, 1.2, .22 + .15 * z)
# Cienkie ciasto: mąka i przypieczone plamy.
z = szum(512, 512, 60, 60, 3, 23); z2 = szum(512, 512, 13, 13, 3, 24); z3 = szum(512, 512, 5, 5, 3, 25); b = mix(kol(0xf3e2ba)[None, None], kol(0xe4c78e), np.clip(z2 * 1.4 - .3, 0, 1)); pl = sm(.6, .72, z2 * .75 + z * .25 + (z3 - .5) * .35); b = mix(b, kol(0xb97c3e), pl * .85); b = mix(b, kol(0x6e3e1a), sm(.72, .82, z2 * .75 + z * .25 + (z3 - .5) * .3) * .8); b = mix(b, kol(0xfaf1d8), sm(.9, .97, r) * .6); b *= (.95 + .1 * z)[..., None]; wstaw('cienkie', b, z2 * 3 + z * .8, 1., .85)
# Sałata i kapusta: jasny nerw, żyłki, ciemniejszy brzeg.
xx, yy = np.meshgrid(np.arange(512) / 512, np.arange(512) / 512); z = szum(512, 512, 9, 9, 4, 33); z2 = szum(512, 512, 50, 50, 3, 34); os_ = np.abs(xx - .5 + (z - .5) * .06); zyl = np.abs(((yy * 7 - os_ * 5 + (z - .5) * 1.2) % 1) - .5) * 2; zy = sm(.86, .99, zyl) * sm(.5, .1, os_); ner = sm(.075, .02, os_ - .02 * yy)
b = mix(kol(0xc9dd8a)[None, None], kol(0x86b23f), np.clip(os_ * 2.2 + (z - .5) * .8, 0, 1)); b = mix(b, kol(0x4f8a26), sm(.36, .5, os_ + (z - .5) * .12) * .7); b = mix(b, kol(0xe9f0c6), np.clip(ner + zy * .6, 0, 1) * .85); wstaw('salata', b, z * 5 - zy * 2 + ner * 2 + z2 * .6, 1.2, .3 + .15 * z2)
X, Y, r, a = kolo(256); z = szum(256, 256, 30, 30, 3, 43); b = mix(kol(0xb9d27c)[None, None], kol(0x8fb84c), z); b = mix(b, kol(0x2f7a22), sm(.84, .94, r)); wstaw('papryczka', b, z, 1.5, .2 + .1 * z)
z = szum(256, 256, 24, 24, 4, 53); z2 = szum(256, 256, 60, 60, 2, 54); b = mix(kol(0xa86a2a)[None, None], kol(0x5e3212), sm(.35, .65, z)); b = mix(b, kol(0xd9a054), sm(.62, .75, z2) * .6); wstaw('smazone', b, z * 5 + z2 * 2, 1.6, .55 + .2 * z)
z = szum(256, 256, 40, 40, 2, 63); wstaw('styropian', mix(kol(0xf7f5ef)[None, None], kol(0xe9e6dc), z), z, 1., .6)
# Kafel: szkliwo, fazowany brzeg i brudna fuga.
X, Y, _, _ = kolo(256); d = np.maximum(np.abs(X), np.abs(Y)); z = szum(256, 256, 6, 6, 4, 73); z2 = szum(256, 256, 40, 40, 3, 74); fuga = sm(.93, .955, d); b = mix(kol(0xf1ece0)[None, None], kol(0xe3dac6), z); b = mix(b, kol(0xcbb27e), sm(.6, .8, z * .6 + d * .35) * .35); b = mix(b, kol(0x8a7f6c), fuga); wstaw('kafel', b * (.97 + .06 * z2)[..., None], np.minimum(1, (1 - d) * 9) * 9 + z * 1.2, .55, .12 + .7 * fuga + .1 * z)
z = szum(256, 256, 12, 12, 4, 83); z2 = szum(256, 256, 70, 70, 2, 84); wstaw('rekawiczka', np.ones((256, 256, 3)) * (.92 + .12 * z)[..., None], z * 3 + z2 * .7, 1., .34 + .16 * z)
z = szum(256, 256, 7, 7, 4, 93); z2 = szum(256, 256, 64, 64, 2, 94); b = mix(kol(0xd79c78)[None, None], kol(0xc98662), z); b = mix(b, kol(0xe6b394), sm(.55, .8, szum(256, 256, 18, 18, 3, 95)) * .5); wstaw('skora', b * (.94 + .12 * z2)[..., None], z2 * 1.4 + z, .8, .5 + .12 * z2)
xx, yy = np.meshgrid(np.arange(256), np.arange(256)); nit = .5 + .5 * np.sin(xx * 2 * np.pi / 8) * np.sin(yy * 2 * np.pi / 8 + (xx // 4 % 2) * np.pi); z = szum(256, 256, 9, 9, 4, 103); wstaw('dres', np.ones((256, 256, 3)) * (.84 + .08 * nit + .2 * (z - .5))[..., None], nit * 1.2 + z * 3, 1., .95)
q = lambda A, f, n: Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT / f, quality=n, method=6)
q(C, 'kebab-barwa.webp', 86); q(R, 'kebab-relief.webp', 84)
for f in ('kebab-barwa.webp', 'kebab-relief.webp'): print(f, (OUT / f).stat().st_size)
