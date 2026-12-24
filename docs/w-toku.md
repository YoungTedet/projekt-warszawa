# Co jest w toku (24.12.2026, 10:58)

Ostatni sprawdzony stan: commit `f4df544`. Zmiany po nim są w trakcie i mogą być niesprawdzone.

| Część | Co zostało | Pliki |
|---|---|---|
| Triki | ożywienie długiego ślizgu, amortyzacja wejścia i lądowania, gleby, wstawanie | `src/skate/` |
| Ludzie | wygląd z bliska, chód, potwierdzenie wsiadania do autobusu i tramwaju na obrazie | `src/people/` |
| Reklamy | złożenie 46 układów z historiami Warszawy do atlasu, źródła faktów, rozwieszenie, poprawa kosztów w `grafiki.md` | `src/data/grafiki.js`, `public/img/` |
| Shadery i tekstury | chodniki i place za płaskie, zmyty asfalt parkingu, posadzka przejścia podziemnego | `src/world/`, `src/post.js`, `public/tex/` |
| Menu grafiki | dowód, że każda opcja działa; pad i mysz od początku do końca | `src/graphics*.js`, `src/ui/` |
| Płynność | ruch i piesi przy Dworcu, pomiar względem `9f9738a` i `f4df544` | `src/traffic/`, `src/people/podloze.js` |

## Potem

1. Pełny `npm test`, build, wspólny pomiar przed i po bez obciążenia Maca.
2. Zejście na perony Dworca Centralnego (dziś się nie da), według zdjęć i danych OSM.
3. Kolejne porównania ze zdjęciami: otoczenie Pałacu, metro Centrum, Dworzec.

Zasady dla agentów i podział plików: `robocze/brief2.md` (poza gitem). Kie.ai: łącznie najwyżej 2 USD, prawdziwy dziennik w `robocze/grafiki/dziennik.jsonl`.
