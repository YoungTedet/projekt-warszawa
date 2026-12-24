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
# Znaki na szyldy (4:1): te same kroje co na plakatach. Tło musi być takie jak w src/data/sieci.js.
svg = lambda w, h, b: f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="flex:none">{b}</svg>'
def zn(n, bg, *x, gap=18): ad('zn_' + n, (640, 160), bg, bx(f'inset:0;display:flex;align-items:center;justify-content:center;gap:{gap}px;white-space:nowrap', ''.join(x)))
def nap(s, f, c, px=0): return f'<div style="font:{f};color:{c}">{s}</div>'
def z_plakatu(n, bg, c, size):  # znak z plakatu w kolorach szyldu
    _, ft, _, plus, *_ = W[n]; zn(n, bg, nap(NAZWY[n] + plus, re.sub(r'\d+px', f'{size}px', ft, count=1), c))
for n, bg, c, s in [('starbak', '#17382a', '#f6efe0', 124), ('makdonica', '#b3121c', '#ffcf4a', 100), ('rozmaz', '#f5f3f0', '#c1121f', 128), ('bozenka', '#f2c230', '#c1121f', 118), ('kalafour', '#f4f6f8', '#12408c', 118), ('mbanan', '#f1f1ef', '#1c1c1c', 118), ('tmeble', '#d4006e', '#fff', 108), ('grapefruit', '#0b0b0b', '#ff6b3d', 112), ('hmm', '#efe8dc', '#c4152c', 128), ('zaraz', '#f3f3f1', '#111', 128)]: z_plakatu(n, bg, c, s)
AR = "900 {}px/1 Archivo;font-stretch:{}%;letter-spacing:-.04em"
zn('zero', '#14202b', nap('Caffè', "400 84px/1 'DM Serif Display'", '#f4ead2'), nap('ZER', "600 84px/1 Jost;letter-spacing:.06em", '#f4ead2'), svg(84, 104, '<ellipse cx="42" cy="56" rx="37" ry="42" fill="#f4ead2"/><ellipse cx="42" cy="56" rx="23" ry="28" fill="#14202b"/>'), gap=12)  # pusta filiżanka z góry
zn('zimno', '#dceef5', svg(84, 100, '<path d="M42 6v88M6 28l72 44M78 28L6 72M30 14l12 12 12-12M30 86l12-12 12 12" fill="none" stroke="#175a7a" stroke-width="8" stroke-linecap="round"/>'), nap('Zimno Odradzam', AR.format(66, 80), '#175a7a'))
zn('delay', '#17202e', *[nap(l, "700 96px/1.16 'Barlow Condensed';background:#05080d;padding:0 14px;border-radius:6px", '#ffb52e') for l in 'DELAY'], nap('+5', "700 62px/1 'Barlow Condensed'", '#ff5a3c'), gap=7)  # klapki tablicy odjazdów
zn('outmedio', '#d9261c', nap('outmedio', AR.format(98, 92), '#fff'), svg(74, 80, '<path d="M4 40h54M36 16l26 24-26 24" fill="none" stroke="#fff" stroke-width="13"/>'))
zn('costam', '#6d1a2a', nap('Cośtam', "600 116px/1 Fraunces;letter-spacing:-.03em", '#fff3df'), nap('?', "400 116px/1 'Caveat Brush'", '#f2a86b'), gap=6)
zn('doza', '#1c6a62', svg(118, 70, '<rect x="4" y="8" width="110" height="54" rx="27" fill="#f2fbf6"/><path d="M59 8h28a27 27 0 0 1 0 54H59z" fill="#ff8a5c"/>'), nap('Apteka Doza', "700 78px/1 Nunito;letter-spacing:-.03em", '#f2fbf6'))
zn('aligator', '#22452f', nap('Aligator', AR.format(92, 84), '#f0dc8a'), svg(150, 80, '<path d="M2 30h140l-8 14-12-12-12 12-12-12-12 12-12-12-12 12-12-12-12 12-12-12H2z" fill="#f0dc8a"/><path d="M2 78h126l-8-16-12 12-12-12-12 12-12-12-12 12-12-12-12 12-12-12L2 64z" fill="#f0dc8a"/><circle cx="26" cy="17" r="11" fill="#f0dc8a"/>'))
zn('poczta', '#c4161c', svg(104, 74, '<path d="M4 6h96v62H4z" fill="#ffe9a8"/><path d="M4 6l48 36L100 6" fill="none" stroke="#c4161c" stroke-width="8"/>'), nap('Poczta Wolska', AR.format(70, 84), '#ffe9a8'))
zn('motto', '#ffd21f', nap('motto', "800 130px/1 Nunito;letter-spacing:-.05em", '#1d3f8a'), nap('”', "900 150px/.9 Archivo;transform:translateY(24px)", '#d9261c'), gap=8)
zn('minimum', '#a5174a', nap('bank', "500 56px/1 Jost", '#fff'), nap('minimum', "700 78px/1 Jost;letter-spacing:-.03em", '#fff'), svg(44, 10, '<rect width="44" height="10" fill="#fff"/>'))
zn('upway', '#0f6b3a', nap('UP', "italic 900 112px/1 Archivo;letter-spacing:-.05em", '#ffd21f'), svg(50, 104, '<path d="M25 100V22M4 44L25 14l21 30" fill="none" stroke="#fff" stroke-width="13"/>'), nap('WAY', "italic 900 112px/1 Archivo;letter-spacing:-.05em", '#fff'), gap=8)
zn('queen', '#7a2a10', svg(120, 104, '<path d="M18 30L8 4l24 14L60 0l28 18L112 4l-10 26z" fill="#ffc63a"/><path d="M12 56c4-26 92-26 96 0z" fill="#ffe2b0"/><path d="M8 62h104v11H8z" fill="#6fae3c"/><path d="M12 79h96c0 18-10 23-24 23H36c-14 0-24-5-24-23z" fill="#ffe2b0"/>'), nap('Burger<br>Queen', "400 62px/.98 'Titan One'", '#ffe2b0'))
zn('kakao', '#5a2f1c', svg(92, 104, '<path d="M8 40h64v34a28 28 0 0 1-28 28h-8A28 28 0 0 1 8 74zM72 50h8a12 12 0 0 1 0 26h-8" fill="none" stroke="#f6e3bf" stroke-width="9"/><path d="M28 28c-8-10 8-14 0-26M52 28c-8-10 8-14 0-26" fill="none" stroke="#f6e3bf" stroke-width="6"/>'), nap('Bank Kakao', "700 78px/1 Fraunces;letter-spacing:-.03em", '#f6e3bf'))
OKO = '<circle cx="50" cy="50" r="46" fill="#fff"/><circle cx="{}" cy="56" r="20" fill="#1c2f5c"/>'
zn('oko', '#1c2f5c', nap('Bank', "600 74px/1 Archivo", '#fff'), svg(100, 100, OKO.format(64)), nap('K', AR.format(124, 90), '#fff'), svg(100, 100, OKO.format(36)), gap=12)
zn('blisko', '#e9dcc0', svg(92, 92, '<circle cx="46" cy="46" r="42" fill="#b8692f"/><path d="M8 40c8-44 68-44 76 0 2 12-12 2-18 10s-12-6-20 0-12-4-20 0-20 0-18-10z" fill="#fff7ea"/>'), nap('Pączki Blisko', "700 72px/1 'Playfair Display'", '#7a3b1f'))
zn('kfk', '#b3121c', nap('KFK', "italic 900 134px/1 Archivo;letter-spacing:-.05em", '#fff'), svg(104, 110, '<path d="M8 104C18 70 30 60 40 44c-8-20 6-38 20-34 4-10 14-6 12 2 12 2 18 14 14 24l14 8-16 8c0 30-16 52-40 52z" fill="#ffcf4a"/><circle cx="68" cy="30" r="5" fill="#b3121c"/>'))
zn('but', '#1d1d1b', nap('Pizza But', "400 88px/1 'Titan One'", '#ffb52e'), svg(128, 92, '<path d="M8 6h42v34c18 14 70 10 70 38v8H8z" fill="#ffb52e"/><circle cx="30" cy="58" r="9" fill="#c4161c"/><circle cx="66" cy="66" r="9" fill="#c4161c"/><circle cx="98" cy="72" r="7" fill="#c4161c"/><path d="M56 36l10-10M66 42l10-10" stroke="#ffb52e" stroke-width="6"/>'))
zn('epik', '#111', nap('EPIK', "400 138px/1 'Bodoni Moda';letter-spacing:.04em", '#fff'), nap('tom I', "italic 400 48px/1 'Bodoni Moda'", '#e8b93c'))
# Najemcy Złotych Tarasów
zn('mrok', '#1c1c1f', nap('Media', AR.format(92, 84), '#fff'), svg(66, 100, '<path d="M33 6a27 27 0 0 0-15 50v16h30V56A27 27 0 0 0 33 6z" fill="none" stroke="#e8372c" stroke-width="7"/><path d="M20 82h26M24 94h18" stroke="#e8372c" stroke-width="7"/>'), nap('Mrok', AR.format(92, 84), '#8b8b94'), gap=14)  # zgaszona żarówka
zn('reversed', '#f4f4f2', nap('REVER', AR.format(100, 88), '#111'), nap('SED', AR.format(100, 88) + ';transform:scaleX(-1)', '#c4161c'), gap=4)  # koniec nazwy odwrócony jak w lustrze
zn('pangraf', '#20262a', svg(84, 104, '<path d="M20 4h44v34H20zM6 38h72v9H6z" fill="#f0ece2"/><circle cx="42" cy="74" r="20" fill="none" stroke="#d9b45a" stroke-width="7"/><path d="M62 78c8 6 8 14 6 24" fill="none" stroke="#d9b45a" stroke-width="4"/>'), nap('Pan Graf', "700 100px/1 'Playfair Display'", '#f0ece2'))  # cylinder i monokl
zn('sfora', '#111', nap('SFOR<span style="margin-left:-.1em">A</span>', "800 124px/1 'Bodoni Moda';letter-spacing:.02em", '#fff'), svg(84, 84, '<ellipse cx="42" cy="58" rx="22" ry="18" fill="#e8186c"/><ellipse cx="13" cy="36" rx="9" ry="12" fill="#e8186c"/><ellipse cx="32" cy="17" rx="9" ry="13" fill="#e8186c"/><ellipse cx="54" cy="17" rx="9" ry="13" fill="#e8186c"/><ellipse cx="72" cy="36" rx="9" ry="12" fill="#e8186c"/>'))  # łapa odbita szminką
zn('interspac', '#1d3a5c', nap('Interspać', "italic " + AR.format(108, 84), '#fff'), nap('z', AR.format(58, 90) + ';transform:translateY(16px)', '#ffd21f'), nap('Z', AR.format(84, 90) + ';transform:translateY(-14px)', '#ffd21f'), gap=8)  # sport to drzemka
zn('softrock', '#5a2f6b', svg(112, 80, '<path transform="scale(.875)" d="M8 16c20 8 92 8 112 0-8 20-8 40 0 60-20-8-92-8-112 0 8-20 8-40 0-60z" fill="#ffe2b0"/>'), nap('Soft Rock Cafe', "400 57px/1 'Titan One'", '#ffe2b0'), gap=12)  # poduszka
if __name__ == '__main__': baza.zapisz('parodie')
