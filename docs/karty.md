# Warszawomony, „Twoja Talia” i pieniądze

Karty kolekcjonerskie w grze. Na placu Centralnym pod Pałacem siedzą gracze: można im rzucić wyzwanie i zagrać o pieniądze. Aplikacja „Twoja Talia” otwiera się z widżetu w telefonie na cały ekran: kolekcja jako ściana kart, talie i paczki.

## Partia

- Trzy rundy: dzień, złota godzina, noc. Na zmianę karta albo pas. Kto ma więcej siły, bierze rundę, a dwie rundy to wygrana.
- Karta zagrana w swojej porze ma +2. Trzecia karta każdego gracza w rundzie leży zakryta i działa dopiero na koniec partii.
- Stawki: 0, 10, 20, 50, 100 zł. Wygrana oddaje stawkę podwójnie i daje kartę z talii rywala, której gracz jeszcze nie ma. Partia bez pieniędzy daje 5 zł od widzów, więc zawsze da się odbić od zera.
- Poziomy rywali (`POZIOMY` w `zasady.js`) są zmierzone przeciw prostej grze: wygrywa ona ok. 60%, 46% i 16% partii.
- Partia przerwana zamknięciem strony oddaje stawkę przy następnym uruchomieniu.

### Dwa wyglądy

Ekran partii i okno wyboru rywala mają dwa wyglądy na tym samym HTML-u. Przełącza je klawisz V, X na padzie (kwadrat na PlayStation) albo przycisk w prawym górnym rogu, także w środku partii. Wybór pamięta `localStorage` pod kluczem `warszawa3d.wyglad-partii`, a kod jest w `src/karty/wyglad.js`. Karty w obu są zwykłe, takie jak w telefonie.

- **Piksele** (`partia.css`): stara gra na przenośną konsolę. Jeden piksel rysunku to `--p` pikseli ekranu i wszystkie wymiary są jego wielokrotnością. Tło z panoramą Warszawy i ikonki rysuje `src/karty/piksele.js`. Dźwięki to `p-…` w `dzwieki.js`.
- **Nowoczesny** (`partia-nowa.css`, klasa `.pk-nowa`): żywe kolory zależne od pory, białe zaokrąglone okna i sprężyste ruchy. Układ bierze z `partia.css` i zmienia tylko wygląd. Dźwięki to `n-…`.

Grafika obu jest własna, nic nie pochodzi z gier Nintendo ani z Pokémonów. Pikselowe wersje obrazków kart były w commicie e355130 i zostały usunięte.

Przed partią „Karty rywala” pokazują jego całą talię, ale nie to, co wylosuje na rękę.

### Muzyka

Od siadania do stołu aż do wstania gra film z YouTube (`FILM` w `src/karty/muzyka.js`), w oficjalnym, widocznym odtwarzaczu nad ekranem partii, z lewej. Włącza i wyłącza go klawisz N, RT na padzie albo przycisk „Muzyka”, a wybór pamięta `localStorage` pod kluczem `warszawa3d.muzyka-partii`. Radio na ten czas milknie i wraca po partii. `ustawWyglad()` zostawia nad ekranem partii miejsce na 200 × 200 px filmu, a w oknie gry niższym niż 500 px muzyki nie ma. Safari puszcza dźwięk dopiero po kliknięciu w film, wystarczy raz na wczytanie strony. Gdy film się nie wczyta, partia idzie bez muzyki.

## Pieniądze

Jeden portfel dla całej gry: `src/gracz/portfel.js`, zapis `warszawa3d.portfel`, na start 100 zł.

```js
import { portfel } from './gracz/portfel.js';
portfel.raz('misja-szachista', 100, 'Misja: szachista z iglicy'); // nagroda, którą można dostać tylko raz
portfel.dodaj(20, 'Wygrana'); portfel.wydaj(80, 'Paczka kart');  // wydaj() zwraca false, gdy nie stać
```

Kwota i powód same pokazują się w prawym górnym rogu (`portfel-hud.js`). Za deskę płaci `src/skate/nagrody.js`: 5 zł za pierwszy raz każdego triku z listy, 40 zł za każde wyzwanie. Kupić można tylko paczki (niżej), nigdy jednej wybranej karty.

## Paczki

Karty kupuje się wyłącznie w paczkach (`PACZKI` w `kolekcja.js`). Na razie są w telefonie, docelowo mają być w sklepach w mieście.

| Paczka | Cena | Co w środku |
|---|---|---|
| Miejska | 80 zł | 4 karty ze wszystkich klas |
| Mury miasta | 90 zł | 3 karty: Budynki i Miejsca |
| Ekipa | 90 zł | 3 karty: Typy i Stwory |
| Na wynos | 90 zł | 3 karty: Szama i W ruchu |
| Złota | 160 zł | 4 karty, co najmniej jedna epicka albo legendarna |

W paczce nigdy nie ma powtórki, więc każda przybliża do kompletu: po starcie z trzema paczkami resztę kolekcji daje ok. 5 paczek miejskich (384 zł). Zwykłe paczki mają co najmniej jedną rzadką albo lepszą. Kart za misje (`zMisji`) w paczkach nie ma.

Sklep w mieście ma tylko pobrać pieniądze i dać paczkę: `portfel.wydaj(PACZKI.ekipa.cena, 'Paczka: Ekipa') && controls.telefon.talia.K.dodajPaczki(1, 'ekipa')`. Otwiera się ją dalej w „Twojej Talii”.

## Ściana kart

Wygięta do środka ściana równych kafelków na czarnym tle. Wybrana karta stoi pośrodku i świeci kolorem rzadkości, karty posiadane są kolorowe, brakujące to ciemne kafelki z cieniem obrazka, a resztę zajmują puste.

- `sciana.js` to sama geometria: kafelki są HTML-em na walcu (CSS 3D) i rusza się jeden wspólny element. `uklad(karty)` przestawia ścianę w ruchu, `wybierz(id)` wybiera kartę, `fala()` puszcza falę po kafelkach. Zasada z przykładu css3d_periodictable z three.js (MIT). Sprawdzone i pominięte: curved-ribbon-gallery (MIT, ale tylko jeden rząd samych obrazków).
- `apka.js` to ekrany w `EKRANY`. Filtry, talie i składanie talii przestawiają tę samą ścianę, wciśnięcie wyciąga kartę na wierzch, a karty z paczki lecą na swoje miejsca.
- Dopóki `controls.telefon.talia.on`, `frame()` w `main.js` nie liczy ani nie rysuje miasta, a jego dźwięki cichną (`cisza` w `radio/start.js`). Dlatego tu wolno użyć `backdrop-filter`.
- Nie dawaj krycia ani filtrów na `.al-sciana`: spłaszczają cały układ 3D. Przyciemnia `.al-mrok` nad ścianą.

## Zasady talii

- Talia kosztuje od 90 do 100 punktów. Liczby kart nic nie ogranicza, każda karta może być w talii raz.
- Na partię dostaje się z talii losowe karty za 80 punktów. Z tanich kart jest ich na ręce więcej, z drogich mniej. Dolna granica 90 jest po to, żeby zestaw kart nie był w każdej partii ten sam.
- Koszt karty wynika z partii bot kontra bot (ile daje jej obecność na ręce), a nie z rzadkości.
- Liczby są w `ZASADY` w `src/karty/kolekcja.js`.

## Kod

| Plik | Co robi |
|---|---|
| `src/karty/dane.js` | 52 karty, klasy i talie startowe. Karta z polem `zMisji` jest tylko nagrodą za misję, więc nie ma jej w paczkach. Pole `e` to działania karty w partii. |
| `src/karty/opisy.js` | Teksty na kartach oraz opis przyszłej ilustracji (`i`). |
| `src/karty/rysuj.js`, `karta.css` | Karta w HTML: `karta()`, `mala()`, `tyl()`. Wymiary w `cqw`, więc działa w każdym rozmiarze. |
| `src/karty/kolekcja.js` | Kolekcja, paczki i talie w `localStorage` (`warszawa3d.karty`). Bez DOM. |
| `src/karty/zasady.js`, `bot.js` | Zasady partii i rywal, bez DOM. Rywal liczy w osobnym wątku. |
| `src/karty/partia.js`, `partia.css` | Partia jako nakładka na dole ekranu. `controls.partia.otworz({ rywal, stawka, koniec })`, opis na górze pliku. |
| `src/karty/miejsce.js` | Gdzie stoi stół: dla sceny, minimapy (`minimap.znaki`) i pinezki w Mapach. |
| `src/karty/apka.js`, `sciana.js`, `apka.css`, `dzwieki.js` | „Twoja Talia”: widżet w telefonie, ekrany i ściana kart. |
| `scripts/karty-test.mjs` | `npm run test:karty` |

Nagroda za misję albo wygraną: `controls.telefon.talia.K.dodaj('zul')` daje kartę, `controls.telefon.talia.K.dodajPaczki(1)` paczkę miejską, a `dodajPaczki(1, 'zlota')` inną. `dodaj()` zwraca `false`, gdy gracz ma już tę kartę.

Nowa karta: wpis w `dane.js` i `opisy.js`, obrazek `public/img/karty/<id>.webp` (400 × 400), krótka nazwa w `KROTKO`, jeśli pełna ma ponad 9 liter.

## Obrazki i czcionki

- Obrazki kart są tymczasowe, docelowo będą ilustracje w stylu anime (opisy w `opisy.js`). Teraz to kadry i plakaty z tej gry oraz jej postacie.
- Pączek, pańska skórka, dzik i burrito u rapera: Fluent Emoji, Microsoft, licencja MIT, https://github.com/microsoft/fluentui-emoji, przerobione. Treść licencji: `docs/licencje/fluent-emoji-mit.txt`.
- Czcionki Cabin i Cabin Condensed (Impallari Type) oraz Titan One (Rodrigo Fuenzalida), licencja SIL OFL 1.1, pliki z paczek Fontsource, w `src/karty/czcionki`. Treść licencji: `docs/licencje/karty-czcionki-ofl.txt`.
- Czcionki ekranu partii: Press Start 2P (CodeMan38) i Jersey 10 (Sarah Cadigan-Fried), SIL OFL 1.1, z paczek Fontsource. Litery ą i ę w Press Start 2P były nieczytelne, więc są w osobnym pliku `ogonki-8.woff2` (`scripts/karty-ogonki.py`).
- Czcionka nowoczesnego wyglądu: Nunito, SIL OFL 1.1, z paczki Fontsource.

Działanie `powtorz` (Statysta): karta bierze działania ostatniego odkrytego Typa po swojej stronie, także stałe, i pamięta go w polu `jako`.

Działanie `para` (Tinderówa): dwie ostatnie karty talii trafiają do `s.para`. Gdy gra człowiek (`G.zagraj(…, pytaj = true)`), silnik czeka, `Partia.para()` pokazuje obie karty, a ruch kończy `G.wybierz(s, 0 | 1)`. Bot wybiera sam (`G.ktora`). Zagrana jako zakryta nic nie robi, bo po ostatniej rundzie nikt już nie dobiera.

Pole `zMisji: 'nazwa misji'` w `dane.js`: kartę daje tylko misja, więc nie ma jej w paczkach, a album mówi, za co się ją dostaje.
