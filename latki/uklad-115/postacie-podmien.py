# python3 postacie-podmien.py <ścieżka do postacie.js>: przenosi przeliczanie wiersza ruchu do uklad.js w dowolnej wersji pliku. Gdy czegoś brakuje, niczego nie zapisuje.
import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read(); zle = []
P = [
    ("import { J, ROW } from './rig.js';", "import { J } from './rig.js';\nimport { uklad, UKLAD } from './uklad.js';"),
    ("uniform sampler2D tBones, tLook;", "uniform sampler2D tLook; ${UKLAD}"),
    ("uniform float uRows, uCols; uniform vec4 uInfo", "uniform vec4 uInfo"),
    ("float y = row / uRows, q = floor(y); return textureLod(tBones, vec2((x + .5 + q * ${ROW}.) / (${ROW}. * uCols), y - q), 0.); } // nagrane ruchy leżą w dalszych kolumnach, jak w human.js", "return kosc(klatka(row), x); }"),
    ("tBones: { value: clips }, uRows: { value: clips.image.height }, uCols: { value: clips.image.width / ROW },", "...uklad(clips),"),
]
for a, b in P:
    if s.count(a) != 1: zle.append((s.count(a), a[:70]))
    s = s.replace(a, b)
if zle or 'ROW' in s.replace('uROW', ''): sys.exit(f'NIE ZAPISANO: {zle or "zostało użycie ROW"}')
open(p, 'w', encoding='utf8').write(s); print('zapisane', p)
