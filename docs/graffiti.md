# Graffiti i wlepki

**Obrazy powstały w AI** (Kie.ai, model `nano-banana-3`) 26.12.2026: 47 arkuszy, 188 kredytów. Nie są kopią prac prawdziwych twórców, a ksywki, marki i postacie są zmyślone. Hasła polityczne nawiązują do takich, które wiszą na murach, ale są zmienione: bez nazwisk, znaków partii i nawoływania do przemocy.

Do rozważenia przed upublicznieniem gry: wlepki 247 (SANTA KLAUZ) i 248 (TRASHER) są bliskie prawdziwym znakom marek deskorolkowych.

## Pliki

| Plik | Co to jest |
|---|---|
| `public/img/graffiti-mury.webp` | 96 prac na ściany (4,0 MB) |
| `public/img/graffiti-wlepki.webp` | 55 wlepek (0,9 MB) |
| `src/data/graffiti-atlas.js` | **wynik generatora**: numer pracy → rodzaj, atlas, pole, krycie, jasność. Numery są te same co na tablicach pokazanych Tadeuszowi |
| `src/data/graffiti.js` | **wynik generatora**: `GRAFFITI` (po 8 liczb: numer, x, y, z w cm, kąt·1000, wysokość w cm, przechył·1000, promień słupa w mm) i `SLEPE` (zamurowane okna parteru pod dużymi pracami) |
| `src/world/graffiti.js` | rysowanie: dwie siatki na całe miasto, ślady wieku liczy shader; `atlas()` daje obraz także skateparkowi |
| `scripts/graffiti/wytnij.py` | wycina prace z arkuszy (tło zielone lub białe) |
| `scripts/graffiti/atlas.py` | układa atlasy, postarza litery haseł |
| `scripts/graffiti/rozmiesc.mjs` | rozmieszcza prace w mieście |

Pełne arkusze (WebP) leżą na gałęzi `claude/project-thread-wg9rvf` w `graffiti/pelne/`.

## Zmiany

- **Usunąć pracę**: dopisz jej numer do `BEZ` w `atlas.py`, potem `python3 scripts/graffiti/atlas.py <folder z arkuszami>` i `npm run data:graffiti`. Wymaga Pythona z pakietami `pillow`, `numpy`, `scipy`, `rectpack`.
- **Więcej albo mniej prac**: liczby `n` w wywołaniach `hang()` na końcu `rozmiesc.mjs`. `npm run data:graffiti -- --gdzie` wypisuje miejsca do obejrzenia w grze.
- **Po zmianie budynków, wejść lub wyposażenia ulic**: `npm run data:graffiti`, potem `npm run test:graffiti`.

## Zasady rozmieszczania

Duże prace trafiają na ślepe ściany, parkany, wiadukty i podwórka, a na fasadach od ulicy są tylko tagi. Liczy się to, skąd ścianę widać i czy da się do niej podejść. Nic nie wchodzi na drzwi, okna, witryny, rury ani detale; pod dużą pracą na podwórku wolno zamurować najwyżej 30% okien parteru. Na szczytach kamienic wiszą prace widoczne z ulicy nad dachem sąsiada. Ta sama praca nie powtarza się w pobliżu. Pomniki, Pałac i kościoły są czyste.
