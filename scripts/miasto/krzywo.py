"""Koszulka KRZYWO (obraz t172): usuwa pionowe ramiona czarnego krzyża i zostawia sam pas z napisem.
Krzyż na czerwonym tle czytał się w centrum Warszawy jak symbol wojenny. Użycie: python3 -I krzywo.py wejscie.rgba wyjscie.rgba (512 × 512, RGBA)."""
import sys
import numpy as np
S = 512
a = np.fromfile(sys.argv[1], np.uint8).reshape(S, S, 4)
y, x = np.mgrid[0:S, 0:S]
# Tkanina bez nadruku: prawy i lewy brzeg obrazu, odbijany na przemian, żeby nie było szwu.
okres, w = 90, a[:, 4:94, :3].astype(np.float32)
u = (x - 150) % (2 * okres)
u = np.where(u >= okres, 2 * okres - 1 - u, u)
tlo = w[y, u]
# Pas: prosta góra i dół między ramionami (229 i 284 w środku), pochylone jak brzegi napisu.
srodek = np.abs(x - 256) / 40
gora, dol = 226 - np.clip(srodek - 1, 0, 9) * 9, 287 + np.clip(srodek - 1, 0, 9) * 9
poza = np.maximum(gora - y, y - dol)
k = np.clip(poza / 1.5, 0, 1) * (np.abs(x - 256) < 96)
wynik = a.copy()
wynik[..., :3] = np.round(a[..., :3] * (1 - k[..., None]) + tlo * k[..., None]).astype(np.uint8)
wynik.tofile(sys.argv[2])
