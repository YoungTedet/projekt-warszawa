# python3 scripts/modele/spoty-atlas.py <folder roboczy> <spoty|zamek|spoty40> <folder public> → <grupa>.png i .rgba w folderze roboczym, modele/<grupa>.dat (gzip: nagłówek JSON, potem bufory).
import sys, os, json, gzip, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, uniform_filter, gaussian_filter
Image.MAX_IMAGE_PIXELS = None
R, G, PUB = sys.argv[1:4]
# pole atlasu: [x, y, bok]; kontener zajmuje tylko lewe 600 px swojego pola, więc obok stoi kolumna drobnych
SLOTS = dict(
    spoty=(2048, 4096, dict(koparka=(0, 0, 1024), ciezarowka=(1024, 0, 1024), kontener=(0, 1024, 1024), paleta=(1024, 1024, 1024), rusztowanie=(0, 2048, 512), rury=(512, 2048, 512), skrzynia=(1024, 2048, 512), glosniki=(1536, 2048, 512), kratownica=(0, 2560, 512), najazd=(512, 2560, 512), rampa=(1024, 2560, 512), rurka=(1536, 2560, 512),
        wozek=(0, 3072, 512), paleciak=(512, 3072, 512), lezak=(1024, 3072, 512), przyczepa=(1536, 3072, 512), plyty=(0, 3584, 512), slup=(512, 3584, 512), beben=(1024, 3584, 512), bariera=(1536, 3584, 512), tory=(640, 1024, 256), materac=(640, 1280, 256), liny=(640, 1536, 256), namiot=(640, 1792, 256), stojak=(896, 1024, 128))),
    zamek=(2048, 1536, dict(portal=(0, 0, 1024), powoz=(1024, 0, 512), lodka=(1536, 0, 512), barka=(1024, 512, 512), lampa=(1536, 512, 512), bruk=(0, 1024, 512), latarnia=(512, 1024, 256))),
    # wolne pola 512 × 512 czekają na fotel (512, 3584), zjeżdżalnię (1024, 3584) i kajak (1536, 3584)
    spoty40=(2048, 4096, dict(maluch=(0, 0, 1024), fortepian=(1024, 0, 1024), skarbiec=(0, 1024, 1024), budka=(1024, 1024, 1024), beczka=(0, 2048, 512), wozek_sklepowy=(512, 2048, 512), kon=(1024, 2048, 512), opony=(1536, 2048, 512), tlumik=(0, 2560, 512), sztanga=(512, 2560, 512), konik=(1024, 2560, 512), antena=(1536, 2560, 512),
        rozek=(0, 3072, 512), ul=(512, 3072, 512), zawor=(1024, 3072, 512), dzwon=(1536, 3072, 512), wanna=(0, 3584, 512))))
W, H, SLOT = SLOTS[G]
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 0, None) ** (1 / 2.4) - .055)
near = lambda C, bad: C[tuple(edt(bad, return_distances=False, return_indices=True))]
def PLAKAT(x, y, a, b):  # wycinek atlasu reklam: jasność w pełnej wielkości, barwa w połowie (Cr u góry pliku, Cb na dole)
    L = Image.open(f'{PUB}/img/grafiki-y.webp').convert('L').crop((x, y, x + a, y + b)); K = Image.open(f'{PUB}/img/grafiki-c.webp').convert('L'); h = K.size[1] // 2; cut = lambda o: K.crop((x // 2, o + y // 2, (x + a) // 2, o + (y + b) // 2)).resize((a, b))
    return np.asarray(Image.merge('YCbCr', (L, cut(h), cut(0))).convert('RGB')) / 255
def paint(k, C, P, ok):
    r, g, b = C[..., 0], C[..., 1], C[..., 2]; lum = C.mean(-1); sat = C.max(-1) - C.min(-1)
    if k == 'ciezarowka': bad = (b > r + .03) & (b > .3) & (sat > .05); bad = uniform_filter(bad.astype(float), 7) > .02; C = near(C, bad & (lum > .25))  # śnieżynka
    if k == 'koparka':
        red = (r > g * 1.7) & (r > .35); a = uniform_filter(red.astype(float), 41); bad = (a > .3) & ok & (((lum > .36) & (sat < .3)) | ((lum > .5) & ~red)); bad = uniform_filter(bad.astype(float), 7) > .04; C = near(C, bad | ~red & (a > .3) & (lum > .5))  # napisy producenta
    if k == 'rurka': bad = (lum > .28) & (sat < .2) & (P[..., 2] < .5) & (abs(P[..., 1]) > .1) & (abs(P[..., 0] * NAPIS[0] - 2) < .75) & (P[..., 1] * NAPIS[1] > 0); bad = uniform_filter(bad.astype(float), 5) > .01; C = near(C, bad)  # nazwa sklepu
    if k == 'rampa':
        drum = (r > .4) & (b > .4) & (g < .35); drum = uniform_filter(drum.astype(float), 3) > .02; n = gaussian_filter(np.random.default_rng(3).random(r.shape), 5); n = (n - n.min()) / np.ptp(n); C = C * [.86, .84, .8]
        y = P[..., 1]; rib = .82 + .3 * (np.abs((y * 5.2) % 1 - .5) < .06); blue = np.array([.16, .27, .36]) * rib[..., None]; rust = np.array([.34, .2, .12]); m = np.clip((n - .52) * 6, 0, 1)[..., None]; C = np.where(drum[..., None], blue * (1 - m) + rust * m, C)
    if k == 'slup':  # prawdziwe plakaty zakrywają nasze zmyślone (scripts/grafiki)
        import re; src = open(f'{PUB}/../src/data/grafiki.js').read(); names = 'syreny kran slon neon tram stereo kino palma syrena bazyliszek sodowa mleczny cegla marmury palac telewizja szyby schody okienko taras kartki'.split()
        rad = np.hypot(P[..., 0], P[..., 1]); face = ok & (rad > .6) & (rad < .73) & (P[..., 2] > .3) & (P[..., 2] < 3.36); u = (np.arctan2(P[..., 1], P[..., 0]) / (2 * np.pi) + .5) * 7; v = (3.3 - P[..., 2]) / 1.0; q, w = np.clip(u.astype(int), 0, 6), np.clip(v.astype(int), 0, 2); fu, fv = u - q, np.clip(v - w, 0, 1); C = C.copy(); C[face] = [.78, .76, .72]
        for i, n in enumerate(names):
            x, y, a, b = (int(t) for t in re.search(rf'\b{n}: \[(\d+), (\d+), (\d+), (\d+)\]', src).groups()); im = PLAKAT(x, y, a, b); m = face & (q + 7 * w == i) & (fu > .04) & (fu < .96) & (fv > .03) & (fv < .97); C[m] = im[np.clip(((fv[m] - .03) / .94 * b).astype(int), 0, b - 1), np.clip(((fu[m] - .04) / .92 * a).astype(int), 0, a - 1)] * .92
    return C
DRUGA = dict(fortepian='klawiatura', dzwon='dzwon_belka')
if G == 'spoty40': sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from spoty40_farby import maluj
NAPIS = (1, 1)  # po której stronie rurki jest nazwa sklepu
A = np.zeros((H, W, 3)); parts = []; at = 0; head = {}
def put(a):
    global at; b = a.tobytes(); b += bytes(-len(b) % 4); o = at; parts.append(b); at += len(b); return o
for k, (X, Y, N) in SLOT.items():
    if G == 'spoty40' and not os.path.exists(f'{R}/{k}.npz'): print('brak', k); continue
    z = np.load(f'{R}/{k}.npz'); P = z['xyz']; ok = np.abs(P).sum(-1) > 1e-6; C = np.clip(srgb(z['kolor'][..., :3]), 0, 1); C = paint(k, C, P, ok) if G != 'spoty40' else maluj(k, C, z, ok)
    if z['ao'].min() < 1 and k != 'namiot': C = C * (.5 + .5 * np.clip(z['ao'], 0, 1) ** .7)[..., None]
    C = near(C, ~ok); n0 = C.shape[0]; C = np.asarray(Image.fromarray((np.clip(C, 0, 1) * 255).round().astype(np.uint8)).resize((N, N), Image.LANCZOS)) / 255 if n0 != N else C
    A[Y:Y + N, X:X + N] = C; q = max(max(abs(z[f'p{i}']).max() for i in range(3)) / 32700, 1e-5)
    for K, cz in ((k, 0), (DRUGA[k], 1)) if 's0' in z else ((k, 0),):  # druga część: ten sam układ, tekstura i pole atlasu, osobny klucz
        L = []; ile = [(slice(None, int(z[f's{i}']) * 3), slice(int(z[f's{i}']) * 3, None))[cz] if 's0' in z else slice(None) for i in range(3)]
        for i in range(3):
            V = np.c_[np.round(z[f'p{i}'][ile[i]] / q), np.round(z[f'n{i}'][ile[i]] * 127), np.round((z[f'u{i}'][ile[i]] * N + [X, Y]) / [W, H] * 65535)].astype(np.int32); U, I = np.unique(V, axis=0, return_inverse=True); I = I.reshape(-1, 3)
            I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; assert len(U) < 65536, k
            L.append(dict(v=len(U), i=I.size, p=put(U[:, :3].astype(np.int16)), n=put(U[:, 3:6].astype(np.int8)), u=put(U[:, 6:].astype(np.uint16)), x=put(I.astype(np.uint16))))
        p0 = z['p0'][ile[0]]; a, b = p0.min(0), p0.max(0); head[K] = dict(q=q, min=[round(float(x), 3) for x in a], max=[round(float(x), 3) for x in b], lod=L); print(K, [l['i'] // 3 for l in L], [l['v'] for l in L])
Image.fromarray((np.clip(A, 0, 1) * 255).round().astype(np.uint8)).save(f'{R}/{G}.png'); h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); D = gzip.compress(len(h).to_bytes(4, 'little') + h + b''.join(parts), 9, mtime=0); open(f'{PUB}/modele/{G}.dat', 'wb').write(D); print(f'{G}.dat', len(D)); open(f'{R}/{G}.rgba', 'wb').write(Image.open(f'{R}/{G}.png').convert('RGBA').tobytes())
