#!/usr/bin/env python3
"""Starsze kobiety z tekstur Microsoft Rocketbox (MIT): głowy wszystkich postaci mają wspólny układ tekstury,
więc zmarszczki i fałdy bierzemy z twarzy starszego mężczyzny, a włosy siwiejemy.
Użycie: postacie-starsze.py <folder tekstur> <folder wyników> <kobieta> <starszy mężczyzna> <siwizna 0-1> <siła zmarszczek>
Tekstury: NAZWA-head_color.webp, -head_normal.webp, -opacity_color.webp (rozpakowane z plików GLB)."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT, K, M, SIWE, SILA = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5]), float(sys.argv[6])
N = 1024
def wczytaj(n, tryb='RGB', s=N): return np.asarray(Image.open(os.path.join(SRC, n + '.webp')).convert(tryb).resize((s, s), Image.LANCZOS), dtype=np.float32) / 255
def rozmyj(a, r):
    k = [np.asarray(Image.fromarray(np.uint8(np.clip(c, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255 for c in (np.moveaxis(a, -1, 0) if a.ndim == 3 else [a])]
    return np.stack(k, -1) if a.ndim == 3 else k[0]
lum = lambda a: a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11
def krok(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def maska(s):
    y, x = np.mgrid[0:s, 0:s] / s; e = ((x - .5) / .165) ** 2 + ((y - .285) / .165) ** 2; m = 1 - krok(.62, 1.0, e)       # twarz od czoła po brodę
    brwi = np.exp(-(((np.abs(x - .5) - .075) / .05) ** 4 + ((y - .252) / .016) ** 4)); oczy = np.exp(-(((np.abs(x - .5) - .07) / .036) ** 4 + ((y - .283) / .014) ** 4)); usta = np.exp(-(((x - .5) / .062) ** 4 + ((y - .403) / .02) ** 4))
    return m * (1 - .85 * brwi) * (1 - oczy) * (1 - .8 * usta), m
T, O = wczytaj(K + '-head_color'), wczytaj(M + '-head_color'); w, twarz = maska(N)
# Zmarszczki: jasność starszej twarzy podzielona przez rozmytą, w dwóch skalach (drobne linie i fałdy).
L = lum(O) + .02; d = (L / (rozmyj(L, 7) + .001)) ** 1.0 * ((rozmyj(L, 5) + .01) / (rozmyj(L, 30) + .01)) ** .8
d = np.clip(d, .5, 1.35) ** (SILA * w); A = T * d[..., None]
g = lum(A)[..., None]; A = g + (A - g) * .8; A *= 1.03                                       # skóra bledsza
# Włosy: to, co nie jest skórą, powyżej linii ramion oraz kawałki w prawym dolnym rogu.
sk = np.median(T[int(.31 * N):int(.35 * N), int(.40 * N):int(.44 * N)].reshape(-1, 3), 0); ch = lambda a: a / (a.sum(-1, keepdims=True) + .02)
rozn = np.linalg.norm(ch(T) - ch(sk), axis=-1) * 6 + np.clip(lum(sk) - lum(T) - .12, 0, 1) * 2.6; y, x = np.mgrid[0:N, 0:N] / N
gora = 1 - krok(.48, .53, y); policzki = 1 - krok(.75, 1.05, ((x - .5) / np.where(y > .4, .3, .19)) ** 2 + ((y - .375) / np.where(y > .4, .3, .14)) ** 2); zmien = rozmyj(np.clip(np.abs(lum(T) - rozmyj(lum(T), 4)) * 14, 0, 1), 9); gladka = 1 - krok(.10, .24, zmien); dol = ((y > .6) & (x > .11) & ((x - .263) ** 2 + (y - .932) ** 2 > .078 ** 2) & ((x > .225) | ((T[..., 1] > T[..., 0] * .66) & (y > .66)))).astype(np.float32) * np.maximum(1 - gladka, krok(.45, .8, rozmyj(np.clip(rozn, 0, 1), 4))); uszy = np.exp(-(((np.abs(x - .5) - .255) / .05) ** 4 + ((y - .355) / .058) ** 4))
uszy = uszy * float(np.median(lum(T)[int(.33 * N):int(.38 * N), int(.225 * N):int(.265 * N)]) > .55 * lum(sk))  # uszy schowane pod włosami nie potrzebują ochrony
h = np.maximum(gora * np.maximum(krok(.25, .6, rozmyj(np.clip(rozn, 0, 1), 3)), 1 - gladka) * (1 - twarz) * (1 - policzki) * (1 - uszy), dol); rysy = np.exp(-(((x - .5) / .125) ** 6 + ((y - .345) / .082) ** 6)); ciemne = krok(.62, .3, rozmyj(np.clip(lum(T), 0, 1), 2) / lum(sk)) * (1 - krok(.52, .56, y)) * (1 - rysy) * (1 - .8 * uszy * (np.abs(y - .355) < .05))  # ciemne włosy także na czole i przy uszach
h = np.maximum(h, ciemne); h = np.clip(rozmyj(h, 2), 0, 1) * SIWE
def siwe(a, jasno=.62):
    l = lum(a); s = np.clip(jasno * ((l + .03) / (rozmyj(l, 14) + .03)) ** .6, 0, .95); return np.stack([s * 1.0, s * .985, s * .95], -1)
A = A * (1 - h[..., None]) + siwe(T) * h[..., None]
b = np.exp(-(((np.abs(x - .5) - .075) / .05) ** 4 + ((y - .252) / .014) ** 4)) * SIWE * .55; A = A * (1 - b[..., None]) + (lum(A)[..., None] * .7 + .2) * b[..., None]                   # brwi
os.makedirs(OUT, exist_ok=True); zapis = lambda a, n: Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).save(os.path.join(OUT, n + '.png')); zapis(A, 'head_color')
n1, n2 = wczytaj(K + '-head_normal') * 2 - 1, wczytaj(M + '-head_normal') * 2 - 1; q = w[..., None] * min(1, SILA); n = np.concatenate([n1[..., :2] + (n2[..., :2] - rozmyj(n2[..., :2] * .5 + .5, 30) * 2 + 1) * q * 1.3, n1[..., 2:]], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6; zapis(n * .5 + .5, 'head_normal')
p = os.path.join(SRC, K + '-opacity_color.webp')
if os.path.exists(p):
    a = wczytaj(K + '-opacity_color', 'RGBA'); c = a[..., :3]; zapis(np.concatenate([c * (1 - SIWE) + siwe(c) * SIWE, a[..., 3:]], -1), 'opacity_color')
print(K, 'gotowe')
