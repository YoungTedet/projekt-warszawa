# Malowanie tekstur modeli z grupy spoty40 (używa tego spoty-atlas.py): stal, rdza, brud, napisy. Marki są zmyślone.
# C to kolor sRGB (0–1), P położenie (x wzdłuż, y w bok, z w górę, metry), N normalna modelu, A cień zagłębień, ok piksele zajęte.
import numpy as np, matplotlib
from PIL import Image, ImageDraw, ImageFont
FT = matplotlib.get_data_path() + '/fonts/ttf/'
def szum(P, f, s=0):  # płynny szum 0–1 z siatki; f: gęstość na metr, liczba albo (x, y, z)
    Q = P * np.asarray(f, float) + 100.5 + s * 7.13; i = np.floor(Q).astype(np.int64); t = Q - i; t = t * t * (3 - 2 * t); out = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2]); k = i + o; h = (k[..., 0] * 374761393 + k[..., 1] * 668265263 + k[..., 2] * 2147483647 + s * 974711) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; h = (h ^ (h >> 16)) & 0xffff; out = out + h / 65535 * np.prod(np.where(o, t, 1 - t), axis=-1)
    return out
gladko = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda A, B, m: A * (1 - m[..., None]) + np.asarray(B, float) * m[..., None]
def chmura(P, f, s=0): return .5 * szum(P, f, s) + .3 * szum(P, np.asarray(f) * 2.3, s + 1) + .2 * szum(P, np.asarray(f) * 5.1, s + 2)
def odbicie(N, os='z'):  # udawane odbicia otoczenia: pasy jaśniejsze i ciemniejsze zależnie od kierunku ściany
    a = np.arctan2(N[..., 1], N[..., 0]) if os == 'z' else np.arctan2(N[..., 2], N[..., 1]); r = np.hypot(N[..., 0], N[..., 1]) if os == 'z' else np.hypot(N[..., 2], N[..., 1]); return 1 + r * (.13 * np.sin(a * 2 + .6) + .09 * np.sin(a * 5 + 1.9) + .05 * np.sin(a * 11)) + .1 * N[..., 2]
def napis(t, h=120, font='DejaVuSans-Bold.ttf'):
    f = ImageFont.truetype(FT + font, h); a, b, c, d = f.getbbox(t); q = Image.new('L', (c - a + 8, d - b + 8)); ImageDraw.Draw(q).text((4 - a, 4 - b), t, font=f, fill=255); return np.asarray(q) / 255
def druk(u, v, t, wys, font='DejaVuSans-Bold.ttf', szer=1.0):  # maska napisu o środku w (0, 0): u w prawo, v w górę, wys = wysokość w metrach
    M = napis(t, font=font); H, W = M.shape; k = H / wys; x = np.clip((u * k / szer + W / 2), 0, W - 1).astype(int); y = np.clip((H / 2 - v * k), 0, H - 1).astype(int); return np.where((np.abs(u * k / szer) < W / 2 - 1) & (np.abs(v * k) < H / 2 - 1), M[y, x], 0)
def rysy(P, f, s, ile): return gladko(1 - ile, 1 - ile * .5, szum(P, f, s))  # cienkie rysy: szum mocno rozciągnięty

def beczka(C, P, N, A, ok):
    a = np.arctan2(P[..., 1], P[..., 0]); r = np.hypot(P[..., 0], P[..., 1]); z = P[..., 2]; W = np.stack([a * 1.5, r * 3, z], -1); szcz = szum(W, (1.2, 9, 420), 3); C = np.full_like(C, 0) + np.array([.63, .64, .65]); C = C * (odbicie(N) * (.93 + .14 * szcz) * (.92 + .16 * chmura(P, 9, 5)))[..., None]
    bok = (r > .17) & (np.abs(N[..., 2]) < .75)
    for z0, kol, txt, ink in ((.168, (.13, .30, .24), 'BROWAR POD PAŁACEM', (.90, .86, .72)),):  # pas farby z nazwą
        pas = bok * gladko(.052, .049, np.abs(z - z0)) * (1 - .9 * gladko(.60, .70, chmura(P, 26, 11) + .18 * szum(W, (3, 9, 160), 12))); C = mix(C, np.array(kol) * odbicie(N)[..., None] * .5 + np.array(kol) * .5, pas)
        for a0 in (0, np.pi): d = (a - a0 + np.pi) % (2 * np.pi) - np.pi; C = mix(C, ink, pas * druk(d * .2, z - z0 - .010, txt, .026, szer=1.0)); C = mix(C, ink, pas * druk(d * .2, z - z0 + .025, '30 L  ·  ZWROT DO BROWARU', .013))
    C = mix(C, (.86, .87, .88), .6 * bok * rysy(np.stack([a * .4 + z * 1.4, r, z], -1), (9, 1, 260), 21, .2)); brud = (gladko(.10, 0, z) * .5 + gladko(.85, .35, A) * .75) * (.4 + .9 * chmura(P, 30, 31)); C = mix(C, (.24, .20, .16), np.clip(brud, 0, .8)); wgn = gladko(.72, .8, chmura(P, 11, 41)); return C * (1 - .14 * wgn[..., None])
def wozek_sklepowy(C, P, N, A, ok):
    r, g, b = C[..., 0], C[..., 1], C[..., 2]; sat = C.max(-1) - C.min(-1); lum = C.mean(-1); rac = sat > .25; stal = (lum > .6) & ~rac; kolo = lum < .35; x, y, z = P[..., 0], P[..., 1], P[..., 2]
    S = np.array([.66, .67, .69]) * (odbicie(N) * (.86 + .24 * szum(P, 60, 3)))[..., None]; S = mix(S, (.36, .23, .14), .75 * gladko(.66, .80, chmura(P, 24, 7)) * gladko(.95, .3, z)); C = np.where(stal[..., None], S, C)
    R = np.array([.80, .10, .11]) * (.86 + .2 * szum(P, 40, 5))[..., None]; k = np.arctan2(N[..., 2], -N[..., 0]); R = mix(R, (.98, .96, .90), druk(-y, (k - .9) * .022, 'BOŻENKA', .026, szer=1.15) * (np.abs(y) < .2)); R = mix(R, (.42, .05, .06), .7 * gladko(.6, .8, chmura(P, 30, 9))); C = np.where(rac[..., None], R, C)
    G = np.array([.13, .13, .135]) * (.8 + .5 * szum(P, 90, 13))[..., None]; G = mix(G, (.42, .37, .30), .55 * gladko(.45, .75, chmura(P, 45, 15))); return np.where(kolo[..., None], G, C)
def tlumik(C, P, N, A, ok):
    x, y, z = P[..., 0], P[..., 1], P[..., 2] - P[..., 2][ok].max() / 2; r = np.hypot(y, z); a = np.arctan2(z, y); W = np.stack([x, a * .18, r], -1); C = np.zeros_like(C) + np.array([.60, .61, .62]); C = C * (odbicie(N, 'x') * (.9 + .2 * szum(W, (4, 260, 3), 3)) * (.9 + .2 * chmura(P, 8, 4)))[..., None]
    xs = x[ok]; x0 = xs.min(); x1 = xs.max(); xk = x[ok & (r > .17)].max(); rura = x > xk + .004
    n = chmura(P, 20, 9); szew = np.minimum(np.abs(x - x0 - .035), np.abs(x - xk + .035)); pas = (szew < .004) & ~rura; C = C * (1 - .3 * pas[..., None]); wz = (np.abs(((a + 2.2) + np.pi) % (2 * np.pi) - np.pi) < .02) & ~rura; C = np.where(wz[..., None], C * .72, C)  # zagniecione krawędzie i szew wzdłużny
    rdza = np.clip(gladko(.09, .0, np.minimum(np.abs(x - x0), np.abs(x - xk))) * .9 + gladko(.62, .8, n) * .8 + gladko(-.2, -1, N[..., 2]) * .35 - .25, 0, 1) * gladko(.3, .62, n + .12); C = mix(C, np.array([.42, .21, .10]) * (.7 + .6 * szum(P, 120, 14))[..., None], np.clip(rdza, 0, .92))
    t = np.clip((x - xk) / (x1 - xk), 0, 1); barwy = np.array([[.70, .60, .42], [.72, .50, .30], [.52, .34, .46], [.30, .38, .62], [.45, .52, .58]]); q = np.clip(t * 4, 0, 3.999); i = q.astype(int); B = barwy[i] * (1 - (q - i))[..., None] + barwy[np.minimum(i + 1, 4)] * (q - i)[..., None]; C = np.where(rura[..., None], mix(C, B * odbicie(N, 'x')[..., None], np.full(x.shape, .62)), C); C = mix(C, (.05, .045, .04), rura * gladko(x1 - .012, x1 - .002, x) * .9 + (N[..., 1] * y + N[..., 2] * z < 0) * rura * .85)  # przegrzana końcówka i sadza
    d = (a - 1.05 + np.pi) % (2 * np.pi) - np.pi; u, v = (x0 + xk) / 2 - .08 - x, d * .183; nak = (np.abs(u) < .15) & (np.abs(v) < .045) & ~rura & (r > .16); E = np.zeros_like(C) + np.array([.93, .76, .12]); E = np.where(((np.abs(u) > .143) | (np.abs(v) > .039))[..., None], .08, E); E = mix(E, (.08, .07, .06), druk(u, v - .012, 'FURKOT', .034)); E = mix(E, (.08, .07, .06), druk(u, v + .023, 'TŁUMIKI OD 1987', .013)); return mix(C, E, nak * (1 - .85 * gladko(.60, .70, chmura(P, 34, 27))))
def sztanga(C, P, N, A, ok):
    r = np.hypot(P[..., 1], P[..., 2] - .225); sat = C.max(-1) - C.min(-1); lum = C.mean(-1); gryf = (lum > .8) & ((r < .032) | (np.abs(P[..., 0]) > .78)); T = np.where((sat > .06)[..., None], C * 1.55 + .015, C * .92 + .035); T = T * (.88 + .24 * chmura(P, 26, 5))[..., None]; T = mix(T, (.50, .48, .45), .55 * gladko(.215, .225, r) * gladko(.4, .7, chmura(P, 40, 8)))
    a = np.arctan2(P[..., 2] - .225, P[..., 1]); S = np.array([.66, .67, .68]) * (odbicie(N, 'x') * (.9 + .16 * szum(P, 70, 3)))[..., None]; rad = (np.abs(P[..., 0]) > .12) & (np.abs(P[..., 0]) < .62) & (r < .02); S = np.where(rad[..., None], S * (.72 + .3 * ((np.floor(P[..., 0] * 400) + np.floor(a * 14)) % 2))[..., None], S); return np.where(gryf[..., None], S, T)
def budka(C, P, N, A, ok): dol = (P[..., 2] < .135) & ok; B = C.mean(-1)[..., None] * np.array([1.06, 1.04, 1.0]) * (.82 + .36 * chmura(P, 30, 3))[..., None]; return np.where(dol[..., None], mix(B, (.30, .28, .25), .5 * gladko(.05, 0, P[..., 2])), C)  # betonowa stopa
FARBY = dict(budka=budka, beczka=beczka, wozek_sklepowy=wozek_sklepowy, tlumik=tlumik, sztanga=sztanga)
def maluj(k, C, z, ok):
    P, N, D, A = z['xyz'], z['nl'], z['nd'], np.clip(z['ao'], 0, 1); C = np.clip(FARBY[k](C, P, N, A, ok), 0, 1) if k in FARBY else C
    dobre = ok & (np.abs(np.linalg.norm(D, axis=-1) - 1) < .25); return C * np.where(dobre, np.clip(1 + .55 * (D[..., 2] - N[..., 2]), .62, 1.3), 1)[..., None]  # drobny relief z map wypukłości: światło od góry
