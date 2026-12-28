#!/usr/bin/env python3
"""Litery ą ę Ą Ę do pikselowej czcionki ekranu partii. W Press Start 2P ogonek mieści się w polu 8 × 8 kosztem litery i „ę” wygląda jak znak zapytania,
więc tu powstaje mały plik z tymi czterema literami: zwykłe a, e, A, E z ogonkiem pod linią pisma. Licencja OFL zabrania używać nazwy oryginału w przeróbce, stąd inna nazwa w pliku.
Uruchom: python3 scripts/karty-ogonki.py ŹRÓDŁO.woff2 (podzbiór latin z paczki @fontsource/press-start-2p)"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.subset import Subsetter

f = TTFont(sys.argv[1]); mapa = f.getBestCmap(); px = f['head'].unitsPerEm // 8; gl, hm = f['glyf'], f['hmtx']; nowe = {}
for z, baza, x in [('ą', 'a', 5), ('ę', 'e', 4), ('Ą', 'A', 5), ('Ę', 'E', 5)]:
    g = mapa[ord(baza)]; pen = TTGlyphPen(None); r = DecomposingRecordingPen(f.getGlyphSet()); f.getGlyphSet()[g].draw(r); r.replay(pen)
    for a, b, w in [(x, -1, 1), (x, -2, 2)]:  # ogonek: jeden piksel w dół i dwa w prawo
        pen.moveTo((a * px, b * px)); pen.lineTo((a * px, (b + 1) * px)); pen.lineTo(((a + w) * px, (b + 1) * px)); pen.lineTo(((a + w) * px, b * px)); pen.closePath()
    n = f'ogonek{ord(z)}'; gl[n] = pen.glyph(); hm[n] = hm[g]; nowe[ord(z)] = n
for t in f['cmap'].tables:
    if t.isUnicode(): t.cmap.update(nowe)
s = Subsetter(); s.populate(unicodes=list(nowe)); s.options.layout_features = []; s.subset(f)
for n in f['name'].names:
    if n.nameID in (1, 3, 4, 6, 16): n.string = 'Ogonki8' if n.nameID == 6 else 'Ogonki 8'
f.flavor = 'woff2'; cel = Path(__file__).resolve().parent.parent / 'src/karty/czcionki/ogonki-8.woff2'; f.save(cel); print(cel, cel.stat().st_size)
