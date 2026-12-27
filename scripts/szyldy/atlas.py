"""Zamienia atlas szyldów (kolor.png, maska.png) na trzy pliki dla gry: jasność, barwa w połowie rozdzielczości (Cb nad Cr) i maska (krycie nad blaskiem).
Uruchamia to zrob.mjs. Zapis kolorów jest taki sam jak w scripts/grafiki/atlas.py, więc czyta go fotoKolor() z src/world/grafiki.js."""
import sys, numpy as np
from pathlib import Path
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; G, O = Path(sys.argv[1]), Path(sys.argv[2]); im = Image.open(G / 'kolor.png').convert('RGB'); W, H = im.size
Y = im.convert('L'); C = im.resize((W // 2, H // 2), Image.BOX).convert('YCbCr'); _, cb, cr = C.split(); c = Image.new('L', (W // 2, H)); c.paste(cb, (0, 0)); c.paste(cr, (0, H // 2)); m = Image.open(G / 'maska.png').convert('L')
for n, i, q in [('y', Y, 82), ('c', c, 76), ('m', m, 70)]: i.convert('RGB').save(O / f'szyldy-{n}.webp', quality=q, method=4); print(f'szyldy-{n}.webp', round((O / f'szyldy-{n}.webp').stat().st_size / 1e6, 2), 'MB')
