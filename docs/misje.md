# Misje

## 1. Szachista z iglicy

Na najlepszym murku przy iglicy (obelisk od strony placu przed Pałacem) siedzi Tentacion X i gra sam ze sobą w szachy. Oskar prosi go, żeby się przesiadł, i kończy się zakładem o partię. Wygrana zwalnia murek, a szachista przenosi się na ławkę na skraju placu. Pozostałe murki iglicy działają cały czas.

Jak wejść: podejść i nacisnąć E albo B na padzie. Skrót: `?misja=szachista` w adresie albo menu, zakładka Miasto, „Misja: szachista z iglicy”.

- Gracz ma białe, trzy cofnięcia ruchu i może przerwać partię: wraca do niej z tą samą pozycją (`localStorage`, klucz `warszawa.misje`).
- Po przegranej albo remisie jest rewanż. Po wygranej można grać na ławce dla zabawy.
- Nagroda za pierwszą wygraną: paczka kart do aplikacji „Twoja Talia”.
- Przeciwnik jest łatwy z założenia. Około połowy ruchów robi „z głowy” i często nie widzi wtedy zagrożenia, a przy dużej stracie się poddaje. Siłę ustawiają `ROZTARGNIENIE` i `UWAGA` w `szachy.js`. Pomiar: gracz, który zauważa 7 na 10 zagrożeń i nic nie planuje, wygrał 22 z 36 partii, przegrał 8.
- Głosów jeszcze nie ma, rozmowa idzie na napisach. Numery kwestii w `kwestie.js` będą nazwami nagrań.

### Kod

| Plik | Co robi |
|---|---|
| `src/misje/szachista.js` | Prowadzi misję. Scenariusz to generator, jedno `yield` to jedna klatka. Kamera, wejście, partia, zapis. |
| `src/misje/szachy.js`, `bot-watek.js` | Zasady i przeciwnik, bez three.js. Bot liczy w osobnym wątku. |
| `src/misje/miejsce.js` | Gdzie kto siedzi, które krawędzie są zajęte, ławka. Wspólne dla danych miasta, kolizji i obrazu. |
| `src/misje/postac.js` | Siad po turecku liczony na żywo, ręka sięga do wybranej figury. |
| `src/misje/plansza.js` | Szachownica, figury, znaki na polach, wskazywanie myszą. |
| `src/misje/kwestie.js` | Wszystkie teksty. |
| `src/ui/misja.js`, `misja.css` | Napisy, wybór odpowiedzi, podpowiedzi klawiszy. |
| `scripts/szachy-test.mjs` | `npm run test:szachy` |

W trakcie sceny `controls.scena` dostaje klawisze i mysz, a `main.js` nie rusza ciałem ani kamerą gracza. Zajęte krawędzie zdejmuje `Skater.zajmij(test)`; zwrócona funkcja oddaje je z powrotem.

### Źródła

- Zasady szachów: [chess.js](https://github.com/jhlywa/chess.js) 1.4.0, Jeff Hlywa, BSD-2-Clause.
- Przeciwnik: [js-chess-engine](https://github.com/josefjadrny/js-chess-engine) 1.0.2, Josef Jadrný, MIT. Stockfish odpadł: licencja GPL i dużo za silny. Treść obu licencji: `docs/licencje/szachy.txt`.
- Szachownica i figury: [Chess Set](https://polyhaven.com/a/chess_set), Poly Haven, CC0. Przeróbka (mniej trójkątów, tekstury webp): `scripts/modele/szachy.mjs` i `szachy.py`.
- Postać: osoba M076 z postaci miasta (`docs/ludzie.md`), w `STALI` jako `szachista`, więc nie pojawia się w tłumie. Twarz jest wymyślona.
