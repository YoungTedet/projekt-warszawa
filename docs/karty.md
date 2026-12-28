# Warszawomony i aplikacja „Twoja Talia”

Karty kolekcjonerskie w grze. Na razie w grze 3D jest aplikacja w telefonie: kolekcja, paczki i składanie talii. Sama partia z botem działa poza grą, jako osobny prototyp, i korzysta z tych samych kart.

## Zasady talii

- Talia kosztuje od 90 do 100 punktów. Liczby kart nic nie ogranicza, każda karta może być w talii raz.
- Na partię dostaje się z talii losowe karty za 80 punktów. Z tanich kart jest ich na ręce więcej, z drogich mniej. Dolna granica 90 jest po to, żeby zestaw kart nie był w każdej partii ten sam.
- Koszt karty wynika z partii bot kontra bot (ile daje jej obecność na ręce), a nie z rzadkości.
- Liczby są w `ZASADY` w `src/karty/kolekcja.js`.

## Kod

| Plik | Co robi |
|---|---|
| `src/karty/dane.js` | 47 kart, klasy i talie startowe. Pole `e` to działania karty w partii. |
| `src/karty/opisy.js` | Teksty na kartach oraz opis przyszłej ilustracji (`i`). |
| `src/karty/rysuj.js`, `karta.css` | Karta w HTML: `karta()`, `mala()`, `tyl()`. Wymiary w `cqw`, więc działa w każdym rozmiarze. |
| `src/karty/kolekcja.js` | Kolekcja, paczki i talie w `localStorage` (`warszawa3d.karty`). Bez DOM. |
| `src/karty/apka.js`, `apka.css`, `dzwieki.js` | Ekrany aplikacji w telefonie. |
| `scripts/karty-test.mjs` | `npm run test:karty` |

Nagroda za misję albo wygraną: `controls.telefon.talia.K.dodaj('zul')` daje kartę, `controls.telefon.talia.K.dodajPaczki(1)` paczkę. `dodaj()` zwraca `false`, gdy gracz ma już tę kartę.

Nowa karta: wpis w `dane.js` i `opisy.js`, obrazek `public/img/karty/<id>.webp` (400 × 400), krótka nazwa w `KROTKO`, jeśli pełna ma ponad 9 liter.

## Obrazki i czcionki

- Obrazki kart są tymczasowe, docelowo będą ilustracje w stylu anime (opisy w `opisy.js`). Teraz to kadry i plakaty z tej gry oraz jej postacie.
- Pączek, pańska skórka, dzik i burrito u rapera: Fluent Emoji, Microsoft, licencja MIT, https://github.com/microsoft/fluentui-emoji, przerobione. Treść licencji: `docs/licencje/fluent-emoji-mit.txt`.
- Czcionki Cabin i Cabin Condensed (Impallari Type) oraz Titan One (Rodrigo Fuenzalida), licencja SIL OFL 1.1, pliki z paczek Fontsource, w `src/karty/czcionki`. Treść licencji: `docs/licencje/karty-czcionki-ofl.txt`.
