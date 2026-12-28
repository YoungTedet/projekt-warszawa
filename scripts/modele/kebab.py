#!/usr/bin/env python3
"""Składniki i butelki z KayKit Restaurant Bits (CC0) dla misji z kebabem → public/modele/kebab.json.
Użycie: python3 -I scripts/modele/kebab.py <folder assets/gltf z paczki>. Barwa z tekstury trafia do wierzchołków, więc gra nie pobiera obrazu."""
import json, struct, sys, pathlib
from PIL import Image
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parents[2] / 'public/modele/kebab.json'
MODELE = {'pomidor': 'food_ingredient_tomato_slice', 'salata': 'food_ingredient_lettuce_slice', 'krazki': 'food_ingredient_onion_rings', 'mieso': 'food_ingredient_steak_pieces', 'butelka': 'ketchup', 'recznik': 'papertowel', 'caly-pomidor': 'food_ingredient_tomato', 'cala-cebula': 'food_ingredient_onion', 'noz': 'knife'}
IMG = Image.open(SRC / 'restaurantbits_texture.png').convert('RGB'); W, H = IMG.size
TYP = {5126: ('f', 4), 5123: ('H', 2), 5125: ('I', 4), 5121: ('B', 1)}; ILE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def czytaj(g, bufor, i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; f, r = TYP[a['componentType']]; n = ILE[a['type']]; krok = v.get('byteStride') or r * n; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return [struct.unpack_from('<' + f * n, bufor, o + k * krok) for k in range(a['count'])]
wynik = {}
for nazwa, plik in MODELE.items():
    g = json.loads((SRC / f'{plik}.gltf').read_text()); bufor = (SRC / g['buffers'][0]['uri']).read_bytes(); p, n, c, ix = [], [], [], []
    for m in g['meshes']:
        for q in m['primitives']:
            A = q['attributes']; od = len(p) // 3
            for v in czytaj(g, bufor, A['POSITION']): p += [round(x, 3) for x in v]
            for v in czytaj(g, bufor, A['NORMAL']): n += [round(x, 2) for x in v]
            for u, w in czytaj(g, bufor, A['TEXCOORD_0']): c += IMG.getpixel((min(W - 1, int((u % 1) * W)), min(H - 1, int((w % 1) * H))))
            ix += [od + i[0] for i in czytaj(g, bufor, q['indices'])]
    wynik[nazwa] = {'p': p, 'n': n, 'c': c, 'i': ix}; print(nazwa, len(ix) // 3)
OUT.write_text(json.dumps(wynik, separators=(',', ':'))); print(OUT, OUT.stat().st_size)
