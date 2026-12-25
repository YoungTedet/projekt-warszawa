# Głosy

Zapowiedzi i rozmowy. Rozmowy nagrywamy partiami, zapowiedzi są jeszcze szkicem. Rozmowa działa, gdy ma komplet nagrań i miejsce; bez nagrań gra działa jak dotąd.

O czym rozmawiają przechodnie, decyduje Tadeusz. Wpisów ze stanem `szkic` nie wolno nagrywać.

## Jak zmienić tekst

- `src/data/glosy/zapowiedzi.json`: zapowiedzi. Klucz (kierunek, numer linii, tor) musi zgadzać się z nazwą w grze.
- `src/data/glosy/rozmowy.json`: rozmowy i reakcje. Plik powstaje skryptem z tekstów Tadeusza, więc nie poprawiaj go ręcznie.
- `src/data/glosy/przystanki.json`: nazwy i położenie przystanków z OpenStreetMap.

`tekst` trafia do napisów, a `mowa` (opcjonalna) do syntezatora, np. „pe-ka-pe”. Liczba znaków dotyczy tego, co czyta syntezator. Po zmianie uruchom `node scripts/glosy.mjs` (odświeża spis poniżej) i `npm run test:glosy`. Zmieniony tekst trzeba nagrać od nowa, bo nazwa pliku zostaje ta sama.

Pola rozmowy: `kiedy` to `rozmowa`, `telefon` albo `trik`; `gdzie` to nazwa z `miejsca` (brak pola oznacza dowolne miejsce, z przechodniami z tłumu); `noc` ogranicza scenę do nocy. Osoby mają płeć (`k`, `m`) i wiek w latach. `obcy` stoi krok dalej, a `stala` to ktoś, kto już jest na miejscu, np. sprzedawca. `pauza` przy kwestii to cisza przed nią w sekundach. Kwestia z samym wielokropkiem jest pauzą i nie ma nagrania.

Rozmowa w innym języku ma `jezyk`, a przy kwestiach `pl` i `zamiastPl` (polskie tłumaczenie, mniejszym drukiem pod tekstem). `krag` to promień grupy, `deska` osoby: `obok` (leży przy nogach) albo `stoi` (osoba stoi na niej), a `trik` przy kwestii wskazuje osobę, która rusza na desce i ląduje kickflipa na początku następnej kwestii.

Okrzyki (`okrzyki`) mają tekst i listę głosów z płcią i wiekiem; plik to `okrzyk.<numer>.<głos>.mp3`.

`zamiast` to wersja bez przekleństw. Ma osobne nagranie z końcówką `.czysta`, a opcja „Bez przekleństw” podmienia tylko takie kwestie i ich napisy.

Miejsce ma `x`, `z`, opcjonalnie `y` (poziom posadzki pod ziemią) i `ang`: kierunek, z którego podchodzi obcy albo gdzie jest lada. Rozmowa bez wpisu miejsca w `miejsca` czeka i nie jest odtwarzana.

## Kiedy co słychać

| Miejsce | Zapowiedź | Chwila |
|---|---|---|
| Metro Centrum | wjazd, kierunek, krawędź peronu | ok. 20 s przed zatrzymaniem, według tego samego rozkładu co tablice |
| Metro Centrum | stacja, następna stacja, strona wyjścia | otwarte drzwi, głos z najbliższych drzwi |
| Dworzec Centralny | wjazd na tor | początek wjazdu |
| Dworzec Centralny | odjazd z godziną | ok. 14 s po zatrzymaniu; godzina ta sama co na tablicy |
| Dworzec Centralny | opóźnienie | gdy kurs ma `late` w `dworzec-ruch.js` |
| Tramwaje i autobusy | linia, kierunek, przystanek, następny przystanek | otwarcie drzwi |
| Obok gracza na desce | reakcja na glebę, w ok. 65% przypadków | 0,5–1,5 s po upadku; mówi świadek zwrócony w stronę gracza, czasem także drugi |
| Obok gracza na desce | okrzyk odskakującego, w większości bliskich lub szybkich przejazdów | w chwili odskoku; nigdy dwa naraz, ten sam tekst najwcześniej po 14 s; „O, ładnie!” tylko młodzi i tylko tuż po triku; dzieci nie wołają |

- Najwięcej trzy głosy naraz, po jednym na każde głośniki i jedna rozmowa.
- Ta sama rozmowa lub ogólny komunikat wraca najwcześniej po 15 minutach, a wcześniej lecą inne rozmowy z tego miejsca. Między rozmowami jest 8–20 s przerwy.
- Wariant reakcji wraca dopiero, gdy padły wszystkie inne tego typu świadka.
- Gdy gracz odchodzi, rozmowa cichnie z odległością i kończy się między kwestiami, nigdy w pół słowa. Po powrocie w ciągu kwadransa (`REST.back`) ci sami ludzie mówią dalej od pierwszej niedosłyszanej kwestii, także gdy gdzieś dalej trwa inna rozmowa; później zaczyna się od nowa. Do tego czasu nie zaczynają innej.
- Rozmówców ustawia `aktorzy.js`, tylko wtedy, gdy gracz ich nie widzi: liczba osób, płeć i wiek są takie jak w tekście.
- Rozmówcy dostają pole `talk` (`{ mate, says, open, mood }`), z którego ruch postaci bierze patrzenie na siebie, rozwarcie ust i nastrój kwestii (`gest` w danych).
- Na Dworcu pierwszeństwo ma peron, na którym stoi gracz. Pozostałe perony słychać, gdy głośniki milczą.
- Zapowiedź, która się spóźniła, przepada. Zdanie bez jednej z części nie jest odtwarzane.
- Następny przystanek wynika z kierunku jazdy i położenia przystanków, a nie z rozkładu linii. Gdy nie wiadomo, gra go nie podaje.
- Peron wyspowy na Politechnice potwierdza Wikipedia. Na Świętokrzyskiej wynika z liczby peronów i krawędzi (2 i 4), więc wyjście po lewej jest tam wnioskiem.

## Kod

- `src/audio/glosy.js`: teksty, nazwy plików, składanie zapowiedzi.
- `src/audio/lektor.js`: kto i kiedy mówi; działa w Node.
- `src/audio/voices.js`: wczytywanie i odtwarzanie, szyna `glosy` i pogłos `room` z `mixer.js`.
- `src/audio/aktorzy.js`: postacie rozmówców. `src/audio/proba.js`: dźwięki zastępcze, adres `?glosy=proba` na serwerze deweloperskim.
- `src/audio/pliki.js`: spis nagrań. `src/ui/dymki.js`: dymki nad głowami mówiących (widać je tylko, gdy gracz patrzy na grupę: `NEAR`, `IN` pojawienie, `FAR`, `OUT` zniknięcie), `src/ui/napisy.js`: napisy na dole i wybór w Ustawieniach.
- Suwak „Głosy” pojawia się w Ustawieniach dopiero, gdy są nagrania. „Treść rozmów” (dymki, napisy na dole, wyłączone), „Bez przekleństw” i „Tłumaczenie” są zawsze.
- Bez nagrań (pusty katalog `glosy/`) zatwierdzone rozmowy i reakcje idą na samych dymkach, z czasem liczonym z długości tekstu.

## Nagrania

Pliki leżą w `glosy/` w katalogu projektu, pod nazwą z tabeli, np. `glosy/rozmowa.50.01.mp3` (jeden kanał, mp3 64 kb/s; gra zna też `.m4a` i `.ogg`). Repozytorium jest prywatne; przed upublicznieniem usuń z niego nagrania. Surowe pliki i odrzucone podejścia zostają poza gitem.

Po dołożeniu plików zbuduj grę od nowa albo uruchom ponownie serwer. Gra pobiera nagranie dopiero, gdy scena się zaczyna, zawsze z jedną kwestią zapasu.

Nagrania do przyjęcia mają katalog na rozmowę ze `spis.json`: `{ "id": "38", "kwestie": [{ "nr": 0, "kto": "Bartek", "plik": "00.wav", "przerwa": 0 }] }`. `nr` liczy wiersze tekstu od zera, `przerwa` to sekundy od końca poprzedniej kwestii (ujemna = wchodzi w słowo), a `"bez": true` oznacza wersję bez przekleństw. Głośność scen wyrównuje skrypt przyjmujący.

## ElevenLabs: koszt i prawa (sprawdzone 24.12.2026)

Koszt zależy od liczby znaków. Cennik API podaje 0,08 $ za 1000 znaków w modelach v3, v4 i Multilingual v2 oraz 0,04 $ w modelach Flash i Turbo. Plany miesięczne: Free 10 000 znaków, Starter 6 $, Creator 22 $ i 275 000. Każde powtórzenie nagrania zużywa znaki od nowa.

| Pytanie | Odpowiedź |
|---|---|
| Użycie w grze, plan płatny | Tak, także komercyjnie (§1(c)). Według strony pomocy prawo zostaje po zakończeniu subskrypcji, jeśli nagranie powstało w jej trakcie. Wyjątkiem są usługi beta. |
| Użycie w grze, plan darmowy | Tylko niekomercyjnie (regulamin, §1(c)). „elevenlabs.io” lub „11.ai” w tytule przy publikacji wymaga strona pomocy, a nie regulamin. |
| Prawa do nagrań | Zostają przy użytkowniku, a ElevenLabs dostaje szeroką licencję na treści. Użycie do ulepszania usług można wyłączyć w ustawieniach konta. |
| Głosy prawdziwych osób | Zakazane bez ich zgody. Używamy tylko głosów standardowych lub zaprojektowanych i nie naśladujemy lektorów metra. |
| Osobne pliki, publiczne repozytorium | W regulaminie dla EOG nie ma wprost takiego zakazu. Pobranych nagrań wolno używać poza serwisem (§4(a)) na warunkach regulaminu i zasad użycia. Te zabraniają udostępniać nagrania na luźniejszych warunkach niż własne i używać ich do uczenia modeli AI. |

Wniosek dla repozytorium jest nasz, nie ElevenLabs: nagrania mogą leżeć tylko w prywatnym. Publiczne repozytorium, zwłaszcza z otwartą licencją, pozwalałoby innym na więcej, niż wolno nam.

Źródła: [cennik API](https://elevenlabs.io/pricing/api), [regulamin dla EOG](https://elevenlabs.io/terms-of-use-eu), [publikowanie nagrań](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform), [zasady użycia](https://elevenlabs.io/use-policy), [modele i języki](https://elevenlabs.io/docs/overview/models).

## Spis kwestii

<!-- spis: początek -->

### Metro: wjazd pociągu

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.wjazd.kabaty` | Pociąg w kierunku Kabaty wjeżdża na peron zachodni. Prosimy odsunąć się od krawędzi. (szkic) | Zapowiedź w metrze | 40 | spokojny, wyraźny | 84 |
| `metro.wjazd.mlociny` | Pociąg w kierunku Młociny wjeżdża na peron wschodni. Prosimy odsunąć się od krawędzi. (szkic) | Zapowiedź w metrze | 40 | spokojny, wyraźny | 85 |

Razem: 2 plików, 169 znaków.

### Metro: stacja

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.stacja.0` | Stacja Centrum. Wyjście po prawej stronie. (szkic) | Głos w pociągu metra | 35 | krótko, uprzejmie | 42 |

Razem: 1 plików, 42 znaków.

### Metro: następna stacja

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.nastepna.kabaty` | Kierunek Kabaty. Następna stacja: Politechnika. Wyjście po lewej stronie. (szkic) | Głos w pociągu metra | 35 | krótko, uprzejmie | 73 |
| `metro.nastepna.mlociny` | Kierunek Młociny. Następna stacja: Świętokrzyska. Wyjście po lewej stronie. (szkic) | Głos w pociągu metra | 35 | krótko, uprzejmie | 75 |

Razem: 2 plików, 148 znaków.

### Metro: komunikaty

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.ogolne.0` | Prosimy nie biegać po schodach ruchomych. One i tak jadą. (szkic) | Zapowiedź w metrze | 40 | spokojny, wyraźny | 57 |
| `metro.ogolne.1` | Prosimy nie zostawiać bagażu bez opieki. Sam do domu nie trafi. (szkic) | Zapowiedź w metrze | 40 | spokojny, wyraźny | 63 |
| `metro.ogolne.2` | Prosimy stać po prawej stronie schodów ruchomych. Lewa jest dla spóźnionych. (szkic) | Zapowiedź w metrze | 40 | spokojny, wyraźny | 76 |
| `metro.ogolne.3` | Zanim wsiądziesz, pozwól innym wysiąść. Będzie luźniej. (szkic) | Zapowiedź w metrze | 40 | spokojny, wyraźny | 55 |

Razem: 4 plików, 251 znaków.

### Metro: do deskorolkarza

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.deska.0` | Na stacji nie jeździmy na deskorolce. Tak, mówimy właśnie do ciebie. (szkic) | Zapowiedź w metrze | 40 | spokojny, wyraźny | 68 |

Razem: 1 plików, 68 znaków.

### Dworzec, część: rodzaj pociągu

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.pociag.strzala` | Pociąg ekspresowy PKaPe Interkicia (szkic)<br>czytaj: Pociąg ekspresowy pe-ka-pe Interkicia | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 37 |
| `dworzec.pociag.wagony` | Pociąg dalekobieżny PKaPe Interkicia (szkic)<br>czytaj: Pociąg dalekobieżny pe-ka-pe Interkicia | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 39 |
| `dworzec.pociag.regio` | Pociąg osobowy Kolei Mazowszanek (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 32 |

Razem: 3 plików, 108 znaków.

### Dworzec, część: stacja docelowa

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.do.lublin-glowny` | do stacji Lublin Główny, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 24 |
| `dworzec.do.bialystok` | do stacji Białystok, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.do.terespol` | do stacji Terespol, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.do.gdynia-glowna` | do stacji Gdynia Główna, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 24 |
| `dworzec.do.olsztyn-glowny` | do stacji Olsztyn Główny, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 25 |
| `dworzec.do.suwalki` | do stacji Suwałki, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.do.krakow-glowny` | do stacji Kraków Główny, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 24 |
| `dworzec.do.wroclaw-glowny` | do stacji Wrocław Główny, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 25 |
| `dworzec.do.poznan-glowny` | do stacji Poznań Główny, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 24 |
| `dworzec.do.katowice` | do stacji Katowice, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.do.lodz-fabryczna` | do stacji Łódź Fabryczna, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 25 |
| `dworzec.do.zakopane` | do stacji Zakopane, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.do.minsk-mazowiecki` | do stacji Mińsk Mazowiecki, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 27 |
| `dworzec.do.deblin` | do stacji Dęblin, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.do.skierniewice` | do stacji Skierniewice, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |
| `dworzec.do.radom-glowny` | do stacji Radom Główny, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |

Razem: 16 plików, 356 znaków.

### Dworzec, część: stacje po drodze

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.przez.deblin-pulawy` | przez stacje Dęblin i Puławy, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 29 |
| `dworzec.przez.malkinia-lapy` | przez stacje Małkinia i Łapy, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 29 |
| `dworzec.przez.minsk-maz-siedlce` | przez stacje Mińsk Mazowiecki i Siedlce, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 40 |
| `dworzec.przez.malbork-gdansk-gl` | przez stacje Malbork i Gdańsk Główny, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 37 |
| `dworzec.przez.dzialdowo` | przez stację Działdowo, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |
| `dworzec.przez.bialystok-augustow` | przez stacje Białystok i Augustów, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 34 |
| `dworzec.przez.opoczno-pld` | przez stację Opoczno Południe, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 30 |
| `dworzec.przez.czestochowa-opole` | przez stacje Częstochowa i Opole, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 33 |
| `dworzec.przez.kutno-konin` | przez stacje Kutno i Konin, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 27 |
| `dworzec.przez.zawiercie` | przez stację Zawiercie, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |
| `dworzec.przez.skierniewice` | przez stację Skierniewice, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 26 |
| `dworzec.przez.krakow-gl` | przez stację Kraków Główny, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 27 |
| `dworzec.przez.wschodnia-sulejowek` | przez stacje Warszawa Wschodnia i Sulejówek, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.przez.otwock-pilawa` | przez stacje Otwock i Pilawa, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 29 |
| `dworzec.przez.zachodnia-zyrardow` | przez stacje Warszawa Zachodnia i Żyrardów, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 43 |
| `dworzec.przez.piaseczno-warka` | przez stacje Piaseczno i Warka, (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 31 |

Razem: 16 plików, 505 znaków.

### Dworzec, część: wjazd na tor

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.wjezdza.1` | wjeżdża na tor 1 przy peronie 2. (szkic)<br>czytaj: wjeżdża na tor pierwszy przy peronie drugim. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.wjezdza.2` | wjeżdża na tor 2 przy peronie 3. (szkic)<br>czytaj: wjeżdża na tor drugi przy peronie trzecim. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 42 |
| `dworzec.wjezdza.3` | wjeżdża na tor 3 przy peronie 2. (szkic)<br>czytaj: wjeżdża na tor trzeci przy peronie drugim. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 42 |
| `dworzec.wjezdza.4` | wjeżdża na tor 4 przy peronie 3. (szkic)<br>czytaj: wjeżdża na tor czwarty przy peronie trzecim. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.wjezdza.5` | wjeżdża na tor 5 przy peronie 1. (szkic)<br>czytaj: wjeżdża na tor piąty przy peronie pierwszym. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.wjezdza.6` | wjeżdża na tor 6 przy peronie 4. (szkic)<br>czytaj: wjeżdża na tor szósty przy peronie czwartym. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.wjezdza.7` | wjeżdża na tor 7 przy peronie 1. (szkic)<br>czytaj: wjeżdża na tor siódmy przy peronie pierwszym. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 45 |
| `dworzec.wjezdza.8` | wjeżdża na tor 8 przy peronie 4. (szkic)<br>czytaj: wjeżdża na tor ósmy przy peronie czwartym. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 42 |

Razem: 8 plików, 347 znaków.

### Dworzec, część: odjazd z toru

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.odjedzie.1` | odjedzie z toru 1 przy peronie 2 (szkic)<br>czytaj: odjedzie z toru pierwszego przy peronie drugim | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 46 |
| `dworzec.odjedzie.2` | odjedzie z toru 2 przy peronie 3 (szkic)<br>czytaj: odjedzie z toru drugiego przy peronie trzecim | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 45 |
| `dworzec.odjedzie.3` | odjedzie z toru 3 przy peronie 2 (szkic)<br>czytaj: odjedzie z toru trzeciego przy peronie drugim | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 45 |
| `dworzec.odjedzie.4` | odjedzie z toru 4 przy peronie 3 (szkic)<br>czytaj: odjedzie z toru czwartego przy peronie trzecim | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 46 |
| `dworzec.odjedzie.5` | odjedzie z toru 5 przy peronie 1 (szkic)<br>czytaj: odjedzie z toru piątego przy peronie pierwszym | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 46 |
| `dworzec.odjedzie.6` | odjedzie z toru 6 przy peronie 4 (szkic)<br>czytaj: odjedzie z toru szóstego przy peronie czwartym | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 46 |
| `dworzec.odjedzie.7` | odjedzie z toru 7 przy peronie 1 (szkic)<br>czytaj: odjedzie z toru siódmego przy peronie pierwszym | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 47 |
| `dworzec.odjedzie.8` | odjedzie z toru 8 przy peronie 4 (szkic)<br>czytaj: odjedzie z toru ósmego przy peronie czwartym | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |

Razem: 8 plików, 365 znaków.

### Dworzec, część: godzina

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.godzina.00` | o godzinie zerowej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.godzina.01` | o godzinie pierwszej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.godzina.02` | o godzinie drugiej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.godzina.03` | o godzinie trzeciej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.godzina.04` | o godzinie czwartej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.godzina.05` | o godzinie piątej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.godzina.06` | o godzinie szóstej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.godzina.07` | o godzinie siódmej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.godzina.08` | o godzinie ósmej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.godzina.09` | o godzinie dziewiątej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.10` | o godzinie dziesiątej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.11` | o godzinie jedenastej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.12` | o godzinie dwunastej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.godzina.13` | o godzinie trzynastej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.14` | o godzinie czternastej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 22 |
| `dworzec.godzina.15` | o godzinie piętnastej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.16` | o godzinie szesnastej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.17` | o godzinie siedemnastej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |
| `dworzec.godzina.18` | o godzinie osiemnastej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 22 |
| `dworzec.godzina.19` | o godzinie dziewiętnastej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 25 |
| `dworzec.godzina.20` | o godzinie dwudziestej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 22 |
| `dworzec.godzina.21` | o godzinie dwudziestej pierwszej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 32 |
| `dworzec.godzina.22` | o godzinie dwudziestej drugiej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 30 |
| `dworzec.godzina.23` | o godzinie dwudziestej trzeciej (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 31 |

Razem: 24 plików, 516 znaków.

### Dworzec, część: minuty

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.minuta.01` | zero jeden (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.02` | zero dwa (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 8 |
| `dworzec.minuta.03` | zero trzy (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 9 |
| `dworzec.minuta.04` | zero cztery (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.05` | zero pięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 9 |
| `dworzec.minuta.06` | zero sześć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.07` | zero siedem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.08` | zero osiem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.09` | zero dziewięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 13 |
| `dworzec.minuta.10` | dziesięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 8 |
| `dworzec.minuta.11` | jedenaście (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.12` | dwanaście (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 9 |
| `dworzec.minuta.13` | trzynaście (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.14` | czternaście (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.15` | piętnaście (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.16` | szesnaście (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.17` | siedemnaście (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 12 |
| `dworzec.minuta.18` | osiemnaście (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.19` | dziewiętnaście (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 14 |
| `dworzec.minuta.20` | dwadzieścia (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.21` | dwadzieścia jeden (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.22` | dwadzieścia dwa (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 15 |
| `dworzec.minuta.23` | dwadzieścia trzy (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.24` | dwadzieścia cztery (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.25` | dwadzieścia pięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.26` | dwadzieścia sześć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.27` | dwadzieścia siedem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.28` | dwadzieścia osiem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.29` | dwadzieścia dziewięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.minuta.30` | trzydzieści (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.31` | trzydzieści jeden (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.32` | trzydzieści dwa (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 15 |
| `dworzec.minuta.33` | trzydzieści trzy (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.34` | trzydzieści cztery (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.35` | trzydzieści pięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.36` | trzydzieści sześć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.37` | trzydzieści siedem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.38` | trzydzieści osiem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.39` | trzydzieści dziewięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.minuta.40` | czterdzieści (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 12 |
| `dworzec.minuta.41` | czterdzieści jeden (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.42` | czterdzieści dwa (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.43` | czterdzieści trzy (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.44` | czterdzieści cztery (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.minuta.45` | czterdzieści pięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.46` | czterdzieści sześć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.47` | czterdzieści siedem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.minuta.48` | czterdzieści osiem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.49` | czterdzieści dziewięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.minuta.50` | pięćdziesiąt (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 12 |
| `dworzec.minuta.51` | pięćdziesiąt jeden (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.52` | pięćdziesiąt dwa (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.53` | pięćdziesiąt trzy (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.54` | pięćdziesiąt cztery (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.minuta.55` | pięćdziesiąt pięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.56` | pięćdziesiąt sześć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.57` | pięćdziesiąt siedem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.minuta.58` | pięćdziesiąt osiem (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.59` | pięćdziesiąt dziewięć (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |

Razem: 59 plików, 876 znaków.

### Dworzec, część: krawędź peronu

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.krawedz.0` | Prosimy odsunąć się od krawędzi peronu. (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 39 |

Razem: 1 plików, 39 znaków.

### Dworzec, część: zakończenie odjazdu

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.wsiadac.0` | Prosimy wsiadać. Życzymy przyjemnej podróży. (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |

Razem: 1 plików, 44 znaków.

### Dworzec, część: planowy odjazd

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.planowo.0` | planowy odjazd (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 14 |

Razem: 1 plików, 14 znaków.

### Dworzec, część: opóźnienie

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.opozniony.5` | jest opóźniony o około 5 minut. (szkic)<br>czytaj: jest opóźniony o około pięć minut. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 34 |
| `dworzec.opozniony.10` | jest opóźniony o około 10 minut. (szkic)<br>czytaj: jest opóźniony o około dziesięć minut. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 38 |
| `dworzec.opozniony.15` | jest opóźniony o około 15 minut. (szkic)<br>czytaj: jest opóźniony o około piętnaście minut. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 40 |
| `dworzec.opozniony.20` | jest opóźniony o około 20 minut. (szkic)<br>czytaj: jest opóźniony o około dwadzieścia minut. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 41 |

Razem: 4 plików, 153 znaków.

### Dworzec, część: przeprosiny

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.przepraszamy.0` | Opóźnienie może się zmienić. Przepraszamy. (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 42 |

Razem: 1 plików, 42 znaków.

### Dworzec: komunikaty

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.ogolne.0` | Prosimy nie zostawiać bagażu bez opieki. Walizka na kółkach daleko nie zajdzie, ale próbuje. (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 92 |
| `dworzec.ogolne.1` | Przypominamy: numer toru to nie numer peronu. Warto sprawdzić oba. (szkic) | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 66 |

Razem: 2 plików, 158 znaków.

### Tramwaje i autobusy, część: linia

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `pojazd.linia.4` | Linia 4, (szkic)<br>czytaj: Linia cztery, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 13 |
| `pojazd.linia.7` | Linia 7, (szkic)<br>czytaj: Linia siedem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 13 |
| `pojazd.linia.9` | Linia 9, (szkic)<br>czytaj: Linia dziewięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 15 |
| `pojazd.linia.10` | Linia 10, (szkic)<br>czytaj: Linia dziesięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 15 |
| `pojazd.linia.11` | Linia 11, (szkic)<br>czytaj: Linia jedenaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.linia.15` | Linia 15, (szkic)<br>czytaj: Linia piętnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.linia.16` | Linia 16, (szkic)<br>czytaj: Linia szesnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.linia.17` | Linia 17, (szkic)<br>czytaj: Linia siedemnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 19 |
| `pojazd.linia.18` | Linia 18, (szkic)<br>czytaj: Linia osiemnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.linia.19` | Linia 19, (szkic)<br>czytaj: Linia dziewiętnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.linia.22` | Linia 22, (szkic)<br>czytaj: Linia dwadzieścia dwa, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 22 |
| `pojazd.linia.24` | Linia 24, (szkic)<br>czytaj: Linia dwadzieścia cztery, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 25 |
| `pojazd.linia.25` | Linia 25, (szkic)<br>czytaj: Linia dwadzieścia pięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.linia.33` | Linia 33, (szkic)<br>czytaj: Linia trzydzieści trzy, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.linia.106` | Linia 106, (szkic)<br>czytaj: Linia sto sześć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.linia.117` | Linia 117, (szkic)<br>czytaj: Linia sto siedemnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.linia.127` | Linia 127, (szkic)<br>czytaj: Linia sto dwadzieścia siedem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 29 |
| `pojazd.linia.128` | Linia 128, (szkic)<br>czytaj: Linia sto dwadzieścia osiem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.linia.131` | Linia 131, (szkic)<br>czytaj: Linia sto trzydzieści jeden, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.linia.158` | Linia 158, (szkic)<br>czytaj: Linia sto pięćdziesiąt osiem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 29 |
| `pojazd.linia.160` | Linia 160, (szkic)<br>czytaj: Linia sto sześćdziesiąt, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |
| `pojazd.linia.171` | Linia 171, (szkic)<br>czytaj: Linia sto siedemdziesiąt jeden, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 31 |
| `pojazd.linia.174` | Linia 174, (szkic)<br>czytaj: Linia sto siedemdziesiąt cztery, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 32 |
| `pojazd.linia.175` | Linia 175, (szkic)<br>czytaj: Linia sto siedemdziesiąt pięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 30 |
| `pojazd.linia.178` | Linia 178, (szkic)<br>czytaj: Linia sto siedemdziesiąt osiem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 31 |
| `pojazd.linia.504` | Linia 504, (szkic)<br>czytaj: Linia pięćset cztery, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.linia.507` | Linia 507, (szkic)<br>czytaj: Linia pięćset siedem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.linia.517` | Linia 517, (szkic)<br>czytaj: Linia pięćset siedemnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |
| `pojazd.linia.520` | Linia 520, (szkic)<br>czytaj: Linia pięćset dwadzieścia, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 26 |
| `pojazd.linia.521` | Linia 521, (szkic)<br>czytaj: Linia pięćset dwadzieścia jeden, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 32 |
| `pojazd.linia.525` | Linia 525, (szkic)<br>czytaj: Linia pięćset dwadzieścia pięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 31 |

Razem: 31 plików, 717 znaków.

### Tramwaje i autobusy, część: kierunek

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `pojazd.kierunek.annopol` | kierunek Annopol. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.banacha` | kierunek Banacha. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.bokserska` | kierunek Bokserska. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 19 |
| `pojazd.kierunek.browarna` | kierunek Browarna. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.ch-reduta` | kierunek CH Reduta. (szkic)<br>czytaj: kierunek Centrum Handlowe Reduta. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 33 |
| `pojazd.kierunek.chomiczowka` | kierunek Chomiczówka. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.dworzec-centralny` | kierunek Dworzec Centralny. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |
| `pojazd.kierunek.falenica` | kierunek Falenica. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.goclaw` | kierunek Gocław. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.goclawek` | kierunek Gocławek. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.grodzisk` | kierunek Grodzisk. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.kaweczynska-bazylika` | kierunek Kawęczyńska-Bazylika. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 30 |
| `pojazd.kierunek.kielecka` | kierunek Kielecka. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.konwiktorska` | kierunek Konwiktorska. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 22 |
| `pojazd.kierunek.mariensztat` | kierunek Mariensztat. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.marymont-potok` | kierunek Marymont-Potok. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |
| `pojazd.kierunek.marysin` | kierunek Marysin. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.metro-mlociny` | kierunek Metro Młociny. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.kierunek.miasteczko-wilanow` | kierunek Miasteczko Wilanów. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.kierunek.miedzylesie` | kierunek Międzylesie. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.nowe-bemowo` | kierunek Nowe Bemowo. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.nowe-wlochy` | kierunek Nowe Włochy. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.osiedle-kabaty` | kierunek Osiedle Kabaty. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |
| `pojazd.kierunek.ostroroga` | kierunek Ostroroga. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 19 |
| `pojazd.kierunek.p-r-al-krakowska` | kierunek P+R Al. Krakowska. (szkic)<br>czytaj: kierunek pe plus er, Aleja Krakowska. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 37 |
| `pojazd.kierunek.piaski` | kierunek Piaski. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.pkp-sluzewiec` | kierunek PKP Służewiec. (szkic)<br>czytaj: kierunek pe-ka-pe Służewiec. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.kierunek.pl-narutowicza` | kierunek Pl. Narutowicza. (szkic)<br>czytaj: kierunek Plac Narutowicza. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 26 |
| `pojazd.kierunek.pl-pilsudskiego` | kierunek Pl. Piłsudskiego. (szkic)<br>czytaj: kierunek Plac Piłsudskiego. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |
| `pojazd.kierunek.pl-trzech-krzyzy` | kierunek Pl. Trzech Krzyży. (szkic)<br>czytaj: kierunek Plac Trzech Krzyży. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.kierunek.rondo-onz` | kierunek Rondo ONZ. (szkic)<br>czytaj: kierunek Rondo o-en-zet. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |
| `pojazd.kierunek.sadyba` | kierunek Sadyba. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.sielce` | kierunek Sielce. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.skorosze` | kierunek Skorosze. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.stegny` | kierunek Stegny. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.szczesliwice` | kierunek Szczęśliwice. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 22 |
| `pojazd.kierunek.terminal-autokarowy` | kierunek Terminal Autokarowy. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 29 |
| `pojazd.kierunek.torwar` | kierunek Torwar. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.ursus-niedzwiadek` | kierunek Ursus-Niedźwiadek. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |
| `pojazd.kierunek.wiatraczna` | kierunek Wiatraczna. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 20 |
| `pojazd.kierunek.winnica` | kierunek Winnica. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.witolin` | kierunek Witolin. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.wyscigi` | kierunek Wyścigi. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.zeran-fso` | kierunek Żerań FSO. (szkic)<br>czytaj: kierunek Żerań ef-es-o. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.kierunek.zeran-wschodni` | kierunek Żerań Wschodni. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |

Razem: 45 plików, 975 znaków.

### Tramwaje i autobusy: przystanek

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `pojazd.przystanek.aleja-jana-pawla-ii` | Przystanek: Aleja Jana Pawła II. (szkic)<br>czytaj: Przystanek: Aleja Jana Pawła Drugiego. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 38 |
| `pojazd.przystanek.centrum` | Przystanek: Centrum. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 20 |
| `pojazd.przystanek.dworzec-centralny` | Przystanek: Dworzec Centralny. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 30 |
| `pojazd.przystanek.emilii-plater` | Przystanek: Emilii Plater. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 26 |
| `pojazd.przystanek.hoza` | Przystanek: Hoża. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.przystanek.metro-swietokrzyska` | Przystanek: Metro Świętokrzyska. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 32 |
| `pojazd.przystanek.plac-grzybowski` | Przystanek: Plac Grzybowski. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.przystanek.plac-powstancow-warszawy` | Przystanek: Plac Powstańców Warszawy. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 37 |
| `pojazd.przystanek.plac-starynkiewicza` | Przystanek: Plac Starynkiewicza. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 32 |
| `pojazd.przystanek.rondo-onz` | Przystanek: Rondo ONZ. (szkic)<br>czytaj: Przystanek: Rondo o-en-zet. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |

Razem: 10 plików, 287 znaków.

### Tramwaje i autobusy: następny przystanek

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `pojazd.nastepny.aleja-jana-pawla-ii` | Następny przystanek: Aleja Jana Pawła II. (szkic)<br>czytaj: Następny przystanek: Aleja Jana Pawła Drugiego. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 47 |
| `pojazd.nastepny.centrum` | Następny przystanek: Centrum. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 29 |
| `pojazd.nastepny.dworzec-centralny` | Następny przystanek: Dworzec Centralny. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 39 |
| `pojazd.nastepny.emilii-plater` | Następny przystanek: Emilii Plater. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 35 |
| `pojazd.nastepny.hoza` | Następny przystanek: Hoża. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 26 |
| `pojazd.nastepny.metro-swietokrzyska` | Następny przystanek: Metro Świętokrzyska. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 41 |
| `pojazd.nastepny.plac-grzybowski` | Następny przystanek: Plac Grzybowski. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 37 |
| `pojazd.nastepny.plac-powstancow-warszawy` | Następny przystanek: Plac Powstańców Warszawy. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 46 |
| `pojazd.nastepny.plac-starynkiewicza` | Następny przystanek: Plac Starynkiewicza. (szkic) | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 41 |
| `pojazd.nastepny.rondo-onz` | Następny przystanek: Rondo ONZ. (szkic)<br>czytaj: Następny przystanek: Rondo o-en-zet. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 36 |

Razem: 10 plików, 377 znaków.

### Rozmowy

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `rozmowa.19.01` | Ile?! Za kebaba?! | Zbychu | 58 | oburzony | 17 |
| `rozmowa.19.02` | Ciszej, wstyd robisz. | Jarek | 58 | spokojny | 21 |
| `rozmowa.19.03` | Ja za tyle to się kiedyś najadłem, najebałem i na taksówkę było. | Zbychu | 58 | oburzony | 64 |
| `rozmowa.19.03.czysta` | Ja za tyle to się kiedyś najadłem, napiłem i na taksówkę było. | Zbychu | 58 | oburzony | 62 |
| `rozmowa.19.04` | Kiedyś to ty włosy miałeś. | Jarek | 58 | spokojny | 26 |
| `rozmowa.19.05` | Weź mnie nie denerwuj. | Zbychu | 58 | oburzony | 22 |
| `rozmowa.19.06` | Pamiętasz, jak tu po studniówce staliśmy? | Jarek | 58 | spokojny | 41 |
| `rozmowa.19.07` | Pamiętam. Lało. Rzygałeś za tą budką. | Zbychu | 58 | oburzony | 37 |
| `rozmowa.19.08` | To ty rzygałeś. | Jarek | 58 | spokojny | 15 |
| `rozmowa.19.09` | Obaj rzygaliśmy. A Beata trzymała nam marynarki. | Zbychu | 58 | oburzony | 48 |
| `rozmowa.19.10` | Beata… Co u niej? | Jarek | 58 | spokojny | 17 |
| `rozmowa.19.11` | Jarek. To jest moja żona. | Zbychu | 58 | oburzony | 25 |
| `rozmowa.19.12` | No wiem, kurwa, pytam grzecznie! | Jarek | 58 | spokojny | 32 |
| `rozmowa.19.12.czysta` | No wiem przecież, pytam grzecznie! | Jarek | 58 | spokojny | 34 |
| `rozmowa.19.13` | A, dobrze. Kolano jej robią. | Zbychu | 58 | oburzony | 28 |
| `rozmowa.19.14` | Widzisz. Studniówka, a zaraz kolano. | Jarek | 58 | spokojny | 36 |
| `rozmowa.19.15` | Bierzemy duże. Pierdolić to. | Zbychu | 58 | oburzony | 28 |
| `rozmowa.19.15.czysta` | Bierzemy duże. A co tam. | Zbychu | 58 | oburzony | 24 |
| `rozmowa.20.01` | Znowu gadają, że zburzą. | Heniek | 74 | zrzędliwy | 24 |
| `rozmowa.20.02` | Od trzydziestu lat, kurwa, burzą. | Staszek | 75 | ciepły | 33 |
| `rozmowa.20.02.czysta` | Od trzydziestu lat burzą. | Staszek | 75 | ciepły | 25 |
| `rozmowa.20.03` | Ja bym zburzył. Ruski prezent. | Heniek | 74 | zrzędliwy | 30 |
| `rozmowa.20.04` | A gdzie byś na randki chodził, jak nie tu? Basen, kino, wódka w bufecie. | Staszek | 75 | ciepły | 72 |
| `rozmowa.20.05` | To akurat prawda. | Heniek | 74 | zrzędliwy | 17 |
| `rozmowa.20.06` | Dankę tu poznałeś. | Staszek | 75 | ciepły | 18 |
| `rozmowa.20.07` | Na basenie. Miała czepek w kwiatki. | Heniek | 74 | zrzędliwy | 35 |
| `rozmowa.20.08` | I byś zburzył? | Staszek | 75 | ciepły | 14 |
| `rozmowa.20.09` | …Basen bym zostawił.<br>czytaj: Basen bym zostawił. | Heniek | 74 | zrzędliwy | 19 |
| `rozmowa.20.10` | Ile to już, bez niej? | Staszek | 75 | ciepły | 21 |
| `rozmowa.20.11` | Sześć lat w marcu. | Heniek | 74 | zrzędliwy | 18 |
| `rozmowa.20.12` | No. | Staszek | 75 | ciepły | 3 |
| `rozmowa.20.13` | No. Brzydki jest, skurwysyn. | Heniek | 74 | zrzędliwy | 28 |
| `rozmowa.20.13.czysta` | No. Brzydki jest, drań. | Heniek | 74 | zrzędliwy | 23 |
| `rozmowa.20.14` | Brzydki. Ale wieczorem, jak zaświecą… | Staszek | 75 | ciepły | 37 |
| `rozmowa.20.15` | Wieczorem to i ty ujdziesz. | Heniek | 74 | zrzędliwy | 27 |
| `rozmowa.21.01` | Umiesz coś? | Kaja | 21 | spanikowany | 11 |
| `rozmowa.21.02` | Nic. Kompletnie, kurwa, nic. | Wera | 21 | zrezygnowany | 28 |
| `rozmowa.21.02.czysta` | Nic. Kompletnie nic. | Wera | 21 | zrezygnowany | 20 |
| `rozmowa.21.03` | Jezu, dobrze, bo ja też. | Kaja | 21 | spanikowany | 24 |
| `rozmowa.21.04` | Trzy godziny robiłam fiszki. Wiesz, co pamiętam? Że mam ładne pismo. | Wera | 21 | zrezygnowany | 68 |
| `rozmowa.21.05` | Marta mówiła, że zawsze daje to samo. | Kaja | 21 | spanikowany | 37 |
| `rozmowa.21.06` | Co? | Wera | 21 | zrezygnowany | 3 |
| `rozmowa.21.07` | No nie wiem, bo oblała. | Kaja | 21 | spanikowany | 23 |
| `rozmowa.21.08` | Zajebiście. Dzięki, Marta. | Wera | 21 | zrezygnowany | 26 |
| `rozmowa.21.08.czysta` | No pięknie. Dzięki, Marta. | Wera | 21 | zrezygnowany | 26 |
| `rozmowa.21.09` | Ej, a jak po prostu nie wysiądziemy? | Kaja | 21 | spanikowany | 36 |
| `rozmowa.21.10` | W sensie? | Wera | 21 | zrezygnowany | 9 |
| `rozmowa.21.11` | W sensie jedziemy do końca. Kabaty. Las. Nowe życie. | Kaja | 21 | spanikowany | 52 |
| `rozmowa.21.12` | Matka mnie zabije. | Wera | 21 | zrezygnowany | 18 |
| `rozmowa.21.13` | W lesie nas nie znajdzie. | Kaja | 21 | spanikowany | 25 |
| `rozmowa.21.14` | …Mam bułkę i pół Hamstera.<br>czytaj: Mam bułkę i pół Hamstera. | Wera | 21 | zrezygnowany | 25 |
| `rozmowa.21.15` | To ze dwa dni przeżyjemy. | Kaja | 21 | spanikowany | 25 |
| `rozmowa.21.16` | Dobra, nie, chodź. Siadamy z tyłu i ściągamy od Michała. | Wera | 21 | zrezygnowany | 56 |
| `rozmowa.21.17` | Michał też nic nie umie. | Kaja | 21 | spanikowany | 24 |
| `rozmowa.21.18` | Ale wygląda, jakby umiał. | Wera | 21 | zrezygnowany | 25 |
| `rozmowa.22.01` | Mówiłam, chodźmy z buta. | Ona | 28 | zmarznięty, zły | 24 |
| `rozmowa.22.02` | Zaraz będzie. | On | 29 | optymistyczny | 13 |
| `rozmowa.22.03` | Dziesięć minut temu też było zaraz. | Ona | 28 | zmarznięty, zły | 35 |
| `rozmowa.22.04` | No to teraz jest bliżej. | On | 29 | optymistyczny | 24 |
| `rozmowa.22.05` | Nogi mi odpadają, zimno mi i chce mi się sikać. | Ona | 28 | zmarznięty, zły | 47 |
| `rozmowa.22.06` | To po co z buta, jak ci nogi odpadają? | On | 29 | optymistyczny | 38 |
| `rozmowa.22.07` | Nie bądź teraz logiczny, dobra? | Ona | 28 | zmarznięty, zły | 31 |
| `rozmowa.22.08` | A kto na trzygodzinny spacer zakłada nowe buty? | On | 29 | optymistyczny | 47 |
| `rozmowa.22.09` | A kto powiedział „wyskoczymy na chwilę”?! Kto, Adrian?! | Ona | 28 | zmarznięty, zły | 55 |
| `rozmowa.22.10` | O, jedzie. | On | 29 | optymistyczny | 10 |
| `rozmowa.22.11` | To nie nasz. | Ona | 28 | zmarznięty, zły | 12 |
| `rozmowa.22.12` | Ale w dobrą stronę. | On | 29 | optymistyczny | 19 |
| `rozmowa.22.13` | Ostatnio „w dobrą stronę” to wylądowaliśmy na Okęciu. O drugiej w nocy. | Ona | 28 | zmarznięty, zły | 71 |
| `rozmowa.22.14` | I było zajebiście. | On | 29 | optymistyczny | 18 |
| `rozmowa.22.14.czysta` | I było super. | On | 29 | optymistyczny | 13 |
| `rozmowa.22.15` | …No było. Dobra, wsiadaj, kurwa.<br>czytaj: No było. Dobra, wsiadaj, kurwa. | Ona | 28 | zmarznięty, zły | 31 |
| `rozmowa.22.15.czysta` | …No było. Dobra, wsiadaj już.<br>czytaj: No było. Dobra, wsiadaj już. | Ona | 28 | zmarznięty, zły | 28 |
| `rozmowa.23.01` | Ile dziś calli? | Marcin | 34 | suchy | 15 |
| `rozmowa.23.02` | Sześć. Sześć, kurwa. Na dwóch miałem wyłączoną kamerę i jadłem ryż. | Przemek | 33 | zmęczony | 67 |
| `rozmowa.23.02.czysta` | Sześć. Sześć, rozumiesz? Na dwóch miałem wyłączoną kamerę i jadłem ryż. | Przemek | 33 | zmęczony | 71 |
| `rozmowa.23.03` | A na czwartym byłem ja. | Marcin | 34 | suchy | 23 |
| `rozmowa.23.04` | Byłeś? Co mówiłeś? | Przemek | 33 | zmęczony | 18 |
| `rozmowa.23.05` | „Tak, zgadzam się z przedmówcą.” | Marcin | 34 | suchy | 32 |
| `rozmowa.23.06` | A kto był przedmówcą? | Przemek | 33 | zmęczony | 21 |
| `rozmowa.23.07` | Ty. | Marcin | 34 | suchy | 3 |
| `rozmowa.23.08` | Ja nic nie mówiłem. | Przemek | 33 | zmęczony | 19 |
| `rozmowa.23.09` | No właśnie się zorientowałem. | Marcin | 34 | suchy | 29 |
| `rozmowa.23.10` | Stary, ja nie wiem, co my tu robimy. Mama mnie pyta, a ja mówię „w IT”. | Przemek | 33 | zmęczony | 71 |
| `rozmowa.23.11` | Ty jesteś w HR. | Marcin | 34 | suchy | 15 |
| `rozmowa.23.12` | Ale ona się cieszy. | Przemek | 33 | zmęczony | 19 |
| `rozmowa.23.13` | Słyszałeś, że mają zwalniać? | Marcin | 34 | suchy | 28 |
| `rozmowa.23.14` | Skąd wiesz? | Przemek | 33 | zmęczony | 11 |
| `rozmowa.23.15` | Owoce zabrali z kuchni. | Marcin | 34 | suchy | 23 |
| `rozmowa.23.16` | O kurwa. To poważnie. | Przemek | 33 | zmęczony | 21 |
| `rozmowa.23.16.czysta` | O kurde. To poważnie. | Przemek | 33 | zmęczony | 21 |
| `rozmowa.24.01` | Który peron?! | Mama | 40 | wściekły | 13 |
| `rozmowa.24.02` | Trzeci! | Tata | 42 | spanikowany | 7 |
| `rozmowa.24.03` | Na tablicy jest drugi! | Syn | 10 | rzeczowy | 22 |
| `rozmowa.24.04` | Cholera jasna, drugi! Nawrót! | Tata | 42 | spanikowany | 29 |
| `rozmowa.24.05` | Grzesiek, ja cię zabiję, ja cię normalnie zabiję! | Mama | 40 | wściekły | 49 |
| `rozmowa.24.06` | Zmienili! | Tata | 42 | spanikowany | 9 |
| `rozmowa.24.07` | Nie zmienili, tylko nie czytasz! | Mama | 40 | wściekły | 32 |
| `rozmowa.24.08` | Tato, on ma opóźnienie. Czemu biegniemy? | Syn | 10 | rzeczowy | 40 |
| `rozmowa.24.09` | Bo jak nie będziemy biec, to przyjedzie! | Tata | 42 | spanikowany | 40 |
| `rozmowa.24.10` | Kto ma bilety? | Mama | 40 | wściekły | 14 |
| `rozmowa.24.11` | Ty. | Tata | 42 | spanikowany | 3 |
| `rozmowa.24.12` | Ja mam psa i kanapki! | Mama | 40 | wściekły | 21 |
| `rozmowa.24.13` | To kto, kurwa, ma bilety?! | Tata | 42 | spanikowany | 26 |
| `rozmowa.24.13.czysta` | To kto w końcu ma bilety?! | Tata | 42 | spanikowany | 26 |
| `rozmowa.24.14` | Babcia. | Syn | 10 | rzeczowy | 7 |
| `rozmowa.24.15` | A gdzie jest babcia? | Mama | 40 | wściekły | 20 |
| `rozmowa.24.16` | Została przy pączkach. | Syn | 10 | rzeczowy | 22 |
| `rozmowa.25.01` | Śpi ci? | Karolina | 32 | niewyspany | 7 |
| `rozmowa.25.02` | Śpi. W dzień. W nocy ma, kurwa, festiwal. | Ewelina | 33 | niewyspany, rozbawiony | 41 |
| `rozmowa.25.02.czysta` | Śpi. W dzień. W nocy ma festiwal. | Ewelina | 33 | niewyspany, rozbawiony | 33 |
| `rozmowa.25.03` | Mój wstaje o czwartej i mówi „koparka”. Tylko tyle. „Koparka.” I patrzy. | Karolina | 32 | niewyspany | 72 |
| `rozmowa.25.04` | Boże, jak z horroru. | Ewelina | 33 | niewyspany, rozbawiony | 20 |
| `rozmowa.25.05` | A Paweł udaje, że śpi. Ja wiem, że udaje. On wie, że ja wiem. | Karolina | 32 | niewyspany | 61 |
| `rozmowa.25.06` | Mój to samo! „Nie słyszałem.” Człowieku, sąsiedzi słyszeli! | Ewelina | 33 | niewyspany, rozbawiony | 59 |
| `rozmowa.25.07` | Wiesz, że ja wczoraj płakałam, bo mi się jogurt skończył? | Karolina | 32 | niewyspany | 57 |
| `rozmowa.25.08` | Ja na reklamie banku. | Ewelina | 33 | niewyspany, rozbawiony | 21 |
| `rozmowa.25.09` | Na której? | Karolina | 32 | niewyspany | 10 |
| `rozmowa.25.10` | Z tym pieskiem. | Ewelina | 33 | niewyspany, rozbawiony | 15 |
| `rozmowa.25.11` | O kurde, też na niej płakałam. | Karolina | 32 | niewyspany | 30 |
| `rozmowa.25.12` | Stasiu, nie jemy piachu! Stasiu! …A, dobra, chuj, niech je. | Ewelina | 33 | niewyspany, rozbawiony | 59 |
| `rozmowa.25.12.czysta` | Stasiu, nie jemy piachu! Stasiu! …A, dobra, niech je. | Ewelina | 33 | niewyspany, rozbawiony | 53 |
| `rozmowa.25.13` | Podobno na odporność. | Karolina | 32 | niewyspany | 21 |
| `rozmowa.25.14` | Masz może wino? | Ewelina | 33 | niewyspany, rozbawiony | 15 |
| `rozmowa.25.15` | Mam w bidonie. | Karolina | 32 | niewyspany | 14 |
| `rozmowa.25.16` | Kocham cię. | Ewelina | 33 | niewyspany, rozbawiony | 11 |
| `rozmowa.26.01` | No jestem. Pod Rotundą. Ty też? To gdzie, kurwa? | Telefon | 28 | zniecierpliwiony | 48 |
| `rozmowa.26.01.czysta` | No jestem. Pod Rotundą. Ty też? To gdzie? | Telefon | 28 | zniecierpliwiony | 41 |
| `rozmowa.26.02` | Pomachaj. Nie, to jakiś dziadek macha. Teraz mu, kurwa, odmachałem. | Telefon | 28 | zniecierpliwiony | 67 |
| `rozmowa.26.02.czysta` | Pomachaj. Nie, to jakiś dziadek macha. No i mu odmachałem. | Telefon | 28 | zniecierpliwiony | 58 |
| `rozmowa.26.03` | W czarnej kurtce. Stary, tu jest ze sto osób w czarnej kurtce, jak na pogrzebie. | Telefon | 28 | zniecierpliwiony | 80 |
| `rozmowa.26.04` | To krzyknij coś. No krzyknij! Co się wstydzisz, i tak cię tu nikt nie zna. | Telefon | 28 | zniecierpliwiony | 74 |
| `rozmowa.26.05` | O, ktoś krzyczy! To ty? A, nie, typ się z laską kłóci. | Telefon | 28 | zniecierpliwiony | 54 |
| `rozmowa.26.06` | Czekaj. Jaka Rotunda? Co masz przed sobą? | Telefon | 28 | zniecierpliwiony | 41 |
| `rozmowa.26.07` | Jaki, kurwa, Wawel? | Telefon | 28 | zniecierpliwiony | 19 |
| `rozmowa.26.07.czysta` | Jaki znowu Wawel? | Telefon | 28 | zniecierpliwiony | 17 |
| `rozmowa.27.01` | Dziadku, a na samej górze ktoś mieszka? | Wnuczka | 7 | ciekawy | 39 |
| `rozmowa.27.02` | Sokoły. | Dziadek | 70 | żartobliwy | 7 |
| `rozmowa.27.03` | Takie prawdziwe? | Wnuczka | 7 | ciekawy | 16 |
| `rozmowa.27.04` | Prawdziwe. Gniazdo mają na czterdziestym którymś piętrze. Jednego małego nazwali Wuzetka. | Dziadek | 70 | żartobliwy | 89 |
| `rozmowa.27.05` | Jak ciastko! | Wnuczka | 7 | ciekawy | 12 |
| `rozmowa.27.06` | Jak ciastko. A drugi był Prezes. | Dziadek | 70 | żartobliwy | 32 |
| `rozmowa.27.07` | A co one jedzą? | Wnuczka | 7 | ciekawy | 15 |
| `rozmowa.27.08` | No… gołębie. | Dziadek | 70 | żartobliwy | 12 |
| `rozmowa.27.09` | TE gołębie?! | Wnuczka | 7 | ciekawy | 12 |
| `rozmowa.27.10` | Nie no, te to nie. Te są nasze. | Dziadek | 70 | żartobliwy | 31 |
| `rozmowa.27.11` | Dziadku, a ty kłamiesz? | Wnuczka | 7 | ciekawy | 23 |
| `rozmowa.27.12` | Trochę. | Dziadek | 70 | żartobliwy | 7 |
| `rozmowa.27.13` | Mama mówi, że ty też jesteś stary sokół. | Wnuczka | 7 | ciekawy | 40 |
| `rozmowa.27.14` | Tak powiedziała? | Dziadek | 70 | żartobliwy | 16 |
| `rozmowa.27.15` | Powiedziała „stary cap”. Ale ja wolę sokół. | Wnuczka | 7 | ciekawy | 43 |
| `rozmowa.28.01` | Łagodny, ostry, mieszany? | Sprzedawca | 50 | stoicki, ciepły | 25 |
| `rozmowa.28.02` | Szefie. Ostry. Żeby bolało. | Klient | 27 | zrozpaczony | 27 |
| `rozmowa.28.03` | Ciężki dzień? | Sprzedawca | 50 | stoicki, ciepły | 13 |
| `rozmowa.28.04` | Rzuciła mnie. | Klient | 27 | zrozpaczony | 13 |
| `rozmowa.28.05` | Uuu. To mieszany. | Sprzedawca | 50 | stoicki, ciepły | 17 |
| `rozmowa.28.06` | Ale ja chcę ostry! | Klient | 27 | zrozpaczony | 18 |
| `rozmowa.28.07` | Panie, ja tu stoję trzydzieści lat. Rzuceni biorą ostry, a rano mają dwa problemy. | Sprzedawca | 50 | stoicki, ciepły | 82 |
| `rozmowa.28.08` | …Kurwa, mądre.<br>czytaj: Kurwa, mądre. | Klient | 27 | zrozpaczony | 13 |
| `rozmowa.28.08.czysta` | …Kurde, mądre.<br>czytaj: Kurde, mądre. | Klient | 27 | zrozpaczony | 13 |
| `rozmowa.28.09` | Długo byliście? | Sprzedawca | 50 | stoicki, ciepły | 15 |
| `rozmowa.28.10` | Cztery miesiące. | Klient | 27 | zrozpaczony | 16 |
| `rozmowa.28.11` | Cztery miesiące?! Człowieku, ja mam starszy olej! | Sprzedawca | 50 | stoicki, ciepły | 49 |
| `rozmowa.28.12` | Ale to była ona, szefie. Ta jedyna. | Klient | 27 | zrozpaczony | 35 |
| `rozmowa.28.13` | We wtorek był tu jeden. Też jedyna. Wczoraj przyszedł z następną. | Sprzedawca | 50 | stoicki, ciepły | 65 |
| `rozmowa.28.14` | Tak? | Klient | 27 | zrozpaczony | 4 |
| `rozmowa.28.15` | Tak. Jedz pan, stygnie. Frytki gratis. | Sprzedawca | 50 | stoicki, ciepły | 38 |
| `rozmowa.29.01` | No już dojeżdżam, pięć minut! | Telefon | 32 | zdyszany, bezczelny | 29 |
| `rozmowa.29.02` | Jaki wiatr? Nie, to… klima. W taksówce. | Telefon | 32 | zdyszany, bezczelny | 39 |
| `rozmowa.29.03` | Jakie sapanie? Kierowca sapie. No gruby jest, co ci poradzę. | Telefon | 32 | zdyszany, bezczelny | 60 |
| `rozmowa.29.04` | Przepraszam pana, nie pan! …Nie, nie do ciebie, do kierowcy. | Telefon | 32 | zdyszany, bezczelny | 60 |
| `rozmowa.29.05` | Dobra, kurwa, idę. Idę z buta. Zaspałam, okej? | Telefon | 32 | zdyszany, bezczelny | 46 |
| `rozmowa.29.05.czysta` | Dobra, no idę. Idę z buta. Zaspałam, okej? | Telefon | 32 | zdyszany, bezczelny | 42 |
| `rozmowa.29.06` | Nie, nie w południe. O szesnastej zaspałam. Położyłam się na chwilę! | Telefon | 32 | zdyszany, bezczelny | 68 |
| `rozmowa.29.07` | To zamów mi wino. Nie kieliszek. No jak to jakie? Mokre! | Telefon | 32 | zdyszany, bezczelny | 56 |
| `rozmowa.29.08` | Pół godziny. Ale naprawdę pół, nie moje pół. | Telefon | 32 | zdyszany, bezczelny | 44 |
| `rozmowa.30.01` | Ja pierdolę, widziałeś?! | Oskar | 16 | zachwycony | 24 |
| `rozmowa.30.01.czysta` | O ja cię, widziałeś?! | Oskar | 16 | zachwycony | 21 |
| `rozmowa.30.02` | No i co. Też bym tak umiał. | Dominik | 16 | obronny | 27 |
| `rozmowa.30.03` | Typie, ty się wyjebałeś na płaskim. Bez deski. | Oskar | 16 | zachwycony | 46 |
| `rozmowa.30.03.czysta` | Typie, ty się wywaliłeś na płaskim. Bez deski. | Oskar | 16 | zachwycony | 46 |
| `rozmowa.30.04` | Ślisko było! | Dominik | 16 | obronny | 12 |
| `rozmowa.30.05` | W lipcu? | Oskar | 16 | zachwycony | 8 |
| `rozmowa.30.06` | Miałem złe buty. | Dominik | 16 | obronny | 16 |
| `rozmowa.30.07` | To podejdź i zapytaj go, jak to robi. | Oskar | 16 | zachwycony | 37 |
| `rozmowa.30.08` | Sam podejdź. | Dominik | 16 | obronny | 12 |
| `rozmowa.30.09` | Ty chcesz się uczyć! | Oskar | 16 | zachwycony | 20 |
| `rozmowa.30.10` | Ale co mam powiedzieć? „Dzień dobry, jest pan zajebisty”? | Dominik | 16 | obronny | 57 |
| `rozmowa.30.10.czysta` | Ale co mam powiedzieć? „Dzień dobry, jest pan mega”? | Dominik | 16 | obronny | 52 |
| `rozmowa.30.11` | No, na przykład. | Oskar | 16 | zachwycony | 16 |
| `rozmowa.30.12` | Wyjdę na debila. | Dominik | 16 | obronny | 16 |
| `rozmowa.30.13` | Już wyszedłeś, on tu patrzy od minuty. | Oskar | 16 | zachwycony | 38 |
| `rozmowa.30.14` | Patrzy?! O kurwa. Udawaj, że gadamy. | Dominik | 16 | obronny | 36 |
| `rozmowa.30.14.czysta` | Patrzy?! O nie. Udawaj, że gadamy. | Dominik | 16 | obronny | 34 |
| `rozmowa.30.15` | Przecież gadamy. | Oskar | 16 | zachwycony | 16 |
| `rozmowa.31.01` | Przepraszam, jak ja stąd wyjdę? | Przyjezdny | 45 | zagubiony | 31 |
| `rozmowa.31.02` | Gdzie pan chce? | Miejscowy | 50 | życzliwy | 15 |
| `rozmowa.31.03` | Już mi wszystko jedno. Na powietrze. | Przyjezdny | 45 | zagubiony | 36 |
| `rozmowa.31.04` | A gdzie pan miał być? | Miejscowy | 50 | życzliwy | 21 |
| `rozmowa.31.05` | Pod Pałacem. Czterdzieści minut temu. Trzy razy wyszedłem i trzy razy po złej stronie. | Przyjezdny | 45 | zagubiony | 86 |
| `rozmowa.31.06` | Klasyk. Ja tu mieszkam od urodzenia i też, kurwa, czasem loteria. | Miejscowy | 50 | życzliwy | 65 |
| `rozmowa.31.06.czysta` | Klasyk. Ja tu mieszkam od urodzenia i też czasem loteria. | Miejscowy | 50 | życzliwy | 57 |
| `rozmowa.31.07` | Tę panią z kwiatami mijałem z pięć razy. Zaczęła mi machać. | Przyjezdny | 45 | zagubiony | 59 |
| `rozmowa.31.08` | Pani Jadzia. Kupił pan coś? | Miejscowy | 50 | życzliwy | 27 |
| `rozmowa.31.09` | Dwa bukiety. Z litości. | Przyjezdny | 45 | zagubiony | 23 |
| `rozmowa.31.10` | Czyjej? | Miejscowy | 50 | życzliwy | 7 |
| `rozmowa.31.11` | Jej. Do mnie. | Przyjezdny | 45 | zagubiony | 13 |
| `rozmowa.31.12` | Dobra, chodź pan. Te schody, potem w lewo, nie patrzeć na pączki. | Miejscowy | 50 | życzliwy | 65 |
| `rozmowa.31.13` | A co z pączkami? | Przyjezdny | 45 | zagubiony | 16 |
| `rozmowa.31.14` | Pączki są w trzech miejscach. Na pączki się wszyscy nacinają. | Miejscowy | 50 | życzliwy | 61 |
| `rozmowa.32.01` | Dobra, kto co? Szybko, bo zamarzam. | Kuba | 24 | głośny | 35 |
| `rozmowa.32.02` | Ja nic. | Ola | 23 | niewinny | 7 |
| `rozmowa.32.03` | Nie, kurwa. Nie. Nie robimy tego znowu. | Michał | 25 | oburzony | 39 |
| `rozmowa.32.03.czysta` | Nie. Nie, nie, nie. Nie robimy tego znowu. | Michał | 25 | oburzony | 42 |
| `rozmowa.32.04` | Ale co? | Ola | 23 | niewinny | 7 |
| `rozmowa.32.05` | „Ja nic”, a potem mi pół kebaba wpierdalasz. | Michał | 25 | oburzony | 44 |
| `rozmowa.32.05.czysta` | „Ja nic”, a potem mi pół kebaba wcinasz. | Michał | 25 | oburzony | 40 |
| `rozmowa.32.06` | Gryza wzięłam! | Ola | 23 | niewinny | 14 |
| `rozmowa.32.07` | Mięso wzięłaś! Zostawiłaś mi kapustę! | Michał | 25 | oburzony | 37 |
| `rozmowa.32.08` | To trzy czy cztery? | Sprzedawca | 50 | stoicki | 19 |
| `rozmowa.32.09` | Trzy. | Kuba | 24 | głośny | 5 |
| `rozmowa.32.10` | Cztery. | Michał | 25 | oburzony | 7 |
| `rozmowa.32.11` | Szefie, cztery, ja płacę, niech oni się już zamkną. | Bartek | 24 | pojednawczy | 51 |
| `rozmowa.32.12` | Sos? | Sprzedawca | 50 | stoicki | 4 |
| `rozmowa.32.13` | Ostry. Najostrzejszy, jaki pan ma. | Kuba | 24 | głośny | 34 |
| `rozmowa.32.14` | Typie, ty po ostrym ostatnio ryczałeś w Unterze. | Bartek | 24 | pojednawczy | 48 |
| `rozmowa.32.15` | Bo Kaśka napisała! | Kuba | 24 | głośny | 18 |
| `rozmowa.32.16` | Kaśka ci napisała „wszystkiego najlepszego”. | Bartek | 24 | pojednawczy | 44 |
| `rozmowa.32.17` | No właśnie. Z kropką. | Kuba | 24 | głośny | 21 |
| `rozmowa.32.18` | Z kropką? O kurwa, stary. To przytul się. | Ola | 23 | niewinny | 41 |
| `rozmowa.32.18.czysta` | Z kropką? O matko, stary. To przytul się. | Ola | 23 | niewinny | 41 |
| `rozmowa.32.19` | Cztery razy, proszę. Kolega ma podwójne mięso. Za tę kropkę. | Sprzedawca | 50 | stoicki | 60 |
| `rozmowa.33.01` | Dwieście trzydzieści siedem metrów, proszę państwa, ponad trzy tysiące pomieszczeń… | Przewodnik | 45 | recytujący | 83 |
| `rozmowa.33.02` | A taras ile kosztuje? | Pan z aparatem | 55 | głośny | 21 |
| `rozmowa.33.03` | Zaraz do tego dojdziemy. W sześćdziesiątym piątym był tu pokaz Diora… | Przewodnik | 45 | recytujący | 69 |
| `rozmowa.33.04` | Tego Diora? | Pani w kapeluszu | 68 | z przekąsem | 11 |
| `rozmowa.33.05` | Tego. Za Gomułki. | Przewodnik | 45 | recytujący | 17 |
| `rozmowa.33.06` | A ja wtedy w kolejce po rajstopy stałam. No szlag by to. | Pani w kapeluszu | 68 | z przekąsem | 56 |
| `rozmowa.33.07` | A na dwudziestym siódmym piętrze pierwsze biuro w Polsce miała Boba Bola. | Przewodnik | 45 | recytujący | 73 |
| `rozmowa.33.08` | Za komuny? Boba Bola? | Pan z aparatem | 55 | głośny | 21 |
| `rozmowa.33.09` | Od siedemdziesiątego drugiego. | Przewodnik | 45 | recytujący | 30 |
| `rozmowa.33.10` | To był, kurna, ustrój. Człowieka zamykali, a na górze bąbelki. | Pan z aparatem | 55 | głośny | 62 |
| `rozmowa.33.11` | Mamo, ten pan powiedział „kurna”. | Chłopiec | 8 | oburzony | 33 |
| `rozmowa.33.12` | Słyszałam. Nie powtarzaj. | Mama chłopca | 35 | opanowany | 25 |
| `rozmowa.33.13` | Tata mówi gorzej. | Chłopiec | 8 | oburzony | 17 |
| `rozmowa.33.14` | Tata prowadzi samochód. | Mama chłopca | 35 | opanowany | 23 |
| `rozmowa.33.15` | Idziemy. Są wszyscy? | Przewodnik | 45 | recytujący | 20 |
| `rozmowa.33.16` | Leszka nie ma. | Pani w kapeluszu | 68 | z przekąsem | 14 |
| `rozmowa.33.17` | Znowu? Ja pierniczę, trzeci dzień. Zapiekanka? | Przewodnik | 45 | recytujący | 46 |
| `rozmowa.33.18` | Zapiekanka. | Pani w kapeluszu | 68 | z przekąsem | 11 |
| `rozmowa.34.01` | Karny był. Koniec. Nie gadam. | Darek | 35 | obrażony | 29 |
| `rozmowa.34.02` | Jaki, kurwa, karny?! On się sam wyjebał! | Łysy | 38 | wzburzony | 40 |
| `rozmowa.34.02.czysta` | Jaki karny?! On się sam wywalił! | Łysy | 38 | wzburzony | 32 |
| `rozmowa.34.03` | Kopnął go! | Darek | 35 | obrażony | 10 |
| `rozmowa.34.04` | W co go kopnął? W dumę? | Łysy | 38 | wzburzony | 23 |
| `rozmowa.34.05` | Chłopaki, ciszej, pani stoi. | Młody | 20 | nieśmiały | 28 |
| `rozmowa.34.06` | O, przepraszam panią. | Łysy | 38 | wzburzony | 21 |
| `rozmowa.34.07` | A nic, nic. Ja z Woli jestem. | Starsza pani | 74 | pogodny, stanowczy | 29 |
| `rozmowa.34.08` | To niech pani powie. Wchodzi gość w pole karne, dostaje w kostkę. Co jest? | Darek | 35 | obrażony | 74 |
| `rozmowa.34.09` | A piłkę miał? | Starsza pani | 74 | pogodny, stanowczy | 13 |
| `rozmowa.34.10` | Miał! | Darek | 35 | obrażony | 5 |
| `rozmowa.34.11` | Nie miał! Wypuścił! | Łysy | 38 | wzburzony | 19 |
| `rozmowa.34.12` | To jak wypuścił, to chuja, nie karny. | Starsza pani | 74 | pogodny, stanowczy | 37 |
| `rozmowa.34.12.czysta` | To jak wypuścił, to figę, nie karny. | Starsza pani | 74 | pogodny, stanowczy | 36 |
| `rozmowa.34.13` | Kocham panią. | Łysy | 38 | wzburzony | 13 |
| `rozmowa.34.14` | Czterdzieści lat z mężem na mecze jeździłam. Sędzia też był ślepy, tylko inny. | Starsza pani | 74 | pogodny, stanowczy | 78 |
| `rozmowa.34.15` | Pani się na pewno zna? | Darek | 35 | obrażony | 22 |
| `rozmowa.34.16` | Synku, ja spalonego tłumaczyłam, jak twój ojciec robił w pieluchę. | Starsza pani | 74 | pogodny, stanowczy | 66 |
| `rozmowa.35.01` | Ej, ej, ej, patrz na tego. | Igor | 18 | podekscytowany | 26 |
| `rozmowa.35.02` | O kurwa. Czyste to było. | Lena | 18 | pewny siebie | 24 |
| `rozmowa.35.02.czysta` | O rany. Czyste to było. | Lena | 18 | pewny siebie | 23 |
| `rozmowa.35.03` | Fart. | Szymon | 17 | obrażony | 5 |
| `rozmowa.35.04` | Trzeci raz? | Lena | 18 | pewny siebie | 11 |
| `rozmowa.35.05` | Duży fart. | Szymon | 17 | obrażony | 10 |
| `rozmowa.35.06` | Szymon, ty od miesiąca kickflipa nie ustałeś. | Igor | 18 | podekscytowany | 45 |
| `rozmowa.35.07` | Bo mam kolano zjebane! | Szymon | 17 | obrażony | 22 |
| `rozmowa.35.07.czysta` | Bo mam kolano rozwalone! | Szymon | 17 | obrażony | 24 |
| `rozmowa.35.08` | Wczoraj był nadgarstek. | Tymek | 18 | spokojny | 23 |
| `rozmowa.35.09` | Też zjebany. Cały jestem zjebany, zadowolony? | Szymon | 17 | obrażony | 45 |
| `rozmowa.35.09.czysta` | Też rozwalony. Cały jestem rozwalony, zadowolony? | Szymon | 17 | obrażony | 49 |
| `rozmowa.35.10` | A pamiętasz, jak wjechałeś w tego pana z tortem? | Lena | 18 | pewny siebie | 48 |
| `rozmowa.35.11` | On wyszedł mi na linię! | Szymon | 17 | obrażony | 23 |
| `rozmowa.35.12` | Typ niósł tort dla córki, Szymon. Dla córki. | Igor | 18 | podekscytowany | 44 |
| `rozmowa.35.13` | Oddałem mu za ten tort! | Szymon | 17 | obrażony | 23 |
| `rozmowa.35.14` | Ja oddałem. Dalej mi wisisz sześć dych. | Tymek | 18 | spokojny | 39 |
| `rozmowa.35.15` | Dobra, pierdolę was, idę ja. | Lena | 18 | pewny siebie | 28 |
| `rozmowa.35.15.czysta` | Dobra, mam was dość, idę ja. | Lena | 18 | pewny siebie | 28 |
| `rozmowa.35.16` | Dawaj, Lena! Jak ustoisz, Szymon stawia kebsa! | Igor | 18 | podekscytowany | 46 |
| `rozmowa.35.17` | Czemu, kurwa, ja?! | Szymon | 17 | obrażony | 18 |
| `rozmowa.35.17.czysta` | Czemu znowu ja?! | Szymon | 17 | obrażony | 16 |
| `rozmowa.36.01` | Siedem minut temu miał być. | Pani z zakupami | 52 | zmęczony | 27 |
| `rozmowa.36.02` | W apce jest, że odjechał. | Student | 21 | spokojny | 25 |
| `rozmowa.36.03` | Jak odjechał? Ja tu stoję od kwadransa! Co, niewidzialny był? | Pan w garniturze | 42 | wściekły | 61 |
| `rozmowa.36.04` | Ja tylko czytam. | Student | 21 | spokojny | 16 |
| `rozmowa.36.05` | O dziewiątej mam spotkanie. No zajebią mnie. | Pan w garniturze | 42 | wściekły | 44 |
| `rozmowa.36.05.czysta` | O dziewiątej mam spotkanie. No zabiją mnie. | Pan w garniturze | 42 | wściekły | 43 |
| `rozmowa.36.06` | Mnie się mrożonki rozmrażają, a pan o spotkaniu. | Pani z zakupami | 52 | zmęczony | 48 |
| `rozmowa.36.07` | A kiedyś to człowiek stał i nie wiedział nic. I spokojniejszy był. | Starszy pan | 75 | łagodny | 66 |
| `rozmowa.36.08` | Niech pan mnie nie wkurwia, dobrze? Z całym szacunkiem. | Pan w garniturze | 42 | wściekły | 55 |
| `rozmowa.36.08.czysta` | Niech pan mnie nie denerwuje, dobrze? Z całym szacunkiem. | Pan w garniturze | 42 | wściekły | 57 |
| `rozmowa.36.09` | Z całym szacunkiem to ja mam dziś wolne. | Starszy pan | 75 | łagodny | 40 |
| `rozmowa.36.10` | O, jedzie! | Student | 21 | spokojny | 10 |
| `rozmowa.36.11` | No nareszcie! | Pani z zakupami | 52 | zmęczony | 13 |
| `rozmowa.36.12` | …Zjazd do zajezdni.<br>czytaj: Zjazd do zajezdni. | Student | 21 | spokojny | 18 |
| `rozmowa.36.13` | Ja pierdolę. | Pan w garniturze | 42 | wściekły | 12 |
| `rozmowa.36.13.czysta` | No nie wierzę. | Pan w garniturze | 42 | wściekły | 14 |
| `rozmowa.36.14` | Ja też. | Pani z zakupami | 52 | zmęczony | 7 |
| `rozmowa.36.15` | Chce ktoś cukierka? Miętowe mam. | Starszy pan | 75 | łagodny | 32 |
| `rozmowa.36.16` | …Dawaj pan.<br>czytaj: Dawaj pan. | Pan w garniturze | 42 | wściekły | 10 |
| `rozmowa.37.01` | Dzień dobry, Gdańsk, który peron? | Mama | 42 | zdenerwowany | 33 |
| `rozmowa.37.02` | Trzeci. Ale on ma czterdzieści minut. | Pan z informacji | 50 | urzędowy | 37 |
| `rozmowa.37.03` | Do odjazdu? | Mama | 42 | zdenerwowany | 11 |
| `rozmowa.37.04` | Opóźnienia. | Pan z informacji | 50 | urzędowy | 11 |
| `rozmowa.37.05` | No i po co mnie, kur… czę, budziłaś o piątej? | Tata | 45 | zrezygnowany | 45 |
| `rozmowa.37.06` | Tata prawie powiedział. | Córka | 14 | zawstydzony | 23 |
| `rozmowa.37.07` | Prawie się nie liczy. | Tata | 45 | zrezygnowany | 21 |
| `rozmowa.37.08` | Bo jak cię obudzę o szóstej, to wychodzimy o ósmej, Robert! Co roku to samo! | Mama | 42 | zdenerwowany | 76 |
| `rozmowa.37.09` | Ja muszę siku. | Syn | 7 | marudny | 14 |
| `rozmowa.37.10` | Pytałam w domu! | Mama | 42 | zdenerwowany | 15 |
| `rozmowa.37.11` | W domu nie musiałem. | Syn | 7 | marudny | 20 |
| `rozmowa.37.12` | Zjedzcie coś. Mam jajka. | Babcia | 72 | stanowczy | 24 |
| `rozmowa.37.13` | Babciu, nie, błagam, wali na cały wagon. | Córka | 14 | zawstydzony | 40 |
| `rozmowa.37.14` | Wali! W osiemdziesiątym pierwszym by ci nie waliło! | Babcia | 72 | stanowczy | 51 |
| `rozmowa.37.15` | Mamo, dawaj to jajko. | Tata | 45 | zrezygnowany | 21 |
| `rozmowa.37.16` | Robert, nie tu. | Mama | 42 | zdenerwowany | 15 |
| `rozmowa.37.17` | Czterdzieści minut, Beata. Czterdzieści minut. Daj mi zjeść jajko. | Tata | 45 | zrezygnowany | 66 |
| `rozmowa.38.01` | Chodź, coś ci pokażę. Widzisz tego typa z książką? | Bartek | 30 | przekorny | 50 |
| `rozmowa.38.02` | Którego? Tu jest z dziesięciu kamiennych typów. | Magda | 29 | sceptyczny, potem zaskoczony | 47 |
| `rozmowa.38.03` | No tego. Czytaj, co ma na okładce. | Bartek | 30 | przekorny | 34 |
| `rozmowa.38.04` | Marks… Engels… Lenin. No i? | Magda | 29 | sceptyczny, potem zaskoczony | 27 |
| `rozmowa.38.05` | A pod Leninem? | Bartek | 30 | przekorny | 14 |
| `rozmowa.38.06` | Nic. Tynk. | Magda | 29 | sceptyczny, potem zaskoczony | 10 |
| `rozmowa.38.07` | Przypatrz się. | Bartek | 30 | przekorny | 14 |
| `rozmowa.38.08` | …O ty w dupę. Tam jest Stalin.<br>czytaj: O ty w dupę. Tam jest Stalin. | Magda | 29 | sceptyczny, potem zaskoczony | 29 |
| `rozmowa.38.08.czysta` | …No nie gadaj. Tam jest Stalin.<br>czytaj: No nie gadaj. Tam jest Stalin. | Magda | 29 | sceptyczny, potem zaskoczony | 30 |
| `rozmowa.38.09` | No! Zatynkowali dziada, jak przestał być modny. | Bartek | 30 | przekorny | 47 |
| `rozmowa.38.10` | I tak go widać. | Magda | 29 | sceptyczny, potem zaskoczony | 15 |
| `rozmowa.38.11` | Bo to po polsku zrobione. Szpachla i do domu. | Bartek | 30 | przekorny | 45 |
| `rozmowa.38.12` | Czekaj, to cały Pałac był jego? | Magda | 29 | sceptyczny, potem zaskoczony | 31 |
| `rozmowa.38.13` | Imienia Józefa Stalina, oficjalnie. Potem zdjęli napisy i udawali, że nie było tematu. | Bartek | 30 | przekorny | 86 |
| `rozmowa.38.14` | Jak ja z tatuażem po Marcinie. | Magda | 29 | sceptyczny, potem zaskoczony | 30 |
| `rozmowa.38.15` | Też widać, jak się człowiek przypatrzy. | Bartek | 30 | przekorny | 39 |
| `rozmowa.38.16` | Spierdalaj, Bartek. | Magda | 29 | sceptyczny, potem zaskoczony | 19 |
| `rozmowa.38.16.czysta` | Spadaj, Bartek. | Magda | 29 | sceptyczny, potem zaskoczony | 15 |
| `rozmowa.39.01` | Panie, a to prawda, że tam na dole jest schron atomowy? | Kurierka | 26 | ciekawski | 55 |
| `rozmowa.39.02` | Każdy o to pyta. Każdy, kurwa, jeden. | Ochroniarz | 55 | zmęczony, suchy | 37 |
| `rozmowa.39.02.czysta` | Każdy o to pyta. Każdy jeden. | Ochroniarz | 55 | zmęczony, suchy | 29 |
| `rozmowa.39.03` | Ja słyszałem, że pięć pięter w dół i kolejka do Komitetu. | Kolega | 35 | podekscytowany | 57 |
| `rozmowa.39.04` | Dwa piętra. Dwa. I rury. | Ochroniarz | 55 | zmęczony, suchy | 24 |
| `rozmowa.39.05` | No ale pan by przecież nie powiedział, jakby był. | Kurierka | 26 | ciekawski | 49 |
| `rozmowa.39.06` | Pani, jakby tam był schron, to ja bym w nim spał, a nie tu marzł. | Ochroniarz | 55 | zmęczony, suchy | 65 |
| `rozmowa.39.07` | Czyli nic tam nie ma? | Kolega | 35 | podekscytowany | 21 |
| `rozmowa.39.08` | Koty są. | Ochroniarz | 55 | zmęczony, suchy | 8 |
| `rozmowa.39.09` | Jakie koty? | Kurierka | 26 | ciekawski | 11 |
| `rozmowa.39.10` | Normalne. Od myszy. Kiedyś ich było kilkadziesiąt, teraz mniej. | Ochroniarz | 55 | zmęczony, suchy | 63 |
| `rozmowa.39.11` | Boże, jak słodko! Można zobaczyć? | Kurierka | 26 | ciekawski | 33 |
| `rozmowa.39.12` | Nie można. | Ochroniarz | 55 | zmęczony, suchy | 10 |
| `rozmowa.39.13` | To co pan tam na dole robi całą noc? | Kolega | 35 | podekscytowany | 36 |
| `rozmowa.39.14` | Mówię do kota. | Ochroniarz | 55 | zmęczony, suchy | 14 |
| `rozmowa.39.15` | A on? | Kurierka | 26 | ciekawski | 5 |
| `rozmowa.39.16` | Ma mnie w dupie. Jak kierownik. | Ochroniarz | 55 | zmęczony, suchy | 31 |
| `rozmowa.39.16.czysta` | Ma mnie w nosie. Jak kierownik. | Ochroniarz | 55 | zmęczony, suchy | 31 |
| `rozmowa.39.17` | Aha! Czyli jest kierownik schronu! | Kolega | 35 | podekscytowany | 34 |
| `rozmowa.39.18` | …Idźcie wy już, dobra?<br>czytaj: Idźcie wy już, dobra? | Ochroniarz | 55 | zmęczony, suchy | 21 |
| `rozmowa.40.01` | Tu, dziecko, w sześćdziesiątym siódmym grali Rolling Stonesi. | Dziadek | 78 | gawędziarski | 61 |
| `rozmowa.40.02` | Ci Rolling Stonesi? Serio? Za komuny? | Zuza | 22 | życzliwy | 37 |
| `rozmowa.40.03` | Trzynastego kwietnia. Dwa koncerty jednego dnia. | Dziadek | 78 | gawędziarski | 48 |
| `rozmowa.40.04` | Dziadek nie był w środku. | Olek | 23 | przekorny | 25 |
| `rozmowa.40.05` | Byłem obok! | Dziadek | 78 | gawędziarski | 11 |
| `rozmowa.40.06` | No mówię. | Olek | 23 | przekorny | 9 |
| `rozmowa.40.07` | Bo bilety poszły dla swoich. Siedział jeden z drugim w krawacie i nie wiedział, na co patrzy. A my na mrozie. | Dziadek | 78 | gawędziarski | 109 |
| `rozmowa.40.08` | W kwietniu. | Olek | 23 | przekorny | 11 |
| `rozmowa.40.09` | Zimny był kwiecień! I milicja nas pałami, gazem. Ja takie bydlę z wodą, armatkę, pierwszy raz w życiu widziałem. | Dziadek | 78 | gawędziarski | 112 |
| `rozmowa.40.10` | Jezu. I co dziadek zrobił? | Zuza | 22 | życzliwy | 26 |
| `rozmowa.40.11` | Spierdalałem, dziecko. Jak wszyscy. | Dziadek | 78 | gawędziarski | 35 |
| `rozmowa.40.11.czysta` | Wiałem, dziecko. Jak wszyscy. | Dziadek | 78 | gawędziarski | 29 |
| `rozmowa.40.12` | Dziadek! | Olek | 23 | przekorny | 8 |
| `rozmowa.40.13` | No co? Miałem dziewiętnaście lat i nowe buty. | Dziadek | 78 | gawędziarski | 45 |
| `rozmowa.40.14` | A słyszał dziadek chociaż coś? | Zuza | 22 | życzliwy | 30 |
| `rozmowa.40.15` | Bas. Przez ścianę. I powiem ci, że to był najlepszy koncert w moim życiu. | Dziadek | 78 | gawędziarski | 73 |
| `rozmowa.41.01` | Przepraszam, te schody znowu nie działają? | Podróżna | 35 | uprzejmy, zdziwiony | 42 |
| `rozmowa.41.02` | Działają. Tylko nie jadą. | Mirek | 56 | zrzędliwy | 25 |
| `rozmowa.41.03` | Niech pani nie narzeka, one pamiętają Breżniewa. | Rysiu | 60 | jowialny | 48 |
| `rozmowa.41.04` | Kogo? | Podróżna | 35 | uprzejmy, zdziwiony | 5 |
| `rozmowa.41.05` | No, Leonida. Przecież to dla niego ten dworzec cisnęli. Siedemdziesiąty piąty, grudzień. Miał przyjechać, to musiało stać. | Rysiu | 60 | jowialny | 122 |
| `rozmowa.41.06` | Trzy lata, od dziury w ziemi do otwarcia. Dziś w trzy lata to by przetarg unieważnili. | Mirek | 56 | zrzędliwy | 86 |
| `rozmowa.41.07` | To chyba dobrze, że szybko? | Podróżna | 35 | uprzejmy, zdziwiony | 27 |
| `rozmowa.41.08` | Szybko, szybko. A potem odpadało, ciekło i poprawiali latami. | Rysiu | 60 | jowialny | 61 |
| `rozmowa.41.09` | Ale marmur był! Zegary z Włoch, schody z zagranicy! | Mirek | 56 | zrzędliwy | 51 |
| `rozmowa.41.10` | I drzwi, co się same otwierały. Ludzie przyjeżdżali, żeby przez te drzwi przejść. Bez kitu. | Rysiu | 60 | jowialny | 91 |
| `rozmowa.41.11` | I co, spodobało mu się? | Podróżna | 35 | uprzejmy, zdziwiony | 23 |
| `rozmowa.41.12` | Komu? | Rysiu | 60 | jowialny | 5 |
| `rozmowa.41.13` | No Breżniewowi. | Podróżna | 35 | uprzejmy, zdziwiony | 15 |
| `rozmowa.41.14` | A chuj go wie. Ważne, że nic mu na łeb nie spadło. | Mirek | 56 | zrzędliwy | 50 |
| `rozmowa.41.14.czysta` | A kto go tam wie. Ważne, że nic mu na łeb nie spadło. | Mirek | 56 | zrzędliwy | 53 |
| `rozmowa.41.15` | To ja jednak pójdę po tych schodach. | Podróżna | 35 | uprzejmy, zdziwiony | 36 |
| `rozmowa.41.16` | O, i to jest zdrowe podejście. | Rysiu | 60 | jowialny | 30 |
| `rozmowa.42.01` | Jak ruszy, to patrzcie w okno. Między Centrum a Politechniką. | Wojtek | 28 | tajemniczy | 61 |
| `rozmowa.42.02` | Po co? Tam jest tunel, Wojtek. Czarno. | Iga | 27 | ironiczny | 38 |
| `rozmowa.42.03` | Właśnie nie. Tam jest stacja. | Wojtek | 28 | tajemniczy | 29 |
| `rozmowa.42.04` | Jaka, kurwa, stacja? | Kamil | 29 | zbulwersowany | 20 |
| `rozmowa.42.04.czysta` | Jaka znowu stacja? | Kamil | 29 | zbulwersowany | 18 |
| `rozmowa.42.05` | Plac Konstytucji. Zrobili miejsce i nigdy nie dokończyli. Stoją słupy i pusto. | Wojtek | 28 | tajemniczy | 78 |
| `rozmowa.42.06` | Pierdolisz. | Iga | 27 | ironiczny | 11 |
| `rozmowa.42.06.czysta` | Ściemniasz. | Iga | 27 | ironiczny | 11 |
| `rozmowa.42.07` | Przysięgam. I druga taka jest na Muranowie. | Wojtek | 28 | tajemniczy | 43 |
| `rozmowa.42.08` | Czyli codziennie jeżdżę przez stację widmo i nikt mi, kurwa, nie powiedział? | Kamil | 29 | zbulwersowany | 76 |
| `rozmowa.42.08.czysta` | Czyli codziennie jeżdżę przez stację widmo i nikt mi nie powiedział? | Kamil | 29 | zbulwersowany | 68 |
| `rozmowa.42.09` | Bo patrzysz w telefon. | Wojtek | 28 | tajemniczy | 22 |
| `rozmowa.42.10` | A czemu nie dokończyli? | Iga | 27 | ironiczny | 23 |
| `rozmowa.42.11` | Kasa. Osiemdziesiąty dziewiąty, inflacja, wiadomo. | Wojtek | 28 | tajemniczy | 50 |
| `rozmowa.42.12` | Czyli jak zwykle. | Kamil | 29 | zbulwersowany | 17 |
| `rozmowa.42.13` | To jest nic. Za Stalina kopali metro na pięćdziesiąt metrów w dół. Rzucili to w cholerę i na Targówku do dziś został zalany tunel. | Wojtek | 28 | tajemniczy | 130 |
| `rozmowa.42.14` | Zalany? Tak pod ludźmi? | Iga | 27 | ironiczny | 23 |
| `rozmowa.42.15` | Pod blokami. Ludzie śpią, a pod nimi czarna woda. | Wojtek | 28 | tajemniczy | 49 |
| `rozmowa.42.16` | Dzięki, Wojtek. Ja mieszkam na Targówku. | Iga | 27 | ironiczny | 40 |
| `rozmowa.45.01` | Widzisz tamten hotel? Ten wysoki, stary? | Dawid | 28 | przejęty, zakłopotany | 40 |
| `rozmowa.45.02` | Dawid, jak to jest zaproszenie, to za wcześnie. | Julka | 27 | zaczepny | 47 |
| `rozmowa.45.03` | Co? Nie! Boże. Chodzi mi o historię. | Dawid | 28 | przejęty, zakłopotany | 36 |
| `rozmowa.45.04` | Aha. Szkoda. | Julka | 27 | zaczepny | 12 |
| `rozmowa.45.05` | …Dobra, zgubiłem wątek.<br>czytaj: Dobra, zgubiłem wątek. | Dawid | 28 | przejęty, zakłopotany | 22 |
| `rozmowa.45.06` | Hotel. | Julka | 27 | zaczepny | 6 |
| `rozmowa.45.07` | No. Prudential. Przed wojną najwyższy w Warszawie. I w Powstaniu Niemcy przyjebali w niego pociskiem, dwie tony. Dwie tony, rozumiesz? Jak samochód. | Dawid | 28 | przejęty, zakłopotany | 148 |
| `rozmowa.45.07.czysta` | No. Prudential. Przed wojną najwyższy w Warszawie. I w Powstaniu Niemcy przywalili w niego pociskiem, dwie tony. Dwie tony, rozumiesz? Jak samochód. | Dawid | 28 | przejęty, zakłopotany | 148 |
| `rozmowa.45.08` | I stoi? | Julka | 27 | zaczepny | 7 |
| `rozmowa.45.09` | Stoi! Sam szkielet został, ale się nie przewrócił. A na Kopernika jeden gość siedział na dachu z aparatem i to złapał. Dokładnie moment uderzenia. | Dawid | 28 | przejęty, zakłopotany | 146 |
| `rozmowa.45.10` | Czekaj, to jest to zdjęcie z tym wielkim dymem? | Julka | 27 | zaczepny | 47 |
| `rozmowa.45.11` | To jest to zdjęcie. | Dawid | 28 | przejęty, zakłopotany | 19 |
| `rozmowa.45.12` | Ja je miałam w podręczniku. Myślałam, że to gdzieś… nie wiem, dalej. | Julka | 27 | zaczepny | 68 |
| `rozmowa.45.13` | No właśnie. A to jest dwa przystanki od kebaba. | Dawid | 28 | przejęty, zakłopotany | 47 |
| `rozmowa.45.14` | Dobra, to było lepsze niż twój opis na Cinderze. | Julka | 27 | zaczepny | 48 |
| `rozmowa.45.15` | Co było nie tak z moim opisem? | Dawid | 28 | przejęty, zakłopotany | 30 |
| `rozmowa.45.16` | „Lubię podróże i śmiech.” Kurwa, Dawid. | Julka | 27 | zaczepny | 39 |
| `rozmowa.45.16.czysta` | „Lubię podróże i śmiech.” No błagam, Dawid. | Julka | 27 | zaczepny | 43 |
| `rozmowa.46.01` | Gdzie jedziemy? | Taksówkarz | 58 | gawędziarski | 15 |
| `rozmowa.46.02` | Solidarności, przy tym kościele, co wystaje. | Pasażer | 32 | niedowierzający | 44 |
| `rozmowa.46.03` | On nie wystaje. On się odsunął. | Taksówkarz | 58 | gawędziarski | 31 |
| `rozmowa.46.04` | Ta, jasne. | Pasażer | 32 | niedowierzający | 10 |
| `rozmowa.46.05` | Bez jaj! W sześćdziesiątym drugim. Poszerzali ulicę, a on stał na drodze. To go na szyny, na rolki i dwadzieścia jeden metrów do tyłu. | Taksówkarz | 58 | gawędziarski | 134 |
| `rozmowa.46.06` | Cały kościół? | Pasażerka | 30 | rozbawiony | 13 |
| `rozmowa.46.07` | Cały. Prawie siedem tysięcy ton. W nocy, niby w tajemnicy. | Taksówkarz | 58 | gawędziarski | 58 |
| `rozmowa.46.08` | I nic nie pękło? | Pasażer | 32 | niedowierzający | 16 |
| `rozmowa.46.09` | Stoi, nie? Niecałe cztery godziny jechał. Jak dziś Wisłostradą w piątek. | Taksówkarz | 58 | gawędziarski | 72 |
| `rozmowa.46.10` | Weź sobie wyobraź, wracasz najebany do domu, a tu kościół jedzie. | Pasażerka | 30 | rozbawiony | 65 |
| `rozmowa.46.10.czysta` | Weź sobie wyobraź, wracasz nawalony do domu, a tu kościół jedzie. | Pasażerka | 30 | rozbawiony | 65 |
| `rozmowa.46.11` | Mój wujek! | Taksówkarz | 58 | gawędziarski | 10 |
| `rozmowa.46.12` | Co wujek? | Pasażer | 32 | niedowierzający | 9 |
| `rozmowa.46.13` | No wracał! Przyszedł do domu i mówi do ciotki: Halina, kościół się rusza. Wpierdol dostał taki, że trzy dni nie pił. | Taksówkarz | 58 | gawędziarski | 116 |
| `rozmowa.46.13.czysta` | No wracał! Przyszedł do domu i mówi do ciotki: Halina, kościół się rusza. Łomot dostał taki, że trzy dni nie pił. | Taksówkarz | 58 | gawędziarski | 113 |
| `rozmowa.46.14` | A rano? | Pasażerka | 30 | rozbawiony | 7 |
| `rozmowa.46.15` | A rano ciotka idzie na mszę i patrzy. No i co? Przepraszać musiała. Jedyny raz w życiu. | Taksówkarz | 58 | gawędziarski | 87 |
| `rozmowa.47.01` | Ty, a tę o kaczce znasz? | Seba | 31 | przejęty | 24 |
| `rozmowa.47.02` | Jakiej kaczce? | Grucha | 32 | flegmatyczny | 14 |
| `rozmowa.47.03` | Złotej. Pod zamkiem na Tamce, w piwnicy, jezioro. I pływa kaczka, co jest królewną. | Seba | 31 | przejęty | 83 |
| `rozmowa.47.04` | Co ty bierzesz? | Grucha | 32 | flegmatyczny | 15 |
| `rozmowa.47.05` | To legenda jest, debilu! Warszawska! I ona mówi: masz sto dukatów dziennie, przez trzy dni. Musisz wszystko przepierdolić, co do grosza. Ale tylko na siebie. | Seba | 31 | przejęty | 157 |
| `rozmowa.47.05.czysta` | To legenda jest, głąbie! Warszawska! I ona mówi: masz sto dukatów dziennie, przez trzy dni. Musisz wszystko przepuścić, co do grosza. Ale tylko na siebie. | Seba | 31 | przejęty | 154 |
| `rozmowa.47.06` | I to jest zadanie? To jest moje życie po wypłacie. | Grucha | 32 | flegmatyczny | 50 |
| `rozmowa.47.07` | Czekaj. Nie wolno ci się z nikim podzielić. | Seba | 31 | przejęty | 43 |
| `rozmowa.47.08` | I co, udało się któremuś? | Grucha | 32 | flegmatyczny | 25 |
| `rozmowa.47.09` | Żołnierz jeden, prawie. Ostatniego dnia, ostatni grosz mu został. I dał żebrakowi. | Seba | 31 | przejęty | 82 |
| `rozmowa.47.10` | No i dobrze zrobił. | Grucha | 32 | flegmatyczny | 19 |
| `rozmowa.47.11` | No i chuj, kaczka zniknęła, zamek zniknął. Wszystko. | Seba | 31 | przejęty | 52 |
| `rozmowa.47.11.czysta` | No i klops, kaczka zniknęła, zamek zniknął. Wszystko. | Seba | 31 | przejęty | 53 |
| `rozmowa.47.12` | Bo się podzielił? To jest pojebana kaczka. | Grucha | 32 | flegmatyczny | 42 |
| `rozmowa.47.12.czysta` | Bo się podzielił? To jest porąbana kaczka. | Grucha | 32 | flegmatyczny | 42 |
| `rozmowa.47.13` | No trochę jest. | Seba | 31 | przejęty | 15 |
| `rozmowa.47.14` | Masz jeszcze to piwo? | Grucha | 32 | flegmatyczny | 21 |
| `rozmowa.47.15` | Ostatnie. | Seba | 31 | przejęty | 9 |
| `rozmowa.47.16` | Dasz łyka? | Grucha | 32 | flegmatyczny | 10 |
| `rozmowa.47.17` | …Kaczka patrzy.<br>czytaj: Kaczka patrzy. | Seba | 31 | przejęty | 14 |
| `rozmowa.48.01` | Osiemnaście metrów. Trzy tysiące. Plus czynsz. Kurwa, plus czynsz! | Natalia | 28 | rozgoryczony | 66 |
| `rozmowa.48.01.czysta` | Osiemnaście metrów. Trzy tysiące. Plus czynsz. Rozumiesz? Plus czynsz! | Natalia | 28 | rozgoryczony | 70 |
| `rozmowa.48.02` | A okno ma? | Tomek | 30 | suchy | 10 |
| `rozmowa.48.03` | Ma. Na inne okno. | Natalia | 28 | rozgoryczony | 17 |
| `rozmowa.48.04` | To weźcie ten najwęższy dom, na Woli. | Gosia | 29 | pogodny | 37 |
| `rozmowa.48.05` | Jaki najwęższy dom? | Natalia | 28 | rozgoryczony | 19 |
| `rozmowa.48.06` | No między blokami, Chłodna róg Żelaznej. Dom Kereta. W najwęższym miejscu siedemdziesiąt dwa centymetry. | Gosia | 29 | pogodny | 104 |
| `rozmowa.48.07` | Ja mam więcej w pasie. | Tomek | 30 | suchy | 22 |
| `rozmowa.48.08` | Czternaście metrów całość. Łóżko na górze, po drabinie. I kibel z prysznicem w jednym. | Gosia | 29 | pogodny | 86 |
| `rozmowa.48.09` | I ktoś tam mieszka? | Natalia | 28 | rozgoryczony | 19 |
| `rozmowa.48.10` | Zrobili to dla pisarza, z Izraela. Jego mama była z Warszawy, przeżyła wojnę. To jest w ogóle miejsce, gdzie było getto. Zaraz obok szła kładka. | Gosia | 29 | pogodny | 144 |
| `rozmowa.48.11` | O. To już mi głupio, że się śmiałam. | Natalia | 28 | rozgoryczony | 36 |
| `rozmowa.48.12` | Nie no, on sam jest śmieszny. Zajebiste opowiadania pisze. | Gosia | 29 | pogodny | 58 |
| `rozmowa.48.12.czysta` | Nie no, on sam jest śmieszny. Świetne opowiadania pisze. | Gosia | 29 | pogodny | 56 |
| `rozmowa.48.13` | Czyli dom wielkości szafy i jest dziełem sztuki. | Tomek | 30 | suchy | 48 |
| `rozmowa.48.14` | A moja kawalerka wielkości szafy i jest „przytulna, dla singla”. | Natalia | 28 | rozgoryczony | 64 |
| `rozmowa.48.15` | Napisz do nich, że też jesteś artystką. | Tomek | 30 | suchy | 39 |
| `rozmowa.48.16` | Jestem. Żyję, kurwa, z warszawskiej pensji. | Natalia | 28 | rozgoryczony | 43 |
| `rozmowa.48.16.czysta` | Jestem. Żyję z warszawskiej pensji. | Natalia | 28 | rozgoryczony | 35 |
| `rozmowa.49.01` | Ty. Ten typ w czarnej kurtce. | Maks | 22 | konspiracyjny | 29 |
| `rozmowa.49.02` | No? | Filip | 22 | coraz bardziej przestraszony | 3 |
| `rozmowa.49.03` | Trzeci raz nas mija. | Maks | 22 | konspiracyjny | 20 |
| `rozmowa.49.04` | Bo jest zima i wszyscy mają czarne kurtki. | Filip | 22 | coraz bardziej przestraszony | 42 |
| `rozmowa.49.05` | Ale on idzie tak samo. Identycznie, kurwa. Patrz na rękę. | Maks | 22 | konspiracyjny | 57 |
| `rozmowa.49.05.czysta` | Ale on idzie tak samo. Identycznie, mówię ci. Patrz na rękę. | Maks | 22 | konspiracyjny | 60 |
| `rozmowa.49.06` | …O chuj.<br>czytaj: O chuj. | Filip | 22 | coraz bardziej przestraszony | 7 |
| `rozmowa.49.06.czysta` | …O kurde.<br>czytaj: O kurde. | Filip | 22 | coraz bardziej przestraszony | 8 |
| `rozmowa.49.07` | I ten na desce. Wczoraj skoczył ze schodów. Z sześciu metrów. I pojechał dalej. | Maks | 22 | konspiracyjny | 79 |
| `rozmowa.49.08` | Z sześciu? | Filip | 22 | coraz bardziej przestraszony | 10 |
| `rozmowa.49.09` | No. A z sześciu i dziesięciu centymetrów się wyjebał. Jakby ktoś granicę ustawił. | Maks | 22 | konspiracyjny | 81 |
| `rozmowa.49.09.czysta` | No. A z sześciu i dziesięciu centymetrów się wywalił. Jakby ktoś granicę ustawił. | Maks | 22 | konspiracyjny | 81 |
| `rozmowa.49.10` | Stary, przerażasz mnie. | Filip | 22 | coraz bardziej przestraszony | 23 |
| `rozmowa.49.11` | A pamiętasz, żeby coś było za Wisłą? | Maks | 22 | konspiracyjny | 36 |
| `rozmowa.49.12` | Praga jest za Wisłą. | Filip | 22 | coraz bardziej przestraszony | 20 |
| `rozmowa.49.13` | Ale byłeś tam? Tak naprawdę? | Maks | 22 | konspiracyjny | 28 |
| `rozmowa.49.14` | No właśnie. | Maks | 22 | konspiracyjny | 11 |
| `rozmowa.49.15` | Dobra, koniec. Idziemy do Lessiego. Kebab jest prawdziwy. | Filip | 22 | coraz bardziej przestraszony | 57 |
| `rozmowa.49.16` | Na pewno? Zawsze smakuje dokładnie tak samo. | Maks | 22 | konspiracyjny | 44 |
| `rozmowa.50.01` | Te kurwy z PeŁo znowu Polskę Niemcom sprzedają! | Dziadek | 76 | wykrzykujący, zacietrzewiony | 47 |
| `rozmowa.50.01.czysta` | Te łobuzy z PeŁo znowu Polskę Niemcom sprzedają! | Dziadek | 76 | wykrzykujący, zacietrzewiony | 48 |
| `rozmowa.50.02` | Dzień dobry. | Student | 22 | spokojny, ironiczny | 12 |
| `rozmowa.50.03` | Jaki dobry?! Sprzedali! Wszystko sprzedali! | Dziadek | 76 | wykrzykujący, zacietrzewiony | 43 |
| `rozmowa.50.04` | Panie, ciszej, ludzie idą. | Pani z siatką | 60 | zmęczony, trzeźwy | 26 |
| `rozmowa.50.05` | A niech idą! Do Berlina niech idą! | Dziadek | 76 | wykrzykujący, zacietrzewiony | 34 |
| `rozmowa.50.06` | A za ile poszła? | Student | 22 | spokojny, ironiczny | 16 |
| `rozmowa.50.07` | Kto? | Dziadek | 76 | wykrzykujący, zacietrzewiony | 4 |
| `rozmowa.50.08` | No, Polska. | Student | 22 | spokojny, ironiczny | 11 |
| `rozmowa.50.09` | Za bezcen, gówniarzu! | Dziadek | 76 | wykrzykujący, zacietrzewiony | 21 |
| `rozmowa.50.09.czysta` | Za bezcen, smarkaczu! | Dziadek | 76 | wykrzykujący, zacietrzewiony | 21 |
| `rozmowa.50.10` | A PiSk to niby święci? | Pani z siatką | 60 | zmęczony, trzeźwy | 22 |
| `rozmowa.50.11` | PiSk przynajmniej kradł po polsku! | Dziadek | 76 | wykrzykujący, zacietrzewiony | 34 |
| `rozmowa.50.12` | Proszę pana, a ta reklamówka to nie z niemieckiego marketu? | Student | 22 | spokojny, ironiczny | 59 |
| `rozmowa.50.13` | …Promocja była. Na masło.<br>czytaj: Promocja była. Na masło. | Dziadek | 76 | wykrzykujący, zacietrzewiony | 24 |
| `rozmowa.50.14` | Po ile? | Pani z siatką | 60 | zmęczony, trzeźwy | 7 |
| `rozmowa.50.15` | Trzy dziewięćdziesiąt dziewięć. | Dziadek | 76 | wykrzykujący, zacietrzewiony | 31 |
| `rozmowa.50.16` | O kurwa. Gdzie?! | Pani z siatką | 60 | zmęczony, trzeźwy | 16 |
| `rozmowa.50.16.czysta` | O matko. Gdzie?! | Pani z siatką | 60 | zmęczony, trzeźwy | 16 |
| `rozmowa.51.01` | Drzagowski musi wygrać. Musi i koniec. | Martyna | 45 | przejęty | 38 |
| `rozmowa.51.02` | Który raz już musi? | Leszek | 52 | suchy | 19 |
| `rozmowa.51.03` | No, znowu. | Martyna | 45 | przejęty | 10 |
| `rozmowa.51.04` | Przecież on już jest prezydentem. | Grażyna | 50 | kpiący | 33 |
| `rozmowa.51.05` | Warszawy! A ma być Polski! | Martyna | 45 | przejęty | 26 |
| `rozmowa.51.06` | Ostatnio też wygrał. Na dwie godziny. | Leszek | 52 | suchy | 37 |
| `rozmowa.51.07` | Nie przypominaj mi. Ja już, kurwa, szampana otworzyłam. | Martyna | 45 | przejęty | 55 |
| `rozmowa.51.07.czysta` | Nie przypominaj mi. Ja już szampana otworzyłam. | Martyna | 45 | przejęty | 47 |
| `rozmowa.51.08` | I co z nim zrobiłaś? | Grażyna | 50 | kpiący | 20 |
| `rozmowa.51.09` | Wypiłam. Pół ze szczęścia, pół z rozpaczy. | Martyna | 45 | przejęty | 42 |
| `rozmowa.51.10` | A mój szwagier odwrotnie. O dziewiątej płakał, a w nocy tańczył na stole. | Leszek | 52 | suchy | 73 |
| `rozmowa.51.11` | I jak wy razem święta robicie? | Grażyna | 50 | kpiący | 30 |
| `rozmowa.51.12` | Osobno. | Leszek | 52 | suchy | 7 |
| `rozmowa.51.13` | Teraz wygra. Do trzech razy sztuka. | Martyna | 45 | przejęty | 35 |
| `rozmowa.51.14` | Ja na niego zagłosuję, jak ten autobus przyjedzie o czasie. | Grażyna | 50 | kpiący | 59 |
| `rozmowa.51.15` | No to chłop ma przejebane. | Leszek | 52 | suchy | 26 |
| `rozmowa.51.15.czysta` | No to chłop ma przechlapane. | Leszek | 52 | suchy | 28 |
| `rozmowa.52.01` | Zasady są takie. Nie gadamy o polityce, o księdzu i o tym, czemu nie mam dzieci. | Ewa | 34 | zorganizowany | 80 |
| `rozmowa.52.02` | To o czym, kurwa? | Piotrek | 30 | zrezygnowany | 17 |
| `rozmowa.52.02.czysta` | To o czym niby? | Piotrek | 30 | zrezygnowany | 15 |
| `rozmowa.52.03` | O karpiu. | Ewa | 34 | zorganizowany | 9 |
| `rozmowa.52.04` | O karpia pokłóciliśmy się rok temu. | Piotrek | 30 | zrezygnowany | 35 |
| `rozmowa.52.05` | Bo go wypuściłeś do Wisły! | Ewa | 34 | zorganizowany | 26 |
| `rozmowa.52.06` | Patrzył na mnie! | Piotrek | 30 | zrezygnowany | 16 |
| `rozmowa.52.07` | Dobra. Wujek Zenek zaczyna o PeŁo, a ty mówisz: „podaj barszcz”. | Ewa | 34 | zorganizowany | 64 |
| `rozmowa.52.08` | A jak ciocia zacznie o PiSku? | Piotrek | 30 | zrezygnowany | 29 |
| `rozmowa.52.09` | „Podaj uszka.” | Ewa | 34 | zorganizowany | 14 |
| `rozmowa.52.10` | A jak zaczną oboje naraz? | Piotrek | 30 | zrezygnowany | 25 |
| `rozmowa.52.11` | To wychodzimy na pasterkę. | Ewa | 34 | zorganizowany | 26 |
| `rozmowa.52.12` | O osiemnastej? | Piotrek | 30 | zrezygnowany | 14 |
| `rozmowa.52.13` | Będziemy pierwsi. | Ewa | 34 | zorganizowany | 17 |
| `rozmowa.52.14` | A jak zapytają, czy ja dalej z Kamilem? | Piotrek | 30 | zrezygnowany | 39 |
| `rozmowa.52.15` | To mówisz, że tak. I niech się udławią. | Ewa | 34 | zorganizowany | 39 |
| `rozmowa.52.16` | Babcia wczoraj dzwoniła. Pytała, czy Kamil lubi makowiec. | Piotrek | 30 | zrezygnowany | 57 |
| `rozmowa.52.17` | Serio? …Kurwa, zaraz się popłaczę. | Ewa | 34 | zorganizowany | 34 |
| `rozmowa.52.17.czysta` | Serio? …Kurde, zaraz się popłaczę. | Ewa | 34 | zorganizowany | 34 |
| `rozmowa.53.01` | Jak jedziesz, baranie?! | Kierowca | 48 | wściekły | 23 |
| `rozmowa.53.02` | Ścieżką jadę! To jest ścieżka! | Rowerzysta | 33 | oburzony | 30 |
| `rozmowa.53.03` | A to jest mój skręt! | Kierowca | 48 | wściekły | 20 |
| `rozmowa.53.04` | Twój? Kupiłeś go?! | Rowerzysta | 33 | oburzony | 18 |
| `rozmowa.53.05` | Panowie, ja mam zielone. | Piesza | 40 | stanowczy | 24 |
| `rozmowa.53.06` | Chwila, kurwa! | Kierowca | 48 | wściekły | 14 |
| `rozmowa.53.06.czysta` | Chwila, no! | Kierowca | 48 | wściekły | 11 |
| `rozmowa.53.07` | Jaka chwila? Zielone mam! | Piesza | 40 | stanowczy | 25 |
| `rozmowa.53.08` | Bo oni jeżdżą jak święte krowy! | Kierowca | 48 | wściekły | 31 |
| `rozmowa.53.09` | A ty stoisz na pasach, geniuszu! | Rowerzysta | 33 | oburzony | 32 |
| `rozmowa.53.10` | Sorry, sorry, sorry, przepraszam! | Chłopak na hulajnodze | 17 | zdyszany | 33 |
| `rozmowa.53.11` | …Widziałeś to?<br>czytaj: Widziałeś to? | Kierowca | 48 | wściekły | 13 |
| `rozmowa.53.12` | Widziałem. We dwóch na jednej. Z pizzą. | Rowerzysta | 33 | oburzony | 39 |
| `rozmowa.53.13` | Ja pierdolę, co za debile. | Kierowca | 48 | wściekły | 26 |
| `rozmowa.53.13.czysta` | No nie wierzę, co za debile. | Kierowca | 48 | wściekły | 28 |
| `rozmowa.53.14` | No debile. | Rowerzysta | 33 | oburzony | 10 |
| `rozmowa.53.15` | Dobra, jedź pan. | Kierowca | 48 | wściekły | 16 |
| `rozmowa.53.16` | Nie, nie, pan pierwszy. | Rowerzysta | 33 | oburzony | 23 |
| `rozmowa.53.17` | Ja, kurwa, idę pierwsza! | Piesza | 40 | stanowczy | 24 |
| `rozmowa.53.17.czysta` | Ja idę pierwsza! | Piesza | 40 | stanowczy | 16 |
| `rozmowa.54.01` | Ja to jestem warszawiak. Z dziada pradziada. | Krystian | 31 | dumny | 44 |
| `rozmowa.54.02` | Krystian, ty jesteś z Radomia. | Aneta | 30 | kpiący | 30 |
| `rozmowa.54.03` | Dziadek był z Warszawy! | Krystian | 31 | dumny | 23 |
| `rozmowa.54.04` | Dziadek był w Warszawie. Raz. W wojsku. | Aneta | 30 | kpiący | 39 |
| `rozmowa.54.05` | A ty skąd, Aneta? | Olek | 31 | spokojny | 17 |
| `rozmowa.54.06` | Siedlce. I się, kurwa, nie wstydzę. | Aneta | 30 | kpiący | 35 |
| `rozmowa.54.06.czysta` | Siedlce. I się nie wstydzę. | Aneta | 30 | kpiący | 27 |
| `rozmowa.54.07` | A ja z Ursynowa. | Olek | 31 | spokojny | 16 |
| `rozmowa.54.08` | Ursynów się nie liczy, tam pola były. | Krystian | 31 | dumny | 37 |
| `rozmowa.54.09` | Stary, ja mam trzy minuty do metra. | Olek | 31 | spokojny | 35 |
| `rozmowa.54.10` | Co niedzielę wraca z torbą słoików i mówi „u nas na Mokotowie”. | Aneta | 30 | kpiący | 63 |
| `rozmowa.54.11` | Bo mieszkam na Mokotowie! | Krystian | 31 | dumny | 25 |
| `rozmowa.54.12` | W pokoju bez okna. Z trzema informatykami. | Aneta | 30 | kpiący | 42 |
| `rozmowa.54.13` | A co dziś przywiozłeś? | Olek | 31 | spokojny | 22 |
| `rozmowa.54.14` | …Gołąbki. Od mamy.<br>czytaj: Gołąbki. Od mamy. | Krystian | 31 | dumny | 17 |
| `rozmowa.54.15` | To przestań pierdolić i dawaj gołąbki. | Olek | 31 | spokojny | 38 |
| `rozmowa.54.15.czysta` | To przestań chrzanić i dawaj gołąbki. | Olek | 31 | spokojny | 37 |
| `rozmowa.55.01` | Kierowniku, nie będę ściemniał. Na piwo zbieram. | Waldek | 57 | szczery, pogodny | 48 |
| `rozmowa.55.02` | Szanuję. Ale nie mam gotówki. | Łukasz | 33 | niepewny | 29 |
| `rozmowa.55.03` | Przelew na telefon przyjmuję. | Waldek | 57 | szczery, pogodny | 29 |
| `rozmowa.55.04` | Serio? | Łukasz | 33 | niepewny | 6 |
| `rozmowa.55.05` | Panie, dwudziesty pierwszy wiek! Nikt już, kurwa, drobnych nie nosi. Trzeba się dostosować. | Waldek | 57 | szczery, pogodny | 91 |
| `rozmowa.55.05.czysta` | Panie, dwudziesty pierwszy wiek! Nikt już drobnych nie nosi. Trzeba się dostosować. | Waldek | 57 | szczery, pogodny | 83 |
| `rozmowa.55.06` | A może panu bułkę kupię? | Magda | 31 | życzliwy | 24 |
| `rozmowa.55.07` | Pani, ja dziś trzy bułki dostałem. Chce pani jedną? | Waldek | 57 | szczery, pogodny | 51 |
| `rozmowa.55.08` | …A z czym?<br>czytaj: A z czym? | Magda | 31 | życzliwy | 9 |
| `rozmowa.55.09` | Z serem. I jedna z tym, no, z hummusem. Tego nie ruszam. | Waldek | 57 | szczery, pogodny | 56 |
| `rozmowa.55.10` | Tę z hummusem bym wzięła. | Magda | 31 | życzliwy | 25 |
| `rozmowa.55.11` | Magda, ty właśnie bierzesz jedzenie od bezdomnego. | Łukasz | 33 | niepewny | 50 |
| `rozmowa.55.12` | Jakiego, kurwa, bezdomnego? Ja na Pradze mieszkam! | Waldek | 57 | szczery, pogodny | 50 |
| `rozmowa.55.12.czysta` | Jakiego bezdomnego? Ja na Pradze mieszkam! | Waldek | 57 | szczery, pogodny | 42 |
| `rozmowa.55.13` | To czemu pan zbiera? | Łukasz | 33 | niepewny | 20 |
| `rozmowa.55.14` | Bo mi żona na piwo nie daje! | Waldek | 57 | szczery, pogodny | 28 |
| `rozmowa.56.01` | Nie odwracaj się. Norbert stoi przy bankomacie. | Patrycja | 26 | szeptany, podekscytowany | 47 |
| `rozmowa.56.02` | Gdzie? | Sandra | 26 | spanikowany, udający spokój | 6 |
| `rozmowa.56.03` | Mówiłam, nie odwracaj się, kurwa! | Patrycja | 26 | szeptany, podekscytowany | 33 |
| `rozmowa.56.03.czysta` | Mówiłam, nie odwracaj się! | Patrycja | 26 | szeptany, podekscytowany | 26 |
| `rozmowa.56.04` | Z kim jest? | Sandra | 26 | spanikowany, udający spokój | 11 |
| `rozmowa.56.05` | Z jakąś w beżowym płaszczu. | Patrycja | 26 | szeptany, podekscytowany | 27 |
| `rozmowa.56.06` | Ładna? | Sandra | 26 | spanikowany, udający spokój | 6 |
| `rozmowa.56.07` | …Nie.<br>czytaj: Nie. | Patrycja | 26 | szeptany, podekscytowany | 4 |
| `rozmowa.56.08` | Pati. | Sandra | 26 | spanikowany, udający spokój | 5 |
| `rozmowa.56.09` | No ładna, no. Przykro mi. | Patrycja | 26 | szeptany, podekscytowany | 25 |
| `rozmowa.56.10` | Czekaj. On ma moją czapkę. On ma, kurwa, moją czapkę! | Sandra | 26 | spanikowany, udający spokój | 53 |
| `rozmowa.56.10.czysta` | Czekaj. On ma moją czapkę. On ma moją czapkę! | Sandra | 26 | spanikowany, udający spokój | 45 |
| `rozmowa.56.11` | Mam iść i mu ją zdjąć? | Patrycja | 26 | szeptany, podekscytowany | 22 |
| `rozmowa.56.12` | Nie. Jestem ponad to. | Sandra | 26 | spanikowany, udający spokój | 21 |
| `rozmowa.56.13` | Idzie tu. | Patrycja | 26 | szeptany, podekscytowany | 9 |
| `rozmowa.56.14` | O Boże. Jak wyglądam? | Sandra | 26 | spanikowany, udający spokój | 21 |
| `rozmowa.56.15` | Masz sos na brodzie. Od Lessiego. | Patrycja | 26 | szeptany, podekscytowany | 33 |
| `rozmowa.56.16` | No i chuj. …Norbert! Hej! Jak miło! Oddawaj czapkę. | Sandra | 26 | spanikowany, udający spokój | 51 |
| `rozmowa.56.16.czysta` | No i trudno. …Norbert! Hej! Jak miło! Oddawaj czapkę. | Sandra | 26 | spanikowany, udający spokój | 53 |
| `rozmowa.57.01` | Бля, ну майже!<br>Kurwa, no prawie! | Назар | 19 | uparty, zadyszany | 14 |
| `rozmowa.57.01.czysta` | Блін, ну майже!<br>Kurde, no prawie! | Назар | 19 | uparty, zadyszany | 15 |
| `rozmowa.57.02` | Ти це «майже» вже третій тиждень кажеш.<br>Od trzech tygodni mówisz to „prawie”. | Соня | 19 | ironiczny | 39 |
| `rozmowa.57.03` | Бо дошка крива!<br>Bo deska jest krzywa! | Назар | 19 | uparty, zadyszany | 15 |
| `rozmowa.57.04` | Дошка крива? Це ти кривий, бро.<br>Deska krzywa? To ty jesteś krzywy, bro. | Тьома | 20 | żartobliwy | 31 |
| `rozmowa.57.05` | Ногу далі став. І не дивися на тих дівчат.<br>Dalej stawiaj nogę. I nie patrz na te dziewczyny. | Соня | 19 | ironiczny | 42 |
| `rozmowa.57.06` | Я не дивлюся!<br>Nie patrzę! | Назар | 19 | uparty, zadyszany | 13 |
| `rozmowa.57.07` | Дивишся. Ти вже двічі через них наїбнувся.<br>Patrzysz. Już dwa razy się przez nie wyjebałeś. | Тьома | 20 | żartobliwy | 42 |
| `rozmowa.57.07.czysta` | Дивишся. Ти вже двічі через них гепнувся.<br>Patrzysz. Już dwa razy się przez nie wywaliłeś. | Тьома | 20 | żartobliwy | 41 |
| `rozmowa.57.08` | Знімай давай. Зараз буде.<br>Nagrywaj. Zaraz będzie. | Назар | 19 | uparty, zadyszany | 25 |
| `rozmowa.57.09` | У мене чотири відсотки.<br>Mam cztery procent baterii. | Соня | 19 | ironiczny | 23 |
| `rozmowa.57.10` | Вистачить!<br>Wystarczy! | Назар | 19 | uparty, zadyszany | 10 |
| `rozmowa.57.11` | На твій кікфліп? Тут павербанк треба.<br>Na twojego kickflipa? Tu trzeba powerbanku. | Соня | 19 | ironiczny | 37 |
| `rozmowa.57.12` | О-о-о! Поїхав, поїхав!<br>Ooo! Pojechał, pojechał! | Тьома | 20 | żartobliwy | 22 |
| `rozmowa.57.13` | Є-е-е! Бачили?! Бачили, бля?!<br>Jeeest! Widzieliście?! Widzieliście, kurwa?! | Назар | 19 | uparty, zadyszany | 29 |
| `rozmowa.57.13.czysta` | Є-е-е! Бачили?! Ви це бачили?!<br>Jeeest! Widzieliście?! Widzieliście to?! | Назар | 19 | uparty, zadyszany | 30 |
| `rozmowa.57.14` | …Телефон сів.<br>czytaj: Телефон сів.<br>…Telefon padł. | Соня | 19 | ironiczny | 12 |
| `rozmowa.57.15` | Та ну нахуй!<br>No nie pierdol! | Назар | 19 | uparty, zadyszany | 12 |
| `rozmowa.57.15.czysta` | Та ну ні!<br>No nie! | Назар | 19 | uparty, zadyszany | 9 |
| `rozmowa.58.01` | Народ, я вчора диван купив. За тридцять злотих!<br>Ludzie, kupiłem wczoraj kanapę. Za trzydzieści złotych! | Даня | 20 | przejęty | 47 |
| `rozmowa.58.02` | Який диван за тридцять злотих?<br>Jaka kanapa za trzydzieści złotych? | Ліза | 20 | rozbawiony | 30 |
| `rozmowa.58.03` | Там було написано: «dywan, stan dobry».<br>Tam było napisane: „dywan, stan dobry”. | Даня | 20 | przejęty | 39 |
| `rozmowa.58.04` | Даню… «Dywan» польською — це килим.<br>Dania… „Dywan” po polsku to nie kanapa. | Марк | 21 | spokojny, ciepły | 35 |
| `rozmowa.58.05` | Та я вже, бля, зрозумів! Я з візком приїхав!<br>No już, kurwa, zrozumiałem! Przyjechałem z wózkiem! | Даня | 20 | przejęty | 44 |
| `rozmowa.58.05.czysta` | Та я вже, блін, зрозумів! Я з візком приїхав!<br>No już, kurde, zrozumiałem! Przyjechałem z wózkiem! | Даня | 20 | przejęty | 45 |
| `rozmowa.58.06` | І що ти зробив?<br>I co zrobiłeś? | Ліза | 20 | rozbawiony | 15 |
| `rozmowa.58.07` | Забрав. Незручно ж було.<br>Wziąłem. Głupio mi było. | Даня | 20 | przejęty | 24 |
| `rozmowa.58.08` | Тобто ти спиш на килимі?<br>Czyli śpisz na dywanie? | Марк | 21 | spokojny, ciepły | 24 |
| `rozmowa.58.09` | Він м’який, до речі.<br>Miękki jest, tak w ogóle. | Даня | 20 | przejęty | 20 |
| `rozmowa.58.10` | Я не можу, я зараз здохну.<br>Nie mogę, zaraz zdechnę. | Ліза | 20 | rozbawiony | 26 |
| `rozmowa.58.11` | А я бабусі сказав, що тут на обід дають «owoce». Вона тепер думає, що нас годують капустою.<br>A ja powiedziałem babci, że tu na obiad dają owoce. Teraz myśli, że karmią nas kapustą. | Марк | 21 | spokojny, ciepły | 91 |
| `rozmowa.58.12` | А як вона взагалі?<br>A jak ona się w ogóle ma? | Даня | 20 | przejęty | 18 |
| `rozmowa.58.13` | Нормально. Питає, коли приїду.<br>W porządku. Pyta, kiedy przyjadę. | Марк | 21 | spokojny, ciepły | 30 |
| `rozmowa.58.14` | А ти що?<br>A ty co? | Ліза | 20 | rozbawiony | 8 |
| `rozmowa.58.15` | Кажу, що скоро. …Добре, погнали кататися.<br>Mówię, że niedługo. …Dobra, jedziemy pojeździć. | Марк | 21 | spokojny, ciepły | 41 |
| `rozmowa.58.16` | Хто останній, той купує кебаб!<br>Kto ostatni, ten stawia kebaba! | Даня | 20 | przejęty | 30 |
| `rozmowa.59.01` | Dobra, kto mi jeszcze nie oddał za pizzę? | Kuba | 22 | student, zapłacił za wszystkich | 41 |
| `rozmowa.59.02` | Ja oddałam. | Ola | 21 | studentka, wykręca się | 11 |
| `rozmowa.59.03` | Oddałaś dwanaście złotych. | Kuba | 22 | student, zapłacił za wszystkich | 26 |
| `rozmowa.59.04` | Bo zjadłam jeden kawałek! | Ola | 21 | studentka, wykręca się | 25 |
| `rozmowa.59.05` | Zjadłaś cztery. Liczyłem, bo mi, kurwa, nie starczyło. | Bartek | 22 | student, liczy kawałki | 54 |
| `rozmowa.59.05.czysta` | Zjadłaś cztery. Liczyłem, bo dla mnie nie starczyło. | Bartek | 22 | student, liczy kawałki | 52 |
| `rozmowa.59.06` | Ty liczysz ludziom kawałki? Jesteś chory. | Ola | 21 | studentka, wykręca się | 41 |
| `rozmowa.59.07` | Bartek, a ty mi oddałeś? | Kuba | 22 | student, zapłacił za wszystkich | 24 |
| `rozmowa.59.08` | …Patrzcie, jaki fajny pies.<br>czytaj: Patrzcie, jaki fajny pies. | Bartek | 22 | student, liczy kawałki | 26 |
| `rozmowa.59.09` | Nie ma żadnego psa, Bartek. | Ola | 21 | studentka, wykręca się | 27 |
| `rozmowa.59.10` | Czyli zapłaciłem za wszystkich. Znowu. Zajebiście. | Kuba | 22 | student, zapłacił za wszystkich | 50 |
| `rozmowa.59.10.czysta` | Czyli zapłaciłem za wszystkich. Znowu. No świetnie. | Kuba | 22 | student, zapłacił za wszystkich | 51 |
| `rozmowa.59.11` | Ale za to jak cię lubimy! | Bartek | 22 | student, liczy kawałki | 25 |
| `rozmowa.60.01` | Widzieliście maila od nowego? | Magda | 33 | pracownica biura, wróciła do palenia | 29 |
| `rozmowa.60.02` | Którego? Wysłał dziś jedenaście. | Paweł | 40 | pracownik biura, suchy żart | 32 |
| `rozmowa.60.03` | Ten, że mamy być „jedną rodziną”. | Magda | 33 | pracownica biura, wróciła do palenia | 33 |
| `rozmowa.60.04` | O, to premii nie będzie. | Iwona | 58 | starsza pracownica biura, chory kręgosłup | 24 |
| `rozmowa.60.05` | W mojej rodzinie też nikt nikomu nie płaci. | Paweł | 40 | pracownik biura, suchy żart | 43 |
| `rozmowa.60.06` | I w piątek integracja. Kajaki. | Magda | 33 | pracownica biura, wróciła do palenia | 30 |
| `rozmowa.60.07` | Ja mam pięćdziesiąt osiem lat i chory kręgosłup. Jakie, kurwa, kajaki? | Iwona | 58 | starsza pracownica biura, chory kręgosłup | 70 |
| `rozmowa.60.07.czysta` | Ja mam pięćdziesiąt osiem lat i chory kręgosłup. Jakie znowu kajaki? | Iwona | 58 | starsza pracownica biura, chory kręgosłup | 68 |
| `rozmowa.60.08` | Powiedz mu to. | Paweł | 40 | pracownik biura, suchy żart | 14 |
| `rozmowa.60.09` | Powiedziałam. Zapytał, czy wolę ściankę wspinaczkową. | Iwona | 58 | starsza pracownica biura, chory kręgosłup | 53 |
| `rozmowa.60.10` | Boże. Kto ma ogień? | Magda | 33 | pracownica biura, wróciła do palenia | 19 |
| `rozmowa.60.11` | Ty przecież rzuciłaś. | Paweł | 40 | pracownik biura, suchy żart | 21 |
| `rozmowa.60.12` | Rzuciłam przed tym mailem. | Magda | 33 | pracownica biura, wróciła do palenia | 26 |
| `rozmowa.61.01` | Mówiłam: zrób zdjęcie, gdzie parkujesz. | Mama | 42 | mama, wściekła | 39 |
| `rozmowa.61.02` | Pamiętam, gdzie zaparkowałem. Koło takiego szarego budynku. | Tata | 45 | tata, zgubił auto | 59 |
| `rozmowa.61.03` | Tato. Tu wszystko jest szare. | Córka | 14 | nastoletnia córka | 29 |
| `rozmowa.61.04` | Był tam jeszcze taki biały dostawczak. | Tata | 45 | tata, zgubił auto | 38 |
| `rozmowa.61.05` | Dostawczak! No to na pewno dalej stoi i na nas czeka. | Mama | 42 | mama, wściekła | 53 |
| `rozmowa.61.06` | Nie denerwuj mnie, Beata. | Tata | 45 | tata, zgubił auto | 25 |
| `rozmowa.61.07` | Ja cię denerwuję? Godzinę chodzimy! Nogi mi wchodzą w dupę! | Mama | 42 | mama, wściekła | 59 |
| `rozmowa.61.07.czysta` | Ja cię denerwuję? Godzinę chodzimy! Nóg już nie czuję! | Mama | 42 | mama, wściekła | 54 |
| `rozmowa.61.08` | A może nas odholowali? | Córka | 14 | nastoletnia córka | 22 |
| `rozmowa.61.09` | Nikt nas nie odholował. Zapłaciłem za parking. | Tata | 45 | tata, zgubił auto | 46 |
| `rozmowa.61.10` | Do której? | Mama | 42 | mama, wściekła | 10 |
| `rozmowa.61.11` | …Do szesnastej.<br>czytaj: Do szesnastej. | Tata | 45 | tata, zgubił auto | 14 |
| `rozmowa.61.12` | No to pięknie. | Córka | 14 | nastoletnia córka | 14 |
| `rozmowa.62.01` | Ten twój Drzagowski to nawet krawężnik otwiera z orkiestrą! | Zbyszek | 66 | starszy pan, za PiSkiem | 59 |
| `rozmowa.62.02` | A twoi z PiSku to by ten krawężnik najpierw poświęcili, a potem ukradli! | Heniek | 74 | starszy pan, za PeŁo | 72 |
| `rozmowa.62.03` | Przynajmniej nasi dawali ludziom! | Zbyszek | 66 | starszy pan, za PiSkiem | 33 |
| `rozmowa.62.04` | Szwagrom dawali! Szwagrom, Zbyszek! | Heniek | 74 | starszy pan, za PeŁo | 35 |
| `rozmowa.62.05` | A PeŁo to niby komu? Kolegom z zarządu! | Zbyszek | 66 | starszy pan, za PiSkiem | 39 |
| `rozmowa.62.06` | Chłopaki, wy się o to samo kłócicie od dwudziestu lat. | Lucyna | 68 | starsza pani, ma ich dość | 54 |
| `rozmowa.62.07` | Bo on dalej nic nie rozumie! | Heniek | 74 | starszy pan, za PeŁo | 28 |
| `rozmowa.62.08` | Bo ty masz łeb wyprany przez telewizor! | Zbyszek | 66 | starszy pan, za PiSkiem | 39 |
| `rozmowa.62.09` | A jedni i drudzy mają was w dupie. | Lucyna | 68 | starsza pani, ma ich dość | 34 |
| `rozmowa.62.09.czysta` | A jedni i drudzy mają was w nosie. | Lucyna | 68 | starsza pani, ma ich dość | 34 |
| `rozmowa.62.10` | …No, tu akurat ma rację.<br>czytaj: No, tu akurat ma rację. | Heniek | 74 | starszy pan, za PeŁo | 23 |
| `rozmowa.62.11` | Ma. Idziemy na to piwo? | Zbyszek | 66 | starszy pan, za PiSkiem | 23 |
| `rozmowa.62.12` | Idziemy. Ale ty stawiasz, złodzieju. | Heniek | 74 | starszy pan, za PeŁo | 36 |
| `rozmowa.63.01` | Odpisał. | Zuza | 24 | czeka na wiadomość | 8 |
| `rozmowa.63.02` | No i? Dawaj! | Kinga | 24 | przyjaciółka, ciekawska | 12 |
| `rozmowa.63.03` | „Ok”. | Zuza | 24 | czeka na wiadomość | 5 |
| `rozmowa.63.04` | Samo „ok”? Z kropką czy bez? | Kinga | 24 | przyjaciółka, ciekawska | 28 |
| `rozmowa.63.05` | Z kropką. | Zuza | 24 | czeka na wiadomość | 9 |
| `rozmowa.63.06` | O kurwa. Z kropką. | Nina | 26 | przyjaciółka, zabiera telefon | 18 |
| `rozmowa.63.06.czysta` | O nie. Z kropką. | Nina | 26 | przyjaciółka, zabiera telefon | 16 |
| `rozmowa.63.07` | A ja mu napisałam trzy ekrany. O uczuciach! | Zuza | 24 | czeka na wiadomość | 43 |
| `rozmowa.63.08` | Pokaż. …Zuza, tu jest przypis. | Kinga | 24 | przyjaciółka, ciekawska | 30 |
| `rozmowa.63.09` | Bo chciałam być precyzyjna! | Zuza | 24 | czeka na wiadomość | 27 |
| `rozmowa.63.10` | Dobra, telefon. Oddawaj. Nic już dzisiaj nie piszesz. | Nina | 26 | przyjaciółka, zabiera telefon | 53 |
| `rozmowa.63.11` | Czekaj, pisze coś! Pisze! | Zuza | 24 | czeka na wiadomość | 25 |
| `rozmowa.63.12` | I co? | Kinga | 24 | przyjaciółka, ciekawska | 5 |
| `rozmowa.63.13` | …Wysłał kciuk.<br>czytaj: Wysłał kciuk. | Zuza | 24 | czeka na wiadomość | 13 |
| `rozmowa.64.01` | Kto kładł te płytki w łazience? | Mirek | 54 | budowlaniec, szef | 31 |
| `rozmowa.64.02` | A co? | Seba | 31 | budowlaniec, kładł płytki | 5 |
| `rozmowa.64.03` | Położyłem kulkę na podłodze i sama wyszła z mieszkania. | Mirek | 54 | budowlaniec, szef | 55 |
| `rozmowa.64.04` | To spadek jest. Do odpływu. | Seba | 31 | budowlaniec, kładł płytki | 27 |
| `rozmowa.64.05` | Odpływ jest po drugiej stronie, kurwa! | Mirek | 54 | budowlaniec, szef | 38 |
| `rozmowa.64.05.czysta` | Odpływ jest po drugiej stronie, człowieku! | Mirek | 54 | budowlaniec, szef | 42 |
| `rozmowa.64.06` | Spokojnie. Dywanik się położy. | Wiesiek | 60 | budowlaniec, na wszystko ma radę | 30 |
| `rozmowa.64.07` | Na ścianie też? | Mirek | 54 | budowlaniec, szef | 15 |
| `rozmowa.64.08` | Na ścianie da się szafkę. | Seba | 31 | budowlaniec, kładł płytki | 25 |
| `rozmowa.64.09` | Klientka przychodzi o czwartej. | Mirek | 54 | budowlaniec, szef | 31 |
| `rozmowa.64.10` | To mówimy, że włoski styl. | Wiesiek | 60 | budowlaniec, na wszystko ma radę | 26 |
| `rozmowa.64.11` | Jak ta wieża. | Seba | 31 | budowlaniec, kładł płytki | 13 |
| `rozmowa.64.12` | Z kim ja, kurwa, robię. | Mirek | 54 | budowlaniec, szef | 23 |
| `rozmowa.64.12.czysta` | Z kim ja robię. | Mirek | 54 | budowlaniec, szef | 15 |
| `rozmowa.65.01` | Byliśmy oglądać tę kawalerkę. | Asia | 29 | z chłopakiem szuka mieszkania | 29 |
| `rozmowa.65.02` | Czternaście metrów. Trzy tysiące plus opłaty. | Tomek | 30 | chłopak Asi | 45 |
| `rozmowa.65.03` | Za czternaście metrów? Pojebało ich? | Gosia | 29 | koleżanka | 36 |
| `rozmowa.65.03.czysta` | Za czternaście metrów? Pogięło ich? | Gosia | 29 | koleżanka | 35 |
| `rozmowa.65.04` | Pan powiedział, że ma potencjał. | Asia | 29 | z chłopakiem szuka mieszkania | 32 |
| `rozmowa.65.05` | Prysznic jest w kuchni. | Tomek | 30 | chłopak Asi | 23 |
| `rozmowa.65.06` | Jak to w kuchni? | Gosia | 29 | koleżanka | 16 |
| `rozmowa.65.07` | No, myjesz się i mieszasz zupę. | Tomek | 30 | chłopak Asi | 31 |
| `rozmowa.65.08` | I jeszcze był casting. Dwanaście par. | Asia | 29 | z chłopakiem szuka mieszkania | 37 |
| `rozmowa.65.09` | I co, odpuściliście? | Gosia | 29 | koleżanka | 20 |
| `rozmowa.65.10` | …Wzięliśmy.<br>czytaj: Wzięliśmy. | Asia | 29 | z chłopakiem szuka mieszkania | 10 |
| `rozmowa.65.11` | Co?! | Gosia | 29 | koleżanka | 4 |
| `rozmowa.65.12` | Ma balkon! Znaczy, okno się otwiera. | Tomek | 30 | chłopak Asi | 36 |
| `rozmowa.66.01` | I jak tam w sanatorium, pani Krysiu? | Pani Hela | 73 | emerytka, dopytuje | 36 |
| `rozmowa.66.02` | Zabiegi do kitu. Ale tańce codziennie! | Pani Krysia | 71 | emerytka, wróciła z sanatorium | 38 |
| `rozmowa.66.03` | Z tym kolanem? | Pan Staszek | 75 | emeryt, zazdrosny | 14 |
| `rozmowa.66.04` | Kolano boli tylko w domu, przy zmywaniu. | Pani Krysia | 71 | emerytka, wróciła z sanatorium | 40 |
| `rozmowa.66.05` | A kawalerowie byli? | Pani Hela | 73 | emerytka, dopytuje | 19 |
| `rozmowa.66.06` | Jeden. Siedemdziesiąt dziewięć lat, własne zęby. | Pani Krysia | 71 | emerytka, wróciła z sanatorium | 48 |
| `rozmowa.66.07` | Też mi osiągnięcie. | Pan Staszek | 75 | emeryt, zazdrosny | 19 |
| `rozmowa.66.08` | A pan ma? | Pani Krysia | 71 | emerytka, wróciła z sanatorium | 9 |
| `rozmowa.66.09` | …Mam. W szklance.<br>czytaj: Mam. W szklance. | Pan Staszek | 75 | emeryt, zazdrosny | 16 |
| `rozmowa.66.10` | I co z nim? | Pani Hela | 73 | emerytka, dopytuje | 11 |
| `rozmowa.66.11` | A gówno. Okazało się, że żonaty. Żona była piętro niżej! | Pani Krysia | 71 | emerytka, wróciła z sanatorium | 56 |
| `rozmowa.66.11.czysta` | A nic. Okazało się, że żonaty. Żona była piętro niżej! | Pani Krysia | 71 | emerytka, wróciła z sanatorium | 54 |
| `rozmowa.67.01` | Dobra, według mapy Pałac Kultury powinien być gdzieś tutaj. | Grzesiek | 42 | tata z mapą | 59 |
| `rozmowa.67.02` | To zapytaj kogoś. | Renata | 40 | mama | 17 |
| `rozmowa.67.03` | Nie będę pytał. Mam mapę. | Grzesiek | 42 | tata z mapą | 25 |
| `rozmowa.67.04` | Tato… | Syn | 8 | mały syn | 5 |
| `rozmowa.67.05` | Czekaj, synek. Tata szuka. | Grzesiek | 42 | tata z mapą | 26 |
| `rozmowa.67.06` | Trzymasz ją do góry nogami. | Renata | 40 | mama | 27 |
| `rozmowa.67.07` | To mapa się obraca, nie ja! | Grzesiek | 42 | tata z mapą | 27 |
| `rozmowa.67.08` | Tato, a to duże to co? | Syn | 8 | mały syn | 22 |
| `rozmowa.67.09` | Gdzie? | Grzesiek | 42 | tata z mapą | 6 |
| `rozmowa.67.10` | No tam. Za tobą. | Syn | 8 | mały syn | 16 |
| `rozmowa.67.11` | …O kurwa, jaki wielki.<br>czytaj: O kurwa, jaki wielki. | Grzesiek | 42 | tata z mapą | 21 |
| `rozmowa.67.11.czysta` | …O cholera, jaki wielki.<br>czytaj: O cholera, jaki wielki. | Grzesiek | 42 | tata z mapą | 23 |
| `rozmowa.67.12` | Grzesiek! Przy dziecku! | Renata | 40 | mama | 23 |
| `rozmowa.68.01` | Stary, ja nie wejdę po tych schodach. | Damian | 23 | po treningu nóg, ledwo stoi | 37 |
| `rozmowa.68.02` | Mówiłem: nie rób trzeciej serii. | Oskar | 24 | kolega z siłowni | 32 |
| `rozmowa.68.03` | Bo ona patrzyła! | Damian | 23 | po treningu nóg, ledwo stoi | 16 |
| `rozmowa.68.04` | Ona czekała, aż zejdziesz z maszyny. | Oskar | 24 | kolega z siłowni | 36 |
| `rozmowa.68.05` | Serio? | Damian | 23 | po treningu nóg, ledwo stoi | 6 |
| `rozmowa.68.06` | Dwadzieścia minut, kurwa, czekała. | Oskar | 24 | kolega z siłowni | 34 |
| `rozmowa.68.06.czysta` | Dwadzieścia minut czekała, stary. | Oskar | 24 | kolega z siłowni | 33 |
| `rozmowa.68.07` | To czemu się uśmiechała? | Damian | 23 | po treningu nóg, ledwo stoi | 24 |
| `rozmowa.68.08` | Bo założyłeś spodenki tył na przód. | Oskar | 24 | kolega z siłowni | 35 |
| `rozmowa.68.09` | …Zmieniamy siłownię.<br>czytaj: Zmieniamy siłownię. | Damian | 23 | po treningu nóg, ledwo stoi | 19 |
| `rozmowa.68.10` | Zmieniamy. Ale windą. | Oskar | 24 | kolega z siłowni | 21 |
| `rozmowa.69.01` | Gdzie ta taksówka? | Łukasz | 27 | wraca z imprezy | 18 |
| `rozmowa.69.02` | Pisze, że za dwie minuty. | Patrycja | 26 | ma aplikację taksówek | 25 |
| `rozmowa.69.03` | Pół godziny temu też były dwie minuty. | Łukasz | 27 | wraca z imprezy | 38 |
| `rozmowa.69.04` | Ja nie czuję stóp. Oddam wam te szpilki. Za darmo. | Marta | 25 | w szpilkach | 50 |
| `rozmowa.69.05` | Ej, a gdzie jest Wojtek? | Łukasz | 27 | wraca z imprezy | 24 |
| `rozmowa.69.06` | Poszedł po kebaba. | Patrycja | 26 | ma aplikację taksówek | 18 |
| `rozmowa.69.07` | Kiedy? | Marta | 25 | w szpilkach | 6 |
| `rozmowa.69.08` | …W poprzednim lokalu.<br>czytaj: W poprzednim lokalu. | Patrycja | 26 | ma aplikację taksówek | 20 |
| `rozmowa.69.09` | Ja pierdolę, zostawiliśmy Wojtka. | Łukasz | 27 | wraca z imprezy | 33 |
| `rozmowa.69.09.czysta` | O matko, zostawiliśmy Wojtka. | Łukasz | 27 | wraca z imprezy | 29 |
| `rozmowa.69.10` | Dzwoni! Halo, Wojtek? Gdzie jesteś? | Marta | 25 | w szpilkach | 35 |
| `rozmowa.69.11` | I co mówi? | Patrycja | 26 | ma aplikację taksówek | 10 |
| `rozmowa.69.12` | Że siedzi w naszej taksówce. | Marta | 25 | w szpilkach | 28 |
| `rozmowa.70.01` | O, a co on taki okrągły? | Ewa | 44 | sąsiadka | 24 |
| `rozmowa.70.02` | Jest na diecie. | Jacek | 45 | właściciel psa | 15 |
| `rozmowa.70.03` | Od kiedy? | Ewa | 44 | sąsiadka | 9 |
| `rozmowa.70.04` | Od marca. Przytył trzy kilo. | Jacek | 45 | właściciel psa | 28 |
| `rozmowa.70.05` | To co on je? | Ewa | 44 | sąsiadka | 12 |
| `rozmowa.70.06` | Nic! Karmę specjalną. Osiemdziesiąt złotych za worek! | Jacek | 45 | właściciel psa | 53 |
| `rozmowa.70.07` | A teściowa dalej z wami mieszka? | Ewa | 44 | sąsiadka | 32 |
| `rozmowa.70.08` | No mieszka. A co? | Jacek | 45 | właściciel psa | 17 |
| `rozmowa.70.09` | Bo widziałam ją wczoraj na ławce. Dawała mu parówkę. | Ewa | 44 | sąsiadka | 52 |
| `rozmowa.70.10` | Jedną? | Jacek | 45 | właściciel psa | 6 |
| `rozmowa.70.11` | Całe opakowanie. | Ewa | 44 | sąsiadka | 16 |
| `rozmowa.70.12` | No kurwa mać, wiedziałem! | Jacek | 45 | właściciel psa | 25 |
| `rozmowa.70.12.czysta` | No ja nie mogę, wiedziałem! | Jacek | 45 | właściciel psa | 27 |
| `rozmowa.77.01` | To co jemy? | Ona | 25 | głodna dziewczyna | 11 |
| `rozmowa.77.02` | Obojętnie. | On | 25 | chłopak, któremu jest obojętnie | 10 |
| `rozmowa.77.03` | Sushi? | Ona | 25 | głodna dziewczyna | 6 |
| `rozmowa.77.04` | No, sushi nie. | On | 25 | chłopak, któremu jest obojętnie | 14 |
| `rozmowa.77.05` | Pizza? | Ona | 25 | głodna dziewczyna | 6 |
| `rozmowa.77.06` | Wczoraj była. | On | 25 | chłopak, któremu jest obojętnie | 13 |
| `rozmowa.77.07` | To mówisz, że obojętnie, czy, kurwa, nie obojętnie? | Ona | 25 | głodna dziewczyna | 51 |
| `rozmowa.77.07.czysta` | To mówisz, że obojętnie, czy jednak nie obojętnie? | Ona | 25 | głodna dziewczyna | 50 |
| `rozmowa.77.08` | Obojętnie, byle dobre. | On | 25 | chłopak, któremu jest obojętnie | 22 |
| `rozmowa.77.09` | Ja cię kiedyś zostawię przy tej budce. | Ona | 25 | głodna dziewczyna | 38 |
| `rozmowa.77.10` | …Ale przy kebabie?<br>czytaj: Ale przy kebabie? | On | 25 | chłopak, któremu jest obojętnie | 17 |
| `rozmowa.78.01` | Zepsułeś drukarkę? | Ona | 34 | koleżanka z biura, rozbawiona | 18 |
| `rozmowa.78.02` | Ja? Ona już taka była. | On | 36 | kolega z biura, szuka pracy | 22 |
| `rozmowa.78.03` | Wydrukowała czterysta razy twoje CV. | Ona | 34 | koleżanka z biura, rozbawiona | 36 |
| `rozmowa.78.04` | …Szef widział?<br>czytaj: Szef widział? | On | 36 | kolega z biura, szuka pracy | 13 |
| `rozmowa.78.05` | Szef ma jedno na biurku. Poprawił ci przecinki. | Ona | 34 | koleżanka z biura, rozbawiona | 47 |
| `rozmowa.78.06` | O ja pierdolę. | On | 36 | kolega z biura, szuka pracy | 14 |
| `rozmowa.78.06.czysta` | O matko. | On | 36 | kolega z biura, szuka pracy | 8 |
| `rozmowa.78.07` | I dopisał: „powodzenia”. | Ona | 34 | koleżanka z biura, rozbawiona | 24 |
| `rozmowa.79.01` | Nie odwracaj się. Mój były. | Pierwsza | 23 | zobaczyła byłego | 27 |
| `rozmowa.79.02` | Gdzie? | Druga | 23 | niedyskretna przyjaciółka | 6 |
| `rozmowa.79.03` | Mówiłam, nie odwracaj się! | Pierwsza | 23 | zobaczyła byłego | 26 |
| `rozmowa.79.04` | Ten w kapeluszu? Od kiedy on nosi kapelusz? | Druga | 23 | niedyskretna przyjaciółka | 43 |
| `rozmowa.79.05` | Odkąd łysieje. | Pierwsza | 23 | zobaczyła byłego | 14 |
| `rozmowa.79.06` | O kurwa, macha do nas. | Druga | 23 | niedyskretna przyjaciółka | 22 |
| `rozmowa.79.06.czysta` | O nie, macha do nas. | Druga | 23 | niedyskretna przyjaciółka | 20 |
| `rozmowa.79.07` | Uśmiechaj się i idź. | Pierwsza | 23 | zobaczyła byłego | 20 |
| `rozmowa.79.08` | Ale my stoimy. | Druga | 23 | niedyskretna przyjaciółka | 14 |
| `rozmowa.80.01` | Coś mi w aucie stuka. | Pierwszy | 45 | coś mu stuka w aucie | 21 |
| `rozmowa.80.02` | Z przodu czy z tyłu? | Drugi | 50 | spokojny kolega | 20 |
| `rozmowa.80.03` | Zależy, gdzie siedzi żona. | Pierwszy | 45 | coś mu stuka w aucie | 26 |
| `rozmowa.80.04` | A byłeś u mechanika? | Drugi | 50 | spokojny kolega | 20 |
| `rozmowa.80.05` | Byłem. Zrobił radio głośniej. | Pierwszy | 45 | coś mu stuka w aucie | 29 |
| `rozmowa.80.06` | I pomogło? | Drugi | 50 | spokojny kolega | 10 |
| `rozmowa.80.07` | No, kurwa, nic nie słychać. | Pierwszy | 45 | coś mu stuka w aucie | 27 |
| `rozmowa.80.07.czysta` | No, nic nie słychać. | Pierwszy | 45 | coś mu stuka w aucie | 20 |
| `rozmowa.81.01` | Schudłaś. | Matka | 65 | troskliwa matka | 9 |
| `rozmowa.81.02` | Mamo, przytyłam. | Córka | 35 | dorosła córka | 16 |
| `rozmowa.81.03` | No właśnie widzę, że coś inaczej. | Matka | 65 | troskliwa matka | 33 |
| `rozmowa.81.04` | Dzięki. | Córka | 35 | dorosła córka | 7 |
| `rozmowa.81.05` | Dałam ci do torby bigos. | Matka | 65 | troskliwa matka | 24 |
| `rozmowa.81.06` | Kiedy?! | Córka | 35 | dorosła córka | 7 |
| `rozmowa.81.07` | Jak płaciłaś. I kotlety. | Matka | 65 | troskliwa matka | 24 |
| `rozmowa.81.08` | Mamo, ja mam tam laptopa! | Córka | 35 | dorosła córka | 25 |
| `rozmowa.81.09` | To niech się dziecko naje. | Matka | 65 | troskliwa matka | 26 |
| `rozmowa.82.01` | Zapisałam się na jogę. | Pierwsza | 45 | zapisała się na jogę | 22 |
| `rozmowa.82.02` | I jak? | Druga | 46 | zmęczona koleżanka | 6 |
| `rozmowa.82.03` | Zasnęłam. | Pierwsza | 45 | zapisała się na jogę | 9 |
| `rozmowa.82.04` | Na zajęciach? | Druga | 46 | zmęczona koleżanka | 13 |
| `rozmowa.82.05` | Obudził mnie pan od sprzątania. Najlepsze dwie godziny w tym roku. | Pierwsza | 45 | zapisała się na jogę | 66 |
| `rozmowa.82.06` | …Ile kosztuje karnet?<br>czytaj: Ile kosztuje karnet? | Druga | 46 | zmęczona koleżanka | 20 |
| `rozmowa.83.01` | Twoja matka przyjeżdża na weekend? | On | 45 | mąż | 34 |
| `rozmowa.83.02` | Na tydzień. | Ona | 43 | żona | 11 |
| `rozmowa.83.03` | Mówiłaś, że na weekend! | On | 45 | mąż | 23 |
| `rozmowa.83.04` | Mówiłam: „od weekendu”. | Ona | 43 | żona | 23 |
| `rozmowa.83.05` | To ja może pojadę do swojej. | On | 45 | mąż | 28 |
| `rozmowa.83.06` | Twoja przyjeżdża z nią. | Ona | 43 | żona | 23 |
| `rozmowa.83.07` | No to, kurwa, pięknie. | On | 45 | mąż | 22 |
| `rozmowa.83.07.czysta` | No to pięknie. | On | 45 | mąż | 14 |
| `rozmowa.84.01` | I ty z tego żyjesz? Z tych filmików? | Dziadek | 74 | dziadek | 36 |
| `rozmowa.84.02` | No tak, dziadku. | Wnuk | 20 | wnuk, nagrywa filmiki | 16 |
| `rozmowa.84.03` | A co na nich jest? | Dziadek | 74 | dziadek | 18 |
| `rozmowa.84.04` | Jak gram w gry. | Wnuk | 20 | wnuk, nagrywa filmiki | 15 |
| `rozmowa.84.05` | I ludzie patrzą, jak ty grasz? | Dziadek | 74 | dziadek | 30 |
| `rozmowa.84.06` | Dwadzieścia tysięcy. | Wnuk | 20 | wnuk, nagrywa filmiki | 20 |
| `rozmowa.84.07` | …A jak ja śpię, to by patrzyli?<br>czytaj: A jak ja śpię, to by patrzyli? | Dziadek | 74 | dziadek | 30 |
| `rozmowa.85.01` | Tato, a gołąb ma mamę? | Dziecko | 5 | małe dziecko | 22 |
| `rozmowa.85.02` | Ma. | Tata | 35 | tata | 3 |
| `rozmowa.85.03` | A ona wie, że on je z ziemi? | Dziecko | 5 | małe dziecko | 28 |
| `rozmowa.85.04` | Pewnie wie. | Tata | 35 | tata | 11 |
| `rozmowa.85.05` | I nic mu nie mówi? | Dziecko | 5 | małe dziecko | 18 |
| `rozmowa.85.06` | Ona też je z ziemi. | Tata | 35 | tata | 19 |
| `rozmowa.85.07` | To ja też mogę! | Dziecko | 5 | małe dziecko | 15 |
| `rozmowa.85.08` | Nie! Zostaw! Fuj! | Tata | 35 | tata | 17 |
| `rozmowa.86.01` | To gdzie jedziemy w tym roku? | Ania | 34 | planuje wakacje | 29 |
| `rozmowa.86.02` | Byle nie tam, gdzie Piotrek rezerwował. | Marcin | 36 | mąż Ani, złośliwy | 39 |
| `rozmowa.86.03` | Hotel był w porządku! | Piotrek | 35 | rezerwował hotel | 21 |
| `rozmowa.86.04` | Kochanie, to była szkoła. | Kasia | 34 | żona Piotrka | 25 |
| `rozmowa.86.05` | Ale z widokiem! | Piotrek | 35 | rezerwował hotel | 15 |
| `rozmowa.86.06` | Na boisko, kurwa. | Marcin | 36 | mąż Ani, złośliwy | 17 |
| `rozmowa.86.06.czysta` | Na boisko, człowieku. | Marcin | 36 | mąż Ani, złośliwy | 21 |
| `rozmowa.87.01` | Kupiłem karnet na siłownię. | On | 36 | kupił karnet | 27 |
| `rozmowa.87.02` | Na rok? | Ona | 35 | jego żona, liczy pieniądze | 7 |
| `rozmowa.87.03` | Na rok, bo taniej. | On | 36 | kupił karnet | 18 |
| `rozmowa.87.04` | A w zeszłym roku? | Ona | 35 | jego żona, liczy pieniądze | 17 |
| `rozmowa.87.05` | Też taniej. | On | 36 | kupił karnet | 11 |
| `rozmowa.87.06` | I ile razy byłeś? | Ona | 35 | jego żona, liczy pieniądze | 17 |
| `rozmowa.87.07` | Raz. Po karnet. | On | 36 | kupił karnet | 15 |
| `rozmowa.87.08` | To był, kurwa, najdroższy spacer w twoim życiu. | Ona | 35 | jego żona, liczy pieniądze | 47 |
| `rozmowa.87.08.czysta` | To był najdroższy spacer w twoim życiu. | Ona | 35 | jego żona, liczy pieniądze | 39 |
| `rozmowa.88.01` | To czym się zajmujesz? | On | 31 | na pierwszej randce | 22 |
| `rozmowa.88.02` | Jestem dentystką. | Ona | 30 | dentystka na randce | 17 |
| `rozmowa.88.03` | O. To ja się już nie uśmiecham. | On | 31 | na pierwszej randce | 31 |
| `rozmowa.88.04` | Za późno. Górna szóstka. | Ona | 30 | dentystka na randce | 24 |
| `rozmowa.88.05` | Aż tak widać? | On | 31 | na pierwszej randce | 13 |
| `rozmowa.88.06` | Z drugiej strony ulicy. | Ona | 30 | dentystka na randce | 23 |
| `rozmowa.88.07` | …A randka jest na fundusz?<br>czytaj: A randka jest na fundusz? | On | 31 | na pierwszej randce | 25 |
| `rozmowa.89.01` | I jak remont? | Ona | 42 | znajoma | 13 |
| `rozmowa.89.02` | Miały być dwa tygodnie. | On | 44 | ma remont | 23 |
| `rozmowa.89.03` | A ile jest? | Ona | 42 | znajoma | 11 |
| `rozmowa.89.04` | Pan Mietek był na chrzcinach mojej córki. Jako rodzina. | On | 44 | ma remont | 55 |
| `rozmowa.89.05` | A kuchnia? | Ona | 42 | znajoma | 10 |
| `rozmowa.89.06` | Kuchni nie ma. Ale pan Mietek zajebiście gotuje. | On | 44 | ma remont | 48 |
| `rozmowa.89.06.czysta` | Kuchni nie ma. Ale pan Mietek świetnie gotuje. | On | 44 | ma remont | 46 |
| `rozmowa.90.01` | Wysłałam cię po mleko. | Ona | 52 | żona | 22 |
| `rozmowa.90.02` | No i jestem. | On | 55 | mąż z wiertarką | 12 |
| `rozmowa.90.03` | Z wiertarką. | Ona | 52 | żona | 12 |
| `rozmowa.90.04` | Była promocja. | On | 55 | mąż z wiertarką | 14 |
| `rozmowa.90.05` | A mleko? | Ona | 52 | żona | 8 |
| `rozmowa.90.06` | Na mleko nie było promocji. | On | 55 | mąż z wiertarką | 27 |
| `rozmowa.90.07` | Mamy już trzy wiertarki, Darek! | Ona | 52 | żona | 31 |
| `rozmowa.90.08` | Ale żadnej nie mogę, kurwa, znaleźć. | On | 55 | mąż z wiertarką | 36 |
| `rozmowa.90.08.czysta` | Ale żadnej nie mogę znaleźć. | On | 55 | mąż z wiertarką | 28 |
| `rozmowa.91.01` | Tylko błagam, u moich rodziców ani słowa o polityce. | Ona | 28 | jedzie z chłopakiem do rodziców | 52 |
| `rozmowa.91.02` | Jasne. | On | 30 | jej chłopak | 6 |
| `rozmowa.91.03` | Tata jest za PiSkiem, mama za Peło. | Ona | 28 | jedzie z chłopakiem do rodziców | 35 |
| `rozmowa.91.04` | To jak oni żyją? | On | 30 | jej chłopak | 16 |
| `rozmowa.91.05` | Mają dwa telewizory. | Ona | 28 | jedzie z chłopakiem do rodziców | 20 |
| `rozmowa.91.06` | A jak ktoś mnie zapyta? | On | 30 | jej chłopak | 23 |
| `rozmowa.91.07` | Mów, że lubisz rosół. | Ona | 28 | jedzie z chłopakiem do rodziców | 21 |
| `rozmowa.92.01` | Ile dostałaś? | Pierwsza | 21 | studentka, pomyliła epoki | 13 |
| `rozmowa.92.02` | Trzy. | Druga | 22 | studentka, ma trójkę | 5 |
| `rozmowa.92.03` | Z plusem? | Pierwsza | 21 | studentka, pomyliła epoki | 9 |
| `rozmowa.92.04` | Z litości. | Druga | 22 | studentka, ma trójkę | 10 |
| `rozmowa.92.05` | Ja napisałam o złej epoce. | Pierwsza | 21 | studentka, pomyliła epoki | 26 |
| `rozmowa.92.06` | Całe wypracowanie? | Druga | 22 | studentka, ma trójkę | 18 |
| `rozmowa.92.07` | Cztery strony. Napisał: „ciekawe, ale, kurwa, nie na temat”. | Pierwsza | 21 | studentka, pomyliła epoki | 60 |
| `rozmowa.92.07.czysta` | Cztery strony. Napisał: „ciekawe, ale, na litość boską, nie na temat”. | Pierwsza | 21 | studentka, pomyliła epoki | 70 |
| `rozmowa.92.08` | Tak napisał?! | Druga | 22 | studentka, ma trójkę | 13 |
| `rozmowa.92.09` | To środkowe dodałam od siebie. | Pierwsza | 21 | studentka, pomyliła epoki | 30 |
| `rozmowa.93.01` | Ten spod czwórki znowu wiercił. | Pierwsza | 58 | niewyspana sąsiadka | 31 |
| `rozmowa.93.02` | W niedzielę? | Druga | 70 | sąsiadka od disco polo | 12 |
| `rozmowa.93.03` | O siódmej rano! | Pierwsza | 58 | niewyspana sąsiadka | 15 |
| `rozmowa.93.04` | To ja mu wieczorem puściłam disco polo. | Druga | 70 | sąsiadka od disco polo | 39 |
| `rozmowa.93.05` | To pani była?! Ja do drugiej nie spałam! | Pierwsza | 58 | niewyspana sąsiadka | 40 |
| `rozmowa.93.06` | …A ładne chociaż?<br>czytaj: A ładne chociaż? | Druga | 70 | sąsiadka od disco polo | 16 |
| `rozmowa.93.07` | No, tańczyliśmy z mężem. | Pierwsza | 58 | niewyspana sąsiadka | 24 |
| `rozmowa.94.01` | Pokaż go. | Pierwsza | 36 | doradza przyjaciółce | 9 |
| `rozmowa.94.02` | Proszę. Trzydzieści osiem lat, sportowiec. | Druga | 37 | pokazuje aplikację | 42 |
| `rozmowa.94.03` | On tu trzyma karpia. | Pierwsza | 36 | doradza przyjaciółce | 20 |
| `rozmowa.94.04` | Na każdym zdjęciu. | Druga | 37 | pokazuje aplikację | 18 |
| `rozmowa.94.05` | Ten sam karp? | Pierwsza | 36 | doradza przyjaciółce | 13 |
| `rozmowa.94.06` | …O kurwa. Ten sam.<br>czytaj: O kurwa. Ten sam. | Druga | 37 | pokazuje aplikację | 17 |
| `rozmowa.94.06.czysta` | …O nie. Ten sam.<br>czytaj: O nie. Ten sam. | Druga | 37 | pokazuje aplikację | 15 |
| `rozmowa.94.07` | To poważny związek. Nie wchodź między nich. | Pierwsza | 36 | doradza przyjaciółce | 43 |
| `rozmowa.95.01` | Od poniedziałku nie jem cukru. | Pierwsza | 32 | na diecie z pączkiem | 30 |
| `rozmowa.95.02` | A co trzymasz? | Druga | 38 | dociekliwa koleżanka | 14 |
| `rozmowa.95.03` | Pączka. | Pierwsza | 32 | na diecie z pączkiem | 7 |
| `rozmowa.95.04` | Dziś jest środa. | Druga | 38 | dociekliwa koleżanka | 16 |
| `rozmowa.95.05` | Nie mówiłam, od którego poniedziałku. | Pierwsza | 32 | na diecie z pączkiem | 37 |
| `rozmowa.96.01` | Co ci się stało w rękę? | Pierwszy | 25 | kolega | 23 |
| `rozmowa.96.02` | Hulajnoga. | Drugi | 26 | ma rękę w gipsie | 10 |
| `rozmowa.96.03` | Wywaliłeś się? | Pierwszy | 25 | kolega | 14 |
| `rozmowa.96.04` | Nie. Stała. Potknąłem się o nią. | Drugi | 26 | ma rękę w gipsie | 32 |
| `rozmowa.96.05` | To czemu mówiłeś wszystkim, że skakałeś? | Pierwszy | 25 | kolega | 40 |
| `rozmowa.96.06` | Bo tak, kurwa, lepiej brzmi. | Drugi | 26 | ma rękę w gipsie | 28 |
| `rozmowa.96.06.czysta` | Bo tak lepiej brzmi. | Drugi | 26 | ma rękę w gipsie | 20 |
| `rozmowa.97.01` | Mój wczoraj powiedział pierwsze słowo. | Pierwszy | 34 | młody ojciec | 38 |
| `rozmowa.97.02` | Mama? | Drugi | 36 | drugi ojciec | 5 |
| `rozmowa.97.03` | Nie. | Pierwszy | 34 | młody ojciec | 4 |
| `rozmowa.97.04` | Tata? | Drugi | 36 | drugi ojciec | 5 |
| `rozmowa.97.05` | Montowałem przy nim szafę. | Pierwszy | 34 | młody ojciec | 26 |
| `rozmowa.97.06` | …Aha.<br>czytaj: Aha. | Drugi | 36 | drugi ojciec | 4 |
| `rozmowa.97.07` | Teściowa myśli, że powiedział „kurka”. | Pierwszy | 34 | młody ojciec | 38 |
| `rozmowa.98.01` | Dostałem termin do kardiologa. | Pierwszy | 76 | emeryt po rejestracji | 30 |
| `rozmowa.98.02` | Na kiedy? | Drugi | 74 | emeryt, dopytuje | 9 |
| `rozmowa.98.03` | Na marzec. | Pierwszy | 76 | emeryt po rejestracji | 10 |
| `rozmowa.98.04` | To niedługo. | Drugi | 74 | emeryt, dopytuje | 12 |
| `rozmowa.98.05` | Za dwa lata. | Pierwszy | 76 | emeryt po rejestracji | 12 |
| `rozmowa.98.06` | I co ci powiedzieli? | Drugi | 74 | emeryt, dopytuje | 20 |
| `rozmowa.98.07` | Żebym się nie denerwował. No to się, kurwa, wkurwiłem. | Pierwszy | 76 | emeryt po rejestracji | 54 |
| `rozmowa.98.07.czysta` | Żebym się nie denerwował. No to się zdenerwowałem. | Pierwszy | 76 | emeryt po rejestracji | 50 |
| `rozmowa.99.01` | How was the Polish exam?<br>Jak egzamin z polskiego? | Maya | 22 | studentka z Irlandii | 24 |
| `rozmowa.99.02` | There are seven cases.<br>Jest siedem przypadków. | Daniel | 22 | student ze Stanów, uczy się polskiego | 22 |
| `rozmowa.99.03` | I know.<br>Wiem. | Maya | 22 | studentka z Irlandii | 7 |
| `rozmowa.99.04` | Seven, Maya! The word for “two” has, like, a million fucking forms!<br>Siedem, Maya! Słowo „dwa” ma z milion pierdolonych form! | Daniel | 22 | student ze Stanów, uczy się polskiego | 67 |
| `rozmowa.99.04.czysta` | Seven, Maya! The word for “two” has, like, a million forms!<br>Siedem, Maya! Słowo „dwa” ma z milion form! | Daniel | 22 | student ze Stanów, uczy się polskiego | 59 |
| `rozmowa.99.05` | So, did you pass?<br>To zdałeś? | Maya | 22 | studentka z Irlandii | 17 |
| `rozmowa.99.06` | I ordered a coffee by mistake.<br>Przez pomyłkę zamówiłem kawę. | Daniel | 22 | student ze Stanów, uczy się polskiego | 30 |
| `rozmowa.99.07` | In the exam?<br>Na egzaminie? | Maya | 22 | studentka z Irlandii | 12 |
| `rozmowa.99.08` | She brought it, though.<br>Ale przyniosła. | Daniel | 22 | student ze Stanów, uczy się polskiego | 23 |
| `rozmowa.100.01` | Okay, we need to get to... Sweeto... Swento...<br>Dobra, musimy dojechać na... Słito... Słento... | Chris | 31 | turysta ze Stanów | 46 |
| `rozmowa.100.02` | Świętokrzyska. | Emma | 30 | turystka z Anglii | 14 |
| `rozmowa.100.03` | How the hell did you do that?<br>Jak ty to, do cholery, zrobiłaś? | Chris | 31 | turysta ze Stanów | 29 |
| `rozmowa.100.03.czysta` | How on earth did you do that?<br>Jak ty to zrobiłaś, na litość boską? | Chris | 31 | turysta ze Stanów | 29 |
| `rozmowa.100.04` | I practised in the shower.<br>Ćwiczyłam pod prysznicem. | Emma | 30 | turystka z Anglii | 26 |
| `rozmowa.100.05` | That’s what that was? I nearly called a doctor.<br>To było to? Prawie wezwałem lekarza. | Chris | 31 | turysta ze Stanów | 47 |
| `rozmowa.100.06` | It’s one stop, Chris.<br>To jeden przystanek, Chris. | Emma | 30 | turystka z Anglii | 21 |
| `rozmowa.100.07` | Then let’s walk. I’m not saying it to a driver.<br>To chodźmy pieszo. Kierowcy tego nie powiem. | Chris | 31 | turysta ze Stanów | 47 |
| `rozmowa.101.01` | Three hours at the office. Three!<br>Trzy godziny w urzędzie. Trzy! | Grace | 36 | Irlandka po wizycie w urzędzie | 33 |
| `rozmowa.101.02` | And?<br>I co? | Tom | 42 | Anglik, mieszka tu od lat | 4 |
| `rozmowa.101.03` | Wrong form.<br>Zły formularz. | Grace | 36 | Irlandka po wizycie w urzędzie | 11 |
| `rozmowa.101.04` | Which one did you need?<br>A jaki był potrzebny? | Leon | 38 | Amerykanin z biura | 23 |
| `rozmowa.101.05` | The one you can only get with the other one.<br>Ten, który dostaniesz tylko z tamtym drugim. | Grace | 36 | Irlandka po wizycie w urzędzie | 44 |
| `rozmowa.101.06` | Welcome to Warsaw. You’re basically Polish now.<br>Witaj w Warszawie. Jesteś już w zasadzie Polką. | Tom | 42 | Anglik, mieszka tu od lat | 47 |
| `rozmowa.101.07` | I even said “kurwa” at the printer.<br>Powiedziałam nawet „kurwa” do drukarki. | Grace | 36 | Irlandka po wizycie w urzędzie | 35 |
| `rozmowa.101.07.czysta` | I even said “kurde” at the printer.<br>Powiedziałam nawet „kurde” do drukarki. | Grace | 36 | Irlandka po wizycie w urzędzie | 35 |
| `rozmowa.101.08` | And did it work?<br>I zadziałało? | Leon | 38 | Amerykanin z biura | 16 |
| `rozmowa.101.09` | Immediately.<br>Od razu. | Grace | 36 | Irlandka po wizycie w urzędzie | 12 |
| `rozmowa.102.01` | No i tata mówi, że do końca miesiąca mam się zdecydować. | Maja | 21 | studentka, dostaje od rodziców auto | 56 |
| `rozmowa.102.02` | Ale na co? | Ola | 21 | studentka, dojeżdża z Piaseczna | 10 |
| `rozmowa.102.03` | No na kolor. Bo Mini to już wiadomo, że Mini. | Maja | 21 | studentka, dostaje od rodziców auto | 45 |
| `rozmowa.102.04` | A, czyli oni ci kupują samochód. | Ola | 21 | studentka, dojeżdża z Piaseczna | 32 |
| `rozmowa.102.05` | No nie, że kupują… No kupują. Ale to jest w sumie bardziej praktyczne, bo ja mam na Koźmiński naprawdę słaby dojazd. | Maja | 21 | studentka, dostaje od rodziców auto | 116 |
| `rozmowa.102.06` | Ty mieszkasz na Żoliborzu. | Ola | 21 | studentka, dojeżdża z Piaseczna | 26 |
| `rozmowa.102.07` | No właśnie. Z przesiadką. | Maja | 21 | studentka, dostaje od rodziców auto | 25 |
| `rozmowa.102.08` | Ja jeżdżę z Piaseczna. | Ola | 21 | studentka, dojeżdża z Piaseczna | 22 |
| `rozmowa.102.09` | Boże, no to ty mnie rozumiesz. | Maja | 21 | studentka, dostaje od rodziców auto | 30 |
| `rozmowa.102.10` | I teraz tak: zielony jest piękny, ale wszyscy mają zielony. Dosłownie na parkingu stoją trzy. I potem wychodzisz z wykładu i klikasz, i nie wiesz, który to twój. | Maja | 21 | studentka, dostaje od rodziców auto | 161 |
| `rozmowa.102.11` | Straszne. | Ola | 21 | studentka, dojeżdża z Piaseczna | 9 |
| `rozmowa.102.12` | Śmiejesz się, a Zuzka wsiadła kiedyś do cudzego. | Maja | 21 | studentka, dostaje od rodziców auto | 48 |
| `rozmowa.102.13` | A ty masz w ogóle prawko? | Ola | 21 | studentka, dojeżdża z Piaseczna | 25 |
| `rozmowa.102.14` | W lutym mam egzamin. | Maja | 21 | studentka, dostaje od rodziców auto | 20 |
| `rozmowa.102.15` | Który? | Ola | 21 | studentka, dojeżdża z Piaseczna | 6 |
| `rozmowa.102.16` | No… czwarty. Ale ten trzeci to był facet, który się po prostu na mnie uwziął. | Maja | 21 | studentka, dostaje od rodziców auto | 77 |
| `rozmowa.102.17` | Co zrobiłaś? | Ola | 21 | studentka, dojeżdża z Piaseczna | 12 |
| `rozmowa.102.18` | Nic. Krawężnik. Taki malutki. | Maja | 21 | studentka, dostaje od rodziców auto | 29 |
| `rozmowa.102.19` | Czyli to auto będzie stało. | Ola | 21 | studentka, dojeżdża z Piaseczna | 27 |
| `rozmowa.102.20` | Na razie będzie nim jeździł brat. I to mnie właśnie wkurwia, bo on chce czarny. | Maja | 21 | studentka, dostaje od rodziców auto | 79 |
| `rozmowa.102.20.czysta` | Na razie będzie nim jeździł brat. I to mnie właśnie wkurza, bo on chce czarny. | Maja | 21 | studentka, dostaje od rodziców auto | 78 |
| `rozmowa.103.01` | A wiesz, jaka jest najpopularniejsza pizza w Szwecji? | On | 28 | na randce, mówi tylko o pizzy | 53 |
| `rozmowa.103.02` | Nie wiem. Margherita? | Ona | 27 | na randce, coraz bardziej znudzona | 21 |
| `rozmowa.103.03` | Z kebabem. | On | 28 | na randce, mówi tylko o pizzy | 10 |
| `rozmowa.103.04` | Naprawdę? | Ona | 27 | na randce, coraz bardziej znudzona | 9 |
| `rozmowa.103.05` | Z kebabem. Najpopularniejsza. | On | 28 | na randce, mówi tylko o pizzy | 29 |
| `rozmowa.103.06` | Mhm. No proszę. | Ona | 27 | na randce, coraz bardziej znudzona | 15 |
| `rozmowa.103.07` | W całej Szwecji. | On | 28 | na randce, mówi tylko o pizzy | 16 |
| `rozmowa.103.08` | A byłeś w Szwecji? | Ona | 27 | na randce, coraz bardziej znudzona | 18 |
| `rozmowa.103.09` | Nie. Ale jadłem. | On | 28 | na randce, mówi tylko o pizzy | 16 |
| `rozmowa.103.10` | W Szwecji? | Ona | 27 | na randce, coraz bardziej znudzona | 10 |
| `rozmowa.103.11` | W Radomiu. Ale taką szwedzką. | On | 28 | na randce, mówi tylko o pizzy | 29 |
| `rozmowa.103.12` | I co, dobra? | Ona | 27 | na randce, coraz bardziej znudzona | 12 |
| `rozmowa.103.13` | Bardzo dobra. Bo to jest normalnie pizza. I na niej jest kebab. | On | 28 | na randce, mówi tylko o pizzy | 63 |
| `rozmowa.103.14` | Tak, zrozumiałam. | Ona | 27 | na randce, coraz bardziej znudzona | 17 |
| `rozmowa.103.15` | I sos. Ale ten sos już po upieczeniu. | On | 28 | na randce, mówi tylko o pizzy | 37 |
| `rozmowa.103.16` | Aha. Po. | Ona | 27 | na randce, coraz bardziej znudzona | 8 |
| `rozmowa.103.17` | Po. Bo jakby przed, to by się zważył. | On | 28 | na randce, mówi tylko o pizzy | 37 |
| `rozmowa.103.18` | Logiczne… A ty mówiłeś, że lubisz góry? | Ona | 27 | na randce, coraz bardziej znudzona | 39 |
| `rozmowa.103.19` | Lubię. W Szwecji też są góry. | On | 28 | na randce, mówi tylko o pizzy | 29 |
| `rozmowa.103.20` | No tak. | Ona | 27 | na randce, coraz bardziej znudzona | 7 |
| `rozmowa.103.21` | I tam też ją mają. Tę pizzę. | On | 28 | na randce, mówi tylko o pizzy | 28 |
| `rozmowa.103.22` | W górach. | Ona | 27 | na randce, coraz bardziej znudzona | 9 |
| `rozmowa.103.23` | Wszędzie. Ty byś zjadła taką? | On | 28 | na randce, mówi tylko o pizzy | 29 |
| `rozmowa.103.24` | Wiesz co, może kiedyś. | Ona | 27 | na randce, coraz bardziej znudzona | 22 |
| `rozmowa.103.25` | To trzeba spróbować. Bo ludzie mówią: o Boże, kebab na pizzy. A potem jedzą. | On | 28 | na randce, mówi tylko o pizzy | 76 |
| `rozmowa.103.26` | Przepraszam, ja tylko odpiszę koleżance. | Ona | 27 | na randce, coraz bardziej znudzona | 40 |
| `rozmowa.103.27` | Jasne. Napisz jej o tej pizzy. | On | 28 | na randce, mówi tylko o pizzy | 30 |
| `rozmowa.103.28` | Właśnie piszę. | Ona | 27 | na randce, coraz bardziej znudzona | 14 |
| `rozmowa.104.01` | Ej, słyszałeś ten nowy numer Taty? | Julka | 21 | odkryła numer Taty | 34 |
| `rozmowa.104.02` | Jaki nowy? | Kacper | 22 | uważa, że Tata się skończył | 10 |
| `rozmowa.104.03` | No „Schodki”. O tym siedzeniu nad Wisłą. Boże, jakie to jest dobre. | Julka | 21 | odkryła numer Taty | 67 |
| `rozmowa.104.04` | „Schodki”? | Kacper | 22 | uważa, że Tata się skończył | 10 |
| `rozmowa.104.05` | No. | Julka | 21 | odkryła numer Taty | 3 |
| `rozmowa.104.06` | Julka, to wyszło, jak ja byłem w gimnazjum. | Kacper | 22 | uważa, że Tata się skończył | 43 |
| `rozmowa.104.07` | Nie było już wtedy gimnazjów. | Julka | 21 | odkryła numer Taty | 29 |
| `rozmowa.104.08` | No w podstawówce. Nieważne. Parę lat temu. | Kacper | 22 | uważa, że Tata się skończył | 42 |
| `rozmowa.104.09` | No to dla mnie jest nowe. Wczoraj mi wyskoczyło. | Julka | 21 | odkryła numer Taty | 48 |
| `rozmowa.104.10` | Tata się już skończył. | Kacper | 22 | uważa, że Tata się skończył | 22 |
| `rozmowa.104.11` | Jak się skończył, jak on stadiony robi? | Julka | 21 | odkryła numer Taty | 39 |
| `rozmowa.104.12` | No właśnie dlatego. Kiedyś to był normalny chłopak, siedział z kumplami i pił piwo. A teraz co? Ma od tego ludzi. | Kacper | 22 | uważa, że Tata się skończył | 113 |
| `rozmowa.104.13` | Od picia piwa? | Julka | 21 | odkryła numer Taty | 14 |
| `rozmowa.104.14` | Od wszystkiego. | Kacper | 22 | uważa, że Tata się skończył | 15 |
| `rozmowa.104.15` | A byłeś na koncercie? | Julka | 21 | odkryła numer Taty | 21 |
| `rozmowa.104.16` | Byłem. | Kacper | 22 | uważa, że Tata się skończył | 6 |
| `rozmowa.104.17` | Kiedy? | Julka | 21 | odkryła numer Taty | 6 |
| `rozmowa.104.18` | …W czerwcu.<br>czytaj: W czerwcu. | Kacper | 22 | uważa, że Tata się skończył | 10 |
| `rozmowa.104.19` | W tym czerwcu? To po co poszedłeś, jak się skończył? | Julka | 21 | odkryła numer Taty | 52 |
| `rozmowa.104.20` | Bo miałem bilet. | Kacper | 22 | uważa, że Tata się skończył | 16 |
| `rozmowa.104.21` | I jak było? | Julka | 21 | odkryła numer Taty | 11 |
| `rozmowa.104.22` | No zajebiście było. Ale to już nie to samo. | Kacper | 22 | uważa, że Tata się skończył | 43 |
| `rozmowa.104.22.czysta` | No świetnie było. Ale to już nie to samo. | Kacper | 22 | uważa, że Tata się skończył | 41 |
| `rozmowa.104.23` | Dobra, chodź na te schodki. | Julka | 21 | odkryła numer Taty | 27 |
| `rozmowa.104.24` | Zimno jest. | Kacper | 22 | uważa, że Tata się skończył | 11 |
| `rozmowa.104.25` | Ty się, kurwa, skończyłeś, a nie Tata. | Julka | 21 | odkryła numer Taty | 38 |
| `rozmowa.104.25.czysta` | Ty się skończyłeś, a nie Tata. | Julka | 21 | odkryła numer Taty | 30 |
| `rozmowa.105.01` | Dobra, mam. Czemu choinka nie jest głodna? | Bartek | 25 | opowiada suchary | 42 |
| `rozmowa.105.02` | Nie. | Kuba | 25 | cierpi od sucharów | 4 |
| `rozmowa.105.03` | Bo jodła. | Bartek | 25 | opowiada suchary | 9 |
| `rozmowa.105.04` | Kurwa, Bartek. | Kuba | 25 | cierpi od sucharów | 14 |
| `rozmowa.105.04.czysta` | Bartek, błagam. | Kuba | 25 | cierpi od sucharów | 15 |
| `rozmowa.105.05` | Jodła! Nie, dobre, dobre. | Ania | 24 | śmieje się ze wszystkiego | 25 |
| `rozmowa.105.06` | Nie śmiej się, bo on nie przestanie. | Kuba | 25 | cierpi od sucharów | 36 |
| `rozmowa.105.07` | Co mówi informatyk, jak dostanie pendrive’a? | Bartek | 25 | opowiada suchary | 44 |
| `rozmowa.105.08` | Dzięki za pamięć. | Marta | 26 | psuje puenty | 17 |
| `rozmowa.105.09` | No weź, Marta! | Bartek | 25 | opowiada suchary | 14 |
| `rozmowa.105.10` | Mówiłeś to u Pawła na urodzinach. Dwa razy. | Marta | 26 | psuje puenty | 43 |
| `rozmowa.105.11` | A ja nie słyszałam. Za pamięć… A, bo pendrive! Jezu. | Ania | 24 | śmieje się ze wszystkiego | 52 |
| `rozmowa.105.12` | Widzisz? Ania docenia. | Bartek | 25 | opowiada suchary | 22 |
| `rozmowa.105.13` | Ania się śmiała na „Titanicu”. | Kuba | 25 | cierpi od sucharów | 30 |
| `rozmowa.105.14` | Raz! Ale czekajcie, ja też mam. Jaki jest ulubiony owoc żołnierza? | Ania | 24 | śmieje się ze wszystkiego | 66 |
| `rozmowa.105.15` | Granat. | Marta | 26 | psuje puenty | 7 |
| `rozmowa.105.16` | …No granat.<br>czytaj: No granat. | Ania | 24 | śmieje się ze wszystkiego | 10 |
| `rozmowa.105.17` | Marta, ty jesteś jak policja. | Bartek | 25 | opowiada suchary | 29 |
| `rozmowa.105.18` | Dobra, to ja jeden i idziemy. Przychodzi facet do lekarza… | Kuba | 25 | cierpi od sucharów | 58 |
| `rozmowa.105.19` | O, proszę! Kto to się złamał! | Bartek | 25 | opowiada suchary | 29 |
| `rozmowa.105.20` | Przychodzi facet do lekarza i mówi: panie doktorze, wszyscy mnie ignorują. A lekarz: następny proszę. | Kuba | 25 | cierpi od sucharów | 101 |
| `rozmowa.105.21` | I co dalej? | Ania | 24 | śmieje się ze wszystkiego | 11 |
| `rozmowa.105.22` | Nic dalej. To koniec. | Kuba | 25 | cierpi od sucharów | 21 |
| `rozmowa.105.23` | Ale co z tym facetem? | Ania | 24 | śmieje się ze wszystkiego | 21 |
| `rozmowa.105.24` | Idziemy. | Kuba | 25 | cierpi od sucharów | 8 |
| `rozmowa.106.01` | Na której my wysiadamy? | Sebastian | 27 | jedzie na urodziny, bez prezentu | 23 |
| `rozmowa.106.02` | Młociny. Ostatnia. Jak nas wyrzucą, to jesteśmy. | Michał | 28 | ma wódkę zamiast prezentu | 48 |
| `rozmowa.106.03` | A które to są w ogóle urodziny? | Sebastian | 27 | jedzie na urodziny, bez prezentu | 31 |
| `rozmowa.106.04` | Jarzyny. | Michał | 28 | ma wódkę zamiast prezentu | 8 |
| `rozmowa.106.05` | No wiem, że Jarzyny. Które. | Sebastian | 27 | jedzie na urodziny, bez prezentu | 27 |
| `rozmowa.106.06` | Trzydzieste chyba. Albo trzydzieste drugie, bo trzydzieste to było to, co spadł z balkonu. | Michał | 28 | ma wódkę zamiast prezentu | 90 |
| `rozmowa.106.07` | To było trzydzieste? | Sebastian | 27 | jedzie na urodziny, bez prezentu | 20 |
| `rozmowa.106.08` | Pierwsze piętro, nic mu nie było. Masz prezent? | Michał | 28 | ma wódkę zamiast prezentu | 47 |
| `rozmowa.106.09` | Ty miałeś mieć prezent. | Sebastian | 27 | jedzie na urodziny, bez prezentu | 23 |
| `rozmowa.106.10` | Ja mam wódkę. | Michał | 28 | ma wódkę zamiast prezentu | 13 |
| `rozmowa.106.11` | No to masz prezent. | Sebastian | 27 | jedzie na urodziny, bez prezentu | 19 |
| `rozmowa.106.12` | Nie, wódka jest dla nas. Na wejście. | Michał | 28 | ma wódkę zamiast prezentu | 36 |
| `rozmowa.106.13` | Stary, nie pójdę do Jarzyny z pustymi rękami. On mi przeprowadzkę robił. | Sebastian | 27 | jedzie na urodziny, bez prezentu | 72 |
| `rozmowa.106.14` | To na Młocinach przy metrze coś kupimy. | Michał | 28 | ma wódkę zamiast prezentu | 39 |
| `rozmowa.106.15` | Co ty przy metrze kupisz o dwudziestej drugiej? | Sebastian | 27 | jedzie na urodziny, bez prezentu | 47 |
| `rozmowa.106.16` | Kwiaty. | Michał | 28 | ma wódkę zamiast prezentu | 7 |
| `rozmowa.106.17` | Jarzynie? | Sebastian | 27 | jedzie na urodziny, bez prezentu | 9 |
| `rozmowa.106.18` | A dostał kiedyś kwiaty? Właśnie. Popłacze się. | Michał | 28 | ma wódkę zamiast prezentu | 46 |
| `rozmowa.106.19` | …On by się faktycznie popłakał.<br>czytaj: On by się faktycznie popłakał. | Sebastian | 27 | jedzie na urodziny, bez prezentu | 30 |
| `rozmowa.106.20` | I jutro rano wracamy pierwszym. | Michał | 28 | ma wódkę zamiast prezentu | 31 |
| `rozmowa.106.21` | Ostatnio też mieliśmy wracać pierwszym. | Sebastian | 27 | jedzie na urodziny, bez prezentu | 39 |
| `rozmowa.106.22` | No i wróciliśmy. | Michał | 28 | ma wódkę zamiast prezentu | 16 |
| `rozmowa.106.23` | W poniedziałek, kurwa. | Sebastian | 27 | jedzie na urodziny, bez prezentu | 22 |
| `rozmowa.106.23.czysta` | W poniedziałek, rozumiesz. | Sebastian | 27 | jedzie na urodziny, bez prezentu | 26 |
| `rozmowa.107.01` | O nie. | Paweł | 28 | dopada go kac | 6 |
| `rozmowa.107.02` | Co? | Kaśka | 28 | ma wodę | 3 |
| `rozmowa.107.03` | Nic. Już jest. | Paweł | 28 | dopada go kac | 14 |
| `rozmowa.107.04` | Kto? | Kaśka | 28 | ma wodę | 4 |
| `rozmowa.107.05` | Kac. Jak wsiadaliśmy na Wawrzyszewie, to jeszcze było dobrze. | Paweł | 28 | dopada go kac | 61 |
| `rozmowa.107.06` | Bo na Wawrzyszewie byłeś pijany. | Kaśka | 28 | ma wodę | 32 |
| `rozmowa.107.07` | Może trzeba było tam zostać. | Paweł | 28 | dopada go kac | 28 |
| `rozmowa.107.08` | Chcesz wodę? | Kaśka | 28 | ma wodę | 12 |
| `rozmowa.107.09` | Nie mów do mnie „chcesz”. | Paweł | 28 | dopada go kac | 25 |
| `rozmowa.107.10` | Masz wodę. | Kaśka | 28 | ma wodę | 10 |
| `rozmowa.107.11` | Gazowana? | Paweł | 28 | dopada go kac | 9 |
| `rozmowa.107.12` | Paweł, pij. | Kaśka | 28 | ma wodę | 11 |
| `rozmowa.107.13` | Ile stąd jest stacji do domu? | Paweł | 28 | dopada go kac | 29 |
| `rozmowa.107.14` | Pięć. | Kaśka | 28 | ma wodę | 5 |
| `rozmowa.107.15` | To nie ma szans. | Paweł | 28 | dopada go kac | 16 |
| `rozmowa.108.01` | Widać, że to wczorajsza? | Tomek | 33 | we wczorajszej koszuli | 24 |
| `rozmowa.108.02` | Koszula czy ty? | Iza | 31 | koleżanka z pracy, zauważyła koszulę | 15 |
| `rozmowa.108.03` | Koszula. | Tomek | 33 | we wczorajszej koszuli | 8 |
| `rozmowa.108.04` | Trochę. Co tu masz? | Iza | 31 | koleżanka z pracy, zauważyła koszulę | 19 |
| `rozmowa.108.05` | To jest barszcz. | Tomek | 33 | we wczorajszej koszuli | 16 |
| `rozmowa.108.06` | Skąd barszcz? | Iza | 31 | koleżanka z pracy, zauważyła koszulę | 13 |
| `rozmowa.108.07` | Ze Starych Bielan. Tyle pamiętam. | Tomek | 33 | we wczorajszej koszuli | 33 |
| `rozmowa.108.08` | Masz jakieś spotkania dzisiaj? | Iza | 31 | koleżanka z pracy, zauważyła koszulę | 30 |
| `rozmowa.108.09` | O dziewiątej. Z zarządem. | Tomek | 33 | we wczorajszej koszuli | 25 |
| `rozmowa.108.10` | Zapnij marynarkę. | Iza | 31 | koleżanka z pracy, zauważyła koszulę | 17 |
| `rozmowa.108.11` | Nie mam marynarki. | Tomek | 33 | we wczorajszej koszuli | 18 |
| `rozmowa.108.12` | A miałeś? | Iza | 31 | koleżanka z pracy, zauważyła koszulę | 9 |
| `rozmowa.108.13` | …Miałem.<br>czytaj: Miałem. | Tomek | 33 | we wczorajszej koszuli | 7 |
| `rozmowa.109.01` | Ty, a jak się nie było u spowiedzi z dziesięć lat, to jak się zaczyna? | Łukasz | 30 | ma być chrzestnym | 70 |
| `rozmowa.109.02` | Normalnie. „Ostatni raz byłem u spowiedzi…” i mówisz kiedy. | Adrian | 32 | kolega, doradza na ławce | 59 |
| `rozmowa.109.03` | I on nic nie mówi? | Łukasz | 30 | ma być chrzestnym | 18 |
| `rozmowa.109.04` | A co ma powiedzieć? Wow? | Adrian | 32 | kolega, doradza na ławce | 24 |
| `rozmowa.109.05` | No nie wiem. Bo ja mam być chrzestnym u siostry, na Słodowcu. I potrzebuję papier. | Łukasz | 30 | ma być chrzestnym | 82 |
| `rozmowa.109.06` | A ty w ogóle wierzysz? | Adrian | 32 | kolega, doradza na ławce | 22 |
| `rozmowa.109.07` | Zależy kiedy. | Łukasz | 30 | ma być chrzestnym | 13 |
| `rozmowa.109.08` | Jak zależy kiedy? | Adrian | 32 | kolega, doradza na ławce | 17 |
| `rozmowa.109.09` | No jak samolot startuje, to bardzo. | Łukasz | 30 | ma być chrzestnym | 35 |
| `rozmowa.109.10` | Wszystkie grzechy trzeba powiedzieć. | Adrian | 32 | kolega, doradza na ławce | 36 |
| `rozmowa.109.11` | Z dziesięciu lat? To on tam obiad przegapi. | Łukasz | 30 | ma być chrzestnym | 43 |
| `rozmowa.109.12` | Możesz ogólnie. | Adrian | 32 | kolega, doradza na ławce | 15 |
| `rozmowa.109.13` | Ogólnie to nie za dobrze. | Łukasz | 30 | ma być chrzestnym | 25 |
| `rozmowa.109.14` | No i masz początek. | Adrian | 32 | kolega, doradza na ławce | 19 |
| `rozmowa.110.01` | Nie wsiadajmy jeszcze. Poczekajmy na następne. | Magda | 31 | jest jej duszno | 46 |
| `rozmowa.110.02` | Ale czemu? | Grzesiek | 33 | boi się spóźnić na film | 10 |
| `rozmowa.110.03` | Duszno mi. Już na Marymoncie było mi duszno. | Magda | 31 | jest jej duszno | 44 |
| `rozmowa.110.04` | Następne jest za cztery minuty, czyli na Politechnice jesteśmy dwanaście po. | Grzesiek | 33 | boi się spóźnić na film | 76 |
| `rozmowa.110.05` | Grzesiek. | Magda | 31 | jest jej duszno | 9 |
| `rozmowa.110.06` | A film jest o piętnaście po. | Grzesiek | 33 | boi się spóźnić na film | 28 |
| `rozmowa.110.07` | Będą reklamy. | Magda | 31 | jest jej duszno | 13 |
| `rozmowa.110.08` | No ja lubię reklamy. | Grzesiek | 33 | boi się spóźnić na film | 20 |
| `rozmowa.110.09` | Ja zaraz tu zemdleję, a ty lubisz reklamy. | Magda | 31 | jest jej duszno | 42 |
| `rozmowa.110.10` | Nie no, czekamy, jasne. Tylko mówię, jak to czasowo wygląda. | Grzesiek | 33 | boi się spóźnić na film | 60 |
| `rozmowa.110.11` | Dobra, już mi lepiej. Wsiadajmy. | Magda | 31 | jest jej duszno | 32 |
| `rozmowa.110.12` | Odjechało. | Grzesiek | 33 | boi się spóźnić na film | 10 |
| `rozmowa.110.13` | …Bo ty mi opowiadałeś o reklamach.<br>czytaj: Bo ty mi opowiadałeś o reklamach. | Magda | 31 | jest jej duszno | 33 |
| `rozmowa.111.01` | Czujesz? | Ona | 29 | czuje jajko w metrze | 8 |
| `rozmowa.111.02` | Czuję. | On | 31 | ucisza ją | 6 |
| `rozmowa.111.03` | To jest jajko. On je od Placu Wilsona. | Ona | 29 | czuje jajko w metrze | 38 |
| `rozmowa.111.04` | Z majonezem. | On | 31 | ucisza ją | 12 |
| `rozmowa.111.05` | Kto je jajko w metrze? | Ona | 29 | czuje jajko w metrze | 22 |
| `rozmowa.111.06` | Ciszej, on siedzi pół metra od ciebie. | On | 31 | ucisza ją | 38 |
| `rozmowa.111.07` | On nic nie słyszy, on tak głośno je. | Ona | 29 | czuje jajko w metrze | 36 |
| `rozmowa.111.08` | To może jest głodny. | On | 31 | ucisza ją | 20 |
| `rozmowa.111.09` | Ja też jestem głodna i jakoś nie wyjmuję jajka. | Ona | 29 | czuje jajko w metrze | 47 |
| `rozmowa.111.10` | A masz? | On | 31 | ucisza ją | 7 |
| `rozmowa.111.11` | Co? | Ona | 29 | czuje jajko w metrze | 3 |
| `rozmowa.111.12` | No czy masz coś do jedzenia. | On | 31 | ucisza ją | 28 |
| `rozmowa.111.13` | …Mam kabanosy.<br>czytaj: Mam kabanosy. | Ona | 29 | czuje jajko w metrze | 13 |
| `rozmowa.111.14` | Dasz? | On | 31 | ucisza ją | 5 |
| `rozmowa.111.15` | Tutaj? | Ona | 29 | czuje jajko w metrze | 6 |
| `rozmowa.111.16` | On już otworzył drugą. Nikt nie zauważy. | On | 31 | ucisza ją | 40 |
| `rozmowa.112.01` | Ona mi powiedziała, że to jest niedokończone. | Oskar | 23 | student sztuki z teczką | 45 |
| `rozmowa.112.02` | A było dokończone? | Lena | 22 | koleżanka, widzi pół konia | 18 |
| `rozmowa.112.03` | To jest właśnie o tym. | Oskar | 23 | student sztuki z teczką | 22 |
| `rozmowa.112.04` | O czym? | Lena | 22 | koleżanka, widzi pół konia | 7 |
| `rozmowa.112.05` | O niedokończeniu. | Oskar | 23 | student sztuki z teczką | 17 |
| `rozmowa.112.06` | Oskar, ale tam jest pół konia. | Lena | 22 | koleżanka, widzi pół konia | 30 |
| `rozmowa.112.07` | No widzisz. Zauważyłaś. | Oskar | 23 | student sztuki z teczką | 23 |
| `rozmowa.112.08` | Bo nie ma nóg. | Lena | 22 | koleżanka, widzi pół konia | 14 |
| `rozmowa.112.09` | Wszyscy mówią o nogach. Nikt nie pyta, czemu ich nie ma. | Oskar | 23 | student sztuki z teczką | 56 |
| `rozmowa.112.10` | Czemu ich nie ma? | Lena | 22 | koleżanka, widzi pół konia | 17 |
| `rozmowa.112.11` | Nie umiem nóg. | Oskar | 23 | student sztuki z teczką | 14 |
| `rozmowa.112.12` | Ale tego jej nie powiedziałem. Jedziesz ze mną na Gdański? | Oskar | 23 | student sztuki z teczką | 58 |
| `rozmowa.113.01` | Słyszałaś kiedyś, jak on mówi „Ratusz Arsenał”? | Wojtek | 30 | słucha zapowiedzi w metrze | 47 |
| `rozmowa.113.02` | No i co? | Beata | 30 | próbuje powtórzyć | 8 |
| `rozmowa.113.03` | On to mówi, jakby był obrażony. | Wojtek | 30 | słucha zapowiedzi w metrze | 31 |
| `rozmowa.113.04` | Normalnie mówi. „Ratusz Arsenał”. | Beata | 30 | próbuje powtórzyć | 33 |
| `rozmowa.113.05` | Nie, ty mówisz miło. On mówi: „Ratusz. Arsenał.” Jakby ci wypominał. | Wojtek | 30 | słucha zapowiedzi w metrze | 68 |
| `rozmowa.113.06` | „Ratusz… Arsenał”. | Beata | 30 | próbuje powtórzyć | 18 |
| `rozmowa.113.07` | O, bliżej. Ale jeszcze za bardzo ci zależy. | Wojtek | 30 | słucha zapowiedzi w metrze | 43 |
| `rozmowa.113.08` | Ludzie się patrzą. | Beata | 30 | próbuje powtórzyć | 18 |
| `rozmowa.113.09` | A wyobraź sobie, że to jest twój głos. Jedziesz do pracy i sam sobie mówisz, gdzie masz wysiąść. | Wojtek | 30 | słucha zapowiedzi w metrze | 96 |
| `rozmowa.113.10` | Ja i tak bym przegapiła. | Beata | 30 | próbuje powtórzyć | 24 |
| `rozmowa.113.11` | Czekaj. A my dokąd w ogóle jedziemy? | Wojtek | 30 | słucha zapowiedzi w metrze | 36 |
| `rozmowa.113.12` | …Na Ratusz.<br>czytaj: Na Ratusz. | Beata | 30 | próbuje powtórzyć | 10 |
| `rozmowa.114.01` | Trzymaj prosto, bo cieknie. | Damian | 24 | wiezie kebaby | 27 |
| `rozmowa.114.02` | Trzymam prosto. To kebab jest krzywy. | Olek | 23 | wyrównuje kebab | 37 |
| `rozmowa.114.03` | Przepraszam, tu się nie je. | Pani | 55 | pilnuje porządku | 27 |
| `rozmowa.114.04` | My nie jemy, proszę pani, my je wieziemy. Na Świętokrzyską. | Damian | 24 | wiezie kebaby | 59 |
| `rozmowa.114.05` | Kolega je. | Pani | 55 | pilnuje porządku | 10 |
| `rozmowa.114.06` | Ja tylko wyrównuję. | Olek | 23 | wyrównuje kebab | 19 |
| `rozmowa.114.07` | Boże, przepraszam panią za nich. | Natalia | 23 | przeprasza za kolegów | 32 |
| `rozmowa.114.08` | Pani też ma sos na szaliku. | Pani | 55 | pilnuje porządku | 27 |
| `rozmowa.114.09` | Gdzie? O kurwa. Przepraszam. | Natalia | 23 | przeprasza za kolegów | 28 |
| `rozmowa.114.09.czysta` | Gdzie? O kurde. Przepraszam. | Natalia | 23 | przeprasza za kolegów | 28 |
| `rozmowa.114.10` | A skąd to, jeśli można spytać? | Pan | 50 | głodny pasażer | 30 |
| `rozmowa.114.11` | Od Lessiego. | Damian | 24 | wiezie kebaby | 12 |
| `rozmowa.114.12` | Mieszany? | Pan | 50 | głodny pasażer | 9 |
| `rozmowa.114.13` | Mieszany, na cienkim. | Damian | 24 | wiezie kebaby | 21 |
| `rozmowa.114.14` | Pan ich jeszcze zachęca! | Pani | 55 | pilnuje porządku | 24 |
| `rozmowa.114.15` | Ja tylko pytam. Od rana nic nie jadłem. | Pan | 50 | głodny pasażer | 39 |
| `rozmowa.115.01` | Ty, zobacz, jaki on jest dobry. | Filip | 26 | zachwycony grajkiem | 31 |
| `rozmowa.115.02` | On tu codziennie gra to samo. | Mateusz | 27 | zna go na pamięć | 29 |
| `rozmowa.115.03` | Bo dobre. | Filip | 26 | zachwycony grajkiem | 9 |
| `rozmowa.115.04` | Teraz będzie przejście. Tu-du-dum. No. Mówiłem. | Mateusz | 27 | zna go na pamięć | 47 |
| `rozmowa.115.05` | I on to robi na wiadrze. Ja bym mu perkusję kupił. | Filip | 26 | zachwycony grajkiem | 50 |
| `rozmowa.115.06` | To mu daj dychę. | Mateusz | 27 | zna go na pamięć | 16 |
| `rozmowa.115.07` | Nie mam gotówki. Ty masz? | Filip | 26 | zachwycony grajkiem | 25 |
| `rozmowa.115.08` | Mam pięćdziesiąt. | Mateusz | 27 | zna go na pamięć | 17 |
| `rozmowa.115.09` | To daj i niech ci wyda. | Filip | 26 | zachwycony grajkiem | 23 |
| `rozmowa.115.10` | Będę człowiekowi z wiadra resztę wybierał? | Mateusz | 27 | zna go na pamięć | 42 |
| `rozmowa.115.11` | No to daj pięćdziesiąt. | Filip | 26 | zachwycony grajkiem | 23 |
| `rozmowa.115.12` | …Dobra, nie jest aż tak dobry.<br>czytaj: Dobra, nie jest aż tak dobry. | Mateusz | 27 | zna go na pamięć | 29 |
| `rozmowa.116.01` | On na mnie patrzy. | Hubert | 26 | nie wie, czy ustąpić | 18 |
| `rozmowa.116.02` | Bo chce usiąść. | Zosia | 25 | doradza mu | 15 |
| `rozmowa.116.03` | To czemu nic nie powie? | Hubert | 26 | nie wie, czy ustąpić | 23 |
| `rozmowa.116.04` | Bo jest kulturalny. | Zosia | 25 | doradza mu | 19 |
| `rozmowa.116.05` | A jak wstanę, a on się obrazi, że wygląda staro? | Hubert | 26 | nie wie, czy ustąpić | 48 |
| `rozmowa.116.06` | Ile on może mieć? | Zosia | 25 | doradza mu | 17 |
| `rozmowa.116.07` | No właśnie. Sześćdziesiąt? To mój ojciec ma sześćdziesiąt i chodzi po górach. | Hubert | 26 | nie wie, czy ustąpić | 77 |
| `rozmowa.116.08` | Wstań po prostu, jakby już jechało. | Zosia | 25 | doradza mu | 35 |
| `rozmowa.116.09` | Ale na tablicy jest sześć minut. | Hubert | 26 | nie wie, czy ustąpić | 32 |
| `rozmowa.116.10` | To się przejdziesz po peronie. | Zosia | 25 | doradza mu | 30 |
| `rozmowa.116.11` | Przepraszam, może pan chce usiąść? | Hubert | 26 | nie wie, czy ustąpić | 34 |
| `rozmowa.116.12` | Nie, nie, dziękuję. Ja tylko czytam. Ma pan plan metra za głową, a ja szukam Politechniki. | Pan | 66 | szuka stacji na planie | 90 |
| `rozmowa.117.01` | No i wczoraj było… no, bardzo intensywnie. | Klaudia | 24 | opowiada przy siostrze zakonnej | 42 |
| `rozmowa.117.02` | Do której? | Weronika | 25 | koleżanka, domyśla się | 10 |
| `rozmowa.117.03` | Do rana. Mieszkanie przy Polu Mokotowskim, pełno ludzi. I ten Marcin się tak naje… najadł. | Klaudia | 24 | opowiada przy siostrze zakonnej | 90 |
| `rozmowa.117.04` | Najadł. | Weronika | 25 | koleżanka, domyśla się | 7 |
| `rozmowa.117.05` | Bardzo się najadł. I zaczął mówić Patrycji, że ona jest… taką panią. | Klaudia | 24 | opowiada przy siostrze zakonnej | 68 |
| `rozmowa.117.06` | Jaką panią? | Weronika | 25 | koleżanka, domyśla się | 11 |
| `rozmowa.117.07` | No taką. Lekką. | Klaudia | 24 | opowiada przy siostrze zakonnej | 15 |
| `rozmowa.117.08` | O Jezu. Przepraszam. | Weronika | 25 | koleżanka, domyśla się | 20 |
| `rozmowa.117.09` | I ona mu powiedziała, żeby poszedł sobie. Daleko. | Klaudia | 24 | opowiada przy siostrze zakonnej | 49 |
| `rozmowa.117.10` | I poszedł? | Weronika | 25 | koleżanka, domyśla się | 10 |
| `rozmowa.117.11` | Poszedł. Bez butów. | Klaudia | 24 | opowiada przy siostrze zakonnej | 19 |
| `rozmowa.117.12` | W grudniu? | Siostra | 66 | zakonnica, słucha | 10 |
| `rozmowa.117.13` | …No, niestety tak, proszę siostry.<br>czytaj: No, niestety tak, proszę siostry. | Klaudia | 24 | opowiada przy siostrze zakonnej | 33 |
| `rozmowa.117.14` | A znalazł się chociaż? | Siostra | 66 | zakonnica, słucha | 22 |
| `rozmowa.117.15` | U sąsiadów. | Weronika | 25 | koleżanka, domyśla się | 11 |
| `rozmowa.117.16` | Chwała Bogu. Proszę mówić dalej, ja nie słucham. | Siostra | 66 | zakonnica, słucha | 48 |
| `rozmowa.118.01` | Nie będziemy o tym teraz rozmawiać. | On | 33 | odpisał byłej | 35 |
| `rozmowa.118.02` | Ja szeptem mówię. | Ona | 32 | kłóci się szeptem | 17 |
| `rozmowa.118.03` | Cały peron słyszy, jak szepczesz. | On | 33 | odpisał byłej | 33 |
| `rozmowa.118.04` | To powiedz mi tylko, czemu jej odpisałeś. | Ona | 32 | kłóci się szeptem | 41 |
| `rozmowa.118.05` | Bo zapytała, jak się robi rosół. | On | 33 | odpisał byłej | 32 |
| `rozmowa.118.06` | Twoja była pyta cię o rosół. | Ona | 32 | kłóci się szeptem | 28 |
| `rozmowa.118.07` | Bo robię dobry rosół. | On | 33 | odpisał byłej | 21 |
| `rozmowa.118.08` | Mnie nigdy nie zrobiłeś rosołu. | Ona | 32 | kłóci się szeptem | 31 |
| `rozmowa.118.09` | Bo ty nie lubisz zup! | On | 33 | odpisał byłej | 21 |
| `rozmowa.118.10` | Nie krzycz. | Ona | 32 | kłóci się szeptem | 11 |
| `rozmowa.118.11` | Nie krzyczę. Szeptałem głośniej. | On | 33 | odpisał byłej | 32 |
| `rozmowa.118.12` | I co jej napisałeś? | Ona | 32 | kłóci się szeptem | 19 |
| `rozmowa.118.13` | Że na małym ogniu. | On | 33 | odpisał byłej | 18 |
| `rozmowa.118.14` | No jasne. Na małym ogniu. | Ona | 32 | kłóci się szeptem | 25 |
| `rozmowa.118.15` | Czy my się serio kłócimy o rosół? | On | 33 | odpisał byłej | 33 |
| `rozmowa.118.16` | Nie. My się o nic nie kłócimy. Jadę do domu. | Ona | 32 | kłóci się szeptem | 44 |
| `rozmowa.118.17` | Racławicka jest z drugiej strony peronu. | On | 33 | odpisał byłej | 40 |
| `rozmowa.118.18` | Wiem, kurwa, gdzie jest Racławicka. | Ona | 32 | kłóci się szeptem | 35 |
| `rozmowa.118.18.czysta` | Wiem, gdzie jest Racławicka. | Ona | 32 | kłóci się szeptem | 28 |
| `rozmowa.119.01` | Dobra, przeczytaj jeszcze raz, co ona napisała. | Bartek | 27 | doradca, rządzi | 47 |
| `rozmowa.119.02` | „Spoko, to daj znać”. | Igor | 26 | pyta, co odpisać | 21 |
| `rozmowa.119.03` | Z kropką? | Bartek | 27 | doradca, rządzi | 9 |
| `rozmowa.119.04` | Bez. | Igor | 26 | pyta, co odpisać | 4 |
| `rozmowa.119.05` | To dobrze, że bez. | Rafał | 26 | rozsądny, siostra lubi termos | 18 |
| `rozmowa.119.06` | Ale „spoko” to jest średnio. | Kamil | 28 | znawca bez dziewczyny | 28 |
| `rozmowa.119.07` | Czemu średnio? | Igor | 26 | pyta, co odpisać | 14 |
| `rozmowa.119.08` | Bo „spoko” się pisze do hydraulika. | Kamil | 28 | znawca bez dziewczyny | 35 |
| `rozmowa.119.09` | A co ty jej napisałeś wcześniej? | Rafał | 26 | rozsądny, siostra lubi termos | 32 |
| `rozmowa.119.10` | Że może byśmy się zobaczyli w tygodniu, ale nie wiem, jak stoję z pracą. | Igor | 26 | pyta, co odpisać | 72 |
| `rozmowa.119.11` | O stary. | Bartek | 27 | doradca, rządzi | 8 |
| `rozmowa.119.12` | Co? | Igor | 26 | pyta, co odpisać | 3 |
| `rozmowa.119.13` | Ty jej napisałeś, że nie masz czasu. | Bartek | 27 | doradca, rządzi | 36 |
| `rozmowa.119.14` | Napisałem, że nie wiem. | Igor | 26 | pyta, co odpisać | 23 |
| `rozmowa.119.15` | No to ona ci pisze „daj znać”. Piłka jest u ciebie. | Bartek | 27 | doradca, rządzi | 51 |
| `rozmowa.119.16` | Ja bym nie odpisywał. | Kamil | 28 | znawca bez dziewczyny | 21 |
| `rozmowa.119.17` | W ogóle? | Igor | 26 | pyta, co odpisać | 8 |
| `rozmowa.119.18` | Ze dwa dni. Niech pomyśli. | Kamil | 28 | znawca bez dziewczyny | 26 |
| `rozmowa.119.19` | O czym ma myśleć? Że nie odpisał? | Rafał | 26 | rozsądny, siostra lubi termos | 33 |
| `rozmowa.119.20` | No. Mnie to działa. | Kamil | 28 | znawca bez dziewczyny | 19 |
| `rozmowa.119.21` | Na kogo? | Bartek | 27 | doradca, rządzi | 8 |
| `rozmowa.119.22` | No ogólnie. | Kamil | 28 | znawca bez dziewczyny | 11 |
| `rozmowa.119.23` | Kamil, ty ostatnią dziewczynę miałeś, jak jeszcze mieszkałeś na Wierzbnie. | Rafał | 26 | rozsądny, siostra lubi termos | 74 |
| `rozmowa.119.24` | Bo nie szukam. | Kamil | 28 | znawca bez dziewczyny | 14 |
| `rozmowa.119.25` | Igor, napisz konkretnie. Czwartek, dziewiętnasta, miejsce. | Bartek | 27 | doradca, rządzi | 58 |
| `rozmowa.119.26` | Jakie miejsce? | Igor | 26 | pyta, co odpisać | 14 |
| `rozmowa.119.27` | No jakieś fajne. | Bartek | 27 | doradca, rządzi | 16 |
| `rozmowa.119.28` | Ale jakie? | Igor | 26 | pyta, co odpisać | 10 |
| `rozmowa.119.29` | Ja nie wiem, ja nie chodzę. | Bartek | 27 | doradca, rządzi | 27 |
| `rozmowa.119.30` | Weź ją na spacer. | Rafał | 26 | rozsądny, siostra lubi termos | 17 |
| `rozmowa.119.31` | W grudniu? | Kamil | 28 | znawca bez dziewczyny | 10 |
| `rozmowa.119.32` | Z herbatą. W termosie. Dziewczyny to lubią. | Rafał | 26 | rozsądny, siostra lubi termos | 43 |
| `rozmowa.119.33` | Które? | Kamil | 28 | znawca bez dziewczyny | 6 |
| `rozmowa.119.34` | Moja siostra lubi. | Rafał | 26 | rozsądny, siostra lubi termos | 18 |
| `rozmowa.119.35` | Nie, termos odpada. Termos to jest trzecia randka. | Bartek | 27 | doradca, rządzi | 50 |
| `rozmowa.119.36` | To będzie trzecia. | Igor | 26 | pyta, co odpisać | 18 |
| `rozmowa.119.37` | Jak trzecia? To wy się już widzieliście? | Bartek | 27 | doradca, rządzi | 40 |
| `rozmowa.119.38` | No dwa razy. | Igor | 26 | pyta, co odpisać | 12 |
| `rozmowa.119.39` | I co było? | Bartek | 27 | doradca, rządzi | 10 |
| `rozmowa.119.40` | No fajnie. Całowaliśmy się na przystanku. | Igor | 26 | pyta, co odpisać | 41 |
| `rozmowa.119.41` | Chłopie. | Kamil | 28 | znawca bez dziewczyny | 8 |
| `rozmowa.119.42` | To po co ty nas w ogóle pytasz? | Rafał | 26 | rozsądny, siostra lubi termos | 31 |
| `rozmowa.119.43` | Bo napisała „spoko”. | Igor | 26 | pyta, co odpisać | 20 |
| `rozmowa.119.44` | Bo jest spoko! | Rafał | 26 | rozsądny, siostra lubi termos | 14 |
| `rozmowa.119.45` | Pisz: „Czwartek, dziewiętnasta?”. I koniec. | Bartek | 27 | doradca, rządzi | 43 |
| `rozmowa.119.46` | Z uśmiechem? | Igor | 26 | pyta, co odpisać | 12 |
| `rozmowa.119.47` | Bez. | Kamil | 28 | znawca bez dziewczyny | 4 |
| `rozmowa.119.48` | Z. | Rafał | 26 | rozsądny, siostra lubi termos | 2 |
| `rozmowa.119.49` | Bez. Uśmiech wygląda, jakbyś się bał. | Bartek | 27 | doradca, rządzi | 37 |
| `rozmowa.119.50` | Bo się boję. | Igor | 26 | pyta, co odpisać | 12 |
| `rozmowa.119.51` | To daj uśmiech. | Rafał | 26 | rozsądny, siostra lubi termos | 15 |
| `rozmowa.119.52` | Dobra. Wysłałem. | Igor | 26 | pyta, co odpisać | 16 |
| `rozmowa.119.53` | I? | Bartek | 27 | doradca, rządzi | 2 |
| `rozmowa.119.54` | No dopiero wysłałem. | Igor | 26 | pyta, co odpisać | 20 |
| `rozmowa.119.55` | Schowaj telefon. Nie patrz. | Kamil | 28 | znawca bez dziewczyny | 27 |
| `rozmowa.119.56` | Nie patrzę. | Igor | 26 | pyta, co odpisać | 11 |
| `rozmowa.119.57` | Patrzysz. | Rafał | 26 | rozsądny, siostra lubi termos | 9 |
| `rozmowa.119.58` | Pisze. Ona pisze. | Igor | 26 | pyta, co odpisać | 17 |
| `rozmowa.119.59` | Pokaż. | Bartek | 27 | doradca, rządzi | 6 |
| `rozmowa.119.60` | Przestała. | Igor | 26 | pyta, co odpisać | 10 |
| `rozmowa.119.61` | Mówiłem, żeby bez uśmiechu. | Kamil | 28 | znawca bez dziewczyny | 27 |
| `rozmowa.119.62` | Znowu pisze. O. „Super, już myślałam, że nie zapytasz”. | Igor | 26 | pyta, co odpisać | 55 |
| `rozmowa.119.63` | No i proszę. | Rafał | 26 | rozsądny, siostra lubi termos | 12 |
| `rozmowa.119.64` | Widzisz? Trzeba się nas słuchać. | Bartek | 27 | doradca, rządzi | 32 |
| `rozmowa.119.65` | I dała serduszko. | Igor | 26 | pyta, co odpisać | 17 |
| `rozmowa.119.66` | …Jakie?<br>czytaj: Jakie? | Kamil | 28 | znawca bez dziewczyny | 6 |
| `rozmowa.119.67` | Czerwone. | Igor | 26 | pyta, co odpisać | 9 |
| `rozmowa.119.68` | To jeszcze, kurwa, zapytaj, czy ma koleżankę. | Kamil | 28 | znawca bez dziewczyny | 45 |
| `rozmowa.119.68.czysta` | To jeszcze zapytaj, czy ma koleżankę. | Kamil | 28 | znawca bez dziewczyny | 37 |
| `rozmowa.120.01` | Zostało jeszcze? | Aga | 28 | dopija wino | 16 |
| `rozmowa.120.02` | Na dwa łyki. | Krzysiek | 29 | jutro ma na szóstą | 12 |
| `rozmowa.120.03` | To dopijmy, bo się wyleje. | Aga | 28 | dopija wino | 26 |
| `rozmowa.120.04` | Na ulicy nie wolno. | Krzysiek | 29 | jutro ma na szóstą | 19 |
| `rozmowa.120.05` | Przecież jesteśmy na przystanku. | Aga | 28 | dopija wino | 32 |
| `rozmowa.120.06` | Na przystanku też nie wolno. | Krzysiek | 29 | jutro ma na szóstą | 28 |
| `rozmowa.120.07` | To gdzie wolno? | Aga | 28 | dopija wino | 15 |
| `rozmowa.120.08` | W domu, na Wilanowskiej. | Krzysiek | 29 | jutro ma na szóstą | 24 |
| `rozmowa.120.09` | W domu mamy całe. | Aga | 28 | dopija wino | 17 |
| `rozmowa.120.10` | Otwarte? | Krzysiek | 29 | jutro ma na szóstą | 8 |
| `rozmowa.120.11` | Nie, ale to jest akurat kwestia chwili. | Aga | 28 | dopija wino | 39 |
| `rozmowa.120.12` | Jutro mam na szóstą. | Krzysiek | 29 | jutro ma na szóstą | 20 |
| `rozmowa.120.13` | To nie jutro, to już dzisiaj. | Aga | 28 | dopija wino | 29 |
| `rozmowa.120.14` | …Daj te dwa łyki.<br>czytaj: Daj te dwa łyki. | Krzysiek | 29 | jutro ma na szóstą | 16 |
| `rozmowa.121.01` | Nie mów nic przez chwilę. | Ona | 33 | ma migrenę | 25 |
| `rozmowa.121.02` | Migrena? | On | 34 | sypie poradami | 8 |
| `rozmowa.121.03` | Mhm. | Ona | 33 | ma migrenę | 4 |
| `rozmowa.121.04` | A piłaś wodę? | On | 34 | sypie poradami | 13 |
| `rozmowa.121.05` | Piłam. | Ona | 33 | ma migrenę | 6 |
| `rozmowa.121.06` | Bo to często jest magnez. | On | 34 | sypie poradami | 25 |
| `rozmowa.121.07` | Proszę cię. | Ona | 33 | ma migrenę | 11 |
| `rozmowa.121.08` | Albo kark. Stań prosto. | On | 34 | sypie poradami | 23 |
| `rozmowa.121.09` | Stoję. | Ona | 33 | ma migrenę | 6 |
| `rozmowa.121.10` | Podobno pomaga, jak się włoży nogi do ciepłej wody. | On | 34 | sypie poradami | 51 |
| `rozmowa.121.11` | Na ulicy? | Ona | 33 | ma migrenę | 9 |
| `rozmowa.121.12` | Nie no, w domu. Albo mrożony groszek na czoło. Albo na odwrót. | On | 34 | sypie poradami | 62 |
| `rozmowa.121.13` | Co na odwrót? | Ona | 33 | ma migrenę | 13 |
| `rozmowa.121.14` | Groszek na nogi. Nie pamiętam. | On | 34 | sypie poradami | 30 |
| `rozmowa.121.15` | Masz tabletkę? | Ona | 33 | ma migrenę | 14 |
| `rozmowa.121.16` | Mam w domu, na Służewie. Ale mogę ci wysłać artykuł. | On | 34 | sypie poradami | 52 |
| `rozmowa.122.01` | Piłeś dzisiaj wodę? | Marek | 27 | troskliwy kolega | 19 |
| `rozmowa.122.02` | Piłem kawę. | Dominik | 28 | skacowany | 11 |
| `rozmowa.122.03` | A wodę? | Marek | 27 | troskliwy kolega | 7 |
| `rozmowa.122.04` | W kawie jest woda. | Dominik | 28 | skacowany | 18 |
| `rozmowa.122.05` | A wczoraj? | Marek | 27 | troskliwy kolega | 10 |
| `rozmowa.122.06` | Wczoraj był lód. | Dominik | 28 | skacowany | 16 |
| `rozmowa.122.07` | Lód w czym? | Marek | 27 | troskliwy kolega | 11 |
| `rozmowa.122.08` | W drinku. | Dominik | 28 | skacowany | 9 |
| `rozmowa.122.09` | Stary, ty masz usta jak papier ścierny. | Marek | 27 | troskliwy kolega | 39 |
| `rozmowa.122.10` | Bo wieje. | Dominik | 28 | skacowany | 9 |
| `rozmowa.122.11` | Nie wieje. | Marek | 27 | troskliwy kolega | 10 |
| `rozmowa.122.12` | Na Ursynowie wieje. | Dominik | 28 | skacowany | 19 |
| `rozmowa.122.13` | Masz, jest pół butelki. | Marek | 27 | troskliwy kolega | 23 |
| `rozmowa.122.14` | …O kurwa.<br>czytaj: O kurwa. | Dominik | 28 | skacowany | 8 |
| `rozmowa.122.14.czysta` | …O kurde.<br>czytaj: O kurde. | Dominik | 28 | skacowany | 8 |
| `rozmowa.122.15` | Co? | Marek | 27 | troskliwy kolega | 3 |
| `rozmowa.122.16` | Jakie to jest dobre. | Dominik | 28 | skacowany | 20 |
| `rozmowa.123.01` | Ja mam już wszystkiego dosyć. | Patryk | 29 | był u fryzjera | 29 |
| `rozmowa.123.02` | Co się stało? | Sylwia | 30 | szuka głębszego powodu | 13 |
| `rozmowa.123.03` | Nic. Ogólnie. Życie. | Patryk | 29 | był u fryzjera | 20 |
| `rozmowa.123.04` | W pracy coś? | Sylwia | 30 | szuka głębszego powodu | 12 |
| `rozmowa.123.05` | W pracy dobrze. | Patryk | 29 | był u fryzjera | 15 |
| `rozmowa.123.06` | Z Anką? | Sylwia | 30 | szuka głębszego powodu | 7 |
| `rozmowa.123.07` | Z Anką też dobrze. | Patryk | 29 | był u fryzjera | 18 |
| `rozmowa.123.08` | No to co? | Sylwia | 30 | szuka głębszego powodu | 9 |
| `rozmowa.123.09` | Patrzę rano w lustro i myślę: kto to jest? | Patryk | 29 | był u fryzjera | 42 |
| `rozmowa.123.10` | Ale tak głębiej? | Sylwia | 30 | szuka głębszego powodu | 16 |
| `rozmowa.123.11` | Nie, no z boku. Tu mi odstaje. | Patryk | 29 | był u fryzjera | 30 |
| `rozmowa.123.12` | …Patryk, czy tobie chodzi o włosy?<br>czytaj: Patryk, czy tobie chodzi o włosy? | Sylwia | 30 | szuka głębszego powodu | 33 |
| `rozmowa.123.13` | Byłem w sobotę, na Stokłosach. Mówię: tylko końcówki. | Patryk | 29 | był u fryzjera | 53 |
| `rozmowa.123.14` | No końcówki akurat zostawił. | Sylwia | 30 | szuka głębszego powodu | 28 |
| `rozmowa.123.15` | Widzisz? Ty też. | Patryk | 29 | był u fryzjera | 16 |
| `rozmowa.124.01` | Od poniedziałku nie piję. | Radosław | 41 | rzuca picie od poniedziałku | 25 |
| `rozmowa.124.02` | Ja też. | Sebastian | 40 | on też | 7 |
| `rozmowa.124.03` | Ale serio. | Radosław | 41 | rzuca picie od poniedziałku | 10 |
| `rozmowa.124.04` | Ja też serio. Cały miesiąc. | Sebastian | 40 | on też | 27 |
| `rozmowa.124.05` | Dzisiaj co mamy? | Radosław | 41 | rzuca picie od poniedziałku | 16 |
| `rozmowa.124.06` | Środę. | Sebastian | 40 | on też | 6 |
| `rozmowa.124.07` | Czyli zostaje czwartek, piątek i sobota. | Radosław | 41 | rzuca picie od poniedziałku | 40 |
| `rozmowa.124.08` | I niedziela. | Sebastian | 40 | on też | 12 |
| `rozmowa.124.09` | W niedzielę to już spokojnie. | Radosław | 41 | rzuca picie od poniedziałku | 29 |
| `rozmowa.124.10` | No spokojnie, po jednym. | Sebastian | 40 | on też | 24 |
| `rozmowa.124.11` | A w następny wtorek nie jedziemy na Imielin? Do Gośki, na urodziny? | Radosław | 41 | rzuca picie od poniedziałku | 67 |
| `rozmowa.124.12` | …Jedziemy.<br>czytaj: Jedziemy. | Sebastian | 40 | on też | 9 |
| `rozmowa.124.13` | No to od środy. | Radosław | 41 | rzuca picie od poniedziałku | 15 |
| `rozmowa.124.14` | Środa jest dobra. Taki środek. | Sebastian | 40 | on też | 30 |
| `rozmowa.125.01` | Bardzo ładna była ta osiemnastka. | Mama | 52 | zachwycona osiemnastką | 33 |
| `rozmowa.125.02` | Mamo, ciszej. Strasznie boli mnie głowa, a my jeszcze musimy dojechać na Natolin. | Syn | 23 | boli go głowa | 81 |
| `rozmowa.125.03` | Ja mówię normalnie. | Mama | 52 | zachwycona osiemnastką | 19 |
| `rozmowa.125.04` | Wiem. | Syn | 23 | boli go głowa | 5 |
| `rozmowa.125.05` | Wujek Leszek tak ładnie śpiewał. | Mama | 52 | zachwycona osiemnastką | 32 |
| `rozmowa.125.06` | Mhm. | Syn | 23 | boli go głowa | 4 |
| `rozmowa.125.07` | Ty też śpiewałeś. | Mama | 52 | zachwycona osiemnastką | 17 |
| `rozmowa.125.08` | Co ja śpiewałem? | Syn | 23 | boli go głowa | 16 |
| `rozmowa.125.09` | Z wujkiem. Na krześle. | Mama | 52 | zachwycona osiemnastką | 22 |
| `rozmowa.125.10` | Na krześle siedziałem? | Syn | 23 | boli go głowa | 22 |
| `rozmowa.125.11` | Stałeś. | Mama | 52 | zachwycona osiemnastką | 7 |
| `rozmowa.125.12` | O Boże. | Syn | 23 | boli go głowa | 7 |
| `rozmowa.125.13` | Ciocia ma wszystko nagrane. Wyśle na grupę. | Mama | 52 | zachwycona osiemnastką | 43 |
| `rozmowa.125.14` | Na którą grupę? | Syn | 23 | boli go głowa | 15 |
| `rozmowa.125.15` | Na rodzinną. Babcia już dała serduszko. | Mama | 52 | zachwycona osiemnastką | 39 |
| `rozmowa.126.01` | Ty. Ty, wstawaj. | Emil | 31 | obudził się pierwszy | 16 |
| `rozmowa.126.02` | Co jest? Kabaty? | Norbert | 30 | spóźniony na urodziny Gośki | 16 |
| `rozmowa.126.03` | Centrum. | Emil | 31 | obudził się pierwszy | 8 |
| `rozmowa.126.04` | Jak Centrum? Przecież już jechaliśmy. | Norbert | 30 | spóźniony na urodziny Gośki | 37 |
| `rozmowa.126.05` | Nie jechaliśmy. My tu usiedliśmy, żeby poczekać na metro. | Emil | 31 | obudził się pierwszy | 57 |
| `rozmowa.126.06` | I co? | Norbert | 30 | spóźniony na urodziny Gośki | 5 |
| `rozmowa.126.07` | I poczekaliśmy. | Emil | 31 | obudził się pierwszy | 15 |
| `rozmowa.126.08` | Długo? | Norbert | 30 | spóźniony na urodziny Gośki | 6 |
| `rozmowa.126.09` | Jest za dwadzieścia pierwsza. | Emil | 31 | obudził się pierwszy | 29 |
| `rozmowa.126.10` | A usiedliśmy? | Norbert | 30 | spóźniony na urodziny Gośki | 13 |
| `rozmowa.126.11` | Przed jedenastą. | Emil | 31 | obudził się pierwszy | 16 |
| `rozmowa.126.12` | O kurwa. I ani jedno nie przyjechało? | Norbert | 30 | spóźniony na urodziny Gośki | 37 |
| `rozmowa.126.12.czysta` | O rany. I ani jedno nie przyjechało? | Norbert | 30 | spóźniony na urodziny Gośki | 36 |
| `rozmowa.126.13` | Norbert. Wszystkie przyjechały. | Emil | 31 | obudził się pierwszy | 31 |
| `rozmowa.126.14` | To czemu mnie nie obudziłeś? | Norbert | 30 | spóźniony na urodziny Gośki | 28 |
| `rozmowa.126.15` | Bo spałem. | Emil | 31 | obudził się pierwszy | 10 |
| `rozmowa.126.16` | Miałeś nie spać. | Norbert | 30 | spóźniony na urodziny Gośki | 16 |
| `rozmowa.126.17` | Ja nie spałem od razu. Ja najpierw zamknąłem oczy. | Emil | 31 | obudził się pierwszy | 50 |
| `rozmowa.126.18` | Gośka dzwoniła? | Norbert | 30 | spóźniony na urodziny Gośki | 15 |
| `rozmowa.126.19` | Siedem razy. | Emil | 31 | obudził się pierwszy | 12 |
| `rozmowa.126.20` | Do ciebie? | Norbert | 30 | spóźniony na urodziny Gośki | 10 |
| `rozmowa.126.21` | Do ciebie. Trzymasz telefon w ręku. | Emil | 31 | obudził się pierwszy | 35 |
| `rozmowa.126.22` | …I co ja jej powiem?<br>czytaj: I co ja jej powiem? | Norbert | 30 | spóźniony na urodziny Gośki | 19 |
| `rozmowa.126.23` | Prawdę. | Emil | 31 | obudził się pierwszy | 7 |
| `rozmowa.126.24` | Że zasnąłem na ławce? W jej urodziny? | Norbert | 30 | spóźniony na urodziny Gośki | 37 |
| `rozmowa.126.25` | To powiedz, że metro się zepsuło. | Emil | 31 | obudził się pierwszy | 33 |
| `rozmowa.126.26` | Ona mieszka przy stacji. Widzi, czy ludzie wychodzą. | Norbert | 30 | spóźniony na urodziny Gośki | 52 |
| `rozmowa.126.27` | Z okna? | Emil | 31 | obudził się pierwszy | 7 |
| `rozmowa.126.28` | Z balkonu. Pali i patrzy. | Norbert | 30 | spóźniony na urodziny Gośki | 25 |
| `rozmowa.126.29` | To powiedz, że ja zasłabłem. | Emil | 31 | obudził się pierwszy | 28 |
| `rozmowa.126.30` | A zasłabłeś? | Norbert | 30 | spóźniony na urodziny Gośki | 12 |
| `rozmowa.126.31` | Trochę. | Emil | 31 | obudził się pierwszy | 7 |
| `rozmowa.126.32` | Czekaj, napisała. | Norbert | 30 | spóźniony na urodziny Gośki | 17 |
| `rozmowa.126.33` | Co? | Emil | 31 | obudził się pierwszy | 3 |
| `rozmowa.126.34` | „Słodko śpicie”. | Norbert | 30 | spóźniony na urodziny Gośki | 16 |
| `rozmowa.126.35` | Skąd ona wie? | Emil | 31 | obudził się pierwszy | 13 |
| `rozmowa.126.36` | Jest zdjęcie. | Norbert | 30 | spóźniony na urodziny Gośki | 13 |
| `rozmowa.126.37` | Pokaż. Boże, ja mam otwarte usta. | Emil | 31 | obudził się pierwszy | 33 |
| `rozmowa.126.38` | A ja mam głowę na twoim ramieniu. | Norbert | 30 | spóźniony na urodziny Gośki | 33 |
| `rozmowa.126.39` | Kto to zrobił? | Emil | 31 | obudził się pierwszy | 14 |
| `rozmowa.126.40` | Jej siostra. Wsiadała tutaj. | Norbert | 30 | spóźniony na urodziny Gośki | 28 |
| `rozmowa.126.41` | I nas nie obudziła? | Emil | 31 | obudził się pierwszy | 19 |
| `rozmowa.126.42` | Pisze, że budziła. Że jej pomachałeś. | Norbert | 30 | spóźniony na urodziny Gośki | 37 |
| `rozmowa.126.43` | Ja? | Emil | 31 | obudził się pierwszy | 3 |
| `rozmowa.126.44` | Przez sen. I powiedziałeś, że dziękujesz, nie potrzebujesz paragonu. | Norbert | 30 | spóźniony na urodziny Gośki | 68 |
| `rozmowa.126.45` | …To jest możliwe.<br>czytaj: To jest możliwe. | Emil | 31 | obudził się pierwszy | 16 |
| `rozmowa.126.46` | A gdzie jest tort? | Norbert | 30 | spóźniony na urodziny Gośki | 18 |
| `rozmowa.126.47` | Jaki tort? | Emil | 31 | obudził się pierwszy | 10 |
| `rozmowa.126.48` | Emil. Mieliśmy tort. | Norbert | 30 | spóźniony na urodziny Gośki | 20 |
| `rozmowa.126.49` | Nie siedzisz na nim? | Emil | 31 | obudził się pierwszy | 20 |
| `rozmowa.126.50` | Nie siedzę. Stał tu. | Norbert | 30 | spóźniony na urodziny Gośki | 20 |
| `rozmowa.126.51` | To może siostra wzięła. | Emil | 31 | obudził się pierwszy | 23 |
| `rozmowa.126.52` | Pisze, że wzięła. I że już zjedli. | Norbert | 30 | spóźniony na urodziny Gośki | 34 |
| `rozmowa.126.53` | Dobry był? | Emil | 31 | obudził się pierwszy | 10 |
| `rozmowa.126.54` | Pyta, czy jeszcze przyjedziemy. | Norbert | 30 | spóźniony na urodziny Gośki | 31 |
| `rozmowa.126.55` | No jedziemy. Za cztery minuty mamy. | Emil | 31 | obudził się pierwszy | 35 |
| `rozmowa.126.56` | Ale tym razem stoimy. | Norbert | 30 | spóźniony na urodziny Gośki | 21 |
| `rozmowa.126.57` | Stoimy. | Emil | 31 | obudził się pierwszy | 7 |
| `rozmowa.126.58` | …Ja tylko na sekundę usiądę.<br>czytaj: Ja tylko na sekundę usiądę. | Norbert | 30 | spóźniony na urodziny Gośki | 27 |
| `rozmowa.127.01` | Znowu dzwoni. | Ewa | 36 | ukrywa się przed mamą | 13 |
| `rozmowa.127.02` | Nie odbieraj. | Piotrek | 34 | dorosły syn, boi się | 13 |
| `rozmowa.127.03` | Czwarty raz. | Ewa | 36 | ukrywa się przed mamą | 12 |
| `rozmowa.127.04` | Najpierw ustalmy, gdzie byliśmy. | Piotrek | 34 | dorosły syn, boi się | 32 |
| `rozmowa.127.05` | U Kingi, na Wileńskim. | Ewa | 36 | ukrywa się przed mamą | 22 |
| `rozmowa.127.06` | U Kingi byliśmy w zeszłym tygodniu. | Piotrek | 34 | dorosły syn, boi się | 35 |
| `rozmowa.127.07` | To znowu. | Ewa | 36 | ukrywa się przed mamą | 9 |
| `rozmowa.127.08` | A jak zadzwoni do mamy Kingi? | Piotrek | 34 | dorosły syn, boi się | 29 |
| `rozmowa.127.09` | To w kinie. | Ewa | 36 | ukrywa się przed mamą | 11 |
| `rozmowa.127.10` | Na czym? | Piotrek | 34 | dorosły syn, boi się | 8 |
| `rozmowa.127.11` | Na czymś długim. | Ewa | 36 | ukrywa się przed mamą | 16 |
| `rozmowa.127.12` | Ewa, ja mam trzydzieści cztery lata. | Piotrek | 34 | dorosły syn, boi się | 36 |
| `rozmowa.127.13` | I co z tego? | Ewa | 36 | ukrywa się przed mamą | 12 |
| `rozmowa.127.14` | No właściwie nic. Odbierz, ale nie mów, że jestem z tobą. | Piotrek | 34 | dorosły syn, boi się | 57 |
| `rozmowa.127.15` | Halo, mamuś? Tak. Tak, Piotrek jest ze mną. | Ewa | 36 | ukrywa się przed mamą | 43 |
| `rozmowa.128.01` | Tam, gdzie teraz jest Stadion Narodowy, to był stadion. | Tata | 43 | opowiada o bazarze na stadionie | 55 |
| `rozmowa.128.02` | Aha. | Syn | 10 | nie zna płyt | 4 |
| `rozmowa.128.03` | Ale inny. I na nim był bazar. Tam się wszystko kupowało. | Tata | 43 | opowiada o bazarze na stadionie | 56 |
| `rozmowa.128.04` | Co na przykład? | Syn | 10 | nie zna płyt | 15 |
| `rozmowa.128.05` | Gry. Płyty. | Tata | 43 | opowiada o bazarze na stadionie | 11 |
| `rozmowa.128.06` | Jakie płyty? | Syn | 10 | nie zna płyt | 12 |
| `rozmowa.128.07` | No z muzyką. Srebrne. | Tata | 43 | opowiada o bazarze na stadionie | 21 |
| `rozmowa.128.08` | I to się podłączało? | Syn | 10 | nie zna płyt | 20 |
| `rozmowa.128.09` | Wkładało się. | Tata | 43 | opowiada o bazarze na stadionie | 13 |
| `rozmowa.128.10` | A jak chciałeś jedną piosenkę? | Syn | 10 | nie zna płyt | 30 |
| `rozmowa.128.11` | To kupowałeś całą płytę. | Tata | 43 | opowiada o bazarze na stadionie | 24 |
| `rozmowa.128.12` | A jak była słaba? | Syn | 10 | nie zna płyt | 17 |
| `rozmowa.128.13` | To ją lubiłeś, bo zapłaciłeś. | Tata | 43 | opowiada o bazarze na stadionie | 29 |
| `rozmowa.128.14` | A one były legalne? | Syn | 10 | nie zna płyt | 19 |
| `rozmowa.128.15` | …Mama nam mówiła, żeby być na drugą, tak?<br>czytaj: Mama nam mówiła, żeby być na drugą, tak? | Tata | 43 | opowiada o bazarze na stadionie | 40 |
| `rozmowa.129.01` | Ja już nie używam telefonu. | Kajetan | 24 | wrócił z festiwalu bez telefonu | 27 |
| `rozmowa.129.02` | W ogóle? | Hania | 24 | zadaje proste pytania | 8 |
| `rozmowa.129.03` | Od festiwalu. Pięć dni. Zupełnie inaczej się oddycha. | Kajetan | 24 | wrócił z festiwalu bez telefonu | 53 |
| `rozmowa.129.04` | A gdzie go masz? | Hania | 24 | zadaje proste pytania | 16 |
| `rozmowa.129.05` | Zgubiłem. Chyba przy Koperniku. | Kajetan | 24 | wrócił z festiwalu bez telefonu | 31 |
| `rozmowa.129.06` | Czyli go nie używasz, bo go nie masz. | Hania | 24 | zadaje proste pytania | 37 |
| `rozmowa.129.07` | To jest to samo, tylko świadomie. | Kajetan | 24 | wrócił z festiwalu bez telefonu | 33 |
| `rozmowa.129.08` | I co, dobrze ci? | Hania | 24 | zadaje proste pytania | 16 |
| `rozmowa.129.09` | Świetnie. Która jest godzina? | Kajetan | 24 | wrócił z festiwalu bez telefonu | 29 |
| `rozmowa.129.10` | Dwadzieścia po. | Hania | 24 | zadaje proste pytania | 15 |
| `rozmowa.129.11` | Po której? | Kajetan | 24 | wrócił z festiwalu bez telefonu | 10 |
| `rozmowa.129.12` | Po trzeciej. | Hania | 24 | zadaje proste pytania | 12 |
| `rozmowa.129.13` | A sprawdzisz mi, czy mi mama nie pisała? | Kajetan | 24 | wrócił z festiwalu bez telefonu | 40 |
| `rozmowa.130.01` | O nie, idzie do nas. | Ona | 30 | żal jej grajka | 20 |
| `rozmowa.130.02` | Patrz w podłogę. | On | 32 | szuka wzrokiem podłogi | 16 |
| `rozmowa.130.03` | Ale on ładnie gra. | Ona | 30 | żal jej grajka | 18 |
| `rozmowa.130.04` | Ładnie, ale ja nie mam drobnych. | On | 32 | szuka wzrokiem podłogi | 32 |
| `rozmowa.130.05` | Ja mam dwa złote i guzik. | Ona | 30 | żal jej grajka | 25 |
| `rozmowa.130.06` | Nie dawaj mu guzika. | On | 32 | szuka wzrokiem podłogi | 20 |
| `rozmowa.130.07` | Przepraszam pana, naprawdę ładne, ale nie mamy gotówki. | Ona | 30 | żal jej grajka | 55 |
| `rozmowa.130.08` | Może być kartą. | Grajek | 52 | akordeonista z terminalem | 15 |
| `rozmowa.130.09` | Ma pan terminal? | On | 32 | szuka wzrokiem podłogi | 16 |
| `rozmowa.130.10` | Zbliżeniowo. | Grajek | 52 | akordeonista z terminalem | 12 |
| `rozmowa.130.11` | No to teraz już musisz. | Ona | 30 | żal jej grajka | 23 |
| `rozmowa.130.12` | Ile się daje? | On | 32 | szuka wzrokiem podłogi | 13 |
| `rozmowa.130.13` | Na Uniwersytecie dają dziesięć. | Grajek | 52 | akordeonista z terminalem | 31 |
| `rozmowa.130.14` | To pięć. | On | 32 | szuka wzrokiem podłogi | 8 |
| `rozmowa.130.15` | Potwierdzenie wydrukować? | Grajek | 52 | akordeonista z terminalem | 25 |
| `rozmowa.131.01` | Mam plamę. | Darek | 26 | ma plamę przed rozmową o pracę | 10 |
| `rozmowa.131.02` | Gdzie? O Jezu. | Justyna | 27 | ratuje sytuację | 14 |
| `rozmowa.131.03` | Duża? | Darek | 26 | ma plamę przed rozmową o pracę | 5 |
| `rozmowa.131.04` | Co to jest? | Justyna | 27 | ratuje sytuację | 11 |
| `rozmowa.131.05` | Ostry. | Darek | 26 | ma plamę przed rozmową o pracę | 6 |
| `rozmowa.131.06` | Po co jadłeś kebab przed rozmową o pracę? | Justyna | 27 | ratuje sytuację | 41 |
| `rozmowa.131.07` | Bo byłem głodny ze stresu. | Darek | 26 | ma plamę przed rozmową o pracę | 26 |
| `rozmowa.131.08` | O której masz? | Justyna | 27 | ratuje sytuację | 14 |
| `rozmowa.131.09` | Za dwadzieścia minut. Na Rondzie ONZ. | Darek | 26 | ma plamę przed rozmową o pracę | 37 |
| `rozmowa.131.10` | Odwróć bluzę na drugą stronę. | Justyna | 27 | ratuje sytuację | 29 |
| `rozmowa.131.11` | Metka będzie z przodu. | Darek | 26 | ma plamę przed rozmową o pracę | 22 |
| `rozmowa.131.12` | To załóż moją. | Justyna | 27 | ratuje sytuację | 14 |
| `rozmowa.131.13` | Justyna, tu jest napisane „Królowa”. | Darek | 26 | ma plamę przed rozmową o pracę | 36 |
| `rozmowa.131.14` | A na jakie stanowisko idziesz? | Justyna | 27 | ratuje sytuację | 30 |
| `rozmowa.131.15` | Młodszy analityk. | Darek | 26 | ma plamę przed rozmową o pracę | 17 |
| `rozmowa.131.16` | No to mierz wyżej. | Justyna | 27 | ratuje sytuację | 18 |
| `rozmowa.132.01` | Dzisiaj wychodzę o szesnastej. | Aneta | 37 | dziś wychodzi o szesnastej | 30 |
| `rozmowa.132.02` | Ja też. Punkt szesnasta. | Robert | 41 | on też, punktualnie | 24 |
| `rozmowa.132.03` | Nie obchodzi mnie, kto co przyśle. | Aneta | 37 | dziś wychodzi o szesnastej | 34 |
| `rozmowa.132.04` | Zamykam laptopa, metro, Rondo Daszyńskiego, dom. | Robert | 41 | on też, punktualnie | 48 |
| `rozmowa.132.05` | Wczoraj też tak mówiliśmy. | Aneta | 37 | dziś wychodzi o szesnastej | 26 |
| `rozmowa.132.06` | Wczoraj to była sytuacja. | Robert | 41 | on też, punktualnie | 25 |
| `rozmowa.132.07` | Jaka? | Aneta | 37 | dziś wychodzi o szesnastej | 5 |
| `rozmowa.132.08` | No ten raport. | Robert | 41 | on też, punktualnie | 14 |
| `rozmowa.132.09` | A dzisiaj? | Aneta | 37 | dziś wychodzi o szesnastej | 10 |
| `rozmowa.132.10` | Dzisiaj są poprawki do raportu. | Robert | 41 | on też, punktualnie | 31 |
| `rozmowa.132.11` | Czyli siedemnasta. | Aneta | 37 | dziś wychodzi o szesnastej | 18 |
| `rozmowa.132.12` | Siedemnasta trzydzieści. Ale płaszcz już będę miał na sobie. | Robert | 41 | on też, punktualnie | 60 |
| `rozmowa.133.01` | Nie mogę dzisiaj, mam spotkanie z inwestorem. | Iwo | 22 | student z prezentacją startupu | 45 |
| `rozmowa.133.02` | Z jakim inwestorem? | Kuba | 22 | student, dopytuje | 19 |
| `rozmowa.133.03` | No z ojcem Bartka. | Iwo | 22 | student z prezentacją startupu | 18 |
| `rozmowa.133.04` | A co wy w ogóle robicie? | Kuba | 22 | student, dopytuje | 24 |
| `rozmowa.133.05` | Łączymy ludzi. | Iwo | 22 | student z prezentacją startupu | 14 |
| `rozmowa.133.06` | Z kim? | Kuba | 22 | student, dopytuje | 6 |
| `rozmowa.133.07` | Z rozwiązaniami. | Iwo | 22 | student z prezentacją startupu | 16 |
| `rozmowa.133.08` | Ale jakimi? | Kuba | 22 | student, dopytuje | 11 |
| `rozmowa.133.09` | To zależy od człowieka. | Iwo | 22 | student z prezentacją startupu | 23 |
| `rozmowa.133.10` | Iwo, co to jest? To jest aplikacja? | Kuba | 22 | student, dopytuje | 35 |
| `rozmowa.133.11` | Na razie to jest prezentacja. | Iwo | 22 | student z prezentacją startupu | 29 |
| `rozmowa.133.12` | I ile macie użytkowników? | Kuba | 22 | student, dopytuje | 25 |
| `rozmowa.133.13` | Trzech. Ale zaangażowanych. | Iwo | 22 | student z prezentacją startupu | 27 |
| `rozmowa.133.14` | Ty, Bartek i kto? | Kuba | 22 | student, dopytuje | 17 |
| `rozmowa.133.15` | …Ojciec Bartka.<br>czytaj: Ojciec Bartka. | Iwo | 22 | student z prezentacją startupu | 14 |
| `rozmowa.134.01` | Ktoś napisał, że w sali dwieście cztery. | Gabi | 21 | studentka, szuka sali | 40 |
| `rozmowa.134.02` | A Michał pisał, że online. | Pola | 22 | studentka, przewija grupę | 26 |
| `rozmowa.134.03` | Michał rzucił studia w listopadzie. | Gabi | 21 | studentka, szuka sali | 35 |
| `rozmowa.134.04` | To czemu dalej pisze na grupie? | Pola | 22 | studentka, przewija grupę | 31 |
| `rozmowa.134.05` | Nie wiem, z sentymentu. | Gabi | 21 | studentka, szuka sali | 23 |
| `rozmowa.134.06` | O, ktoś dał ankietę. „Gdzie jest egzamin?” | Pola | 22 | studentka, przewija grupę | 42 |
| `rozmowa.134.07` | I co wygrywa? | Gabi | 21 | studentka, szuka sali | 13 |
| `rozmowa.134.08` | „Też nie wiem.” Osiemdziesiąt siedem głosów. | Pola | 22 | studentka, przewija grupę | 44 |
| `rozmowa.134.09` | To zadzwońmy do dziekanatu. | Gabi | 21 | studentka, szuka sali | 27 |
| `rozmowa.134.10` | Dziekanat jest czynny we wtorki. | Pola | 22 | studentka, przewija grupę | 32 |
| `rozmowa.134.11` | Dzisiaj jest wtorek. | Gabi | 21 | studentka, szuka sali | 20 |
| `rozmowa.134.12` | Od dziesiątej do dziesiątej trzydzieści. | Pola | 22 | studentka, przewija grupę | 40 |
| `rozmowa.134.13` | Która jest? | Gabi | 21 | studentka, szuka sali | 11 |
| `rozmowa.134.14` | Trzydzieści jeden. | Pola | 22 | studentka, przewija grupę | 18 |
| `rozmowa.134.15` | Kurwa mać. | Gabi | 21 | studentka, szuka sali | 10 |
| `rozmowa.134.15.czysta` | No nie wierzę. | Gabi | 21 | studentka, szuka sali | 14 |
| `rozmowa.135.01` | Pokaż jeszcze raz. | Antek | 17 | licealista, dopytuje | 18 |
| `rozmowa.135.02` | Nie rzucaj tym tak po oczach. | Stasiek | 17 | licealista z lewą legitymacją | 29 |
| `rozmowa.135.03` | Stary, ty na tym zdjęciu masz osiem lat. | Witek | 17 | licealista, śmieje się ze zdjęcia | 40 |
| `rozmowa.135.04` | Dziewięć. | Stasiek | 17 | licealista z lewą legitymacją | 9 |
| `rozmowa.135.05` | A tu pisze, że masz dwadzieścia jeden. | Antek | 17 | licealista, dopytuje | 38 |
| `rozmowa.135.06` | Bo się nie starzeję. | Stasiek | 17 | licealista z lewą legitymacją | 20 |
| `rozmowa.135.07` | To jest zdjęcie z komunii? | Witek | 17 | licealista, śmieje się ze zdjęcia | 26 |
| `rozmowa.135.08` | Skąd wiesz? | Stasiek | 17 | licealista z lewą legitymacją | 11 |
| `rozmowa.135.09` | Bo masz świecę. | Witek | 17 | licealista, śmieje się ze zdjęcia | 15 |
| `rozmowa.135.10` | Ile za to dałeś? | Antek | 17 | licealista, dopytuje | 16 |
| `rozmowa.135.11` | Dwie stówy. | Stasiek | 17 | licealista z lewą legitymacją | 11 |
| `rozmowa.135.12` | I co, działa gdzieś? | Antek | 17 | licealista, dopytuje | 20 |
| `rozmowa.135.13` | W kinie mi dali zniżkę. | Stasiek | 17 | licealista z lewą legitymacją | 23 |
| `rozmowa.135.14` | Jaką? | Witek | 17 | licealista, śmieje się ze zdjęcia | 5 |
| `rozmowa.135.15` | Dziecięcą. | Stasiek | 17 | licealista z lewą legitymacją | 10 |
| `rozmowa.136.01` | Wczoraj otwieram lodówkę, a tam każde jajko podpisane. | Sara | 23 | współlokatorka z podpisanym jajkiem | 54 |
| `rozmowa.136.02` | Jak podpisane? | Milena | 24 | współlokatorka, rozsądna | 14 |
| `rozmowa.136.03` | „Magda”. Długopisem. Na każdym. | Sara | 23 | współlokatorka z podpisanym jajkiem | 31 |
| `rozmowa.136.04` | Bo jej zjadłaś jedno. | Milena | 24 | współlokatorka, rozsądna | 21 |
| `rozmowa.136.05` | Jedno! W marcu! | Sara | 23 | współlokatorka z podpisanym jajkiem | 15 |
| `rozmowa.136.06` | No to zapamiętała. | Milena | 24 | współlokatorka, rozsądna | 18 |
| `rozmowa.136.07` | Ale to nie koniec. Papier toaletowy też ma podpisany. | Sara | 23 | współlokatorka z podpisanym jajkiem | 53 |
| `rozmowa.136.08` | Rolkę? | Milena | 24 | współlokatorka, rozsądna | 6 |
| `rozmowa.136.09` | Listki. | Sara | 23 | współlokatorka z podpisanym jajkiem | 7 |
| `rozmowa.136.10` | Nie wierzę. | Milena | 24 | współlokatorka, rozsądna | 11 |
| `rozmowa.136.11` | Pierwsze trzy. Dalej jej się chyba znudziło. | Sara | 23 | współlokatorka z podpisanym jajkiem | 44 |
| `rozmowa.136.12` | Porozmawiaj z nią normalnie. | Milena | 24 | współlokatorka, rozsądna | 28 |
| `rozmowa.136.13` | Próbowałam. Zostawiła mi kartkę, że nie ma jej w domu. | Sara | 23 | współlokatorka z podpisanym jajkiem | 54 |
| `rozmowa.136.14` | I co? | Milena | 24 | współlokatorka, rozsądna | 5 |
| `rozmowa.136.15` | I słyszałam, jak ją pisze. | Sara | 23 | współlokatorka z podpisanym jajkiem | 26 |
| `rozmowa.137.01` | Jak magisterka? | Kamil | 24 | kolega przy stoliku | 15 |
| `rozmowa.137.02` | Mam tytuł. | Mateusz | 25 | pisze magisterkę od października | 10 |
| `rozmowa.137.03` | No i? | Kamil | 24 | kolega przy stoliku | 5 |
| `rozmowa.137.04` | I spis treści. | Mateusz | 25 | pisze magisterkę od października | 14 |
| `rozmowa.137.05` | A treść? | Kamil | 24 | kolega przy stoliku | 8 |
| `rozmowa.137.06` | Będzie zgodna ze spisem. | Mateusz | 25 | pisze magisterkę od października | 24 |
| `rozmowa.137.07` | Kiedy oddajesz? | Kamil | 24 | kolega przy stoliku | 15 |
| `rozmowa.137.08` | W czerwcu. | Mateusz | 25 | pisze magisterkę od października | 10 |
| `rozmowa.137.09` | Teraz jest maj. | Kamil | 24 | kolega przy stoliku | 15 |
| `rozmowa.137.10` | Wiem, jaki jest miesiąc. | Mateusz | 25 | pisze magisterkę od października | 24 |
| `rozmowa.137.11` | Co mówi promotor? | Kamil | 24 | kolega przy stoliku | 17 |
| `rozmowa.137.12` | Myśli, że jestem na urlopie dziekańskim. | Mateusz | 25 | pisze magisterkę od października | 40 |
| `rozmowa.137.13` | A jesteś? | Kamil | 24 | kolega przy stoliku | 9 |
| `rozmowa.137.14` | Nie. Ale nie wyprowadzam go z błędu, bo jest dla mnie bardzo miły. | Mateusz | 25 | pisze magisterkę od października | 66 |
| `rozmowa.138.01` | I to było takie… no jak to się mówi po polsku… | Zuza | 22 | wróciła z Erasmusa | 46 |
| `rozmowa.138.02` | Co? | Hania | 23 | koleżanka, nie pomaga | 3 |
| `rozmowa.138.03` | No takie „cozy”. | Zuza | 22 | wróciła z Erasmusa | 16 |
| `rozmowa.138.04` | Przytulne. | Hania | 23 | koleżanka, nie pomaga | 10 |
| `rozmowa.138.05` | O! Przytulne. Boże, wypadło mi. | Zuza | 22 | wróciła z Erasmusa | 31 |
| `rozmowa.138.06` | Zuza, ciebie nie było cztery miesiące. | Hania | 23 | koleżanka, nie pomaga | 38 |
| `rozmowa.138.07` | Ale ja tam tylko po angielsku mówiłam. | Zuza | 22 | wróciła z Erasmusa | 38 |
| `rozmowa.138.08` | Byłaś w Portugalii. | Hania | 23 | koleżanka, nie pomaga | 19 |
| `rozmowa.138.09` | No z Polakami głównie. | Zuza | 22 | wróciła z Erasmusa | 22 |
| `rozmowa.138.10` | Po angielsku z Polakami? | Hania | 23 | koleżanka, nie pomaga | 24 |
| `rozmowa.138.11` | Nie no, po polsku. Ale z takim vibem. | Zuza | 22 | wróciła z Erasmusa | 37 |
| `rozmowa.138.12` | Zamówisz mi kawę? | Hania | 23 | koleżanka, nie pomaga | 17 |
| `rozmowa.138.13` | Jasne. „Hi, sorry…” O Jezu. Dzień dobry. | Zuza | 22 | wróciła z Erasmusa | 40 |
| `rozmowa.139.01` | Napisał: pod Rotundą, będę w czapce. | Olek | 21 | kupuje buty z internetu | 36 |
| `rozmowa.139.02` | Tu wszyscy są w czapkach. | Tymek | 21 | kolega | 25 |
| `rozmowa.139.03` | No widzę. | Olek | 21 | kupuje buty z internetu | 9 |
| `rozmowa.139.04` | A jakiej? | Tymek | 21 | kolega | 9 |
| `rozmowa.139.05` | Napisał, że normalnej. | Olek | 21 | kupuje buty z internetu | 22 |
| `rozmowa.139.06` | Zadzwoń do niego. | Tymek | 21 | kolega | 17 |
| `rozmowa.139.07` | Pisze, że nie odbiera, bo mu zimno w ręce. | Olek | 21 | kupuje buty z internetu | 42 |
| `rozmowa.139.08` | To może ten? | Tymek | 21 | kolega | 12 |
| `rozmowa.139.09` | Przepraszam, pan od butów? | Olek | 21 | kupuje buty z internetu | 26 |
| `rozmowa.139.10` | Nie. A jakie buty? | Pan | 55 | obcy pan, też chce buty | 18 |
| `rozmowa.139.11` | Białe, czterdzieści trzy. | Olek | 21 | kupuje buty z internetu | 25 |
| `rozmowa.139.12` | Po ile? | Pan | 55 | obcy pan, też chce buty | 7 |
| `rozmowa.139.13` | Trzysta. | Olek | 21 | kupuje buty z internetu | 8 |
| `rozmowa.139.14` | O, to ja też bym wziął. Mogę z panami poczekać? | Pan | 55 | obcy pan, też chce buty | 47 |
| `rozmowa.140.01` | Domek kosztuje tysiąc osiemset. Na trzy to po sześćset. | Ada | 25 | dzieli koszt domku | 55 |
| `rozmowa.140.02` | Ale ja przyjeżdżam dopiero w sobotę. | Bruno | 26 | przyjeżdża w sobotę | 36 |
| `rozmowa.140.03` | To wychodzi z soboty na niedzielę. | Ada | 25 | dzieli koszt domku | 34 |
| `rozmowa.140.04` | No to jedna noc. Czyli trzysta. | Bruno | 26 | przyjeżdża w sobotę | 31 |
| `rozmowa.140.05` | A ja śpię na podłodze. | Lidka | 25 | śpi na podłodze | 22 |
| `rozmowa.140.06` | Sama chciałaś na podłodze. | Ada | 25 | dzieli koszt domku | 26 |
| `rozmowa.140.07` | Bo wy bierzecie łóżko. | Lidka | 25 | śpi na podłodze | 22 |
| `rozmowa.140.08` | Bo podłoga ci dobrze robi na plecy. Tak mówiłaś. | Ada | 25 | dzieli koszt domku | 48 |
| `rozmowa.140.09` | Ale podłoga nie kosztuje sześćset. | Lidka | 25 | śpi na podłodze | 34 |
| `rozmowa.140.10` | A ile jest warta podłoga? | Bruno | 26 | przyjeżdża w sobotę | 25 |
| `rozmowa.140.11` | Dwieście. Z ręcznikiem. | Lidka | 25 | śpi na podłodze | 23 |
| `rozmowa.140.12` | Czyli ja płacę tysiąc trzysta? | Ada | 25 | dzieli koszt domku | 30 |
| `rozmowa.140.13` | Ale masz łóżko. | Bruno | 26 | przyjeżdża w sobotę | 15 |
| `rozmowa.141.01` | I jak? | Kinga | 26 | liczy cudze pieniądze | 6 |
| `rozmowa.141.02` | Jak trawnik. | Ola | 25 | pije trzecią matchę | 12 |
| `rozmowa.141.03` | Dobry trawnik? | Kinga | 26 | liczy cudze pieniądze | 14 |
| `rozmowa.141.04` | Świeżo skoszony. | Ola | 25 | pije trzecią matchę | 16 |
| `rozmowa.141.05` | Ile dałaś? | Kinga | 26 | liczy cudze pieniądze | 10 |
| `rozmowa.141.06` | Dwadzieścia siedem. | Ola | 25 | pije trzecią matchę | 19 |
| `rozmowa.141.07` | Za trawnik. | Kinga | 26 | liczy cudze pieniądze | 11 |
| `rozmowa.141.08` | Z owsianym. | Ola | 25 | pije trzecią matchę | 11 |
| `rozmowa.141.09` | To po co to pijesz? | Kinga | 26 | liczy cudze pieniądze | 19 |
| `rozmowa.141.10` | Bo nie mam po tym takiego zjazdu jak po kawie. | Ola | 25 | pije trzecią matchę | 46 |
| `rozmowa.141.11` | A która to dzisiaj? | Kinga | 26 | liczy cudze pieniądze | 19 |
| `rozmowa.141.12` | Trzecia. | Ola | 25 | pije trzecią matchę | 8 |
| `rozmowa.141.13` | Ola, ty wydałaś osiemdziesiąt złotych na trawnik. | Kinga | 26 | liczy cudze pieniądze | 49 |
| `rozmowa.141.14` | No i widzisz. A nawet mi serce nie wali. | Ola | 25 | pije trzecią matchę | 40 |
| `rozmowa.142.01` | Ona się mnie pyta: co pan rozumie przez „wielowymiarową synergię”? | Dawid | 21 | student, oddał referat z czata | 66 |
| `rozmowa.142.02` | I co powiedziałeś? | Norbert | 22 | kolega | 18 |
| `rozmowa.142.03` | Że to jest synergia, która ma wiele wymiarów. | Dawid | 21 | student, oddał referat z czata | 45 |
| `rozmowa.142.04` | No i dobrze. | Norbert | 22 | kolega | 12 |
| `rozmowa.142.05` | I ona: a ile? | Dawid | 21 | student, oddał referat z czata | 13 |
| `rozmowa.142.06` | O kurde. | Norbert | 22 | kolega | 8 |
| `rozmowa.143.01` | Zobacz. „Ok, do jutra.” Kropka. | Emila | 24 | bada kropkę w wiadomości | 31 |
| `rozmowa.143.02` | No i? | Julia | 25 | przyjaciółka, trzeźwa | 5 |
| `rozmowa.143.03` | On nigdy nie daje kropek. | Emila | 24 | bada kropkę w wiadomości | 25 |
| `rozmowa.143.04` | Może mu telefon wstawił. | Julia | 25 | przyjaciółka, trzeźwa | 24 |
| `rozmowa.143.05` | Telefon nie wstawia sam kropek. | Emila | 24 | bada kropkę w wiadomości | 31 |
| `rozmowa.143.06` | Jak dwa razy klikniesz spację, to wstawia. | Julia | 25 | przyjaciółka, trzeźwa | 42 |
| `rozmowa.143.07` | Czyli dwa razy kliknął spację. Czyli chciał coś jeszcze napisać. | Emila | 24 | bada kropkę w wiadomości | 64 |
| `rozmowa.143.08` | Albo ma grube palce. | Julia | 25 | przyjaciółka, trzeźwa | 20 |
| `rozmowa.143.09` | Ma normalne palce. | Emila | 24 | bada kropkę w wiadomości | 18 |
| `rozmowa.143.10` | A co ty mu napisałaś wcześniej? | Julia | 25 | przyjaciółka, trzeźwa | 31 |
| `rozmowa.143.11` | „Ok, do jutra”. Bez kropki. | Emila | 24 | bada kropkę w wiadomości | 27 |
| `rozmowa.143.12` | To on po prostu odpisał to samo. | Julia | 25 | przyjaciółka, trzeźwa | 32 |
| `rozmowa.143.13` | Ale z kropką. | Emila | 24 | bada kropkę w wiadomości | 13 |
| `rozmowa.143.14` | To napisz mu trzy kropki. | Julia | 25 | przyjaciółka, trzeźwa | 25 |
| `rozmowa.143.15` | Zwariowałaś? Trzy kropki to jest koniec związku. | Emila | 24 | bada kropkę w wiadomości | 48 |
| `rozmowa.144.01` | Rzucam studia. | Bartek | 20 | rzuca studia dla podcastu | 14 |
| `rozmowa.144.02` | Co? Czemu? | Adam | 20 | kolega, nie wierzy | 10 |
| `rozmowa.144.03` | Robię podcast. | Bartek | 20 | rzuca studia dla podcastu | 14 |
| `rozmowa.144.04` | O czym? | Adam | 20 | kolega, nie wierzy | 7 |
| `rozmowa.144.05` | O życiu. | Bartek | 20 | rzuca studia dla podcastu | 8 |
| `rozmowa.144.06` | Ty masz dwadzieścia lat. | Adam | 20 | kolega, nie wierzy | 24 |
| `rozmowa.144.07` | No właśnie, perspektywa młodych. | Bartek | 20 | rzuca studia dla podcastu | 32 |
| `rozmowa.144.08` | A ile masz odcinków? | Adam | 20 | kolega, nie wierzy | 20 |
| `rozmowa.144.09` | Na razie mam mikrofon. | Bartek | 20 | rzuca studia dla podcastu | 22 |
| `rozmowa.144.10` | I kto tam będzie gadał? | Adam | 20 | kolega, nie wierzy | 23 |
| `rozmowa.144.11` | Ja. I goście. | Bartek | 20 | rzuca studia dla podcastu | 13 |
| `rozmowa.144.12` | Jacy goście? | Adam | 20 | kolega, nie wierzy | 12 |
| `rozmowa.144.13` | No na początek ty. | Bartek | 20 | rzuca studia dla podcastu | 18 |
| `rozmowa.144.14` | A o czym ja mam mówić? | Adam | 20 | kolega, nie wierzy | 22 |
| `rozmowa.144.15` | O tym, że rzuciłem studia. | Bartek | 20 | rzuca studia dla podcastu | 26 |
| `rozmowa.144.16` | Mama już wie? | Adam | 20 | kolega, nie wierzy | 13 |
| `rozmowa.144.17` | Dowie się z pierwszego odcinka. | Bartek | 20 | rzuca studia dla podcastu | 31 |
| `rozmowa.145.01` | A gdzie pies? | Ona | 27 | przyszła na randkę z przysmakami | 13 |
| `rozmowa.145.02` | Jaki pies? | On | 28 | na zdjęciach miał cudzego psa | 10 |
| `rozmowa.145.03` | No ze zdjęć. Masz siedem zdjęć z psem. | Ona | 27 | przyszła na randkę z przysmakami | 38 |
| `rozmowa.145.04` | A, Luna. Luna jest u siostry. | On | 28 | na zdjęciach miał cudzego psa | 29 |
| `rozmowa.145.05` | Na weekend? | Ona | 27 | przyszła na randkę z przysmakami | 11 |
| `rozmowa.145.06` | Ogólnie. | On | 28 | na zdjęciach miał cudzego psa | 8 |
| `rozmowa.145.07` | Czyli to pies siostry. | Ona | 27 | przyszła na randkę z przysmakami | 22 |
| `rozmowa.145.08` | Ale mamy bardzo silną więź. | On | 28 | na zdjęciach miał cudzego psa | 27 |
| `rozmowa.145.09` | Ja tu przyszłam z przysmakami. | Ona | 27 | przyszła na randkę z przysmakami | 30 |
| `rozmowa.145.10` | Serio? | On | 28 | na zdjęciach miał cudzego psa | 6 |
| `rozmowa.145.11` | Mam całą torebkę. | Ona | 27 | przyszła na randkę z przysmakami | 17 |
| `rozmowa.145.12` | To mogę zadzwonić po siostrę. | On | 28 | na zdjęciach miał cudzego psa | 29 |
| `rozmowa.145.13` | A daleko mieszka? | Ona | 27 | przyszła na randkę z przysmakami | 17 |
| `rozmowa.145.14` | W Olsztynie. | On | 28 | na zdjęciach miał cudzego psa | 12 |
| `rozmowa.145.15` | …A lubi inne psy?<br>czytaj: A lubi inne psy? | Ona | 27 | przyszła na randkę z przysmakami | 16 |
| `rozmowa.145.16` | Siostra czy Luna? | On | 28 | na zdjęciach miał cudzego psa | 17 |
| `rozmowa.146.01` | Bo Natalia to na przykład nie lubiła spacerów. | On | 32 | na randce mówi o byłej | 46 |
| `rozmowa.146.02` | Aha. | Ona | 30 | na randce, przyspiesza kroku | 4 |
| `rozmowa.146.03` | Ja o tym mówię zupełnie spokojnie. Mnie to już przeszło. | On | 32 | na randce mówi o byłej | 56 |
| `rozmowa.146.04` | To dobrze. | Ona | 30 | na randce, przyspiesza kroku | 10 |
| `rozmowa.146.05` | Dwa lata i sto cztery dni. | On | 32 | na randce mówi o byłej | 26 |
| `rozmowa.146.06` | Od rozstania? | Ona | 30 | na randce, przyspiesza kroku | 13 |
| `rozmowa.146.07` | Nie, tyle byliśmy. Od rozstania to trzydzieści jeden. | On | 32 | na randce mówi o byłej | 53 |
| `rozmowa.146.08` | Dni? | Ona | 30 | na randce, przyspiesza kroku | 4 |
| `rozmowa.146.09` | Dni. Ale intensywnych. | On | 32 | na randce mówi o byłej | 22 |
| `rozmowa.146.10` | Może przejdziemy na drugą stronę? | Ona | 30 | na randce, przyspiesza kroku | 33 |
| `rozmowa.146.11` | Tam nie. Tam jest knajpa, w której się poznaliśmy. | On | 32 | na randce mówi o byłej | 50 |
| `rozmowa.146.12` | To może tutaj skręćmy. | Ona | 30 | na randce, przyspiesza kroku | 22 |
| `rozmowa.146.13` | Tu ona pracuje. | On | 32 | na randce mówi o byłej | 15 |
| `rozmowa.146.14` | To gdzie my w ogóle możemy iść? | Ona | 30 | na randce, przyspiesza kroku | 31 |
| `rozmowa.146.15` | No właśnie dlatego ja głównie siedzę w domu. | On | 32 | na randce mówi o byłej | 44 |
| `rozmowa.147.01` | I to są pierogi do dzielenia. | Kelner | 35 | kelner, wytworny | 29 |
| `rozmowa.147.02` | Trzy? | Ona | 30 | głodna | 5 |
| `rozmowa.147.03` | Trzy. | Kelner | 35 | kelner, wytworny | 5 |
| `rozmowa.147.04` | A nas jest dwoje. | On | 31 | płaci | 17 |
| `rozmowa.147.05` | Tak, to jest danie do dzielenia się. | Kelner | 35 | kelner, wytworny | 36 |
| `rozmowa.147.06` | Ale jak się dzieli trzy na dwa? | Ona | 30 | głodna | 31 |
| `rozmowa.147.07` | Szef kuchni chciał, żeby goście porozmawiali. | Kelner | 35 | kelner, wytworny | 45 |
| `rozmowa.147.08` | To rozmawiajmy. Ja chcę dwa. | On | 31 | płaci | 28 |
| `rozmowa.147.09` | Ja prowadziłam. | Ona | 30 | głodna | 15 |
| `rozmowa.147.10` | Ja płacę. | On | 31 | płaci | 9 |
| `rozmowa.147.11` | Czym są nadziane? | Ona | 30 | głodna | 17 |
| `rozmowa.147.12` | Wspomnieniem ziemniaka. | Kelner | 35 | kelner, wytworny | 23 |
| `rozmowa.147.13` | Przepraszam, a macie coś normalnego? | On | 31 | płaci | 36 |
| `rozmowa.147.14` | Naprzeciwko jest kebab. | Kelner | 35 | kelner, wytworny | 23 |
| `rozmowa.147.15` | …Dobry?<br>czytaj: Dobry? | Ona | 30 | głodna | 6 |
| `rozmowa.147.16` | Ja tam jem. | Kelner | 35 | kelner, wytworny | 11 |
| `rozmowa.148.01` | Sto osiemdziesiąt cztery. To co, na pół? | On | 33 | liczy rachunek po połowie | 40 |
| `rozmowa.148.02` | Jasne, na pół. | Ona | 31 | ma już dość | 14 |
| `rozmowa.148.03` | Tylko ty miałaś jeszcze lemoniadę. | On | 33 | liczy rachunek po połowie | 34 |
| `rozmowa.148.04` | No miałam. | Ona | 31 | ma już dość | 10 |
| `rozmowa.148.05` | Ona jest za dziewiętnaście. | On | 33 | liczy rachunek po połowie | 27 |
| `rozmowa.148.06` | Czyli chcesz, żebym zapłaciła za lemoniadę. | Ona | 31 | ma już dość | 43 |
| `rozmowa.148.07` | Ja nie chcę. Ja tylko mówię, jak jest. | On | 33 | liczy rachunek po połowie | 38 |
| `rozmowa.148.08` | A ty zjadłeś moje frytki. | Ona | 31 | ma już dość | 25 |
| `rozmowa.148.09` | Kilka. | On | 33 | liczy rachunek po połowie | 6 |
| `rozmowa.148.10` | Prawie wszystkie. | Ona | 31 | ma już dość | 17 |
| `rozmowa.148.11` | To odejmijmy frytki od lemoniady. | On | 33 | liczy rachunek po połowie | 33 |
| `rozmowa.148.12` | Wiesz co, ja zapłacę całość. | Ona | 31 | ma już dość | 28 |
| `rozmowa.148.13` | Serio? Nie, no co ty. | On | 33 | liczy rachunek po połowie | 21 |
| `rozmowa.148.14` | Serio. Warto. | Ona | 31 | ma już dość | 13 |
| `rozmowa.148.15` | O, super. To następnym razem ja. | On | 33 | liczy rachunek po połowie | 32 |
| `rozmowa.148.16` | Nie, nie. To właśnie za to płacę. | Ona | 31 | ma już dość | 33 |
| `rozmowa.149.01` | Nie odwracaj się. | Wera | 26 | śledzi byłego koleżanki | 17 |
| `rozmowa.149.02` | Kto? | Ania | 27 | jego była | 4 |
| `rozmowa.149.03` | Marcin. Trzeci stolik. | Wera | 26 | śledzi byłego koleżanki | 22 |
| `rozmowa.149.04` | Z kim? | Ania | 27 | jego była | 6 |
| `rozmowa.149.05` | Z jakąś blondynką. Śmieje się. | Wera | 26 | śledzi byłego koleżanki | 30 |
| `rozmowa.149.06` | Kto się śmieje? | Ania | 27 | jego była | 15 |
| `rozmowa.149.07` | Ona. On opowiada. | Wera | 26 | śledzi byłego koleżanki | 17 |
| `rozmowa.149.08` | Pewnie o tym, jak zgubił narty. | Ania | 27 | jego była | 31 |
| `rozmowa.149.09` | Pokazuje rękami narty. | Wera | 26 | śledzi byłego koleżanki | 22 |
| `rozmowa.149.10` | Wiedziałam. Mnie to też opowiadał na pierwszej randce. | Ania | 27 | jego była | 54 |
| `rozmowa.149.11` | Schowaj się, patrzy tu. | Wera | 26 | śledzi byłego koleżanki | 23 |
| `rozmowa.149.12` | Patrzy? | Ania | 27 | jego była | 7 |
| `rozmowa.149.13` | Macha. | Wera | 26 | śledzi byłego koleżanki | 6 |
| `rozmowa.149.14` | To odmachaj. | Ania | 27 | jego była | 12 |
| `rozmowa.149.15` | Ania, mam na głowie serwetkę. | Wera | 26 | śledzi byłego koleżanki | 29 |
| `rozmowa.150.01` | Kochanie, muszę ci coś powiedzieć. Dzisiaj jest nasza rocznica. | Mąż | 48 | trzyma bukiet za plecami | 63 |
| `rozmowa.150.02` | Wiem. | Żona | 46 | trzyma taki sam bukiet | 5 |
| `rozmowa.150.03` | Jak wiesz? Byłem pewien, że zapomniałaś. | Mąż | 48 | trzyma bukiet za plecami | 40 |
| `rozmowa.150.04` | Ja byłam pewna, że ty. | Żona | 46 | trzyma taki sam bukiet | 22 |
| `rozmowa.150.05` | Ja pamiętałem od rana. | Mąż | 48 | trzyma bukiet za plecami | 22 |
| `rozmowa.150.06` | To czemu nic nie mówiłeś? | Żona | 46 | trzyma taki sam bukiet | 25 |
| `rozmowa.150.07` | Czekałem, aż ci będzie głupio. | Mąż | 48 | trzyma bukiet za plecami | 30 |
| `rozmowa.150.08` | Ja też czekałam. | Żona | 46 | trzyma taki sam bukiet | 16 |
| `rozmowa.150.09` | Cały dzień? | Mąż | 48 | trzyma bukiet za plecami | 11 |
| `rozmowa.150.10` | Od śniadania. | Żona | 46 | trzyma taki sam bukiet | 13 |
| `rozmowa.150.11` | Proszę, kwiaty. | Mąż | 48 | trzyma bukiet za plecami | 15 |
| `rozmowa.150.12` | Dziękuję. Ja też mam dla ciebie kwiaty. | Żona | 46 | trzyma taki sam bukiet | 39 |
| `rozmowa.150.13` | Te same. | Mąż | 48 | trzyma bukiet za plecami | 8 |
| `rozmowa.150.14` | Z Ropuchy? | Żona | 46 | trzyma taki sam bukiet | 10 |
| `rozmowa.150.15` | Z promocji. | Mąż | 48 | trzyma bukiet za plecami | 11 |
| `rozmowa.151.01` | Czy mogę przyjąć zamówienie? | Kelnerka | 26 | kelnerka, cierpliwa | 28 |
| `rozmowa.151.02` | Ja nic nie chcę, ja tylko podjem od Kaśki. | Robert | 34 | tylko podje od innych | 42 |
| `rozmowa.151.03` | Ja też nic nie biorę. Miałam podjeść od ciebie. | Kaśka | 32 | też tylko podje | 47 |
| `rozmowa.151.04` | Ja wezmę zupę. | Magda | 33 | broni swojej zupy | 14 |
| `rozmowa.151.05` | O, to ja podjem zupy. | Robert | 34 | tylko podje od innych | 21 |
| `rozmowa.151.06` | Nie podjesz zupy. | Magda | 33 | broni swojej zupy | 17 |
| `rozmowa.151.07` | Może weźmy jedną pizzę na sześć osób? | Tomek | 33 | proponuje jedną pizzę | 37 |
| `rozmowa.151.08` | Ja nie jem glutenu. | Ilona | 31 | nie je glutenu | 19 |
| `rozmowa.151.09` | To na pięć. | Tomek | 33 | proponuje jedną pizzę | 11 |
| `rozmowa.151.10` | Ale brzeg bym zjadła. | Ilona | 31 | nie je glutenu | 21 |
| `rozmowa.151.11` | Czyli co, jedna pizza i zupa? | Jacek | 42 | podsumowuje | 29 |
| `rozmowa.151.12` | Dla sześciu osób? | Kelnerka | 26 | kelnerka, cierpliwa | 17 |
| `rozmowa.151.13` | I sześć widelców. | Robert | 34 | tylko podje od innych | 17 |
| `rozmowa.151.14` | I łyżkę? | Kelnerka | 26 | kelnerka, cierpliwa | 8 |
| `rozmowa.151.15` | Sześć łyżek. | Robert | 34 | tylko podje od innych | 12 |
| `rozmowa.151.16` | Robert! | Magda | 33 | broni swojej zupy | 7 |
| `rozmowa.152.01` | Czujesz tę porzeczkę? | Patryk | 35 | zna się na winie od wtorku | 21 |
| `rozmowa.152.02` | Ja czuję wino. | Darek | 37 | po prostu pije | 14 |
| `rozmowa.152.03` | Zakręć kieliszkiem. | Patryk | 35 | zna się na winie od wtorku | 19 |
| `rozmowa.152.04` | Po co? | Darek | 37 | po prostu pije | 6 |
| `rozmowa.152.05` | Żeby się otworzyło. | Patryk | 35 | zna się na winie od wtorku | 19 |
| `rozmowa.152.06` | Przecież butelka jest otwarta. | Darek | 37 | po prostu pije | 30 |
| `rozmowa.152.07` | Wino się musi otworzyć. W środku. | Patryk | 35 | zna się na winie od wtorku | 33 |
| `rozmowa.152.08` | Od kiedy ty się na tym znasz? | Darek | 37 | po prostu pije | 29 |
| `rozmowa.152.09` | Byłem na kursie. | Patryk | 35 | zna się na winie od wtorku | 16 |
| `rozmowa.152.10` | Kiedy? | Darek | 37 | po prostu pije | 6 |
| `rozmowa.152.11` | We wtorek. | Patryk | 35 | zna się na winie od wtorku | 10 |
| `rozmowa.152.12` | Ile trwał? | Darek | 37 | po prostu pije | 10 |
| `rozmowa.152.13` | Dwie godziny. Ale piliśmy od początku. Czekaj, tak się kręci… O kurwa. | Patryk | 35 | zna się na winie od wtorku | 70 |
| `rozmowa.152.14` | No, teraz się otworzyło. | Darek | 37 | po prostu pije | 24 |
| `rozmowa.152.14.czysta` | Czekaj, tak się kręci… O nie. | Darek | 37 | po prostu pije | 29 |
| `rozmowa.152.15` | To była biała koszula. | Patryk | 35 | zna się na winie od wtorku | 22 |
| `rozmowa.153.01` | Mamo, to jest Kasia. | Syn | 31 | przedstawia dziewczynę | 20 |
| `rozmowa.153.02` | Bardzo mi miło, Aniu. | Mama | 67 | myli imiona | 21 |
| `rozmowa.153.03` | Kasia. | Syn | 31 | przedstawia dziewczynę | 6 |
| `rozmowa.153.04` | No mówię. Co pani je, pani Aniu? | Mama | 67 | myli imiona | 32 |
| `rozmowa.153.05` | Kasia. Wszystko jem. | Kasia | 28 | nowa dziewczyna | 20 |
| `rozmowa.153.06` | Bo Ania to nie jadła mięsa. | Mama | 67 | myli imiona | 27 |
| `rozmowa.153.07` | Mamo. | Syn | 31 | przedstawia dziewczynę | 5 |
| `rozmowa.153.08` | No co? Mówię tylko, że lubiłam Anię. | Mama | 67 | myli imiona | 36 |
| `rozmowa.153.09` | Nic nie szkodzi. | Kasia | 28 | nowa dziewczyna | 16 |
| `rozmowa.153.10` | Widzisz, Ania się nie obraża. | Mama | 67 | myli imiona | 29 |
| `rozmowa.153.11` | Bo to jest Kasia! | Syn | 31 | przedstawia dziewczynę | 17 |
| `rozmowa.153.12` | Synku, ja mam sześćdziesiąt siedem lat. Jak będzie ślub, to się nauczę. | Mama | 67 | myli imiona | 71 |
| `rozmowa.153.13` | Jaki ślub? | Kasia | 28 | nowa dziewczyna | 10 |
| `rozmowa.153.14` | To jeszcze jej nie mówiłeś? | Mama | 67 | myli imiona | 27 |
| `rozmowa.154.01` | Czy coś jeszcze podać? | Baristka | 24 | chce zabrać filiżankę | 22 |
| `rozmowa.154.02` | Nie, dziękuję, jeszcze piję. | Freelancer | 30 | od dziewiątej przy jednym espresso | 28 |
| `rozmowa.154.03` | Tam nic nie ma. | Baristka | 24 | chce zabrać filiżankę | 15 |
| `rozmowa.154.04` | Jest na dnie. | Freelancer | 30 | od dziewiątej przy jednym espresso | 13 |
| `rozmowa.154.05` | Pan siedzi od dziewiątej. | Baristka | 24 | chce zabrać filiżankę | 25 |
| `rozmowa.154.06` | Bo tu mi się najlepiej pracuje. A czy można ciszej muzykę? Mam zaraz spotkanie. | Freelancer | 30 | od dziewiątej przy jednym espresso | 79 |
| `rozmowa.154.07` | To jest kawiarnia. | Baristka | 24 | chce zabrać filiżankę | 18 |
| `rozmowa.154.08` | No właśnie słychać. | Freelancer | 30 | od dziewiątej przy jednym espresso | 19 |
| `rozmowa.154.09` | Dobrze, przyciszę. Coś jeszcze? | Baristka | 24 | chce zabrać filiżankę | 31 |
| `rozmowa.154.10` | A jakby pani mogła przez dziesięć minut nie robić kawy. | Freelancer | 30 | od dziewiątej przy jednym espresso | 55 |
| `rozmowa.154.11` | Słucham? | Baristka | 24 | chce zabrać filiżankę | 8 |
| `rozmowa.154.12` | Bo ten ekspres wchodzi na mikrofon. | Freelancer | 30 | od dziewiątej przy jednym espresso | 35 |
| `rozmowa.155.01` | O czym myślisz? | Ona | 27 | pyta, o czym on myśli | 15 |
| `rozmowa.155.02` | O niczym. | On | 28 | naprawdę myśli o niczym | 9 |
| `rozmowa.155.03` | Nie można myśleć o niczym. | Ona | 27 | pyta, o czym on myśli | 26 |
| `rozmowa.155.04` | Można. | On | 28 | naprawdę myśli o niczym | 6 |
| `rozmowa.155.05` | Powiedz mi. Ja się nie obrażę. | Ona | 27 | pyta, o czym on myśli | 30 |
| `rozmowa.155.06` | Ale naprawdę o niczym. | On | 28 | naprawdę myśli o niczym | 22 |
| `rozmowa.155.07` | Jesteś na mnie zły. | Ona | 27 | pyta, o czym on myśli | 19 |
| `rozmowa.155.08` | Nie jestem. | On | 28 | naprawdę myśli o niczym | 11 |
| `rozmowa.155.09` | Patrzyłeś tak przed siebie. | Ona | 27 | pyta, o czym on myśli | 27 |
| `rozmowa.155.10` | Bo tam jest gołąb. | On | 28 | naprawdę myśli o niczym | 18 |
| `rozmowa.155.11` | Czyli myślałeś o gołębiu. | Ona | 27 | pyta, o czym on myśli | 25 |
| `rozmowa.155.12` | Nie. Ja tylko na niego patrzyłem. | On | 28 | naprawdę myśli o niczym | 33 |
| `rozmowa.155.13` | I co czułeś? | Ona | 27 | pyta, o czym on myśli | 12 |
| `rozmowa.155.14` | …Teraz to już zacząłem o nim myśleć.<br>czytaj: Teraz to już zacząłem o nim myśleć. | On | 28 | naprawdę myśli o niczym | 35 |
| `rozmowa.155.15` | Widzisz? A mówiłeś, że o niczym. | Ona | 27 | pyta, o czym on myśli | 32 |
| `rozmowa.156.01` | Ja ci mówię, to jest koniec. | Natalia | 27 | nie wróci do niego | 28 |
| `rozmowa.156.02` | Jestem z ciebie dumna. | Ewelina | 28 | przyjaciółka, zauważa bluzę | 22 |
| `rozmowa.156.03` | Zablokowałam go wszędzie. | Natalia | 27 | nie wróci do niego | 25 |
| `rozmowa.156.04` | I dobrze. | Ewelina | 28 | przyjaciółka, zauważa bluzę | 9 |
| `rozmowa.156.05` | Nigdy więcej. Szacunek do siebie. | Natalia | 27 | nie wróci do niego | 33 |
| `rozmowa.156.06` | Dokładnie. A czyja to jest bluza? | Ewelina | 28 | przyjaciółka, zauważa bluzę | 33 |
| `rozmowa.156.07` | Jaka? | Natalia | 27 | nie wróci do niego | 5 |
| `rozmowa.156.08` | Ta, co masz na sobie. Męska. | Ewelina | 28 | przyjaciółka, zauważa bluzę | 28 |
| `rozmowa.156.09` | Zimno mi było. | Natalia | 27 | nie wróci do niego | 14 |
| `rozmowa.156.10` | Kiedy? | Ewelina | 28 | przyjaciółka, zauważa bluzę | 6 |
| `rozmowa.156.11` | Rano. | Natalia | 27 | nie wróci do niego | 5 |
| `rozmowa.156.12` | Gdzie ty byłaś rano? | Ewelina | 28 | przyjaciółka, zauważa bluzę | 20 |
| `rozmowa.156.13` | …Oddawałam mu klucze.<br>czytaj: Oddawałam mu klucze. | Natalia | 27 | nie wróci do niego | 20 |
| `rozmowa.156.14` | I oddałaś? | Ewelina | 28 | przyjaciółka, zauważa bluzę | 10 |
| `rozmowa.156.15` | Nie było kiedy. | Natalia | 27 | nie wróci do niego | 15 |
| `rozmowa.157.01` | Idziesz na jedenastą? | Monika | 36 | ma spotkanie za spotkaniem | 21 |
| `rozmowa.157.02` | A co jest o jedenastej? | Tomek | 38 | prowadzi je i nie wie | 23 |
| `rozmowa.157.03` | Spotkanie w sprawie liczby spotkań. | Monika | 36 | ma spotkanie za spotkaniem | 35 |
| `rozmowa.157.04` | Że jest ich za dużo? | Tomek | 38 | prowadzi je i nie wie | 20 |
| `rozmowa.157.05` | No. Pierwsze z cyklu. | Monika | 36 | ma spotkanie za spotkaniem | 21 |
| `rozmowa.157.06` | Z cyklu? | Tomek | 38 | prowadzi je i nie wie | 8 |
| `rozmowa.157.07` | Co wtorek, do końca kwartału. | Monika | 36 | ma spotkanie za spotkaniem | 29 |
| `rozmowa.157.08` | To może by to załatwić mailem? | Tomek | 38 | prowadzi je i nie wie | 30 |
| `rozmowa.157.09` | Był mail. Trzydzieści osób odpisało wszystkim. | Monika | 36 | ma spotkanie za spotkaniem | 46 |
| `rozmowa.157.10` | I co ustalili? | Tomek | 38 | prowadzi je i nie wie | 14 |
| `rozmowa.157.11` | Że trzeba się spotkać. | Monika | 36 | ma spotkanie za spotkaniem | 22 |
| `rozmowa.157.12` | Kto to prowadzi? | Tomek | 38 | prowadzi je i nie wie | 16 |
| `rozmowa.157.13` | Ty. | Monika | 36 | ma spotkanie za spotkaniem | 3 |
| `rozmowa.158.01` | Wrzuciłeś to już? | Paweł | 33 | programista, blednie | 17 |
| `rozmowa.158.02` | Wrzuciłem. | Grzesiek | 30 | wdrożył w piątek | 10 |
| `rozmowa.158.03` | Kiedy? | Paweł | 33 | programista, blednie | 6 |
| `rozmowa.158.04` | Szesnasta czterdzieści. | Grzesiek | 30 | wdrożył w piątek | 23 |
| `rozmowa.158.05` | Dzisiaj jest piątek. | Paweł | 33 | programista, blednie | 20 |
| `rozmowa.158.06` | Ale to była jedna linijka. | Grzesiek | 30 | wdrożył w piątek | 26 |
| `rozmowa.158.07` | Która? | Paweł | 33 | programista, blednie | 6 |
| `rozmowa.158.08` | Ta od płatności. | Grzesiek | 30 | wdrożył w piątek | 16 |
| `rozmowa.158.09` | O kurwa. | Paweł | 33 | programista, blednie | 8 |
| `rozmowa.158.09.czysta` | O matko. | Paweł | 33 | programista, blednie | 8 |
| `rozmowa.158.10` | Spokojnie, przetestowałem. | Grzesiek | 30 | wdrożył w piątek | 26 |
| `rozmowa.158.11` | Gdzie? | Paweł | 33 | programista, blednie | 6 |
| `rozmowa.158.12` | U siebie. | Grzesiek | 30 | wdrożył w piątek | 9 |
| `rozmowa.158.13` | Dzwoni ci telefon. | Paweł | 33 | programista, blednie | 18 |
| `rozmowa.158.14` | Tobie też. | Grzesiek | 30 | wdrożył w piątek | 10 |
| `rozmowa.158.15` | Nie odbieraj. | Paweł | 33 | programista, blednie | 13 |
| `rozmowa.158.16` | Teraz dzwonią do Mariusza. Widzę, jak wstaje. | Grzesiek | 30 | wdrożył w piątek | 45 |
| `rozmowa.159.01` | Zrzucamy się na Jolę. | Edyta | 45 | zbiera do koperty | 21 |
| `rozmowa.159.02` | Na którą? | Beata | 42 | nie zna żadnej Joli | 9 |
| `rozmowa.159.03` | No odchodzi. | Edyta | 45 | zbiera do koperty | 12 |
| `rozmowa.159.04` | Ale która to jest? | Beata | 42 | nie zna żadnej Joli | 18 |
| `rozmowa.159.05` | Myślałam, że ty wiesz. | Edyta | 45 | zbiera do koperty | 22 |
| `rozmowa.159.06` | Ja w życiu nie widziałam żadnej Joli. | Beata | 42 | nie zna żadnej Joli | 37 |
| `rozmowa.159.07` | To może z trzeciego piętra. | Edyta | 45 | zbiera do koperty | 27 |
| `rozmowa.159.08` | Ile dajemy? | Beata | 42 | nie zna żadnej Joli | 11 |
| `rozmowa.159.09` | Marta dała pięćdziesiąt. | Edyta | 45 | zbiera do koperty | 24 |
| `rozmowa.159.10` | A Marta ją zna? | Beata | 42 | nie zna żadnej Joli | 15 |
| `rozmowa.159.11` | Też nie. Ale ktoś przed nią dał pięćdziesiąt. | Edyta | 45 | zbiera do koperty | 45 |
| `rozmowa.159.12` | Dobra, masz. I co jej kupujemy? | Beata | 42 | nie zna żadnej Joli | 31 |
| `rozmowa.159.13` | A skąd ja mam wiedzieć, co ona lubi? | Edyta | 45 | zbiera do koperty | 36 |
| `rozmowa.160.01` | Chciałam porozmawiać o podwyżce. | Ola | 29 | prosi o podwyżkę | 32 |
| `rozmowa.160.02` | Ola, ty wiesz, że my tu jesteśmy jak rodzina. | Kierownik | 46 | jesteśmy jak rodzina | 45 |
| `rozmowa.160.03` | Wiem. | Ola | 29 | prosi o podwyżkę | 5 |
| `rozmowa.160.04` | A w rodzinie się nie rozmawia o pieniądzach. | Kierownik | 46 | jesteśmy jak rodzina | 44 |
| `rozmowa.160.05` | U mnie w rodzinie tylko o tym się rozmawia. | Ola | 29 | prosi o podwyżkę | 43 |
| `rozmowa.160.06` | No tak, ale tu jest atmosfera. | Kierownik | 46 | jesteśmy jak rodzina | 30 |
| `rozmowa.160.07` | Jest. | Ola | 29 | prosi o podwyżkę | 5 |
| `rozmowa.160.08` | Owoce we wtorki. | Kierownik | 46 | jesteśmy jak rodzina | 16 |
| `rozmowa.160.09` | Banany. | Ola | 29 | prosi o podwyżkę | 7 |
| `rozmowa.160.10` | Banany to też owoce. | Kierownik | 46 | jesteśmy jak rodzina | 20 |
| `rozmowa.160.11` | Ja nie dam rady zapłacić czynszu bananem. | Ola | 29 | prosi o podwyżkę | 41 |
| `rozmowa.160.12` | Wróćmy do tego w nowym roku. | Kierownik | 46 | jesteśmy jak rodzina | 28 |
| `rozmowa.160.13` | W zeszłym roku też mieliśmy wrócić w nowym roku. | Ola | 29 | prosi o podwyżkę | 48 |
| `rozmowa.160.14` | I widzisz? Pamiętamy. | Kierownik | 46 | jesteśmy jak rodzina | 21 |
| `rozmowa.161.01` | Napisał: „proszę dzwonić”. | Rafał | 30 | kurier z paczką hantli | 26 |
| `rozmowa.161.02` | I? | Mirek | 45 | kurier, podpowiada | 2 |
| `rozmowa.161.03` | I nie odbiera. | Rafał | 30 | kurier z paczką hantli | 14 |
| `rozmowa.161.04` | Domofon? | Mirek | 45 | kurier, podpowiada | 8 |
| `rozmowa.161.05` | Kartka: „domofon nie działa, proszę dzwonić”. | Rafał | 30 | kurier z paczką hantli | 45 |
| `rozmowa.161.06` | Które piętro? | Mirek | 45 | kurier, podpowiada | 13 |
| `rozmowa.161.07` | Czwarte. | Rafał | 30 | kurier z paczką hantli | 8 |
| `rozmowa.161.08` | Winda? | Mirek | 45 | kurier, podpowiada | 6 |
| `rozmowa.161.09` | Kartka. | Rafał | 30 | kurier z paczką hantli | 7 |
| `rozmowa.161.10` | A co to jest w środku? | Mirek | 45 | kurier, podpowiada | 22 |
| `rozmowa.161.11` | Hantle. | Rafał | 30 | kurier z paczką hantli | 7 |
| `rozmowa.161.12` | Zostaw u sąsiada. | Mirek | 45 | kurier, podpowiada | 17 |
| `rozmowa.161.13` | Sąsiad też zamówił hantle. | Rafał | 30 | kurier z paczką hantli | 26 |
| `rozmowa.161.14` | O, patrz, oddzwania. | Mirek | 45 | kurier, podpowiada | 20 |
| `rozmowa.161.15` | Halo? …Mówi, że jest w pracy i żebym zostawił pod drzwiami. Na czwartym. | Rafał | 30 | kurier z paczką hantli | 72 |
| `rozmowa.162.01` | Kto to, kurwa, robił? | Heniek | 58 | budowlaniec, oburzony robotą | 21 |
| `rozmowa.162.01.czysta` | Kto to w ogóle robił? | Heniek | 58 | budowlaniec, oburzony robotą | 21 |
| `rozmowa.162.02` | Co? | Zdzisiek | 60 | budowlaniec, zaczyna sobie przypominać | 3 |
| `rozmowa.162.03` | No spójrz na to. Krzywe, popękane, pod spodem nic nie ma. | Heniek | 58 | budowlaniec, oburzony robotą | 57 |
| `rozmowa.162.04` | Partacze. | Zdzisiek | 60 | budowlaniec, zaczyna sobie przypominać | 9 |
| `rozmowa.162.05` | Jak tak można ludziom zrobić? | Heniek | 58 | budowlaniec, oburzony robotą | 29 |
| `rozmowa.162.06` | Teraz nikt nie umie. Kiedyś to była robota. | Zdzisiek | 60 | budowlaniec, zaczyna sobie przypominać | 43 |
| `rozmowa.162.07` | Tu jeszcze butelkę zostawili. | Heniek | 58 | budowlaniec, oburzony robotą | 29 |
| `rozmowa.162.08` | Jaką? | Zdzisiek | 60 | budowlaniec, zaczyna sobie przypominać | 5 |
| `rozmowa.162.09` | Po oranżadzie. Czerwonej. | Heniek | 58 | budowlaniec, oburzony robotą | 25 |
| `rozmowa.162.10` | …Heniek.<br>czytaj: Heniek. | Zdzisiek | 60 | budowlaniec, zaczyna sobie przypominać | 7 |
| `rozmowa.162.11` | Co? | Heniek | 58 | budowlaniec, oburzony robotą | 3 |
| `rozmowa.162.12` | Ty pijesz czerwoną. | Zdzisiek | 60 | budowlaniec, zaczyna sobie przypominać | 19 |
| `rozmowa.162.13` | …To w marcu było?<br>czytaj: To w marcu było? | Heniek | 58 | budowlaniec, oburzony robotą | 16 |
| `rozmowa.162.14` | W marcu. | Zdzisiek | 60 | budowlaniec, zaczyna sobie przypominać | 8 |
| `rozmowa.162.15` | No bo wtedy padało. | Heniek | 58 | budowlaniec, oburzony robotą | 19 |
| `rozmowa.163.01` | Siódemka chce carbonarę. | Kelnerka | 25 | kelnerka, przerwa na zapleczu | 24 |
| `rozmowa.163.02` | No to dobrze. | Kucharz | 44 | kucharz z papierosem | 13 |
| `rozmowa.163.03` | Ale bez jajka. | Kelnerka | 25 | kelnerka, przerwa na zapleczu | 14 |
| `rozmowa.163.04` | Alergia? | Kucharz | 44 | kucharz z papierosem | 8 |
| `rozmowa.163.05` | Nie lubi. I bez boczku. | Kelnerka | 25 | kelnerka, przerwa na zapleczu | 23 |
| `rozmowa.163.06` | Wegetarianka? | Kucharz | 44 | kucharz z papierosem | 13 |
| `rozmowa.163.07` | Nie. I bez sera. | Kelnerka | 25 | kelnerka, przerwa na zapleczu | 16 |
| `rozmowa.163.08` | To co ona chce? | Kucharz | 44 | kucharz z papierosem | 15 |
| `rozmowa.163.09` | Makaron. | Kelnerka | 25 | kelnerka, przerwa na zapleczu | 8 |
| `rozmowa.163.10` | Sam makaron? | Kucharz | 44 | kucharz z papierosem | 12 |
| `rozmowa.163.11` | Mówi, że carbonara to jej ulubione danie. | Kelnerka | 25 | kelnerka, przerwa na zapleczu | 41 |
| `rozmowa.163.12` | Daj jej makaron. | Kucharz | 44 | kucharz z papierosem | 16 |
| `rozmowa.163.13` | Dałam. | Kelnerka | 25 | kelnerka, przerwa na zapleczu | 6 |
| `rozmowa.163.14` | I co? | Kucharz | 44 | kucharz z papierosem | 5 |
| `rozmowa.163.15` | Pyta, czemu taki suchy. | Kelnerka | 25 | kelnerka, przerwa na zapleczu | 23 |
| `rozmowa.164.01` | I ja mówię o wynikach kwartału, prezes słucha. | Mariusz | 39 | teściowa weszła mu na spotkanie | 46 |
| `rozmowa.164.02` | No i? | Asia | 35 | znajoma, bawi się świetnie | 5 |
| `rozmowa.164.03` | I wchodzi teściowa: „Mariuszek, chcesz pierogów?”. | Mariusz | 39 | teściowa weszła mu na spotkanie | 50 |
| `rozmowa.164.04` | Miałeś wyłączony mikrofon? | Asia | 35 | znajoma, bawi się świetnie | 26 |
| `rozmowa.164.05` | Właśnie nie. | Mariusz | 39 | teściowa weszła mu na spotkanie | 12 |
| `rozmowa.164.06` | I co prezes? | Asia | 35 | znajoma, bawi się świetnie | 12 |
| `rozmowa.164.07` | Zapytał, z czym. | Mariusz | 39 | teściowa weszła mu na spotkanie | 16 |
| `rozmowa.164.08` | Serio? | Asia | 35 | znajoma, bawi się świetnie | 6 |
| `rozmowa.164.09` | I ona mu odpowiedziała. Piętnaście minut rozmawiali. | Mariusz | 39 | teściowa weszła mu na spotkanie | 52 |
| `rozmowa.164.10` | A ty? | Asia | 35 | znajoma, bawi się świetnie | 5 |
| `rozmowa.164.11` | Ja jadłem. | Mariusz | 39 | teściowa weszła mu na spotkanie | 10 |
| `rozmowa.164.12` | I co teraz? | Asia | 35 | znajoma, bawi się świetnie | 11 |
| `rozmowa.164.13` | Pytał, czy będzie na kolejnym spotkaniu. Nie o mnie. | Mariusz | 39 | teściowa weszła mu na spotkanie | 52 |
| `rozmowa.165.01` | I mamy naprawdę atrakcyjne wynagrodzenie. | Rekruterka | 33 | mówi o widełkach bez liczb | 41 |
| `rozmowa.165.02` | Czyli ile? | Znajoma | 34 | chce usłyszeć liczbę | 10 |
| `rozmowa.165.03` | Adekwatne do doświadczenia. | Rekruterka | 33 | mówi o widełkach bez liczb | 27 |
| `rozmowa.165.04` | Mam dziesięć lat doświadczenia. | Znajoma | 34 | chce usłyszeć liczbę | 31 |
| `rozmowa.165.05` | No to bardzo adekwatne. | Rekruterka | 33 | mówi o widełkach bez liczb | 23 |
| `rozmowa.165.06` | Ale jaka to jest liczba? | Znajoma | 34 | chce usłyszeć liczbę | 24 |
| `rozmowa.165.07` | A jakie są twoje oczekiwania? | Rekruterka | 33 | mówi o widełkach bez liczb | 29 |
| `rozmowa.165.08` | Dwanaście. | Znajoma | 34 | chce usłyszeć liczbę | 10 |
| `rozmowa.165.09` | O. | Rekruterka | 33 | mówi o widełkach bez liczb | 2 |
| `rozmowa.165.10` | Co „o”? | Znajoma | 34 | chce usłyszeć liczbę | 7 |
| `rozmowa.165.11` | Nic. Zapisuję. | Rekruterka | 33 | mówi o widełkach bez liczb | 14 |
| `rozmowa.165.12` | A ile macie? | Znajoma | 34 | chce usłyszeć liczbę | 12 |
| `rozmowa.165.13` | Mamy owocowe czwartki. | Rekruterka | 33 | mówi o widełkach bez liczb | 22 |
| `rozmowa.165.14` | Czyli sześć. | Znajoma | 34 | chce usłyszeć liczbę | 12 |
| `rozmowa.165.15` | Tego nie powiedziałam. | Rekruterka | 33 | mówi o widełkach bez liczb | 22 |
| `rozmowa.166.01` | Wsiada wczoraj taki młody i mówi: „a czemu pan nie jedzie górą?”. | Pan Jurek | 58 | taksówkarz, opowiada o pasażerze | 65 |
| `rozmowa.166.02` | Którą górą? | Pan Staszek | 62 | taksówkarz, słucha | 11 |
| `rozmowa.166.03` | No nie wiem. Mu tak telefon pokazał. | Pan Jurek | 58 | taksówkarz, opowiada o pasażerze | 36 |
| `rozmowa.166.04` | I co? | Pan Staszek | 62 | taksówkarz, słucha | 5 |
| `rozmowa.166.05` | Mówię: proszę bardzo, prowadź pan. | Pan Jurek | 58 | taksówkarz, opowiada o pasażerze | 34 |
| `rozmowa.166.06` | I prowadził? | Pan Staszek | 62 | taksówkarz, słucha | 12 |
| `rozmowa.166.07` | W lewo, w prawo, jeszcze raz w lewo. | Pan Jurek | 58 | taksówkarz, opowiada o pasażerze | 36 |
| `rozmowa.166.08` | Dokąd on jechał? | Pan Staszek | 62 | taksówkarz, słucha | 16 |
| `rozmowa.166.09` | Na Mokotów. | Pan Jurek | 58 | taksówkarz, opowiada o pasażerze | 11 |
| `rozmowa.166.10` | I gdzie dojechaliście? | Pan Staszek | 62 | taksówkarz, słucha | 22 |
| `rozmowa.166.11` | Na Wolę. | Pan Jurek | 58 | taksówkarz, opowiada o pasażerze | 8 |
| `rozmowa.166.12` | I co powiedział? | Pan Staszek | 62 | taksówkarz, słucha | 16 |
| `rozmowa.166.13` | Że ładna okolica. | Pan Jurek | 58 | taksówkarz, opowiada o pasażerze | 17 |
| `rozmowa.167.01` | Czytaj dalej. | Ona | 28 | szuka mieszkania | 13 |
| `rozmowa.167.02` | „Przytulna kawalerka, dwadzieścia dwa metry, aneks kuchenny w łazience”. | On | 29 | czyta ogłoszenie | 72 |
| `rozmowa.167.03` | Jak w łazience? | Ona | 28 | szuka mieszkania | 15 |
| `rozmowa.167.04` | No jest zdjęcie. Płyta stoi na pralce. | On | 29 | czyta ogłoszenie | 38 |
| `rozmowa.167.05` | Ile? | Ona | 28 | szuka mieszkania | 4 |
| `rozmowa.167.06` | Trzy czterysta. | On | 29 | czyta ogłoszenie | 15 |
| `rozmowa.167.07` | Z mediami? | Ona | 28 | szuka mieszkania | 10 |
| `rozmowa.167.08` | Z widokiem. | On | 29 | czyta ogłoszenie | 11 |
| `rozmowa.167.09` | Na co? | Ona | 28 | szuka mieszkania | 6 |
| `rozmowa.167.10` | Na drugą kawalerkę. | On | 29 | czyta ogłoszenie | 19 |
| `rozmowa.167.11` | Czekaj, przejdź się. Raz, dwa, trzy, cztery kroki. To by było całe mieszkanie. | Ona | 28 | szuka mieszkania | 78 |
| `rozmowa.167.12` | Tu bym spał, a tu byś spała ty. | On | 29 | czyta ogłoszenie | 31 |
| `rozmowa.167.13` | A gdzie szafa? | Ona | 28 | szuka mieszkania | 14 |
| `rozmowa.167.14` | Szafa w korytarzu. Wspólnym. | On | 29 | czyta ogłoszenie | 28 |
| `rozmowa.167.15` | …Dzwoń, bo ktoś nam sprzątnie.<br>czytaj: Dzwoń, bo ktoś nam sprzątnie. | Ona | 28 | szuka mieszkania | 29 |
| `rozmowa.168.01` | Wychodzę spod prysznica, a w kuchni stoi pan Leszek. | Marta | 26 | niesie cudzą paprotkę | 52 |
| `rozmowa.168.02` | Właściciel? | Kaśka | 27 | znajoma, oburzona | 11 |
| `rozmowa.168.03` | Z konewką. | Marta | 26 | niesie cudzą paprotkę | 10 |
| `rozmowa.168.04` | Nie zadzwonił? | Kaśka | 27 | znajoma, oburzona | 14 |
| `rozmowa.168.05` | Mówi, że on nie do mnie, on do paprotki. | Marta | 26 | niesie cudzą paprotkę | 40 |
| `rozmowa.168.06` | To niech zabierze paprotkę. | Kaśka | 27 | znajoma, oburzona | 27 |
| `rozmowa.168.07` | Mówi, że ona jest tu zadomowiona. | Marta | 26 | niesie cudzą paprotkę | 33 |
| `rozmowa.168.08` | A ty nie? | Kaśka | 27 | znajoma, oburzona | 9 |
| `rozmowa.168.09` | Ja płacę trzy dwieście. | Marta | 26 | niesie cudzą paprotkę | 23 |
| `rozmowa.168.10` | A paprotka? | Kaśka | 27 | znajoma, oburzona | 11 |
| `rozmowa.168.11` | Paprotka ma lepszy pokój. | Marta | 26 | niesie cudzą paprotkę | 25 |
| `rozmowa.168.12` | Czekaj, to jest ona? Ta w siatce? | Kaśka | 27 | znajoma, oburzona | 33 |
| `rozmowa.168.13` | Wynoszę ją do mamy. Powiem, że uciekła. | Marta | 26 | niesie cudzą paprotkę | 39 |
| `rozmowa.169.01` | Słyszy pan? Niedziela, ósma rano. | Pan Wacław | 70 | sąsiad, oburzony wiertarką | 33 |
| `rozmowa.169.02` | Słyszę. | Pan Edek | 66 | sąsiad z trzeciego piętra | 7 |
| `rozmowa.169.03` | Trzeba nie mieć sumienia. | Pan Wacław | 70 | sąsiad, oburzony wiertarką | 25 |
| `rozmowa.169.04` | To może ktoś z drugiej klatki. | Pan Edek | 66 | sąsiad z trzeciego piętra | 30 |
| `rozmowa.169.05` | Nie, to z naszej. Z trzeciego. | Pan Wacław | 70 | sąsiad, oburzony wiertarką | 30 |
| `rozmowa.169.06` | Tak? | Pan Edek | 66 | sąsiad z trzeciego piętra | 4 |
| `rozmowa.169.07` | Pan mieszka na trzecim. | Pan Wacław | 70 | sąsiad, oburzony wiertarką | 23 |
| `rozmowa.169.08` | No mieszkam. | Pan Edek | 66 | sąsiad z trzeciego piętra | 12 |
| `rozmowa.169.09` | To kto wierci? | Pan Wacław | 70 | sąsiad, oburzony wiertarką | 14 |
| `rozmowa.169.10` | Zięć. | Pan Edek | 66 | sąsiad z trzeciego piętra | 5 |
| `rozmowa.169.11` | U pana? | Pan Wacław | 70 | sąsiad, oburzony wiertarką | 7 |
| `rozmowa.169.12` | Półkę. Ja mu mówiłem, żeby od dziewiątej. | Pan Edek | 66 | sąsiad z trzeciego piętra | 41 |
| `rozmowa.169.13` | To czemu pan nic nie powiedział? | Pan Wacław | 70 | sąsiad, oburzony wiertarką | 32 |
| `rozmowa.169.14` | Bo tak ładnie pan narzekał. | Pan Edek | 66 | sąsiad z trzeciego piętra | 27 |
| `rozmowa.170.01` | Trzydzieści lat. To spłacimy w pięćdziesiątym szóstym. | On | 31 | liczy raty | 54 |
| `rozmowa.170.02` | Ile ja będę miała lat? | Ona | 31 | pyta o kota | 22 |
| `rozmowa.170.03` | Sześćdziesiąt jeden. | On | 31 | liczy raty | 20 |
| `rozmowa.170.04` | A kot? | Ona | 31 | pyta o kota | 6 |
| `rozmowa.170.05` | Kot będzie miał trzydzieści cztery. | On | 31 | liczy raty | 35 |
| `rozmowa.170.06` | Koty tyle nie żyją. | Ona | 31 | pyta o kota | 19 |
| `rozmowa.170.07` | No to on ma dobrze. | On | 31 | liczy raty | 19 |
| `rozmowa.170.08` | Czyli on nigdy nie będzie mieszkał u siebie. | Ona | 31 | pyta o kota | 44 |
| `rozmowa.170.09` | Nikt z nas nie będzie. | On | 31 | liczy raty | 22 |
| `rozmowa.170.10` | A jak nadpłacimy? | Ona | 31 | pyta o kota | 17 |
| `rozmowa.170.11` | Z czego? | On | 31 | liczy raty | 8 |
| `rozmowa.170.12` | …No tak.<br>czytaj: No tak. | Ona | 31 | pyta o kota | 7 |
| `rozmowa.170.13` | Ale balkon jest. | On | 31 | liczy raty | 16 |
| `rozmowa.170.14` | Balkon będzie nasz pierwszy? | Ona | 31 | pyta o kota | 28 |
| `rozmowa.170.15` | Balkon tak koło czterdziestego. | On | 31 | liczy raty | 31 |
| `rozmowa.171.01` | O, pan dzisiaj wcześniej. | Pani Zofia | 72 | sąsiadka, wie wszystko | 25 |
| `rozmowa.171.02` | Dzień dobry. Tak, odwołali zajęcia. | Student | 21 | student, coraz bardziej przerażony | 35 |
| `rozmowa.171.03` | Bo we wtorki to pan wraca o osiemnastej dwadzieścia. | Pani Zofia | 72 | sąsiadka, wie wszystko | 52 |
| `rozmowa.171.04` | Możliwe. | Student | 21 | student, coraz bardziej przerażony | 8 |
| `rozmowa.171.05` | A w piątek pan wrócił o czwartej. Rano. | Pani Zofia | 72 | sąsiadka, wie wszystko | 39 |
| `rozmowa.171.06` | Byłem u kolegi. | Student | 21 | student, coraz bardziej przerażony | 15 |
| `rozmowa.171.07` | Kolega miał obcasy. | Pani Zofia | 72 | sąsiadka, wie wszystko | 19 |
| `rozmowa.171.08` | Ja nic nie mówię. Ładna dziewczyna. Lepsza od tamtej w zielonym. | Pani Zofia | 72 | sąsiadka, wie wszystko | 64 |
| `rozmowa.171.09` | Jakiej w zielonym? | Student | 21 | student, coraz bardziej przerażony | 18 |
| `rozmowa.171.10` | No tej z października. Mleko pan zostawił na gazie w poniedziałek. | Pani Zofia | 72 | sąsiadka, wie wszystko | 66 |
| `rozmowa.171.11` | Skąd pani wie? | Student | 21 | student, coraz bardziej przerażony | 14 |
| `rozmowa.171.12` | Bo wyłączyłam. | Pani Zofia | 72 | sąsiadka, wie wszystko | 14 |
| `rozmowa.172.01` | Ile zostało? | Michał | 27 | liczy śruby | 12 |
| `rozmowa.172.02` | Jedenaście. | Bartek | 28 | trzyma szafę | 11 |
| `rozmowa.172.03` | Śrub? | Michał | 27 | liczy śruby | 5 |
| `rozmowa.172.04` | I dwa takie drewniane. | Bartek | 28 | trzyma szafę | 22 |
| `rozmowa.172.05` | A szafa stoi? | Michał | 27 | liczy śruby | 13 |
| `rozmowa.172.06` | Stoi. | Bartek | 28 | trzyma szafę | 5 |
| `rozmowa.172.07` | To może dali na zapas. | Michał | 27 | liczy śruby | 22 |
| `rozmowa.172.08` | Jedenaście na zapas? | Bartek | 28 | trzyma szafę | 20 |
| `rozmowa.172.09` | Poruszaj nią. | Michał | 27 | liczy śruby | 13 |
| `rozmowa.172.10` | Nie będę nią poruszał. | Bartek | 28 | trzyma szafę | 22 |
| `rozmowa.172.11` | A drzwi się otwierają? | Michał | 27 | liczy śruby | 22 |
| `rozmowa.172.12` | Lewe. | Bartek | 28 | trzyma szafę | 5 |
| `rozmowa.172.13` | A prawe? | Michał | 27 | liczy śruby | 8 |
| `rozmowa.172.14` | Prawe są z tyłu. | Bartek | 28 | trzyma szafę | 16 |
| `rozmowa.173.01` | I jak na Białołęce? | Ela | 33 | pyta o dojazd | 19 |
| `rozmowa.173.02` | Super. Cisza, zieleń, dzik. | Krzysiek | 34 | przeprowadza się autobusem | 27 |
| `rozmowa.173.03` | A dojazd? | Ela | 33 | pyta o dojazd | 9 |
| `rozmowa.173.04` | Czterdzieści minut. | Krzysiek | 34 | przeprowadza się autobusem | 19 |
| `rozmowa.173.05` | To nieźle. | Ela | 33 | pyta o dojazd | 10 |
| `rozmowa.173.06` | No, bez korków. | Krzysiek | 34 | przeprowadza się autobusem | 15 |
| `rozmowa.173.07` | A kiedy tam nie ma korków? | Ela | 33 | pyta o dojazd | 26 |
| `rozmowa.173.08` | O czwartej rano. | Krzysiek | 34 | przeprowadza się autobusem | 16 |
| `rozmowa.173.09` | A normalnie? | Ela | 33 | pyta o dojazd | 12 |
| `rozmowa.173.10` | Normalnie to ja już w ogóle nie wracam. Wczoraj spałem u brata. | Krzysiek | 34 | przeprowadza się autobusem | 63 |
| `rozmowa.173.11` | A ten kaktus po co ci? | Ela | 33 | pyta o dojazd | 22 |
| `rozmowa.173.12` | To jest ostatni kurs. Wożę rzeczy autobusem. | Krzysiek | 34 | przeprowadza się autobusem | 44 |
| `rozmowa.173.13` | Od kiedy? | Ela | 33 | pyta o dojazd | 9 |
| `rozmowa.173.14` | Od sierpnia. | Krzysiek | 34 | przeprowadza się autobusem | 12 |
| `rozmowa.174.01` | No i co na tym zebraniu? | Żona | 44 | czeka na wieści z zebrania | 24 |
| `rozmowa.174.02` | Trzy godziny. | Mąż | 47 | wraca po trzech godzinach | 13 |
| `rozmowa.174.03` | O czym? | Żona | 44 | czeka na wieści z zebrania | 7 |
| `rozmowa.174.04` | O wycieraczce. | Mąż | 47 | wraca po trzech godzinach | 14 |
| `rozmowa.174.05` | Trzy godziny o wycieraczce? | Żona | 44 | czeka na wieści z zebrania | 27 |
| `rozmowa.174.06` | Pani z czwórki chce brązową. Pan z dziewiątki chce, żeby był napis. | Mąż | 47 | wraca po trzech godzinach | 67 |
| `rozmowa.174.07` | Jaki? | Żona | 44 | czeka na wieści z zebrania | 5 |
| `rozmowa.174.08` | „Wspaniała wspólnota”. | Mąż | 47 | wraca po trzech godzinach | 22 |
| `rozmowa.174.09` | I co przegłosowali? | Żona | 44 | czeka na wieści z zebrania | 19 |
| `rozmowa.174.10` | Nie było większości. Dwie osoby wyszły, jedna się popłakała. | Mąż | 47 | wraca po trzech godzinach | 60 |
| `rozmowa.174.11` | A dach? | Żona | 44 | czeka na wieści z zebrania | 7 |
| `rozmowa.174.12` | Jaki dach? | Mąż | 47 | wraca po trzech godzinach | 10 |
| `rozmowa.174.13` | No przecieka! | Żona | 44 | czeka na wieści z zebrania | 13 |
| `rozmowa.174.14` | A, dach. Na dach nie starczyło czasu. | Mąż | 47 | wraca po trzech godzinach | 37 |
| `rozmowa.175.01` | Bilecik proszę. | Kontroler | 50 | kontroler, wszystko już słyszał | 15 |
| `rozmowa.175.02` | Mam. Mam na pewno. | Pasażer | 25 | ma bilet w drugiej kurtce | 18 |
| `rozmowa.175.03` | Spokojnie. | Kontroler | 50 | kontroler, wszystko już słyszał | 10 |
| `rozmowa.175.04` | Tu nie… tu też nie. Kurde, w drugiej kurtce. | Pasażer | 25 | ma bilet w drugiej kurtce | 44 |
| `rozmowa.175.05` | Każdy ma w drugiej kurtce. | Kontroler | 50 | kontroler, wszystko już słyszał | 26 |
| `rozmowa.175.06` | Ale ja naprawdę mam drugą kurtkę. | Pasażer | 25 | ma bilet w drugiej kurtce | 33 |
| `rozmowa.175.07` | Ma. Zieloną. | Koleżanka | 24 | rozładował jej się telefon | 12 |
| `rozmowa.175.08` | Pani też bilecik. | Kontroler | 50 | kontroler, wszystko już słyszał | 17 |
| `rozmowa.175.09` | Ja mam w aplikacji. | Koleżanka | 24 | rozładował jej się telefon | 19 |
| `rozmowa.175.10` | To poproszę. | Kontroler | 50 | kontroler, wszystko już słyszał | 12 |
| `rozmowa.175.11` | Tylko się rozładował telefon. | Koleżanka | 24 | rozładował jej się telefon | 29 |
| `rozmowa.175.12` | W drugiej kurtce ładowarka? | Kontroler | 50 | kontroler, wszystko już słyszał | 27 |
| `rozmowa.175.13` | …Skąd pan wie?<br>czytaj: Skąd pan wie? | Pasażer | 25 | ma bilet w drugiej kurtce | 13 |
| `rozmowa.176.01` | O, za minutę. | Marta | 31 | wierzy tablicy | 13 |
| `rozmowa.176.02` | Proszę pani, tam jest minuta od kwadransa. | Pan Andrzej | 68 | starszy pan na przystanku | 42 |
| `rozmowa.176.03` | Jak to? | Marta | 31 | wierzy tablicy | 7 |
| `rozmowa.176.04` | Potwierdzam. Byłem tu przy dwóch, potem była jedna i stoi. | Student | 22 | pamięta, jak były dwie minuty | 58 |
| `rozmowa.176.05` | Wczoraj było tak samo. | Pan Andrzej | 68 | starszy pan na przystanku | 22 |
| `rozmowa.176.06` | I przyjechał? | Marta | 31 | wierzy tablicy | 13 |
| `rozmowa.176.07` | Przyjechały trzy naraz. | Pan Andrzej | 68 | starszy pan na przystanku | 23 |
| `rozmowa.176.08` | O! Zmieniło się. | Student | 22 | pamięta, jak były dwie minuty | 16 |
| `rozmowa.176.09` | Na ile? | Marta | 31 | wierzy tablicy | 7 |
| `rozmowa.176.10` | Na dwanaście minut. | Student | 22 | pamięta, jak były dwie minuty | 19 |
| `rozmowa.176.11` | No i ładnie. Z minuty na dwanaście. | Pan Andrzej | 68 | starszy pan na przystanku | 35 |
| `rozmowa.176.12` | To ja pójdę pieszo. | Marta | 31 | wierzy tablicy | 19 |
| `rozmowa.176.13` | Jedzie! | Student | 22 | pamięta, jak były dwie minuty | 7 |
| `rozmowa.176.14` | Zawsze tak jest. Musi ktoś odejść. | Pan Andrzej | 68 | starszy pan na przystanku | 34 |
| `rozmowa.177.01` | Ale tu dzisiaj duszno. | Pani Hanka | 70 | jest jej duszno | 22 |
| `rozmowa.177.02` | Mnie wieje. | Pani Krysia | 73 | boi się przeciągu | 11 |
| `rozmowa.177.03` | Gdzie pani wieje, tu nie ma czym oddychać. | Pani Hanka | 70 | jest jej duszno | 42 |
| `rozmowa.177.04` | Po nogach. | Pani Krysia | 73 | boi się przeciągu | 10 |
| `rozmowa.177.05` | W tramwaju otworzyłam okno, to pani zamknęła. | Pani Hanka | 70 | jest jej duszno | 45 |
| `rozmowa.177.06` | Bo był przeciąg. | Pani Krysia | 73 | boi się przeciągu | 16 |
| `rozmowa.177.07` | Od powietrza jeszcze nikt nie umarł. | Pani Hanka | 70 | jest jej duszno | 36 |
| `rozmowa.177.08` | Moja kuzynka. | Pani Krysia | 73 | boi się przeciągu | 13 |
| `rozmowa.177.09` | Od powietrza? | Pani Hanka | 70 | jest jej duszno | 13 |
| `rozmowa.177.10` | Od przeciągu. W osiemdziesiątym trzecim. | Pani Krysia | 73 | boi się przeciągu | 40 |
| `rozmowa.177.11` | O Boże. I co jej było? | Pani Hanka | 70 | jest jej duszno | 22 |
| `rozmowa.177.12` | Miała dziewięćdziesiąt osiem lat. | Pani Krysia | 73 | boi się przeciągu | 33 |
| `rozmowa.178.01` | To jest bułka. Jedna. | Klient | 29 | ma jedną bułkę | 21 |
| `rozmowa.178.02` | Nieoczekiwany przedmiot w strefie pakowania. | Kasa | 35 | kasa samoobsługowa | 44 |
| `rozmowa.178.03` | Oczekiwany. To jest bułka. | Klient | 29 | ma jedną bułkę | 26 |
| `rozmowa.178.04` | Ona cię nie słyszy. | Koleżanka | 27 | koleżanka klienta | 19 |
| `rozmowa.178.05` | Słyszy. Tylko nie wierzy. | Klient | 29 | ma jedną bułkę | 25 |
| `rozmowa.178.06` | Proszę czekać na pomoc obsługi. | Kasa | 35 | kasa samoobsługowa | 31 |
| `rozmowa.178.07` | Za bułkę za osiemdziesiąt groszy. | Klient | 29 | ma jedną bułkę | 33 |
| `rozmowa.178.08` | Połóż ją jeszcze raz. | Koleżanka | 27 | koleżanka klienta | 21 |
| `rozmowa.178.09` | Kładę. | Klient | 29 | ma jedną bułkę | 6 |
| `rozmowa.178.10` | Proszę usunąć przedmiot. | Kasa | 35 | kasa samoobsługowa | 24 |
| `rozmowa.178.11` | To mam kłaść czy usuwać? | Klient | 29 | ma jedną bułkę | 24 |
| `rozmowa.178.12` | Zjedz ją i idźmy. | Koleżanka | 27 | koleżanka klienta | 17 |
| `rozmowa.179.01` | Mamy wszystko? | On | 28 | niesie dmuchany materac | 14 |
| `rozmowa.179.02` | Świeczka jest, awokado jest. | Ona | 28 | czuje, że o czymś zapomnieli | 28 |
| `rozmowa.179.03` | Materac jest. | On | 28 | niesie dmuchany materac | 13 |
| `rozmowa.179.04` | Po co nam materac? | Ona | 28 | czuje, że o czymś zapomnieli | 18 |
| `rozmowa.179.05` | Był za czterdzieści dziewięć. | On | 28 | niesie dmuchany materac | 29 |
| `rozmowa.179.06` | Jest grudzień. | Ona | 28 | czuje, że o czymś zapomnieli | 14 |
| `rozmowa.179.07` | No właśnie dlatego. | On | 28 | niesie dmuchany materac | 19 |
| `rozmowa.179.08` | Chodzi mi po głowie, że po coś konkretnego przyszliśmy. | Ona | 28 | czuje, że o czymś zapomnieli | 55 |
| `rozmowa.179.09` | Po świeczkę? | On | 28 | niesie dmuchany materac | 12 |
| `rozmowa.179.10` | Nie. Coś do kawy. | Ona | 28 | czuje, że o czymś zapomnieli | 17 |
| `rozmowa.179.11` | Ciastka? | On | 28 | niesie dmuchany materac | 8 |
| `rozmowa.179.12` | Kurwa. Mleko. | Ona | 28 | czuje, że o czymś zapomnieli | 13 |
| `rozmowa.179.12.czysta` | O nie. Mleko. | Ona | 28 | czuje, że o czymś zapomnieli | 13 |
| `rozmowa.179.13` | Wracamy? | On | 28 | niesie dmuchany materac | 8 |
| `rozmowa.179.14` | Z materacem? | Ona | 28 | czuje, że o czymś zapomnieli | 12 |
| `rozmowa.180.01` | Pan długo będzie tu stał? | Kierowca | 43 | szuka miejsca do parkowania | 25 |
| `rozmowa.180.02` | Ja tylko na chwilę. | Drugi | 38 | stoi od poniedziałku na awaryjnych | 19 |
| `rozmowa.180.03` | Pan tu jest od poniedziałku. | Kierowca | 43 | szuka miejsca do parkowania | 28 |
| `rozmowa.180.04` | Ale na awaryjnych. | Drugi | 38 | stoi od poniedziałku na awaryjnych | 18 |
| `rozmowa.180.05` | Akumulator panu padnie. | Kierowca | 43 | szuka miejsca do parkowania | 23 |
| `rozmowa.180.06` | Padł we wtorek. | Drugi | 38 | stoi od poniedziałku na awaryjnych | 15 |
| `rozmowa.180.07` | To czemu mrugają? | Kierowca | 43 | szuka miejsca do parkowania | 17 |
| `rozmowa.180.08` | Podłączyłem drugi. Bo inaczej by wyglądało, że parkuję. | Drugi | 38 | stoi od poniedziałku na awaryjnych | 55 |
| `rozmowa.180.09` | A te kartki za wycieraczką? | Kierowca | 43 | szuka miejsca do parkowania | 27 |
| `rozmowa.180.10` | Mandaty. Ale jeden to ulotka, silownia. | Drugi | 38 | stoi od poniedziałku na awaryjnych | 39 |
| `rozmowa.180.11` | To ja stanę za panem. | Kierowca | 43 | szuka miejsca do parkowania | 21 |
| `rozmowa.180.12` | Na długo? | Drugi | 38 | stoi od poniedziałku na awaryjnych | 9 |
| `rozmowa.180.13` | Na chwilę. | Kierowca | 43 | szuka miejsca do parkowania | 10 |
| `rozmowa.181.01` | Mamo, dlaczego ten pan śpi? | Synek | 6 | pyta bardzo głośno | 27 |
| `rozmowa.181.02` | Ciszej, kochanie. Bo jest zmęczony. | Mama | 34 | mówi szeptem | 35 |
| `rozmowa.181.03` | A czym? | Synek | 6 | pyta bardzo głośno | 7 |
| `rozmowa.181.04` | Pracą. | Mama | 34 | mówi szeptem | 6 |
| `rozmowa.181.05` | Jaką pracą? | Synek | 6 | pyta bardzo głośno | 11 |
| `rozmowa.181.06` | Nie wiem. Chodź. | Mama | 34 | mówi szeptem | 16 |
| `rozmowa.181.07` | A dlaczego nie ma buta? | Synek | 6 | pyta bardzo głośno | 23 |
| `rozmowa.181.08` | Bo mu gorąco. | Mama | 34 | mówi szeptem | 13 |
| `rozmowa.181.09` | W jedną nogę? | Synek | 6 | pyta bardzo głośno | 13 |
| `rozmowa.181.10` | Tak bywa. | Mama | 34 | mówi szeptem | 9 |
| `rozmowa.181.11` | Tata też tak spał. | Synek | 6 | pyta bardzo głośno | 18 |
| `rozmowa.181.12` | Tata spał w domu. | Mama | 34 | mówi szeptem | 17 |
| `rozmowa.181.13` | Ale w przedpokoju. | Synek | 6 | pyta bardzo głośno | 18 |
| `rozmowa.181.14` | Idziemy na lody? | Mama | 34 | mówi szeptem | 16 |
| `rozmowa.182.01` | Panowie przeszli na czerwonym. | Policjant | 42 | policjant, spokojny | 30 |
| `rozmowa.182.02` | Bardzo przepraszamy. | Łukasz | 29 | przeprasza | 20 |
| `rozmowa.182.03` | Na pierwszy raz pouczenie i… | Policjant | 42 | policjant, spokojny | 28 |
| `rozmowa.182.04` | Ale czemu na pierwszy? My tu codziennie tak przechodzimy. | Marcin | 28 | za dużo tłumaczy | 57 |
| `rozmowa.182.05` | Marcin. | Łukasz | 29 | przeprasza | 7 |
| `rozmowa.182.06` | No bo ono jest strasznie długie. Raz mierzyłem. | Marcin | 28 | za dużo tłumaczy | 47 |
| `rozmowa.182.07` | Codziennie? | Policjant | 42 | policjant, spokojny | 11 |
| `rozmowa.182.08` | Kolega żartuje. | Łukasz | 29 | przeprasza | 15 |
| `rozmowa.182.09` | Nie żartuję. Rano też. | Marcin | 28 | za dużo tłumaczy | 22 |
| `rozmowa.182.10` | To poproszę dokumenty. | Policjant | 42 | policjant, spokojny | 22 |
| `rozmowa.182.11` | Ja cię zabiję. | Łukasz | 29 | przeprasza | 14 |
| `rozmowa.182.12` | No ale przecież mówię prawdę. | Marcin | 28 | za dużo tłumaczy | 29 |
| `rozmowa.182.13` | No właśnie, kurwa. | Łukasz | 29 | przeprasza | 18 |
| `rozmowa.182.13.czysta` | No właśnie. | Łukasz | 29 | przeprasza | 11 |
| `rozmowa.183.01` | No i gdzie mi się otworzyło? | Halina | 67 | starsza pani przy paczkomacie | 28 |
| `rozmowa.183.02` | Na górze, proszę pani. O, tam. | Bartosz | 30 | pomaga, zwraca garnek | 30 |
| `rozmowa.183.03` | No oczywiście. | Halina | 67 | starsza pani przy paczkomacie | 14 |
| `rozmowa.183.04` | Może pomogę? | Kinga | 26 | pomyliła paczkomaty | 12 |
| `rozmowa.183.05` | Nie, nie, ja sama. …No nie, jednak nie sama. | Halina | 67 | starsza pani przy paczkomacie | 44 |
| `rozmowa.183.06` | Ja sięgnę. | Bartosz | 30 | pomaga, zwraca garnek | 10 |
| `rozmowa.183.07` | Tylko ostrożnie, bo to garnek. | Halina | 67 | starsza pani przy paczkomacie | 30 |
| `rozmowa.183.08` | O matko. Jakie to ciężkie. Co pani w nim ma? | Bartosz | 30 | pomaga, zwraca garnek | 44 |
| `rozmowa.183.09` | Drugi garnek. | Halina | 67 | starsza pani przy paczkomacie | 13 |
| `rozmowa.183.10` | Przepraszam, a mnie się nic nie otwiera. | Kinga | 26 | pomyliła paczkomaty | 40 |
| `rozmowa.183.11` | A kod pani dostała? | Bartosz | 30 | pomaga, zwraca garnek | 19 |
| `rozmowa.183.12` | Dostałam. O. „Czas na odbiór minął wczoraj”. | Kinga | 26 | pomyliła paczkomaty | 44 |
| `rozmowa.183.13` | To trzeba dzwonić. | Halina | 67 | starsza pani przy paczkomacie | 18 |
| `rozmowa.183.14` | Do kogo? | Kinga | 26 | pomyliła paczkomaty | 8 |
| `rozmowa.183.15` | Ja zawsze dzwonię do syna. | Halina | 67 | starsza pani przy paczkomacie | 26 |
| `rozmowa.183.16` | A to na pewno jest ten paczkomat? | Bartosz | 30 | pomaga, zwraca garnek | 33 |
| `rozmowa.183.17` | No Marszałkowska… A nie. Puławska. | Kinga | 26 | pomyliła paczkomaty | 34 |
| `rozmowa.183.18` | To kawałek. | Bartosz | 30 | pomaga, zwraca garnek | 11 |
| `rozmowa.183.19` | A pan co odbiera? | Halina | 67 | starsza pani przy paczkomacie | 17 |
| `rozmowa.183.20` | Ja nadaję. Zwrot. | Bartosz | 30 | pomaga, zwraca garnek | 17 |
| `rozmowa.183.21` | Co pan zwraca? | Halina | 67 | starsza pani przy paczkomacie | 14 |
| `rozmowa.183.22` | …Garnek.<br>czytaj: Garnek. | Bartosz | 30 | pomaga, zwraca garnek | 7 |
| `rozmowa.183.23` | Za duży czy za mały? | Halina | 67 | starsza pani przy paczkomacie | 20 |
| `rozmowa.184.01` | Chłopiec czy dziewczynka? | Pan z labradorem | 48 | właściciel labradora Rambo | 25 |
| `rozmowa.184.02` | Dziewczynka. Figa. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 18 |
| `rozmowa.184.03` | Mój chłopak. Rambo. | Pan z labradorem | 48 | właściciel labradora Rambo | 19 |
| `rozmowa.184.04` | Rambo. Groźny? | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 14 |
| `rozmowa.184.05` | Boi się suszarki. | Pan z labradorem | 48 | właściciel labradora Rambo | 17 |
| `rozmowa.184.06` | Moja odkurzacza. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 16 |
| `rozmowa.184.07` | No. | Pan z labradorem | 48 | właściciel labradora Rambo | 3 |
| `rozmowa.184.08` | …Polubiły się.<br>czytaj: Polubiły się. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 13 |
| `rozmowa.184.09` | Polubiły. | Pan z labradorem | 48 | właściciel labradora Rambo | 9 |
| `rozmowa.184.10` | A pan tu często? | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 16 |
| `rozmowa.184.11` | Codziennie. Siódma i dwudziesta. | Pan z labradorem | 48 | właściciel labradora Rambo | 32 |
| `rozmowa.184.12` | Ja też dwudziesta. Dziwne, że się nie znamy. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 44 |
| `rozmowa.184.13` | Znamy się. Pan mnie w zeszłym tygodniu pytał, czy chłopiec czy dziewczynka. | Pan z labradorem | 48 | właściciel labradora Rambo | 75 |
| `rozmowa.184.14` | …Rambo!<br>czytaj: Rambo! | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 6 |
| `rozmowa.184.15` | No Rambo. | Pan z labradorem | 48 | właściciel labradora Rambo | 9 |
| `rozmowa.184.16` | Bo ja psy pamiętam. Ludzi gorzej. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 33 |
| `rozmowa.184.17` | Marcin. | Pan z labradorem | 48 | właściciel labradora Rambo | 7 |
| `rozmowa.184.18` | O, też Marcin. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 14 |
| `rozmowa.184.19` | No proszę. | Pan z labradorem | 48 | właściciel labradora Rambo | 10 |
| `rozmowa.184.20` | …Zimno dzisiaj.<br>czytaj: Zimno dzisiaj. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 14 |
| `rozmowa.184.21` | Ale sucho. | Pan z labradorem | 48 | właściciel labradora Rambo | 10 |
| `rozmowa.184.22` | Sucho. To ważne przy łapach. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 28 |
| `rozmowa.184.23` | Rambo, zostaw. Zostaw panią. Czekaj, pan jest zaplątany. | Pan z labradorem | 48 | właściciel labradora Rambo | 56 |
| `rozmowa.184.24` | To pan jest zaplątany. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 22 |
| `rozmowa.184.25` | Niech pan podniesie nogę. | Pan z labradorem | 48 | właściciel labradora Rambo | 25 |
| `rozmowa.184.26` | Którą? | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 6 |
| `rozmowa.184.27` | Nie tę. | Pan z labradorem | 48 | właściciel labradora Rambo | 7 |
| `rozmowa.184.28` | Dobra. Figa, idziemy. To do jutra. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 34 |
| `rozmowa.184.29` | Do jutra. O dwudziestej. | Pan z labradorem | 48 | właściciel labradora Rambo | 24 |
| `rozmowa.184.30` | Miło było poznać. | Pan z jamnikiem | 45 | właściciel jamniczki Figi, pamięta psy | 17 |
| `rozmowa.185.01` | To mama w tym roku jest u ciebie. | Agnieszka | 44 | siostra, wykręca się | 33 |
| `rozmowa.185.02` | U mnie była w zeszłym. | Dorota | 47 | siostra, pamięta wszystko | 22 |
| `rozmowa.185.03` | W zeszłym była u mnie. | Agnieszka | 44 | siostra, wykręca się | 22 |
| `rozmowa.185.04` | W Wigilię. A kto ją miał od pierwszego święta do Trzech Króli? | Dorota | 47 | siostra, pamięta wszystko | 62 |
| `rozmowa.185.05` | Bo był śnieg! | Agnieszka | 44 | siostra, wykręca się | 13 |
| `rozmowa.185.06` | Przez dwa tygodnie? | Dorota | 47 | siostra, pamięta wszystko | 19 |
| `rozmowa.185.07` | Ja mam małe mieszkanie. | Agnieszka | 44 | siostra, wykręca się | 23 |
| `rozmowa.185.08` | A ja mam Marka. | Dorota | 47 | siostra, pamięta wszystko | 15 |
| `rozmowa.185.09` | No, z Markiem to ona się akurat lubi. | Agnieszka | 44 | siostra, wykręca się | 37 |
| `rozmowa.185.10` | Ona się lubi. Marek nie. | Dorota | 47 | siostra, pamięta wszystko | 24 |
| `rozmowa.185.11` | A pytałaś ją, gdzie by chciała? | Agnieszka | 44 | siostra, wykręca się | 31 |
| `rozmowa.185.12` | Pytałam. | Dorota | 47 | siostra, pamięta wszystko | 8 |
| `rozmowa.185.13` | I co? | Agnieszka | 44 | siostra, wykręca się | 5 |
| `rozmowa.185.14` | Powiedziała, że nie chce nikomu robić kłopotu i że jedzie do Ciechocinka. | Dorota | 47 | siostra, pamięta wszystko | 73 |
| `rozmowa.185.15` | Sama? | Agnieszka | 44 | siostra, wykręca się | 5 |
| `rozmowa.185.16` | Z jakimś Ryszardem. | Dorota | 47 | siostra, pamięta wszystko | 19 |
| `rozmowa.185.17` | Z jakim, kurwa, Ryszardem? | Agnieszka | 44 | siostra, wykręca się | 26 |
| `rozmowa.185.17.czysta` | Z jakim znowu Ryszardem? | Agnieszka | 44 | siostra, wykręca się | 24 |
| `rozmowa.186.01` | Halo? Słyszysz mnie? | Tata | 56 | dzwoni, że nic się nie stało | 20 |
| `rozmowa.186.02` | Słyszę, tato. Co się stało? | Córka | 25 | je kanapkę na ławce | 27 |
| `rozmowa.186.03` | Nic się nie stało. | Tata | 56 | dzwoni, że nic się nie stało | 18 |
| `rozmowa.186.04` | To czemu dzwonisz? | Córka | 25 | je kanapkę na ławce | 18 |
| `rozmowa.186.05` | Żeby ci powiedzieć, że nic się nie stało. Jakby mama dzwoniła. | Tata | 56 | dzwoni, że nic się nie stało | 62 |
| `rozmowa.186.06` | A co by mama powiedziała? | Córka | 25 | je kanapkę na ławce | 25 |
| `rozmowa.186.07` | No że się stało. | Tata | 56 | dzwoni, że nic się nie stało | 16 |
| `rozmowa.186.08` | Tato. | Córka | 25 | je kanapkę na ławce | 5 |
| `rozmowa.186.09` | Ale już nie leci. | Tata | 56 | dzwoni, że nic się nie stało | 17 |
| `rozmowa.186.10` | Co nie leci? | Córka | 25 | je kanapkę na ławce | 12 |
| `rozmowa.186.11` | Woda. Jadłaś coś? | Tata | 56 | dzwoni, że nic się nie stało | 17 |
| `rozmowa.186.12` | Jem. Skąd leciała woda? | Córka | 25 | je kanapkę na ławce | 23 |
| `rozmowa.186.13` | Od nas. Do sąsiadów. | Tata | 56 | dzwoni, że nic się nie stało | 20 |
| `rozmowa.186.14` | Jezu. Dużo? | Córka | 25 | je kanapkę na ławce | 11 |
| `rozmowa.186.15` | Oni mówią, że dużo. A co jesz? | Tata | 56 | dzwoni, że nic się nie stało | 30 |
| `rozmowa.186.16` | Kanapkę. | Córka | 25 | je kanapkę na ławce | 8 |
| `rozmowa.186.17` | No to smacznego. Nic się nie stało. | Tata | 56 | dzwoni, że nic się nie stało | 35 |
| `rozmowa.187.01` | Przyszło mi, że mam dopłacić złoty pięćdziesiąt. | Babcia | 75 | chce dopłacić do paczki | 48 |
| `rozmowa.187.02` | Za co? | Wnuk | 23 | pilnuje karty | 6 |
| `rozmowa.187.03` | Do paczki. | Babcia | 75 | chce dopłacić do paczki | 10 |
| `rozmowa.187.04` | A zamawiałaś paczkę? | Wnuk | 23 | pilnuje karty | 20 |
| `rozmowa.187.05` | Nie. Ale może ktoś mi wysłał. | Babcia | 75 | chce dopłacić do paczki | 29 |
| `rozmowa.187.06` | Babciu, to jest oszustwo. Kliknęłaś? | Wnuk | 23 | pilnuje karty | 36 |
| `rozmowa.187.07` | W co? | Babcia | 75 | chce dopłacić do paczki | 5 |
| `rozmowa.187.08` | W ten niebieski napis. | Wnuk | 23 | pilnuje karty | 22 |
| `rozmowa.187.09` | Tylko raz. | Babcia | 75 | chce dopłacić do paczki | 10 |
| `rozmowa.187.10` | I co się pokazało? | Wnuk | 23 | pilnuje karty | 18 |
| `rozmowa.187.11` | Bank. Bardzo ładny. | Babcia | 75 | chce dopłacić do paczki | 19 |
| `rozmowa.187.12` | Wpisałaś coś? | Wnuk | 23 | pilnuje karty | 13 |
| `rozmowa.187.13` | Nie, bo nie miałam okularów. | Babcia | 75 | chce dopłacić do paczki | 28 |
| `rozmowa.187.14` | O matko. Całe szczęście. | Wnuk | 23 | pilnuje karty | 24 |
| `rozmowa.187.15` | Dlatego czekałam na ciebie, żebyś mi wpisał. | Babcia | 75 | chce dopłacić do paczki | 44 |
| `rozmowa.187.16` | Schowaj tę kartę. | Wnuk | 23 | pilnuje karty | 17 |
| `rozmowa.187.17` | Ale to tylko złoty pięćdziesiąt. | Babcia | 75 | chce dopłacić do paczki | 32 |
| `rozmowa.187.18` | Dzwonimy do banku. Do prawdziwego. | Wnuk | 23 | pilnuje karty | 34 |
| `rozmowa.188.01` | Dzisiaj twoja kolej. | Ona | 31 | niewyspana mama | 20 |
| `rozmowa.188.02` | Ja wstawałem wczoraj. | On | 33 | niewyspany tata | 21 |
| `rozmowa.188.03` | Wczoraj ja wstawałam. | Ona | 31 | niewyspana mama | 21 |
| `rozmowa.188.04` | O trzeciej? | On | 33 | niewyspany tata | 11 |
| `rozmowa.188.05` | O trzeciej i o piątej. | Ona | 31 | niewyspana mama | 22 |
| `rozmowa.188.06` | O piątej to byłem ja. | On | 33 | niewyspany tata | 21 |
| `rozmowa.188.07` | Ty o piątej poszedłeś siku. | Ona | 31 | niewyspana mama | 27 |
| `rozmowa.188.08` | Ale zajrzałem. | On | 33 | niewyspany tata | 14 |
| `rozmowa.188.09` | I co? | Ona | 31 | niewyspana mama | 5 |
| `rozmowa.188.10` | Spał. | On | 33 | niewyspany tata | 5 |
| `rozmowa.188.11` | Bo go przed chwilą uśpiłam! | Ona | 31 | niewyspana mama | 27 |
| `rozmowa.188.12` | Ciszej, bo go obudzisz. | On | 33 | niewyspany tata | 23 |
| `rozmowa.188.13` | On nie śpi. On na nas patrzy. | Ona | 31 | niewyspana mama | 29 |
| `rozmowa.188.14` | Od kiedy? | On | 33 | niewyspany tata | 9 |
| `rozmowa.188.15` | Nie wiem. Chyba od wtorku. | Ona | 31 | niewyspana mama | 26 |
| `rozmowa.188.16` | A co dzisiaj jest? | On | 33 | niewyspany tata | 18 |
| `rozmowa.188.17` | …Bujaj.<br>czytaj: Bujaj. | Ona | 31 | niewyspana mama | 6 |
| `rozmowa.189.01` | Tata kupił drona. | Szymon | 17 | starszy brat | 17 |
| `rozmowa.189.02` | Wiem. Widziałem pudełko. | Filip | 15 | młodszy brat | 24 |
| `rozmowa.189.03` | A drona widziałeś? | Szymon | 17 | starszy brat | 18 |
| `rozmowa.189.04` | Nie. | Filip | 15 | młodszy brat | 4 |
| `rozmowa.189.05` | No właśnie. Pytam go, gdzie jest, a on mówi, że „lata”. | Szymon | 17 | starszy brat | 55 |
| `rozmowa.189.06` | Od kiedy? | Filip | 15 | młodszy brat | 9 |
| `rozmowa.189.07` | Od niedzieli. | Szymon | 17 | starszy brat | 13 |
| `rozmowa.189.08` | Bateria trzyma dwadzieścia minut. | Filip | 15 | młodszy brat | 33 |
| `rozmowa.189.09` | Wiem. On też wie. | Szymon | 17 | starszy brat | 17 |
| `rozmowa.189.10` | A co mówi mama? | Filip | 15 | młodszy brat | 15 |
| `rozmowa.189.11` | Że mieli porozmawiać z sąsiadem o szybie. | Szymon | 17 | starszy brat | 41 |
| `rozmowa.189.12` | O jakiej szybie? | Filip | 15 | młodszy brat | 16 |
| `rozmowa.189.13` | Nie chciała powiedzieć. | Szymon | 17 | starszy brat | 23 |
| `rozmowa.189.14` | Ty, a co to tam mruga? | Filip | 15 | młodszy brat | 22 |
| `rozmowa.189.15` | Gdzie? | Szymon | 17 | starszy brat | 6 |
| `rozmowa.189.16` | No na tym drzewie. | Filip | 15 | młodszy brat | 18 |
| `rozmowa.189.17` | …Dzwoń do taty. Albo nie. Dzwoń do mamy.<br>czytaj: Dzwoń do taty. Albo nie. Dzwoń do mamy. | Szymon | 17 | starszy brat | 39 |
| `rozmowa.190.01` | A kto tam będzie? | Mama | 43 | wypytuje | 17 |
| `rozmowa.190.02` | Ludzie. | Oliwia | 15 | idzie trzy kroki przed mamą | 7 |
| `rozmowa.190.03` | Jacy? | Mama | 43 | wypytuje | 5 |
| `rozmowa.190.04` | Normalni. | Oliwia | 15 | idzie trzy kroki przed mamą | 9 |
| `rozmowa.190.05` | A z imienia? | Mama | 43 | wypytuje | 12 |
| `rozmowa.190.06` | Nie znasz. | Oliwia | 15 | idzie trzy kroki przed mamą | 10 |
| `rozmowa.190.07` | To mnie poznaj. | Mama | 43 | wypytuje | 15 |
| `rozmowa.190.08` | Mamo, idź trochę dalej. | Oliwia | 15 | idzie trzy kroki przed mamą | 23 |
| `rozmowa.190.09` | Jak dalej? Idę obok. | Mama | 43 | wypytuje | 20 |
| `rozmowa.190.10` | No właśnie. | Oliwia | 15 | idzie trzy kroki przed mamą | 11 |
| `rozmowa.190.11` | A rodzice będą? | Mama | 43 | wypytuje | 15 |
| `rozmowa.190.12` | Czyi? | Oliwia | 15 | idzie trzy kroki przed mamą | 5 |
| `rozmowa.190.13` | No tych normalnych. | Mama | 43 | wypytuje | 19 |
| `rozmowa.190.14` | W domu obok. | Oliwia | 15 | idzie trzy kroki przed mamą | 12 |
| `rozmowa.190.15` | W jakim domu obok? | Mama | 43 | wypytuje | 18 |
| `rozmowa.190.16` | W swoim. | Oliwia | 15 | idzie trzy kroki przed mamą | 8 |
| `rozmowa.190.17` | O jedenastej jesteś z powrotem. | Mama | 43 | wypytuje | 31 |
| `rozmowa.190.18` | O pierwszej. | Oliwia | 15 | idzie trzy kroki przed mamą | 12 |
| `rozmowa.190.19` | O jedenastej. | Mama | 43 | wypytuje | 13 |
| `rozmowa.190.20` | O dwunastej i możesz iść obok. | Oliwia | 15 | idzie trzy kroki przed mamą | 30 |
| `rozmowa.191.01` | Cukiernica to jest stół młodych. | Karolina | 29 | panna młoda, ustawia stoły | 32 |
| `rozmowa.191.02` | Dobra. Solniczka to ciocia Bożena. | Iza | 31 | kuzynka, zna rodzinę | 34 |
| `rozmowa.191.03` | I teraz wujek Zbyszek. | Karolina | 29 | panna młoda, ustawia stoły | 22 |
| `rozmowa.191.04` | Daleko od Bożeny. | Iza | 31 | kuzynka, zna rodzinę | 17 |
| `rozmowa.191.05` | I od baru. | Karolina | 29 | panna młoda, ustawia stoły | 10 |
| `rozmowa.191.06` | I od orkiestry, bo zabierze mikrofon. | Iza | 31 | kuzynka, zna rodzinę | 37 |
| `rozmowa.191.07` | To tutaj, przy oknie? | Karolina | 29 | panna młoda, ustawia stoły | 21 |
| `rozmowa.191.08` | Z kim? | Iza | 31 | kuzynka, zna rodzinę | 6 |
| `rozmowa.191.09` | Z rodziną Pawła. | Karolina | 29 | panna młoda, ustawia stoły | 16 |
| `rozmowa.191.10` | Oni go nie znają. | Iza | 31 | kuzynka, zna rodzinę | 17 |
| `rozmowa.191.11` | No właśnie. | Karolina | 29 | panna młoda, ustawia stoły | 11 |
| `rozmowa.191.12` | Nie możesz im tego zrobić. To jest miła rodzina. | Iza | 31 | kuzynka, zna rodzinę | 48 |
| `rozmowa.191.13` | To przy dzieciach. | Karolina | 29 | panna młoda, ustawia stoły | 18 |
| `rozmowa.191.14` | Po ostatnim weselu dzieci mówiły „kurwa” do września. | Iza | 31 | kuzynka, zna rodzinę | 53 |
| `rozmowa.191.14.czysta` | Po ostatnim weselu dzieci mówiły brzydkie słowa do września. | Iza | 31 | kuzynka, zna rodzinę | 60 |
| `rozmowa.191.15` | A gdyby go nie zapraszać? | Karolina | 29 | panna młoda, ustawia stoły | 25 |
| `rozmowa.191.16` | On już kupił garnitur. | Iza | 31 | kuzynka, zna rodzinę | 22 |
| `rozmowa.191.17` | Skąd wie, kiedy jest wesele? | Karolina | 29 | panna młoda, ustawia stoły | 28 |
| `rozmowa.191.18` | Bo on prowadzi samochód z wódką. | Iza | 31 | kuzynka, zna rodzinę | 32 |
| `rozmowa.192.01` | Nie widziałaś okularów? | Dziadek | 74 | szuka okularów | 23 |
| `rozmowa.192.02` | Widziałam. | Babcia | 72 | widzi je na jego głowie | 10 |
| `rozmowa.192.03` | Gdzie? | Dziadek | 74 | szuka okularów | 6 |
| `rozmowa.192.04` | A gdzie je zgubiłeś? | Babcia | 72 | widzi je na jego głowie | 20 |
| `rozmowa.192.05` | Ja ich nie zgubiłem. Ja je odłożyłem. | Dziadek | 74 | szuka okularów | 37 |
| `rozmowa.192.06` | To weź stamtąd, gdzie odłożyłeś. | Babcia | 72 | widzi je na jego głowie | 32 |
| `rozmowa.192.07` | Gdybym wiedział, gdzie odłożyłem, tobym nie pytał. | Dziadek | 74 | szuka okularów | 50 |
| `rozmowa.192.08` | Czyli zgubiłeś. | Babcia | 72 | widzi je na jego głowie | 15 |
| `rozmowa.192.09` | Odłożyłem w nieznane miejsce. | Dziadek | 74 | szuka okularów | 29 |
| `rozmowa.192.10` | A w kieszeni patrzyłeś? | Babcia | 72 | widzi je na jego głowie | 23 |
| `rozmowa.192.11` | Patrzyłem. W tej jest chusteczka, a w tej druga chusteczka. | Dziadek | 74 | szuka okularów | 59 |
| `rozmowa.192.12` | A wyżej? | Babcia | 72 | widzi je na jego głowie | 8 |
| `rozmowa.192.13` | Co wyżej? | Dziadek | 74 | szuka okularów | 9 |
| `rozmowa.192.14` | Nic. Szukaj sobie. | Babcia | 72 | widzi je na jego głowie | 18 |
| `rozmowa.192.15` | Ty się śmiejesz. | Dziadek | 74 | szuka okularów | 16 |
| `rozmowa.192.16` | Ja? Skąd. Podrap się po głowie, to ci się przypomni. | Babcia | 72 | widzi je na jego głowie | 52 |
| `rozmowa.192.17` | …Długo wiedziałaś?<br>czytaj: Długo wiedziałaś? | Dziadek | 74 | szuka okularów | 17 |
| `rozmowa.192.18` | Od Placu Zbawiciela. | Babcia | 72 | widzi je na jego głowie | 20 |
| `rozmowa.193.01` | Państwo tak. Pan nie. | Ochroniarz | 46 | bramkarz, znudzony | 21 |
| `rozmowa.193.02` | Ale my jesteśmy razem. | Mikołaj | 25 | kolega, już wchodzi | 22 |
| `rozmowa.193.03` | To teraz są państwo osobno. | Ochroniarz | 46 | bramkarz, znudzony | 27 |
| `rozmowa.193.04` | Spoko, idźcie. | Sebastian | 26 | niewpuszczony, w sandałach | 14 |
| `rozmowa.193.05` | Na pewno? | Zosia | 24 | koleżanka | 9 |
| `rozmowa.193.06` | No spoko, mówię. | Sebastian | 26 | niewpuszczony, w sandałach | 16 |
| `rozmowa.193.07` | Bo my możemy zostać. | Klara | 25 | koleżanka, chce tańczyć | 20 |
| `rozmowa.193.08` | To zostańcie. | Sebastian | 26 | niewpuszczony, w sandałach | 13 |
| `rozmowa.193.09` | …Ale już zapłaciliśmy.<br>czytaj: Ale już zapłaciliśmy. | Klara | 25 | koleżanka, chce tańczyć | 21 |
| `rozmowa.193.10` | No to idźcie. Spoko. | Sebastian | 26 | niewpuszczony, w sandałach | 20 |
| `rozmowa.193.11` | Wyjdziemy za godzinkę. | Mikołaj | 25 | kolega, już wchodzi | 22 |
| `rozmowa.193.12` | Luz. Ja lubię stać. | Sebastian | 26 | niewpuszczony, w sandałach | 19 |
| `rozmowa.193.13` | A czemu pan go nie wpuścił? | Zosia | 24 | koleżanka | 27 |
| `rozmowa.193.14` | Sandały. | Ochroniarz | 46 | bramkarz, znudzony | 8 |
| `rozmowa.193.15` | To są buty trekkingowe! | Sebastian | 26 | niewpuszczony, w sandałach | 23 |
| `rozmowa.193.16` | Widzę palce. | Ochroniarz | 46 | bramkarz, znudzony | 12 |
| `rozmowa.193.17` | Stary, mówiłem ci. | Mikołaj | 25 | kolega, już wchodzi | 18 |
| `rozmowa.193.18` | Idź już, kurwa, tańczyć. | Sebastian | 26 | niewpuszczony, w sandałach | 24 |
| `rozmowa.193.18.czysta` | Idź już tańczyć, człowieku. | Sebastian | 26 | niewpuszczony, w sandałach | 27 |
| `rozmowa.194.01` | Która jest? | Weronika | 26 | rano ma dentystę | 11 |
| `rozmowa.194.02` | Czwarta dwanaście. | Patrycja | 25 | wesoła, z cudzym butem | 18 |
| `rozmowa.194.03` | Mówiłyśmy, że jedno piwo. | Weronika | 26 | rano ma dentystę | 25 |
| `rozmowa.194.04` | I było jedno piwo. | Patrycja | 25 | wesoła, z cudzym butem | 18 |
| `rozmowa.194.05` | A potem? | Weronika | 26 | rano ma dentystę | 8 |
| `rozmowa.194.06` | Potem już nie było piwo. | Patrycja | 25 | wesoła, z cudzym butem | 24 |
| `rozmowa.194.07` | Ja mam o dziewiątej dentystę. | Weronika | 26 | rano ma dentystę | 29 |
| `rozmowa.194.08` | Dzisiaj? | Patrycja | 25 | wesoła, z cudzym butem | 8 |
| `rozmowa.194.09` | Za pięć godzin. | Weronika | 26 | rano ma dentystę | 15 |
| `rozmowa.194.10` | To się nie kładź. | Patrycja | 25 | wesoła, z cudzym butem | 17 |
| `rozmowa.194.11` | Nogi mnie bolą. | Weronika | 26 | rano ma dentystę | 15 |
| `rozmowa.194.12` | Bo idziesz boso. | Patrycja | 25 | wesoła, z cudzym butem | 16 |
| `rozmowa.194.13` | Bo w butach bolały bardziej. Gdzie ty masz drugi but? | Weronika | 26 | rano ma dentystę | 53 |
| `rozmowa.194.14` | Trzymam. | Patrycja | 25 | wesoła, z cudzym butem | 8 |
| `rozmowa.194.15` | To jest mój. | Weronika | 26 | rano ma dentystę | 12 |
| `rozmowa.194.16` | …To czyje ja mam na nogach?<br>czytaj: To czyje ja mam na nogach? | Patrycja | 25 | wesoła, z cudzym butem | 26 |
| `rozmowa.194.17` | Ty nic nie masz na nogach. | Weronika | 26 | rano ma dentystę | 26 |
| `rozmowa.195.01` | No nie. No, kurwa, nie. | Kacper | 24 | zły, szarpie drzwi | 23 |
| `rozmowa.195.01.czysta` | No nie. No po prostu nie. | Kacper | 24 | zły, szarpie drzwi | 25 |
| `rozmowa.195.02` | Szarpnij mocniej. | Damian | 23 | wrócił po bluzę | 17 |
| `rozmowa.195.03` | Zamknięte jest. | Kacper | 24 | zły, szarpie drzwi | 15 |
| `rozmowa.195.04` | Proszę pani! Jedna rzecz! | Hubert | 25 | uprzejmy do sprzedawczyni | 25 |
| `rozmowa.195.05` | Zgasiła światło. | Damian | 23 | wrócił po bluzę | 16 |
| `rozmowa.195.06` | Widziała nas i zgasiła. | Hubert | 25 | uprzejmy do sprzedawczyni | 23 |
| `rozmowa.195.07` | Bo ty musiałeś wracać po bluzę. | Kacper | 24 | zły, szarpie drzwi | 31 |
| `rozmowa.195.08` | Zimno było. A Hubert to kto, święty? Dwadzieścia minut w łazience. | Damian | 23 | wrócił po bluzę | 66 |
| `rozmowa.195.09` | Dziesięć. A kto powiedział, że zamykają o północy? | Hubert | 25 | uprzejmy do sprzedawczyni | 50 |
| `rozmowa.195.10` | Bo w internecie tak było. | Kacper | 24 | zły, szarpie drzwi | 25 |
| `rozmowa.195.11` | To jest godzina z wakacji. | Hubert | 25 | uprzejmy do sprzedawczyni | 26 |
| `rozmowa.195.12` | Ona tam jeszcze stoi. | Damian | 23 | wrócił po bluzę | 21 |
| `rozmowa.195.13` | Gdzie? | Kacper | 24 | zły, szarpie drzwi | 6 |
| `rozmowa.195.14` | Za chipsami. Czeka, aż pójdziemy. | Damian | 23 | wrócił po bluzę | 33 |
| `rozmowa.195.15` | Dobranoc pani! | Hubert | 25 | uprzejmy do sprzedawczyni | 14 |
| `rozmowa.195.16` | Pomachała. | Kacper | 24 | zły, szarpie drzwi | 10 |
| `rozmowa.196.01` | Ty jesteś moim najlepszym przyjacielem, stary. | Marek | 30 | wzruszony | 46 |
| `rozmowa.196.02` | Ty moim też, Michał. | Piotrek | 28 | myli imiona | 20 |
| `rozmowa.196.03` | Marek. | Marek | 30 | wzruszony | 6 |
| `rozmowa.196.04` | Marek. No przecież mówię. | Piotrek | 28 | myli imiona | 25 |
| `rozmowa.196.05` | Ja bym za tobą w ogień poszedł, Paweł. | Marek | 30 | wzruszony | 38 |
| `rozmowa.196.06` | Piotrek. | Piotrek | 28 | myli imiona | 8 |
| `rozmowa.196.07` | Piotrek. Za Pawłem też bym poszedł. | Marek | 30 | wzruszony | 35 |
| `rozmowa.196.08` | A kto to jest Paweł? | Piotrek | 28 | myli imiona | 20 |
| `rozmowa.196.09` | Nie wiem. Ale jakby był twoim kumplem. | Marek | 30 | wzruszony | 38 |
| `rozmowa.196.10` | Ile my się znamy? | Piotrek | 28 | myli imiona | 17 |
| `rozmowa.196.11` | Całe życie. | Marek | 30 | wzruszony | 11 |
| `rozmowa.196.12` | Od dwudziestej trzeciej. | Piotrek | 28 | myli imiona | 24 |
| `rozmowa.196.13` | A czuję, jakby od dwudziestej drugiej. | Marek | 30 | wzruszony | 38 |
| `rozmowa.196.14` | Będziesz moim świadkiem? | Piotrek | 28 | myli imiona | 24 |
| `rozmowa.196.15` | Żenisz się? | Marek | 30 | wzruszony | 11 |
| `rozmowa.196.16` | Nie. Ale jakby co. | Piotrek | 28 | myli imiona | 18 |
| `rozmowa.196.17` | Kurwa, wzruszyłem się. | Marek | 30 | wzruszony | 22 |
| `rozmowa.196.17.czysta` | No i się wzruszyłem. | Marek | 30 | wzruszony | 20 |
| `rozmowa.197.01` | Bo ty zawsze tak robisz. | Ona | 29 | nie pamięta, o co poszło | 24 |
| `rozmowa.197.02` | Jak? | On | 31 | przeprasza za ton | 4 |
| `rozmowa.197.03` | No tak jak wtedy. | Ona | 29 | nie pamięta, o co poszło | 17 |
| `rozmowa.197.04` | Kiedy? | On | 31 | przeprasza za ton | 6 |
| `rozmowa.197.05` | Ty dobrze wiesz kiedy. | Ona | 29 | nie pamięta, o co poszło | 22 |
| `rozmowa.197.06` | Nie wiem. | On | 31 | przeprasza za ton | 9 |
| `rozmowa.197.07` | No i właśnie o tym mówię! | Ona | 29 | nie pamięta, o co poszło | 25 |
| `rozmowa.197.08` | Czekaj, a od czego się zaczęło? | On | 31 | przeprasza za ton | 31 |
| `rozmowa.197.09` | Od tego, co powiedziałeś. | Ona | 29 | nie pamięta, o co poszło | 25 |
| `rozmowa.197.10` | A co powiedziałem? | On | 31 | przeprasza za ton | 18 |
| `rozmowa.197.11` | Nie będę tego powtarzać. | Ona | 29 | nie pamięta, o co poszło | 24 |
| `rozmowa.197.12` | Nie pamiętasz. | On | 31 | przeprasza za ton | 14 |
| `rozmowa.197.13` | Pamiętam. | Ona | 29 | nie pamięta, o co poszło | 9 |
| `rozmowa.197.14` | To co? | On | 31 | przeprasza za ton | 6 |
| `rozmowa.197.15` | Ważne, jakim tonem. | Ona | 29 | nie pamięta, o co poszło | 19 |
| `rozmowa.197.16` | Dobra, przepraszam. | On | 31 | przeprasza za ton | 19 |
| `rozmowa.197.17` | Za co? | Ona | 29 | nie pamięta, o co poszło | 6 |
| `rozmowa.197.18` | …Za ton?<br>czytaj: Za ton? | On | 31 | przeprasza za ton | 7 |
| `rozmowa.197.19` | Jesteś głodny? | Ona | 29 | nie pamięta, o co poszło | 14 |
| `rozmowa.197.20` | Strasznie. | On | 31 | przeprasza za ton | 10 |
| `rozmowa.197.21` | Ja też. Ale dalej jestem zła. | Ona | 29 | nie pamięta, o co poszło | 29 |
| `rozmowa.198.01` | Gdzie on w ogóle mieszka? | Wojtek | 25 | chce go odwieźć | 25 |
| `rozmowa.198.02` | Myślałem, że ty wiesz. | Alan | 26 | czyta dokumenty | 22 |
| `rozmowa.198.03` | To twój kolega. | Wojtek | 25 | chce go odwieźć | 15 |
| `rozmowa.198.04` | Ja myślałem, że twój. | Alan | 26 | czyta dokumenty | 21 |
| `rozmowa.198.05` | Zajrzyj mu do portfela. | Wojtek | 25 | chce go odwieźć | 23 |
| `rozmowa.198.06` | Mam dowód. Na dowodzie nie ma adresu. | Alan | 26 | czyta dokumenty | 37 |
| `rozmowa.198.07` | Jak nie ma? | Wojtek | 25 | chce go odwieźć | 11 |
| `rozmowa.198.08` | No nie ma już. Jest karta do biblioteki. | Alan | 26 | czyta dokumenty | 40 |
| `rozmowa.198.09` | Gdzie? | Wojtek | 25 | chce go odwieźć | 6 |
| `rozmowa.198.10` | W Radomiu. | Alan | 26 | czyta dokumenty | 10 |
| `rozmowa.198.11` | O kurwa. Mati! Mati, gdzie ty mieszkasz? | Wojtek | 25 | chce go odwieźć | 40 |
| `rozmowa.198.11.czysta` | O rany. Mati! Mati, gdzie ty mieszkasz? | Wojtek | 25 | chce go odwieźć | 39 |
| `rozmowa.198.12` | U siebie. | Mati | 24 | śpi | 9 |
| `rozmowa.198.13` | Ale gdzie? | Alan | 26 | czyta dokumenty | 10 |
| `rozmowa.198.14` | Na górze. | Mati | 24 | śpi | 9 |
| `rozmowa.198.15` | Świetnie. Jedzie nocny, wsadzamy go? | Wojtek | 25 | chce go odwieźć | 36 |
| `rozmowa.198.16` | Dokąd? | Alan | 26 | czyta dokumenty | 6 |
| `rozmowa.198.17` | No na górę. | Wojtek | 25 | chce go odwieźć | 11 |
| `rozmowa.198.18` | Weźmy go do ciebie. | Alan | 26 | czyta dokumenty | 19 |
| `rozmowa.198.19` | Czemu do mnie? | Wojtek | 25 | chce go odwieźć | 14 |
| `rozmowa.198.20` | Bo ty masz piętro. | Alan | 26 | czyta dokumenty | 18 |
| `rozmowa.199.01` | Oddaj telefon. | Konrad | 27 | napisał do byłej | 14 |
| `rozmowa.199.02` | „Hej. Nie śpisz?” | Łukasz | 26 | czyta na głos | 17 |
| `rozmowa.199.03` | Nie czytaj tego na głos. | Konrad | 27 | napisał do byłej | 24 |
| `rozmowa.199.04` | Druga trzydzieści siedem. „Tak tylko pytam”. | Łukasz | 26 | czyta na głos | 44 |
| `rozmowa.199.05` | Bo tak tylko pytałem. | Konrad | 27 | napisał do byłej | 21 |
| `rozmowa.199.06` | „Widziałem dzisiaj psa podobnego do twojej mamy”. | Łukasz | 26 | czyta na głos | 49 |
| `rozmowa.199.07` | Do psa jej mamy! Zjadło mi słowo. | Konrad | 27 | napisał do byłej | 33 |
| `rozmowa.199.08` | Konrad. | Łukasz | 26 | czyta na głos | 7 |
| `rozmowa.199.09` | Da się to usunąć? | Konrad | 27 | napisał do byłej | 17 |
| `rozmowa.199.10` | Wyświetlone. | Łukasz | 26 | czyta na głos | 12 |
| `rozmowa.199.11` | Co? | Konrad | 27 | napisał do byłej | 3 |
| `rozmowa.199.12` | Wyświetliła. Pisze. | Łukasz | 26 | czyta na głos | 19 |
| `rozmowa.199.13` | Co pisze? | Konrad | 27 | napisał do byłej | 9 |
| `rozmowa.199.14` | Kropki są. Teraz nie ma. Znowu są. | Łukasz | 26 | czyta na głos | 34 |
| `rozmowa.199.15` | Ja pierdolę, oddaj to. | Konrad | 27 | napisał do byłej | 22 |
| `rozmowa.199.15.czysta` | Człowieku, oddaj to. | Konrad | 27 | napisał do byłej | 20 |
| `rozmowa.199.16` | Czekaj. „Kto to?” | Łukasz | 26 | czyta na głos | 17 |
| `rozmowa.199.17` | …Co?<br>czytaj: Co? | Konrad | 27 | napisał do byłej | 3 |
| `rozmowa.199.18` | Usunęła twój numer, stary. | Łukasz | 26 | czyta na głos | 26 |
| `rozmowa.200.01` | Sandra! Sandra! | Magda | 25 | woła Sandrę | 15 |
| `rozmowa.200.02` | Kiedy ją ostatnio widziałaś? | Paulina | 24 | boi się | 28 |
| `rozmowa.200.03` | W kolejce po zapiekanki. | Magda | 25 | woła Sandrę | 24 |
| `rozmowa.200.04` | To było pół godziny temu. | Paulina | 24 | boi się | 25 |
| `rozmowa.200.05` | Dziewczyny. | Sandra | 23 | je zapiekankę | 11 |
| `rozmowa.200.06` | Czekaj, dzwonię do niej. Sandra! | Magda | 25 | woła Sandrę | 32 |
| `rozmowa.200.07` | Nie odbiera? | Paulina | 24 | boi się | 12 |
| `rozmowa.200.08` | Bo mam ręce zajęte. | Sandra | 23 | je zapiekankę | 19 |
| `rozmowa.200.09` | Zajęte. Może z kimś gada. | Magda | 25 | woła Sandrę | 25 |
| `rozmowa.200.10` | A jak się jej coś stało? | Paulina | 24 | boi się | 24 |
| `rozmowa.200.11` | Nic mi nie jest. | Sandra | 23 | je zapiekankę | 16 |
| `rozmowa.200.12` | Słyszysz? Coś dzwoni za nami. | Paulina | 24 | boi się | 29 |
| `rozmowa.200.13` | To ja dzwonię. | Sandra | 23 | je zapiekankę | 14 |
| `rozmowa.200.14` | Sandra! Gdzie ty byłaś?! | Magda | 25 | woła Sandrę | 24 |
| `rozmowa.200.15` | Tutaj. Od samego początku. | Sandra | 23 | je zapiekankę | 26 |
| `rozmowa.200.16` | To czemu nic nie mówiłaś? | Paulina | 24 | boi się | 25 |
| `rozmowa.200.17` | Jadłam. | Sandra | 23 | je zapiekankę | 7 |
| `rozmowa.201.01` | To co, gdzie idziemy? | Tymon | 24 | chce iść | 21 |
| `rozmowa.201.02` | Mnie obojętne. | Lena | 24 | obojętne jej, ale nie tam | 14 |
| `rozmowa.201.03` | Mnie też. Byle nie nad Wisłę. | Bartek | 25 | byle nie nad Wisłę | 29 |
| `rozmowa.201.04` | Chodźmy nad Wisłę. | Kaja | 23 | chce nad Wisłę | 18 |
| `rozmowa.201.05` | No mówię, że nie nad Wisłę. | Bartek | 25 | byle nie nad Wisłę | 27 |
| `rozmowa.201.06` | Na Poznańską? | Igor | 23 | liczy głosy | 13 |
| `rozmowa.201.07` | Tam jest tłok. | Lena | 24 | obojętne jej, ale nie tam | 14 |
| `rozmowa.201.08` | Mówiłaś, że ci obojętne. | Tymon | 24 | chce iść | 24 |
| `rozmowa.201.09` | Bo mi obojętne. Ale nie tam. | Lena | 24 | obojętne jej, ale nie tam | 28 |
| `rozmowa.201.10` | Głosujmy. | Kaja | 23 | chce nad Wisłę | 9 |
| `rozmowa.201.11` | Głosowaliśmy już dwa razy. | Igor | 23 | liczy głosy | 26 |
| `rozmowa.201.12` | I co wyszło? | Bartek | 25 | byle nie nad Wisłę | 12 |
| `rozmowa.201.13` | Pięć różnych miejsc. | Igor | 23 | liczy głosy | 20 |
| `rozmowa.201.14` | Ile my tu stoimy? | Tymon | 24 | chce iść | 17 |
| `rozmowa.201.15` | Czterdzieści minut. | Kaja | 23 | chce nad Wisłę | 19 |
| `rozmowa.201.16` | To może tu zostańmy. | Lena | 24 | obojętne jej, ale nie tam | 20 |
| `rozmowa.201.17` | Tu, na światłach? | Bartek | 25 | byle nie nad Wisłę | 17 |
| `rozmowa.201.18` | No. Fajnie jest. | Lena | 24 | obojętne jej, ale nie tam | 16 |
| `rozmowa.201.19` | O, zielone. | Igor | 23 | liczy głosy | 11 |
| `rozmowa.201.20` | Ale w którą stronę? | Tymon | 24 | chce iść | 19 |
| `rozmowa.202.01` | Muszę dzisiaj dokończyć ten program, gdzie się zaręczają przez ścianę. | Ona | 34 | ogląda program randkowy | 70 |
| `rozmowa.202.02` | Jak ty możesz to oglądać? | On | 35 | obejrzał bez niej | 25 |
| `rozmowa.202.03` | Normalnie. Relaksuje mnie. | Ona | 34 | ogląda program randkowy | 26 |
| `rozmowa.202.04` | Dorośli ludzie. Nie widzą się i mówią, że kochają. | On | 35 | obejrzał bez niej | 50 |
| `rozmowa.202.05` | No. | Ona | 34 | ogląda program randkowy | 3 |
| `rozmowa.202.06` | A potem ta Sandra się dziwi, że on nie zmywa. | On | 35 | obejrzał bez niej | 45 |
| `rozmowa.202.07` | …Skąd wiesz, że Sandra?<br>czytaj: Skąd wiesz, że Sandra? | Ona | 34 | ogląda program randkowy | 22 |
| `rozmowa.202.08` | Bo grało w tle. | On | 35 | obejrzał bez niej | 15 |
| `rozmowa.202.09` | Ty wtedy byłeś w kuchni. | Ona | 34 | ogląda program randkowy | 24 |
| `rozmowa.202.10` | Bo słychać z kuchni. | On | 35 | obejrzał bez niej | 20 |
| `rozmowa.202.11` | A że on nie zmywa, to było w szóstym odcinku. Ja jestem na czwartym. | Ona | 34 | ogląda program randkowy | 68 |
| `rozmowa.202.12` | Obejrzałeś beze mnie? | Ona | 34 | ogląda program randkowy | 21 |
| `rozmowa.202.13` | Nie mogłem spać. | On | 35 | obejrzał bez niej | 16 |
| `rozmowa.202.14` | Ile obejrzałeś? | Ona | 34 | ogląda program randkowy | 15 |
| `rozmowa.202.15` | Do końca. | On | 35 | obejrzał bez niej | 9 |
| `rozmowa.202.16` | Nic nie mów. | Ona | 34 | ogląda program randkowy | 12 |
| `rozmowa.202.17` | Nic nie mówię. Ale nie przywiązuj się do Sandry. | On | 35 | obejrzał bez niej | 48 |
| `rozmowa.203.01` | I jak ci się podobała „Lalka”? | Renata | 56 | była w kinie z Heńkiem | 30 |
| `rozmowa.203.02` | Piękna. Ale długa. | Dorota | 55 | widziała serial | 18 |
| `rozmowa.203.03` | No dwie godziny z kawałkiem, bez przesady. | Renata | 56 | była w kinie z Heńkiem | 42 |
| `rozmowa.203.04` | Jakie dwie? Ja trzy wieczory siedziałam. | Dorota | 55 | widziała serial | 40 |
| `rozmowa.203.05` | W kinie? | Renata | 56 | była w kinie z Heńkiem | 8 |
| `rozmowa.203.06` | W domu. | Dorota | 55 | widziała serial | 7 |
| `rozmowa.203.07` | To już jest w domu? | Renata | 56 | była w kinie z Heńkiem | 19 |
| `rozmowa.203.08` | No od dawna. Z odcinkami. | Dorota | 55 | widziała serial | 25 |
| `rozmowa.203.09` | Jakimi odcinkami? To jest film. | Renata | 56 | była w kinie z Heńkiem | 31 |
| `rozmowa.203.10` | Serial. | Dorota | 55 | widziała serial | 7 |
| `rozmowa.203.11` | Dorota, ja byłam w kinie. Z Heńkiem. Kupiliśmy nachosy. | Renata | 56 | była w kinie z Heńkiem | 55 |
| `rozmowa.203.12` | To ty widziałaś inną. | Dorota | 55 | widziała serial | 21 |
| `rozmowa.203.13` | Ile może być „Lalek”? | Renata | 56 | była w kinie z Heńkiem | 21 |
| `rozmowa.203.14` | Dwie są. W jednym roku zrobili. | Dorota | 55 | widziała serial | 31 |
| `rozmowa.203.15` | Po co? | Renata | 56 | była w kinie z Heńkiem | 6 |
| `rozmowa.203.16` | Nie wiem. Może jedni nie wiedzieli o drugich. | Dorota | 55 | widziała serial | 45 |
| `rozmowa.203.17` | Czekaj, to ten twój Wokulski jaki był? | Renata | 56 | była w kinie z Heńkiem | 38 |
| `rozmowa.203.18` | Smutny. | Dorota | 55 | widziała serial | 7 |
| `rozmowa.203.19` | Mój też smutny. | Renata | 56 | była w kinie z Heńkiem | 15 |
| `rozmowa.203.20` | Z brodą? | Dorota | 55 | widziała serial | 8 |
| `rozmowa.203.21` | No z brodą. | Renata | 56 | była w kinie z Heńkiem | 11 |
| `rozmowa.203.22` | To może jednak ten sam. | Dorota | 55 | widziała serial | 23 |
| `rozmowa.203.23` | A Łęcka? | Renata | 56 | była w kinie z Heńkiem | 8 |
| `rozmowa.203.24` | Okropna. | Dorota | 55 | widziała serial | 8 |
| `rozmowa.203.25` | Moja też okropna. Ale jakie suknie. | Renata | 56 | była w kinie z Heńkiem | 35 |
| `rozmowa.203.26` | Ja jej nawet trochę rozumiem. | Dorota | 55 | widziała serial | 29 |
| `rozmowa.203.27` | Co ty tam rozumiesz? Chłop miał sklep, pieniądze, za nią by w ogień poszedł. | Renata | 56 | była w kinie z Heńkiem | 76 |
| `rozmowa.203.28` | Ale go nie kochała. | Dorota | 55 | widziała serial | 19 |
| `rozmowa.203.29` | Ja Heńka też nie od razu. | Renata | 56 | była w kinie z Heńkiem | 25 |
| `rozmowa.203.30` | A Heniek co na film? | Dorota | 55 | widziała serial | 20 |
| `rozmowa.203.31` | Spał. Obudził się na koniec i mówi: „i co, zeszli się?”. | Renata | 56 | była w kinie z Heńkiem | 56 |
| `rozmowa.203.32` | I co mu powiedziałaś? | Dorota | 55 | widziała serial | 21 |
| `rozmowa.203.33` | Że tak. Niech ma. | Renata | 56 | była w kinie z Heńkiem | 17 |
| `rozmowa.203.34` | A ty w szkole to w ogóle czytałaś? | Dorota | 55 | widziała serial | 34 |
| `rozmowa.203.35` | Pierwszy tom. | Renata | 56 | była w kinie z Heńkiem | 13 |
| `rozmowa.203.36` | Ja streszczenie. | Dorota | 55 | widziała serial | 16 |
| `rozmowa.203.37` | To jak się kończy? Bo w filmie to tak niejasno zrobili. | Renata | 56 | była w kinie z Heńkiem | 55 |
| `rozmowa.203.38` | W serialu też niejasno. | Dorota | 55 | widziała serial | 23 |
| `rozmowa.203.39` | To zapytajmy kogoś, kto czytał. | Renata | 56 | była w kinie z Heńkiem | 31 |
| `rozmowa.203.40` | A znasz kogoś? | Dorota | 55 | widziała serial | 14 |
| `rozmowa.203.41` | …Nie. Bierzemy jeszcze to z malinami?<br>czytaj: Nie. Bierzemy jeszcze to z malinami? | Renata | 56 | była w kinie z Heńkiem | 36 |
| `rozmowa.204.01` | Z drogi, z drogi! Sorki! | Chłopak | 17 | pędzi na hulajnodze, fryzura na brokuła, krzyczy z oddali | 24 |
| `rozmowa.204.02` | Jezus Maria! | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 12 |
| `rozmowa.204.03` | Widziałaś go? Co on miał na głowie? | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 35 |
| `rozmowa.204.04` | Włosy, dziadek. Teraz się tak nosi. | Wnuczka | 23 | wnuczka | 35 |
| `rozmowa.204.05` | Przecież to brokuł. Brokuł mnie prawie przejechał! | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 50 |
| `rozmowa.204.06` | Kukiriniarz. | Wnuczka | 23 | wnuczka | 12 |
| `rozmowa.204.07` | Co? | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 3 |
| `rozmowa.204.08` | No tak się na nich mówi. Słowo roku wygrało. | Wnuczka | 23 | wnuczka | 44 |
| `rozmowa.204.09` | Kuku co? | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 8 |
| `rozmowa.204.10` | Kukiriniarz, dziadek. | Wnuczka | 23 | wnuczka | 21 |
| `rozmowa.204.11` | Za moich czasów na takiego się mówiło krócej. | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 45 |
| `rozmowa.204.12` | Jak? | Wnuczka | 23 | wnuczka | 4 |
| `rozmowa.204.13` | Przy tobie nie powiem. | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 22 |
| `rozmowa.204.14` | Mam dwadzieścia trzy lata. | Wnuczka | 23 | wnuczka | 26 |
| `rozmowa.204.15` | To chuj. | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 8 |
| `rozmowa.204.15.czysta` | To burak. | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 9 |
| `rozmowa.204.16` | Dziadek! | Wnuczka | 23 | wnuczka | 8 |
| `rozmowa.204.17` | Też by mogło wygrać. | Dziadek | 76 | dziadek, odskoczył przed hulajnogą | 20 |
| `rozmowa.205.01` | Z kim on gada? | Szymon | 29 | zna kolegę z magazynu | 14 |
| `rozmowa.205.02` | Z nikim. On larpuje. | Ala | 28 | wie, co to larpowanie | 20 |
| `rozmowa.205.03` | Co robi? | Szymon | 29 | zna kolegę z magazynu | 8 |
| `rozmowa.205.04` | Udaje, że ma firmę. | Ala | 28 | wie, co to larpowanie | 19 |
| `rozmowa.205.05` | Tak, dopnijmy to do piątku. Nie, budżet jest elastyczny. | Kolega | 33 | udaje prezesa przez telefon | 56 |
| `rozmowa.205.06` | On u nas na magazynie robi. | Szymon | 29 | zna kolegę z magazynu | 27 |
| `rozmowa.205.07` | No robi. Ale tu przychodzi jako prezes. | Ala | 28 | wie, co to larpowanie | 39 |
| `rozmowa.205.08` | A po co? | Szymon | 29 | zna kolegę z magazynu | 8 |
| `rozmowa.205.09` | Podobno przy sąsiednim stoliku kiedyś usiadł inwestor. | Ala | 28 | wie, co to larpowanie | 54 |
| `rozmowa.205.10` | I co? | Szymon | 29 | zna kolegę z magazynu | 5 |
| `rozmowa.205.11` | Też larpował. | Ala | 28 | wie, co to larpowanie | 13 |
| `rozmowa.206.01` | Przepraszam, za czym państwo stoją? | Marta | 38 | je tu od ośmiu lat | 35 |
| `rozmowa.206.02` | Książunio tu był. | Bartek | 25 | nagrywa kolejkę | 17 |
| `rozmowa.206.03` | Jest w środku? | Marta | 38 | je tu od ośmiu lat | 14 |
| `rozmowa.206.04` | Nie, we wtorek był. Powiedział, że dobre. | Bartek | 25 | nagrywa kolejkę | 41 |
| `rozmowa.206.05` | A co? | Marta | 38 | je tu od ośmiu lat | 5 |
| `rozmowa.206.06` | Schabowy. | Bartek | 25 | nagrywa kolejkę | 9 |
| `rozmowa.206.07` | Ja tu jem od ośmiu lat. Nikogo nigdy nie było. | Marta | 38 | je tu od ośmiu lat | 46 |
| `rozmowa.206.08` | I jaki jest? | Bartek | 25 | nagrywa kolejkę | 12 |
| `rozmowa.206.09` | Dobry. | Marta | 38 | je tu od ośmiu lat | 6 |
| `rozmowa.206.10` | No widzi pani. To się zgadza. | Bartek | 25 | nagrywa kolejkę | 29 |
| `rozmowa.206.11` | Ile pan stoi? | Marta | 38 | je tu od ośmiu lat | 13 |
| `rozmowa.206.12` | Dwie godziny. | Bartek | 25 | nagrywa kolejkę | 13 |
| `rozmowa.206.13` | Za schabowym? | Marta | 38 | je tu od ośmiu lat | 13 |
| `rozmowa.206.14` | Ja w sumie nie jem mięsa. Ja nagrywam. | Bartek | 25 | nagrywa kolejkę | 38 |
| `rozmowa.206.15` | A ja mam tylko pół godziny przerwy. | Marta | 38 | je tu od ośmiu lat | 35 |
| `rozmowa.206.16` | To niech pani pójdzie naprzeciwko. Tam też jest dobrze i nikt nie wie. | Bartek | 25 | nagrywa kolejkę | 70 |
| `rozmowa.206.17` | Gdzie naprzeciwko? | Pani z kolejki | 55 | słyszy o innym barze | 18 |
| `rozmowa.206.18` | O nie. | Bartek | 25 | nagrywa kolejkę | 6 |
| `rozmowa.207.01` | U was też Misia Krysia? | Konrad | 34 | zmęczony ojciec z wózkiem | 23 |
| `rozmowa.207.02` | Czternaście razy wczoraj. | Tomek | 33 | drugi zmęczony ojciec | 25 |
| `rozmowa.207.03` | Która? | Konrad | 34 | zmęczony ojciec z wózkiem | 6 |
| `rozmowa.207.04` | Ta z nocnikiem. | Tomek | 33 | drugi zmęczony ojciec | 15 |
| `rozmowa.207.05` | O, ta z nocnikiem jest akurat niezła. | Konrad | 34 | zmęczony ojciec z wózkiem | 37 |
| `rozmowa.207.06` | No najlepsza z tych wszystkich. | Tomek | 33 | drugi zmęczony ojciec | 31 |
| `rozmowa.207.07` | Bo ta na basenie to jest naciągana. | Konrad | 34 | zmęczony ojciec z wózkiem | 35 |
| `rozmowa.207.08` | Mnie denerwuje, że ona ma zawsze posprzątane. | Tomek | 33 | drugi zmęczony ojciec | 45 |
| `rozmowa.207.09` | I rodzice tacy spokojni. | Konrad | 34 | zmęczony ojciec z wózkiem | 24 |
| `rozmowa.207.10` | Oni coś biorą. | Tomek | 33 | drugi zmęczony ojciec | 14 |
| `rozmowa.207.11` | Żona pyta, co ostatnio obejrzałem. Ja mówię: „Misia Krysia u dentysty”. | Konrad | 34 | zmęczony ojciec z wózkiem | 71 |
| `rozmowa.207.12` | I co ona? | Tomek | 33 | drugi zmęczony ojciec | 9 |
| `rozmowa.207.13` | Mówi, że bez niej oglądam. | Konrad | 34 | zmęczony ojciec z wózkiem | 26 |
| `rozmowa.207.14` | A twój gdzie jest? | Tomek | 33 | drugi zmęczony ojciec | 18 |
| `rozmowa.207.15` | Śpi. Już od godziny. | Konrad | 34 | zmęczony ojciec z wózkiem | 20 |
| `rozmowa.207.16` | To co ty masz włączone w telefonie? | Tomek | 33 | drugi zmęczony ojciec | 35 |
| `rozmowa.207.17` | …Chcę zobaczyć, jak się skończy.<br>czytaj: Chcę zobaczyć, jak się skończy. | Konrad | 34 | zmęczony ojciec z wózkiem | 31 |
| `rozmowa.208.01` | Oglądałeś ten wywiad na Kanale Prawie Zero? | Artur | 47 | ogląda długie wywiady | 43 |
| `rozmowa.208.02` | Który? | Zbyszek | 52 | kolega na ławce | 6 |
| `rozmowa.208.03` | Ten czterogodzinny. | Artur | 47 | ogląda długie wywiady | 19 |
| `rozmowa.208.04` | One wszystkie są czterogodzinne. | Zbyszek | 52 | kolega na ławce | 32 |
| `rozmowa.208.05` | No ten z tym gościem od wojska. Albo od pszczół. | Artur | 47 | ogląda długie wywiady | 48 |
| `rozmowa.208.06` | To są dwa różne. | Zbyszek | 52 | kolega na ławce | 16 |
| `rozmowa.208.07` | Bo ja słucham na podwójnej prędkości i mi się zlewa. | Artur | 47 | ogląda długie wywiady | 52 |
| `rozmowa.208.08` | I co mówił? | Zbyszek | 52 | kolega na ławce | 11 |
| `rozmowa.208.09` | Że będzie źle. | Artur | 47 | ogląda długie wywiady | 14 |
| `rozmowa.208.10` | Z wojskiem? | Zbyszek | 52 | kolega na ławce | 11 |
| `rozmowa.208.11` | Z pszczołami. | Artur | 47 | ogląda długie wywiady | 13 |
| `rozmowa.208.12` | A ten prowadzący co na to? | Zbyszek | 52 | kolega na ławce | 26 |
| `rozmowa.208.13` | Mówi: „czekaj, czekaj, czekaj”. | Artur | 47 | ogląda długie wywiady | 31 |
| `rozmowa.208.14` | On tak zawsze. | Zbyszek | 52 | kolega na ławce | 14 |
| `rozmowa.208.15` | Żona mówi, żebym z nią tak porozmawiał cztery godziny. | Artur | 47 | ogląda długie wywiady | 54 |
| `rozmowa.208.16` | I co? | Zbyszek | 52 | kolega na ławce | 5 |
| `rozmowa.208.17` | Próbowaliśmy. Po dwudziestu minutach zapytała, kiedy będą reklamy. | Artur | 47 | ogląda długie wywiady | 66 |
| `rozmowa.209.01` | Ty jeszcze to nosisz? | Nikola | 20 | śmieje się z maskotki | 21 |
| `rozmowa.209.02` | Co? | Wiktoria | 21 | ma potworka przy torebce | 3 |
| `rozmowa.209.03` | Tego potworka. | Nikola | 20 | śmieje się z maskotki | 14 |
| `rozmowa.209.04` | Dałam za niego trzysta złotych. | Wiktoria | 21 | ma potworka przy torebce | 31 |
| `rozmowa.209.05` | Kiedy? | Nikola | 20 | śmieje się z maskotki | 6 |
| `rozmowa.209.06` | Wtedy, kiedy wszyscy. | Wiktoria | 21 | ma potworka przy torebce | 21 |
| `rozmowa.209.07` | Moja babcia ma już takiego przy kluczach. | Nikola | 20 | śmieje się z maskotki | 41 |
| `rozmowa.209.08` | Oryginalnego? | Wiktoria | 21 | ma potworka przy torebce | 13 |
| `rozmowa.209.09` | Z bazaru. Ma jedno oko wyżej. | Nikola | 20 | śmieje się z maskotki | 29 |
| `rozmowa.209.10` | …Mój też ma jedno wyżej.<br>czytaj: Mój też ma jedno wyżej. | Wiktoria | 21 | ma potworka przy torebce | 23 |
| `rozmowa.209.11` | Pokaż. Wiktoria, on ma sześć palców. | Nikola | 20 | śmieje się z maskotki | 36 |
| `rozmowa.209.12` | Ile powinien mieć? | Wiktoria | 21 | ma potworka przy torebce | 18 |
| `rozmowa.209.13` | Nie wiem, ale nie tyle. | Nikola | 20 | śmieje się z maskotki | 23 |
| `rozmowa.209.14` | Ja go i tak lubię. | Wiktoria | 21 | ma potworka przy torebce | 18 |
| `rozmowa.209.15` | Babcia swojego też. | Nikola | 20 | śmieje się z maskotki | 19 |
| `rozmowa.210.01` | Który masz numer w kolejce? | Ola | 24 | chce bilety | 27 |
| `rozmowa.210.02` | Osiemdziesiąt cztery tysiące trzysta dwanaście. | Franek | 24 | daleko w kolejce | 47 |
| `rozmowa.210.03` | Ja sto dziesięć tysięcy. | Ola | 24 | chce bilety | 24 |
| `rozmowa.210.04` | Ja mam cztery. | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 14 |
| `rozmowa.210.05` | Tysiące? | Ola | 24 | chce bilety | 8 |
| `rozmowa.210.06` | Nie. Cztery. | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 12 |
| `rozmowa.210.07` | Stary, nie dotykaj niczego. | Franek | 24 | daleko w kolejce | 27 |
| `rozmowa.210.08` | Nie odświeżaj! | Hela | 25 | panikuje | 14 |
| `rozmowa.210.09` | Nie odświeżam. O, wpuściło mnie. | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 32 |
| `rozmowa.210.10` | Bierz cztery. Płyta. | Ola | 24 | chce bilety | 20 |
| `rozmowa.210.11` | Ile kosztuje płyta? | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 19 |
| `rozmowa.210.12` | Nieważne, bierz! | Franek | 24 | daleko w kolejce | 16 |
| `rozmowa.210.13` | Pisze, żebym się zalogował. | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 27 |
| `rozmowa.210.14` | To się zaloguj. | Hela | 25 | panikuje | 15 |
| `rozmowa.210.15` | Nie pamiętam hasła. | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 19 |
| `rozmowa.210.16` | Julek, kurwa. | Ola | 24 | chce bilety | 13 |
| `rozmowa.210.16.czysta` | Julek, no weź. | Ola | 24 | chce bilety | 14 |
| `rozmowa.210.17` | Mam „przypomnij hasło”. Wysłali na maila. | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 41 |
| `rozmowa.210.18` | No to wejdź na maila. | Franek | 24 | daleko w kolejce | 21 |
| `rozmowa.210.19` | …Do maila też nie pamiętam.<br>czytaj: Do maila też nie pamiętam. | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 26 |
| `rozmowa.210.20` | Ile jest teraz? | Hela | 25 | panikuje | 15 |
| `rozmowa.210.21` | Sto sześćdziesiąt tysięcy. | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 26 |
| `rozmowa.210.22` | A ty w ogóle lubisz Burrito? | Ola | 24 | chce bilety | 28 |
| `rozmowa.210.23` | Znam dwie piosenki. | Julek | 23 | czwarty w kolejce, nie pamięta hasła | 19 |
| `rozmowa.211.01` | O dwudziestej jest Kevin. | Mama | 46 | czeka na Kevina | 25 |
| `rozmowa.211.02` | Mamo, my to mamy na dysku. Bez reklam. | Syn | 17 | nastoletni syn | 38 |
| `rozmowa.211.03` | Ale to nie to samo. | Mama | 46 | czeka na Kevina | 19 |
| `rozmowa.211.04` | To jest dokładnie to samo. | Syn | 17 | nastoletni syn | 26 |
| `rozmowa.211.05` | Ale z telewizji to wszyscy oglądają naraz. | Mama | 46 | czeka na Kevina | 42 |
| `rozmowa.211.06` | Ja w tym roku nie oglądam. | Tata | 48 | tylko przechodzi | 26 |
| `rozmowa.211.07` | Co roku tak mówisz. | Mama | 46 | czeka na Kevina | 19 |
| `rozmowa.211.08` | Bo co roku nie oglądam. | Tata | 48 | tylko przechodzi | 23 |
| `rozmowa.211.09` | Tata, ty stoisz w drzwiach i oglądasz. | Syn | 17 | nastoletni syn | 38 |
| `rozmowa.211.10` | Ja tylko przechodzę. | Tata | 48 | tylko przechodzi | 20 |
| `rozmowa.211.11` | Dwie godziny przechodzisz. | Mama | 46 | czeka na Kevina | 26 |
| `rozmowa.211.12` | Czekam na żelazko. | Tata | 48 | tylko przechodzi | 18 |
| `rozmowa.211.13` | Na to, jak dostaje żelazkiem? | Syn | 17 | nastoletni syn | 29 |
| `rozmowa.211.14` | To jest akurat dobrze zrobione. | Tata | 48 | tylko przechodzi | 31 |
| `rozmowa.212.01` | Długo pani czeka? | Pan | 55 | pasażer, zna internet | 17 |
| `rozmowa.212.02` | Piętnaście minut. Coś jest z szynami. | Pani | 45 | czeka na tramwaj | 37 |
| `rozmowa.212.03` | Szyny były złe? | Chłopak | 20 | żartuje z szyn | 15 |
| `rozmowa.212.04` | Słucham? | Pani | 45 | czeka na tramwaj | 8 |
| `rozmowa.212.05` | Nic, nic. | Chłopak | 20 | żartuje z szyn | 9 |
| `rozmowa.212.06` | A podwozie? | Pan | 55 | pasażer, zna internet | 11 |
| `rozmowa.212.07` | …Podwozie też było złe.<br>czytaj: Podwozie też było złe. | Chłopak | 20 | żartuje z szyn | 22 |
| `rozmowa.212.08` | No właśnie. | Pan | 55 | pasażer, zna internet | 11 |
| `rozmowa.212.09` | Panowie są z Tramwajów? | Pani | 45 | czeka na tramwaj | 23 |
| `rozmowa.212.10` | Nie, proszę pani. My z internetu. | Pan | 55 | pasażer, zna internet | 33 |
| `rozmowa.212.11` | To kiedy przyjedzie? | Pani | 45 | czeka na tramwaj | 20 |
| `rozmowa.212.12` | Tego w internecie nie ma. | Chłopak | 20 | żartuje z szyn | 25 |
| `rozmowa.213.01` | Po co tacie sześć pęczków koperku? | Asia | 22 | córka, dziwi się koperkowi | 34 |
| `rozmowa.213.02` | Bo ogląda Makowicza. | Paweł | 24 | syn, mieszka z tatą kucharzem | 20 |
| `rozmowa.213.03` | Znowu? | Asia | 22 | córka, dziwi się koperkowi | 6 |
| `rozmowa.213.04` | On już tak mówi. Wczoraj wszedł do kuchni i powiedział „drodzy państwo”. | Paweł | 24 | syn, mieszka z tatą kucharzem | 72 |
| `rozmowa.213.05` | Do kogo? | Asia | 22 | córka, dziwi się koperkowi | 8 |
| `rozmowa.213.06` | Do kota. | Paweł | 24 | syn, mieszka z tatą kucharzem | 8 |
| `rozmowa.213.07` | A co ugotował? | Asia | 22 | córka, dziwi się koperkowi | 14 |
| `rozmowa.213.08` | Jajecznicę. Ale dwadzieścia minut opowiadał o Austro-Węgrzech. | Paweł | 24 | syn, mieszka z tatą kucharzem | 62 |
| `rozmowa.213.09` | I dobra? | Asia | 22 | córka, dziwi się koperkowi | 8 |
| `rozmowa.213.10` | Zimna. | Paweł | 24 | syn, mieszka z tatą kucharzem | 6 |
| `rozmowa.213.11` | Mama co na to? | Asia | 22 | córka, dziwi się koperkowi | 14 |
| `rozmowa.213.12` | Kupiła mu koszulę w papugi. | Paweł | 24 | syn, mieszka z tatą kucharzem | 27 |
| `rozmowa.213.13` | To już nie ma powrotu. | Asia | 22 | córka, dziwi się koperkowi | 22 |
| `rozmowa.214.01` | Niemcy nam nie dali. | Bożena | 62 | obrażona o punkty | 20 |
| `rozmowa.214.02` | Niemcy dali. | Irek | 64 | jej mąż | 12 |
| `rozmowa.214.03` | Trzy. | Bożena | 62 | obrażona o punkty | 5 |
| `rozmowa.214.04` | No to dali. | Irek | 64 | jej mąż | 11 |
| `rozmowa.214.05` | Trzy to tak, jakby nie dali. A ile tam naszych mieszka! | Bożena | 62 | obrażona o punkty | 55 |
| `rozmowa.214.06` | Mamo, bo na siebie nie można głosować. | Kasia | 32 | dorosła córka | 38 |
| `rozmowa.214.07` | Oni nie na siebie, oni na nas. | Bożena | 62 | obrażona o punkty | 30 |
| `rozmowa.214.08` | A my komu daliśmy? | Irek | 64 | jej mąż | 18 |
| `rozmowa.214.09` | Ukrainie. | Kasia | 32 | dorosła córka | 9 |
| `rozmowa.214.10` | A Ukraina nam? | Irek | 64 | jej mąż | 14 |
| `rozmowa.214.11` | Też. | Kasia | 32 | dorosła córka | 4 |
| `rozmowa.214.12` | No i to są ludzie. A Szwecja? | Bożena | 62 | obrażona o punkty | 29 |
| `rozmowa.214.13` | Szwecja to je pizzę z kebabem, czego ty od nich chcesz. | Irek | 64 | jej mąż | 55 |
| `rozmowa.214.14` | A sama piosenka wam się podobała? | Kasia | 32 | dorosła córka | 33 |
| `rozmowa.214.15` | Która? | Bożena | 62 | obrażona o punkty | 6 |
| `rozmowa.214.16` | Nasza. | Kasia | 32 | dorosła córka | 6 |
| `rozmowa.214.17` | …Sukienkę miała ładną.<br>czytaj: Sukienkę miała ładną. | Bożena | 62 | obrażona o punkty | 21 |
| `rozmowa.215.01` | Prawdziwy jest z książki. | Leszek | 32 | wierzy tylko książce | 25 |
| `rozmowa.215.02` | Prawdziwy jest z gry. | Oskar | 29 | gracz | 21 |
| `rozmowa.215.03` | Ja lubię tego z serialu. | Mikołaj | 27 | wrażliwy, ogląda serial | 24 |
| `rozmowa.215.04` | Którego? | Leszek | 32 | wierzy tylko książce | 8 |
| `rozmowa.215.05` | Pierwszego. | Mikołaj | 27 | wrażliwy, ogląda serial | 11 |
| `rozmowa.215.06` | A tego drugiego? | Oskar | 29 | gracz | 16 |
| `rozmowa.215.07` | Drugiego nie widziałem. Nie jestem gotowy. | Mikołaj | 27 | wrażliwy, ogląda serial | 42 |
| `rozmowa.215.08` | A ten polski? Z telewizji? | Leszek | 32 | wierzy tylko książce | 26 |
| `rozmowa.215.09` | Ze smokiem? | Oskar | 29 | gracz | 11 |
| `rozmowa.215.10` | Jakim smokiem? | Mikołaj | 27 | wrażliwy, ogląda serial | 14 |
| `rozmowa.215.11` | Nie pokazuj mu. On jest wrażliwy. | Leszek | 32 | wierzy tylko książce | 33 |
| `rozmowa.215.12` | Ja wam powiem tak: ja w trójce spędziłem czterysta godzin. | Oskar | 29 | gracz | 58 |
| `rozmowa.215.13` | I uratowałeś Ciri? | Mikołaj | 27 | wrażliwy, ogląda serial | 18 |
| `rozmowa.215.14` | Nie. Grałem w karty. | Oskar | 29 | gracz | 20 |
| `rozmowa.216.01` | Pamiętasz, jak stałem za tymi lodami od youtuberów? | Tata | 45 | ojciec, wspomina lody | 51 |
| `rozmowa.216.02` | Tato, błagam. | Córka | 14 | nastoletnia córka | 13 |
| `rozmowa.216.03` | Sześć sklepów objechałem. W ostatnim pani mi spod lady dała. | Tata | 45 | ojciec, wspomina lody | 60 |
| `rozmowa.216.04` | Miałam dziewięć lat. | Córka | 14 | nastoletnia córka | 20 |
| `rozmowa.216.05` | I nawet ich nie zjadłaś. Chciałaś papierek. | Tata | 45 | ojciec, wspomina lody | 43 |
| `rozmowa.216.06` | Bo papierki były coś warte. | Córka | 14 | nastoletnia córka | 27 |
| `rozmowa.216.07` | Ile? | Tata | 45 | ojciec, wspomina lody | 4 |
| `rozmowa.216.08` | W szkole za jeden można było dostać dwie karty i kanapkę. | Córka | 14 | nastoletnia córka | 57 |
| `rozmowa.216.09` | A gdzie one teraz są? | Tata | 45 | ojciec, wspomina lody | 21 |
| `rozmowa.216.10` | Oni właśnie skończyli nagrywać. Po pięciu latach. Płakałam. | Córka | 14 | nastoletnia córka | 59 |
| `rozmowa.216.11` | Pytałem o papierki. | Tata | 45 | ojciec, wspomina lody | 19 |
| `rozmowa.216.12` | …W pudełku pod łóżkiem.<br>czytaj: W pudełku pod łóżkiem. | Córka | 14 | nastoletnia córka | 22 |
| `rozmowa.216.13` | Ile masz? | Tata | 45 | ojciec, wspomina lody | 9 |
| `rozmowa.216.14` | Jedenaście. | Córka | 14 | nastoletnia córka | 11 |
| `rozmowa.216.15` | Nie wyrzucaj. To jest inwestycja. | Tata | 45 | ojciec, wspomina lody | 33 |

Razem: 2964 plików, 77 414 znaków.

### Reakcje na upadek deskorolkarza

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `reakcja.gleba.a` | No i po co było ci to? Taki młody, a taki głupi. | Starsza pani | 60–99 | karcący, z troską | 48 |
| `reakcja.gleba.9` | Jezus Maria! Nic ci nie jest? | Kobieta | 15–59 | żywy, rozbawiony | 29 |
| `reakcja.gleba.10` | Kask, człowieku! Kask! | Kobieta | 15–59 | żywy, rozbawiony | 22 |
| `reakcja.gleba.11` | Dawaj, wstawaj, prawie to miałeś! | Kobieta | 15–59 | żywy, rozbawiony | 33 |
| `reakcja.gleba.12` | Widzisz, Antek? I dlatego nie dostaniesz deski. | Kobieta | 15–59 | żywy, rozbawiony | 47 |
| `reakcja.gleba.13` | Uuu. To będzie siniak na pół dupy. | Kobieta | 15–59 | żywy, rozbawiony | 34 |
| `reakcja.gleba.13.czysta` | Uuu. To będzie siniak na pół tyłka. | Kobieta | 15–59 | żywy, rozbawiony | 35 |
| `reakcja.gleba.14` | Mój były też tak jeździł. Też debil. | Kobieta | 15–59 | żywy, rozbawiony | 36 |
| `reakcja.gleba.15` | Krew ci leci. Nie no, tu, na łokciu. Masz chusteczkę. | Kobieta | 15–59 | żywy, rozbawiony | 53 |
| `reakcja.gleba.16` | Przepraszam, ja się nie śmieję… Dobra, śmieję się. | Kobieta | 15–59 | żywy, rozbawiony | 50 |
| `reakcja.gleba.b` | Jooo, dobre! | Mężczyzna | 15–59 | głośny, rozbawiony | 12 |
| `reakcja.gleba.c` | Widziałeś to?! | Mężczyzna | 15–59 | głośny, rozbawiony | 14 |
| `reakcja.gleba.1` | O kurwa. Aż mnie zabolało. | Mężczyzna | 15–59 | głośny, rozbawiony | 26 |
| `reakcja.gleba.1.czysta` | O kurde. Aż mnie zabolało. | Mężczyzna | 15–59 | głośny, rozbawiony | 26 |
| `reakcja.gleba.2` | Chodnik jeden, ty zero. | Mężczyzna | 15–59 | głośny, rozbawiony | 23 |
| `reakcja.gleba.3` | Stary, wstawaj, nikt nie widział. | Mężczyzna | 15–59 | głośny, rozbawiony | 33 |
| `reakcja.gleba.4` | Ja pierdolę, ale wyjebał! | Mężczyzna | 15–59 | głośny, rozbawiony | 25 |
| `reakcja.gleba.4.czysta` | O matko, ale wyrżnął! | Mężczyzna | 15–59 | głośny, rozbawiony | 21 |
| `reakcja.gleba.5` | Ej, żyjesz? Deska cała? | Mężczyzna | 15–59 | głośny, rozbawiony | 23 |
| `reakcja.gleba.6` | I chuj, i cały misterny plan… | Mężczyzna | 15–59 | głośny, rozbawiony | 29 |
| `reakcja.gleba.6.czysta` | No i cały misterny plan… | Mężczyzna | 15–59 | głośny, rozbawiony | 24 |
| `reakcja.gleba.7` | No i dlatego ja jeżdżę tramwajem. | Mężczyzna | 15–59 | głośny, rozbawiony | 33 |
| `reakcja.gleba.8` | Czekaj, czekaj, jeszcze raz, bo nie nagrałem! | Mężczyzna | 15–59 | głośny, rozbawiony | 45 |
| `reakcja.gleba.17` | Panie, ja w siedemdziesiątym ósmym z tych schodów na sankach, na bani. I nic! | Starszy pan | 60–99 | gawędziarski | 77 |
| `reakcja.gleba.18` | Do wesela się zagoi. A jak nie, to chuj, i tak się pan rozwiedzie. | Starszy pan | 60–99 | gawędziarski | 66 |
| `reakcja.gleba.18.czysta` | Do wesela się zagoi. A jak nie, to trudno, i tak się pan rozwiedzie. | Starszy pan | 60–99 | gawędziarski | 68 |

Razem: 26 plików, 932 znaków.

### okrzyk

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `okrzyk.1.radek` | Kurwa, uważaj! | Mężczyzna | 30–45 | przestraszony, głośny | 14 |
| `okrzyk.1.radek.czysta` | Ej, uważaj! | Mężczyzna | 30–45 | przestraszony, głośny | 11 |
| `okrzyk.1.klaudia` | Kurwa, uważaj! | Kobieta | 20–30 | przestraszony, głośny | 14 |
| `okrzyk.1.klaudia.czysta` | Ej, uważaj! | Kobieta | 20–30 | przestraszony, głośny | 11 |
| `okrzyk.1.gloss` | Kurwa, uważaj! | Mężczyzna | 18–28 | przestraszony, głośny | 14 |
| `okrzyk.1.gloss.czysta` | Ej, uważaj! | Mężczyzna | 18–28 | przestraszony, głośny | 11 |
| `okrzyk.2.maciejs` | Jak jedziesz, debilu?! | Mężczyzna | 35–50 | przestraszony, głośny | 22 |
| `okrzyk.2.maciejs.czysta` | Jak jeździsz?! | Mężczyzna | 35–50 | przestraszony, głośny | 14 |
| `okrzyk.2.anita` | Jak jedziesz, debilu?! | Kobieta | 40–55 | przestraszony, głośny | 22 |
| `okrzyk.2.anita.czysta` | Jak jeździsz?! | Kobieta | 40–55 | przestraszony, głośny | 14 |
| `okrzyk.2.oskar` | Jak jedziesz, debilu?! | Mężczyzna | 20–30 | przestraszony, głośny | 22 |
| `okrzyk.2.oskar.czysta` | Jak jeździsz?! | Mężczyzna | 20–30 | przestraszony, głośny | 14 |
| `okrzyk.3.adam` | Gdzie się, kurwa, pchasz?! | Mężczyzna | 40–55 | przestraszony, głośny | 26 |
| `okrzyk.3.adam.czysta` | Gdzie się pchasz?! | Mężczyzna | 40–55 | przestraszony, głośny | 18 |
| `okrzyk.3.julia` | Gdzie się, kurwa, pchasz?! | Kobieta | 35–50 | przestraszony, głośny | 26 |
| `okrzyk.3.julia.czysta` | Gdzie się pchasz?! | Kobieta | 35–50 | przestraszony, głośny | 18 |
| `okrzyk.3.bartosz` | Gdzie się, kurwa, pchasz?! | Mężczyzna | 20–35 | przestraszony, głośny | 26 |
| `okrzyk.3.bartosz.czysta` | Gdzie się pchasz?! | Mężczyzna | 20–35 | przestraszony, głośny | 18 |
| `okrzyk.4.babcia1` | Ja pierdolę, mało zawału nie dostałam! | Starsza pani | 65–99 | przestraszony, głośny | 38 |
| `okrzyk.4.babcia1.czysta` | Matko, mało zawału nie dostałam! | Starsza pani | 65–99 | przestraszony, głośny | 32 |
| `okrzyk.4.babcia2` | Ja pierdolę, mało zawału nie dostałam! | Starsza pani | 65–99 | przestraszony, głośny | 38 |
| `okrzyk.4.babcia2.czysta` | Matko, mało zawału nie dostałam! | Starsza pani | 65–99 | przestraszony, głośny | 32 |
| `okrzyk.5.babcia1` | Chodnik jest dla ludzi! | Starsza pani | 65–99 | przestraszony, głośny | 23 |
| `okrzyk.5.edmund` | Chodnik jest dla ludzi! | Starszy pan | 65–99 | przestraszony, głośny | 23 |
| `okrzyk.5.rachela` | Chodnik jest dla ludzi! | Kobieta | 35–50 | przestraszony, głośny | 23 |
| `okrzyk.6.stary1` | Panie, tu się chodzi! | Starszy pan | 65–99 | przestraszony, głośny | 21 |
| `okrzyk.6.irek` | Panie, tu się chodzi! | Mężczyzna | 40–55 | przestraszony, głośny | 21 |
| `okrzyk.6.maja` | Panie, tu się chodzi! | Kobieta | 35–50 | przestraszony, głośny | 21 |
| `okrzyk.7.babcia2` | Jezus Maria! | Starsza pani | 65–99 | przestraszony, głośny | 12 |
| `okrzyk.7.jagna` | Jezus Maria! | Kobieta | 40–55 | przestraszony, głośny | 12 |
| `okrzyk.7.zosia` | Jezus Maria! | Kobieta | 20–30 | przestraszony, głośny | 12 |
| `okrzyk.8.kacper` | O, ładnie! | Mężczyzna | 18–28 | przestraszony, głośny | 10 |
| `okrzyk.8.lidia` | O, ładnie! | Kobieta | 18–28 | przestraszony, głośny | 10 |
| `okrzyk.8.patryk` | O, ładnie! | Mężczyzna | 18–28 | przestraszony, głośny | 10 |

Razem: 34 plików, 653 znaków.

### patelnia

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `rozmowa.71.01` | Raz, raz. Słychać mnie? Grażynka, słychać? | Mówca | 72 | zachrypnięty mówca z mikrofonem | 42 |
| `rozmowa.71.02` | Warszawo! Ja was pytam: kto to wszystko rozkopał? Peło! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 55 |
| `rozmowa.71.03` | Obiecali sto konkretów. Ja naliczyłem trzy. I to razem z podpisem! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 66 |
| `rozmowa.71.04` | Donald mówi, że będzie lepiej. Od kiedy, Donald? Podaj godzinę! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 63 |
| `rozmowa.71.05` | Za Peło to nawet gołębie są jakieś chudsze! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 43 |
| `rozmowa.71.06` | Parówka za osiem złotych! Osiem! Donald, ty widziałeś kiedyś parówkę? | Mówca | 72 | zachrypnięty mówca z mikrofonem | 69 |
| `rozmowa.71.07` | Tramwaj mi wczoraj uciekł sprzed nosa. Przypadek? Nie sądzę! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 60 |
| `rozmowa.71.08` | Mój szwagier głosował na Peło. I co? Rozwód! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 44 |
| `rozmowa.71.09` | Oni w tej Brukseli piją kawę z ekspresu, a ja mam, kurwa, rozpuszczalną! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 72 |
| `rozmowa.71.09.czysta` | Oni w tej Brukseli piją kawę z ekspresu, a ja mam rozpuszczalną! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 64 |
| `rozmowa.71.10` | Ja nie krzyczę, bo jestem zły. Ja krzyczę, bo mi głośnik pierdzi! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 65 |
| `rozmowa.71.10.czysta` | Ja nie krzyczę, bo jestem zły. Ja krzyczę, bo mi głośnik trzeszczy! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 67 |
| `rozmowa.71.11` | Donald, oddaj lato! W lipcu padało trzy tygodnie! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 49 |
| `rozmowa.71.12` | Ja nie jestem z PiSku! Ja jestem z Grochowa! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 44 |
| `rozmowa.71.13` | A PiSk wcale nie był lepszy! …Grażynka, czemu mi machasz? | Mówca | 72 | zachrypnięty mówca z mikrofonem | 57 |
| `rozmowa.71.14` | Pan w garniturze niech się nie śmieje! Pana też to czeka! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 57 |
| `rozmowa.71.15` | Winda nie działa od wtorku. A kto rządził we wtorek? Peło! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 58 |
| `rozmowa.71.16` | Proszę państwa, ja mam na to dokumenty! …Zostały w domu. | Mówca | 72 | zachrypnięty mówca z mikrofonem | 56 |
| `rozmowa.71.17` | Dzwoniłem do ministerstwa. Czterdzieści minut grała mi muzyczka. Ładna, nie powiem. | Mówca | 72 | zachrypnięty mówca z mikrofonem | 83 |
| `rozmowa.71.18` | Donald się uśmiecha. A z czego on się tak, do cholery, uśmiecha?! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 65 |
| `rozmowa.71.18.czysta` | Donald się uśmiecha. A z czego on się tak uśmiecha?! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 52 |
| `rozmowa.71.19` | Młodzi, odłóżcie te telefony! …Chyba że nagrywacie. To nagrywajcie! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 67 |
| `rozmowa.71.20` | Nie rozejdziemy się! …Znaczy, o szesnastej się rozejdziemy, bo mamy zgłoszone do szesnastej. | Mówca | 72 | zachrypnięty mówca z mikrofonem | 92 |
| `rozmowa.71.21` | Będziemy tu stać co tydzień, aż ten rząd się, kurwa, opamięta! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 62 |
| `rozmowa.71.21.czysta` | Będziemy tu stać co tydzień, aż ten rząd się opamięta! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 54 |
| `rozmowa.71.22` | Kto zabrał mój termos? Bez termosu nie ma demokracji! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 53 |
| `rozmowa.71.23` | Do jakiej roboty, panie? Ja jestem na emeryturze! | Mówca | 72 | zachrypnięty mówca z mikrofonem | 49 |
| `rozmowa.72.01` | Precz z Peło! | Tłum | 55 | uczestnicy zgromadzenia | 13 |
| `rozmowa.72.02` | Donald do domu! | Tłum | 55 | uczestnicy zgromadzenia | 15 |
| `rozmowa.72.03` | Hańba! Hańba! | Tłum | 55 | uczestnicy zgromadzenia | 13 |
| `rozmowa.72.04` | Gdzie są konkrety?! | Tłum | 55 | uczestnicy zgromadzenia | 19 |
| `rozmowa.72.05` | Dobrze mówi! Polać mu! | Tłum | 55 | uczestnicy zgromadzenia | 22 |
| `rozmowa.72.06` | Głośniej, bo z tyłu nic nie słychać! | Tłum | 55 | uczestnicy zgromadzenia | 36 |
| `rozmowa.72.07` | A co on powiedział? | Tłum | 55 | uczestnicy zgromadzenia | 19 |
| `rozmowa.73.01` | Proszę, ulotka. Cała prawda o Peło, dwie strony. | Pani z ulotkami | 64 | rozdaje ulotki | 48 |
| `rozmowa.73.02` | Pani weźmie. Z tyłu jest przepis na sernik. | Pani z ulotkami | 64 | rozdaje ulotki | 43 |
| `rozmowa.73.03` | Weź pan dwie, bo mam tego cały karton. | Pan z ulotkami | 62 | rozdaje ulotki | 38 |
| `rozmowa.73.04` | Nie trzeba czytać. Wystarczy wziąć. | Pan z ulotkami | 62 | rozdaje ulotki | 35 |
| `rozmowa.74.01` | A PiSk to niby co, święci?! | Przechodzień | 34 | mija zgromadzenie | 27 |
| `rozmowa.74.02` | Panie, idź pan do roboty! | Przechodzień | 45 | mija zgromadzenie | 25 |
| `rozmowa.74.03` | Tydzień temu stali tu przeciwko PiSkowi. Ten sam głośnik, kurwa! | Przechodzień | 32 | mija zgromadzenie | 64 |
| `rozmowa.74.03.czysta` | Tydzień temu stali tu przeciwko PiSkowi. Ten sam głośnik! | Przechodzień | 32 | mija zgromadzenie | 57 |
| `rozmowa.74.04` | Przepraszam, którędy do metra? | Przechodzień | 28 | szuka metra | 30 |
| `rozmowa.75.01` | Tulipany, świeże tulipany! Po piętnaście! | Kwiaciarka | 70 | sprzedaje kwiaty | 41 |
| `rozmowa.75.02` | Dla żony czy na przeprosiny? Na przeprosiny to większy bukiet. | Kwiaciarka | 70 | sprzedaje kwiaty | 62 |
| `rozmowa.75.03` | Weź pan różę. Z taką miną bez kwiatów do domu się nie wraca. | Kwiaciarka | 70 | sprzedaje kwiaty | 60 |
| `rozmowa.75.04` | Ciszej tam z tym Donaldem, bo mi goździki więdną! | Kwiaciarka | 70 | sprzedaje kwiaty | 49 |
| `rozmowa.75.05` | Uważaj z tą deską, bo mi, kurwa, wiadro wywrócisz! | Kwiaciarka | 70 | sprzedaje kwiaty | 50 |
| `rozmowa.75.05.czysta` | Uważaj z tą deską, bo mi wiadro wywrócisz! | Kwiaciarka | 70 | sprzedaje kwiaty | 42 |
| `rozmowa.75.06` | Te wczorajsze oddam za dychę. Postoją do jutra, jak pan będzie dla nich miły. | Kwiaciarka | 70 | sprzedaje kwiaty | 77 |
| `rozmowa.76.01` | Dziękuję, kierowniku! | Grajek | 45 | gra na gitarze | 21 |
| `rozmowa.76.02` | Co łaska, na nowe struny. Bo te pamiętają Gierka. | Grajek | 45 | gra na gitarze | 49 |

Razem: 52 plików, 2563 znaków.

### Suma znaków

| Część | Pliki | Znaki |
|---|---:|---:|
| Metro | 10 | 678 |
| Dworzec | 144 | 3523 |
| Tramwaje i autobusy | 96 | 2356 |
| Rozmowy i reakcje | 2990 | 78 346 |
| W tym niezatwierdzone szkice | 250 | 6557 |
| **Razem** | **3326** | **88 119** |

<!-- spis: koniec -->
