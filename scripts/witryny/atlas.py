# Składa plakaty witryn (rzędy PNG z zrob.mjs) w dwa pliki: jasność i barwa w połowie rozdzielczości (Cb nad Cr), tak jak zdjęcia towaru.
# Krycie siedzi w jasności (czyta je sWlasny w shopfront.js): napisy z folii to samo krycie, w naklejkach 0 oznacza szybę, a treść zaczyna się od 0,12.
import json, sys, glob, os
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
kat, wyjscie = sys.argv[1:3]; O = json.load(open(os.path.join(kat, 'opis.json'))); A, w, h, kol = O['A'], O['w'], O['h'], O['kol']; pad = A['pad']; H, W = A['h'], A['w']
Y = np.zeros((H, W), np.uint8); C = np.full((H, W // 2), 128, np.uint8); m = pad // 2; nr = 0
for plik in sorted(glob.glob(os.path.join(kat, '*.png'))):
    rzad = Image.open(plik).convert('RGBA'); n = min(kol, O['n'] - nr); sw = rzad.width / n
    for i in range(n):
        p = rzad.crop((round(i * sw), 0, round((i + 1) * sw), rzad.height)); klej = nr < O['kl']
        a = np.asarray(p, np.float32) / 255; al = a[..., 3:]; mal = lambda q: np.stack([np.asarray(Image.fromarray(q[..., k]).resize((w, h), Image.LANCZOS)) for k in range(q.shape[2])], -1)
        kr = np.clip(mal(al), 0, 1); rgb = np.clip(mal(a[..., :3] * al) / np.maximum(kr, 1e-3), 0, 1)
        if klej: # pod przezroczystym tłem barwa z brzegu, żeby krawędź nie miała obwódki
            tl, kk = rgb * kr, kr.copy()
            for r in (1, 2, 4, 8, 16, 32):
                s1, k1 = tl.copy(), kk.copy()
                for dx, dy in ((r, 0), (-r, 0), (0, r), (0, -r)): s1 += np.roll(tl, (dy, dx), (0, 1)); k1 += np.roll(kk, (dy, dx), (0, 1))
                z = kk < 0.5; tl = np.where(z, s1, tl); kk = np.where(z, k1, kk)
            rgb = np.where(kr > 0.98, rgb, np.clip(tl / np.maximum(kk, 1e-3), 0, 1))
        pole = lambda q: np.pad(q, ((m, pad - m), (m, pad - m), (0, 0)), 'edge'); rgb, kr = pole(rgb), pole(kr); y = rgb @ np.array([0.299, 0.587, 0.114], np.float32); jas = y if not klej else kr[..., 0] if nr < O['lit'] else np.where(kr[..., 0] < 0.5, 0, 0.12 + 0.88 * y * np.clip(kr[..., 0] * 1.6 - 0.6, 0, 1))
        cb, cr = 0.50196 + (rgb[..., 2] - y) / 1.772, 0.50196 + (rgb[..., 0] - y) / 1.402; X, Z = (nr % kol) * (w + pad), (nr // kol) * (h + pad)
        Y[Z:Z + h + pad, X:X + w + pad] = np.round(jas * 255)
        for q, g in ((cb, 0), (cr, H // 2)): # połowa rozdzielczości na siatce całego atlasu, więc liczona z całego pola wyrównanego do parzystych
            x0, z0 = X % 2, Z % 2; q = np.pad(q, ((z0, (h + pad + z0) % 2), (x0, (w + pad + x0) % 2)), 'edge'); q = (q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2]) / 4; r, c = q.shape
            C[g + Z // 2:g + Z // 2 + r, X // 2:X // 2 + c] = np.clip(np.round(q * 255), 0, 255)
        nr += 1
for obraz, nazwa, q in ((Y, 'witryny-y.webp', 82), (C, 'witryny-c.webp', 84)):
    f = os.path.join(wyjscie, nazwa); Image.fromarray(obraz).save(f, quality=q, method=6); print(nazwa, obraz.shape[1], 'x', obraz.shape[0], os.path.getsize(f) // 1024, 'kB')
