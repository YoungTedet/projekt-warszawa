# Dłoń trzymająca telefon

Obrazki `public/img/telefon/dlon-dzien.webp`, `dlon-zlota.webp` i `dlon-noc.webp` (razem ok. 0,2 MB) leżą nad telefonem w widoku z oczu. Telefon jest w nich wycięty, więc palce są przed ekranem, a reszta dłoni za nim. Nocą palce oświetla ekran.

- Siatka dłoni, szkielet palców, wagi i barwa skóry: [MakeHuman / MPFB2](https://github.com/makehumancommunity/mpfb2), CC0 (domena publiczna). Pliki źródłowe leżą na gałęzi roboczej w `modele/dlon/`, nie ma ich w `main`.
- Sprawdzone gotowce: modele dłoni ze Sketchfab i paczki rąk do gier FPS (inna licencja albo inny chwyt), ręce Rocketbox (za mało szczegółów z tak bliska). Zostało MakeHuman, bo ma CC0 i pełny szkielet palców.
- Rękaw kurtki powstał w skrypcie, bez cudzych plików.

## Jak zrobić obrazki od nowa

Potrzebny jest Blender jako moduł Pythona (`pip install bpy numpy scipy`) i `DLON=<folder z plikami MakeHuman>`.

1. `chwyt.py` dobiera kąty palców tak, żeby objęły telefon 352 × 730 px, i zapisuje `chwyt.json`.
2. `poza.py` składa dłoń w tym chwycie i zapisuje `reka.json`.
3. `render.py <plik.png> 2 72 bez -110,612,100,1100 dzien|zlota|noc` rysuje obraz (ok. 2,5 minuty na czterech rdzeniach). Nocny obraz ma potem o jedną trzecią mniej nasycenia i chłodniejszy odcień.
4. `sklad.py <plik.png> <plik.webp> 2` dodaje cień palców na ekranie i sprawdza, że nic nie zasłania pola filmu (zasady YouTube).

Postać widziana z zewnątrz (na desce i podczas odlotu mapy) wyjmuje telefon sama: `src/player/telefon-reka.js`, test `npm run test:telefon`.
