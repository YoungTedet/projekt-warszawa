# Co jest w toku (24.12.2026, 12:08)

Ostatni sprawdzony stan: commit `c6310fb` (deska z poprawkami poziomów, poręczy i schodów, nawierzchnie, reklamy etap 1, menu grafiki). Zmiany po nim są w trakcie i mogą być niesprawdzone.

| Część | Co zostało | Pliki |
|---|---|---|
| Domy Centrum, **pierwsze w kolejce** | nazwy wybrane przez Tadeusza: HalfPrice → FullPrice, adidas → adi, TK Maxx → TK Loww, Flying Tiger → Swimming Elephant (nowy motyw: pływający słoń), wszędzie w mieście; rolety, witryny, noc, przeniesienie dawnych plansz, `scripts/domy-test.mjs`, tabela marek | `src/data/{shops,grafiki}.js`, `src/landmarks/decor/marszalkowska.js` |
| Triki, etap 2 | zeskok z krawędzi (nogi za proste), loty na rampie, siedem chwytów, przegląd flipów, lipslide | `src/skate/` |
| Ludzie | wygląd z bliska, chód, potwierdzenie wsiadania do autobusu i tramwaju na obrazie | `src/people/` |
| Shadery i tekstury | chodniki i place za płaskie, zmyty asfalt parkingu, posadzka przejścia podziemnego | `src/world/`, `src/post.js`, `public/tex/` |
| Płynność | ruch i piesi przy Dworcu, pomiar względem `9f9738a` i `f4df544` | `src/traffic/`, `src/people/podloze.js` |

## Potem

1. Pełny `npm test`, build, wspólny pomiar przed i po bez obciążenia Maca.
2. Zejście na perony Dworca Centralnego (dziś się nie da), według zdjęć i danych OSM.
3. Kolejne porównania ze zdjęciami: otoczenie Pałacu, metro Centrum, Dworzec.

Zasady dla agentów i podział plików: `robocze/brief2.md` (poza gitem). Kie.ai: decyzją Tadeusza z 24.12.2026 reklamy generuje `nano-banana-3` do wyczerpania salda (11:47: 1201,96 kredytu), bez doładowań; dziennik w `robocze/grafiki/dziennik.jsonl`.
