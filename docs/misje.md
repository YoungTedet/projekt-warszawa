# Misje

## 1. Szachista z iglicy

Na najlepszym murku przy iglicy (obelisk od strony placu przed Pałacem) siedzi Tentacion X i gra sam ze sobą w szachy. Oskar prosi go, żeby się przesiadł, i kończy się zakładem o partię. Wygrana zwalnia murek, a szachista przenosi się na ławkę na skraju placu. Pozostałe murki iglicy działają cały czas.

Jak wejść: podejść i nacisnąć E albo B na padzie. Skrót: `?misja=szachista` w adresie albo menu, zakładka Miasto, „Misja: szachista z iglicy”.

- Gracz ma białe, trzy cofnięcia ruchu i może przerwać partię: wraca do niej z tą samą pozycją (`localStorage`, klucz `warszawa.misje`).
- Po przegranej albo remisie jest rewanż. Po wygranej można grać na ławce dla zabawy.
- Nagroda za pierwszą wygraną: paczka kart do aplikacji „Twoja Talia”.
- Partię widać oczami Oskara (`planGry` w `szachista.js`): siedzi prosto i ma przed sobą przeciwnika i planszę, a gdy zaczyna wybierać ruch, nachyla się. Prawa gałka albo mysz przy krawędzi ekranu obraca głowę, Y albo C pochyla go nad planszą.
- Siła przeciwnika to `ELO` w `szachy.js`, w skali chess.com. Tadeusz wybrał 700.
- Głosów jeszcze nie ma, rozmowa idzie na napisach. Numery kwestii w `kwestie.js` będą nazwami nagrań.

### Kod

| Plik | Co robi |
|---|---|
| `src/misje/szachista.js` | Prowadzi misję. Scenariusz to generator, jedno `yield` to jedna klatka. Kamera, wejście, partia, zapis. |
| `src/misje/szachy.js`, `bot-watek.js` | Zasady i przeciwnik, bez three.js. Bot liczy w osobnym wątku. |
| `src/misje/otwarcia.js` | Spis otwarć, generowany przez `scripts/szachy-otwarcia.mjs`. |
| `src/misje/miejsce.js` | Gdzie kto siedzi, które krawędzie są zajęte, ławka. Wspólne dla danych miasta, kolizji i obrazu. |
| `src/misje/postac.js` | Siad po turecku liczony na żywo, ręka sięga do wybranej figury. |
| `src/misje/plansza.js` | Szachownica, figury, znaki na polach, wskazywanie myszą. |
| `src/misje/kwestie.js` | Wszystkie teksty. |
| `src/ui/misja.js`, `misja.css` | Napisy, wybór odpowiedzi, podpowiedzi klawiszy. |
| `scripts/szachy-test.mjs` | `npm run test:szachy` |

W trakcie sceny `controls.scena` dostaje klawisze i mysz, a `main.js` nie rusza ciałem ani kamerą gracza. Zajęte krawędzie zdejmuje `Skater.zajmij(test)`; zwrócona funkcja oddaje je z powrotem.

### Siła przeciwnika

Silnik ocenia każdy ruch osobno (najlepsza odpowiedź i wszystkie wymiany), a `jakCzlowiek()` gubi część tego, co widać: `uwaga` to udział zauważonych zagrożeń, `szum` to niepewność oceny. Sam silnik z opcją `analysis` podaje dokładną ocenę tylko najlepszego ruchu, dlatego liczymy wprost przez `negamax`. Pierwsze ruchy pochodzą ze spisu `otwarcia.js` (co grają ludzie o rankingu 1000–1400 na Lichess).

Pomiar z 28.12.2026: mecze po 60 partii z Maia3 5M, modelem, który gra jak człowiek o podanym rankingu Lichess. Sam model sprawdziliśmy na 7 tysiącach pozycji z prawdziwych partii: jego błędy zgadzają się z błędami ludzi o tym rankingu.

| Ustawienie | Wynik | Lichess | chess.com |
|---|---|---|---|
| pierwsza wersja bota | 10% z Maią 600 | około 220 | poniżej skali |
| `uwaga` 0,75, `szum` 50 | 34% z Maią 1000 | około 920 | około 325 |
| `uwaga` 0,88, `szum` 37,5 | 42% z Maią 1200, czarnymi, 180 partii | około 1180 | około 670 |
| `uwaga` 1, `szum` 12 | 74% z Maią 1500 | około 1680 | około 1340 |

Przelicznik: chess.com 815 to około 1290 na Lichess, 995 to około 1425 ([chessiro.com](https://chessiro.com/chess-rating-converter)), niżej ta sama prosta. Dokładność całości to około ±100 punktów. Maia3 służyła tylko do pomiaru i nie ma jej w grze ani w repozytorium, bo kod jest na AGPL-3.0.

### Źródła

- Zasady szachów: [chess.js](https://github.com/jhlywa/chess.js) 1.4.0, Jeff Hlywa, BSD-2-Clause.
- Przeciwnik: ocena ruchów z [js-chess-engine](https://github.com/josefjadrny/js-chess-engine) 2.4.6, Josef Jadrný, MIT. Stockfish odpadł: licencja GPL i dużo za silny. Treść obu licencji: `docs/licencje/szachy.txt`.
- Otwarcia: 20 tysięcy partii z Lichess ([Chess Game Dataset](https://github.com/rfordatascience/tidytuesday/tree/main/data/2024/2024-10-01), dane Lichess CC0), plik `chess.csv`.
- Szachownica i figury: [Chess Set](https://polyhaven.com/a/chess_set), Poly Haven, CC0. Przeróbka (mniej trójkątów, tekstury webp): `scripts/modele/szachy.mjs` i `szachy.py`.
- Postać: osoba M076 z postaci miasta (`docs/ludzie.md`), w `STALI` jako `szachista`, więc nie pojawia się w tłumie. Twarz jest wymyślona.
