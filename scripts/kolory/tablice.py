"""Własne wersje kolorów gry: ciepła klisza, kino, naturalne i mocne kino. Zapisuje public/tex/kolory/*.bin (33 x 33 x 33, RGB, czerwień najszybciej).
Uruchom: python3 scripts/kolory/tablice.py. Wersję z taśmy Kodak 2383 liczy kodak.py."""
from pathlib import Path
import numpy as np
CEL = Path(__file__).resolve().parents[2] / 'public/tex/kolory'
W = np.array([.2126, .7152, .0722]); V = lambda *a: np.array(a)
def siatka(n=33): g = np.linspace(0, 1, n); return np.stack(np.meshgrid(g, g, g, indexing='ij'), -1)
def zapisz(nazwa, t): CEL.mkdir(parents=True, exist_ok=True); (np.clip(t, 0, 1).transpose(2, 1, 0, 3) * 255 + .5).astype(np.uint8).tofile(CEL / f'{nazwa}.bin')
L = lambda c: (c @ W)[..., None]                                  # jasność
def nasyc(c, s): l = L(c); return l + (c - l) * s
def prog(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def krzywa(c, k): c = np.clip(c, 0, 1); return c + (c * c * (3 - 2 * c) - c) * k
def potega(c, k): return np.power(np.clip(c, 0, 1), k)
def nadmiar(c, i): return np.maximum(0, c[..., i] - np.max(np.delete(c, i, -1), -1))[..., None]   # o ile barwa i przewyższa pozostałe
def fiolet(c, k): return c + np.maximum(0, np.minimum(c[..., 0], c[..., 2]) - c[..., 1])[..., None] * V(-.35, .65, -.55) * k
def granat(c, k): return c + nadmiar(c, 2) * (1 - prog(.10, .42, L(c))) * V(.35, .12, -.75) * k   # zdejmuje granat z cieni
def klisza(c):
    c = potega(granat(fiolet(c, .6), .7), .80); c = c + nadmiar(c, 1) * V(.75, -.05, -.20); c = c + nadmiar(c, 2) * V(.20, .13, -.16)
    c = krzywa(c * V(1.08, 1, .89), .30); return (c + (1 - prog(0, .5, L(c))) * V(.050, .032, .030)) * V(.99, .965, .90)
def kino(c):
    c = krzywa(potega(granat(fiolet(c, 1), .5), .86), .62); c = c + nadmiar(c, 1) * V(.10, -.30, .16); c = c + nadmiar(c, 2) * V(-.18, .24, -.10); l = L(c)
    return nasyc(c + (1 - prog(.04, .60, l)) * V(-.055, .022, .050) + prog(.30, .85, l) * V(.075, .018, -.085), .95)
def naturalne(c):
    c = potega(granat(fiolet(c, 1.2), 1), .84); c = c * (1 + .75 * (1 - prog(.02, .42, L(c)))) * V(.965, .995, 1.03); return nasyc(krzywa(c, .34), .86)
def mocne_kino(c, pot=.94, kr=.55, cienie=V(-.030, .008, .022), swiatla=V(.035, .006, -.040), nas=1.22, niebo=V(-.22, .10, .02), zielen=V(.02, -.10, .02), biel=V(1, 1, 1), swit=0):
    c = potega(granat(fiolet(c, .45), .35), pot) * biel; c = c * (1 + swit * (1 - prog(.02, .40, L(c)))) if swit else c
    c = krzywa(c, kr); c = c + nadmiar(c, 2) * niebo; c = c + nadmiar(c, 1) * zielen; l = L(c)
    return nasyc(c + (1 - prog(.03, .45, l)) * cienie + prog(.40, .9, l) * swiatla, nas)
# Odmiany mocnego kina, zamówione przez Tadeusza 27 grudnia
ODMIANY = {
    'kino-cieple': dict(biel=V(1.05, 1, .93), cienie=V(-.010, .002, .004), swiatla=V(.055, .014, -.070), zielen=V(.16, -.06, -.04)),
    'kino-chlodne': dict(biel=V(.95, 1, 1.055), cienie=V(-.040, .004, .040), swiatla=V(.008, .006, 0), niebo=V(-.24, .04, .06), nas=1.16),
    'kino-jasne': dict(pot=.86, kr=.42, swit=.45, nas=1.24),
    'kino-kontrast': dict(pot=1., kr=.95, nas=1.16, cienie=V(-.022, .004, .014)),
    'kino-turkus': dict(cienie=V(-.070, .026, .050), swiatla=V(.085, .016, -.090), niebo=V(-.28, .22, -.10), zielen=V(.10, -.16, .04), nas=1.24, kr=.6),
}
if __name__ == '__main__':
    for nazwa, f in (('klisza', klisza), ('kino', kino), ('naturalne', naturalne), ('mocne-kino', mocne_kino)): zapisz(nazwa, f(siatka()))
    for nazwa, u in ODMIANY.items(): zapisz(nazwa, mocne_kino(siatka(), **u))
