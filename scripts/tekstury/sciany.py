#!/usr/bin/env python3
"""Materiały ścian (CC0) → warstwy public/tex/<nazwa>.webp i stałe barw src/world/sciany-barwy.js.

  python3 scripts/tekstury/sciany.py <katalog z plikami nazwa-kolor.webp i nazwa-normalna.webp>

Warstwa to szary obraz 1024 × 4096: jasność względem średniej, normalna x i y oraz odcień. Odcień (0…1) to miejsce na osi, wzdłuż której
najbardziej zmienia się barwa materiału, na przykład od tynku do cegły; końce osi, względem średniej, trafiają do sciany-barwy.js.
Dzięki temu warstwa z kolorem waży tyle samo co szara, a barwę budynku nadal dają dane."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

NAZWY = ['cegla-czerwona', 'cegla-stara', 'klinkier-ciemny', 'tynk-drobny', 'tynk-odpryski', 'tynk-zacieki', 'tynk-do-cegly', 'beton-plyty', 'beton-plukany', 'plytki-biale']
ROOT = Path(__file__).resolve().parents[2]; N = 1024


def obraz(p): return np.asarray(Image.open(p).convert('RGB').resize((N, N), Image.LANCZOS)).astype(np.float32) / 255


def main(src):
    konce = {}
    for k in NAZWY:
        c = obraz(src / f'{k}-kolor.webp') ** 2.2; n = obraz(src / f'{k}-normalna.webp'); sr = c.mean((0, 1)); L = c @ np.array([0.2126, 0.7152, 0.0722], np.float32); m = L.mean()
        h = (c / np.maximum(L, 1e-3)[..., None]) / (sr / m); d = (h - h.mean((0, 1))).reshape(-1, 3); w, v = np.linalg.eigh(np.cov(d[::7].T)); axis = v[:, -1]; axis = axis * np.sign(axis[0] or 1)
        t = d @ axis; lo, hi = np.percentile(t, [1, 99]); q = np.clip((t - lo) / max(hi - lo, 1e-4), 0, 1).reshape(N, N); base = h.mean((0, 1)); konce[k] = [base + axis * lo, base + axis * hi]
        out = np.concatenate([np.clip(L / m * 0.5, 0, 1), n[..., 0], n[..., 1], q]); p = ROOT / 'public/tex' / f'{k}.webp'
        Image.fromarray((out * 255 + 0.5).astype(np.uint8)).convert('RGB').save(p, quality=86, method=6); print(k, p.stat().st_size // 1024, 'KB', 'odcień', np.round(konce[k][0], 2), np.round(konce[k][1], 2), 'jasność ±', round(float((L / m).std()), 2))
    f = lambda v: '[' + ', '.join(f'{max(x, 0):.3f}' for x in v) + ']'
    (ROOT / 'src/world/sciany-barwy.js').write_text('// Końce osi odcienia materiałów ścian względem ich średniej barwy. Plik generowany: scripts/tekstury/sciany.py.\nexport const BARWY = {\n' + ''.join(f"  '{k}': [{f(a)}, {f(b)}],\n" for k, (a, b) in konce.items()) + '};\n')


if __name__ == '__main__': main(Path(sys.argv[1]))
