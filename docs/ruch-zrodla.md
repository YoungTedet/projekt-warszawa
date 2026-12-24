# Źródła nagrań ruchu

Surowe pliki nie trafiają do repozytorium. W grze są tylko krótkie, przerobione klipy.

## CMU Graphics Lab Motion Capture Database

- Strona: mocap.cs.cmu.edu. Podpis, o który proszą autorzy: dane pochodzą z mocap.cs.cmu.edu, a baza powstała dzięki finansowaniu NSF EIA-0196217.
- Warunki: wolno używać w badaniach i w produktach komercyjnych, także po przeróbce. Nie sprzedajemy samych nagrań, także po konwersji.
- Pliki BVH: konwersja Bruce'a Hahne'a (cgspeed.com), pobrane 24.12.2026 z kopii github.com/Shriinivas/cmubvh. Według jego opisu konwersja nie dodaje własnych ograniczeń.

### Deskorolka: osoba 134

| Co | Nagrania | W grze |
|---|---|---|
| odepchnięcie w jeździe | 134_02, 06, 07, 08, 09 | pięć wariantów na zmianę |
| ruszanie z miejsca | 134_14 | pierwsze odepchnięcie poniżej 0,7 m/s |
| jazda na wprost | 134_02, 07, 09, 10, 11, 13 | fragmenty po 0,35–0,65 s, przenikane i odtwarzane tam i z powrotem |
| skręt na piętach i na palcach | 134_03, 134_15 | średnia poza |
| przysiad | 134_01 | średnia poza, domieszka przy dużej prędkości |

Przeróbka (`scripts/deska-ruch.mjs`, wczytywanie BVH w `scripts/bvh.mjs`): przeniesienie na szkielet gry, początek układu pod przednią stopą, odbicie z goofy do regular, wygładzenie ok. 50 ms, podział odepchnięcia na cztery fazy. Wynik: `src/skate/ruch-dane.js`, 28 KB. Stopy nie są brane wprost z nagrania: przednią trzyma blat, a odpychającą ziemia (`src/skate/ruch.js`).

Odtworzenie: `node scripts/deska-ruch.mjs <katalog z plikami 134_*.bvh>`.

### Przechodnie, stojący i siedzący

Pełna lista (nagranie i nazwa ruchu): `scripts/ruch-spis.txt`; wiersze „odpada po obejrzeniu” nie są w grze. Składanie: `node scripts/ruch.mjs buduj` z plików `robocze/ruch/cmu/*.bvh`; wynik: `public/ruchy/klipy.bin` i `src/people/nagrania-spis.js`.

Przeróbka: przeniesienie na szkielet gry (`scripts/bvh.mjs`), wycięcie pętli o podobnym początku i końcu, przyklejenie stóp, ustawienie kolan przy prawie prostych nogach, odsunięcie dłoni od ciała, zapis po 51 liczb na klatkę.

Sprawdzone gotowe narzędzia: `BVHLoader` z three.js czyta te pliki, ale nie zastępuje przeniesienia, a `SkeletonUtils.retargetClip` wymaga siatki ze szkieletem three.js. Nasi ludzie mają kości w teksturze i nogi liczone od stóp, więc zostaje własny skrypt.

### Przejścia między ruchami deskorolkarza

Wygaszanie różnicy zamiast sprężyn (inertialization): wzór na tłumienie krytyczne z `spring.h`, Daniel Holden, github.com/orangeduck/Motion-Matching, licencja MIT. Zapisany na nowo w `Springs.follow` w `src/skate/rider.js`; plików projektu nie dołączamy.
