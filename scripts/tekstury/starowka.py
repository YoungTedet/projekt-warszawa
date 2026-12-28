#!/usr/bin/env python3
"""Materiały Starego Miasta (CC0, Poly Haven, 1K) → warstwy public/tex/<nazwa>.webp i src/world/starowka-barwy.js. Format jak w sciany.py.

  python3 -I scripts/tekstury/starowka.py <katalog z folderami materiałów Poly Haven>

W folderze materiału leży 1k/<materiał>_diff_1k.jpg i 1k/<materiał>_nor_gl_1k.jpg."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from sciany import obraz, warstwa, zapisz  # noqa: E402

MATERIALY = {'bruk': 'cobblestone_floor_08', 'bruk-wachlarz': 'patterned_cobblestone', 'cegla-gotycka': 'medieval_red_brick', 'dachowka-stara': 'roof_09'}


def main(src):
    plik = lambda m, co: next(src.glob(f'**/{m}/1k/{m}_{co}_1k.jpg'))
    zapisz('starowka-barwy.js', 'BARWY_STAROWKI', {k: warstwa(k, obraz(plik(m, 'diff')) ** 2.2, obraz(plik(m, 'nor_gl'))) for k, m in MATERIALY.items()}, 'starowka.py')


if __name__ == '__main__': main(Path(sys.argv[1]))
