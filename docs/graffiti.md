# Graffiti i wlepki

**Obrazy powstały w AI** (Kie.ai, model `nano-banana-3`) 26.12.2026: 70 arkuszy w trzech seriach, 288 kredytów. Nie są kopią prac prawdziwych twórców, a ksywki, marki i postacie są zmyślone. Hasła polityczne nawiązują do takich, które wiszą na murach, ale są zmienione: bez nazwisk, znaków partii i nawoływania do przemocy.

Do rozważenia przed upublicznieniem gry: wlepki 247 (SANTA KLAUZ) i 248 (TRASHER) są bliskie prawdziwym znakom marek deskorolkowych, podobnie 546 (SPITFAJER). „Legion Warszawa” (401–445) to parodia klubu: bez herbu, barwy zawsze w kolejności czerwony, zielony, czarny, biały; rok 1916 i nazwa trybuny „Żyleta” są prawdziwe.

## Pliki

| Plik | Co to jest |
|---|---|
| `public/img/graffiti-mury.webp` | 77 kolorowych prac na ściany (3,9 MB) |
| `public/img/graffiti-wlepki.webp` | 136 wlepek (2,5 MB) |
| `public/img/graffiti-tagi.webp` | 148 podpisów, haseł i szablonów (1,3 MB): samo krycie w odcieniach szarości, bo barwę farby każda kopia dostaje osobno z `FARBY` |
| `src/data/graffiti-atlas.js` | **wynik generatora**: numer pracy → rodzaj, atlas, pole, krycie, jasność. Numery są te same co na tablicach pokazanych Tadeuszowi |
| `src/data/graffiti.js` | **wynik generatora**: `GRAFFITI` (po 8 liczb: numer pracy + 1000 · numer farby, x, y, z w cm, kąt·1000, wysokość w cm, przechył·1000, promień słupa w mm) i `SLEPE` (zamurowane okna parteru pod dużymi pracami) |
| `src/world/graffiti.js` | rysowanie: trzy siatki na całe miasto, ślady wieku liczy shader; `atlas()` daje obraz także skateparkowi |
| `scripts/graffiti/wytnij.py` | wycina prace z arkuszy (tło zielone, magenta lub białe); `pomin` w liście arkuszy to pola do pominięcia |
| `scripts/graffiti/atlas.py` | układa atlasy, postarza litery haseł |
| `scripts/graffiti/rozmiesc.mjs` | rozmieszcza prace w mieście |

Pełne arkusze (WebP) leżą na gałęzi `claude/project-thread-wg9rvf` w `graffiti/pelne/`.

## Zmiany

- **Usunąć pracę**: dopisz jej numer do `BEZ` w `atlas.py`, potem `python3 scripts/graffiti/atlas.py <folder z arkuszami>` i `npm run data:graffiti`. Wymaga Pythona z pakietami `pillow`, `numpy`, `scipy`, `rectpack`.
- **Więcej albo mniej prac**: liczby `n` w wywołaniach `hang()` na końcu `rozmiesc.mjs`. `npm run data:graffiti -- --gdzie` wypisuje miejsca do obejrzenia w grze.
- **Po zmianie budynków, wejść lub wyposażenia ulic**: `npm run data:graffiti`, potem `npm run test:graffiti`.

## Zasady rozmieszczania

Duże prace trafiają na ślepe ściany, parkany, wiadukty i podwórka, a na fasadach od ulicy są tylko tagi. Liczy się to, skąd ścianę widać i czy da się do niej podejść. Nic nie wchodzi na drzwi, okna, witryny, rury ani detale; pod dużą pracą na podwórku wolno zamurować najwyżej 30% okien parteru. Na szczytach kamienic wiszą prace widoczne z ulicy nad dachem sąsiada. Kopie tej samej pracy dzieli co najmniej 170 m (podpisy), 110 m (wlepki) albo 220 m i więcej (reszta): pilnują tego `same` w `hang()` i `APART`, a `upTo()` ogranicza liczbę kopii. Podpis dostaje farbę, którą widać na danej ścianie (`dye()`). Pomniki, Pałac i kościoły są czyste.
