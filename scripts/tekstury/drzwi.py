#!/usr/bin/env python3
"""Drzwi z pobranych modeli (CC BY, docs/tekstury.md) → jedna warstwa public/tex/drzwi.webp. Model fotografujemy na wprost, więc w grze drzwi nie kosztują ani jednego trójkąta.

  python3 -I scripts/tekstury/drzwi.py <katalog z GLB i folderami *-tekstury>

Cztery pola 512 × 512: brama kamienicy, drzwi podwórkowe, drewniane drzwi z naświetlem i te same bez naświetla. Kanały jak w innych warstwach, a czwarty mówi, co to jest: 0 szyba, 0,4 malowane drewno, 0,7 jasna rama, 1 gołe drewno pod farbą."""
import json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]; N = 1024
TYP = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}


def wczytaj(plik):
    """Siatki modelu z przekształceniami węzłów: lista (położenia, uv, trójkąty)."""
    b = plik.read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; out = []

    def dane(i, c):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(TYP[a['componentType']]); krok = v.get('byteStride') or t.itemsize * c; at = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.lib.stride_tricks.as_strided(np.frombuffer(B, np.uint8, offset=at)[:(a['count'] - 1) * krok + t.itemsize * c].copy(), (a['count'], t.itemsize * c), (krok, 1)).copy().view(t).reshape(-1, c).astype(np.float64)

    def wezel(i, M):
        q = j['nodes'][i]; L = np.eye(4)
        if 'matrix' in q: L = np.array(q['matrix']).reshape(4, 4).T
        else:
            x, y, z, w = q.get('rotation', [0, 0, 0, 1]); R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
            L[:3, :3] = R * np.array(q.get('scale', [1, 1, 1])); L[:3, 3] = q.get('translation', [0, 0, 0])
        M = M @ L
        for p in j['meshes'][q['mesh']]['primitives'] if 'mesh' in q else []:
            P = dane(p['attributes']['POSITION'], 3) @ M[:3, :3].T + M[:3, 3]; out.append((P, dane(p['attributes']['TEXCOORD_0'], 2), dane(p['indices'], 1).astype(int).reshape(-1, 3)))
        for c in q.get('children', []): wezel(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: wezel(r, np.eye(4))
    return out


def na_wprost(siatki, os, kadr, tekstury, W, H):
    """Rzut prostokątny od dodatniej strony osi `os` (0 = x, 2 = z); kadr: lewa, prawa, dół, góra w jednostkach modelu."""
    gleb = np.full((H, W), -1e9); obrazy = [np.zeros((H, W, 3)) for _ in tekstury]
    for P, U, I in siatki:
        X = ((-P[:, 2] if os == 0 else P[:, 0]) - kadr[0]) / (kadr[1] - kadr[0]) * W; Y = (kadr[3] - P[:, 1]) / (kadr[3] - kadr[2]) * H; D = P[:, os]
        for t in I:
            x, y = X[t], Y[t]; pole = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); x0, x1, y0, y1 = max(0, int(x.min())), min(W, int(x.max()) + 2), max(0, int(y.min())), min(H, int(y.max()) + 2)
            if abs(pole) < 1e-9 or x0 >= x1 or y0 >= y1: continue
            gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); b = ((gx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (gy - y[0])) / pole; c = ((x[1] - x[0]) * (gy - y[0]) - (gx - x[0]) * (y[1] - y[0])) / pole; a = 1 - b - c
            z = a * D[t[0]] + b * D[t[1]] + c * D[t[2]]; m = (np.minimum(np.minimum(a, b), c) >= -1e-6) & (z > gleb[y0:y1, x0:x1]); gleb[y0:y1, x0:x1][m] = z[m]
            u, v = [(a * U[t[0], k] + b * U[t[1], k] + c * U[t[2], k])[m] % 1 for k in (0, 1)]
            for o, T in zip(obrazy, tekstury): o[y0:y1, x0:x1][m] = T[(v * T.shape[0]).astype(int) % T.shape[0], (u * T.shape[1]).astype(int) % T.shape[1]]
    return obrazy


def main(src):
    warstwa = np.zeros((4, N, N), np.float32)
    # kadr bramy: sama rama z naświetlem, od progu do nadproża
    for i, (nazwa, os, kadr) in enumerate([('wejscie-kamienica', 0, (-1.28, 1.27, -0.99, 3.26)), ('drzwi-niebieskie', 2, None), ('drzwi-drewniane', 2, (-1.0, 1.0, 0, 3.05)), ('drzwi-drewniane', 2, (-0.97, 0.97, 0, 2.42))]):
        siatki = wczytaj(src / f'{nazwa}.glb'); P = np.concatenate([p for p, _, _ in siatki]); kadr = kadr or (P[:, 0].min() + 0.01, P[:, 0].max() - 0.01, P[:, 1].min() + 0.01, P[:, 1].max() - 0.01)
        kolor, mr, norm = na_wprost(siatki, os, kadr, [np.asarray(Image.open(src / f'{nazwa}-tekstury/0{k}.webp').convert('RGB'), np.float32) / 255 for k in range(3)], N, N); kolor, mr, norm = [np.asarray(Image.fromarray((q * 255).astype(np.uint8)).resize((N // 2, N // 2), Image.BOX), np.float32) / 255 for q in (kolor, mr, norm)]
        L = (kolor ** 2.2) @ np.array([0.2126, 0.7152, 0.0722]); nasyc = (kolor.max(2) - kolor.min(2)) / np.maximum(kolor.max(2), 0.05)
        if i == 0: szyba = (kolor.max(2) < 0.30) | (mr[..., 1] < 0.25) | (kolor[..., 2] > kolor[..., 0] + 0.04); co = np.where(szyba, 0.0, np.where(nasyc > 0.35, 0.4, 0.7))
        elif i > 1: co = np.where((mr[..., 1] < 0.25) & (mr[..., 0] > 0.7) & (nasyc < 0.1), 0.0, np.where(L > 0.18, 1.0, 0.4))
        else: co = np.where(kolor[..., 2] > kolor[..., 0] + 0.08, 0.4, 1.0)
        jas = np.full(L.shape, 0.5)
        for k in (0.4, 0.7, 1.0):
            m = co == k
            if m.any(): jas[m] = np.clip(L[m] / L[m].mean() * 0.5, 0, 1)
        h = N // 2; pole = (slice(None), slice((i // 2) * h, (i // 2 + 1) * h), slice((i % 2) * h, (i % 2 + 1) * h)); warstwa[pole] = [jas, np.where(co == 0, 0.5, norm[..., 0]), np.where(co == 0, 0.5, norm[..., 1]), co]
    out = ROOT / 'public/tex/drzwi.webp'; Image.fromarray((warstwa.reshape(4 * N, N) * 255 + 0.5).astype(np.uint8)).convert('RGB').save(out, quality=88, method=6); print(out.name, out.stat().st_size // 1024, 'KB')
    return warstwa


if __name__ == '__main__': main(Path(sys.argv[1]))
