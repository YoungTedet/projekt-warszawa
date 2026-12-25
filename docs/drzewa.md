# Drzewa z bliska

Stan: kod napisany 25.12.2026, do sprawdzenia w grze.

## Źródła

| Co | Źródło | Licencja | Użycie |
|---|---|---|---|
| liście lipy i topoli | ambientCG, LeafSet004, <https://ambientcg.com/a/LeafSet004> | CC0 (<https://docs.ambientcg.com/license/>) | `public/tex/pedy/004-*.jpg` |
| liście klonu i platana | ambientCG, LeafSet010, <https://ambientcg.com/a/LeafSet010> | CC0 | `public/tex/pedy/010-*.jpg` |
| liście młodych drzew; zwężone: listki jesionu, glediczji i kasztana | ambientCG, LeafSet024, <https://ambientcg.com/a/LeafSet024> | CC0 | `public/tex/pedy/024-*.jpg` |

Pliki to niezmienione `Color` i `Opacity` w wersji 1K-JPG, pobrane 24.12.2026 (razem 2 MB). Kora bez zmian: `kora.webp` (docs/tekstury.md).

Sprawdzone i niewzięte: ez-tree (Daniel Greenheck, MIT, <https://github.com/dgreenheck/ez-tree>). Tworzy każde drzewo jako osobną siatkę, a tutaj wszystkie gatunki rysują się jednym wywołaniem z danych w teksturze i muszą pasować do dalszych modeli. Ma też tylko cztery tekstury liści (jesion, osika, dąb, sosna). Nic z niego nie skopiowano.

## Jak to działa

- `src/world/konary.js`: gałązki i pędy z liśćmi, zasięg `REACH`, najwyżej `MOST` drzew naraz, przycinanie gałęzi nad chodnikiem i jezdnią (`clearAt`), podmuchy (`gust`), pora roku (`season`, barwy `FALL`).
- `src/world/pedy-rysuj.js`: składa atlas pędów ze zdjęć (2048 × 2048, 16 pól, dwa na gatunek); `pedy-worker.js` robi to poza głównym wątkiem, `pedy.js` wczytuje wynik.
- `src/world/misy.js`: misy ziemi i kraty przy drzewach w bruku.
- `src/world/trees.js`: wspólny szkielet, trzy odmiany kształtu na gatunek (`VARS`), światło, wybór drzew; `treeAt(x, z, r)` podaje gatunek, wysokość, promień korony i barwę.

Karty dawnego modelu ubywają w tym samym tempie, w jakim przybywa pędów. Ustawienie „Drzewa: proste” wyłącza pędy, „średnie” skraca zasięg.

Jesień: `season.uAutumn.value = 1` w `konary.js`. Domyślnie 0 i nie ma jej w menu.

## Sprawdzenie

`npm run test:drzewa` (`scripts/drzewa-test.mjs`, ok. 0,5 s, bez grafiki) liczy w Node to samo co shader: najdłuższy odcinek gałązki i konaru, odległość od pnia, skrajnię nad chodnikiem i jezdnią, gałązki kończące się bez liści oraz wypełnienie korony piętrami i w środku (`--pietra` wypisuje szczegóły). Po zmianie `shaped()`, `clearAt()`, `raised()` lub `wavy()` w shaderze popraw odpowiedniki w teście.
