# Dopisuje do src/data/szyldy.js, które projekty mają gładkie brzegi (ostatnia liczba: 1 = gładki). Tylko takie można na szerokiej witrynie przedłużyć samym kolorem.
# Czyta gotowy atlas, więc nie wymaga materiałów. Użycie: python3 scripts/szyldy/brzegi.py (zrob.mjs uruchamia go sam).
import os, re
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
obraz = lambda k: np.asarray(Image.open(os.path.join(REPO, f'public/img/szyldy-{k}.webp')).convert('L')).astype(np.int16)
Y, C = obraz('y'), obraz('c'); H = C.shape[0] // 2

def gladki(x, y, w, h):
    pola = [(Y[y + 3:y + h - 3, x + 3:x + w - 3], 16)] + [(C[g + (y + 4) // 2:g + (y + h - 4) // 2, (x + 4) // 2:(x + w - 4) // 2], 8) for g in (0, H)]
    for p, ile in pola:
        for q in (p, p[:, ::-1]):
            if q[:, :3].mean(1).std() > 9 or abs(q[:, :2].mean(1) - q[:, ile - 2:ile].mean(1)).mean() > 6: return 0
    return 1

plik = os.path.join(REPO, 'src/data/szyldy.js'); ile = [0, 0]
def wiersz(m):
    pola = m[2].split(', ')[:15]; f = gladki(*map(int, pola[1:5])); ile[f] += 1
    return f"{m[1]}[{', '.join([*pola, str(f)])}],"
s = open(plik, encoding='utf8').read(); s = re.sub(r"^(  \".*\": )\[(.*)\],$", wiersz, s, flags=re.M)
s = s.replace('barwy: tło z lewej, tło z prawej, napis, dodatek]', 'barwy: tło z lewej, tło z prawej, napis, dodatek; 1 = gładkie brzegi]')
open(plik, 'w', encoding='utf8').write(s); print('brzegi: gładkie', ile[1], 'wzorzyste', ile[0])
