# Tekstura do spoty40-b-posag.mjs: python3 -I scripts/modele/spoty40-b-posag.py <folder ze skanem> <folder roboczy> → public/modele/spoty40-b-posag.webp (1024 × 1024)
import sys, os
import numpy as np
from PIL import Image
D, OUT = sys.argv[1:3]
lin = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - 0.055)
im = lambda n: np.asarray(Image.open(f'{D}/textures/gothic_statue_{n}_1k.jpg').convert('RGB'), float) / 255
A = lin(im('diff')); s = A.mean(-1, keepdims=True)
# Piaskowiec po wstępnym myciu: jaśniejszy, mech tylko w zagłębieniach.
k = np.clip((s - 0.02) / 0.3, 0, 1) ** 0.55; jasny = np.array([0.56, 0.50, 0.40]) * (0.3 + 0.85 * k); A = A * 1.9 * 0.42 + jasny * 0.58
c = np.fromfile(f'{OUT}/posag-cien.raw', np.uint8).reshape(1024, 1024) / 255; ao = im('arm')[..., 0]; A *= ((0.35 + 0.65 * np.clip(c * 1.2, 0, 1)) * (0.45 + 0.55 * ao))[..., None]
# Drobny relief z mapy normalnych: lekkie światło z góry i z przodu, bo siatka w grze jest uproszczona.
n = im('nor_gl') * 2 - 1; A *= np.clip(1 + 0.35 * (n[..., 1] * 0.6 + n[..., 0] * 0.4), 0.6, 1.4)[..., None]
o = Image.fromarray((np.clip(srgb(A), 0, 1) * 255 + 0.5).astype(np.uint8)); p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/modele/spoty40-b-posag.webp'); o.save(p, quality=82, method=6); print('spoty40-b-posag.webp', os.path.getsize(p))
