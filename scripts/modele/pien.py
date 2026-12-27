# Tekstura do scripts/modele/pien.mjs: python3 scripts/modele/pien.py <folder ze skanami> <folder roboczy> → public/modele/pien.webp (1024 × 2048)
import sys, os
import numpy as np
from PIL import Image
D, OUT = sys.argv[1:3]
lin = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - 0.055)
skan = lambda n, bok: lin(np.asarray(Image.open(f'{D}/textures/{n}_diff_1k.jpg').convert('RGB').resize((bok, bok), Image.LANCZOS), float) / 255)
A = np.full((2048, 1024, 3), 0.05); A[:1024] = skan('dead_tree_trunk', 1024) * 2.0; A[1024:1792, :768] = skan('tree_stump_01', 768) * 1.35
c = np.fromfile(f'{OUT}/pien-cien.raw', np.uint8).reshape(2048, 1024) / 255; A *= (0.35 + 0.65 * np.clip(c * 1.15, 0, 1))[..., None]
# Słoje: pierścienie lekko pofalowane, pęknięcia od środka, ciemny pierścień kory, poszarzałe jak drewno po zimie.
y, x = np.mgrid[0:256, 0:256] - 127.5; r = np.hypot(x, y); t = np.arctan2(y, x); g = np.random.default_rng(7); f = r + 3 * np.sin(2 * t + 1) + 1.6 * np.sin(5 * t) + 0.8 * np.sin(11 * t + r / 20)
w = 0.5 + 0.5 * np.sin(f * 0.78 + 1.5 * np.sin(f / 17)); s = np.asarray(Image.fromarray((g.random((64, 64)) * 255).astype(np.uint8)).resize((256, 256), Image.BICUBIC), float) / 255
B = np.array([0.62, 0.41, 0.21]) * (0.62 + 0.3 * w + 0.25 * s)[..., None]; B = B * 0.88 + B.mean(-1, keepdims=True) * 0.12
for k, (a, d) in enumerate([(0.4, 100), (1.9, 60), (3.3, 84), (4.6, 50), (5.5, 70)]):
    q = np.abs(np.angle(np.exp(1j * (t - a - 0.05 * np.sin(r / 9 + k))))) * r; B *= (1 - 0.75 * np.exp(-(q / (0.5 + 0.012 * r)) ** 2) * (r < d) * (r > 5))[..., None]
B[r > 108] = B[r > 108] * 0.25 + np.array([0.03, 0.02, 0.012]); A[1024:1280, 768:1024] = B
o = Image.fromarray((np.clip(srgb(A), 0, 1) * 255 + 0.5).astype(np.uint8)); p = os.path.join(os.path.dirname(__file__), '../../public/modele/pien.webp'); o.save(p, quality=82, method=6); o.save(f'{OUT}/pien-atlas.png'); print('pien.webp', os.path.getsize(p))
