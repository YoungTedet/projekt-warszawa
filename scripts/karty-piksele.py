#!/usr/bin/env python3
"""Pikselowe obrazki kart do ekranu partii: public/img/karty/<id>.webp → jeden arkusz public/img/karty/piksele.png (8 kolumn po 40 × 40, kolejność jak w dane.js).
Kolory z palety Endesga 32 (https://lospec.com/palette-list/endesga-32). Uruchom po dodaniu albo zmianie obrazka karty: python3 scripts/karty-piksele.py"""
import json, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

KAT = Path(__file__).resolve().parent.parent; BOK, KOLUMN, DITHER = 40, 8, 9
PALETA = 'be4a2f d77643 ead4aa e4a672 b86f50 733e39 3e2731 a22633 e43b44 f77622 feae34 fee761 63c74d 3e8948 265c42 193c3e 124e89 0099db 2ce8f5 ffffff c0cbdc 8b9bb4 5a6988 3a4466 262b44 181425 ff0044 68386c b55088 f6757a e8b796 c28569'
KOLORY = np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in PALETA.split()], float)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.47


def oklab(c):
    m = np.cbrt((c / 255) ** 2.2 @ np.array([[.4122, .2119, .0883], [.5363, .6807, .2817], [.0514, .1074, .6300]]))
    return m @ np.array([[.2105, 1.9780, .0259], [.7936, -2.4286, .7828], [-.0041, .4506, -.8087]])


def piksele(plik):
    im = ImageOps.autocontrast(Image.open(plik).convert('RGB'), cutoff=(1, 2), preserve_tone=True)
    a = np.asarray(im, float); jasno = a.mean() / 255
    if jasno < 0.36: im = Image.fromarray((255 * (a / 255) ** (0.62 + jasno)).clip(0, 255).astype('uint8'))  # nocne zdjęcia rozjaśniamy, bo w 40 pikselach zlewają się w plamę
    im = ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(1.2)).enhance(1.35).resize((BOK, BOK), Image.BOX).filter(ImageFilter.UnsharpMask(1, 90, 0))
    a = np.clip(np.asarray(im, float) + np.tile(BAYER, (BOK // 4, BOK // 4))[:, :, None] * DITHER, 0, 255)
    return ((oklab(a)[:, :, None] - oklab(KOLORY)[None, None]) ** 2).sum(-1).argmin(-1).astype('uint8')


idy = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import { KARTY } from './src/karty/dane.js'; console.log(JSON.stringify(Object.keys(KARTY)))"], cwd=KAT))
arkusz = np.full((BOK * -(-len(idy) // KOLUMN), BOK * KOLUMN), 25, 'uint8')
for i, k in enumerate(idy):
    y, x = i // KOLUMN * BOK, i % KOLUMN * BOK; arkusz[y:y + BOK, x:x + BOK] = piksele(KAT / f'public/img/karty/{k}.webp')
im = Image.fromarray(arkusz, 'P'); im.putpalette(KOLORY.astype('uint8').tobytes()); cel = KAT / 'public/img/karty/piksele.png'; im.save(cel); print(cel, im.size, cel.stat().st_size)
