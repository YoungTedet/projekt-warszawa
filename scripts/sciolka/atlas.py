# Składa public/tex/sciolka.webp: 8 × 4 pola po 128 px. Liście ze zdjęć ambientCG (CC0), drobiazgi rysowane tutaj, bez marek.
# python3 -I scripts/sciolka/atlas.py <folder z rozpakowanymi LeafSet…_1K-JPG> <plik.png>, potem: cwebp -q 86 -alpha_q 95 -exact plik.png -o public/tex/sciolka.webp
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
N, PAD = 128, 5
random.seed(7)

def find(name, kind):
    for root, _, files in os.walk(SRC):
        for f in files:
            if f == f'{name}_1K-JPG_{kind}.jpg': return os.path.join(root, f)
    raise SystemExit(f'brak {name}')

# Pole siatki `at` (kolumna, rząd) z arkusza cols × rows → liść czubkiem w górę, obrócony o `turn` stopni, dłuższym bokiem na całe pole.
# `tint` przebarwia; `gray` zostawia samą jasność (0,27 + 1,14 · jasność, jak na drzewach), a barwę gatunku daje shader.
def leaf(name, cols, rows, at, turn=0, tint=None, gray=False, box=None):
    c = Image.open(find(name, 'Color')).convert('RGB'); o = Image.open(find(name, 'Opacity')).convert('L').resize(c.size)
    w, h = c.size[0] / cols, c.size[1] / rows; box = box or tuple(int(v) for v in (at[0] * w, at[1] * h, (at[0] + 1) * w, (at[1] + 1) * h))
    c, o = c.crop(box), o.crop(box); hard = o.point(lambda v: 255 if v > 110 else 0); b = hard.getbbox(); c, o = c.crop(b), o.crop(b)
    rgba = c.copy(); rgba.putalpha(o); rgba = rgba.rotate(turn, expand=True, resample=Image.BICUBIC); rgba = rgba.crop(rgba.getchannel('A').point(lambda v: 255 if v > 110 else 0).getbbox())
    k = (N - 2 * PAD) / max(rgba.size); a = np.asarray(rgba).astype(float); a[..., :3] *= a[..., 3:] / 255
    size = (max(1, round(rgba.size[0] * k)), max(1, round(rgba.size[1] * k))); p = np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.float32), 'F').resize(size, Image.LANCZOS)) for i in range(4)], -1)
    al = np.clip(p[..., 3:], 1, 255); rgb = np.clip(p[..., :3] * 255 / al, 0, 255); g = rgb.mean(-1, keepdims=True); mean = max(1, g[p[..., 3] > 128].mean())
    if tint: rgb = np.clip(g / mean * np.array(tint, float), 0, 255)
    if gray: v = np.clip((0.27 + 1.14 * np.clip(g / mean * 0.61, 0, 1)) / 1.41, 0, 1); rgb = np.repeat(np.where(v < .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055) * 255, 3, -1)
    out = Image.new('RGBA', (N, N)); im = Image.fromarray(np.concatenate([rgb, np.clip(p[..., 3:], 0, 255)], -1).astype(np.uint8), 'RGBA'); out.paste(im, ((N - size[0]) // 2, (N - size[1]) // 2)); return out

S = 4
def drawn(fn):
    im = Image.new('RGBA', (N * S, N * S)); fn(ImageDraw.Draw(im), N * S); return im.resize((N, N), Image.LANCZOS)
def noisy(im, amount=10):
    a = np.asarray(im).astype(float); r = np.random.default_rng(5); n = Image.fromarray((r.random((N // 6, N // 6)) * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC); a[..., :3] = np.clip(a[..., :3] + (np.asarray(n).astype(float)[..., None] - 128) / 128 * amount, 0, 255); return Image.fromarray(a.astype(np.uint8), 'RGBA')

def butt(d, n):  # niedopałek: korek i resztka bibułki z popiołem
    y, h = n * .5, n * .11; d.rounded_rectangle([n * .06, y - h, n * .58, y + h], h * .3, fill=(196, 138, 78, 255)); d.rectangle([n * .55, y - h, n * .84, y + h], fill=(222, 218, 206, 255)); d.polygon([(n * .84, y - h), (n * .94, y - h * .4), (n * .90, y + h * .7), (n * .84, y + h)], fill=(58, 54, 50, 255))
    for _ in range(60): x = random.uniform(n * .08, n * .55); q = random.uniform(-h, h * .9); d.ellipse([x, y + q, x + n * .012, y + q + n * .012], fill=(170, 112, 58, 255))
def receipt(d, n):  # paragon: same kreski, bez napisów
    d.polygon([(n * .28, n * .05), (n * .69, n * .04), (n * .72, n * .5), (n * .68, n * .95), (n * .30, n * .93), (n * .26, n * .45)], fill=(226, 224, 216, 255)); y = n * .12
    while y < n * .88: w = random.uniform(.10, .22); d.rectangle([n * .33, y, n * (.33 + w), y + n * .012], fill=(140, 140, 142, 255)); d.rectangle([n * .58, y, n * .65, y + n * .012], fill=(150, 150, 152, 255)); y += n * .045
    d.polygon([(n * .27, n * .45), (n * .72, n * .50), (n * .715, n * .56), (n * .265, n * .52)], fill=(196, 194, 188, 255))
def flyer(d, n):  # ulotka: barwne pola, bez nazwy
    d.polygon([(n * .18, n * .08), (n * .80, n * .05), (n * .83, n * .92), (n * .20, n * .95)], fill=(224, 220, 206, 255)); d.polygon([(n * .22, n * .12), (n * .77, n * .09), (n * .78, n * .46), (n * .22, n * .48)], fill=(176, 92, 66, 255)); d.ellipse([n * .38, n * .16, n * .62, n * .40], fill=(222, 186, 96, 255))
    for i, w in enumerate((.48, .40, .44, .28)): d.rectangle([n * .25, n * (.56 + i * .075), n * (.25 + w), n * (.585 + i * .075)], fill=(96, 98, 104, 255))
    d.line([(n * .19, n * .53), (n * .82, n * .50)], fill=(188, 184, 172, 255), width=int(n * .012))
def cap(d, n):  # kapsel
    p = [(n * .5 + math.cos(i / 42 * math.pi) * n * (.45 if i % 4 < 2 else .41), n * .5 + math.sin(i / 42 * math.pi) * n * (.45 if i % 4 < 2 else .41)) for i in range(84)]; d.polygon(p, fill=(120, 118, 112, 255)); d.ellipse([n * .15, n * .15, n * .85, n * .85], fill=(178, 172, 158, 255)); d.ellipse([n * .20, n * .20, n * .80, n * .80], fill=(150, 46, 40, 255)); d.arc([n * .25, n * .25, n * .75, n * .75], 190, 270, fill=(214, 140, 130, 255), width=int(n * .03))
def tissue(d, n):  # zgnieciona serwetka
    p = [(n * .5 + math.cos(t) * n * r, n * .5 + math.sin(t) * n * r) for t, r in ((i / 15 * 2 * math.pi, random.uniform(.28, .46)) for i in range(15))]
    for i in range(15): a, b = p[i], p[(i + 1) % 15]; v = random.randint(176, 232); d.polygon([a, b, (n * random.uniform(.48, .52), n * random.uniform(.48, .52))], fill=(v, v - 2, v - 8, 255))
def petal(d, n):
    d.polygon([(n * (.5 + .34 * math.sin(t) * (1 - .35 * math.cos(t))), n * (.5 - .44 * math.cos(t))) for t in (i / 40 * 2 * math.pi for i in range(40))], fill=(236, 232, 232, 255))
    for k in range(-3, 4): d.line([(n * .5, n * .9), (n * (.5 + k * .07), n * .16)], fill=(208, 200, 202, 255), width=int(n * .008))
def twig(d, n):
    d.line([(n * .06, n * .56), (n * .40, n * .49), (n * .66, n * .52), (n * .95, n * .43)], fill=(92, 72, 52, 255), width=int(n * .034), joint='curve'); d.line([(n * .40, n * .49), (n * .58, n * .32)], fill=(98, 78, 56, 255), width=int(n * .024)); d.line([(n * .66, n * .52), (n * .80, n * .66)], fill=(86, 66, 48, 255), width=int(n * .02))

G = dict(gray=True)
def lipa(box, **k): return leaf('LeafSet004', 1, 1, (0, 0), box=box, **k)  # liście nie stoją tu w równej siatce
CELLS = [  # kolejność jak POLE w src/data/sciolka.js
  lipa((652, 30, 940, 512), **G), lipa((372, 20, 646, 512), **G), leaf('LeafSet010', 2, 2, (0, 0), **G), leaf('LeafSet010', 2, 2, (1, 1), **G), leaf('LeafSet024', 3, 3, (0, 0), **G), leaf('LeafSet024', 3, 3, (1, 1), **G), leaf('LeafSet006', 2, 3, (0, 0), 90), leaf('LeafSet013', 6, 1, (2, 0)),
  leaf('LeafSet012', 2, 4, (0, 0), 90), leaf('LeafSet012', 2, 4, (0, 2), 90), leaf('LeafSet008', 2, 3, (0, 0), 90), leaf('LeafSet008', 2, 3, (1, 0), 90), lipa((100, 20, 362, 512), tint=(124, 92, 56)), leaf('LeafSet010', 2, 2, (0, 1), 0, (132, 98, 60)), leaf('LeafSet024', 3, 3, (2, 2), 0, (138, 108, 66)), leaf('LeafSet028', 4, 4, (1, 3), 270),
  leaf('LeafSet028', 4, 4, (0, 1), 270), leaf('LeafSet028', 4, 4, (3, 0), 270), leaf('LeafSet028', 4, 4, (3, 1), 270), leaf('LeafSet028', 4, 4, (2, 2), 270), leaf('LeafSet008', 2, 3, (1, 1), 90), leaf('LeafSet008', 2, 3, (0, 2), 90), leaf('LeafSet006', 2, 3, (1, 1), 90), leaf('LeafSet028', 4, 4, (1, 2), 270),
  noisy(drawn(butt)), noisy(drawn(receipt), 6), noisy(drawn(flyer), 8), noisy(drawn(cap), 14), leaf('CardboardSet001', 4, 4, (3, 1)), drawn(petal), noisy(drawn(twig), 14), noisy(drawn(tissue), 6),
]
atlas = Image.new('RGBA', (8 * N, 4 * N))
for i, c in enumerate(CELLS):  # barwa brzegu wylana poza obrys, żeby mipmapy nie ciemniały
    a = np.asarray(c).astype(float); al = a[..., 3]; rgb = a[..., :3].copy(); w = (al > 160).astype(float); fill = rgb * w[..., None]
    for r in (2, 4, 8, 16, 40):
        k = np.asarray(Image.fromarray((w * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255; f = np.stack([np.asarray(Image.fromarray(np.clip(fill[..., j], 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float) for j in range(3)], -1); m = (w < .5) & (k > .02); fill[m] = np.clip(f[m] / k[m][:, None], 0, 255); w[m] = 1
    fill[w < .5] = rgb[al > 160].mean(0); atlas.paste(Image.fromarray(np.concatenate([fill, al[..., None]], -1).astype(np.uint8), 'RGBA'), ((i % 8) * N, (i // 8) * N))
atlas.save(OUT)
