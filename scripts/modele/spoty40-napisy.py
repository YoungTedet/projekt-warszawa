# python3 -I scripts/modele/spoty40-napisy.py <folder z GLB> <folder roboczy> <folder public> [klucze…]
# Tekstury kolorów modeli do nowych spotów bez prawdziwych marek, zdjęć i napisów: w ich miejsce nasze, zmyślone. Wynik: <folder roboczy>/tekstury/<klucz>-<numer obrazu>.png (dwa razy większe, żeby napisy były ostre).
import sys, os, io, json, struct, re, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import distance_transform_edt as edt, binary_dilation as grub
import matplotlib
GLB, R, PUB = sys.argv[1:4]; KTO = sys.argv[4:]; os.makedirs(f'{R}/tekstury', exist_ok=True); FT = matplotlib.get_data_path() + '/fonts/ttf/'
def obrazy(f):  # kolejne obrazy z pliku GLB
    b = open(f'{GLB}/{f}.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n
    return [Image.open(io.BytesIO(b[o + (v := j['bufferViews'][i['bufferView']]).get('byteOffset', 0):][:v['byteLength']])).convert('RGB') for i in j['images']]
class Plotno:  # praca na obrazie odwróconym tak, żeby napisy dało się czytać; współrzędne jak w oryginale (po odwróceniu), rozdzielczość podwójna
    def __init__(s, im, flip=True): s.flip = flip; s.im = (im.transpose(Image.FLIP_TOP_BOTTOM) if flip else im).resize((im.width * 2, im.height * 2), Image.LANCZOS)
    def zaklej(s, box, bad, d=3):  # usuwa wskazane piksele, biorąc kolor najbliższych dobrych
        x0, y0, x1, y1 = (int(v * 2) for v in box); A = np.asarray(s.im).copy(); c = A[y0:y1, x0:x1] / 255; m = grub(bad(c), iterations=d); c = c[tuple(edt(m, return_distances=False, return_indices=True))]; A[y0:y1, x0:x1] = (c * 255).astype(np.uint8); s.im = Image.fromarray(A)
    def pole(s, box, kolor): ImageDraw.Draw(s.im).rectangle([v * 2 for v in box], fill=kolor)
    def napis(s, x, y, t, h, kolor, kat=0, font='DejaVuSans-Bold.ttf', szer=None):  # środek w (x, y), wysokość liter h, kat zgodnie z zegarem
        f = ImageFont.truetype(FT + font, 200); a, b, c, d = f.getbbox(t); q = Image.new('L', (c - a + 40, d - b + 40)); ImageDraw.Draw(q).text((20 - a, 20 - b), t, font=f, fill=255); k = h * 2 / (d - b); w = (szer * 2 / (c - a)) if szer else k
        q = q.resize((max(1, int(q.width * w)), max(1, int(q.height * k))), Image.LANCZOS).rotate(-kat, expand=True, resample=Image.BICUBIC); s.im.paste(Image.new('RGB', q.size, kolor), (int(x * 2 - q.width / 2), int(y * 2 - q.height / 2)), q)
    def wklej(s, im, box, kat=0): x0, y0, x1, y1 = (int(v * 2) for v in box); im = im.rotate(-kat, expand=True); s.im.paste(im.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    def zapisz(s, n): (s.im.transpose(Image.FLIP_TOP_BOTTOM) if s.flip else s.im).save(f'{R}/tekstury/{n}.png'); print(n)
def reklama(n):  # nasza plansza z atlasu grafik (docs/grafiki.md)
    x, y, a, b = (int(t) for t in re.search(rf'\b{n}: \[(\d+), (\d+), (\d+), (\d+)\]', open(f'{PUB}/../src/data/grafiki.js').read()).groups()); L = Image.open(f'{PUB}/img/grafiki-y.webp').convert('L').crop((x, y, x + a, y + b)); K = Image.open(f'{PUB}/img/grafiki-c.webp').convert('L'); h = K.height // 2; cut = lambda o: K.crop((x // 2, o + y // 2, (x + a) // 2, o + (y + b) // 2)).resize((a, b))
    return Image.merge('YCbCr', (L, cut(h), cut(0))).convert('RGB')
sat = lambda c: c.max(-1) - c.min(-1)

def budka():
    p = Plotno(obrazy('public_phone_booth')[0]); nieb = (24, 84, 150)
    for b in [(268, 839, 312, 1008), (312, 839, 364, 926), (508, 925, 551, 1016)]: p.zaklej(b, lambda c: c[..., 0] < .82, 4)
    p.napis(330, 883, 'TELEFON', 13, nieb, 90); p.napis(529, 973, 'TELEFON', 13, nieb, 90); p.napis(292, 921, 'Teleplotka Polska', 15, nieb, 90, szer=146)
    r = reklama('epies'); w, h = r.size; q = 107 / 78; c = r.crop((0, 0, w, int(w / q))) if w / h < q else r.crop(((w - int(h * q)) // 2, 0, (w + int(h * q)) // 2, h)); p.wklej(c, (236, 26, 314, 133), 90)
    for b in [(136, 120, 180, 145), (928, 82, 974, 113), (742, 128, 786, 160), (30, 896, 72, 934)]: p.zaklej(b, lambda c: (sat(c) > .1) | (c.max(-1) > .3) & (c.mean(-1).mean() < .3) | (c.mean(-1) < .3) & (c.mean(-1).mean() > .4), 4)  # naklejki
    p.pole((504, 44, 546, 97), (30, 24, 72)); p.napis(530, 71, 'KARTA', 9, (190, 200, 235), 90); p.zaklej((388, 12, 422, 42), lambda c: c.mean(-1) < .55, 3); p.napis(400, 29, 'MONETY', 5, (40, 40, 44)); p.zapisz('budka-0')
def sztanga():
    O = obrazy('olympic_barbell__plates')
    for i in (0, 3, 6, 9, 12, 15, 18):  # talerze
        p = Plotno(O[i]); jasny = i in (0, 18); d = lambda c: (c.max(-1) < .45) if jasny else (c.min(-1) > .3)
        for y in (68, 217):
            Y = 1024 - y * 2.048; p.zaklej((176, Y - 46, 406, Y + 46), d, 4); p.napis(291, Y, 'SIŁACZ', 58, (22, 22, 24) if jasny else (236, 234, 228), font='DejaVuSerif-Bold.ttf', szer=196)
        p.zapisz(f'sztanga-{i}')
    p = Plotno(O[21]); D = ImageDraw.Draw(p.im)
    for x, y in ((62, 58), (438, 438)):
        X, Y = x * 2.048, 1024 - y * 2.048
        for r, k in ((72, (72, 118, 196)), (62, (38, 66, 118)), (57, (96, 146, 224))): D.ellipse([(X - r) * 2, (Y - r) * 2, (X + r) * 2, (Y + r) * 2], fill=k)
        p.napis(X, Y - 26, '20 KG', 15, (20, 30, 56)); p.napis(X, Y + 6, 'SIŁACZ', 24, (20, 30, 56), font='DejaVuSerif-Bold.ttf', szer=92)
    p.zapisz('sztanga-21')
def maluch():
    O = obrazy('fiat_126p_maluch_-_free'); r = np.random.default_rng(2); w, h = O[1].size; n = np.asarray(Image.fromarray((r.random((h // 8, w // 8)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255; p = Plotno(O[1]); p.im = Image.fromarray(np.uint8(np.stack([34 + 26 * n, 32 + 23 * n, 30 + 20 * n], -1))); p.zapisz('maluch-1')  # podwozie bez cudzego zdjęcia
    p = Plotno(O[3]); p.pole((0, 0, 256, 256), (204, 206, 208)); p.pole((14, 14, 242, 242), (168, 30, 34)); p.pole((14, 162, 242, 242), (236, 236, 232)); p.napis(128, 90, 'KWIAT', 62, (240, 238, 232), szer=200); p.napis(128, 202, '126p', 46, (34, 34, 38), szer=128); p.zapisz('maluch-3')
    p = Plotno(O[4]); p.pole((56, 12, 498, 114), (247, 247, 244)); p.napis(278, 63, 'W0 KWIAT', 58, (20, 20, 22), szer=392); p.zapisz('maluch-4')
for n, f in dict(budka=budka, sztanga=sztanga, maluch=maluch).items():
    if not KTO or n in KTO: f()
