#!/usr/bin/env python3
"""Materiały stacji metra (CC0, ambientCG) → warstwy public/tex/<nazwa>.webp.

  python3 -I scripts/tekstury/metro.py <katalog z folderami Tiles040, Concrete034, Metal009, Gravel043>

W każdym folderze: Color.jpg, NormalGL.jpg i Roughness.jpg. Warstwa to szary obraz 1024 × 4096: jasność względem średniej (0,5 = bez zmiany),
normalna x, normalna y i chropowatość."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

N = 1024; ROOT = Path(__file__).resolve().parents[2]
WARSTWY = {'lastryko': 'Tiles040', 'beton-zacieki': 'Concrete034', 'stal': 'Metal009', 'tluczen': 'Gravel043'}


def obraz(p, tryb='RGB'): return np.asarray(Image.open(p).convert(tryb).resize((N, N), Image.LANCZOS)).astype(np.float32) / 255


def main(src):
    for nazwa, folder in WARSTWY.items():
        d = src / folder
        if not (d / 'Color.jpg').exists(): print(nazwa, 'brak zdjęć'); continue
        L = obraz(d / 'Color.jpg') ** 2.2 @ np.array([0.2126, 0.7152, 0.0722], np.float32); n = obraz(d / 'NormalGL.jpg'); r = obraz(d / 'Roughness.jpg', 'L')
        out = np.concatenate([np.clip(L / L.mean() * 0.5, 0, 1), n[..., 0], n[..., 1], r]); p = ROOT / 'public/tex' / f'{nazwa}.webp'
        Image.fromarray((out * 255 + 0.5).astype(np.uint8)).convert('RGB').save(p, quality=84, method=6)
        print(nazwa, p.stat().st_size // 1024, 'KB, jasność ±', round(float((L / L.mean()).std()), 2), 'chropowatość', round(float(r.mean()), 2))


if __name__ == '__main__': main(Path(sys.argv[1]))
