# Modele spotów partii B

## Posąg do konserwacji (Poly Haven, CC0)

| Klucz | Źródło | Autor | Trójkąty | Zmiany |
|---|---|---|---|---|
| `posag` | [Gothic Statue](https://polyhaven.com/a/gothic_statue) | Benny Weimer | 27739 → 9998, 2898, 2257 | położony na boku i pochylony o 10°, wymiary jak w skanie (1,8 × 1,6 × 1,45 m) |

Licencja: CC0 (wszystkie modele Poly Haven). Pobrana wersja: glTF z teksturami 1k (3,9 MB, poza gitem).

Robią go `node scripts/modele/spoty40-b-posag.mjs <folder ze skanem> <folder roboczy>` (siatki, cień z zagłębień; potrzebuje pakietów `meshoptimizer` i `three-mesh-bvh`) i `python3 -I scripts/modele/spoty40-b-posag.py <folder ze skanem> <folder roboczy>` (tekstura: jaśniejszy kamień, mech tylko w zagłębieniach, wpalony cień). Wynik: `public/modele/spoty40-b-posag.dat` (0,23 MB, format `spoty.dat`) i `spoty40-b-posag.webp` (0,23 MB, 1024 × 1024).

Rysuje `src/landmarks/decor/spoty40/spoty40-b-posag.js`: pliki pobierają się dopiero, gdy posąg pierwszy raz jest w kadrze bliżej niż 300 m, a poziomy zmieniają się 12 i 45 m od środka. Pasy i poduszki w `posag_laweta` (`decor/spoty40/b.js`) mają punkty z obrysu tego modelu, więc po zmianie ułożenia trzeba je poprawić.

Najdalszy poziom ma więcej trójkątów niż przy pniu, bo tekstura skanu jest pocięta na bardzo wiele kawałków i ich szwy ograniczają upraszczanie.

Pozostałe modele partii są zbudowane w kodzie.
