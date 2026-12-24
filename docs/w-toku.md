# Co jest w toku (24.12.2026, 12:15)

Ostatni sprawdzony stan: commit `9f1102f` (deska, ludzie, płynność, światło etap 2, reklamy etap 1, menu grafiki). Zmiany po nim są w trakcie i mogą być niesprawdzone.

| Część | Co zostało | Pliki |
|---|---|---|
| Domy Centrum, **pierwsze w kolejce** | nazwy wybrane przez Tadeusza: HalfPrice → FullPrice, adidas → adi, TK Maxx → TK Loww, Flying Tiger → Swimming Elephant (nowy motyw: pływający słoń), wszędzie w mieście; rolety, witryny, noc, przeniesienie dawnych plansz, `scripts/domy-test.mjs`, tabela marek | `src/data/{shops,grafiki}.js`, `src/landmarks/decor/marszalkowska.js` |
| Triki: duży skok | decyzja Tadeusza: czyste lądowanie z różnicy poziomów do 6 m, wyżej „Za wysoko"; testy tuż pod i nad 6 m i na schodach do przejścia | `src/skate/` |
| Triki, etap 2 | zeskok z krawędzi (nogi za proste), loty na rampie, siedem chwytów, przegląd flipów, lipslide | `src/skate/` |
| Ludzie, etap 2 | twarze z bliska (zróżnicowanie, grzywki), tłok w autobusie, włosy falowane | `src/people/` |
| Shadery, etap 3 | asfalt i płyty według zdjęć, korony od spodu, woda i fontanny, elewacje poza Pałacem | `src/world/` |
| Płynność, etap 2 | zacięcia po skoku do miejsca, wczytywanie, liczba wywołań; pomiar w ciszy `robocze/plynnosc/pomiar.sh` | `src/traffic/`, `src/world/world.js` |

## Potem

1. Pełny `npm test`, build, wspólny pomiar przed i po bez obciążenia Maca.
2. Zejście na perony Dworca Centralnego (dziś się nie da), według zdjęć i danych OSM.
3. Kolejne porównania ze zdjęciami: otoczenie Pałacu, metro Centrum, Dworzec.

Zasady dla agentów i podział plików: `robocze/brief2.md` (poza gitem). Kie.ai: decyzją Tadeusza z 24.12.2026 reklamy generuje `nano-banana-3` do wyczerpania salda (11:47: 1201,96 kredytu), bez doładowań; dziennik w `robocze/grafiki/dziennik.jsonl`.
