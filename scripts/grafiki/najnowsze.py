"""Druga seria parodii: przystanki, słupy i przejścia (zdjęcia n_*, układy bn_*). Zasady z docs/grafiki.md: jeden przedmiot, duży znak, jedno hasło.
Uruchom: najnowsze.py, skladaj.mjs najnowsze, atlas.py. Znaki są te same co na szyldach (sklepy.py, parodie.py)."""
import baza, sklepy, parodie
from baza import *
ZN = {n[3:]: q for n, q in K.items() if n.startswith('zn_')}; K.clear(); znak = sklepy.znak
A = lambda s, w=800, st=80: f"{w} {s}px/1 Archivo;font-stretch:{st}%"
# nazwa: rozmiar, tło, położenie zdjęcia (css), przesunięcie wycinka, znak, hasło (krój, kolor, tekst, szerokość), miejsce hasła
S, E, P = (1208, 580), (1008, 672), (736, 1104)
def tekst(x, y, kolor, kroj, s, w=600, dol=False): return bx(f"left:{x}px;{'bottom' if dol else 'top'}:{y}px;width:{w}px;color:{kolor};font:{kroj}", s)
def nazwa(x, y, kolor, kroj, s): return bx(f"left:{x}px;top:{y}px;white-space:nowrap;color:{kolor};font:{kroj}", s)
def szyld(n, x, y, w, plyta=False):  # znak sieci z szyldu, ten sam co w mieście; płyta = z własnym tłem
    (a, b), bg, inner = ZN[n]; k = w / a
    return bx(f"left:{x}px;top:{y}px;width:{a}px;height:{b}px;transform:scale({k:.3f});transform-origin:0 0;border-radius:14px;background:{bg if plyta else 'none'}", inner)
def szer(n, *t, r=S, poz='100% 60%'): ad('bn_' + n, r, '#222', im('n_' + n, 'inset:0', poz), *t)
szer('mrok', szyld('mrok', 40, 36, 620), tekst(64, 200, '#ffb46b', A(76), 'Obraz idealnie czarny.', 480))
szer('interspac', szyld('interspac', 50, 40, 470, True), tekst(60, 196, '#1d3a5c', A(72), 'Rozgrzewka pod&nbsp;kołdrą.', 430))
szer('softrock', szyld('softrock', 40, 40, 700), tekst(64, 220, '#fff', "700 76px/1.05 Nunito", 'Gramy głośno.<br>Do dwudziestej.', 700), poz='100% 25%')
szer('minikino', nazwa(60, 60, '#ff5aa0', A(120, 900, 90), '<span style="font-size:.55em">MINI</span>KINO'), tekst(64, 210, '#fff', A(76), 'Wszyscy siedzą w pierwszym rzędzie.', 480))
szer('but', szyld('but', 56, 50, 520, True), tekst(64, 220, '#7a1c10', A(80), 'Rozmiar 42 albo rodzinna.', 480), poz='100% 12%')
szer('upway', szyld('upway', -14, 40, 660), tekst(64, 232, '#fff', A(80), 'Gryziesz<br>od góry.', 560))
szer('aligator', szyld('aligator', 56, 46, 480, True), tekst(64, 200, '#22452f', A(78), 'Kredyt z&nbsp;zębem.', 330))
szer('queen', szyld('queen', -58, 50, 640), tekst(64, 310, '#ffe2b0', A(76), 'Jej Wysokość: 14&nbsp;cm.', 460))
szer('reversed', szyld('reversed', 0, 50, 660), tekst(64, 220, '#111', A(76, 700), 'Modny przód.<br>Też z&nbsp;tyłu.', 620), poz='100% 4%')
szer('delay', szyld('delay', -36, 40, 600), tekst(60, 230, '#fff', A(76), 'Kawa zdąży wystygnąć.', 500))
szer('graf', szyld('pangraf', 44, 40, 560, True), bx("left:0;bottom:0;right:0;height:250px;background:linear-gradient(transparent,#000c)"), tekst(46, 44, '#fff', "700 78px/1.05 'Playfair Display'", 'Frak na co&nbsp;dzień.', 640, True), r=E)
szer('sfora', szyld('sfora', 0, 40, 560), tekst(48, 210, '#fff', "500 68px/1.08 Jost", 'Woda toaletowa. Nie&nbsp;do picia.', 470), r=E)
szer('slon', znak('slon', 'left:44px;top:36px', 128, '#fff', '#ffb14a'), tekst(48, 236, '#fff', A(76) + ';text-shadow:0 2px 14px #0567', 'Rurki<br>z&nbsp;brokatem.', 440), r=E)
szer('kfk', szyld('kfk', -60, 40, 640), tekst(50, 226, '#ffcf4a', A(80), 'Świadek nic nie&nbsp;powie.', 420), r=E)
szer('epik', szyld('epik', -20, 40, 600), tekst(50, 226, '#e8b93c', "500 70px/1.1 'Playfair Display'", 'Jeszcze jedenaście.', 460), r=E)
szer('tkloww', znak('tkloww', 'left:44px;top:36px', 104, '#1b1b1b', '#c4161c'), tekst(48, 232, '#1b1b1b', A(76), 'Niżej się nie&nbsp;da.<br>A&nbsp;jednak.', 420), r=E)
szer('fullprice', znak('fullprice', 'left:44px;top:44px', 116, '#fff', '#ffe04a'), tekst(48, 194, '#ffe04a', A(76), 'Taniej już było.', 400), r=E)
szer('motto', szyld('motto', -50, 36, 640), tekst(50, 214, '#1d3f8a', "800 72px/1.05 Nunito", 'Kto nie gra, ten ma na&nbsp;ogórki.', 420), r=E)
szer('adi', znak('adi', 'left:44px;top:24px', 170, '#fff', '#1b1b1b'), tekst(50, 236, '#fff', A(76), 'Resztę ucięliśmy.', 640), r=P, poz='50% 100%')
szer('rutyna', znak('rutyna', 'left:44px;top:40px', 150, '#2b2d29'), tekst(50, 218, '#2b2d29', "400 72px/1.1 'Libre Caslon Display'", 'Relaks od 7:15 do&nbsp;7:19.', 640), r=P, poz='50% 100%')
szer('uniklo', znak('uniklo', 'left:44px;top:40px', 150), tekst(50, 206, '#fff', A(60), 'Pasuje niewidocznie.', 620), r=P, poz='50% 100%')
szer('manko', znak('manko', 'left:44px;top:40px', 150), tekst(50, 210, '#7a3b1f', A(74), 'Będę winna grosika.', 620), r=P, poz='50% 100%')
szer('kapcie', znak('ccc', 'left:44px;top:30px', 180), tekst(50, 276, '#ffd98a', "700 72px/1.05 Nunito", 'Sąsiad z&nbsp;dołu dziękuje.', 640), r=P, poz='50% 100%')
szer('zimno', szyld('zimno', 14, 24, 700), tekst(50, 206, '#175a7a', A(72), 'Świeże. Do stycznia.', 640), r=P, poz='50% 100%')
if __name__ == '__main__': baza.zapisz('najnowsze')
