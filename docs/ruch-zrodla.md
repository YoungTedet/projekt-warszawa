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

Pełna lista (nagranie i nazwa ruchu): `scripts/ruch-spis.txt`; wiersze „odpada po obejrzeniu” nie są w grze. Składanie: `node scripts/ruch.mjs buduj` z plików `robocze/ruch/{cmu,100style,quaternius1,quaternius2}`; wynik: `public/ruchy/klipy.bin` i `src/people/nagrania-spis.js`.

Przeróbka: przeniesienie na szkielet gry (`scripts/bvh.mjs`), wycięcie pętli o podobnym początku i końcu, przyklejenie stóp, ustawienie kolan przy prawie prostych nogach, odsunięcie dłoni od ciała, zapis po 51 liczb na klatkę.

Sprawdzone gotowe narzędzia: `BVHLoader` z three.js czyta te pliki, ale nie zastępuje przeniesienia, a `SkeletonUtils.retargetClip` wymaga siatki ze szkieletem three.js. Nasi ludzie mają kości w teksturze i nogi liczone od stóp, więc zostaje własny skrypt.

### Przejścia między ruchami deskorolkarza

Wygaszanie różnicy zamiast sprężyn (inertialization): wzór na tłumienie krytyczne z `spring.h`, Daniel Holden, github.com/orangeduck/Motion-Matching, licencja MIT. Zapisany na nowo w `Springs.follow` w `src/skate/rider.js`; plików projektu nie dołączamy.

Ręka sięgająca do deski w chwycie: tor najmniejszego szarpnięcia (minimum jerk), T. Flash i N. Hogan, „The coordination of arm movements”, Journal of Neuroscience 5 (1985). Bierzemy sam wzór.

### Granice ludzkiego ruchu w testach

`LIMITS` w `scripts/cialo.mjs` to największe wartości z 31 nagrań CMU: 15 z deskorolki (temat 134) i 16 żywych ruchów innych osób. Miary liczone są względem tułowia, a dla nóg względem bioder.

| Miara | Granica |
|---|---|
| zgięcie łokcia | 148° |
| ramię od zwisu | 126° |
| dłoń za plecami | 0,41 m |
| dłoń po drugiej stronie ciała | 0,10 m |
| dłoń nad barkiem | 0,37 m |
| prędkość dłoni i łokcia | 5,44 i 3,24 m/s |
| przyspieszenie dłoni i łokcia | 91 i 69 m/s² |
| prędkość kolana i stopy | 6,4 i 7,9 m/s |

`ride-test.mjs` sprawdza każdą klatkę wszystkich ruchów z `scripts/cialo-proby.mjs` w obu ustawieniach. Jazda, skręt, hamowanie i skoki muszą się mieścić we wszystkich granicach. Dla pozostałych ruchów `KNOWN` to liczba ruchów, które jeszcze którąś przekraczają; wolno ją tylko zmniejszać. Granice zmienia się wyłącznie po nowym pomiarze nagrań.

## 100STYLE

- Autorzy: Ian Mason, Sebastian Starke, Taku Komura. Strona: ianxmason.github.io/100style, pliki: zenodo.org/records/8127870. Licencja CC BY 4.0 (creativecommons.org/licenses/by/4.0), sprawdzona 24.12.2026 w opisie zbioru na Zenodo.
- Pobrane 25.12.2026 pojedyncze pliki (28 z 810 nagrań, ok. 88 MB z 1,5 GB) narzędziem `robocze/zachowania/narzedzia/zip_zasieg.py`.
- W grze: chód i stanie z rękami w kieszeniach, za plecami i założonymi, rozmowa przez telefon, starsza osoba, ciężki, dumny i pospieszny krok, ręce na biodrach, patrzenie w górę (klipy `s…` w `scripts/ruch-spis.txt`). Ruch przycięty, zapętlony i przeniesiony na nasz szkielet.

## Quaternius, Universal Animation Library 1 i 2

- Autor: Quaternius (quaternius.com). Licencja CC0, sprawdzona w `License.txt` w obu paczkach. Pobrane 25.12.2026 z opengameart.org (wersje Standard, 25 MB).
- W grze: rozmowa z gestami na stojąco i na siedząco, telefon, siedzenie, kciuk w górę (klipy `q…`).
- Paczka 1 ma inne nazwy kości, więc przed przeróbką zmieniliśmy je w kopii pliku GLB.
