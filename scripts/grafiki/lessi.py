"""Szyldy i menu budki Kebab Lessi. Wynik: lessi.html, lessi.json; potem skladaj.mjs lessi i atlas.py."""
import baza
from baza import *
from parodie import W as PLAKATY, dot
K.clear()
# Szerokie pola są opisane w 1920 × 480, a rysowane w 1280 × 320, bo tyle mieści okno przeglądarki.
szer = lambda n, bg, *x: ad(n, (1280, 320), bg, bx('left:0;top:0;width:1920px;height:480px;transform:scale(.66667);transform-origin:0 0', ''.join(x)))
zolty, czerwony, noc = '#ffcf1a', '#d3151d', '#17100e'
# Mały rożen stoi obok nazwy, a „Lessi” to zwykłe, równe litery jak na klasycznym szyldzie budki.
rozen = '<svg width="190" height="440" viewBox="0 0 190 440" style="position:absolute;left:1712px;top:20px"><path d="M95 8v424M58 412h74" stroke="#f3efe6" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M22 84q73 -34 146 0l-30 292q-43 18 -86 0z" fill="#c8742c"/>' + ''.join(f'<path d="M{27 + i * 3.4} {126 + i * 42}q{68 - i * 3.4} {30 - i % 2 * 9} {136 - i * 6.8} 0" fill="none" stroke="#7c3a14" stroke-width="{12 - i % 3 * 2}"/>' for i in range(6)) + f'<circle cx="95" cy="52" r="27" fill="{czerwony}"/></svg>'
szer('le_szyld', noc, bx(f'left:0;top:0;width:430px;height:480px;background:{czerwony};clip-path:polygon(0 0,100% 0,82% 100%,0 100%)'), bx("left:34px;top:142px;color:#fff;font:900 104px/1 Archivo;font-stretch:76%;letter-spacing:-.02em;transform:rotate(-5deg)", 'KEBAB'), bx(f"left:38px;top:262px;color:{zolty};font:400 58px/1 'Caveat Brush';transform:rotate(-5deg)", 'i nic więcej'),
   bx(f"left:462px;top:52px;width:1220px;text-align:center;color:{zolty};font:900 430px/.86 Archivo;font-stretch:88%;letter-spacing:-.015em;transform:rotate(-3deg) skewX(-6deg);text-shadow:10px 10px 0 {czerwony};white-space:nowrap", 'Lessi'), rozen)
poz = lambda x, t, l: bx(f"left:{x}px;top:26px;width:580px", f"<div style=\"font:400 58px/1.1 'Bowlby One';color:{zolty}\">{t}</div>" + ''.join(f"<div style=\"display:flex;justify-content:space-between;font:700 53px/1.3 'Barlow Condensed';color:#fff;border-bottom:3px dotted #ffffff44\"><span>{a}</span><span style=\"color:{zolty}\">{b}</span></div>" for a, b in l))
szer('le_menu', '#14100f', poz(40, 'Kebab', [('w bułce', '27'), ('w tortilli', '29'), ('na talerzu', '36'), ('mięso bez niczego', '32')]), poz(670, 'Zapiekanki', [('z pieczarkami', '18'), ('z podwójnym serem', '21'), ('pół metra', '26'), ('bułka z pieczarkami', '15')]), poz(1300, 'Reszta', [('frytki', '14'), ('Boba Bola', '7'), ('herbata', '6'), ('dodatkowa cebula', '0')]), bx("left:40px;bottom:14px;font:400 46px/1 'Caveat Brush';color:#ff8a5c", 'sosy: łagodny, ostry i „ostrzegałem”'))
# Cztery kwadraty 480 × 480: kaseton napoju, cena zapiekanki, sosy, kartka na drzwi.
_, ft, c, plus, *_ = PLAKATY['boba']
Q = lambda i, bg, *x: bx(f'left:{i * 480}px;top:0;width:480px;height:480px;background:{bg};overflow:hidden', ''.join(x))
szer('le_kwadraty', noc, Q(0, '#c8101a', bx("left:0;width:480px;text-align:center;top:70px;color:#fff;font:400 176px/.92 Yellowtail", 'Boba<br>Bola'), bx('left:0;width:480px;text-align:center;top:400px;font-size:220px;line-height:0;color:#1a0b08', dot('#1a0b08', .16) * 3)),
   Q(1, zolty, bx("left:30px;top:34px;color:#17100e;font:900 88px/1 Archivo;font-stretch:84%;letter-spacing:-.03em", 'Pół metra'), bx(f"left:26px;top:130px;color:{czerwony};font:400 190px/1 'Bowlby One';letter-spacing:-.05em;white-space:nowrap", '26,–'), bx("left:32px;top:352px;color:#17100e;font:700 58px/1 'Barlow Condensed';white-space:nowrap", 'zapiekanki z serem')),
   Q(2, '#f3efe6', *[bx(f'left:{44 + i * 140}px;top:50px;width:112px;height:290px;border-radius:26px 26px 14px 14px;background:{b}') + bx(f"left:{44 + i * 140}px;top:356px;width:112px;text-align:center;color:#17100e;font:700 40px/1 'Barlow Condensed'", t) for i, (b, t) in enumerate([('#f0c84a', 'łagodny'), ('#e0502a', 'ostry'), ('#8c0f14', 'bardzo')])], bx("left:0;width:480px;text-align:center;top:416px;color:#d3151d;font:400 44px/1 'Caveat Brush'", 'Który? Proszę mówić.')),
   Q(3, '#ffffff', bx("left:36px;top:40px;width:420px;color:#1d2f8a;font:400 82px/1 'Caveat Brush';transform:rotate(-2deg)", 'Zaraz wracam.<br>Kroję cebulę.'), bx("left:40px;top:370px;color:#1d2f8a;font:400 60px/1 'Caveat Brush'", 'Lessi')))
# Pięć pasów 1920 × 96 na wąskie miejsca attyki.
pasy = [(czerwony, '#fff', 'ZAPIEKANKI · BUŁKA Z PIECZARKAMI · FRYTKI'), (noc, '#fff', 'ZAPIEKANKI · KEBAB · FRYTKI · NAPOJE'), (zolty, noc, 'TU ZAMAWIAĆ, TU ODBIERAĆ, TU NIE PŁAKAĆ'), (noc, zolty, 'CZYNNE, AŻ SIĘ SKOŃCZY'), (czerwony, zolty, 'CEBULA GRATIS. ODDECH TEŻ.')]
szer('le_pasy', noc, *[bx(f"left:0;top:{i * 96}px;width:1920px;height:96px;background:{b};color:{f};display:flex;align-items:center;justify-content:center;white-space:nowrap;font:900 72px/1 Archivo;font-stretch:80%;letter-spacing:.01em", t) for i, (b, f, t) in enumerate(pasy)])
ad('wi_zapiekanka', (736, 1104), '#b3121c', im('lessi_zap', 'inset:0', '50% 100%'), bx(f"left:40px;top:44px;color:{zolty};font:400 100px/1 'Bowlby One';letter-spacing:-.05em;white-space:nowrap", 'Zapiekanka'), bx("left:44px;top:176px;color:#fff;font:800 74px/1 Archivo;font-stretch:80%", 'Koniec na następnym<br>przystanku.'))
if __name__ == '__main__': baza.zapisz('lessi')
