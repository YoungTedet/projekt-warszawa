#!/usr/bin/env python3
"""Atlas tekstur auta z gotowego modelu: public/modele/auta/<id>.webp (opis w docs/modele-aut.md).

  python3 scripts/auta/atlas.py <id> <plik.glb> <folder z teksturami>

Barwa w RGB, w kanale alfa połysk (0 = mat, 1 = lakier). Znaczki prawdziwych marek są zamalowane naszymi.
Układ pól musi zgadzać się z `atlas` w pliku auta (bawaria.mjs, gruchot.mjs)."""
import json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, map_coordinates

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'public/modele/auta'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
if not Path(FONT).exists(): import matplotlib; FONT = str(Path(matplotlib.get_data_path()) / 'fonts/ttf/DejaVuSans-Bold.ttf')  # Mac


def tex(folder, n, size, mode='RGB'):
    return Image.open(Path(folder) / f'{n:02d}.webp').convert(mode).resize((size, size), Image.LANCZOS)


def roundel(size, turn=0, flip=False):
    """Okrągły znak BWM: czarny pierścień, pomarańczowe i jasne ćwiartki."""
    k = 4; s = size * k; im = Image.new('RGBA', (s, s)); d = ImageDraw.Draw(im); c = s / 2
    ring = lambda r, col: d.ellipse((c - r * c, c - r * c, c + r * c, c + r * c), fill=col)
    ring(1, (196, 199, 203)); ring(0.955, (14, 15, 17)); ring(0.6, (196, 199, 203)); ring(0.565, (236, 238, 240)); r = 0.565 * c
    for a in (0, 180): d.pieslice((c - r, c - r, c + r, c + r), a, a + 90, fill=(200, 80, 30))
    font = ImageFont.truetype(FONT, int(s * 0.17))
    for ch, a in zip('BWM', (-42, 0, 42)):
        g = Image.new('RGBA', (s, s)); ImageDraw.Draw(g).text((c, c - 0.775 * c), ch, font=font, fill=(236, 238, 240, 255), anchor='mm'); im.alpha_composite(g.rotate(-a, resample=Image.BICUBIC))
    im = im.rotate(turn, resample=Image.BICUBIC).resize((size, size), Image.LANCZOS)
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im


def stamp(im, x, y, r, turn=0, flip=False):
    q = roundel(round(2 * r), turn, flip); im.paste(q.convert('RGB'), (round(x - r), round(y - r)), q.getchannel('A'))


def finish(cid, size, fields):
    """fields: [(obraz RGB, połysk albo obraz L, x, y)]."""
    a = Image.new('RGBA', size, (0, 0, 0, 255))
    for im, gloss, x, y in fields:
        q = im.convert('RGBA'); q.putalpha(gloss if isinstance(gloss, Image.Image) else Image.new('L', im.size, int(gloss * 255))); a.paste(q, (x, y))
    # Alfa 0 zgubiłaby barwę przy kompresji, więc mat zaczyna się od 8.
    b = np.asarray(a).copy(); b[..., 3] = np.maximum(b[..., 3], 8); OUT.mkdir(parents=True, exist_ok=True); f = OUT / f'{cid}.webp'
    Image.fromarray(b).save(f, quality=86, method=6, exact=True); print(f, f'{f.stat().st_size / 1024:.0f} KB', size)


def bawaria(glb, T):
    body = tex(T, 3, 1024); a = np.asarray(body).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # Trójkolorowe pasy to znak producenta: dwa odcienie niebieskiego sprowadzamy do jednego.
    blue = np.clip((b - np.maximum(r, 0.55 * g + 12)) / 40, 0, 1) * (b > r + 18); lum = np.clip(b / 235, 0.9, 1)[..., None]; to = np.array([28, 104, 226], np.float32) * lum
    a = a * (1 - blue[..., None]) + to * blue[..., None]; red = np.clip((a[..., 0] - 1.6 * np.maximum(a[..., 1], a[..., 2])) / 60, 0, 1)[..., None]; a[..., 1:] *= 1 - 0.55 * red; body = Image.fromarray(a.astype(np.uint8)); stamp(body, 448.4, 708.4, 36.4, flip=True)
    rim = tex(T, 0, 1024); d = ImageDraw.Draw(rim); box = (770 + 254 * 430 / 900, 760 + 264 * 400 / 900, 770 + 254 * 625 / 900, 760 + 264 * 520 / 900); patch = rim.crop((895, 838, 925, 856)); d.rectangle(box, fill=tuple(int(v) for v in np.asarray(patch).reshape(-1, 3).mean(0)))
    finish('bawaria', (2048, 1024), [(body, 1, 0, 0), (rim.resize((512, 512), Image.LANCZOS), 0.6, 1024, 0), (tex(T, 12, 512), 0.5, 1536, 0), (tex(T, 9, 512), 1, 1024, 512), (tex(T, 17, 512), 1, 1536, 512)])


def glb(path):
    b = Path(path).read_bytes(); n = struct.unpack_from('<I', b, 12)[0]; return json.loads(b[20:20 + n]), b[28 + n:]


def acc(j, buf, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']]; z = np.dtype(t).itemsize
    return np.ndarray((a['count'], c), t, buf, o, (v.get('byteStride') or c * z, z)).copy()


def bake(P, N, U, tri, size):
    """Położenie i normalna w każdym punkcie tekstury (układ gry), żeby rdza i łaty trafiały w prawdziwe miejsca nadwozia."""
    out = np.zeros((size, size, 6), np.float32); hit = np.zeros((size, size), bool); A = np.concatenate([P, N], 1)
    for t in tri:
        q = U[t] * size - 0.5; lo = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); hi = np.minimum(np.ceil(q.max(0)).astype(int) + 1, size - 1); a, b, c = q; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if (hi < lo).any() or abs(d) < 1e-9: continue
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); l0 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d; l1 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; l2 = 1 - l0 - l1
        w = np.s_[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1]; inside = np.minimum(np.minimum(l0, l1), l2); m = (inside > -0.02) | ((inside > -0.6) & ~hit[w]); v = l0[..., None] * A[t[0]] + l1[..., None] * A[t[1]] + l2[..., None] * A[t[2]]; out[w][m] = v[m]; hit[w] |= inside > -0.02
    return out[..., :3], out[..., 3:], hit


GRID = np.random.default_rng(7).random((48, 48, 48), np.float32)


def noise(p, f, octaves=4):
    """Szum przestrzenny 0…1 z interpolacją, bez szwów między płatami tekstury."""
    s = np.zeros(p.shape[:-1], np.float32); w = 0
    for k in range(octaves): s += map_coordinates(GRID, np.moveaxis(p * f * 2 ** k + 5.3 * k, -1, 0), order=1, mode='grid-wrap') * 0.55 ** k; w += 0.55 ** k
    return s / w


def ramp(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def gruchot(path, T):
    """Czerwone auto po przejściach: spłowiały lakier, drzwi i błotnik z innych aut, rdza przy nadkolach, progach i krawędziach."""
    S = 1536; j, buf = glb(path); p = next(p for m in j['meshes'] for p in m['primitives'] if j['materials'][p['material']]['name'].endswith('PAINT')); P, N, U = (acc(j, buf, p['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')); tri = acc(j, buf, p['indices']).reshape(-1, 3)
    P, N, hit = bake(np.stack([P[:, 2] + 0.059, P[:, 1], -P[:, 0]], 1), np.stack([N[:, 2], N[:, 1], -N[:, 0]], 1), U, tri, S); x, y, z = P[..., 0], P[..., 1], P[..., 2]; up = N[..., 1]; side = np.abs(z) > 0.6
    big, mid, fine = noise(P, 2.3), noise(P, 9), noise(P, 60, 3); mix = lambda a, b, t: a + (b - a) * t[..., None]; col = np.empty((S, S, 3), np.float32); col[:] = (126, 24, 20)
    # Słońce wyjadło lakier z góry: blaknie, matowieje i łuszczy się płatami do podkładu.
    fade = ramp(0.35, 0.95, up) * ramp(0.3, 0.62, big + 0.12); col = mix(col, np.array([158, 86, 74], np.float32), fade * 0.75); peel = ramp(0.6, 0.63, mid * 0.55 + big * 0.55) * ramp(0.6, 0.9, up); col = mix(col, np.array([148, 142, 134], np.float32), peel); gloss = 0.8 - 0.5 * fade - 0.25 * peel
    # Prawe drzwi z granatowego auta, lewy przedni błotnik w podkładzie, klapa z tyłu ciemniejsza.
    door = side & (z > 0) & (x > -0.402) & (x < 0.812) & (y > 0.272) & (y < 0.86); col[door] = (34, 50, 82); gloss = np.where(door, 0.75, gloss)
    wing = (z < -0.55) & (x > 0.812) & (y > 0.46) & (y < 0.9) & (x < 1.99); col[wing] = np.stack([112 + 14 * big, 112 + 13 * big, 108 + 12 * big], -1)[wing]; gloss = np.where(wing, 0.22, gloss)
    # Rdza: nadkola, progi, dół drzwi, krawędź maski i luźne ogniska.
    arch = np.maximum.reduce([1 - np.abs(np.hypot(x - w, y - 0.311) - 0.335) / 0.13 for w in (-1.18, 1.41)]) * side; sill = (1 - (y - 0.17) / 0.17) * ((np.abs(z) > 0.55) & (np.abs(x) < 1.1)); low = (1 - (y - 0.275) / 0.12) * (side & (x > -0.4) & (x < 0.81) & (y > 0.27)); lip = (1 - np.abs(x - 1.98) / 0.09) * (up > 0.3) * (np.abs(z) < 0.68) * 0.75
    spots = np.maximum.reduce([1 - np.linalg.norm((P - np.array(c)) / r, axis=-1) for c, r in [((-1.75, 0.72, -0.8), 0.24), ((-0.75, 0.62, 0.85), 0.2), ((1.55, 0.88, 0.35), 0.17), ((1.2, 0.93, -0.3), 0.13), ((-0.3, 1.34, 0.3), 0.2), ((0.35, 1.31, -0.42), 0.14), ((-1.95, 0.95, 0.35), 0.22), ((-2.1, 0.4, -0.5), 0.26), ((2.05, 0.3, 0.55), 0.22), ((0.3, 0.62, -0.85), 0.12), ((-1.95, 0.62, 0.8), 0.15)]])
    r = np.clip(np.maximum.reduce([arch * 0.95, sill, low * 0.85, lip, spots * 0.9]), 0, 1); r = r * 0.95 + (mid - 0.5) * 1.15 * (r > 0.02) + (fine - 0.5) * 0.25; rust = ramp(0.36, 0.43, r); deep = ramp(0.55, 0.85, r); halo = ramp(0.22, 0.37, r) * (1 - rust)
    col = mix(col, np.array([112, 60, 38], np.float32), halo * 0.5); tone = mix(mix(np.array([134, 66, 26], np.float32) + 0 * col, np.array([82, 38, 20], np.float32), ramp(0.35, 0.65, noise(P, 26))), np.array([26, 15, 11], np.float32), deep * 0.75) * (0.75 + 0.5 * fine[..., None]); col = mix(col, tone, rust); gloss = gloss * (1 - rust) + 0.03 * rust
    # Zacieki pod ogniskami, brud od dołu i rysy na boku.
    streak = noise(np.stack([x * 22, y * 1.2, z * 22], -1), 1, 2); run = ramp(0.6, 0.78, streak) * side * ramp(0.85, 0.35, y) * 0.35; col = mix(col, np.array([96, 56, 34], np.float32), run); dirt = ramp(0.6, 0.18, y) * (0.35 + 0.5 * big); col = mix(col, np.array([74, 64, 52], np.float32), dirt * 0.75); gloss *= 1 - 0.8 * dirt
    for y0, a, b, s, w in [(0.69, -0.35, 0.75, 0.03, 0.0035), (0.655, -0.2, 0.5, 0.05, 0.0025), (0.74, -1.7, -0.95, -0.04, 0.003)]: m = (z < -0.6) & (x > a) & (x < b) & (np.abs(y - y0 - s * (x - a) - 0.006 * np.sin(x * 9)) < w); col[m] = (176, 170, 162)
    ao = np.asarray(tex(T, 0, S)).astype(np.float32)[..., 0] / 255; col *= (0.45 + 0.55 * ramp(0.25, 0.8, ao))[..., None]
    # Tło między płatami dostaje barwę najbliższego płata, żeby przy pomniejszaniu nie wychodziły jasne szwy.
    i = distance_transform_edt(~hit, return_distances=False, return_indices=True); col, gloss = col[tuple(i)], gloss[tuple(i)]; body = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)); shine = Image.fromarray((np.clip(gloss, 0, 1) * 255).astype(np.uint8))
    rim = tex(T, 6, 1024); stamp(rim, 420.5, 572, 137.5, 195, True); a = np.asarray(rim).astype(np.float32); yy, xx = np.mgrid[0:1024, 0:1024] / 1024; n = noise(np.stack([xx, yy, 0 * xx], -1).astype(np.float32), 14); k = ramp(0.5, 0.66, n); a = mix(a * 0.72, np.array([92, 52, 30], np.float32), k * 0.8); rim = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)
    sign = Image.new('RGB', (512, 512), (178, 180, 182)); stamp(sign, 181, 181, 176, 47, True)
    finish('gruchot', (2048, 1536), [(body, shine, 0, 0), (rim, 0.4, 1536, 0), (tex(T, 4, 512), 1, 1536, 512), (sign.resize((256, 256), Image.LANCZOS), 0.8, 1536, 1024), (tex(T, 15, 256), 0.3, 1792, 1024), (tex(T, 12, 256), 0.3, 1536, 1280)])


def neutral(a, f):
    """Lakier z tekstury → jasna szarość (barwę da gra, każdemu autu inną) i maska lakieru w alfie; reszta (plastik, chrom, lampy) zostaje."""
    p = np.array(f['paint'], np.float32); mx, mn = a.max(-1), a.min(-1); v = mx / p.max()
    if f.get('grey'): mask = ramp(5, 11, mx) * ramp(70, 48, mx) * ramp(14, 8, mx - mn)
    else:
        h = lambda c: np.degrees(np.arctan2(1.7320508 * (c[..., 1] - c[..., 2]), 2 * c[..., 0] - c[..., 1] - c[..., 2])); d = np.abs((h(a) - h(p) + 180) % 360 - 180); sat = (mx - mn) / np.maximum(mx, 1); sp = (p.max() - p.min()) / p.max()
        mask = ramp(f.get('hue', 28) * 1.5, f.get('hue', 28) * 0.8, d) * ramp(sp * 0.3, sp * 0.55, sat) * ramp(4, 14, mx - mn)
    g = np.clip(v, 0, 1.15) ** f.get('gamma', 0.55) * 232; return a * (1 - mask[..., None]) + np.minimum(g, 250)[..., None] * mask[..., None], mask


def cavity(T, n, size):
    """Szczeliny drzwi i przetłoczenia, które model ma tylko w mapie normalnych, jako przyciemnienie."""
    q = np.asarray(tex(T, n, size)).astype(np.float32) / 127.5 - 1; t = np.hypot(q[..., 0], q[..., 1]); return 1 - 0.6 * ramp(0.12, 0.6, t)


def sign(mark, word, dark=False):
    """Pasek 512 × 128: okrągły znak (128 × 128) i napis na klapę. Tło napisu to lakier (dark: czarna klapa), więc zlewa się z autem."""
    k = 4; c = Image.new('L', (128 * k, 128 * k)); d = ImageDraw.Draw(c); F = lambda s: ImageFont.truetype(FONT, int(s * k)); im = Image.new('RGB', (512, 128), (24, 24, 26) if dark else (232, 232, 232)); al = Image.new('L', (512, 128), 90 if dark else 255)
    q = Image.new('RGB', (128 * k, 128 * k), (188, 191, 195)); e = ImageDraw.Draw(q); e.ellipse((9 * k, 9 * k, 119 * k, 119 * k), fill=(26, 28, 32))
    if len(mark) == 2:
        for ch, y in zip(mark, (42, 84)): e.text((64 * k, y * k), ch, font=F(50 if ch == 'W' else 46), fill=(214, 217, 220), anchor='mm')
    else: e.text((64 * k, 65 * k), mark, font=F(84), fill=(214, 217, 220), anchor='mm')
    im.paste(q.resize((128, 128), Image.LANCZOS), (0, 0)); al.paste(90, (0, 0, 128, 128)); m = Image.new('L', (384 * k, 128 * k)); d = ImageDraw.Draw(m); s = 100
    while d.textlength(word, font=F(s)) > 372 * k: s -= 2
    d.text((192 * k, 64 * k), word, font=F(s), fill=255, anchor='mm'); m = m.resize((384, 128), Image.LANCZOS); im.paste((150, 153, 157), (128, 0), m); al.paste(40, (128, 0), m); return im, al


def flota(cid, T):
    """Auta z ruchu: układ pól w atlasy.json (czyta go też flota.mjs)."""
    A = json.loads((HERE / 'atlasy.json').read_text())[cid]; out = []
    if 'pack' in A:
        body, tb, _, _, tw = A['pack']; A = {'size': [1536, 1024], 'fields': {body: {**A, 'tex': tb, 'box': [0, 0, 1024, 1024]}, 'o': {'tex': 6, 'box': [1024, 0, 512, 512], 'gloss': 1}, 'w': {'tex': tw, 'box': [1024, 512, 512, 512], 'gloss': 0.45}}}
    for name, f in A['fields'].items():
        x, y, w, h = f['box']; a = np.asarray(tex(T, f['tex'], w)).astype(np.float32); al = np.full(a.shape[:2], f.get('gloss', 0.15), np.float32)
        for x0, y0, x1, y1 in f.get('cover', []): a[y0:y1, x0:x1] = np.median(a[y0:y1, x0:x1].reshape(-1, 3), 0)  # cudze napisy
        if f.get('white'): mask = ramp(70, 130, a.max(-1)) * ramp(34, 16, a.max(-1) - a.min(-1)); a = a * (1 - mask[..., None]) + np.minimum(255 * (a.max(-1) / 215) ** 0.6, 250)[..., None] * mask[..., None]; al = np.maximum(mask, 0.12)
        elif 'paint' in f:
            b, mask = neutral(a, f)
            if f.get('keep'): b = b * (1 - mask[..., None] * f['keep']) + a * mask[..., None] * f['keep']
            a = b; al = np.maximum(mask, 0.12)
        if 'normal' in f: a = a * cavity(T, f['normal'], w)[..., None]
        out.append((Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), Image.fromarray((np.clip(al, 0, 1) * 255).astype(np.uint8)), x, y))
    if 'sign' in A: im, al = sign(*A['sign']); out.append((im, al, *A['at']))
    finish(cid, tuple(A['size']), out)


def karetka(path, T):
    """Karetka zostaje żółta: angielskie napisy zamalowane, w ich miejscu AMBULANS. Tekstura jest zapisana do góry nogami, więc napisy robimy na odwróconej."""
    S = 1024; im = tex(T, 2, S).transpose(Image.FLIP_TOP_BOTTOM); d = ImageDraw.Draw(im); Y = im.getpixel((620, S - 200)); k = 4
    for x0, y0, x1, y1, turn in [(364, 86, 596, 118, 0), (708, 223, 872, 248, 0), (70, 346, 301, 379, 0), (81, 550, 117, 794, 90), (28, 898, 416, 952, 0)]:  # turn 90 = maska: napis lustrzany i prosty, czytelny w lusterku auta przed karetką
        y0, y1 = S - y1, S - y0; d.rectangle((x0, y0, x1, y1), fill=Y); w, h = (y1 - y0, x1 - x0) if turn else (x1 - x0, y1 - y0); m = Image.new('L', (w * k, h * k)); e = ImageDraw.Draw(m); s = h * k * 1.2
        while e.textlength('AMBULANS', font=ImageFont.truetype(FONT, int(s))) > w * k * 0.94: s -= 2
        e.text((w * k / 2, h * k / 2), 'AMBULANS', font=ImageFont.truetype(FONT, int(s)), fill=255, anchor='mm'); m = m.rotate(turn, expand=True).resize((x1 - x0, y1 - y0), Image.LANCZOS); m = m.transpose(Image.FLIP_LEFT_RIGHT) if turn else m; im.paste((214, 40, 22), (x0, y0), m)
    a = np.asarray(im); near = distance_transform_edt(a.max(-1) < 12, return_distances=False, return_indices=True); im = Image.fromarray(a[tuple(near)])  # czarne tło między płatami dawało z daleka ciemne szwy
    im = im.transpose(Image.FLIP_TOP_BOTTOM); finish('karetka', (S, S), [(im, 1, 0, 0)])


if __name__ == '__main__':
    if sys.argv[1] in ('bawaria', 'gruchot', 'karetka'): globals()[sys.argv[1]](sys.argv[2], sys.argv[3])
    else: flota(sys.argv[1], sys.argv[3])
