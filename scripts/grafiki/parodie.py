"""Plakaty z parodiami znanych marek (2:3): zdjęcia p_*, napisy i znaki składa kod. Wynik: parodie.html, parodie.json.
Zmiana nazwy: popraw ją w NAZWY, uruchom ten plik, skladaj.mjs parodie i atlas.py. Tabela marek: docs/grafiki.md."""
import re, baza
from baza import *
K.clear(); P = (736, 1104)
NAZWY = dict(boba='Boba Bola', tmeble='T-Meble', ogryzek='Ogryzek', hmm='Hmm…', zaraz='ZARAZ', ikra='IKRA', odlot='ODLOT', glodo='Głodo', mbanan='mBanan', calf='Red Calf', nieflix='NIEFLIX', wrobel='Wróbel', outpost='OutPost', grapefruit='grapefruit', dekatlenek='Dekatlenek', starbak='Starbąk', makdonica='MakDonica', rozmaz='Rozmaz', bozenka='Bożenka', kalafour='Kalafour')
RAW = dict(calf='rudy', outpost='wypost', grapefruit='grejfrut', dekatlenek='dekat', kalafour='kalafiur')  # pierwsze nazwy zdjęć
dot = lambda c, s: f'<span style="display:inline-block;width:{s}em;height:{s}em;border-radius:50%;background:{c};margin-left:.08em"></span>'
# klucz: tło, znak (krój, kolor, dodatek za nazwą), hasło (krój, kolor, tekst), drobny dopisek
W = {
 'boba': ('#c8101a', "400 152px/1 Yellowtail", '#fff', dot('#1a0b08', .16) * 3, "800 74px/1 Nunito", '#fff', 'Zimna. Z kulkami.', ''),
 'tmeble': ('#f3d3dd', "900 136px/1 Archivo;letter-spacing:-.05em", '#d4006e', '', "700 74px/1 Archivo;font-stretch:84%", '#5a1038', 'Zasięg na całej kanapie.', ''),
 'ogryzek': ('#d8d8d8', "300 128px/1 Jost;letter-spacing:-.04em", '#1b1b1b', '', "400 62px/1.04 Jost;letter-spacing:-.02em", '#444', 'Najcieńszy w historii.', 'od 6 999 zł'),
 'hmm': ('#efe8dc', "400 180px/.9 'Caveat Brush'", '#c4152c', '', "700 74px/1 Archivo;font-stretch:80%", '#1b1b1b', 'Też to masz?', 'koszula 79,99'),
 'zaraz': ('#8f8f8f', "500 176px/1 'Bodoni Moda';letter-spacing:-.02em", '#111', '', "500 60px/1.05 Jost", '#111', 'Nowa kolekcja. Chwileczkę.', ''),
 'ikra': ('#0d3f73', "900 190px/1 Archivo;font-stretch:118%;letter-spacing:-.03em", '#ffd21f', dot('#ff6a2b', .15) * 2, "700 74px/1 Archivo;font-stretch:84%", '#fff', 'Złożysz jutro.', 'stół 199,–'),
 'odlot': ('#4f8fce', "italic 800 158px/1 Archivo;font-stretch:110%;letter-spacing:-.04em", '#12305f', '', "700 72px/1 Archivo;font-stretch:84%", '#12305f', 'Parasol to bagaż podręczny.', ''),
 'glodo': ('#1a1a1a', "800 146px/1 Nunito;letter-spacing:-.05em", '#ffc61a', '', "800 78px/1 Nunito", '#fff', 'Zupa dojechała.', ''),
 'mbanan': ('#e6e6e4', "800 142px/1 Jost;letter-spacing:-.05em", '#1c1c1c', dot('#f4c400', .2), "600 78px/1 Jost;letter-spacing:-.02em", '#1c1c1c', 'Konto już dojrzało.', '0 zł za skórkę'),
 'calf': ('#c9d6e2', "italic 900 138px/1 Archivo;font-stretch:86%;letter-spacing:-.03em", '#c4161c', '', "800 84px/1 Archivo;font-stretch:80%", '#123a7a', 'Jeszcze nie wół.', ''),
 'nieflix': ('#080506', "400 214px/1 'Bebas Neue';letter-spacing:.01em", '#d3121b', '', "500 58px/1.05 Barlow", '#f2e9e4', 'Nikt nie dotrwał do końca.', 'poza psem'),
 'wrobel': ('#3a1d14', "400 170px/1 Lobster", '#e2b25a', '', "400 82px/1 'DM Serif Display'", '#f3e3c8', 'Ćwierć tabliczki.', ''),
 'outpost': ('#8fa6bd', "900 146px/1 Archivo;font-stretch:90%;letter-spacing:-.05em", '#ffcc14', '', "800 72px/1 Archivo;font-stretch:82%", '#17191c', 'Odbierz, zanim odleci.', ''),
 'grapefruit': ('#0b0b0b', "700 132px/1 Arimo;letter-spacing:-.06em", '#ff6b3d', '', "700 74px/1 Arimo;letter-spacing:-.04em", '#fff', 'Soczysty zasięg.', '60 GB, 30 zł'),
 'dekatlenek': ('#2f69ad', "italic 900 108px/1 Archivo;letter-spacing:-.05em", '#fff', '', "800 74px/1 Archivo;font-stretch:80%", '#ffe04a', 'Wszystkie sporty. Teraz.', ''),
 'starbak': ('#17382a', "800 150px/1 Nunito;letter-spacing:-.04em", '#f6efe0', dot('#f4c430', .16), "800 76px/1 Nunito", '#f4c430', 'Bez miodu 19 zł.', ''),
 'makdonica': ('#e8b04b', "900 126px/1 Nunito;letter-spacing:-.05em", '#b3121c', '', "800 78px/1 Nunito", '#3a1a0c', 'Świeżo podlane.', 'duże frytki 12,90'),
 'rozmaz': ('#eeeeee', "italic 800 164px/1 Archivo;font-stretch:88%;letter-spacing:-.04em", '#c1121f', '', "700 72px/1 Archivo;font-stretch:82%", '#333', 'Wodoodporny. Prawie.', 'tusz 24,99'),
 'bozenka': ('#e3b23c', "400 176px/1 Lobster", '#c1121f', dot('#1b1b1b', .11) * 2, "800 74px/1 Nunito", '#2a1a10', 'Kapustę zna od główki.', 'kapusta 3,49'),
 'kalafour': ('#a9c0d0', "800 146px/1 Jost;letter-spacing:-.05em", '#12408c', '', "600 74px/1 Jost;letter-spacing:-.02em", '#12408c', 'Głowa pełna okazji.', 'kalafior 6,99'),
}
for n, (bg, ft, c, plus, f2, c2, h, d) in W.items():
    s = float(re.search(r'(\d+)px', ft).group(1)); name = NAZWY[n]; low = n == 'odlot'  # tam u góry jest parasol
    ad('pa_' + n, P, bg, im('p_' + RAW.get(n, n), 'inset:0', '50% 100%'), bx(f"left:44px;top:36px;white-space:nowrap;color:{c};font:{ft}", name + plus), bx(f"left:46px;{'bottom:44px' if low else f'top:{36 + s * 1.14:.0f}px'};width:650px;color:{c2};font:{f2}", h), *([bx(f"left:44px;bottom:40px;white-space:nowrap;background:{c2};color:{'#fff' if c2 not in ('#fff', '#f2e9e4', '#f3e3c8') else '#1b1b1b'};padding:10px 20px;font:800 50px/1 Archivo;font-stretch:82%", d)] if d else []))
# Wersje szerokie: przedmiot z prawej, tło zdjęcia przechodzi w jednolity kolor.
for n, bg, box, d in [('ogryzek', '#c9c9c9', 'left:560px;top:-330px;width:700px;height:1050px', 'od 6 999 zł'), ('wrobel', '#4a2a1f', 'left:560px;top:-330px;width:680px;height:1020px', '')]:
    _, ft, c, plus, f2, c2, h, _ = W[n]
    ad('ps_' + n, (1208, 580), bg, im('p_' + n, box + ';-webkit-mask-image:linear-gradient(90deg,transparent,#000 34%)', '50% 100%'), bx(f"left:60px;top:70px;white-space:nowrap;color:{c};font:{ft}", NAZWY[n]), bx(f"left:64px;top:270px;width:560px;color:{c2};font:{f2}", h), *([bx("left:64px;bottom:56px;white-space:nowrap;background:#444;color:#fff;padding:10px 20px;font:800 50px/1 Archivo;font-stretch:82%", d)] if d else []))
if __name__ == '__main__': baza.zapisz('parodie')
