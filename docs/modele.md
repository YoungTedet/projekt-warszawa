# Gotowe modele w grze

Meble uliczne z Poly Haven, licencja CC0 (podanie autora nie jest wymagane, podajemy je i tak).

| W grze | Model | Autor |
|---|---|---|
| stolik i krzesła w ogródkach | [outdoor_table_chair_set_01](https://polyhaven.com/a/outdoor_table_chair_set_01) | James Ray Cock |
| ławki z oparciem i bez | [modular_street_seating](https://polyhaven.com/a/modular_street_seating) | Stuart Attenborrow |
| tablica z menu przed lokalem (napisy własne, zmyślone) | [standing_chalkboard_01](https://polyhaven.com/a/standing_chalkboard_01) | ParzivalCG |
| donice (dwa rzędy skrzyń) | [planter_box_01](https://polyhaven.com/a/planter_box_01) | James Ray Cock |

## Jak to działa

- `scripts/modele/atlas.py` składa tekstury w `public/modele/ulica.webp`, a `scripts/modele/ulica.mjs` upraszcza geometrię i zapisuje `public/modele/ulica.dat`. Oba biorą folder z modelami w formacie glTF 1k (u Tadeusza `robocze/polyhaven`, poza gitem).
- Każdy model ma dwie wersje z bliska (do 40 m, razy mnożnik zasięgu szczegółów): prostszą na niskiej i średniej, dokładną na wysokiej i ultra. Dalej stoją dawne proste modele.
- `src/world/gotowe.js` podmienia geometrię w miejscu po pobraniu plików. Bez nich i w testach zostają proste modele.
- Kolizje, rozmieszczenie i wysokość siedzisk są bez zmian.
- Nowy model: wpis w `CELLS` (oba skrypty) i `MODELS`, potem `readyModel()` i `readyLod()` tam, gdzie jest rysowany.
