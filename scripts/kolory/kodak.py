"""Tablica kolorów „Kodak 2383" dla gry: film negatywowy 5207 skopiowany na taśmę kinową 2383, z danych technicznych producenta.
Potrzebuje pakietu spectral_film_lut 0.20.1 (MIT, Jan Lohse): pip install spectral_film_lut
Uruchom: python3 scripts/kolory/kodak.py"""
import numpy as np
import spectral_film_lut as S
from spectral_film_lut.film_spectral import FilmSpectral
from spectral_film_lut.core.utils import film_conversion
from tablice import siatka, zapisz

neg, tasma = FilmSpectral(S.KODAK_5207), FilmSpectral(S.KODAK_2383); neg.set_color_checker(); tasma.set_color_checker(negative=neg)
def film(obraz, **kw): return film_conversion(obraz, neg, tasma, input_colorspace='sRGB', gamma_func='sRGB', **kw)

# Obraz gry jest już po krzywej tonalnej, a taśma chce światła sceny. Dobieramy je tak, żeby szarości trafiły na łagodną krzywą S; barwy zmienia sama taśma.
e = np.logspace(-4, 1.5, 900); y = film(np.repeat(e[:, None, None], 3, -1))[:, 0] @ np.array([.2126, .7152, .0722]); y = np.maximum.accumulate(y + np.arange(900) * 1e-7)
x = np.linspace(0, 1, 2049); s = x ** .93; s = s + (s * s * (3 - 2 * s) - s) * .48; scena = np.exp(np.interp(.012 + .978 * s, y, np.log(e)))
zapisz('kodak-2383', film(np.interp(siatka(), x, scena), sat_adjust=1.48, projector_kelvin=5900))
