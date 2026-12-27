# Wersje kolorów

Menu grafiki, „Klimat”, „Kolory”. Każda wersja to tablica barw 33 × 33 × 33 w `public/tex/kolory/*.bin` (RGB, czerwień zmienia się najszybciej). Obraz przechodzi przez nią w `src/post.js`, kod jest w `src/kolory.js`.

| Wersja | Skąd |
|---|---|
| Ciepła klisza, Kino, Naturalne, Mocne kino (domyślne) i jego odmiany 4A–4E | własne wzory: `scripts/kolory/tablice.py` |
| Kodak 2383 | `scripts/kolory/kodak.py`: pakiet [spectral_film_lut](https://github.com/JanLohse/spectral_film_lut) 0.20.1, autor Jan Lohse, licencja MIT; liczy film 5207 i taśmę 2383 z danych technicznych producenta |

Kodak jest znakiem firmy Eastman Kodak. Nazwa mówi tylko, którą taśmę naśladuje tablica; gra nie jest z tą firmą związana.

Sprawdzone i niewzięte: paczki gotowych tablic bez jasnej licencji, spektrafilm (GPL) i SoftLoaf-Spectral (AGPL).
Nowa wersja: plik `.bin`, nazwa na końcu `KOLORY` w `src/kolory.js` i w opcji `kolory` w `src/graphics.js`.
