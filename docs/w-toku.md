# Co jest w toku (24.12.2026, 11:45)

Ostatni sprawdzony stan: commit `e6836f9` (deska, nawierzchnie i światło, reklamy: etapy 1). Zmiany po nim są w trakcie i mogą być niesprawdzone.

| Część | Co zostało | Pliki |
|---|---|---|
| Triki: błędy zgłoszone przez Tadeusza, pierwszeństwo | 1) wejście na deskę, respawn i znacznik na każdej wysokości, 2) brakujące krawędzie poręczy i murków przy schodach, 3) zjazd po schodach = gleba, pochylnie przejezdne; testy na wszystkie trzy | `src/skate/`, `src/main.js`, `src/player/collision.js` |
| Domy Centrum (uwaga Tadeusza, pierwszeństwo w reklamach) | na budynku tylko reklamy sklepów, które tam są, pod zmyślonymi nazwami; każda reklama ma swój lokal; test i źródła w `docs/referencje-domy-centrum.md` | `src/data/{shops,grafiki}.js`, `src/landmarks/decor/marszalkowska.js` |
| Triki, etap 2 | zeskok z krawędzi (nogi za proste), loty na rampie, siedem chwytów, przegląd flipów, lipslide | `src/skate/` |
| Ludzie | wygląd z bliska, chód, potwierdzenie wsiadania do autobusu i tramwaju na obrazie | `src/people/` |
| Reklamy | złożenie 46 układów z historiami Warszawy do atlasu, źródła faktów, rozwieszenie, poprawa kosztów w `grafiki.md` | `src/data/grafiki.js`, `public/img/` |
| Shadery i tekstury | chodniki i place za płaskie, zmyty asfalt parkingu, posadzka przejścia podziemnego | `src/world/`, `src/post.js`, `public/tex/` |
| Menu grafiki | dowód, że każda opcja działa; pad i mysz od początku do końca | `src/graphics*.js`, `src/ui/` |
| Płynność | ruch i piesi przy Dworcu, pomiar względem `9f9738a` i `f4df544` | `src/traffic/`, `src/people/podloze.js` |

## Potem

1. Pełny `npm test`, build, wspólny pomiar przed i po bez obciążenia Maca.
2. Zejście na perony Dworca Centralnego (dziś się nie da), według zdjęć i danych OSM.
3. Kolejne porównania ze zdjęciami: otoczenie Pałacu, metro Centrum, Dworzec.

Zasady dla agentów i podział plików: `robocze/brief2.md` (poza gitem). Kie.ai: decyzją Tadeusza z 24.12.2026 reklamy generuje `nano-banana-3` do wyczerpania salda (11:47: 1201,96 kredytu), bez doładowań; dziennik w `robocze/grafiki/dziennik.jsonl`.
