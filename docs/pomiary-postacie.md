# Pomiar: dawne modele ludzi (6347494) i 238 nowych postaci (7e4f0bf)

27 grudnia 2026, MacBook na zasilaczu, Chrome bez okna, 1440 × 813 pikseli, preset „wysoka”, wersja budowana z `__app`, pliki z dysku tego komputera. Siedem uruchomień po kolei, zawsze jedna przeglądarka i pusty profil, kolejność: stara, stara, nowa, nowa, stara, stara, nowa. Skrypt: `scripts/porownanie-wersji.mjs`.

| Co | 6347494 | 7e4f0bf |
|---|---|---|
| wersja do wydania na dysku | 345 MB | 279 MB |
| gra gotowa do chodzenia | 2,2–2,3 s | 2,1–2,2 s |
| pojawiają się ludzie | 17,7–18,4 s | 9,8–9,9 s |
| pobrane do pojawienia się ludzi | 96 MB | 61 MB |
| pobrane po wczytaniu wszystkiego | 105,5 MB, 713 plików | 67,4 MB, 634–635 plików |
| czas klatki, Patelnia (mediana; 95%) | 16,5–17,0; 18,3–19,0 ms | 14,4–14,7; 17,5–19,2 ms |
| czas klatki, Marszałkowska (mediana; 95%) | 19,1–20,1; 21,4–22,0 ms | 17,5–18,1; 20,9–21,2 ms |
| pamięć procesu karty | 3735–3776 MB | 3228–3279 MB |
| pamięć strony | 1939–3079 MB | 2232–2455 MB |

Czas klatki to rysowanie razem z odczytem jednego piksela (150 klatek), więc nie jest ograniczony odświeżaniem ekranu. Przy zwykłym rysowaniu obie wersje trzymają 60 klatek na sekundę. Pamięć strony waha się między uruchomieniami, nie wyciągaj z niej wniosków. Między wersjami są też inne zmiany niż postacie. Przez internet różnica w czekaniu będzie większa, bo zależy od łącza.
