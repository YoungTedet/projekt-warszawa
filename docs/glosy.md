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
- Gdy gracz odchodzi, rozmowa cichnie z odległością i kończy się między kwestiami, nigdy w pół słowa. Po powrocie w ciągu minuty leci dalej od pierwszej niesłyszanej kwestii, później zaczyna się od nowa.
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
| `rozmowa.104.23` | Dobra, chodź na te schodki. | Julka | 21 | odkryła numer Taty | 27 |
| `rozmowa.104.24` | Zimno jest. | Kacper | 22 | uważa, że Tata się skończył | 11 |
| `rozmowa.104.25` | Ty się, kurwa, skończyłeś, a nie Tata. | Julka | 21 | odkryła numer Taty | 38 |
| `rozmowa.105.01` | Dobra, mam. Czemu choinka nie jest głodna? | Bartek | 25 | opowiada suchary | 42 |
| `rozmowa.105.02` | Nie. | Kuba | 25 | cierpi od sucharów | 4 |
| `rozmowa.105.03` | Bo jodła. | Bartek | 25 | opowiada suchary | 9 |
| `rozmowa.105.04` | Kurwa, Bartek. | Kuba | 25 | cierpi od sucharów | 14 |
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
| `rozmowa.114.10` | A skąd to, jeśli można spytać? | Pan | 50 | głodny pasażer | 30 |
| `rozmowa.114.11` | Od Lessiego. | Damian | 24 | wiezie kebaby | 12 |
| `rozmowa.114.12` | Mieszany? | Pan | 50 | głodny pasażer | 9 |
| `rozmowa.114.13` | Mieszany, na cienkim. | Damian | 24 | wiezie kebaby | 21 |
| `rozmowa.114.14` | Pan ich jeszcze zachęca! | Pani | 55 | pilnuje porządku | 24 |
| `rozmowa.114.15` | Ja tylko pytam. Od rana nic nie jadłem. | Pan | 50 | głodny pasażer | 39 |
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
| `rozmowa.142.01` | Ona się mnie pyta: co pan rozumie przez „wielowymiarową synergię”? | Dawid | 21 | student, oddał referat z czata | 66 |
| `rozmowa.142.02` | I co powiedziałeś? | Norbert | 22 | kolega | 18 |
| `rozmowa.142.03` | Że to jest synergia, która ma wiele wymiarów. | Dawid | 21 | student, oddał referat z czata | 45 |
| `rozmowa.142.04` | No i dobrze. | Norbert | 22 | kolega | 12 |
| `rozmowa.142.05` | I ona: a ile? | Dawid | 21 | student, oddał referat z czata | 13 |
| `rozmowa.142.06` | O kurde. | Norbert | 22 | kolega | 8 |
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
| `rozmowa.219.01` | No pokaż. | Ola | 21 | przyjaciółka, chce zobaczyć telefon | 9 |
| `rozmowa.219.02` | Nie, bo to jest jakiś błąd. | Kuba | 22 | wstydzi się swojego wieku muzycznego | 27 |
| `rozmowa.219.03` | Jaki błąd, to ci liczy, czego słuchałeś. | Nina | 23 | przyjaciółka, dopytuje o jazz | 40 |
| `rozmowa.219.04` | No to źle policzyło. | Kuba | 22 | wstydzi się swojego wieku muzycznego | 20 |
| `rozmowa.219.05` | Kuba. Co tam jest? | Ola | 21 | przyjaciółka, chce zobaczyć telefon | 18 |
| `rozmowa.219.06` | Nic. Jazz. | Kuba | 22 | wstydzi się swojego wieku muzycznego | 10 |
| `rozmowa.219.07` | To pokaż ten jazz. | Nina | 23 | przyjaciółka, dopytuje o jazz | 18 |
| `rozmowa.219.08` | Ej, nie ciągnij, bo upuszczę. Ej! | Kuba | 22 | wstydzi się swojego wieku muzycznego | 33 |
| `rozmowa.219.09` | Mam. O Boże. Nina, o Boże. | Ola | 21 | przyjaciółka, chce zobaczyć telefon | 26 |
| `rozmowa.219.10` | Co? | Nina | 23 | przyjaciółka, dopytuje o jazz | 3 |
| `rozmowa.219.11` | „Twój muzyczny wiek: sześćdziesiąt jeden lat”. | Ola | 21 | przyjaciółka, chce zobaczyć telefon | 46 |
| `rozmowa.219.12` | Bo jazz jest stary! | Kuba | 22 | wstydzi się swojego wieku muzycznego | 19 |
| `rozmowa.219.13` | Ale tu jest disco polo. Pierwsze miejsce. Drugie też. | Nina | 23 | przyjaciółka, dopytuje o jazz | 53 |
| `rozmowa.219.14` | To z wesela. Byłem na weselu. | Kuba | 22 | wstydzi się swojego wieku muzycznego | 29 |
| `rozmowa.219.15` | Trzysta osiemnaście razy? | Ola | 21 | przyjaciółka, chce zobaczyć telefon | 25 |
| `rozmowa.219.16` | Długie było wesele. | Kuba | 22 | wstydzi się swojego wieku muzycznego | 19 |
| `rozmowa.219.17` | A gdzie jazz? | Nina | 23 | przyjaciółka, dopytuje o jazz | 13 |
| `rozmowa.219.18` | Czekaj, przewijam. …No nie ma. | Ola | 21 | przyjaciółka, chce zobaczyć telefon | 30 |
| `rozmowa.219.19` | Oddaj ten telefon. | Kuba | 22 | wstydzi się swojego wieku muzycznego | 18 |
| `rozmowa.220.01` | Ile masz? | Zuza | 24 | kupuje bilety na zły dzień | 9 |
| `rozmowa.220.02` | Osiemdziesiąt cztery tysiące. | Maja | 22 | czeka w kolejce od ósmej | 29 |
| `rozmowa.220.03` | Ludzi? | Zuza | 24 | kupuje bilety na zły dzień | 6 |
| `rozmowa.220.04` | No przede mną. Rano było osiemdziesiąt sześć. | Maja | 22 | czeka w kolejce od ósmej | 45 |
| `rozmowa.220.05` | To idzie. | Zuza | 24 | kupuje bilety na zły dzień | 9 |
| `rozmowa.220.06` | Od ósmej tu siedzę. Nawet do łazienki nie poszłam. | Maja | 22 | czeka w kolejce od ósmej | 50 |
| `rozmowa.220.07` | Czekaj, ja też spróbuję. Jak to się… O. | Zuza | 24 | kupuje bilety na zły dzień | 39 |
| `rozmowa.220.08` | Co „o”? | Maja | 22 | czeka w kolejce od ósmej | 7 |
| `rozmowa.220.09` | Wpuściło mnie. | Zuza | 24 | kupuje bilety na zły dzień | 14 |
| `rozmowa.220.10` | Jak wpuściło? | Maja | 22 | czeka w kolejce od ósmej | 13 |
| `rozmowa.220.11` | No normalnie. Są miejsca. | Zuza | 24 | kupuje bilety na zły dzień | 25 |
| `rozmowa.220.12` | Kupuj! Kupuj, kupuj, kupuj, bierz cokolwiek! | Maja | 22 | czeka w kolejce od ósmej | 44 |
| `rozmowa.220.13` | Nie krzycz, bo mi się ręce trzęsą. Płytę? | Zuza | 24 | kupuje bilety na zły dzień | 41 |
| `rozmowa.220.14` | Wszystko jedno! | Maja | 22 | czeka w kolejce od ósmej | 15 |
| `rozmowa.220.15` | Jest. Mam. Dwa. | Zuza | 24 | kupuje bilety na zły dzień | 15 |
| `rozmowa.220.16` | Kocham cię. Jezu, kocham cię. Pokaż. | Maja | 22 | czeka w kolejce od ósmej | 36 |
| `rozmowa.220.17` | Dwudziesty szósty czerwca. | Zuza | 24 | kupuje bilety na zły dzień | 26 |
| `rozmowa.220.18` | …Gramy dwudziestego siódmego. | Maja | 22 | czeka w kolejce od ósmej | 29 |
| `rozmowa.220.19` | To kto gra dwudziestego szóstego? | Zuza | 24 | kupuje bilety na zły dzień | 33 |
| `rozmowa.220.20` | Nie wiem, Zuza. Mecz jakiś. | Maja | 22 | czeka w kolejce od ósmej | 27 |
| `rozmowa.221.01` | Ja tego nie rozumiem. To jest pół minuty w kółko to samo. | Filip | 21 | student, nie znosi hitu | 57 |
| `rozmowa.221.02` | Ale co? | Janek | 22 | student, słyszy nucenie | 7 |
| `rozmowa.221.03` | No ten „Ciach, ciach”. Wszędzie. W „Ropusze”, na siłowni, u dentysty mi leciało. | Filip | 21 | student, nie znosi hitu | 80 |
| `rozmowa.221.04` | Mnie się podoba. | Janek | 22 | student, słyszy nucenie | 16 |
| `rozmowa.221.05` | Bo to jest tak zrobione, żeby się podobało. Cztery dźwięki. Dziecko by to zrobiło. | Filip | 21 | student, nie znosi hitu | 82 |
| `rozmowa.221.06` | To zrób. | Janek | 22 | student, słyszy nucenie | 8 |
| `rozmowa.221.07` | Nie o to chodzi. …Ciach, ciach, pa pa pam… | Filip | 21 | student, nie znosi hitu | 42 |
| `rozmowa.221.08` | Filip. | Janek | 22 | student, słyszy nucenie | 6 |
| `rozmowa.221.09` | Co? | Filip | 21 | student, nie znosi hitu | 3 |
| `rozmowa.221.10` | Nucisz. | Janek | 22 | student, słyszy nucenie | 7 |
| `rozmowa.221.11` | Nie nucę. | Filip | 21 | student, nie znosi hitu | 9 |
| `rozmowa.221.12` | Nucisz, od Politechniki nucisz. | Janek | 22 | student, słyszy nucenie | 31 |
| `rozmowa.221.13` | Bo to się przykleja! O tym właśnie mówię, że to jest chamskie. | Filip | 21 | student, nie znosi hitu | 62 |
| `rozmowa.221.14` | Aha. | Janek | 22 | student, słyszy nucenie | 4 |
| `rozmowa.221.15` | Tam nawet nie ma zwrotki. …Pa pa pam. | Filip | 21 | student, nie znosi hitu | 37 |
| `rozmowa.221.16` | Znowu. | Janek | 22 | student, słyszy nucenie | 6 |
| `rozmowa.221.17` | Kurwa. | Filip | 21 | student, nie znosi hitu | 6 |
| `rozmowa.221.17.czysta` | No nie. | Filip | 21 | student, nie znosi hitu | 7 |
| `rozmowa.222.01` | A czego tam słuchasz? | Tata | 46 | ojciec, zna rap na pamięć | 21 |
| `rozmowa.222.02` | Nie znasz. | Syn | 16 | nastolatek ze słuchawką | 10 |
| `rozmowa.222.03` | No powiedz, z ciekawości pytam. | Tata | 46 | ojciec, zna rap na pamięć | 31 |
| `rozmowa.222.04` | Malik Nevada. | Syn | 16 | nastolatek ze słuchawką | 13 |
| `rozmowa.222.05` | Kto to jest? | Tata | 46 | ojciec, zna rap na pamięć | 12 |
| `rozmowa.222.06` | Raper. Mówiłem, że nie znasz. | Syn | 16 | nastolatek ze słuchawką | 29 |
| `rozmowa.222.07` | To ten od „czesne płaci stary, ja płacę za stolik”? | Tata | 46 | ojciec, zna rap na pamięć | 51 |
| `rozmowa.222.08` | …Co? | Syn | 16 | nastolatek ze słuchawką | 4 |
| `rozmowa.222.09` | „Na wykładzie byłem raz, bo pomyliłem pokoik”. | Tata | 46 | ojciec, zna rap na pamięć | 46 |
| `rozmowa.222.10` | Tato, skąd ty to znasz? | Syn | 16 | nastolatek ze słuchawką | 23 |
| `rozmowa.222.11` | Nie znam. W radiu gdzieś leciało. „Student zarządzania, zarządzam tylko nocą…” | Tata | 46 | ojciec, zna rap na pamięć | 78 |
| `rozmowa.222.12` | Ciszej. | Syn | 16 | nastolatek ze słuchawką | 7 |
| `rozmowa.222.13` | „…merol pod uczelnią, nie pytaj mnie, po co”. | Tata | 46 | ojciec, zna rap na pamięć | 45 |
| `rozmowa.222.14` | Ludzie patrzą! | Syn | 16 | nastolatek ze słuchawką | 14 |
| `rozmowa.222.15` | „Zegarek na raty, ale raty też złote”. | Tata | 46 | ojciec, zna rap na pamięć | 38 |
| `rozmowa.222.16` | Tego to nawet ja nie znam. | Syn | 16 | nastolatek ze słuchawką | 26 |
| `rozmowa.222.17` | Bo to z drugiej płyty. Pierwsza lepsza. | Tata | 46 | ojciec, zna rap na pamięć | 39 |
| `rozmowa.222.18` | Ty tego słuchasz w aucie? | Syn | 16 | nastolatek ze słuchawką | 25 |
| `rozmowa.222.19` | Jak wiozę cię na angielski, to nie. Potem tak. | Tata | 46 | ojciec, zna rap na pamięć | 46 |
| `rozmowa.222.20` | Mama wie? | Syn | 16 | nastolatek ze słuchawką | 9 |
| `rozmowa.222.21` | Mama zna refreny. | Tata | 46 | ojciec, zna rap na pamięć | 17 |
| `rozmowa.223.01` | To jest Taco Hemingway. „Następna stacja”. | Wnuczka | 18 | wnuczka ze słuchawką | 42 |
| `rozmowa.223.02` | Hemingway to ja czytałam. O rybie. | Babcia | 73 | babcia, słucha rapu pierwszy raz | 34 |
| `rozmowa.223.03` | To inny. Słuchaj, on jedzie metrem. | Wnuczka | 18 | wnuczka ze słuchawką | 35 |
| `rozmowa.223.04` | A. I co? | Babcia | 73 | babcia, słucha rapu pierwszy raz | 8 |
| `rozmowa.223.05` | No i patrzy na ludzi, i o nich opowiada. Na każdej stacji coś. | Wnuczka | 18 | wnuczka ze słuchawką | 62 |
| `rozmowa.223.06` | Szybko mówi. | Babcia | 73 | babcia, słucha rapu pierwszy raz | 12 |
| `rozmowa.223.07` | Bo to rap, babciu. | Wnuczka | 18 | wnuczka ze słuchawką | 18 |
| `rozmowa.223.08` | Ale wyraźnie. Dykcję ma. …Cofnij, bo mi uciekło. | Babcia | 73 | babcia, słucha rapu pierwszy raz | 48 |
| `rozmowa.223.09` | Dobra, od początku. | Wnuczka | 18 | wnuczka ze słuchawką | 19 |
| `rozmowa.223.10` | Myśmy z dziadkiem stali w kolejce, jak metro otwierali. Dziewięćdziesiąty piąty rok. Od Kabat do Politechniki. | Babcia | 73 | babcia, słucha rapu pierwszy raz | 110 |
| `rozmowa.223.11` | I gdzie jechaliście? | Wnuczka | 18 | wnuczka ze słuchawką | 20 |
| `rozmowa.223.12` | Nigdzie. Tam i z powrotem. Dziadek koszulę wyprasował. | Babcia | 73 | babcia, słucha rapu pierwszy raz | 54 |
| `rozmowa.223.13` | Na metro? | Wnuczka | 18 | wnuczka ze słuchawką | 9 |
| `rozmowa.223.14` | Pierwsze było! …A on kawalerem jest? | Babcia | 73 | babcia, słucha rapu pierwszy raz | 36 |
| `rozmowa.223.15` | Kto? | Wnuczka | 18 | wnuczka ze słuchawką | 4 |
| `rozmowa.223.16` | No ten Hemingway. | Babcia | 73 | babcia, słucha rapu pierwszy raz | 17 |
| `rozmowa.223.17` | Babciu, nie wiem. | Wnuczka | 18 | wnuczka ze słuchawką | 17 |
| `rozmowa.223.18` | Bo coś on smutny. A ty tak samo wracasz po nocy, jak te dziewczyny z piosenki? | Babcia | 73 | babcia, słucha rapu pierwszy raz | 78 |
| `rozmowa.223.19` | …Puszczę ci drugą. | Wnuczka | 18 | wnuczka ze słuchawką | 18 |
| `rozmowa.223.20` | Nie, nie. Zostaw tę. Zaraz będzie Wilanowska. | Babcia | 73 | babcia, słucha rapu pierwszy raz | 45 |
| `rozmowa.224.01` | Co ty tam robisz? | Michał | 26 | chłopak na spacerze | 17 |
| `rozmowa.224.02` | Miejsce mi się skończyło. Nie mogę zdjęcia zrobić. | Ada | 25 | nagrała cały koncert | 50 |
| `rozmowa.224.03` | To skasuj coś. | Michał | 26 | chłopak na spacerze | 14 |
| `rozmowa.224.04` | No kasuję. Paragony kasuję. | Ada | 25 | nagrała cały koncert | 27 |
| `rozmowa.224.05` | A to co? Dwie godziny sześć minut? | Michał | 26 | chłopak na spacerze | 34 |
| `rozmowa.224.06` | To koncert. | Ada | 25 | nagrała cały koncert | 11 |
| `rozmowa.224.07` | Cały? | Michał | 26 | chłopak na spacerze | 5 |
| `rozmowa.224.08` | Prawie. Na bisach mi ręka zdrętwiała. | Ada | 25 | nagrała cały koncert | 37 |
| `rozmowa.224.09` | I oglądałaś to potem? | Michał | 26 | chłopak na spacerze | 21 |
| `rozmowa.224.10` | Jeszcze nie. | Ada | 25 | nagrała cały koncert | 12 |
| `rozmowa.224.11` | To było w zeszłym roku. | Michał | 26 | chłopak na spacerze | 23 |
| `rozmowa.224.12` | No bo nie miałam kiedy! | Ada | 25 | nagrała cały koncert | 23 |
| `rozmowa.224.13` | Puść kawałek. | Michał | 26 | chłopak na spacerze | 13 |
| `rozmowa.224.14` | Czekaj. …O, słyszysz? | Ada | 25 | nagrała cały koncert | 21 |
| `rozmowa.224.15` | To ty. | Michał | 26 | chłopak na spacerze | 6 |
| `rozmowa.224.16` | Co ja? | Ada | 25 | nagrała cały koncert | 6 |
| `rozmowa.224.17` | To ty śpiewasz. Jego w ogóle nie słychać. | Michał | 26 | chłopak na spacerze | 41 |
| `rozmowa.224.18` | O Boże. To przez dwie godziny tak? | Ada | 25 | nagrała cały koncert | 34 |
| `rozmowa.224.19` | Przewiń. …No tak. | Michał | 26 | chłopak na spacerze | 17 |
| `rozmowa.224.20` | Skasuj. | Ada | 25 | nagrała cały koncert | 7 |
| `rozmowa.224.21` | Nie, nie, nie. Wyślij mi. | Michał | 26 | chłopak na spacerze | 25 |
| `rozmowa.225.01` | Bo to jest nagrane w opuszczonym silosie. W Danii. Tam jest dziewięć sekund pogłosu. | Olek | 24 | koneser muzyki z biletem na disco polo | 84 |
| `rozmowa.225.02` | I co tam grają? | Bartek | 25 | kolega z kubkiem | 15 |
| `rozmowa.225.03` | No pogłos. | Olek | 24 | koneser muzyki z biletem na disco polo | 10 |
| `rozmowa.225.04` | Aha. | Kamil | 23 | małomówny kolega | 4 |
| `rozmowa.225.05` | Wyszło czterdzieści sztuk na kasecie. Mam numer jedenaście. | Olek | 24 | koneser muzyki z biletem na disco polo | 59 |
| `rozmowa.225.06` | Olek, a w sobotę co robisz? Bo idziemy na planszówki. | Bartek | 25 | kolega z kubkiem | 53 |
| `rozmowa.225.07` | W sobotę nie mogę. | Olek | 24 | koneser muzyki z biletem na disco polo | 18 |
| `rozmowa.225.08` | Silos? | Kamil | 23 | małomówny kolega | 6 |
| `rozmowa.225.09` | Nie. …Mam bilet. | Olek | 24 | koneser muzyki z biletem na disco polo | 16 |
| `rozmowa.225.10` | Na co? | Bartek | 25 | kolega z kubkiem | 6 |
| `rozmowa.225.11` | Na taki, no. Wieczór. | Olek | 24 | koneser muzyki z biletem na disco polo | 21 |
| `rozmowa.225.12` | Olek. | Kamil | 23 | małomówny kolega | 5 |
| `rozmowa.225.13` | Wielka Noc Disco Polo. | Olek | 24 | koneser muzyki z biletem na disco polo | 22 |
| `rozmowa.225.14` | Żartujesz. | Bartek | 25 | kolega z kubkiem | 10 |
| `rozmowa.225.15` | Pierwszy rząd. | Olek | 24 | koneser muzyki z biletem na disco polo | 14 |
| `rozmowa.225.16` | Przypadkiem taki dostałeś? | Kamil | 23 | małomówny kolega | 26 |
| `rozmowa.225.17` | Nie. Trzeba w styczniu kupować. Rok temu się spóźniłem i miałem drugi. | Olek | 24 | koneser muzyki z biletem na disco polo | 70 |
| `rozmowa.225.18` | Rok temu?! | Bartek | 25 | kolega z kubkiem | 10 |
| `rozmowa.225.19` | Drugi to już nie to samo. | Olek | 24 | koneser muzyki z biletem na disco polo | 25 |
| `rozmowa.226.01` | Bluza, ładowarka. Książki ci wysłałam. | Iga | 27 | oddaje rzeczy byłemu | 38 |
| `rozmowa.226.02` | Doszły. Dzięki. | Tomek | 29 | były, założył playlistę | 15 |
| `rozmowa.226.03` | No to chyba wszystko. | Iga | 27 | oddaje rzeczy byłemu | 21 |
| `rozmowa.226.04` | No chyba. …A playlista? | Tomek | 29 | były, założył playlistę | 23 |
| `rozmowa.226.05` | Jaka? | Iga | 27 | oddaje rzeczy byłemu | 5 |
| `rozmowa.226.06` | „Mazury”. Ja ją założyłem. | Tomek | 29 | były, założył playlistę | 26 |
| `rozmowa.226.07` | Ale ja dodawałam. | Iga | 27 | oddaje rzeczy byłemu | 17 |
| `rozmowa.226.08` | Połowę. | Tomek | 29 | były, założył playlistę | 7 |
| `rozmowa.226.09` | Dwie trzecie. Bez moich to tam jest sam jeden zespół. | Iga | 27 | oddaje rzeczy byłemu | 53 |
| `rozmowa.226.10` | To ją skopiuj. | Tomek | 29 | były, założył playlistę | 14 |
| `rozmowa.226.11` | Nie będę kopiować, bo się polubienia skasują. Trzydzieści osób to obserwuje. | Iga | 27 | oddaje rzeczy byłemu | 76 |
| `rozmowa.226.12` | Trzydzieści jeden. Moja mama. | Tomek | 29 | były, założył playlistę | 29 |
| `rozmowa.226.13` | Twoja mama dalej tego słucha? | Iga | 27 | oddaje rzeczy byłemu | 29 |
| `rozmowa.226.14` | W samochodzie. | Tomek | 29 | były, założył playlistę | 14 |
| `rozmowa.226.15` | …To zostawmy. | Iga | 27 | oddaje rzeczy byłemu | 13 |
| `rozmowa.226.16` | Wspólną? | Tomek | 29 | były, założył playlistę | 8 |
| `rozmowa.226.17` | No dla mamy. | Iga | 27 | oddaje rzeczy byłemu | 12 |
| `rozmowa.226.18` | Tylko nie dodawaj smutnych. | Tomek | 29 | były, założył playlistę | 27 |
| `rozmowa.226.19` | Ty dodałeś wczoraj trzy. | Iga | 27 | oddaje rzeczy byłemu | 24 |
| `rozmowa.227.01` | Ty płakałaś? | Lena | 22 | koleżanka z ławki | 12 |
| `rozmowa.227.02` | W tramwaju. Przy piosence. | Pola | 21 | popłakała się przy piosence | 26 |
| `rozmowa.227.03` | Jakiej? | Lena | 22 | koleżanka z ławki | 7 |
| `rozmowa.227.04` | Nie znasz, taka o domu. Że wraca i nikt już tam nie mieszka. I ten głos, rozumiesz, taki popękany. | Pola | 21 | popłakała się przy piosence | 98 |
| `rozmowa.227.05` | Pokaż. Kto to śpiewa? | Lena | 22 | koleżanka z ławki | 21 |
| `rozmowa.227.06` | No i właśnie szukałam. I nikt. | Pola | 21 | popłakała się przy piosence | 30 |
| `rozmowa.227.07` | Jak nikt? | Lena | 22 | koleżanka z ławki | 9 |
| `rozmowa.227.08` | Sztuczna inteligencja. Jest napisane na dole, malutkimi. | Pola | 21 | popłakała się przy piosence | 56 |
| `rozmowa.227.09` | O kurde. | Lena | 22 | koleżanka z ławki | 8 |
| `rozmowa.227.10` | Popłakałam się przy robocie, Lena. | Pola | 21 | popłakała się przy piosence | 34 |
| `rozmowa.227.11` | Ale to twoje łzy były. To się liczy. | Lena | 22 | koleżanka z ławki | 36 |
| `rozmowa.227.12` | No nie wiem. On nawet domu nie miał. | Pola | 21 | popłakała się przy piosence | 36 |
| `rozmowa.227.13` | Ona. Głos był damski. | Lena | 22 | koleżanka z ławki | 21 |
| `rozmowa.227.14` | Ono! | Pola | 21 | popłakała się przy piosence | 4 |
| `rozmowa.227.15` | Puść mi. | Lena | 22 | koleżanka z ławki | 8 |
| `rozmowa.227.16` | Po co? | Pola | 21 | popłakała się przy piosence | 6 |
| `rozmowa.227.17` | No chcę zobaczyć. …O, ładne to. | Lena | 22 | koleżanka z ławki | 31 |
| `rozmowa.227.18` | No ładne. | Pola | 21 | popłakała się przy piosence | 9 |
| `rozmowa.227.19` | Masz chusteczkę? | Lena | 22 | koleżanka z ławki | 16 |
| `rozmowa.228.01` | Dobra, od refrenu. Raz, dwa, trzy i w prawo! | Hania | 16 | prowadzi układ | 44 |
| `rozmowa.228.02` | Gabi, w prawo! | Wika | 15 | poprawia Gabi | 14 |
| `rozmowa.228.03` | No poszłam w prawo! | Gabi | 16 | tańczy w drugą stronę | 19 |
| `rozmowa.228.04` | W swoje prawo czy w nasze? | Wika | 15 | poprawia Gabi | 26 |
| `rozmowa.228.05` | A to są różne? | Gabi | 16 | tańczy w drugą stronę | 14 |
| `rozmowa.228.06` | Stop, stop. Pan nam wszedł. | Nel | 17 | zmęczona tancerka, nagrywa | 27 |
| `rozmowa.228.07` | Przepraszam. Mam się cofnąć? | Pan z teczką | 50 | przechodzień wszedł w kadr | 28 |
| `rozmowa.228.08` | Nie, nic nie szkodzi, niech pan idzie. | Hania | 16 | prowadzi układ | 38 |
| `rozmowa.228.09` | Jeszcze raz. | Wika | 15 | poprawia Gabi | 12 |
| `rozmowa.228.10` | Ja już nie czuję nóg. | Nel | 17 | zmęczona tancerka, nagrywa | 21 |
| `rozmowa.228.11` | Ostatni. Raz, dwa, trzy i… Gabi! | Hania | 16 | prowadzi układ | 32 |
| `rozmowa.228.12` | Butelka spadła! To nie ja! | Gabi | 16 | tańczy w drugą stronę | 26 |
| `rozmowa.228.13` | Nagrało się coś? | Wika | 15 | poprawia Gabi | 16 |
| `rozmowa.228.14` | Czekaj. …Nagrało się, jak pan przeprasza. | Hania | 16 | prowadzi układ | 41 |
| `rozmowa.228.15` | Pokaż. O, jaki kochany. | Nel | 17 | zmęczona tancerka, nagrywa | 23 |
| `rozmowa.228.16` | To jest najlepsze z całego dnia. | Wika | 15 | poprawia Gabi | 32 |
| `rozmowa.228.17` | Wrzucamy pana? | Hania | 16 | prowadzi układ | 14 |
| `rozmowa.228.18` | On przynajmniej poszedł w prawo. | Gabi | 16 | tańczy w drugą stronę | 32 |
| `rozmowa.229.01` | Co ty robisz z tą ręką? | Darek | 33 | ojciec, poznaje układ z bajki | 23 |
| `rozmowa.229.02` | Nic. Rozciągam. | Radek | 35 | dorosły fan bajki | 15 |
| `rozmowa.229.03` | To jest z tej bajki. Moja córka tak robi. | Darek | 33 | ojciec, poznaje układ z bajki | 41 |
| `rozmowa.229.04` | Z jakiej bajki? | Radek | 35 | dorosły fan bajki | 15 |
| `rozmowa.229.05` | No z „Kejpopowych pogromczyń”. Tydzień nie mogę tego z głowy wyrzucić. | Darek | 33 | ojciec, poznaje układ z bajki | 70 |
| `rozmowa.229.06` | A na którym jest seansie? | Radek | 35 | dorosły fan bajki | 25 |
| `rozmowa.229.07` | Kto? | Darek | 33 | ojciec, poznaje układ z bajki | 4 |
| `rozmowa.229.08` | No twoja córka. | Radek | 35 | dorosły fan bajki | 15 |
| `rozmowa.229.09` | Nie wiem, na drugim. | Darek | 33 | ojciec, poznaje układ z bajki | 20 |
| `rozmowa.229.10` | Bo na trzecim dopiero widać, że on od początku wiedział. | Radek | 35 | dorosły fan bajki | 56 |
| `rozmowa.229.11` | …Twoje dzieci też to męczą, co? | Darek | 33 | ojciec, poznaje układ z bajki | 31 |
| `rozmowa.229.12` | Ja nie mam dzieci. | Radek | 35 | dorosły fan bajki | 18 |
| `rozmowa.229.13` | Siostrzenica? | Darek | 33 | ojciec, poznaje układ z bajki | 13 |
| `rozmowa.229.14` | Nie. | Radek | 35 | dorosły fan bajki | 4 |
| `rozmowa.229.15` | Aha. | Darek | 33 | ojciec, poznaje układ z bajki | 4 |
| `rozmowa.229.16` | Tam jest naprawdę dobry scenariusz, Darek. | Radek | 35 | dorosły fan bajki | 42 |
| `rozmowa.229.17` | Ja nic nie mówię. | Darek | 33 | ojciec, poznaje układ z bajki | 17 |
| `rozmowa.229.18` | I ręka idzie wyżej. Powiedz córce, że łokieć wyżej. | Radek | 35 | dorosły fan bajki | 51 |
| `rozmowa.230.01` | I wtedy ten najmłodszy brat jedzie do niej w nocy. | Basia | 26 | fanka serialu | 50 |
| `rozmowa.230.02` | Nie najmłodszy. Trzeci. | Grzesiek | 27 | tylko przechodził obok telewizora | 23 |
| `rozmowa.230.03` | Co? | Basia | 26 | fanka serialu | 3 |
| `rozmowa.230.04` | Nic. Bierzesz szarlotkę? | Grzesiek | 27 | tylko przechodził obok telewizora | 24 |
| `rozmowa.230.05` | Ty oglądasz „Brydżertonów”? | Basia | 26 | fanka serialu | 27 |
| `rozmowa.230.06` | Nie. Przechodziłem obok telewizora. | Grzesiek | 27 | tylko przechodził obok telewizora | 35 |
| `rozmowa.230.07` | Trzy sezony? | Basia | 26 | fanka serialu | 12 |
| `rozmowa.230.08` | Cztery są. …Podobno. | Grzesiek | 27 | tylko przechodził obok telewizora | 20 |
| `rozmowa.230.09` | No to kto wziął ślub w drugim? | Basia | 26 | fanka serialu | 30 |
| `rozmowa.230.10` | Skąd mam wiedzieć. Ten najstarszy. Z tą od pszczoły. | Grzesiek | 27 | tylko przechodził obok telewizora | 52 |
| `rozmowa.230.11` | Od pszczoły! | Basia | 26 | fanka serialu | 12 |
| `rozmowa.230.12` | No była pszczoła! Nie dało się nie zauważyć, człowiek szedł po herbatę, a tam pszczoła. | Grzesiek | 27 | tylko przechodził obok telewizora | 87 |
| `rozmowa.230.13` | I stanąłeś z tą herbatą? | Basia | 26 | fanka serialu | 24 |
| `rozmowa.230.14` | Na chwilę. | Grzesiek | 27 | tylko przechodził obok telewizora | 10 |
| `rozmowa.230.15` | Na ile? | Basia | 26 | fanka serialu | 7 |
| `rozmowa.230.16` | Wystygła. | Grzesiek | 27 | tylko przechodził obok telewizora | 9 |
| `rozmowa.231.01` | Ja już wiem, kto to zrobił. | Aneta | 24 | oskarża wszystkich bohaterów serialu | 27 |
| `rozmowa.231.02` | Ale jesteś po którym? | Gosia | 23 | koleżanka z zakupami | 21 |
| `rozmowa.231.03` | Po czwartym odcinku. | Aneta | 24 | oskarża wszystkich bohaterów serialu | 20 |
| `rozmowa.231.04` | Tydzień temu mówiłaś, że listonosz. | Gosia | 23 | koleżanka z zakupami | 35 |
| `rozmowa.231.05` | Listonosz to była zmyłka. Teraz jest siostra. | Aneta | 24 | oskarża wszystkich bohaterów serialu | 45 |
| `rozmowa.231.06` | Siostra nie żyje. | Gosia | 23 | koleżanka z zakupami | 17 |
| `rozmowa.231.07` | No właśnie. I to jest podejrzane. | Aneta | 24 | oskarża wszystkich bohaterów serialu | 33 |
| `rozmowa.231.08` | Aneta, w „Odcieniach zła” jest z dziesięć osób i ty wszystkich już oskarżyłaś. | Gosia | 23 | koleżanka z zakupami | 78 |
| `rozmowa.231.09` | Nie wszystkich. | Aneta | 24 | oskarża wszystkich bohaterów serialu | 15 |
| `rozmowa.231.10` | Komendanta? | Gosia | 23 | koleżanka z zakupami | 11 |
| `rozmowa.231.11` | W drugim odcinku. | Aneta | 24 | oskarża wszystkich bohaterów serialu | 17 |
| `rozmowa.231.12` | Psa? | Gosia | 23 | koleżanka z zakupami | 4 |
| `rozmowa.231.13` | Pies wiedział! Szczekał, zanim znaleźli. | Aneta | 24 | oskarża wszystkich bohaterów serialu | 40 |
| `rozmowa.231.14` | To jest pies. | Gosia | 23 | koleżanka z zakupami | 13 |
| `rozmowa.231.15` | Ja tylko mówię, że nikt go nie przesłuchał. | Aneta | 24 | oskarża wszystkich bohaterów serialu | 43 |
| `rozmowa.231.16` | A mój Leszek mówi, że mąż. | Gosia | 23 | koleżanka z zakupami | 26 |
| `rozmowa.231.17` | Mąż to by było za proste. | Aneta | 24 | oskarża wszystkich bohaterów serialu | 25 |
| `rozmowa.231.18` | …No to mąż. | Gosia | 23 | koleżanka z zakupami | 11 |
| `rozmowa.231.19` | Nie mów mi! Mówiłam, nie mów mi! | Aneta | 24 | oskarża wszystkich bohaterów serialu | 32 |
| `rozmowa.232.01` | I ona otwiera te drzwi, a tam nikogo nie ma. | Kinga | 20 | głośno opowiada serial | 44 |
| `rozmowa.232.02` | Nie! | Marta | 21 | koleżanka | 4 |
| `rozmowa.232.03` | No nie ma. Bo on cały czas był… | Kinga | 20 | głośno opowiada serial | 31 |
| `rozmowa.232.04` | Przepraszam. | Chłopak | 24 | nie chce spoilerów | 12 |
| `rozmowa.232.05` | Tak? | Kinga | 20 | głośno opowiada serial | 4 |
| `rozmowa.232.06` | Czy panie mówią o tym nowym, co ma osiem odcinków? | Chłopak | 24 | nie chce spoilerów | 50 |
| `rozmowa.232.07` | No tak. | Kinga | 20 | głośno opowiada serial | 7 |
| `rozmowa.232.08` | Ja mam dzisiaj ósmy. | Chłopak | 24 | nie chce spoilerów | 20 |
| `rozmowa.232.09` | Ojej. Ale my nic takiego… | Marta | 21 | koleżanka | 25 |
| `rozmowa.232.10` | Tydzień chodzę bez internetu. | Chłopak | 24 | nie chce spoilerów | 29 |
| `rozmowa.232.11` | To niech pan założy słuchawki. | Kinga | 20 | głośno opowiada serial | 30 |
| `rozmowa.232.12` | Rozładowane. | Chłopak | 24 | nie chce spoilerów | 12 |
| `rozmowa.232.13` | To my będziemy szeptać. | Marta | 21 | koleżanka | 23 |
| `rozmowa.232.14` | …I on cały czas był w piwnicy. | Kinga | 20 | głośno opowiada serial | 30 |
| `rozmowa.232.15` | Ja to słyszę! | Chłopak | 24 | nie chce spoilerów | 13 |
| `rozmowa.232.16` | Kinga! | Marta | 21 | koleżanka | 6 |
| `rozmowa.232.17` | No sorry, ja nie umiem szeptać. | Kinga | 20 | głośno opowiada serial | 31 |
| `rozmowa.232.18` | W jakiej piwnicy? Tam nie ma piwnicy. | Chłopak | 24 | nie chce spoilerów | 37 |
| `rozmowa.232.19` | …No i to jest właśnie dobre. | Marta | 21 | koleżanka | 28 |
| `rozmowa.233.01` | Marcin. | Ewa | 24 | odkryła zdradę serialową | 7 |
| `rozmowa.233.02` | Hm? | Marcin | 25 | obejrzał odcinek bez niej | 3 |
| `rozmowa.233.03` | Wczoraj, jak on wyciągnął ten list. Nie zdziwiłeś się. | Ewa | 24 | odkryła zdradę serialową | 54 |
| `rozmowa.233.04` | Zdziwiłem się. | Marcin | 25 | obejrzał odcinek bez niej | 14 |
| `rozmowa.233.05` | Nie. Powiedziałeś „o”. | Ewa | 24 | odkryła zdradę serialową | 22 |
| `rozmowa.233.06` | No to właśnie zdziwienie. | Marcin | 25 | obejrzał odcinek bez niej | 25 |
| `rozmowa.233.07` | Ale za wcześnie. Zanim otworzył. | Ewa | 24 | odkryła zdradę serialową | 32 |
| `rozmowa.233.08` | …Miałem przeczucie. | Marcin | 25 | obejrzał odcinek bez niej | 19 |
| `rozmowa.233.09` | Kiedy oglądałeś? | Ewa | 24 | odkryła zdradę serialową | 16 |
| `rozmowa.233.10` | Nie oglądałem. | Marcin | 25 | obejrzał odcinek bez niej | 14 |
| `rozmowa.233.11` | W środę, jak byłam u mamy? | Ewa | 24 | odkryła zdradę serialową | 26 |
| `rozmowa.233.12` | Tylko pierwsze dziesięć minut. | Marcin | 25 | obejrzał odcinek bez niej | 30 |
| `rozmowa.233.13` | Marcin. | Ewa | 24 | odkryła zdradę serialową | 7 |
| `rozmowa.233.14` | No dobra, cały. Samo się włączyło! Odliczało i się włączyło! | Marcin | 25 | obejrzał odcinek bez niej | 60 |
| `rozmowa.233.15` | Mieliśmy umowę. | Ewa | 24 | odkryła zdradę serialową | 15 |
| `rozmowa.233.16` | Wiem. | Marcin | 25 | obejrzał odcinek bez niej | 5 |
| `rozmowa.233.17` | Tak ładnie wczoraj grałeś. Złapałeś mnie za rękę na końcu. | Ewa | 24 | odkryła zdradę serialową | 58 |
| `rozmowa.233.18` | Bo wiedziałem, że zaraz będzie smutne. | Marcin | 25 | obejrzał odcinek bez niej | 38 |
| `rozmowa.233.19` | …Kurde, to nawet miłe. | Ewa | 24 | odkryła zdradę serialową | 22 |
| `rozmowa.233.20` | To co, wybaczasz? | Marcin | 25 | obejrzał odcinek bez niej | 17 |
| `rozmowa.233.21` | Nie. | Ewa | 24 | odkryła zdradę serialową | 4 |
| `rozmowa.234.01` | Widziałaś ostatni? | Oliwia | 17 | licealistka | 18 |
| `rozmowa.234.02` | Widziałam. Dwa razy. | Ala | 17 | licealistka, oglądała od dwunastego roku życia | 20 |
| `rozmowa.234.03` | Ja nie wyłączyłam napisów. Do samego końca. | Oliwia | 17 | licealistka | 43 |
| `rozmowa.234.04` | Pięć lat, codziennie. Ja miałam dwanaście, jak zaczęłam „GenXie” oglądać. | Ala | 17 | licealistka, oglądała od dwunastego roku życia | 73 |
| `rozmowa.234.05` | Ja przy tym odrabiałam lekcje. | Oliwia | 17 | licealistka | 30 |
| `rozmowa.234.06` | Ja jadłam obiad. Zawsze o szesnastej, i mama wiedziała, żeby nie dzwonić. | Ala | 17 | licealistka, oglądała od dwunastego roku życia | 73 |
| `rozmowa.234.07` | I wiesz co, wczoraj wróciłam ze szkoły i tak usiadłam. I nic. | Oliwia | 17 | licealistka | 61 |
| `rozmowa.234.08` | No. | Ala | 17 | licealistka, oglądała od dwunastego roku życia | 3 |
| `rozmowa.234.09` | To głupie, co? | Oliwia | 17 | licealistka | 14 |
| `rozmowa.234.10` | Nie. Mój tata tak miał, jak skończyli puszczać jakiś teleturniej. | Ala | 17 | licealistka, oglądała od dwunastego roku życia | 65 |
| `rozmowa.234.11` | Jakby mi się dzieciństwo skończyło. W czwartek. | Oliwia | 17 | licealistka | 47 |
| `rozmowa.234.12` | Moje chyba też. | Ala | 17 | licealistka, oglądała od dwunastego roku życia | 15 |
| `rozmowa.234.13` | …Możemy obejrzeć od początku. | Oliwia | 17 | licealistka | 29 |
| `rozmowa.234.14` | Tysiąc osiemset odcinków? | Ala | 17 | licealistka, oglądała od dwunastego roku życia | 25 |
| `rozmowa.234.15` | No co, zdążymy do matury. | Oliwia | 17 | licealistka | 25 |
| `rozmowa.234.16` | Dobra. O szesnastej? | Ala | 17 | licealistka, oglądała od dwunastego roku życia | 20 |
| `rozmowa.235.01` | O nie. | Sandra | 25 | ogląda na koncie byłego | 6 |
| `rozmowa.235.02` | Co? | Justyna | 24 | współlokatorka | 3 |
| `rozmowa.235.03` | Zmienił mi nazwę profilu. | Sandra | 25 | ogląda na koncie byłego | 25 |
| `rozmowa.235.04` | Kto? | Justyna | 24 | współlokatorka | 4 |
| `rozmowa.235.05` | Adrian. Miałam „Sandra”, a teraz jest „Wyjdź”. | Sandra | 25 | ogląda na koncie byłego | 46 |
| `rozmowa.235.06` | Ty dalej oglądasz na jego koncie? Od maja? | Justyna | 24 | współlokatorka | 42 |
| `rozmowa.235.07` | No bo nic nie mówił. | Sandra | 25 | ogląda na koncie byłego | 20 |
| `rozmowa.235.08` | To teraz powiedział. | Justyna | 24 | współlokatorka | 20 |
| `rozmowa.235.09` | Ale mam trzy odcinki do końca! | Sandra | 25 | ogląda na koncie byłego | 30 |
| `rozmowa.235.10` | To napisz mu. | Justyna | 24 | współlokatorka | 13 |
| `rozmowa.235.11` | Nie będę do byłego pisać o serial. | Sandra | 25 | ogląda na koncie byłego | 34 |
| `rozmowa.235.12` | A zdjęcie profilowe ci zostawił? | Justyna | 24 | współlokatorka | 32 |
| `rozmowa.235.13` | Zostawił. Pingwina. …To chyba dobry znak? | Sandra | 25 | ogląda na koncie byłego | 41 |
| `rozmowa.235.14` | Sandra. Napisał „Wyjdź”. | Justyna | 24 | współlokatorka | 24 |
| `rozmowa.235.15` | Ale hasła nie zmienił. | Sandra | 25 | ogląda na koncie byłego | 22 |
| `rozmowa.235.16` | Chodź, kupimy własne. Po połowie. | Justyna | 24 | współlokatorka | 33 |
| `rozmowa.235.17` | Trzy odcinki, Justyna. Obejrzę i wyjdę. | Sandra | 25 | ogląda na koncie byłego | 39 |
| `rozmowa.236.01` | Co on tak piszczy? | Dorota | 28 | odkrywa, że mąż wszystko przyspiesza | 18 |
| `rozmowa.236.02` | Nie piszczy, tylko mam na półtora. | Paweł | 28 | ogląda na półtora | 34 |
| `rozmowa.236.03` | Na co? | Dorota | 28 | odkrywa, że mąż wszystko przyspiesza | 6 |
| `rozmowa.236.04` | No szybkość. Szkoda czasu. Człowiek mówi godzinę, a ja mam w czterdzieści minut. | Paweł | 28 | ogląda na półtora | 80 |
| `rozmowa.236.05` | A film wczoraj? | Dorota | 28 | odkrywa, że mąż wszystko przyspiesza | 15 |
| `rozmowa.236.06` | Co film? | Paweł | 28 | ogląda na półtora | 8 |
| `rozmowa.236.07` | Ten romantyczny. Jak wyszłam na chwilę do kuchni i wróciłam, a oni już mieli dzieci. | Dorota | 28 | odkrywa, że mąż wszystko przyspiesza | 84 |
| `rozmowa.236.08` | Tylko tam przyspieszyłem. | Paweł | 28 | ogląda na półtora | 25 |
| `rozmowa.236.09` | A mnie też tak słuchasz? | Dorota | 28 | odkrywa, że mąż wszystko przyspiesza | 24 |
| `rozmowa.236.10` | Nie. | Paweł | 28 | ogląda na półtora | 4 |
| `rozmowa.236.11` | Szybko odpowiedziałeś. | Dorota | 28 | odkrywa, że mąż wszystko przyspiesza | 22 |
| `rozmowa.236.12` | Bo nie. | Paweł | 28 | ogląda na półtora | 7 |
| `rozmowa.236.13` | To co mówiłam przed chwilą? | Dorota | 28 | odkrywa, że mąż wszystko przyspiesza | 27 |
| `rozmowa.236.14` | Że… dzieci. | Paweł | 28 | ogląda na półtora | 11 |
| `rozmowa.236.15` | A przedtem? | Dorota | 28 | odkrywa, że mąż wszystko przyspiesza | 11 |
| `rozmowa.236.16` | Kuchnia. | Paweł | 28 | ogląda na półtora | 8 |
| `rozmowa.236.17` | To są dwa słowa, Paweł. | Dorota | 28 | odkrywa, że mąż wszystko przyspiesza | 23 |
| `rozmowa.236.18` | Najważniejsze. | Paweł | 28 | ogląda na półtora | 14 |
| `rozmowa.237.01` | Ile to trwa? | Szymon | 23 | kolega z biletami | 12 |
| `rozmowa.237.02` | Trzy godziny osiem. | Igor | 21 | kupił litr coli | 19 |
| `rozmowa.237.03` | A ty bierzesz litr coli. | Szymon | 23 | kolega z biletami | 24 |
| `rozmowa.237.04` | Bo był w zestawie. | Igor | 21 | kupił litr coli | 18 |
| `rozmowa.237.05` | W tamtym roku wychodziłeś dwa razy i potem ci w domu tłumaczyłem całą fabułę. | Szymon | 23 | kolega z biletami | 77 |
| `rozmowa.237.06` | Mam plan. Czytałem na forum. W siedemdziesiątej drugiej minucie jest rozmowa w namiocie, nic ważnego. Cztery minuty. | Igor | 21 | kupił litr coli | 116 |
| `rozmowa.237.07` | A jak będzie ważne? | Szymon | 23 | kolega z biletami | 19 |
| `rozmowa.237.08` | Napisali, że tylko siedzą. | Igor | 21 | kupił litr coli | 26 |
| `rozmowa.237.09` | To reklamy jeszcze dolicz. Dwadzieścia pięć minut reklam. | Szymon | 23 | kolega z biletami | 57 |
| `rozmowa.237.10` | …Kurwa. Reklamy. | Igor | 21 | kupił litr coli | 16 |
| `rozmowa.237.10.czysta` | …O nie. Reklamy.<br>czytaj: O nie. Reklamy. | Igor | 21 | kupił litr coli | 15 |
| `rozmowa.237.11` | Już ci się chce, co? | Szymon | 23 | kolega z biletami | 20 |
| `rozmowa.237.12` | Nie. | Igor | 21 | kupił litr coli | 4 |
| `rozmowa.237.13` | Stoisz jak bocian. | Szymon | 23 | kolega z biletami | 18 |
| `rozmowa.237.14` | Ty wejdź, a ja zaraz. | Igor | 21 | kupił litr coli | 21 |
| `rozmowa.237.15` | To daj mi tę colę. | Szymon | 23 | kolega z biletami | 18 |
| `rozmowa.237.16` | Nie, colę wezmę. | Igor | 21 | kupił litr coli | 16 |
| `rozmowa.237.17` | Do kibla z colą? | Szymon | 23 | kolega z biletami | 16 |
| `rozmowa.238.01` | Ale to było słabe, ten cały „Szeptun”. Ja się śmiałem. | Norbert | 19 | wcale się nie bał | 54 |
| `rozmowa.238.02` | Miałeś kaptur na oczach. | Klaudia | 19 | koleżanka z kina | 24 |
| `rozmowa.238.03` | Bo mi klima wiała. | Norbert | 19 | wcale się nie bał | 18 |
| `rozmowa.238.04` | A kto krzyknął przy szafie? | Emil | 20 | kolega z kina | 27 |
| `rozmowa.238.05` | Jakaś pani z tyłu. | Norbert | 19 | wcale się nie bał | 18 |
| `rozmowa.238.06` | Siedzieliśmy w ostatnim rzędzie. | Klaudia | 19 | koleżanka z kina | 32 |
| `rozmowa.238.07` | No to z boku. …Co to było? | Norbert | 19 | wcale się nie bał | 26 |
| `rozmowa.238.08` | Tramwaj, Norbert. | Emil | 20 | kolega z kina | 17 |
| `rozmowa.238.09` | Wiem, że tramwaj. A wy w którą idziecie? | Norbert | 19 | wcale się nie bał | 40 |
| `rozmowa.238.10` | Do metra. | Klaudia | 19 | koleżanka z kina | 9 |
| `rozmowa.238.11` | A nie chcecie się przejść? Ładna noc. Pod mój blok i z powrotem. | Norbert | 19 | wcale się nie bał | 64 |
| `rozmowa.238.12` | To jest w drugą stronę. | Emil | 20 | kolega z kina | 23 |
| `rozmowa.238.13` | Dziesięć minut. | Norbert | 19 | wcale się nie bał | 15 |
| `rozmowa.238.14` | Pod blok czy pod drzwi? | Klaudia | 19 | koleżanka z kina | 23 |
| `rozmowa.238.15` | …Winda jest zepsuta. | Norbert | 19 | wcale się nie bał | 20 |
| `rozmowa.238.16` | Czyli pod drzwi. | Klaudia | 19 | koleżanka z kina | 16 |
| `rozmowa.238.17` | I żebyście poczekali, aż zapalę światło. W przedpokoju. I w kuchni. | Norbert | 19 | wcale się nie bał | 67 |
| `rozmowa.239.01` | Są dwa miejsca na „Mścicieli”. Na jutro, na dwudziestą. Biorę? | Zosia | 22 | chce tylko iść do kina | 62 |
| `rozmowa.239.02` | Nie, czekaj. My nie jesteśmy gotowi. | Hubert | 24 | ma arkusz z kolejnością filmów | 36 |
| `rozmowa.239.03` | Na co? | Zosia | 22 | chce tylko iść do kina | 6 |
| `rozmowa.239.04` | Ty widziałaś ile? Dwa? | Hubert | 24 | ma arkusz z kolejnością filmów | 22 |
| `rozmowa.239.05` | Ten z łopem widziałam. Z młotkiem. | Zosia | 22 | chce tylko iść do kina | 34 |
| `rozmowa.239.06` | No właśnie. Ja mam arkusz. | Hubert | 24 | ma arkusz z kolejnością filmów | 26 |
| `rozmowa.239.07` | Jaki arkusz? | Zosia | 22 | chce tylko iść do kina | 12 |
| `rozmowa.239.08` | Kolejność oglądania. Trzydzieści siedem filmów. Zielone obowiązkowe, żółte można przewijać. | Hubert | 24 | ma arkusz z kolejnością filmów | 91 |
| `rozmowa.239.09` | Hubert, tu nie ma nic żółtego. | Zosia | 22 | chce tylko iść do kina | 30 |
| `rozmowa.239.10` | Bo wszystko jest ważne. | Hubert | 24 | ma arkusz z kolejnością filmów | 23 |
| `rozmowa.239.11` | To ile to zajmie? | Zosia | 22 | chce tylko iść do kina | 17 |
| `rozmowa.239.12` | Jak weźmiemy urlop, to jedenaście dni. | Hubert | 24 | ma arkusz z kolejnością filmów | 38 |
| `rozmowa.239.13` | A nie możesz mi po prostu opowiedzieć? | Zosia | 22 | chce tylko iść do kina | 38 |
| `rozmowa.239.14` | Mogę. Masz godzinę? | Hubert | 24 | ma arkusz z kolejnością filmów | 19 |
| `rozmowa.239.15` | Mam przystanek. | Zosia | 22 | chce tylko iść do kina | 15 |
| `rozmowa.239.16` | Dobra. To jest taki facet i on robi w garażu zbroję. | Hubert | 24 | ma arkusz z kolejnością filmów | 52 |
| `rozmowa.239.17` | Kupuję te bilety. | Zosia | 22 | chce tylko iść do kina | 17 |
| `rozmowa.240.01` | Dobra, Emilii Plater to będzie w lewo. | Mateusz | 22 | szuka wyjścia z podziemi | 38 |
| `rozmowa.240.02` | Mówiłeś tak przedtem. | Krystian | 20 | widział film o korytarzach | 21 |
| `rozmowa.240.03` | Przedtem to było inne lewo. | Mateusz | 22 | szuka wyjścia z podziemi | 27 |
| `rozmowa.240.04` | …Ej. | Krystian | 20 | widział film o korytarzach | 4 |
| `rozmowa.240.05` | Co? | Mateusz | 22 | szuka wyjścia z podziemi | 3 |
| `rozmowa.240.06` | Ta piekarnia. | Krystian | 20 | widział film o korytarzach | 13 |
| `rozmowa.240.07` | No? | Mateusz | 22 | szuka wyjścia z podziemi | 3 |
| `rozmowa.240.08` | Ona już była. | Krystian | 20 | widział film o korytarzach | 13 |
| `rozmowa.240.09` | Tu są trzy takie same piekarnie. To jest sieć. | Mateusz | 22 | szuka wyjścia z podziemi | 46 |
| `rozmowa.240.10` | I w każdej ta sama pani? | Krystian | 20 | widział film o korytarzach | 24 |
| `rozmowa.240.11` | …Może ma siostrę. | Mateusz | 22 | szuka wyjścia z podziemi | 17 |
| `rozmowa.240.12` | Stary, ja oglądałem „Backroomsy”. To się dokładnie tak zaczyna. | Krystian | 20 | widział film o korytarzach | 63 |
| `rozmowa.240.13` | Co się tak zaczyna? | Mateusz | 22 | szuka wyjścia z podziemi | 19 |
| `rozmowa.240.14` | No że idziesz normalnie, i jest korytarz, i buczy światło. I potem jest drugi taki sam korytarz. | Krystian | 20 | widział film o korytarzach | 96 |
| `rozmowa.240.15` | Krystian, to jest przejście pod Centralnym. Ono zawsze takie było. | Mateusz | 22 | szuka wyjścia z podziemi | 66 |
| `rozmowa.240.16` | Słyszysz, jak buczy? | Krystian | 20 | widział film o korytarzach | 20 |
| `rozmowa.240.17` | To lodówka z napojami. | Mateusz | 22 | szuka wyjścia z podziemi | 22 |
| `rozmowa.240.18` | W filmie też mówili, że lodówka. | Krystian | 20 | widział film o korytarzach | 32 |
| `rozmowa.240.19` | Dobra. Idziemy za tym panem z walizką. On na pewno idzie na zewnątrz. | Mateusz | 22 | szuka wyjścia z podziemi | 69 |
| `rozmowa.240.20` | A jak on też szuka? | Krystian | 20 | widział film o korytarzach | 19 |
| `rozmowa.240.21` | Przepraszam! Którędy na Emilii Plater? | Mateusz | 22 | szuka wyjścia z podziemi | 38 |
| `rozmowa.240.22` | A ja panów właśnie miałem pytać. | Pan z walizką | 48 | krąży w przejściu od czternastej | 32 |
| `rozmowa.240.23` | No i proszę. Kurwa. No i proszę. | Krystian | 20 | widział film o korytarzach | 32 |
| `rozmowa.240.23.czysta` | No i proszę. Pięknie. No i proszę. | Krystian | 20 | widział film o korytarzach | 34 |
| `rozmowa.240.24` | Nie panikuj. Od kiedy pan tu chodzi? | Mateusz | 22 | szuka wyjścia z podziemi | 36 |
| `rozmowa.240.25` | Od czternastej. | Pan z walizką | 48 | krąży w przejściu od czternastej | 15 |
| `rozmowa.240.26` | A która jest? | Krystian | 20 | widział film o korytarzach | 13 |
| `rozmowa.240.27` | Piętnasta dwadzieścia. | Pan z walizką | 48 | krąży w przejściu od czternastej | 22 |
| `rozmowa.240.28` | Ja mam żonę. Ja mam psa. Ja nie mogę tu zostać. | Krystian | 20 | widział film o korytarzach | 47 |
| `rozmowa.240.29` | Nikt tu nie zostaje. Tam jest strzałka. | Mateusz | 22 | szuka wyjścia z podziemi | 39 |
| `rozmowa.240.30` | Strzałka jest na piekarnię. | Krystian | 20 | widział film o korytarzach | 27 |
| `rozmowa.240.31` | Bo wisi krzywo! | Mateusz | 22 | szuka wyjścia z podziemi | 15 |
| `rozmowa.240.32` | Panowie, a może spytać tej pani z piekarni? | Pan z walizką | 48 | krąży w przejściu od czternastej | 43 |
| `rozmowa.240.33` | Nie. Nie, nie, nie. Z nimi się nie rozmawia. | Krystian | 20 | widział film o korytarzach | 44 |
| `rozmowa.240.34` | Dzień dobry! Jak wyjść na Emilii Plater? | Mateusz | 22 | szuka wyjścia z podziemi | 40 |
| `rozmowa.240.35` | Schodami. Za panem. | Ekspedientka | 46 | sprzedaje pieczywo w przejściu | 19 |
| `rozmowa.240.36` | …Dziękuję. | Mateusz | 22 | szuka wyjścia z podziemi | 10 |
| `rozmowa.240.37` | Pan już tu dzisiaj pytał. | Ekspedientka | 46 | sprzedaje pieczywo w przejściu | 25 |
| `rozmowa.240.38` | Ja? | Mateusz | 22 | szuka wyjścia z podziemi | 3 |
| `rozmowa.240.39` | No. Przed południem. | Ekspedientka | 46 | sprzedaje pieczywo w przejściu | 20 |
| `rozmowa.240.40` | Mateusz. Myśmy przyjechali po drugiej. | Krystian | 20 | widział film o korytarzach | 38 |
| `rozmowa.241.01` | I jak ta „Wielka Kradzież”? Bo na premierę tydzień urlopu wziąłeś. | Robert | 29 | kolega z pracy | 66 |
| `rozmowa.241.02` | No super. Super jest. | Damian | 31 | jeździ w grze na taksówce | 21 |
| `rozmowa.241.03` | Bank już obrobiłeś? | Robert | 29 | kolega z pracy | 19 |
| `rozmowa.241.04` | Jeszcze nie. | Damian | 31 | jeździ w grze na taksówce | 12 |
| `rozmowa.241.05` | Minął miesiąc. | Robert | 29 | kolega z pracy | 14 |
| `rozmowa.241.06` | Bo ja tam jeżdżę na taksówce. | Damian | 31 | jeździ w grze na taksówce | 29 |
| `rozmowa.241.07` | …Jak na taksówce? | Robert | 29 | kolega z pracy | 17 |
| `rozmowa.241.08` | No można. Bierzesz kurs, wieziesz pana na plażę. Napiwki są. | Damian | 31 | jeździ w grze na taksówce | 60 |
| `rozmowa.241.09` | Stary, tam można mieć czołg. | Robert | 29 | kolega z pracy | 28 |
| `rozmowa.241.10` | Ale mam dobre oceny. Cztery dziewięć. | Damian | 31 | jeździ w grze na taksówce | 37 |
| `rozmowa.241.11` | I po pracy wracasz do domu i idziesz do pracy. | Robert | 29 | kolega z pracy | 46 |
| `rozmowa.241.12` | Tylko do dwudziestej trzeciej. Bo rano mam zmianę. | Damian | 31 | jeździ w grze na taksówce | 50 |
| `rozmowa.241.13` | Tutaj? | Robert | 29 | kolega z pracy | 6 |
| `rozmowa.241.14` | …Nie, tam. | Damian | 31 | jeździ w grze na taksówce | 10 |
| `rozmowa.241.15` | A policja cię tam goniła chociaż raz? | Robert | 29 | kolega z pracy | 37 |
| `rozmowa.241.16` | Raz. Za parkowanie. | Damian | 31 | jeździ w grze na taksówce | 19 |
| `rozmowa.242.01` | Osiemset polubień. Pod recenzją. | Wiktor | 19 | recenzent, który nie grał | 32 |
| `rozmowa.242.02` | Dałeś jeden na dziesięć? | Adam | 20 | student, zna jego brata | 24 |
| `rozmowa.242.03` | Bo to jest gówno, a nie gra. Sterowanie jest tragiczne. | Wiktor | 19 | recenzent, który nie grał | 55 |
| `rozmowa.242.03.czysta` | Bo to jest dno, a nie gra. Sterowanie jest tragiczne. | Wiktor | 19 | recenzent, który nie grał | 53 |
| `rozmowa.242.04` | Na padzie czy na klawiaturze? | Franek | 21 | student, dopytuje | 29 |
| `rozmowa.242.05` | Ogólnie. | Wiktor | 19 | recenzent, który nie grał | 8 |
| `rozmowa.242.06` | A do którego momentu doszedłeś? | Adam | 20 | student, zna jego brata | 31 |
| `rozmowa.242.07` | Do końca. | Wiktor | 19 | recenzent, który nie grał | 9 |
| `rozmowa.242.08` | Ile to zajmuje? | Franek | 21 | student, dopytuje | 15 |
| `rozmowa.242.09` | No… różnie. Zależy. | Wiktor | 19 | recenzent, który nie grał | 19 |
| `rozmowa.242.10` | A ty masz w ogóle konsolę? | Adam | 20 | student, zna jego brata | 26 |
| `rozmowa.242.11` | Brat ma. | Wiktor | 19 | recenzent, który nie grał | 8 |
| `rozmowa.242.12` | Brat jest w Holandii. | Adam | 20 | student, zna jego brata | 21 |
| `rozmowa.242.13` | Oglądałem całe przejście! Czternaście godzin! | Wiktor | 19 | recenzent, który nie grał | 45 |
| `rozmowa.242.14` | Czyli oceniłeś, jak ktoś inny gra. | Franek | 21 | student, dopytuje | 34 |
| `rozmowa.242.15` | Ale widać było, że mu się źle steruje. | Wiktor | 19 | recenzent, który nie grał | 38 |
| `rozmowa.242.16` | Może był słaby. | Adam | 20 | student, zna jego brata | 15 |
| `rozmowa.242.17` | …Kurwa. Mógł być słaby. | Wiktor | 19 | recenzent, który nie grał | 23 |
| `rozmowa.242.17.czysta` | …O rany. Mógł być słaby.<br>czytaj: O rany. Mógł być słaby. | Wiktor | 19 | recenzent, który nie grał | 23 |
| `rozmowa.243.01` | Patrz na lewy. A teraz na prawy. | Bruno | 23 | widzi klatki na sekundę | 32 |
| `rozmowa.243.02` | No. | Hela | 24 | widzi tylko mecz | 3 |
| `rozmowa.243.03` | Widzisz? | Bruno | 23 | widzi klatki na sekundę | 8 |
| `rozmowa.243.04` | To jest ten sam mecz. | Hela | 24 | widzi tylko mecz | 21 |
| `rozmowa.243.05` | Ale lewy ma trzydzieści klatek, a prawy sześćdziesiąt. | Bruno | 23 | widzi klatki na sekundę | 54 |
| `rozmowa.243.06` | Prawy jest większy. | Hela | 24 | widzi tylko mecz | 19 |
| `rozmowa.243.07` | Nie chodzi o wielkość! Popatrz na piłkę. Tu skacze, a tu płynie. | Bruno | 23 | widzi klatki na sekundę | 64 |
| `rozmowa.243.08` | W obu wyszła na aut. | Hela | 24 | widzi tylko mecz | 20 |
| `rozmowa.243.09` | Hela, skup się. Przymknij oczy trochę. | Bruno | 23 | widzi klatki na sekundę | 38 |
| `rozmowa.243.10` | Mam zamknąć oczy, żeby lepiej widzieć? | Hela | 24 | widzi tylko mecz | 38 |
| `rozmowa.243.11` | …Naprawdę nic nie widzisz? | Bruno | 23 | widzi klatki na sekundę | 26 |
| `rozmowa.243.12` | Naprawdę. | Hela | 24 | widzi tylko mecz | 9 |
| `rozmowa.243.13` | My się chyba bardzo różnimy. | Bruno | 23 | widzi klatki na sekundę | 28 |
| `rozmowa.243.14` | Wczoraj ci powiedziałam, że mam nową fryzurę. I też nic nie widziałeś. | Hela | 24 | widzi tylko mecz | 70 |
| `rozmowa.243.15` | To nie jest to samo. | Bruno | 23 | widzi klatki na sekundę | 20 |
| `rozmowa.243.16` | Ile miałam przedtem, trzydzieści? | Hela | 24 | widzi tylko mecz | 33 |
| `rozmowa.244.01` | Ej, to jestem ja? Zrobiłaś mnie w tej grze? | Oskar | 26 | poznaje siebie w grze | 43 |
| `rozmowa.244.02` | No. Ładny jesteś. | Magda | 23 | zabrała drabinkę | 17 |
| `rozmowa.244.03` | O, mam nawet tę bluzę. A co robię? | Oskar | 26 | poznaje siebie w grze | 34 |
| `rozmowa.244.04` | Pływasz. | Magda | 23 | zabrała drabinkę | 8 |
| `rozmowa.244.05` | Fajnie. A gdzie jest drabinka? | Oskar | 26 | poznaje siebie w grze | 30 |
| `rozmowa.244.06` | Jaka drabinka? | Magda | 23 | zabrała drabinkę | 14 |
| `rozmowa.244.07` | Do wychodzenia. Z basenu. | Oskar | 26 | poznaje siebie w grze | 25 |
| `rozmowa.244.08` | A, bo ja ją zabrałam. | Magda | 23 | zabrała drabinkę | 21 |
| `rozmowa.244.09` | Po co? | Oskar | 26 | poznaje siebie w grze | 6 |
| `rozmowa.244.10` | Nie pasowała do kafelków. | Magda | 23 | zabrała drabinkę | 25 |
| `rozmowa.244.11` | Magda, on macha rękami. | Oskar | 26 | poznaje siebie w grze | 23 |
| `rozmowa.244.12` | Pozdrawia. | Magda | 23 | zabrała drabinkę | 10 |
| `rozmowa.244.13` | Kiedy to było? | Oskar | 26 | poznaje siebie w grze | 14 |
| `rozmowa.244.14` | We wrześniu. | Magda | 23 | zabrała drabinkę | 12 |
| `rozmowa.244.15` | Co ja zrobiłem we wrześniu? | Oskar | 26 | poznaje siebie w grze | 27 |
| `rozmowa.244.16` | Zastanów się. | Magda | 23 | zabrała drabinkę | 13 |
| `rozmowa.244.17` | …Urodziny twojej mamy. | Oskar | 26 | poznaje siebie w grze | 22 |
| `rozmowa.244.18` | O, zobacz. Znalazła się drabinka. | Magda | 23 | zabrała drabinkę | 33 |
| `rozmowa.245.01` | Zupa stoi na kuchence, tylko podgrzej. | Mama | 40 | mama z siatkami, dzwoni do syna | 38 |
| `rozmowa.245.02` | Zaraz. | Syn | 12 | syn gra przez internet, słychać go z telefonu | 6 |
| `rozmowa.245.03` | Nie zaraz, bo jesteś od rana na kanapce. Zatrzymaj to na chwilę. | Mama | 40 | mama z siatkami, dzwoni do syna | 64 |
| `rozmowa.245.04` | Nie da się. | Syn | 12 | syn gra przez internet, słychać go z telefonu | 11 |
| `rozmowa.245.05` | Wszystko się da zatrzymać. | Mama | 40 | mama z siatkami, dzwoni do syna | 26 |
| `rozmowa.245.06` | Mamo, to jest przez internet. Tam są ludzie. | Syn | 12 | syn gra przez internet, słychać go z telefonu | 44 |
| `rozmowa.245.07` | To powiedz ludziom, że idziesz na zupę. | Mama | 40 | mama z siatkami, dzwoni do syna | 39 |
| `rozmowa.245.08` | Nie mogę im powiedzieć, że idę na zupę! | Syn | 12 | syn gra przez internet, słychać go z telefonu | 39 |
| `rozmowa.245.09` | A co, oni nie jedzą? | Mama | 40 | mama z siatkami, dzwoni do syna | 20 |
| `rozmowa.245.10` | …Mamo, zginąłem. | Syn | 12 | syn gra przez internet, słychać go z telefonu | 16 |
| `rozmowa.245.11` | No to masz czas. | Mama | 40 | mama z siatkami, dzwoni do syna | 16 |
| `rozmowa.245.12` | Przez ciebie zginąłem! | Syn | 12 | syn gra przez internet, słychać go z telefonu | 22 |
| `rozmowa.245.13` | Pomidorowa. Śmietana jest w lodówce na drzwiach. | Mama | 40 | mama z siatkami, dzwoni do syna | 48 |
| `rozmowa.245.14` | Z ryżem czy z makaronem? | Syn | 12 | syn gra przez internet, słychać go z telefonu | 24 |
| `rozmowa.245.15` | Z ryżem. | Mama | 40 | mama z siatkami, dzwoni do syna | 8 |
| `rozmowa.245.16` | …Dobra, chłopaki, ja muszę na chwilę. | Syn | 12 | syn gra przez internet, słychać go z telefonu | 37 |
| `rozmowa.246.01` | Nie, ale słońce miałem prosto w oczy. | Leon | 28 | przegrał z dziewięciolatkiem | 37 |
| `rozmowa.246.02` | W szachach. | Kacper | 30 | widział tę partię | 11 |
| `rozmowa.246.03` | Figury mi się zlewały! | Leon | 28 | przegrał z dziewięciolatkiem | 22 |
| `rozmowa.246.04` | Ile on miał lat? | Kacper | 30 | widział tę partię | 16 |
| `rozmowa.246.05` | Nie wiem. Starszy był, z jedenaście. | Leon | 28 | przegrał z dziewięciolatkiem | 36 |
| `rozmowa.246.06` | Mówił, że dziewięć. | Kacper | 30 | widział tę partię | 19 |
| `rozmowa.246.07` | Wyglądał na jedenaście. I patrzył się. | Leon | 28 | przegrał z dziewięciolatkiem | 38 |
| `rozmowa.246.08` | No bo grał. | Kacper | 30 | widział tę partię | 11 |
| `rozmowa.246.09` | Ale na mnie, nie na szachownicę. I jadł bułkę. To rozprasza. | Leon | 28 | przegrał z dziewięciolatkiem | 60 |
| `rozmowa.246.10` | W ilu ruchach? | Kacper | 30 | widział tę partię | 14 |
| `rozmowa.246.11` | Nie liczyłem. | Leon | 28 | przegrał z dziewięciolatkiem | 13 |
| `rozmowa.246.12` | On liczył. Powiedział „siedem”, jak usiadłeś. | Kacper | 30 | widział tę partię | 45 |
| `rozmowa.246.13` | …To było przed meczem? | Leon | 28 | przegrał z dziewięciolatkiem | 22 |
| `rozmowa.246.14` | Przed. | Kacper | 30 | widział tę partię | 6 |
| `rozmowa.246.15` | Myślałem, że mówi, która godzina. | Leon | 28 | przegrał z dziewięciolatkiem | 33 |
| `rozmowa.246.16` | Idziemy na piwo? | Kacper | 30 | widział tę partię | 16 |
| `rozmowa.246.17` | Idziemy. Tylko nie tędy, bo on tam dalej siedzi. | Leon | 28 | przegrał z dziewięciolatkiem | 48 |
| `rozmowa.247.01` | Dobra, ostatnia paczka. Czuję, że teraz. | Mikołaj | 22 | otwiera paczki w grze | 40 |
| `rozmowa.247.02` | Ile już wydałeś? | Staszek | 21 | liczy bramkarzy | 16 |
| `rozmowa.247.03` | Nie pytaj. | Mikołaj | 22 | otwiera paczki w grze | 10 |
| `rozmowa.247.04` | Więcej niż stówę? | Staszek | 21 | liczy bramkarzy | 17 |
| `rozmowa.247.05` | Mówiłem, nie pytaj. Otwieram. Świeci się! Świeci się, stary, złoty! | Mikołaj | 22 | otwiera paczki w grze | 67 |
| `rozmowa.247.06` | Kto to? | Staszek | 21 | liczy bramkarzy | 7 |
| `rozmowa.247.07` | …Bramkarz. | Mikołaj | 22 | otwiera paczki w grze | 10 |
| `rozmowa.247.08` | Ten sam? | Staszek | 21 | liczy bramkarzy | 8 |
| `rozmowa.247.09` | Ten sam. | Mikołaj | 22 | otwiera paczki w grze | 8 |
| `rozmowa.247.10` | To który już? | Staszek | 21 | liczy bramkarzy | 13 |
| `rozmowa.247.11` | Trzeci. Ale tamten jeden był inny, Belg. | Mikołaj | 22 | otwiera paczki w grze | 40 |
| `rozmowa.247.12` | Masz trzech bramkarzy i kogo jeszcze? | Staszek | 21 | liczy bramkarzy | 37 |
| `rozmowa.247.13` | Jednego obrońcę. Kontuzja. | Mikołaj | 22 | otwiera paczki w grze | 26 |
| `rozmowa.247.14` | Za pół wypłaty to byś sobie prawdziwą piłkę kupił. I buty. | Staszek | 21 | liczy bramkarzy | 58 |
| `rozmowa.247.15` | I z kim bym grał? | Mikołaj | 22 | otwiera paczki w grze | 17 |
| `rozmowa.247.16` | Ze mną. | Staszek | 21 | liczy bramkarzy | 7 |
| `rozmowa.247.17` | …Stałbyś na bramce? | Mikołaj | 22 | otwiera paczki w grze | 19 |
| `rozmowa.248.01` | Widziałeś? Znowu w tę samą ścianę. | Sebastian | 20 | podejrzewa, że żyją w grze | 34 |
| `rozmowa.248.02` | No. Trzeci raz. | Patryk | 23 | kolega, robi mu się słabo | 15 |
| `rozmowa.248.03` | I zawsze wstaje. Otrzepie się i nic. | Sebastian | 20 | podejrzewa, że żyją w grze | 36 |
| `rozmowa.248.04` | Młody jest. | Patryk | 23 | kolega, robi mu się słabo | 11 |
| `rozmowa.248.05` | Nie, stary, słuchaj. A ta pani w płaszczu? | Sebastian | 20 | podejrzewa, że żyją w grze | 42 |
| `rozmowa.248.06` | Co z nią? | Patryk | 23 | kolega, robi mu się słabo | 9 |
| `rozmowa.248.07` | Szła tędy. I tamtędy. I teraz znowu idzie. | Sebastian | 20 | podejrzewa, że żyją w grze | 42 |
| `rozmowa.248.08` | Może czegoś szuka. | Patryk | 23 | kolega, robi mu się słabo | 18 |
| `rozmowa.248.09` | A my? Ile my tu stoimy? | Sebastian | 20 | podejrzewa, że żyją w grze | 23 |
| `rozmowa.248.10` | …Nie wiem. | Patryk | 23 | kolega, robi mu się słabo | 10 |
| `rozmowa.248.11` | O czym rozmawialiśmy przedtem? | Sebastian | 20 | podejrzewa, że żyją w grze | 30 |
| `rozmowa.248.12` | O tym, że znowu wjechał w ścianę. | Patryk | 23 | kolega, robi mu się słabo | 33 |
| `rozmowa.248.13` | No właśnie. Kurwa, no właśnie! | Sebastian | 20 | podejrzewa, że żyją w grze | 30 |
| `rozmowa.248.13.czysta` | No właśnie. No właśnie! | Sebastian | 20 | podejrzewa, że żyją w grze | 23 |
| `rozmowa.248.14` | Przestań, bo mi się słabo robi. | Patryk | 23 | kolega, robi mu się słabo | 31 |
| `rozmowa.248.15` | Myślisz, że on nas słyszy? | Sebastian | 20 | podejrzewa, że żyją w grze | 26 |
| `rozmowa.248.16` | Kto? | Patryk | 23 | kolega, robi mu się słabo | 4 |
| `rozmowa.248.17` | Ten na desce. Nie patrz! Patrzy. | Sebastian | 20 | podejrzewa, że żyją w grze | 32 |
| `rozmowa.249.01` | Ile? | Miłosz | 16 | licealista, potknął się | 4 |
| `rozmowa.249.02` | Minus tysiąc. | Antek | 17 | licealista, liczy aurę | 13 |
| `rozmowa.249.03` | Nie no, bez przesady. Tylko się potknąłem. | Miłosz | 16 | licealista, potknął się | 42 |
| `rozmowa.249.04` | O własny but. | Dawid | 16 | licealista | 13 |
| `rozmowa.249.05` | I powiedziałeś „smacznego”. | Antek | 17 | licealista, liczy aurę | 27 |
| `rozmowa.249.06` | Bo coś trzymała! | Miłosz | 16 | licealista, potknął się | 16 |
| `rozmowa.249.07` | Parasol, stary. | Dawid | 16 | licealista | 15 |
| `rozmowa.249.08` | …Czekaj, to był parasol? | Miłosz | 16 | licealista, potknął się | 24 |
| `rozmowa.249.09` | Minus tysiąc pięćset. | Antek | 17 | licealista, liczy aurę | 21 |
| `rozmowa.249.10` | Ale się uśmiechnęła. | Miłosz | 16 | licealista, potknął się | 20 |
| `rozmowa.249.11` | Uśmiechnęła się czy się śmiała? | Dawid | 16 | licealista | 31 |
| `rozmowa.249.12` | A jaka jest różnica? | Miłosz | 16 | licealista, potknął się | 20 |
| `rozmowa.249.13` | Jakieś dwa tysiące. | Antek | 17 | licealista, liczy aurę | 19 |
| `rozmowa.249.14` | Da się to odrobić do piątku? | Miłosz | 16 | licealista, potknął się | 28 |
| `rozmowa.249.15` | Jakbyś uratował psa. | Dawid | 16 | licealista | 20 |
| `rozmowa.249.16` | Skąd ja wezmę psa? | Miłosz | 16 | licealista, potknął się | 18 |
| `rozmowa.249.17` | Moja babcia ma. Ale gryzie. | Antek | 17 | licealista, liczy aurę | 27 |
| `rozmowa.249.18` | Dobra, ile lat ma ten pies? | Miłosz | 16 | licealista, potknął się | 27 |
| `rozmowa.250.01` | To jeszcze raz. „Spływka” to jest… | Dziadek | 74 | uczy się slangu | 34 |
| `rozmowa.250.02` | No że ktoś mówi, żeby spadać. Że cię zlewa. „Weź spływaj”, takie coś. | Julka | 17 | wnuczka | 69 |
| `rozmowa.250.03` | A „tuff”? | Dziadek | 74 | uczy się slangu | 9 |
| `rozmowa.250.04` | Że mocne. Że robi wrażenie. | Julka | 17 | wnuczka | 27 |
| `rozmowa.250.05` | Przez jedno „f”? | Dziadek | 74 | uczy się slangu | 16 |
| `rozmowa.250.06` | Przez dwa. | Julka | 17 | wnuczka | 10 |
| `rozmowa.250.07` | Czyli jak pan Zenek ma nową czapkę… | Dziadek | 74 | uczy się slangu | 35 |
| `rozmowa.250.08` | Dziadek, nie. | Julka | 17 | wnuczka | 13 |
| `rozmowa.250.09` | Panie Zenku! Czapka tuff! | Dziadek | 74 | uczy się slangu | 25 |
| `rozmowa.250.10` | Słucham? | Sąsiad | 65 | sąsiad w nowej czapce | 8 |
| `rozmowa.250.11` | Tuff! Przez dwa „f”! | Dziadek | 74 | uczy się slangu | 20 |
| `rozmowa.250.12` | …Dziękuję, żona kupiła. | Sąsiad | 65 | sąsiad w nowej czapce | 23 |
| `rozmowa.250.13` | Boże. | Julka | 17 | wnuczka | 5 |
| `rozmowa.250.14` | Zadowolony poszedł. A jakby się nie ukłonił, to co mówię? | Dziadek | 74 | uczy się slangu | 57 |
| `rozmowa.250.15` | Nic nie mówisz. | Julka | 17 | wnuczka | 15 |
| `rozmowa.250.16` | Spływka. | Dziadek | 74 | uczy się slangu | 8 |
| `rozmowa.250.17` | Ja cię już więcej nie uczę. | Julka | 17 | wnuczka | 27 |
| `rozmowa.251.01` | Zobacz, co ciocia Jola przysłała. Jaki kochany. | Mama | 55 | mama, dostaje pieski od cioci | 47 |
| `rozmowa.251.02` | Mamo, on ma pięć łap. | Karolina | 29 | dorosła córka | 21 |
| `rozmowa.251.03` | Gdzie pięć? | Mama | 55 | mama, dostaje pieski od cioci | 11 |
| `rozmowa.251.04` | No policz. | Karolina | 29 | dorosła córka | 10 |
| `rozmowa.251.05` | Jedna, dwie, trzy, cztery… A to ogon. | Mama | 55 | mama, dostaje pieski od cioci | 37 |
| `rozmowa.251.06` | Ogon jest z tyłu. Z palcami? | Karolina | 29 | dorosła córka | 28 |
| `rozmowa.251.07` | Może taka rasa. | Mama | 55 | mama, dostaje pieski od cioci | 15 |
| `rozmowa.251.08` | To zrobił komputer. I ten domek, i te schody donikąd też. | Karolina | 29 | dorosła córka | 57 |
| `rozmowa.251.09` | A wszyscy napisali „piękny”. Wujek serduszko dał. | Mama | 55 | mama, dostaje pieski od cioci | 49 |
| `rozmowa.251.10` | A ty co napisałaś? | Karolina | 29 | dorosła córka | 18 |
| `rozmowa.251.11` | „Piękny”. | Mama | 55 | mama, dostaje pieski od cioci | 9 |
| `rozmowa.251.12` | No to napisz, że to nieprawdziwe. | Karolina | 29 | dorosła córka | 33 |
| `rozmowa.251.13` | Nie będę cioci przykrości robić. Ona się od maja nie odzywała, a teraz codziennie pieska przysyła. | Mama | 55 | mama, dostaje pieski od cioci | 98 |
| `rozmowa.251.14` | …Codziennie? | Karolina | 29 | dorosła córka | 12 |
| `rozmowa.251.15` | O siódmej rano. To ja wiem, że wstała. | Mama | 55 | mama, dostaje pieski od cioci | 38 |
| `rozmowa.251.16` | Dobra. Napisz „piękny”. | Karolina | 29 | dorosła córka | 23 |
| `rozmowa.252.01` | Widzieliście tego karnego wczoraj? | Eryk | 24 | współlokator | 34 |
| `rozmowa.252.02` | Płakał. | Bolek | 22 | nie zapłacił czynszu | 7 |
| `rozmowa.252.03` | No, trzy metry nad bramką. | Eryk | 24 | współlokator | 26 |
| `rozmowa.252.04` | A mój szef znowu pisał o dwudziestej drugiej. | Jacek | 23 | pyta o czynsz | 45 |
| `rozmowa.252.05` | Płakał, jak pisał. | Bolek | 22 | nie zapłacił czynszu | 18 |
| `rozmowa.252.06` | Dobra. Bolek, zapłaciłeś czynsz? | Jacek | 23 | pyta o czynsz | 32 |
| `rozmowa.252.07` | …Płakał. | Bolek | 22 | nie zapłacił czynszu | 8 |
| `rozmowa.252.08` | Kto płakał? | Eryk | 24 | współlokator | 11 |
| `rozmowa.252.09` | Bolek. Zapłaciłeś? | Jacek | 23 | pyta o czynsz | 18 |
| `rozmowa.252.10` | Płakał, jak przelewał. | Bolek | 22 | nie zapłacił czynszu | 22 |
| `rozmowa.252.11` | Czyli przelałeś? | Jacek | 23 | pyta o czynsz | 16 |
| `rozmowa.252.12` | No… prawie płakał. | Bolek | 22 | nie zapłacił czynszu | 18 |
| `rozmowa.252.13` | Stary, dziś jest piętnasty. | Eryk | 24 | współlokator | 27 |
| `rozmowa.252.14` | To już piętnasty? | Bolek | 22 | nie zapłacił czynszu | 17 |
| `rozmowa.252.15` | Pani Krysia dzwoniła dwa razy. | Jacek | 23 | pyta o czynsz | 30 |
| `rozmowa.252.16` | I co mówiła? | Bolek | 22 | nie zapłacił czynszu | 12 |
| `rozmowa.252.17` | No jak myślisz? Płakała. | Eryk | 24 | współlokator | 24 |
| `rozmowa.253.01` | Co ty tak gadasz? | Tymek | 18 | kolega z przystanku | 17 |
| `rozmowa.253.02` | Hak? | Alan | 18 | żuje gumę na szczękę | 4 |
| `rozmowa.253.03` | No jakbyś od dentysty wracał. | Tymek | 18 | kolega z przystanku | 29 |
| `rozmowa.253.04` | Huję. | Alan | 18 | żuje gumę na szczękę | 5 |
| `rozmowa.253.04.czysta` | Hu-mę. | Alan | 18 | żuje gumę na szczękę | 6 |
| `rozmowa.253.05` | Co?! | Tymek | 18 | kolega z przystanku | 4 |
| `rozmowa.253.06` | Żu-ję. Gumę. Taką twardą, na szczękę. | Alan | 18 | żuje gumę na szczękę | 37 |
| `rozmowa.253.07` | Po co na szczękę? | Tymek | 18 | kolega z przystanku | 17 |
| `rozmowa.253.08` | Żeby była. Dwie godziny dziennie. Zobacz z boku. | Alan | 18 | żuje gumę na szczękę | 48 |
| `rozmowa.253.09` | Z którego? | Tymek | 18 | kolega z przystanku | 10 |
| `rozmowa.253.10` | Z lewego, bo prawy mnie boli. | Alan | 18 | żuje gumę na szczękę | 29 |
| `rozmowa.253.11` | Widzę ucho. | Tymek | 18 | kolega z przystanku | 11 |
| `rozmowa.253.12` | Za miesiąc będzie widać. | Alan | 18 | żuje gumę na szczękę | 24 |
| `rozmowa.253.13` | Od miesiąca to robisz. | Tymek | 18 | kolega z przystanku | 22 |
| `rozmowa.253.14` | Bo trzeba dwa. …Ała. | Alan | 18 | żuje gumę na szczękę | 20 |
| `rozmowa.253.15` | A przeżuć coś normalnego możesz? Bo idziemy na kebab. | Tymek | 18 | kolega z przystanku | 53 |
| `rozmowa.253.16` | …Mogę zupę. | Alan | 18 | żuje gumę na szczękę | 11 |
| `rozmowa.254.01` | Ile dostałeś z matematyki? | Dziadek | 70 | dziadek | 26 |
| `rozmowa.254.02` | Sześć siedem. | Wnuk | 10 | wnuk | 13 |
| `rozmowa.254.03` | Jak to, dwie oceny? | Dziadek | 70 | dziadek | 19 |
| `rozmowa.254.04` | Sześć seeeven! | Wnuk | 10 | wnuk | 14 |
| `rozmowa.254.05` | A o której mama przyjdzie? | Dziadek | 70 | dziadek | 26 |
| `rozmowa.254.06` | Sześć siedem. | Wnuk | 10 | wnuk | 13 |
| `rozmowa.254.07` | No tak. Sześćdziesiąt siedem to jest za dużo, ja się z tobą zgadzam. | Dziadek | 70 | dziadek | 68 |
| `rozmowa.254.08` | Co? | Wnuk | 10 | wnuk | 3 |
| `rozmowa.254.09` | Na emeryturę. Człowiek ma sześćdziesiąt pięć i już go plecy bolą, a oni chcieli sześćdziesiąt siedem. | Dziadek | 70 | dziadek | 101 |
| `rozmowa.254.10` | Dziadek, to nic nie znaczy. To się tylko mówi. | Wnuk | 10 | wnuk | 46 |
| `rozmowa.254.11` | No, oni też tylko mówili. | Dziadek | 70 | dziadek | 25 |
| `rozmowa.254.12` | I robi się tak rękami. | Wnuk | 10 | wnuk | 22 |
| `rozmowa.254.13` | Tak? | Dziadek | 70 | dziadek | 4 |
| `rozmowa.254.14` | O! Tak! | Wnuk | 10 | wnuk | 7 |
| `rozmowa.254.15` | Sześć siedem. …Faktycznie, w ramionach dobrze robi. | Dziadek | 70 | dziadek | 51 |
| `rozmowa.255.01` | Asia. Asia, ona to zobaczyła. | Natalia | 26 | szefowa widziała jej relację | 29 |
| `rozmowa.255.02` | Kto? | Asia | 28 | koleżanka z pracy | 4 |
| `rozmowa.255.03` | Beata. Szefowa. Tę relację z wczoraj. | Natalia | 26 | szefowa widziała jej relację | 37 |
| `rozmowa.255.04` | Ale to miało być dla bliskich znajomych. | Asia | 28 | koleżanka z pracy | 40 |
| `rozmowa.255.05` | No było! Ona tam jest! Dodałam ją na wigilii, jak śpiewałyśmy. | Natalia | 26 | szefowa widziała jej relację | 62 |
| `rozmowa.255.06` | A co tam było? | Asia | 28 | koleżanka z pracy | 14 |
| `rozmowa.255.07` | „Jeszcze jedno zebranie i wyjdę przez okno”. I zdjęcie okna. | Natalia | 26 | szefowa widziała jej relację | 60 |
| `rozmowa.255.08` | Jej okna? | Asia | 28 | koleżanka z pracy | 9 |
| `rozmowa.255.09` | Jej. I dała serduszko. | Natalia | 26 | szefowa widziała jej relację | 22 |
| `rozmowa.255.10` | To dobrze. | Asia | 28 | koleżanka z pracy | 10 |
| `rozmowa.255.11` | Czy dobrze? Czerwone. Normalnie daje kciuka. | Natalia | 26 | szefowa widziała jej relację | 44 |
| `rozmowa.255.12` | Może też ma dość. | Asia | 28 | koleżanka z pracy | 17 |
| `rozmowa.255.13` | …O nie. Zaprosiła mnie na zebranie. | Natalia | 26 | szefowa widziała jej relację | 35 |
| `rozmowa.255.14` | Kiedy? | Asia | 28 | koleżanka z pracy | 6 |
| `rozmowa.255.15` | Teraz. Temat: „Okno”. | Natalia | 26 | szefowa widziała jej relację | 21 |
| `rozmowa.255.16` | Okno czasowe, Natalia. Okienko w kalendarzu. | Asia | 28 | koleżanka z pracy | 44 |
| `rozmowa.255.17` | A jak nie? | Natalia | 26 | szefowa widziała jej relację | 10 |
| `rozmowa.256.01` | Słyszysz? Dwa tysiące szesnasty. Wtedy to ludzie żyli. | Kajtek | 17 | tęskni za 2016 | 54 |
| `rozmowa.256.02` | No. Nikt nie siedział w telefonach. | Borys | 17 | kolega | 35 |
| `rozmowa.256.03` | Lato było inne. Dłuższe jakieś. | Kajtek | 17 | tęskni za 2016 | 31 |
| `rozmowa.256.04` | Kajtek, ty miałeś siedem lat. | Siostra | 26 | starsza siostra Kajtka | 29 |
| `rozmowa.256.05` | I co z tego? | Kajtek | 17 | tęskni za 2016 | 12 |
| `rozmowa.256.06` | Dłuższe było, bo o dziewiętnastej szedłeś spać. | Siostra | 26 | starsza siostra Kajtka | 47 |
| `rozmowa.256.07` | Ale klimat był. | Borys | 17 | kolega | 15 |
| `rozmowa.256.08` | Płakałeś całe lato, bo ci pies zjadł dmuchanego krokodyla. | Siostra | 26 | starsza siostra Kajtka | 58 |
| `rozmowa.256.09` | …Zielonego. | Kajtek | 17 | tęskni za 2016 | 11 |
| `rozmowa.256.10` | No. | Siostra | 26 | starsza siostra Kajtka | 3 |
| `rozmowa.256.11` | To był super krokodyl. | Kajtek | 17 | tęskni za 2016 | 22 |
| `rozmowa.256.12` | Widzisz? A teraz co masz? | Borys | 17 | kolega | 25 |
| `rozmowa.256.13` | Maturę. | Kajtek | 17 | tęskni za 2016 | 7 |
| `rozmowa.256.14` | Ja w dwa tysiące szesnastym miałam maturę. I mówiłam, że w dwa tysiące szóstym to było. | Siostra | 26 | starsza siostra Kajtka | 87 |
| `rozmowa.256.15` | A co było w dwa tysiące szóstym? | Kajtek | 17 | tęskni za 2016 | 32 |
| `rozmowa.256.16` | Ja miałam dziewięć lat. | Siostra | 26 | starsza siostra Kajtka | 23 |
| `rozmowa.257.01` | Nikt nie je! Czekajcie, muszę z góry. | Roksana | 21 | filmuje jedzenie | 37 |
| `rozmowa.257.02` | Stygnie. | Paweł | 22 | zjadł frytkę | 8 |
| `rozmowa.257.03` | Dziesięć sekund. Weź rękę. | Roksana | 21 | filmuje jedzenie | 26 |
| `rozmowa.257.04` | Moją? | Ania | 22 | głodna | 5 |
| `rozmowa.257.05` | Pawła. Cień robi. | Roksana | 21 | filmuje jedzenie | 17 |
| `rozmowa.257.06` | A burger ma być z przodu? | Maks | 21 | trzyma widelec | 25 |
| `rozmowa.257.07` | Z lewej. I obróć go serem do mnie. | Roksana | 21 | filmuje jedzenie | 34 |
| `rozmowa.257.08` | Od pięciu minut go obracamy. | Ania | 22 | głodna | 28 |
| `rozmowa.257.09` | Dobra, nagrywam. Nikt się nie rusza… Kto wziął frytkę? | Roksana | 21 | filmuje jedzenie | 54 |
| `rozmowa.257.10` | Nikt. | Maks | 21 | trzyma widelec | 5 |
| `rozmowa.257.11` | Tu było sześć i układały się w wachlarz! | Roksana | 21 | filmuje jedzenie | 40 |
| `rozmowa.257.12` | …Zimna była. | Paweł | 22 | zjadł frytkę | 12 |
| `rozmowa.257.13` | Paweł, no. | Ania | 22 | głodna | 10 |
| `rozmowa.257.14` | Ale już przeżułem, mogę obrócić się serem. | Paweł | 22 | zjadł frytkę | 42 |
| `rozmowa.257.15` | Jeszcze raz. Od początku. Maks, odłóż ten widelec. | Roksana | 21 | filmuje jedzenie | 50 |
| `rozmowa.257.16` | Ja tylko trzymam. | Maks | 21 | trzyma widelec | 17 |
| `rozmowa.258.01` | Siema, siema, witam wszystkich, jesteśmy na żywo z centrum Warszawy! Jest nas… sześcioro! Leci to dzisiaj, leci. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 112 |
| `rozmowa.258.02` | Co tam widać? Tu jest metro, tu jest pan z kwiatami, tu ktoś na desce… O, dobra, pisze „mama Fabianka”: „Załóż kurtkę”. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 119 |
| `rozmowa.258.03` | Mamo, mówiłem ci, żebyś zmieniła nick. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 38 |
| `rozmowa.258.04` | Dobra, robimy tak. Jak wpadnie dziesięć osób, to zagadam do kogoś obcego. Ile jest? Pięć. Ktoś wyszedł. Kto wyszedł? | Fabian | 19 | streamer, chodzi z telefonem na kiju | 116 |
| `rozmowa.258.05` | „Kuba z Bemowa”: „Pokaż Pałac”. Proszę bardzo, Kuba, Pałac. Stoi. Nic się nie zmieniło. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 87 |
| `rozmowa.258.06` | Dobra, idę zagadać. Przepraszam! Dzień dobry, jest pan na żywo, co pan powie widzom? | Fabian | 19 | streamer, chodzi z telefonem na kiju | 84 |
| `rozmowa.258.07` | Ale jakim widzom? | Przechodzień | 55 | przechodzień z Mławy | 17 |
| `rozmowa.258.08` | Pięciorgu. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 10 |
| `rozmowa.258.09` | …A to dzień dobry. Pozdrawiam Mławę. | Przechodzień | 55 | przechodzień z Mławy | 36 |
| `rozmowa.258.10` | Pozdrawiamy Mławę! O, patrz pan, ktoś pisze: „Ja jestem z Mławy”! | Fabian | 19 | streamer, chodzi z telefonem na kiju | 65 |
| `rozmowa.258.11` | Kto? | Przechodzień | 55 | przechodzień z Mławy | 4 |
| `rozmowa.258.12` | „Zdzichu sześćdziesiąt cztery”. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 31 |
| `rozmowa.258.13` | Zdzichu?! Zdzichu, co ty robisz w internecie? | Przechodzień | 55 | przechodzień z Mławy | 45 |
| `rozmowa.258.14` | Pisze: „Siedzę”. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 16 |
| `rozmowa.258.15` | Oddaj mi wiertarkę! | Przechodzień | 55 | przechodzień z Mławy | 19 |
| `rozmowa.258.16` | Zdzichu pisze… Zdzichu wyszedł. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 31 |
| `rozmowa.258.17` | No oczywiście, że wyszedł. | Przechodzień | 55 | przechodzień z Mławy | 26 |
| `rozmowa.258.18` | Dobra, zostało nas czworo. Mama pisze: „Kto to jest ten pan, porządny?”. Porządny, mamo. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 88 |
| `rozmowa.258.19` | Niech pan mamie powie, że zimno jest. Kurtkę by pan założył. | Przechodzień | 55 | przechodzień z Mławy | 60 |
| `rozmowa.258.20` | …Mamo, widzę, że wysyłasz serduszka. To kosztuje. Mamo, nie wysyłaj. | Fabian | 19 | streamer, chodzi z telefonem na kiju | 68 |
| `rozmowa.258.21` | Dobra, kochani, bateria trzy procent. Dzięki, że byliście, wszyscy cztero… trzej. Kuba, mama i… „Beata z pracy”. Beata, a ty nie masz zebrania? | Fabian | 19 | streamer, chodzi z telefonem na kiju | 143 |
| `rozmowa.259.01` | Dobra, zapytałam. | Kasia | 25 | pyta bota o radę | 17 |
| `rozmowa.259.02` | Ja też zapytałem. | Łukasz | 27 | pyta tego samego bota | 17 |
| `rozmowa.259.03` | „Masz pełne prawo czuć się zraniona. To on powinien był zadzwonić”. | Kasia | 25 | pyta bota o radę | 67 |
| `rozmowa.259.04` | A mnie pisze: „Twoja frustracja jest całkowicie zrozumiała. Ona mogła zadzwonić pierwsza”. | Łukasz | 27 | pyta tego samego bota | 90 |
| `rozmowa.259.05` | To ten sam? | Kasia | 25 | pyta bota o radę | 11 |
| `rozmowa.259.06` | Ten sam. A co mu napisałaś? | Łukasz | 27 | pyta tego samego bota | 27 |
| `rozmowa.259.07` | Prawdę. | Kasia | 25 | pyta bota o radę | 7 |
| `rozmowa.259.08` | Całą? | Łukasz | 27 | pyta tego samego bota | 5 |
| `rozmowa.259.09` | Najważniejsze. A ty? | Kasia | 25 | pyta bota o radę | 20 |
| `rozmowa.259.10` | Że miałem rozładowany telefon. | Łukasz | 27 | pyta tego samego bota | 30 |
| `rozmowa.259.11` | Nie miałeś. | Kasia | 25 | pyta bota o radę | 11 |
| `rozmowa.259.12` | Miałem jedenaście procent! | Łukasz | 27 | pyta tego samego bota | 26 |
| `rozmowa.259.13` | To napisz mu, że jedenaście. | Kasia | 25 | pyta bota o radę | 28 |
| `rozmowa.259.14` | …„Dziękuję za doprecyzowanie. To rzeczywiście zmienia sytuację”. | Łukasz | 27 | pyta tego samego bota | 64 |
| `rozmowa.259.15` | Ha! | Kasia | 25 | pyta bota o radę | 3 |
| `rozmowa.259.16` | „Może spróbujcie porozmawiać ze sobą?” | Łukasz | 27 | pyta tego samego bota | 38 |
| `rozmowa.259.17` | No i widzisz. Mądry jest. | Kasia | 25 | pyta bota o radę | 25 |
| `rozmowa.260.01` | Powiększ. | Weronika | 24 | prowadzi śledztwo | 9 |
| `rozmowa.260.02` | Bardziej się nie da, są już same kwadraty. | Daria | 25 | poznaje zegarek | 42 |
| `rozmowa.260.03` | Kawa, obrus i ręka. I podpis: „Niedziela”. | Magda | 23 | znalazła łyżeczkę | 42 |
| `rozmowa.260.04` | Męska. | Weronika | 24 | prowadzi śledztwo | 6 |
| `rozmowa.260.05` | No raczej, włosy ma. | Magda | 23 | znalazła łyżeczkę | 20 |
| `rozmowa.260.06` | A zegarek? Ja znam ten zegarek. | Daria | 25 | poznaje zegarek | 31 |
| `rozmowa.260.07` | Skąd? | Weronika | 24 | prowadzi śledztwo | 5 |
| `rozmowa.260.08` | Nie wiem. Skądś. | Daria | 25 | poznaje zegarek | 16 |
| `rozmowa.260.09` | Czekajcie, łyżeczka! W łyżeczce się odbija! | Magda | 23 | znalazła łyżeczkę | 43 |
| `rozmowa.260.10` | Obróć. Jeszcze. …To jest łysy facet? | Weronika | 24 | prowadzi śledztwo | 36 |
| `rozmowa.260.11` | Łyżeczka tak robi, wszyscy są łysi. | Magda | 23 | znalazła łyżeczkę | 35 |
| `rozmowa.260.12` | O kurwa. | Daria | 25 | poznaje zegarek | 8 |
| `rozmowa.260.12.czysta` | O nie. | Daria | 25 | poznaje zegarek | 6 |
| `rozmowa.260.13` | Co? | Weronika | 24 | prowadzi śledztwo | 3 |
| `rozmowa.260.14` | To jest zegarek mojego brata. | Daria | 25 | poznaje zegarek | 29 |
| `rozmowa.260.15` | Którego? | Magda | 23 | znalazła łyżeczkę | 8 |
| `rozmowa.260.16` | Ja mam jednego! | Daria | 25 | poznaje zegarek | 15 |
| `rozmowa.260.17` | On mówił, że w niedzielę był na rybach. | Weronika | 24 | prowadzi śledztwo | 39 |
| `rozmowa.260.18` | Z obrusem? | Daria | 25 | poznaje zegarek | 10 |
| `rozmowa.261.01` | Gdzie ty jedziesz? | Hubert | 22 | kolega przy stojaku | 18 |
| `rozmowa.261.02` | Do Gdańska. | Wojtek | 24 | jedzie miejskim rowerem do Gdańska | 11 |
| `rozmowa.261.03` | Na tym? | Hubert | 22 | kolega przy stojaku | 7 |
| `rozmowa.261.04` | Chłopaki z „Trudnogangi” dojechali. | Wojtek | 24 | jedzie miejskim rowerem do Gdańska | 35 |
| `rozmowa.261.05` | Oni trenowali. I mieli inne rowery. I samochód z jedzeniem. | Hubert | 22 | kolega przy stojaku | 59 |
| `rozmowa.261.06` | Mam banana. | Wojtek | 24 | jedzie miejskim rowerem do Gdańska | 11 |
| `rozmowa.261.07` | Tam jest trzysta pięćdziesiąt kilometrów. | Hubert | 22 | kolega przy stojaku | 41 |
| `rozmowa.261.08` | Głowa ciągnie, nie nogi. | Wojtek | 24 | jedzie miejskim rowerem do Gdańska | 24 |
| `rozmowa.261.09` | A wiesz, że po dwudziestu minutach nalicza? | Hubert | 22 | kolega przy stojaku | 43 |
| `rozmowa.261.10` | Co nalicza? | Wojtek | 24 | jedzie miejskim rowerem do Gdańska | 11 |
| `rozmowa.261.11` | No opłatę. Dwadzieścia masz za darmo. | Hubert | 22 | kolega przy stojaku | 37 |
| `rozmowa.261.12` | …To dokąd dojadę w dwadzieścia minut? | Wojtek | 24 | jedzie miejskim rowerem do Gdańska | 37 |
| `rozmowa.261.13` | Na Żoliborz. | Hubert | 22 | kolega przy stojaku | 12 |
| `rozmowa.261.14` | A tam jest stojak? | Wojtek | 24 | jedzie miejskim rowerem do Gdańska | 18 |
| `rozmowa.261.15` | Jest. | Hubert | 22 | kolega przy stojaku | 5 |
| `rozmowa.261.16` | Dobra. To etapami. | Wojtek | 24 | jedzie miejskim rowerem do Gdańska | 18 |
| `rozmowa.262.01` | Ja ci mówię, cisza w głowie. Od rana nic nie sprawdzam. | Paulina | 22 | znika z internetu | 55 |
| `rozmowa.262.02` | Właśnie sprawdziłaś. | Marlena | 21 | koleżanka | 20 |
| `rozmowa.262.03` | Godzinę. | Paulina | 22 | znika z internetu | 8 |
| `rozmowa.262.04` | Masz zegarek. | Marlena | 21 | koleżanka | 13 |
| `rozmowa.262.05` | Ale nie wiem, czy ludzie widzieli, że mnie nie ma. | Paulina | 22 | znika z internetu | 50 |
| `rozmowa.262.06` | Napisałaś to w czterech relacjach. | Marlena | 21 | koleżanka | 34 |
| `rozmowa.262.07` | Bo pierwsza była ciemna. | Paulina | 22 | znika z internetu | 24 |
| `rozmowa.262.08` | I ile osób zareagowało? | Marlena | 21 | koleżanka | 23 |
| `rozmowa.262.09` | Trzydzieści dwie. …Teraz trzydzieści trzy. | Paulina | 22 | znika z internetu | 42 |
| `rozmowa.262.10` | Paulina. | Marlena | 21 | koleżanka | 8 |
| `rozmowa.262.11` | Mój były obejrzał. I nic nie napisał. | Paulina | 22 | znika z internetu | 37 |
| `rozmowa.262.12` | Bo cię nie ma. | Marlena | 21 | koleżanka | 14 |
| `rozmowa.262.13` | No ale mógłby napisać, że szkoda. | Paulina | 22 | znika z internetu | 33 |
| `rozmowa.262.14` | Daj ten telefon. Do torby. | Marlena | 21 | koleżanka | 26 |
| `rozmowa.262.15` | Dobra. Weź. …A jak zadzwoni, że ktoś skomentował, to mi tylko powiedz kto. | Paulina | 22 | znika z internetu | 74 |
| `rozmowa.263.01` | Powiedz mi szczerze. Mogę jeszcze nosić rurki? | Monika | 30 | nosi rurki | 46 |
| `rozmowa.263.02` | Siadaj. | Tosia | 17 | młodsza siostra | 7 |
| `rozmowa.263.03` | Nie ma gdzie. | Monika | 30 | nosi rurki | 13 |
| `rozmowa.263.04` | To się oprzyj. Monika, rurki umarły. | Tosia | 17 | młodsza siostra | 36 |
| `rozmowa.263.05` | Kiedy? | Monika | 30 | nosi rurki | 6 |
| `rozmowa.263.06` | Już jakiś czas temu. Nie chcieliśmy ci mówić. | Tosia | 17 | młodsza siostra | 45 |
| `rozmowa.263.07` | Kto nie chciał? | Monika | 30 | nosi rurki | 15 |
| `rozmowa.263.08` | Ja i mama. | Tosia | 17 | młodsza siostra | 10 |
| `rozmowa.263.09` | Mama wiedziała?! | Monika | 30 | nosi rurki | 16 |
| `rozmowa.263.10` | Mama nosi szerokie od wiosny. | Tosia | 17 | młodsza siostra | 29 |
| `rozmowa.263.11` | Mam sześć par. | Monika | 30 | nosi rurki | 14 |
| `rozmowa.263.12` | Wiem. To trzeba stopniowo. Najpierw proste. Potem zobaczymy. | Tosia | 17 | młodsza siostra | 60 |
| `rozmowa.263.13` | A na działkę? | Monika | 30 | nosi rurki | 13 |
| `rozmowa.263.14` | Na działkę możesz. | Tosia | 17 | młodsza siostra | 18 |
| `rozmowa.263.15` | A za dziesięć lat wrócą? | Monika | 30 | nosi rurki | 24 |
| `rozmowa.263.16` | Za dziesięć lat będziesz miała czterdzieści jeden. | Tosia | 17 | młodsza siostra | 50 |
| `rozmowa.263.17` | …To pytanie było o spodnie. | Monika | 30 | nosi rurki | 27 |
| `rozmowa.264.01` | Ile to kosztuje? | Igor | 16 | psiknął za dużo | 16 |
| `rozmowa.264.02` | Cała butelka tysiąc dwieście. | Kacper | 16 | ma próbkę perfum | 29 |
| `rozmowa.264.03` | Złotych?! | Igor | 16 | psiknął za dużo | 9 |
| `rozmowa.264.04` | Dlatego mam próbkę. Dwa mililitry. Czterdzieści pięć. | Kacper | 16 | ma próbkę perfum | 53 |
| `rozmowa.264.05` | To ile tu jest? | Igor | 16 | psiknął za dużo | 15 |
| `rozmowa.264.06` | Dwa psiknięcia. Jedno na wesele kuzynki, drugie na poprawiny. | Kacper | 16 | ma próbkę perfum | 61 |
| `rozmowa.264.07` | Daj powąchać. | Igor | 16 | psiknął za dużo | 13 |
| `rozmowa.264.08` | Z korka. | Kacper | 16 | ma próbkę perfum | 8 |
| `rozmowa.264.09` | Z korka nic nie czuć. Daj, tylko trochę, na nadgars… | Igor | 16 | psiknął za dużo | 52 |
| `rozmowa.264.10` | Ej! Ej, ej, ej! | Kacper | 16 | ma próbkę perfum | 15 |
| `rozmowa.264.11` | O kurde. To tak samo leci. | Igor | 16 | psiknął za dużo | 26 |
| `rozmowa.264.12` | Ile zostało? | Kacper | 16 | ma próbkę perfum | 12 |
| `rozmowa.264.13` | …Zapach. | Igor | 16 | psiknął za dużo | 8 |
| `rozmowa.264.14` | No nie, Igor! Dwadzieścia dwa pięćdziesiąt! | Kacper | 16 | ma próbkę perfum | 43 |
| `rozmowa.264.15` | Ale pachnę. | Igor | 16 | psiknął za dużo | 11 |
| `rozmowa.264.16` | Kiedy masz czas w sobotę? | Kacper | 16 | ma próbkę perfum | 25 |
| `rozmowa.264.17` | Czemu? | Igor | 16 | psiknął za dużo | 6 |
| `rozmowa.264.18` | Idziesz ze mną na wesele. Będziesz stał blisko. | Kacper | 16 | ma próbkę perfum | 47 |
| `rozmowa.265.01` | Zobacz. To jest ona. | Emilka | 20 | tęskni za sprzedaną kurtką | 20 |
| `rozmowa.265.02` | Fajna. Taka jak ta twoja stara. | Sylwia | 22 | koleżanka | 31 |
| `rozmowa.265.03` | To jest ta moja stara. | Emilka | 20 | tęskni za sprzedaną kurtką | 22 |
| `rozmowa.265.04` | Przecież ją sprzedałaś. | Sylwia | 22 | koleżanka | 23 |
| `rozmowa.265.05` | Na „Wintydżu”, w październiku. Za sześćdziesiąt. | Emilka | 20 | tęskni za sprzedaną kurtką | 48 |
| `rozmowa.265.06` | I? | Sylwia | 22 | koleżanka | 2 |
| `rozmowa.265.07` | I tęsknię. A ona ją wystawiła. Za sto czterdzieści. | Emilka | 20 | tęskni za sprzedaną kurtką | 51 |
| `rozmowa.265.08` | Twoją?! | Sylwia | 22 | koleżanka | 7 |
| `rozmowa.265.09` | Napisała „perełka”. Ja napisałam „kurtka, stan dobry”. | Emilka | 20 | tęskni za sprzedaną kurtką | 54 |
| `rozmowa.265.10` | Nie kupuj tego. | Sylwia | 22 | koleżanka | 15 |
| `rozmowa.265.11` | Już dałam ofertę. Sto dwadzieścia. | Emilka | 20 | tęskni za sprzedaną kurtką | 34 |
| `rozmowa.265.12` | Za własną kurtkę? | Sylwia | 22 | koleżanka | 17 |
| `rozmowa.265.13` | Odrzuciła. | Emilka | 20 | tęskni za sprzedaną kurtką | 10 |
| `rozmowa.265.14` | To napisz jej, że jest twoja. | Sylwia | 22 | koleżanka | 29 |
| `rozmowa.265.15` | Napisałam. Odpisała, że to podnosi wartość. | Emilka | 20 | tęskni za sprzedaną kurtką | 43 |
| `rozmowa.265.16` | …Kup. Bo teraz to ja też ją chcę. | Sylwia | 22 | koleżanka | 33 |
| `rozmowa.266.01` | To o dwudziestej u mnie. Kto bierze chipsy? | Rysiek | 31 | gospodarz wieczoru | 43 |
| `rozmowa.266.02` | Ja. A kto w ogóle walczy? | Krzysiek | 36 | przynosi chipsy | 25 |
| `rozmowa.266.03` | W głównej ten influencer od samochodów kontra hydraulik z Radomia. | Rysiek | 31 | gospodarz wieczoru | 66 |
| `rozmowa.266.04` | Ja jestem za hydraulikiem. | Mirek | 34 | hydraulik ma mu robić łazienkę | 26 |
| `rozmowa.266.05` | Ja też. | Zenek | 30 | kolega | 7 |
| `rozmowa.266.06` | No to wszyscy za hydraulikiem? | Krzysiek | 36 | przynosi chipsy | 30 |
| `rozmowa.266.07` | A ty go w ogóle znasz, Mirek? | Rysiek | 31 | gospodarz wieczoru | 29 |
| `rozmowa.266.08` | No znam. W poniedziałek ma mi łazienkę robić. | Mirek | 34 | hydraulik ma mu robić łazienkę | 45 |
| `rozmowa.266.09` | Ten sam?! | Rysiek | 31 | gospodarz wieczoru | 9 |
| `rozmowa.266.10` | Ten sam. Dlatego ja bym wolał, żeby on rąk nie uszkodził. | Mirek | 34 | hydraulik ma mu robić łazienkę | 57 |
| `rozmowa.266.11` | To nogami będzie. | Zenek | 30 | kolega | 17 |
| `rozmowa.266.12` | A jak on potem klęknie przy wannie? | Mirek | 34 | hydraulik ma mu robić łazienkę | 35 |
| `rozmowa.266.13` | Zaliczkę dałeś? | Krzysiek | 36 | przynosi chipsy | 15 |
| `rozmowa.266.14` | Dwa tysiące. | Mirek | 34 | hydraulik ma mu robić łazienkę | 12 |
| `rozmowa.266.15` | …To chłopaki, dzisiaj kibicujemy na poważnie. | Rysiek | 31 | gospodarz wieczoru | 45 |
| `rozmowa.266.16` | Niech wygra w pierwszej minucie. Bez kopania po kolanach. | Mirek | 34 | hydraulik ma mu robić łazienkę | 57 |
| `rozmowa.267.01` | Za wysoko podrzuca. | Pan Stanisław | 66 | ekspert od czerwca | 19 |
| `rozmowa.267.02` | Kto? | Pan Edward | 62 | sceptyczny kolega | 4 |
| `rozmowa.267.03` | No ona, piłkę. Przy serwisie. | Pan Stanisław | 66 | ekspert od czerwca | 29 |
| `rozmowa.267.04` | A ja mówiłem, że to jest nadgarstek. | Pan Heniek | 58 | porzucił piłkę dla tenisa | 36 |
| `rozmowa.267.05` | Wy się na tenisie znacie? | Pan Edward | 62 | sceptyczny kolega | 25 |
| `rozmowa.267.06` | Od czerwca. | Pan Stanisław | 66 | ekspert od czerwca | 11 |
| `rozmowa.267.07` | Ja po tych Szwedach powiedziałem: koniec. Trzydzieści lat nerwów na piłkę mi wystarczy. | Pan Heniek | 58 | porzucił piłkę dla tenisa | 87 |
| `rozmowa.267.08` | I co, tenis spokojniejszy? | Pan Edward | 62 | sceptyczny kolega | 26 |
| `rozmowa.267.09` | Gdzie tam. Wczoraj szklankę zbiłem. | Pan Heniek | 58 | porzucił piłkę dla tenisa | 35 |
| `rozmowa.267.10` | Bo forhend trzeba prowadzić. O, tak. Z biodra. | Pan Stanisław | 66 | ekspert od czerwca | 46 |
| `rozmowa.267.11` | Uważaj, bo ci znowu strzeli. | Pan Edward | 62 | sceptyczny kolega | 28 |
| `rozmowa.267.12` | Już strzeliło. | Pan Stanisław | 66 | ekspert od czerwca | 14 |
| `rozmowa.267.13` | A graliście kiedyś? | Pan Heniek | 58 | porzucił piłkę dla tenisa | 19 |
| `rozmowa.267.14` | Ja? W życiu. | Pan Stanisław | 66 | ekspert od czerwca | 12 |
| `rozmowa.267.15` | Ja w ping-ponga. W wojsku. | Pan Edward | 62 | sceptyczny kolega | 26 |
| `rozmowa.267.16` | To ty jesteś trener. | Pan Heniek | 58 | porzucił piłkę dla tenisa | 20 |
| `rozmowa.268.01` | Ja nie wierzę. Ja po prostu nie wierzę. | Wiola | 23 | płacze po rozstaniu pary z programu | 39 |
| `rozmowa.268.02` | Ale co, Artur zadzwonił? | Renata | 25 | koleżanka | 24 |
| `rozmowa.268.03` | Jaki Artur? Oni się rozstali! | Wiola | 23 | płacze po rozstaniu pary z programu | 29 |
| `rozmowa.268.04` | Kto? | Renata | 25 | koleżanka | 4 |
| `rozmowa.268.05` | No oni! Z programu! Z tej willi! | Wiola | 23 | płacze po rozstaniu pary z programu | 32 |
| `rozmowa.268.06` | A. Ci z basenu. | Renata | 25 | koleżanka | 15 |
| `rozmowa.268.07` | Trzy miesiące byli razem. Oni byli idealni, Renata. | Wiola | 23 | płacze po rozstaniu pary z programu | 51 |
| `rozmowa.268.08` | Wiolka, ty się w zeszłym tygodniu z Arturem rozstałaś. Po czterech latach. | Renata | 25 | koleżanka | 74 |
| `rozmowa.268.09` | No wiem. | Wiola | 23 | płacze po rozstaniu pary z programu | 8 |
| `rozmowa.268.10` | I powiedziałaś „trudno” i zjadłaś pierogi. | Renata | 25 | koleżanka | 42 |
| `rozmowa.268.11` | Bo to było co innego. | Wiola | 23 | płacze po rozstaniu pary z programu | 21 |
| `rozmowa.268.12` | Co było innego? | Renata | 25 | koleżanka | 15 |
| `rozmowa.268.13` | Oni mieli szansę. | Wiola | 23 | płacze po rozstaniu pary z programu | 17 |
| `rozmowa.268.14` | No co? | Wiola | 23 | płacze po rozstaniu pary z programu | 6 |
| `rozmowa.268.15` | Chodź. Pierogi. | Renata | 25 | koleżanka | 15 |
| `rozmowa.268.16` | …Ruskie? | Wiola | 23 | płacze po rozstaniu pary z programu | 8 |
| `rozmowa.269.01` | Kredens zostaje, kot przyjeżdża w sobotę. Coś jeszcze? | Kuba | 25 | wprowadza się z dziewczyną | 54 |
| `rozmowa.269.02` | Nie. Aha, ja śpię od ściany. | Ola | 24 | śpi od ściany | 28 |
| `rozmowa.269.03` | Nie, ja śpię od ściany. | Kuba | 25 | wprowadza się z dziewczyną | 23 |
| `rozmowa.269.04` | Ja zawsze śpię od ściany. | Ola | 24 | śpi od ściany | 25 |
| `rozmowa.269.05` | U mnie spałaś z brzegu. | Kuba | 25 | wprowadza się z dziewczyną | 23 |
| `rozmowa.269.06` | Bo to było u ciebie! Grzeczna byłam! | Ola | 24 | śpi od ściany | 36 |
| `rozmowa.269.07` | Przez dwa lata? | Kuba | 25 | wprowadza się z dziewczyną | 15 |
| `rozmowa.269.08` | Dwa lata źle spałam, Kuba. | Ola | 24 | śpi od ściany | 26 |
| `rozmowa.269.09` | …Czemu nie mówiłaś? | Kuba | 25 | wprowadza się z dziewczyną | 19 |
| `rozmowa.269.10` | No bo się dopiero poznawaliśmy. | Ola | 24 | śpi od ściany | 31 |
| `rozmowa.269.11` | To może odsuniemy łóżko od ściany? | Kuba | 25 | wprowadza się z dziewczyną | 34 |
| `rozmowa.269.12` | I kto wtedy śpi od ściany? | Ola | 24 | śpi od ściany | 26 |
| `rozmowa.269.13` | Nikt. | Kuba | 25 | wprowadza się z dziewczyną | 5 |
| `rozmowa.269.14` | To jest najgorszy pomysł, jaki słyszałam. | Ola | 24 | śpi od ściany | 41 |
| `rozmowa.269.15` | Postaw ten karton, bo ci ręce odpadną. | Kuba | 25 | wprowadza się z dziewczyną | 38 |
| `rozmowa.269.16` | Nie. Najpierw ustalimy. | Ola | 24 | śpi od ściany | 23 |
| `rozmowa.270.01` | Dobra, ósme. Ile? | Zuzka | 18 | maturzystka, wyszło jej sto osiem | 17 |
| `rozmowa.270.02` | Pierwiastek z trzech. | Mateusz | 18 | maturzysta, wyszedł mu pierwiastek | 21 |
| `rozmowa.270.03` | Mnie wyszło dwanaście. | Ignacy | 19 | maturzysta, liczy średnią | 22 |
| `rozmowa.270.04` | …Minus cztery. | Lidka | 18 | maturzystka, wyszło jej minus cztery | 14 |
| `rozmowa.270.05` | Jak minus cztery? Tam było pole! | Zuzka | 18 | maturzystka, wyszło jej sto osiem | 32 |
| `rozmowa.270.06` | No wiem, że pole. | Lidka | 18 | maturzystka, wyszło jej minus cztery | 17 |
| `rozmowa.270.07` | Pole działki. Minus cztery metry. | Mateusz | 18 | maturzysta, wyszedł mu pierwiastek | 33 |
| `rozmowa.270.08` | Może ktoś komuś jest winien. | Lidka | 18 | maturzystka, wyszło jej minus cztery | 28 |
| `rozmowa.270.09` | A tobie ile, Zuzka? | Ignacy | 19 | maturzysta, liczy średnią | 19 |
| `rozmowa.270.10` | Sto osiem. | Zuzka | 18 | maturzystka, wyszło jej sto osiem | 10 |
| `rozmowa.270.11` | To cztery osoby, cztery wyniki. | Mateusz | 18 | maturzysta, wyszedł mu pierwiastek | 31 |
| `rozmowa.270.12` | Średnia by wyszła… czekaj… | Ignacy | 19 | maturzysta, liczy średnią | 26 |
| `rozmowa.270.13` | Ignacy, ty nie licz. | Zuzka | 18 | maturzystka, wyszło jej sto osiem | 20 |
| `rozmowa.270.14` | A pan od matmy co mówił? | Lidka | 18 | maturzystka, wyszło jej minus cztery | 24 |
| `rozmowa.270.15` | Popatrzył na moją kartkę i zdjął okulary. | Mateusz | 18 | maturzysta, wyszedł mu pierwiastek | 41 |
| `rozmowa.270.16` | I co? | Zuzka | 18 | maturzystka, wyszło jej sto osiem | 5 |
| `rozmowa.270.17` | I nic. Długo patrzył przez okno. | Mateusz | 18 | maturzysta, wyszedł mu pierwiastek | 32 |
| `rozmowa.271.01` | Nie pytaj. | Agata | 20 | piąty raz oblała prawo jazdy | 10 |
| `rozmowa.271.02` | Nie pytam. | Bartek | 21 | czeka z kanapką | 10 |
| `rozmowa.271.03` | Piąty raz, kurwa. Piąty. | Agata | 20 | piąty raz oblała prawo jazdy | 24 |
| `rozmowa.271.03.czysta` | Piąty raz, rozumiesz? Piąty. | Agata | 20 | piąty raz oblała prawo jazdy | 28 |
| `rozmowa.271.04` | Na czym? | Bartek | 21 | czeka z kanapką | 8 |
| `rozmowa.271.05` | Na kopercie. Znowu. Wjechałam, stoję, piękna koperta. I mówię: „Dziękuję”. I ruszyłam. | Agata | 20 | piąty raz oblała prawo jazdy | 86 |
| `rozmowa.271.06` | Do przodu? | Bartek | 21 | czeka z kanapką | 10 |
| `rozmowa.271.07` | Do tyłu. | Agata | 20 | piąty raz oblała prawo jazdy | 8 |
| `rozmowa.271.08` | O. | Bartek | 21 | czeka z kanapką | 2 |
| `rozmowa.271.09` | Wiesz, co jest najgorsze? On już mi mówi po imieniu. | Agata | 20 | piąty raz oblała prawo jazdy | 52 |
| `rozmowa.271.10` | Egzaminator? | Bartek | 21 | czeka z kanapką | 12 |
| `rozmowa.271.11` | Pan Leszek. „O, pani Agatko, jak mama po operacji?” | Agata | 20 | piąty raz oblała prawo jazdy | 51 |
| `rozmowa.271.12` | To miłe. | Bartek | 21 | czeka z kanapką | 8 |
| `rozmowa.271.13` | Dostałam od niego kalendarzyk, Bartek. | Agata | 20 | piąty raz oblała prawo jazdy | 38 |
| `rozmowa.271.14` | I kiedy następny? | Bartek | 21 | czeka z kanapką | 17 |
| `rozmowa.271.15` | Siedemnastego. Pan Leszek mówi, że wtedy jest spokojniej. | Agata | 20 | piąty raz oblała prawo jazdy | 57 |
| `rozmowa.271.19` | …Tramwaj jest dobry. Po co mi w ogóle samochód. | Agata | 20 | piąty raz oblała prawo jazdy | 47 |
| `rozmowa.272.01` | Nie ruszaj się. | Kosma | 25 | zdejmuje brokat taśmą | 15 |
| `rozmowa.272.02` | Która jest? | Bibi | 23 | wraca z imprezy, pracuje w urzędzie | 11 |
| `rozmowa.272.03` | Szósta dziesięć. | Kosma | 25 | zdejmuje brokat taśmą | 16 |
| `rozmowa.272.04` | O siódmej trzydzieści mam okienko. | Bibi | 23 | wraca z imprezy, pracuje w urzędzie | 34 |
| `rozmowa.272.05` | Jakie okienko? | Kosma | 25 | zdejmuje brokat taśmą | 14 |
| `rozmowa.272.06` | Numer cztery. Dowody rejestracyjne. | Bibi | 23 | wraca z imprezy, pracuje w urzędzie | 35 |
| `rozmowa.272.07` | Ty w takim stanie idziesz do urzędu? | Kosma | 25 | zdejmuje brokat taśmą | 36 |
| `rozmowa.272.08` | Mam w torbie marynarkę. | Bibi | 23 | wraca z imprezy, pracuje w urzędzie | 23 |
| `rozmowa.272.09` | A na twarzy masz gwiazdę. | Kosma | 25 | zdejmuje brokat taśmą | 25 |
| `rozmowa.272.10` | Zdejmij. | Bibi | 23 | wraca z imprezy, pracuje w urzędzie | 8 |
| `rozmowa.272.11` | To nie schodzi. To jest chyba klej do paneli. | Kosma | 25 | zdejmuje brokat taśmą | 45 |
| `rozmowa.272.12` | Ała! Brew! | Bibi | 23 | wraca z imprezy, pracuje w urzędzie | 10 |
| `rozmowa.272.13` | Przepraszam. …Brew też błyszczy. | Kosma | 25 | zdejmuje brokat taśmą | 32 |
| `rozmowa.272.14` | Pani Danusia ostatnio powiedziała, że ładny rozświetlacz. | Bibi | 23 | wraca z imprezy, pracuje w urzędzie | 57 |
| `rozmowa.272.15` | To był brokat? | Kosma | 25 | zdejmuje brokat taśmą | 14 |
| `rozmowa.272.16` | To był brokat z marca. | Bibi | 23 | wraca z imprezy, pracuje w urzędzie | 22 |
| `rozmowa.273.01` | Ładna czcionka. | Marek | 21 | czyta tatuaż | 15 |
| `rozmowa.273.02` | Dzięki. | Kuba | 20 | ma świeży tatuaż | 7 |
| `rozmowa.273.03` | „Bądź sob”. | Marek | 21 | czyta tatuaż | 11 |
| `rozmowa.273.04` | …Co? | Kuba | 20 | ma świeży tatuaż | 4 |
| `rozmowa.273.05` | No tu jest napisane „Bądź sob”. | Marek | 21 | czyta tatuaż | 31 |
| `rozmowa.273.06` | Sobą. | Kuba | 20 | ma świeży tatuaż | 5 |
| `rozmowa.273.07` | Nie, „sob”. Zobacz. | Marek | 21 | czyta tatuaż | 19 |
| `rozmowa.273.08` | Może pod folią jest. | Kuba | 20 | ma świeży tatuaż | 20 |
| `rozmowa.273.09` | Folia jest przezroczysta, stary. | Marek | 21 | czyta tatuaż | 32 |
| `rozmowa.273.10` | O kurwa. O kurwa, Marek. Jak ja mogłem tego nie zobaczyć? | Kuba | 20 | ma świeży tatuaż | 57 |
| `rozmowa.273.10.czysta` | O nie. O nie, Marek. Jak ja mogłem tego nie zobaczyć? | Kuba | 20 | ma świeży tatuaż | 53 |
| `rozmowa.273.11` | Bo patrzyłeś do góry nogami. | Marek | 21 | czyta tatuaż | 28 |
| `rozmowa.273.12` | To niech dorobi „ą”. | Kuba | 20 | ma świeży tatuaż | 20 |
| `rozmowa.273.13` | Tu jest kość. Nie zmieści się. | Marek | 21 | czyta tatuaż | 30 |
| `rozmowa.273.14` | A jakby zostawić? Że to taki skrót? | Kuba | 20 | ma świeży tatuaż | 35 |
| `rozmowa.273.15` | Bądź sob. | Marek | 21 | czyta tatuaż | 9 |
| `rozmowa.273.16` | No. Kto ma wiedzieć, ten wie. | Kuba | 20 | ma świeży tatuaż | 29 |
| `rozmowa.273.17` | Mama wie? | Marek | 21 | czyta tatuaż | 9 |
| `rozmowa.273.18` | Mama myśli, że to „Bóg”. | Kuba | 20 | ma świeży tatuaż | 24 |
| `rozmowa.274.01` | Nagrywa się. Dawaj. | Młody | 17 | nagrywa skok | 19 |
| `rozmowa.274.02` | Ja? Ja po Rudym. | Dżej | 19 | czeka na Rudego | 16 |
| `rozmowa.274.03` | Ja patrzę na najazd. | Rudy | 21 | patrzy na najazd | 20 |
| `rozmowa.274.04` | Od czterdziestu minut patrzysz na najazd. | Młody | 17 | nagrywa skok | 41 |
| `rozmowa.274.05` | Bo tam jest kamyk. | Rudy | 21 | patrzy na najazd | 18 |
| `rozmowa.274.06` | Usunąłem ten kamyk. | Dżej | 19 | czeka na Rudego | 19 |
| `rozmowa.274.07` | To był inny. | Rudy | 21 | patrzy na najazd | 12 |
| `rozmowa.274.08` | Dobra, to kto? Bo mi się pamięć kończy. | Młody | 17 | nagrywa skok | 39 |
| `rozmowa.274.09` | Ty skacz, a ja potrzymam telefon. | Dżej | 19 | czeka na Rudego | 33 |
| `rozmowa.274.10` | Ja mam kostkę. | Młody | 17 | nagrywa skok | 14 |
| `rozmowa.274.11` | Od kiedy? | Rudy | 21 | patrzy na najazd | 9 |
| `rozmowa.274.12` | Od teraz. | Młody | 17 | nagrywa skok | 9 |
| `rozmowa.274.13` | Pani idzie. Czekamy, aż pani przejdzie. | Dżej | 19 | czeka na Rudego | 39 |
| `rozmowa.274.14` | Nigdzie nie idzie, siedzi. | Rudy | 21 | patrzy na najazd | 26 |
| `rozmowa.274.15` | Ale może wstać. | Dżej | 19 | czeka na Rudego | 15 |
| `rozmowa.274.16` | …Na trzy, dobra? Wszyscy naraz. Raz, dwa… | Młody | 17 | nagrywa skok | 41 |
| `rozmowa.274.17` | Głodny ktoś? | Rudy | 21 | patrzy na najazd | 12 |
| `rozmowa.274.18` | Kurde, no właśnie trochę tak. | Dżej | 19 | czeka na Rudego | 29 |
| `rozmowa.275.01` | Kolana. Ugnij kolana. | Iza | 20 | skaterka, uczy chłopaka | 21 |
| `rozmowa.275.02` | Są ugięte. | Tomek | 21 | pierwszy raz na desce | 10 |
| `rozmowa.275.03` | To są proste kolana, Tomek. | Iza | 20 | skaterka, uczy chłopaka | 27 |
| `rozmowa.275.04` | Takie mam. | Tomek | 21 | pierwszy raz na desce | 10 |
| `rozmowa.275.05` | Puszczam jedną rękę. | Iza | 20 | skaterka, uczy chłopaka | 20 |
| `rozmowa.275.06` | Nie, nie, nie… O. O, stoję! | Tomek | 21 | pierwszy raz na desce | 27 |
| `rozmowa.275.07` | Stoisz. A teraz lekko na tył… | Iza | 20 | skaterka, uczy chłopaka | 29 |
| `rozmowa.275.08` | Tak? | Tomek | 21 | pierwszy raz na desce | 4 |
| `rozmowa.275.09` | Lekko! Lekko powiedzia… Boże, żyjesz? | Iza | 20 | skaterka, uczy chłopaka | 37 |
| `rozmowa.275.10` | Żyję. To specjalnie było. | Tomek | 21 | pierwszy raz na desce | 25 |
| `rozmowa.275.11` | Bardzo ładnie upadłeś. Naprawdę. Na bok, jak trzeba. | Iza | 20 | skaterka, uczy chłopaka | 52 |
| `rozmowa.275.12` | Bo trenuję. | Tomek | 21 | pierwszy raz na desce | 11 |
| `rozmowa.275.13` | Boli? | Iza | 20 | skaterka, uczy chłopaka | 5 |
| `rozmowa.275.14` | Nie. | Tomek | 21 | pierwszy raz na desce | 4 |
| `rozmowa.275.15` | To czemu masz łzy? | Iza | 20 | skaterka, uczy chłopaka | 18 |
| `rozmowa.275.16` | Wiatr. …Ej, ale nie puszczaj tej drugiej. | Tomek | 21 | pierwszy raz na desce | 41 |
| `rozmowa.275.17` | Przecież siedzisz. | Iza | 20 | skaterka, uczy chłopaka | 18 |
| `rozmowa.275.18` | No to tym bardziej. | Tomek | 21 | pierwszy raz na desce | 19 |
| `rozmowa.276.01` | Dzień dobry, pierogi domowe, drugi talerz gra… Adrian? | Pieróg | 22 | Piotrek w stroju pieroga, rozdaje ulotki | 54 |
| `rozmowa.276.02` | …Kto to mówi? | Adrian | 23 | kolega z liceum | 13 |
| `rozmowa.276.03` | To ja. Piotrek. Z trzeciej ce. | Pieróg | 22 | Piotrek w stroju pieroga, rozdaje ulotki | 30 |
| `rozmowa.276.04` | Piotrek! No co ty! Co słychać? | Sławek | 23 | kolega z liceum | 30 |
| `rozmowa.276.05` | A wiesz, jakoś leci. A u was? | Pieróg | 22 | Piotrek w stroju pieroga, rozdaje ulotki | 29 |
| `rozmowa.276.06` | Ja obroniłem magisterkę. | Adrian | 23 | kolega z liceum | 24 |
| `rozmowa.276.07` | No proszę. Gratulacje. Podałbym rękę, ale nie mam. | Pieróg | 22 | Piotrek w stroju pieroga, rozdaje ulotki | 50 |
| `rozmowa.276.08` | Z czym jesteś? | Sławek | 23 | kolega z liceum | 14 |
| `rozmowa.276.09` | Z kapustą. | Pieróg | 22 | Piotrek w stroju pieroga, rozdaje ulotki | 10 |
| `rozmowa.276.10` | A gorąco ci tam? | Adrian | 23 | kolega z liceum | 16 |
| `rozmowa.276.11` | Rano nie. Teraz jestem jak ten prawdziwy. | Pieróg | 22 | Piotrek w stroju pieroga, rozdaje ulotki | 41 |
| `rozmowa.276.12` | To może piwo po pracy? | Sławek | 23 | kolega z liceum | 22 |
| `rozmowa.276.13` | Chętnie. Kończę o osiemnastej. | Pieróg | 22 | Piotrek w stroju pieroga, rozdaje ulotki | 30 |
| `rozmowa.276.14` | A jak cię poznamy? | Adrian | 23 | kolega z liceum | 18 |
| `rozmowa.276.15` | …Będę bez pieroga, Adrian. | Pieróg | 22 | Piotrek w stroju pieroga, rozdaje ulotki | 26 |
| `rozmowa.277.01` | Chodźmy bliżej! | Czarek | 34 | łysy w czerwonych okularach, pcha się pod scenę | 15 |
| `rozmowa.277.02` | Tu już jest blisko. | Olaf | 30 | bardzo wysoki kolega | 19 |
| `rozmowa.277.03` | Tam jest luka! Za tym panem, chodź! | Czarek | 34 | łysy w czerwonych okularach, pcha się pod scenę | 35 |
| `rozmowa.277.04` | Przepraszam. Przepraszam bardzo. Ja tylko na chwilę. | Olaf | 30 | bardzo wysoki kolega | 52 |
| `rozmowa.277.05` | Ale pan mi wszystko zasłania! | Kobieta z tyłu | 42 | nic nie widzi | 29 |
| `rozmowa.277.06` | Wiem. Przepraszam. Mogę ukucnąć. | Olaf | 30 | bardzo wysoki kolega | 32 |
| `rozmowa.277.07` | Olaf, nie kucaj, idziemy! | Czarek | 34 | łysy w czerwonych okularach, pcha się pod scenę | 25 |
| `rozmowa.277.08` | Może pani stanąć przede mną. | Olaf | 30 | bardzo wysoki kolega | 28 |
| `rozmowa.277.09` | A pan nie może stanąć z boku? | Kobieta z tyłu | 42 | nic nie widzi | 29 |
| `rozmowa.277.10` | Z boku też komuś zasłonię. Próbowałem. | Olaf | 30 | bardzo wysoki kolega | 38 |
| `rozmowa.277.11` | Jeszcze trzy rzędy! Widzę kable! | Czarek | 34 | łysy w czerwonych okularach, pcha się pod scenę | 32 |
| `rozmowa.277.12` | Czarek, ja stąd widzę lepiej niż ty stamtąd. | Olaf | 30 | bardzo wysoki kolega | 44 |
| `rozmowa.277.13` | Ale nie czujesz! | Czarek | 34 | łysy w czerwonych okularach, pcha się pod scenę | 16 |
| `rozmowa.277.14` | Czuję. Wszyscy mnie nienawidzą. | Olaf | 30 | bardzo wysoki kolega | 31 |
| `rozmowa.278.01` | Hej, kochani. Więc tak, moje życie w wielkim mieście to jest po prostu… tempo. | Wiki | 19 | nagrywa filmik o wielkim mieście | 78 |
| `rozmowa.278.02` | Wiki, siedemnasta czterdzieści mamy pociąg. | Ada | 16 | siostra z plecakami | 43 |
| `rozmowa.278.03` | Nie teraz! Jeszcze raz. Hej, kochani. Wyszłam na szybką kawę, tu za rogiem, u siebie… | Wiki | 19 | nagrywa filmik o wielkim mieście | 85 |
| `rozmowa.278.04` | Trzydzieści dwa złote ta kawa. | Ada | 16 | siostra z plecakami | 30 |
| `rozmowa.278.05` | Ada! | Wiki | 19 | nagrywa filmik o wielkim mieście | 4 |
| `rozmowa.278.06` | No co? Mama się pyta, czy jemy w domu. | Ada | 16 | siostra z plecakami | 38 |
| `rozmowa.278.07` | Powiedz, że jemy. | Wiki | 19 | nagrywa filmik o wielkim mieście | 17 |
| `rozmowa.278.08` | Robi mielone. | Ada | 16 | siostra z plecakami | 13 |
| `rozmowa.278.09` | …Z buraczkami? | Wiki | 19 | nagrywa filmik o wielkim mieście | 14 |
| `rozmowa.278.10` | Z buraczkami. | Ada | 16 | siostra z plecakami | 13 |
| `rozmowa.278.11` | Dobra, ostatni raz. Hej, kochani. Miasto mnie wzywa, muszę lecieć. | Wiki | 19 | nagrywa filmik o wielkim mieście | 66 |
| `rozmowa.278.12` | Peron trzeci. | Ada | 16 | siostra z plecakami | 13 |
| `rozmowa.279.01` | Czemu stoisz? | Mama | 45 | mama śledzi kropkę na mapie, głos z telefonu | 13 |
| `rozmowa.279.02` | Co? | Krzyś | 19 | syn na przejściu | 3 |
| `rozmowa.279.03` | Od dwóch minut stoisz. Na Marszałkowskiej. | Mama | 45 | mama śledzi kropkę na mapie, głos z telefonu | 42 |
| `rozmowa.279.04` | Mamo, skąd ty… | Krzyś | 19 | syn na przejściu | 14 |
| `rozmowa.279.05` | No widzę kropkę. Coś się stało? | Mama | 45 | mama śledzi kropkę na mapie, głos z telefonu | 31 |
| `rozmowa.279.06` | Mam czerwone. | Krzyś | 19 | syn na przejściu | 13 |
| `rozmowa.279.07` | Dwie minuty czerwone? | Mama | 45 | mama śledzi kropkę na mapie, głos z telefonu | 21 |
| `rozmowa.279.08` | To jest Marszałkowska! | Krzyś | 19 | syn na przejściu | 22 |
| `rozmowa.279.09` | A czemu masz trzydzieści procent baterii? | Mama | 45 | mama śledzi kropkę na mapie, głos z telefonu | 41 |
| `rozmowa.279.10` | Bo do mnie dzwonisz. | Krzyś | 19 | syn na przejściu | 20 |
| `rozmowa.279.11` | Nie krzycz. Ja się tylko martwię. | Mama | 45 | mama śledzi kropkę na mapie, głos z telefonu | 33 |
| `rozmowa.279.12` | Mam dziewiętnaście lat. | Krzyś | 19 | syn na przejściu | 23 |
| `rozmowa.279.13` | No właśnie. Zielone masz. | Mama | 45 | mama śledzi kropkę na mapie, głos z telefonu | 25 |
| `rozmowa.279.14` | …Skąd wiesz? | Krzyś | 19 | syn na przejściu | 12 |
| `rozmowa.279.15` | Bo słyszę, że pyka szybciej. Idź już. | Mama | 45 | mama śledzi kropkę na mapie, głos z telefonu | 37 |
| `rozmowa.279.16` | Idę. | Krzyś | 19 | syn na przejściu | 4 |
| `rozmowa.279.17` | Idziesz, widzę. | Mama | 45 | mama śledzi kropkę na mapie, głos z telefonu | 15 |
| `rozmowa.280.01` | I wchodzę do łazienki, a tam ręczniki. | Ewelina | 25 | ma nowego chłopaka | 38 |
| `rozmowa.280.02` | No i? | Kaja | 26 | podejrzliwa przyjaciółka | 5 |
| `rozmowa.280.03` | Dwa duże, dwa małe. W jednym kolorze. | Ewelina | 25 | ma nowego chłopaka | 37 |
| `rozmowa.280.04` | Do kompletu? | Kaja | 26 | podejrzliwa przyjaciółka | 12 |
| `rozmowa.280.05` | Do kompletu. Złożone. | Ewelina | 25 | ma nowego chłopaka | 21 |
| `rozmowa.280.06` | Ile on ma lat? | Kaja | 26 | podejrzliwa przyjaciółka | 14 |
| `rozmowa.280.07` | Trzydzieści jeden. | Ewelina | 25 | ma nowego chłopaka | 18 |
| `rozmowa.280.08` | Mieszka sam? | Kaja | 26 | podejrzliwa przyjaciółka | 12 |
| `rozmowa.280.09` | Mówi, że sam. | Ewelina | 25 | ma nowego chłopaka | 13 |
| `rozmowa.280.10` | Kaśki facet miał jeden ręcznik. Reklamowy, z banku. | Kaja | 26 | podejrzliwa przyjaciółka | 51 |
| `rozmowa.280.11` | Mój były się wycierał koszulką. | Ewelina | 25 | ma nowego chłopaka | 31 |
| `rozmowa.280.12` | To on ma żonę. | Kaja | 26 | podejrzliwa przyjaciółka | 14 |
| `rozmowa.280.13` | Tak myślisz? | Ewelina | 25 | ma nowego chłopaka | 12 |
| `rozmowa.280.14` | Albo siostrę. Miał płyn do płukania? | Kaja | 26 | podejrzliwa przyjaciółka | 36 |
| `rozmowa.280.15` | …Lawendowy. | Ewelina | 25 | ma nowego chłopaka | 11 |
| `rozmowa.280.16` | Żona. | Kaja | 26 | podejrzliwa przyjaciółka | 5 |
| `rozmowa.280.17` | Albo po prostu jest czysty, Kaja. | Ewelina | 25 | ma nowego chłopaka | 33 |
| `rozmowa.280.18` | …Nie. To by było za piękne. | Kaja | 26 | podejrzliwa przyjaciółka | 27 |
| `rozmowa.281.01` | Ja już jestem stara. | Hanka | 25 | jubilatka z balonami | 20 |
| `rozmowa.281.02` | Masz dwadzieścia pięć lat. | Mela | 24 | przyjaciółka | 26 |
| `rozmowa.281.03` | Ćwierć wieku. Wczoraj wstałam z krzesła i powiedziałam „oj”. | Hanka | 25 | jubilatka z balonami | 60 |
| `rozmowa.281.04` | Każdy mówi „oj”. | Kuba | 26 | kolega | 16 |
| `rozmowa.281.05` | Ale ja się go trzymałam. Tego krzesła. | Hanka | 25 | jubilatka z balonami | 38 |
| `rozmowa.281.06` | Dobra, to idziemy tańczyć, zanim się rozsypiesz. | Mela | 24 | przyjaciółka | 48 |
| `rozmowa.281.07` | Ale o dwudziestej drugiej wracamy. | Hanka | 25 | jubilatka z balonami | 34 |
| `rozmowa.281.08` | Jest dwudziesta pierwsza trzydzieści. | Kuba | 26 | kolega | 37 |
| `rozmowa.281.09` | No to idealnie. Jeden taniec, siedzący. | Hanka | 25 | jubilatka z balonami | 39 |
| `rozmowa.281.10` | Hanka, moja babcia ma siedemdziesiąt osiem i chodzi na sambę. | Mela | 24 | przyjaciółka | 61 |
| `rozmowa.281.11` | Bo jej się już wszystko przestawiło. | Hanka | 25 | jubilatka z balonami | 36 |
| `rozmowa.281.12` | Trzymaj piątkę, bo ucieka. | Kuba | 26 | kolega | 26 |
| `rozmowa.281.13` | Niech leci. Zostawmy dwójkę. | Hanka | 25 | jubilatka z balonami | 28 |
| `rozmowa.282.01` | A ty często biegasz? | Patrycja | 26 | przyszła dla towarzystwa | 20 |
| `rozmowa.282.02` | W sumie to dzisiaj pierwszy raz. | Dominik | 25 | pierwszy raz w klubie | 32 |
| `rozmowa.282.03` | Dzisiaj też nie biegliśmy. | Łucja | 24 | też nie biegła | 26 |
| `rozmowa.282.04` | No, ale byłem gotowy. | Dominik | 25 | pierwszy raz w klubie | 21 |
| `rozmowa.282.05` | Przepraszam, a o której ruszamy? | Robert | 27 | jedyny chce biegać | 32 |
| `rozmowa.282.06` | Gdzie? | Patrycja | 26 | przyszła dla towarzystwa | 6 |
| `rozmowa.282.07` | No… biec. Miało być dziesięć kilometrów. | Robert | 27 | jedyny chce biegać | 40 |
| `rozmowa.282.08` | A, ty naprawdę? | Łucja | 24 | też nie biegła | 15 |
| `rozmowa.282.09` | Wstałem o piątej. Zjadłem banana. | Robert | 27 | jedyny chce biegać | 33 |
| `rozmowa.282.10` | Może po kawie. | Dominik | 25 | pierwszy raz w klubie | 14 |
| `rozmowa.282.11` | Mówiliście tak o siódmej. | Robert | 27 | jedyny chce biegać | 25 |
| `rozmowa.282.12` | A czym się zajmujesz, Robert? | Patrycja | 26 | przyszła dla towarzystwa | 29 |
| `rozmowa.282.13` | Bieganiem! | Robert | 27 | jedyny chce biegać | 10 |
| `rozmowa.282.14` | Fajnie. A masz kogoś? | Łucja | 24 | też nie biegła | 21 |
| `rozmowa.282.15` | Mam zegarek, który mi pokazuje, że nie żyję, bo od dwóch godzin siedzę. | Robert | 27 | jedyny chce biegać | 71 |
| `rozmowa.283.01` | Nie odwracaj się. | Arleta | 36 | mama w białym lnie | 17 |
| `rozmowa.283.02` | Co się stało? | Konrad | 38 | tata w białym lnie | 13 |
| `rozmowa.283.03` | Leosia ma lody na spodniach. I na bluzce. I na uchu. | Arleta | 36 | mama w białym lnie | 52 |
| `rozmowa.283.04` | Kto im kupił czekoladowe? | Konrad | 38 | tata w białym lnie | 25 |
| `rozmowa.283.05` | Ty. | Arleta | 36 | mama w białym lnie | 3 |
| `rozmowa.283.06` | Prosiłem o śmietankowe. Pan się pomylił. | Konrad | 38 | tata w białym lnie | 40 |
| `rozmowa.283.07` | Mamo! Chcesz gryza? | Leosia | 6 | córka z lodami czekoladowymi | 19 |
| `rozmowa.283.08` | Nie teraz, kochanie. Nie podchodź. | Arleta | 36 | mama w białym lnie | 34 |
| `rozmowa.283.09` | Może chusteczką? | Konrad | 38 | tata w białym lnie | 16 |
| `rozmowa.283.10` | To jest len, Konrad. Lnu się nie trze. | Arleta | 36 | mama w białym lnie | 38 |
| `rozmowa.283.11` | Tato, przytul! | Leosia | 6 | córka z lodami czekoladowymi | 14 |
| `rozmowa.283.12` | …Arleta, ona biegnie. | Konrad | 38 | tata w białym lnie | 21 |
| `rozmowa.283.13` | To uciekaj. | Arleta | 36 | mama w białym lnie | 11 |
| `rozmowa.283.14` | To moje dziecko. | Konrad | 38 | tata w białym lnie | 16 |
| `rozmowa.283.15` | To są spodnie za dziewięćset złotych. | Arleta | 36 | mama w białym lnie | 37 |
| `rozmowa.283.16` | …Chodź, słoneczko. Ale rączki w bok. W bok! | Konrad | 38 | tata w białym lnie | 43 |
| `rozmowa.284.01` | Ty naprawdę masz ranczo? | Klara | 26 | dziewczyna z matą na randce | 24 |
| `rozmowa.284.02` | No. Taki mój azyl. | Artur | 33 | ma ranczo w Radzyminie | 18 |
| `rozmowa.284.03` | Super. Z końmi? | Klara | 26 | dziewczyna z matą na randce | 15 |
| `rozmowa.284.04` | Na razie bez. | Artur | 33 | ma ranczo w Radzyminie | 13 |
| `rozmowa.284.05` | A gdzie? | Klara | 26 | dziewczyna z matą na randce | 8 |
| `rozmowa.284.06` | Pod Warszawą. Kierunek wschód. | Artur | 33 | ma ranczo w Radzyminie | 30 |
| `rozmowa.284.07` | Podlasie? | Klara | 26 | dziewczyna z matą na randce | 9 |
| `rozmowa.284.08` | Radzymin. | Artur | 33 | ma ranczo w Radzyminie | 9 |
| `rozmowa.284.09` | …Radzymin. A duże? | Klara | 26 | dziewczyna z matą na randce | 18 |
| `rozmowa.284.10` | Trzysta. | Artur | 33 | ma ranczo w Radzyminie | 8 |
| `rozmowa.284.11` | Hektarów?! | Klara | 26 | dziewczyna z matą na randce | 10 |
| `rozmowa.284.12` | Metrów. | Artur | 33 | ma ranczo w Radzyminie | 7 |
| `rozmowa.284.13` | To jest działka, Artur. | Klara | 26 | dziewczyna z matą na randce | 23 |
| `rozmowa.284.14` | Ale mam tuję. I taki próg, że siadasz i patrzysz. | Artur | 33 | ma ranczo w Radzyminie | 49 |
| `rozmowa.284.15` | Na co? | Klara | 26 | dziewczyna z matą na randce | 6 |
| `rozmowa.284.16` | Na sąsiada. On ma kury. | Artur | 33 | ma ranczo w Radzyminie | 23 |
| `rozmowa.284.17` | …Lubię kury. | Klara | 26 | dziewczyna z matą na randce | 12 |
| `rozmowa.284.18` | No widzisz. To prawie jak z końmi. | Artur | 33 | ma ranczo w Radzyminie | 34 |
| `rozmowa.285.01` | Tato, to jest Szymon. | Marysia | 21 | przedstawia chłopaka | 21 |
| `rozmowa.285.02` | Mhm. | Tata | 52 | kroi arbuza, małomówny | 4 |
| `rozmowa.285.03` | Dzień dobry panu. | Szymon | 22 | chłopak Marysi, boi się taty | 17 |
| `rozmowa.285.04` | Ładny arbuz. | Szymon | 22 | chłopak Marysi, boi się taty | 12 |
| `rozmowa.285.05` | Ładny. | Tata | 52 | kroi arbuza, małomówny | 6 |
| `rozmowa.285.06` | Tato, powiedz coś. | Marysia | 21 | przedstawia chłopaka | 18 |
| `rozmowa.285.07` | Kroję. | Tata | 52 | kroi arbuza, małomówny | 6 |
| `rozmowa.285.08` | Duży nóż. | Szymon | 22 | chłopak Marysi, boi się taty | 9 |
| `rozmowa.285.09` | Mam większy. | Tata | 52 | kroi arbuza, małomówny | 12 |
| `rozmowa.285.10` | Tato! | Marysia | 21 | przedstawia chłopaka | 5 |
| `rozmowa.285.11` | No co? Do dyni. | Tata | 52 | kroi arbuza, małomówny | 15 |
| `rozmowa.285.12` | Marysia mówiła, że pan łowi ryby. | Szymon | 22 | chłopak Marysi, boi się taty | 33 |
| `rozmowa.285.13` | Łowię. Cisza jest. | Tata | 52 | kroi arbuza, małomówny | 18 |
| `rozmowa.285.14` | …Przepraszam. | Szymon | 22 | chłopak Marysi, boi się taty | 13 |
| `rozmowa.285.15` | Trzymaj. | Tata | 52 | kroi arbuza, małomówny | 8 |
| `rozmowa.285.16` | To dla mnie? Taki wielki? | Szymon | 22 | chłopak Marysi, boi się taty | 25 |
| `rozmowa.285.17` | Środek. Bez pestek. | Tata | 52 | kroi arbuza, małomówny | 19 |
| `rozmowa.285.18` | Tato, ty mi nigdy nie dałeś środka. | Marysia | 21 | przedstawia chłopaka | 35 |
| `rozmowa.285.19` | Ty się go nie boisz zapytać. | Tata | 52 | kroi arbuza, małomówny | 28 |
| `rozmowa.286.01` | No to pa! Trzymaj się! | Paulina | 24 | idzie na tramwaj | 22 |
| `rozmowa.286.02` | Pa, pa! Pozdrów wszystkich! | Rafał | 26 | idzie w tę samą stronę | 27 |
| `rozmowa.286.03` | Pozdrowię! …O. | Paulina | 24 | idzie na tramwaj | 14 |
| `rozmowa.286.04` | O. Ty też tędy? | Rafał | 26 | idzie w tę samą stronę | 15 |
| `rozmowa.286.05` | No, na tramwaj. | Paulina | 24 | idzie na tramwaj | 15 |
| `rozmowa.286.06` | A ja na metro. | Rafał | 26 | idzie w tę samą stronę | 14 |
| `rozmowa.286.07` | Aha. | Paulina | 24 | idzie na tramwaj | 4 |
| `rozmowa.286.08` | …No i co tam jeszcze? | Rafał | 26 | idzie w tę samą stronę | 21 |
| `rozmowa.286.09` | No, wszystko już mówiłam. Dzieci, remont. | Paulina | 24 | idzie na tramwaj | 41 |
| `rozmowa.286.10` | No tak. Remont. | Rafał | 26 | idzie w tę samą stronę | 15 |
| `rozmowa.286.11` | Może ja jeszcze wejdę tu do sklepu. | Paulina | 24 | idzie na tramwaj | 35 |
| `rozmowa.286.12` | A coś potrzebujesz? | Rafał | 26 | idzie w tę samą stronę | 19 |
| `rozmowa.286.13` | Nie. Ale możemy się tu ładnie pożegnać. | Paulina | 24 | idzie na tramwaj | 39 |
| `rozmowa.286.14` | O, dobry pomysł. To pa! | Rafał | 26 | idzie w tę samą stronę | 23 |
| `rozmowa.286.15` | Pa! Pozdrów wszystkich! | Paulina | 24 | idzie na tramwaj | 23 |
| `rozmowa.286.16` | …Ja też muszę do tego sklepu. Mleko. | Rafał | 26 | idzie w tę samą stronę | 36 |
| `rozmowa.287.01` | Jadł rano, ale tylko sos. | Alicja | 28 | była dziewczyna, przywiozła kota | 25 |
| `rozmowa.287.02` | U mnie je normalnie. | Michał | 30 | były chłopak, zabiera kota | 20 |
| `rozmowa.287.03` | Bo mu dajesz szynkę. | Alicja | 28 | była dziewczyna, przywiozła kota | 20 |
| `rozmowa.287.04` | Raz mu dałem. | Michał | 30 | były chłopak, zabiera kota | 13 |
| `rozmowa.287.05` | Dobra. Ty masz weekendy parzyste, ja nieparzyste. A święta? | Alicja | 28 | była dziewczyna, przywiozła kota | 59 |
| `rozmowa.287.06` | Wigilia u mnie, pierwszy dzień u ciebie. | Michał | 30 | były chłopak, zabiera kota | 40 |
| `rozmowa.287.07` | On nie lubi jeździć w święta. | Alicja | 28 | była dziewczyna, przywiozła kota | 29 |
| `rozmowa.287.08` | To niech Wigilia będzie u ciebie, a ja przyjdę. | Michał | 30 | były chłopak, zabiera kota | 47 |
| `rozmowa.287.09` | …Do kota? | Alicja | 28 | była dziewczyna, przywiozła kota | 9 |
| `rozmowa.287.10` | No do kota. | Michał | 30 | były chłopak, zabiera kota | 11 |
| `rozmowa.287.11` | Mama robi na dwanaście osób. | Alicja | 28 | była dziewczyna, przywiozła kota | 28 |
| `rozmowa.287.12` | Będę siedział przy kuwecie. | Michał | 30 | były chłopak, zabiera kota | 27 |
| `rozmowa.287.13` | Nie wygłupiaj się. Usiądziesz przy stole. | Alicja | 28 | była dziewczyna, przywiozła kota | 41 |
| `rozmowa.287.14` | On chyba chce wyjść. | Michał | 30 | były chłopak, zabiera kota | 20 |
| `rozmowa.287.15` | On zawsze chce wyjść, jak rozmawiamy. | Alicja | 28 | była dziewczyna, przywiozła kota | 37 |
| `rozmowa.288.01` | Zimno ci? | Natalia | 23 | szuka pracy, nie wie, co dalej | 9 |
| `rozmowa.288.02` | Nie. …Trochę. | Kamil | 24 | lubi naprawiać rzeczy | 13 |
| `rozmowa.288.05` | Dziwnie jest, co? Taka cisza tutaj. | Natalia | 23 | szuka pracy, nie wie, co dalej | 35 |
| `rozmowa.288.06` | No. Zaraz będą myć ulice. Pamiętasz, jak na pierwszym roku wracaliśmy i nas ten samochód oblał? | Kamil | 24 | lubi naprawiać rzeczy | 95 |
| `rozmowa.288.07` | Miałam zamszowe buty. | Natalia | 23 | szuka pracy, nie wie, co dalej | 21 |
| `rozmowa.288.08` | I płakałaś. | Kamil | 24 | lubi naprawiać rzeczy | 11 |
| `rozmowa.288.09` | Nie przez buty płakałam. Oblałam wtedy statystykę. | Natalia | 23 | szuka pracy, nie wie, co dalej | 50 |
| `rozmowa.288.10` | Nie mówiłaś. | Kamil | 24 | lubi naprawiać rzeczy | 12 |
| `rozmowa.288.11` | Mówiłam, że przez buty. | Natalia | 23 | szuka pracy, nie wie, co dalej | 23 |
| `rozmowa.288.12` | …Wysłałaś coś dzisiaj? | Kamil | 24 | lubi naprawiać rzeczy | 22 |
| `rozmowa.288.13` | Cztery. Jedna firma odpisała od razu. Po siedmiu minutach, że dziękują, ale nie. | Natalia | 23 | szuka pracy, nie wie, co dalej | 80 |
| `rozmowa.288.14` | Szybko. | Kamil | 24 | lubi naprawiać rzeczy | 7 |
| `rozmowa.288.15` | No właśnie. Mogli chociaż do jutra poczekać. Z grzeczności. | Natalia | 23 | szuka pracy, nie wie, co dalej | 59 |
| `rozmowa.288.16` | Ja nic nie wysłałem. | Kamil | 24 | lubi naprawiać rzeczy | 20 |
| `rozmowa.288.17` | Mówiłeś, że wyślesz. | Natalia | 23 | szuka pracy, nie wie, co dalej | 20 |
| `rozmowa.288.18` | Otworzyłem to okienko i tam jest: „Gdzie widzisz siebie za pięć lat?”. I siedziałem nad tym do obiadu. | Kamil | 24 | lubi naprawiać rzeczy | 102 |
| `rozmowa.288.19` | I co napisałeś? | Natalia | 23 | szuka pracy, nie wie, co dalej | 15 |
| `rozmowa.288.20` | Nic. Zamknąłem i odkurzyłem mieszkanie. | Kamil | 24 | lubi naprawiać rzeczy | 39 |
| `rozmowa.288.21` | Ja napisałam, że w dynamicznym zespole. | Natalia | 23 | szuka pracy, nie wie, co dalej | 39 |
| `rozmowa.288.22` | A naprawdę? | Kamil | 24 | lubi naprawiać rzeczy | 11 |
| `rozmowa.288.23` | …Nie wiem. Naprawdę nie wiem, Kamil. | Natalia | 23 | szuka pracy, nie wie, co dalej | 36 |
| `rozmowa.288.24` | Wszyscy coś wiedzą. Bartek ma ten doktorat. Ala jedzie do Lizbony. | Kamil | 24 | lubi naprawiać rzeczy | 66 |
| `rozmowa.288.25` | Ala do mnie wczoraj dzwoniła. Płakała godzinę. | Natalia | 23 | szuka pracy, nie wie, co dalej | 46 |
| `rozmowa.288.26` | Ala? | Kamil | 24 | lubi naprawiać rzeczy | 4 |
| `rozmowa.288.27` | Mówi, że już kupiła bilet i teraz się wstydzi, że nie chce. | Natalia | 23 | szuka pracy, nie wie, co dalej | 59 |
| `rozmowa.288.28` | O kurde. | Kamil | 24 | lubi naprawiać rzeczy | 8 |
| `rozmowa.288.29` | No. | Natalia | 23 | szuka pracy, nie wie, co dalej | 3 |
| `rozmowa.288.30` | To może nikt nie wie. | Kamil | 24 | lubi naprawiać rzeczy | 21 |
| `rozmowa.288.31` | Mój tata ma pięćdziesiąt sześć lat i w niedzielę mi powiedział, że się zastanawia, co by chciał robić. | Natalia | 23 | szuka pracy, nie wie, co dalej | 102 |
| `rozmowa.288.32` | I co chce? | Kamil | 24 | lubi naprawiać rzeczy | 10 |
| `rozmowa.288.33` | Ule. Chce mieć ule. | Natalia | 23 | szuka pracy, nie wie, co dalej | 19 |
| `rozmowa.288.34` | …Ładnie. | Kamil | 24 | lubi naprawiać rzeczy | 8 |
| `rozmowa.288.35` | Mama się popukała w czoło. A on już ma kapelusz z siatką. | Natalia | 23 | szuka pracy, nie wie, co dalej | 57 |
| `rozmowa.288.36` | Wiesz, co ja lubię? Tylko się nie śmiej. | Kamil | 24 | lubi naprawiać rzeczy | 40 |
| `rozmowa.288.37` | No? | Natalia | 23 | szuka pracy, nie wie, co dalej | 3 |
| `rozmowa.288.38` | Jak ktoś coś zepsuje i przyniesie. I ja siedzę, i to naprawiam. Radio, cokolwiek. Pani z dołu mi toster przyniosła. | Kamil | 24 | lubi naprawiać rzeczy | 115 |
| `rozmowa.288.39` | I naprawiłeś? | Natalia | 23 | szuka pracy, nie wie, co dalej | 13 |
| `rozmowa.288.40` | Naprawiłem. Dała mi słoik ogórków. | Kamil | 24 | lubi naprawiać rzeczy | 34 |
| `rozmowa.288.41` | To jest lepsze niż dynamiczny zespół. | Natalia | 23 | szuka pracy, nie wie, co dalej | 37 |
| `rozmowa.288.42` | Ale z tego się nie da żyć. | Kamil | 24 | lubi naprawiać rzeczy | 26 |
| `rozmowa.288.43` | Nie wiem. Może się da. Może trochę z tego, a trochę z czegoś nudnego. | Natalia | 23 | szuka pracy, nie wie, co dalej | 69 |
| `rozmowa.288.44` | …A ty? | Kamil | 24 | lubi naprawiać rzeczy | 6 |
| `rozmowa.288.45` | Ja bym chciała rano wstać i nie mieć tego w brzuchu. Tego ścisku. Tyle. | Natalia | 23 | szuka pracy, nie wie, co dalej | 71 |
| `rozmowa.288.46` | To dużo. | Kamil | 24 | lubi naprawiać rzeczy | 8 |
| `rozmowa.288.47` | No dużo. | Natalia | 23 | szuka pracy, nie wie, co dalej | 8 |
| `rozmowa.288.48` | Patrz, już się robi jasno. | Kamil | 24 | lubi naprawiać rzeczy | 26 |
| `rozmowa.288.49` | Gdzie? | Natalia | 23 | szuka pracy, nie wie, co dalej | 6 |
| `rozmowa.288.50` | Tam, nad dworcem. Taki pasek. | Kamil | 24 | lubi naprawiać rzeczy | 29 |
| `rozmowa.288.51` | …Idziemy na śniadanie? | Natalia | 23 | szuka pracy, nie wie, co dalej | 22 |
| `rozmowa.288.52` | Nic jeszcze nie jest otwarte. | Kamil | 24 | lubi naprawiać rzeczy | 29 |
| `rozmowa.288.53` | To poczekajmy. | Natalia | 23 | szuka pracy, nie wie, co dalej | 14 |
| `rozmowa.288.54` | Możemy poczekać. | Kamil | 24 | lubi naprawiać rzeczy | 16 |
| `rozmowa.289.01` | To jest ten sam. | Teresa | 69 | rozmowa w parku | 16 |
| `rozmowa.289.02` | Który? | Bożena | 66 | rozmowa w parku | 6 |
| `rozmowa.289.03` | Ten gołąb. Z zeszłego roku. | Teresa | 69 | rozmowa w parku | 27 |
| `rozmowa.289.04` | Tereska, one wszystkie są takie same. | Bożena | 66 | rozmowa w parku | 37 |
| `rozmowa.289.05` | Nie. Ten kuleje na lewą. | Teresa | 69 | rozmowa w parku | 24 |
| `rozmowa.289.06` | …No kuleje. | Bożena | 66 | rozmowa w parku | 11 |
| `rozmowa.289.07` | Mówię ci. Pamięta mnie. Patrz, jak idzie. | Teresa | 69 | rozmowa w parku | 41 |
| `rozmowa.289.08` | Bo masz bułkę. | Bożena | 66 | rozmowa w parku | 14 |
| `rozmowa.289.09` | W zeszłym roku też miałam bułkę. | Teresa | 69 | rozmowa w parku | 32 |
| `rozmowa.289.10` | No to pamięta bułkę. | Bożena | 66 | rozmowa w parku | 20 |
| `rozmowa.292.01` | Dziadku, mam trzy kasztany. | Ignaś | 7 | wnuk | 27 |
| `rozmowa.292.02` | Ładne. A co z nich zrobisz? | Józef | 72 | dziadek | 27 |
| `rozmowa.292.03` | Nic. Będę je miał. | Ignaś | 7 | wnuk | 18 |
| `rozmowa.292.04` | O. To rozsądnie. | Józef | 72 | dziadek | 16 |
| `rozmowa.292.05` | Jeden jest dla ciebie. | Ignaś | 7 | wnuk | 22 |
| `rozmowa.292.06` | Dziękuję. A który? | Józef | 72 | dziadek | 18 |
| `rozmowa.292.07` | Ten najmniejszy. | Ignaś | 7 | wnuk | 16 |
| `rozmowa.292.08` | Schowam do kieszeni. Mam tam jeszcze jeden. | Józef | 72 | dziadek | 43 |
| `rozmowa.292.09` | Skąd? | Ignaś | 7 | wnuk | 5 |
| `rozmowa.292.10` | Dałeś mi rok temu. | Józef | 72 | dziadek | 18 |
| `rozmowa.292.11` | I dalej go masz? | Ignaś | 7 | wnuk | 16 |
| `rozmowa.292.12` | No przecież też go po prostu mam. | Józef | 72 | dziadek | 33 |
| `rozmowa.293.01` | Ciii. Zasnęła. | Kasia | 31 | rozmowa w parku | 14 |
| `rozmowa.293.02` | Naprawdę? | Bartek | 33 | rozmowa w parku | 9 |
| `rozmowa.293.03` | Nie ruszaj się. | Kasia | 31 | rozmowa w parku | 15 |
| `rozmowa.293.04` | Noga mi drętwieje. | Bartek | 33 | rozmowa w parku | 18 |
| `rozmowa.293.05` | To niech drętwieje. | Kasia | 31 | rozmowa w parku | 19 |
| `rozmowa.293.06` | Kiedy myśmy ostatnio spali? | Bartek | 33 | rozmowa w parku | 27 |
| `rozmowa.293.07` | Ja we wtorek. Trzy godziny. | Kasia | 31 | rozmowa w parku | 27 |
| `rozmowa.293.08` | Zazdroszczę. | Bartek | 33 | rozmowa w parku | 12 |
| `rozmowa.293.09` | Podaj mi wodę. Powoli. Bartek, powoli! | Kasia | 31 | rozmowa w parku | 38 |
| `rozmowa.293.10` | To butelka tak trzeszczy, nie ja! | Bartek | 33 | rozmowa w parku | 33 |
| `rozmowa.293.11` | …Śpi. Dobra. Nie oddychaj. | Kasia | 31 | rozmowa w parku | 26 |
| `rozmowa.294.01` | Muszę ci coś powiedzieć. Tylko nie krzycz. | Weronika | 29 | rozmowa w parku | 42 |
| `rozmowa.294.02` | Co? | Paweł | 30 | rozmowa w parku | 3 |
| `rozmowa.294.03` | Stefan nie żyje. | Weronika | 29 | rozmowa w parku | 16 |
| `rozmowa.294.04` | Jaki Stefan? | Paweł | 30 | rozmowa w parku | 12 |
| `rozmowa.294.05` | Zakwas. W lodówce. | Weronika | 29 | rozmowa w parku | 18 |
| `rozmowa.294.06` | Miałaś go karmić, jak mnie nie było! | Paweł | 30 | rozmowa w parku | 36 |
| `rozmowa.294.07` | Karmiłam! | Weronika | 29 | rozmowa w parku | 9 |
| `rozmowa.294.08` | Czym? | Paweł | 30 | rozmowa w parku | 5 |
| `rozmowa.294.09` | Mąką. No, budyniem raz, bo mąki nie było. | Weronika | 29 | rozmowa w parku | 41 |
| `rozmowa.294.10` | Dałaś mu budyń?! | Paweł | 30 | rozmowa w parku | 16 |
| `rozmowa.294.11` | Waniliowy. | Weronika | 29 | rozmowa w parku | 10 |
| `rozmowa.294.12` | Cztery lata go miałem. | Paweł | 30 | rozmowa w parku | 22 |
| `rozmowa.294.13` | To może mu się na koniec chociaż podobało. | Weronika | 29 | rozmowa w parku | 42 |
| `rozmowa.297.01` | Co w tym termosie? | Wiesiek | 60 | małżeństwo | 18 |
| `rozmowa.297.02` | Ogórkowa. | Ela | 58 | małżeństwo | 9 |
| `rozmowa.297.03` | Do parku? | Wiesiek | 60 | małżeństwo | 9 |
| `rozmowa.297.04` | A czemu nie? Ludzie noszą kawę. | Ela | 58 | małżeństwo | 31 |
| `rozmowa.297.05` | Łyżkę masz? | Wiesiek | 60 | małżeństwo | 11 |
| `rozmowa.297.06` | Mam jedną. | Ela | 58 | małżeństwo | 10 |
| `rozmowa.297.07` | To kto pierwszy? | Wiesiek | 60 | małżeństwo | 16 |
| `rozmowa.297.08` | Ja robiłam. | Ela | 58 | małżeństwo | 11 |
| `rozmowa.297.09` | Ja niosłem. | Wiesiek | 60 | małżeństwo | 11 |
| `rozmowa.297.10` | …Dobra, masz. Tylko nie siorb. | Ela | 58 | małżeństwo | 30 |
| `rozmowa.297.11` | Na dworze się nie liczy. | Wiesiek | 60 | małżeństwo | 24 |
| `rozmowa.298.01` | Uśmiechnęła się do mnie. | Kacper | 21 | rozmowa w parku | 24 |
| `rozmowa.298.02` | W bibliotece? | Olek | 22 | rozmowa w parku | 13 |
| `rozmowa.298.03` | No. Przy ksero. | Kacper | 21 | rozmowa w parku | 15 |
| `rozmowa.298.04` | I co zrobiłeś? | Olek | 22 | rozmowa w parku | 14 |
| `rozmowa.298.05` | Skserowałem. | Kacper | 21 | rozmowa w parku | 12 |
| `rozmowa.298.06` | Co? | Olek | 22 | rozmowa w parku | 3 |
| `rozmowa.298.07` | Nie wiem, stary. Rękę też. Spanikowałem. | Kacper | 21 | rozmowa w parku | 40 |
| `rozmowa.298.08` | Skserowałeś rękę. | Olek | 22 | rozmowa w parku | 17 |
| `rozmowa.298.09` | Spytała, czy to na zajęcia. | Kacper | 21 | rozmowa w parku | 27 |
| `rozmowa.298.10` | I? | Olek | 22 | rozmowa w parku | 2 |
| `rozmowa.298.11` | Powiedziałem, że na anatomię. | Kacper | 21 | rozmowa w parku | 29 |
| `rozmowa.298.12` | Ty studiujesz prawo. | Olek | 22 | rozmowa w parku | 20 |
| `rozmowa.298.13` | Ona teraz myśli, że medycynę. Muszę się przenieść. | Kacper | 21 | rozmowa w parku | 50 |
| `rozmowa.299.01` | Słyszysz go? | Jadwiga | 70 | małżeństwo | 12 |
| `rozmowa.299.02` | Kogo? | Stefan | 73 | małżeństwo | 5 |
| `rozmowa.299.03` | Szpaka. Udaje alarm samochodowy. | Jadwiga | 70 | małżeństwo | 32 |
| `rozmowa.299.04` | To nie alarm? | Stefan | 73 | małżeństwo | 13 |
| `rozmowa.299.05` | No nie. Siedzi tam, na gałęzi. | Jadwiga | 70 | małżeństwo | 30 |
| `rozmowa.299.06` | Kurczę, a ja już chciałem dzwonić do straży. | Stefan | 73 | małżeństwo | 44 |
| `rozmowa.299.07` | Na ptaka? | Jadwiga | 70 | małżeństwo | 9 |
| `rozmowa.299.08` | Myślałem, że na passata. | Stefan | 73 | małżeństwo | 24 |
| `rozmowa.299.09` | O, teraz robi dzwonek z tramwaju. | Jadwiga | 70 | małżeństwo | 33 |
| `rozmowa.299.10` | Zdolny. | Stefan | 73 | małżeństwo | 7 |
| `rozmowa.299.11` | Zdolniejszy od twojego siostrzeńca. | Jadwiga | 70 | małżeństwo | 35 |
| `rozmowa.299.12` | Nie zaczynaj, ładnie było. | Stefan | 73 | małżeństwo | 26 |
| `rozmowa.305.01` | Słyszysz, jak szumi? | Lena | 23 | rozmowa w parku | 20 |
| `rozmowa.305.02` | No. | Staś | 24 | rozmowa w parku | 3 |
| `rozmowa.305.03` | Jak byłam mała, to myślałam, że to drzewa robią wiatr. Że machają. | Lena | 23 | rozmowa w parku | 66 |
| `rozmowa.305.04` | Logiczne. | Staś | 24 | rozmowa w parku | 9 |
| `rozmowa.305.05` | I że jak przestaną, to się zrobi duszno. | Lena | 23 | rozmowa w parku | 40 |
| `rozmowa.305.06` | Ja myślałem, że księżyc za nami jedzie. | Staś | 24 | rozmowa w parku | 39 |
| `rozmowa.305.07` | Bo jedzie. | Lena | 23 | rozmowa w parku | 10 |
| `rozmowa.305.08` | Za wszystkimi naraz? | Staś | 24 | rozmowa w parku | 20 |
| `rozmowa.305.09` | …Musi mu być ciężko. | Lena | 23 | rozmowa w parku | 20 |
| `rozmowa.305.10` | Zostajemy jeszcze? | Staś | 24 | rozmowa w parku | 18 |
| `rozmowa.305.11` | Zostajemy. | Lena | 23 | rozmowa w parku | 10 |
| `rozmowa.311.01` | Pamiętasz tę ławkę? | Emilia | 40 | małżeństwo | 19 |
| `rozmowa.311.02` | Którą? | Tomasz | 42 | małżeństwo | 6 |
| `rozmowa.311.03` | No tę. Tu mi się oświadczyłeś. | Emilia | 40 | małżeństwo | 30 |
| `rozmowa.311.04` | To było przy fontannie. | Tomasz | 42 | małżeństwo | 23 |
| `rozmowa.311.05` | Przy fontannie zgubiłeś pierścionek. Tu go znalazłeś. | Emilia | 40 | małżeństwo | 53 |
| `rozmowa.311.06` | W bucie. | Tomasz | 42 | małżeństwo | 8 |
| `rozmowa.311.07` | W bucie. Klęczałeś i nie wiedziałam, czy buta wiążesz. | Emilia | 40 | małżeństwo | 54 |
| `rozmowa.311.08` | I powiedziałaś: „no wstań już”. | Tomasz | 42 | małżeństwo | 31 |
| `rozmowa.311.09` | A ty myślałeś, że to znaczy „nie”. | Emilia | 40 | małżeństwo | 34 |
| `rozmowa.311.10` | Trzy minuty tak myślałem. Najgorsze w życiu. | Tomasz | 42 | małżeństwo | 44 |
| `rozmowa.311.11` | Podaj rękę, stary. | Emilia | 40 | małżeństwo | 18 |
| `rozmowa.312.01` | Babciu, ona zakopała orzecha. | Hania | 6 | dziecko | 29 |
| `rozmowa.312.02` | Na zimę sobie chowa. | Alina | 64 | babcia | 20 |
| `rozmowa.312.03` | A będzie pamiętać gdzie? | Hania | 6 | dziecko | 24 |
| `rozmowa.312.04` | Nie wszystkie. Z tych zapomnianych rosną drzewa. | Alina | 64 | babcia | 48 |
| `rozmowa.312.05` | To ona robi las? | Hania | 6 | dziecko | 16 |
| `rozmowa.312.06` | Trochę robi. | Alina | 64 | babcia | 12 |
| `rozmowa.312.07` | Niechcący. | Hania | 6 | dziecko | 10 |
| `rozmowa.312.08` | Niechcący. | Alina | 64 | babcia | 10 |
| `rozmowa.312.09` | A ty babciu coś zrobiłaś niechcący? | Hania | 6 | dziecko | 35 |
| `rozmowa.312.10` | …Twojego wujka. | Alina | 64 | babcia | 15 |
| `rozmowa.312.11` | Co? | Hania | 6 | dziecko | 3 |
| `rozmowa.312.12` | Ciasto, mówię. Jedz jabłko. | Alina | 64 | babcia | 27 |
| `rozmowa.321.01` | Wyprowadził się w sobotę. | Joanna | 52 | rozmowa w parku | 25 |
| `rozmowa.321.02` | I jak? | Małgosia | 50 | rozmowa w parku | 6 |
| `rozmowa.321.03` | Cicho. Zrobiłam zupę na cztery osoby, z przyzwyczajenia. | Joanna | 52 | rozmowa w parku | 56 |
| `rozmowa.321.04` | Ja po Oldze pół roku kupowałam za dużo jogurtów. | Małgosia | 50 | rozmowa w parku | 48 |
| `rozmowa.321.05` | A pranie? | Joanna | 52 | rozmowa w parku | 9 |
| `rozmowa.321.06` | Pranie przywożą, nie martw się. | Małgosia | 50 | rozmowa w parku | 31 |
| `rozmowa.321.07` | On mówi, że będzie sam prał. | Joanna | 52 | rozmowa w parku | 28 |
| `rozmowa.321.08` | Pierwszy miesiąc. | Małgosia | 50 | rozmowa w parku | 17 |
| `rozmowa.321.09` | …Zostawił kapcie. | Joanna | 52 | rozmowa w parku | 17 |
| `rozmowa.321.10` | To dobrze. Znaczy, że wróci na obiad. | Małgosia | 50 | rozmowa w parku | 37 |
| `rozmowa.333.01` | Dziwne uczucie. | Radek | 36 | małżeństwo | 15 |
| `rozmowa.333.02` | Jakie? | Aśka | 35 | małżeństwo | 6 |
| `rozmowa.333.03` | Dzieci u babci, telefon w domu, nic nie robimy. | Radek | 36 | małżeństwo | 47 |
| `rozmowa.333.04` | No. Ładnie. | Aśka | 35 | małżeństwo | 11 |
| `rozmowa.333.05` | Powinniśmy coś robić? | Radek | 36 | małżeństwo | 21 |
| `rozmowa.333.06` | Nie. | Aśka | 35 | małżeństwo | 4 |
| `rozmowa.333.07` | Mógłbym umyć samochód. | Radek | 36 | małżeństwo | 22 |
| `rozmowa.333.08` | Leż. | Aśka | 35 | małżeństwo | 4 |
| `rozmowa.333.09` | Albo okna. | Radek | 36 | małżeństwo | 10 |
| `rozmowa.333.10` | Radek. Leż. | Aśka | 35 | małżeństwo | 11 |
| `rozmowa.333.11` | …Tam jest chmura jak pralka. | Radek | 36 | małżeństwo | 28 |
| `rozmowa.333.12` | Widzisz? Już ci lepiej idzie. | Aśka | 35 | małżeństwo | 29 |
| `rozmowa.339.01` | Skręcamy tu? | Ania | 34 | para | 12 |
| `rozmowa.339.02` | Możemy. | Marcin | 36 | para | 7 |
| `rozmowa.339.03` | Ale chcesz, czy możemy? | Ania | 34 | para | 23 |
| `rozmowa.339.04` | No, obojętnie mi. | Marcin | 36 | para | 17 |
| `rozmowa.339.05` | To prosto. Kupimy po drodze chleb. | Ania | 34 | para | 34 |
| `rozmowa.339.06` | Chleb jest. | Marcin | 36 | para | 11 |
| `rozmowa.339.07` | Jest piętka. | Ania | 34 | para | 12 |
| `rozmowa.339.08` | Ja lubię piętkę. | Marcin | 36 | para | 16 |
| `rozmowa.339.09` | Wiem. Ale jutro śniadanie i będą dwie osoby, i jedna piętka. | Ania | 34 | para | 60 |
| `rozmowa.339.10` | Dobra, prosto. | Marcin | 36 | para | 14 |
| `rozmowa.339.11` | I masło. | Ania | 34 | para | 8 |
| `rozmowa.339.12` | Masło jest? | Marcin | 36 | para | 11 |
| `rozmowa.339.13` | Masła nigdy nie wiadomo. | Ania | 34 | para | 24 |
| `rozmowa.341.01` | Boli? | Sebastian | 35 | rozmowa na spacerze | 5 |
| `rozmowa.341.02` | Jak idę, to nie. Jak stanę, to tak. | Przemek | 34 | rozmowa na spacerze | 35 |
| `rozmowa.341.03` | To idź. | Sebastian | 35 | rozmowa na spacerze | 7 |
| `rozmowa.341.04` | No idę. | Przemek | 34 | rozmowa na spacerze | 7 |
| `rozmowa.341.05` | Mówiłem ci, żebyś się rozgrzał. | Sebastian | 35 | rozmowa na spacerze | 31 |
| `rozmowa.341.06` | Rozgrzałem się. | Przemek | 34 | rozmowa na spacerze | 15 |
| `rozmowa.341.07` | Paliłeś przy bramce. | Sebastian | 35 | rozmowa na spacerze | 20 |
| `rozmowa.341.08` | No… i kręciłem stopą. | Przemek | 34 | rozmowa na spacerze | 21 |
| `rozmowa.341.09` | Idź z tym do kogoś. | Sebastian | 35 | rozmowa na spacerze | 19 |
| `rozmowa.341.10` | Pójdę. W przyszłym tygodniu. Jak nie przejdzie. | Przemek | 34 | rozmowa na spacerze | 47 |
| `rozmowa.341.11` | W zeszłym roku też tak mówiłeś. | Sebastian | 35 | rozmowa na spacerze | 31 |
| `rozmowa.341.12` | Bo to jest to samo kolano. | Przemek | 34 | rozmowa na spacerze | 26 |
| `rozmowa.343.01` | Zobacz. Wyświetlił wczoraj o dwudziestej drugiej. | Wiktoria | 20 | rozmowa na spacerze | 49 |
| `rozmowa.343.02` | Może zasnął. | Zuza | 20 | rozmowa na spacerze | 12 |
| `rozmowa.343.03` | O dwudziestej trzeciej wrzucił relację. | Wiktoria | 20 | rozmowa na spacerze | 39 |
| `rozmowa.343.04` | A co wrzucił? | Zuza | 20 | rozmowa na spacerze | 13 |
| `rozmowa.343.05` | Makaron. | Wiktoria | 20 | rozmowa na spacerze | 8 |
| `rozmowa.343.06` | No to… nie wiem. Jadł. | Zuza | 20 | rozmowa na spacerze | 22 |
| `rozmowa.343.07` | Godzinę? | Wiktoria | 20 | rozmowa na spacerze | 8 |
| `rozmowa.343.08` | A co ty mu w ogóle napisałaś? | Zuza | 20 | rozmowa na spacerze | 29 |
| `rozmowa.343.09` | „Hej, co tam”. | Wiktoria | 20 | rozmowa na spacerze | 14 |
| `rozmowa.343.10` | Na to trudno odpisać. | Zuza | 20 | rozmowa na spacerze | 21 |
| `rozmowa.343.11` | Normalnie się odpisuje! „Nic, a u ciebie”. | Wiktoria | 20 | rozmowa na spacerze | 42 |
| `rozmowa.343.12` | To ty mu napisz: „fajny makaron”. | Zuza | 20 | rozmowa na spacerze | 33 |
| `rozmowa.343.13` | Nie, bo będzie, że czekam. | Wiktoria | 20 | rozmowa na spacerze | 26 |
| `rozmowa.343.14` | A nie czekasz? | Zuza | 20 | rozmowa na spacerze | 14 |
| `rozmowa.343.15` | …Daj spokój. | Wiktoria | 20 | rozmowa na spacerze | 12 |
| `rozmowa.345.01` | No i co, i co? | Piotr | 50 | rozmowa na spacerze | 14 |
| `rozmowa.345.02` | Oblałam. | Gabrysia | 18 | córka | 8 |
| `rozmowa.345.03` | Na czym? | Piotr | 50 | rozmowa na spacerze | 8 |
| `rozmowa.345.04` | Na łuku. | Gabrysia | 18 | córka | 8 |
| `rozmowa.345.05` | Na łuku to… dużo ludzi na łuku. | Piotr | 50 | rozmowa na spacerze | 31 |
| `rozmowa.345.06` | Tato, nie musisz. | Gabrysia | 18 | córka | 17 |
| `rozmowa.345.07` | Ja zdałem za czwartym. | Piotr | 50 | rozmowa na spacerze | 22 |
| `rozmowa.345.08` | Mówiłeś, że za pierwszym! | Gabrysia | 18 | córka | 25 |
| `rozmowa.345.09` | Mamie mówiłem. Nie, no, poważnie. Za czwartym. | Piotr | 50 | rozmowa na spacerze | 46 |
| `rozmowa.345.10` | Na łuku? | Gabrysia | 18 | córka | 8 |
| `rozmowa.345.11` | Raz na łuku. Raz pod prąd. | Piotr | 50 | rozmowa na spacerze | 26 |
| `rozmowa.345.12` | Tato! | Gabrysia | 18 | córka | 5 |
| `rozmowa.345.13` | Tylko kawałek. Lody chcesz? | Piotr | 50 | rozmowa na spacerze | 27 |
| `rozmowa.349.01` | Nogi mi się skończyły. | Pola | 4 | córka | 22 |
| `rozmowa.349.02` | Jeszcze kawałeczek. | Sylwek | 37 | rozmowa na spacerze | 19 |
| `rozmowa.349.03` | Jaki kawałeczek? | Pola | 4 | córka | 16 |
| `rozmowa.349.04` | Do tamtego drzewa. | Sylwek | 37 | rozmowa na spacerze | 18 |
| `rozmowa.349.05` | A potem? | Pola | 4 | córka | 8 |
| `rozmowa.349.06` | Potem do następnego. | Sylwek | 37 | rozmowa na spacerze | 20 |
| `rozmowa.349.07` | To jest dużo drzew. | Pola | 4 | córka | 19 |
| `rozmowa.349.08` | A jak pójdziemy jak dinozaury? | Sylwek | 37 | rozmowa na spacerze | 30 |
| `rozmowa.349.09` | Dinozaurom też się skończyły. | Pola | 4 | córka | 29 |
| `rozmowa.349.10` | …No chodź na barana. | Sylwek | 37 | rozmowa na spacerze | 20 |
| `rozmowa.349.11` | Na barana mogę iść daleko. | Pola | 4 | córka | 26 |
| `rozmowa.356.01` | Czekaj. | Norbert | 29 | rozmowa na spacerze | 7 |
| `rozmowa.356.02` | Co? | Sara | 28 | rozmowa na spacerze | 3 |
| `rozmowa.356.03` | Nie mam kluczy. | Norbert | 29 | rozmowa na spacerze | 15 |
| `rozmowa.356.04` | Lewa kieszeń. | Sara | 28 | rozmowa na spacerze | 13 |
| `rozmowa.356.05` | Sprawdzałem. | Norbert | 29 | rozmowa na spacerze | 12 |
| `rozmowa.356.06` | Plecak. | Sara | 28 | rozmowa na spacerze | 7 |
| `rozmowa.356.07` | Nie ma. Kurde, zostały w drzwiach. Albo u Pawła. | Norbert | 29 | rozmowa na spacerze | 48 |
| `rozmowa.356.08` | Norbert. | Sara | 28 | rozmowa na spacerze | 8 |
| `rozmowa.356.09` | Albo w kawiarni, bo wyciągałem kartę i… | Norbert | 29 | rozmowa na spacerze | 39 |
| `rozmowa.356.10` | Norbert, ja je mam. Dałeś mi, jak wiązałeś buta. | Sara | 28 | rozmowa na spacerze | 48 |
| `rozmowa.356.11` | …Czemu nie mówisz od razu? | Norbert | 29 | rozmowa na spacerze | 26 |
| `rozmowa.356.12` | Mówiłam „lewa kieszeń”. Moja. | Sara | 28 | rozmowa na spacerze | 29 |
| `rozmowa.359.01` | Dziś przynajmniej nie pada. | Janek | 24 | para | 27 |
| `rozmowa.359.02` | No. Buty mi schły do środy. | Oliwia | 23 | para | 27 |
| `rozmowa.359.03` | Przepraszam za to. | Janek | 24 | para | 18 |
| `rozmowa.359.04` | Za deszcz? | Oliwia | 23 | para | 10 |
| `rozmowa.359.05` | No… że mówiłem, że przejdzie bokiem. | Janek | 24 | para | 36 |
| `rozmowa.359.06` | Ty to tak pewnie powiedziałeś, że zostawiłam parasol. | Oliwia | 23 | para | 53 |
| `rozmowa.359.07` | Dzisiaj sprawdziłem w trzech aplikacjach. | Janek | 24 | para | 41 |
| `rozmowa.359.08` | I? | Oliwia | 23 | para | 2 |
| `rozmowa.359.09` | Dwie mówią, że nie. | Janek | 24 | para | 19 |
| `rozmowa.359.10` | A trzecia? | Oliwia | 23 | para | 10 |
| `rozmowa.359.11` | Mam dwa parasole. | Janek | 24 | para | 17 |
| `rozmowa.362.01` | Będziesz w sobotę? | Lech | 67 | rozmowa na spacerze | 18 |
| `rozmowa.362.02` | Będę. O której? | Roman | 69 | rozmowa na spacerze | 15 |
| `rozmowa.362.03` | O dwunastej. Na Bródnie. | Lech | 67 | rozmowa na spacerze | 24 |
| `rozmowa.362.04` | Coraz częściej się tam widujemy. | Roman | 69 | rozmowa na spacerze | 32 |
| `rozmowa.362.05` | No. | Lech | 67 | rozmowa na spacerze | 3 |
| `rozmowa.362.06` | Lubiłem go. Pożyczył ode mnie wiertarkę w osiemdziesiątym dziewiątym. | Roman | 69 | rozmowa na spacerze | 69 |
| `rozmowa.362.07` | Oddał? | Lech | 67 | rozmowa na spacerze | 6 |
| `rozmowa.362.08` | Nie. | Roman | 69 | rozmowa na spacerze | 4 |
| `rozmowa.362.09` | Mówił mi o tym. Że mu głupio. | Lech | 67 | rozmowa na spacerze | 29 |
| `rozmowa.362.10` | Naprawdę? …Trzeba było powiedzieć, że mam drugą. | Roman | 69 | rozmowa na spacerze | 48 |
| `rozmowa.362.11` | Pojedziemy razem? Zabiorę cię. | Lech | 67 | rozmowa na spacerze | 30 |
| `rozmowa.362.12` | Zabierz. | Roman | 69 | rozmowa na spacerze | 8 |
| `rozmowa.366.01` | Jesteś zła? | Adam | 34 | para | 11 |
| `rozmowa.366.02` | Nie. | Justyna | 33 | para | 4 |
| `rozmowa.366.03` | Brzmisz jak zła. | Adam | 34 | para | 16 |
| `rozmowa.366.04` | Nie jestem zła. Jestem zmęczona. | Justyna | 33 | para | 32 |
| `rozmowa.366.05` | Bo nie zadzwoniłem? | Adam | 34 | para | 19 |
| `rozmowa.366.06` | Nie chodzi o telefon. | Justyna | 33 | para | 21 |
| `rozmowa.366.07` | To o co? | Adam | 34 | para | 8 |
| `rozmowa.366.08` | …O to, że czekałam z kolacją. I zrobiłam ten makaron, wiesz. I potem jadłam sama. | Justyna | 33 | para | 81 |
| `rozmowa.366.09` | Przepraszam. | Adam | 34 | para | 12 |
| `rozmowa.366.10` | No. | Justyna | 33 | para | 3 |
| `rozmowa.366.11` | Dobry był? | Adam | 34 | para | 10 |
| `rozmowa.366.12` | Bardzo dobry. Zostało ci. | Justyna | 33 | para | 25 |
| `rozmowa.371.01` | Ile dzisiaj usiadłaś? | Edyta | 39 | pielęgniarka | 21 |
| `rozmowa.371.02` | Raz. Na trzy minuty. | Oksana | 37 | pielęgniarka | 20 |
| `rozmowa.371.03` | Ja jadłam kanapkę na schodach. | Edyta | 39 | pielęgniarka | 30 |
| `rozmowa.371.04` | Pan z siódemki pytał o ciebie. | Oksana | 37 | pielęgniarka | 30 |
| `rozmowa.371.05` | Co chciał? | Edyta | 39 | pielęgniarka | 10 |
| `rozmowa.371.06` | Nic. Mówi, że masz ciepłe ręce. | Oksana | 37 | pielęgniarka | 31 |
| `rozmowa.371.07` | …No proszę. | Edyta | 39 | pielęgniarka | 11 |
| `rozmowa.371.08` | I że zupa zimna. | Oksana | 37 | pielęgniarka | 16 |
| `rozmowa.371.09` | O, to już on. | Edyta | 39 | pielęgniarka | 13 |
| `rozmowa.371.10` | Jutro masz? | Oksana | 37 | pielęgniarka | 11 |
| `rozmowa.371.11` | Jutro śpię. Do oporu. | Edyta | 39 | pielęgniarka | 21 |
| `rozmowa.371.12` | Śpij za mnie też. | Oksana | 37 | pielęgniarka | 17 |
| `rozmowa.389.01` | Ma ktoś ładowarkę? | Oskar | 19 | rozmowa w parku | 18 |
| `rozmowa.389.02` | Mam, ale tę grubą. | Lena | 19 | rozmowa w parku | 18 |
| `rozmowa.389.03` | Cienką potrzebuję. | Oskar | 19 | rozmowa w parku | 18 |
| `rozmowa.389.04` | Teraz wszystkie są takie same. | Kuba | 20 | rozmowa w parku | 30 |
| `rozmowa.389.05` | Mój nie jest teraz. Mój jest z wtedy. | Oskar | 19 | rozmowa w parku | 37 |
| `rozmowa.389.06` | Ile masz procent? | Lena | 19 | rozmowa w parku | 17 |
| `rozmowa.389.07` | Cztery. I bilet mam w telefonie. | Oskar | 19 | rozmowa w parku | 32 |
| `rozmowa.389.08` | To zrób zrzut ekranu. | Kuba | 20 | rozmowa w parku | 21 |
| `rozmowa.389.09` | I co mi da zrzut ekranu, jak mi padnie ekran? | Oskar | 19 | rozmowa w parku | 45 |
| `rozmowa.389.10` | …No tak. | Kuba | 20 | rozmowa w parku | 8 |
| `rozmowa.389.11` | Wyślij mi, ja pokażę za ciebie. | Lena | 19 | rozmowa w parku | 31 |
| `rozmowa.389.12` | O, i to jest pomysł. Trzy procent, szybko. | Oskar | 19 | rozmowa w parku | 42 |
| `rozmowa.391.01` | To co, pizza? | Igor | 23 | rozmowa w parku | 13 |
| `rozmowa.391.02` | Pizza była wczoraj. | Natan | 23 | rozmowa w parku | 19 |
| `rozmowa.391.03` | Ja mogę pizzę. | Bruno | 24 | rozmowa w parku | 14 |
| `rozmowa.391.04` | Ty zawsze możesz pizzę. | Natan | 23 | rozmowa w parku | 23 |
| `rozmowa.391.05` | To kebab. | Igor | 23 | rozmowa w parku | 9 |
| `rozmowa.391.06` | Lessi? | Bruno | 24 | rozmowa w parku | 6 |
| `rozmowa.391.07` | Tam teraz kolejka na pół ulicy. | Natan | 23 | rozmowa w parku | 31 |
| `rozmowa.391.08` | Szybko idzie. | Igor | 23 | rozmowa w parku | 13 |
| `rozmowa.391.09` | Ostatnio staliśmy czterdzieści minut. | Natan | 23 | rozmowa w parku | 37 |
| `rozmowa.391.10` | I było warto. | Bruno | 24 | rozmowa w parku | 13 |
| `rozmowa.391.11` | …Było warto. | Natan | 23 | rozmowa w parku | 12 |
| `rozmowa.391.12` | To idziemy, zanim ktoś znowu coś powie. | Igor | 23 | rozmowa w parku | 39 |
| `rozmowa.393.01` | I co? | Bożena | 48 | siostra | 5 |
| `rozmowa.393.02` | Czysto. | Hanka | 44 | rozmowa w parku | 7 |
| `rozmowa.393.03` | Czysto czysto? | Bożena | 48 | siostra | 14 |
| `rozmowa.393.04` | Czysto. Za rok kontrola. | Hanka | 44 | rozmowa w parku | 24 |
| `rozmowa.393.05` | O Jezu. O Jezu, Hanka. | Bożena | 48 | siostra | 22 |
| `rozmowa.393.06` | No nie płacz. | Hanka | 44 | rozmowa w parku | 13 |
| `rozmowa.393.07` | Nie płaczę. Od rana mam tak ściśnięte tutaj. | Bożena | 48 | siostra | 44 |
| `rozmowa.393.08` | Ja też. | Hanka | 44 | rozmowa w parku | 7 |
| `rozmowa.393.09` | Mamie mówiłaś? | Bożena | 48 | siostra | 14 |
| `rozmowa.393.10` | Jeszcze nie. Chciałam najpierw usiąść. | Hanka | 44 | rozmowa w parku | 38 |
| `rozmowa.393.11` | To siedzimy. Ile chcesz. | Bożena | 48 | siostra | 24 |
| `rozmowa.394.01` | To był gol! | Franek | 9 | dziecko | 11 |
| `rozmowa.394.02` | Nie był, bo plecak był przesunięty. | Alan | 10 | dziecko | 35 |
| `rozmowa.394.03` | Kto przesunął? | Franek | 9 | dziecko | 14 |
| `rozmowa.394.04` | Wiatr. | Alan | 10 | dziecko | 6 |
| `rozmowa.394.05` | Plecaka nie przesuwa wiatr. | Zuzia | 9 | dziecko | 27 |
| `rozmowa.394.06` | Mojego przesuwa, bo jest lekki. | Alan | 10 | dziecko | 31 |
| `rozmowa.394.07` | Bo nie nosisz książek. | Zuzia | 9 | dziecko | 22 |
| `rozmowa.394.08` | Czyli gol! | Franek | 9 | dziecko | 10 |
| `rozmowa.394.09` | Pół gola. | Alan | 10 | dziecko | 9 |
| `rozmowa.394.10` | Nie ma pół gola. Jest gol i gramy do pięciu. | Zuzia | 9 | dziecko | 44 |
| `rozmowa.394.11` | Ile jest? | Franek | 9 | dziecko | 9 |
| `rozmowa.394.12` | Nie wiem. Trzy do coś. | Zuzia | 9 | dziecko | 22 |
| `rozmowa.397.01` | A w siedemdziesiątym dziewiątym? | Regina | 72 | rozmowa w parku | 32 |
| `rozmowa.397.02` | O, w siedemdziesiątym dziewiątym to było. | Lucjan | 74 | rozmowa w parku | 41 |
| `rozmowa.397.03` | Drzwi od klatki nie szło otworzyć. | Władek | 76 | rozmowa w parku | 34 |
| `rozmowa.397.04` | My przez okno wychodzili. Z parteru. | Regina | 72 | rozmowa w parku | 36 |
| `rozmowa.397.05` | Do pracy szedłem trzy godziny. | Lucjan | 74 | rozmowa w parku | 30 |
| `rozmowa.397.06` | I co, ktoś był? | Władek | 76 | rozmowa w parku | 15 |
| `rozmowa.397.07` | Portier. Mówi: „a pan po co?” | Lucjan | 74 | rozmowa w parku | 29 |
| `rozmowa.397.08` | Dzieci sanki miały do marca. | Regina | 72 | rozmowa w parku | 28 |
| `rozmowa.397.09` | Teraz to spadnie i nie ma. | Władek | 76 | rozmowa w parku | 26 |
| `rozmowa.397.10` | Spadnie i nie ma. A człowiek potem opowiada. | Regina | 72 | rozmowa w parku | 44 |
| `rozmowa.406.01` | No i tak to jest. | Adam | 53 | rozmowa w parku | 17 |
| `rozmowa.406.02` | No. | Sławek | 55 | rozmowa w parku | 3 |
| `rozmowa.406.03` | A u ciebie? | Adam | 53 | rozmowa w parku | 11 |
| `rozmowa.406.04` | Po staremu. | Sławek | 55 | rozmowa w parku | 11 |
| `rozmowa.406.05` | To dobrze. | Adam | 53 | rozmowa w parku | 10 |
| `rozmowa.406.06` | No, nie najgorzej. | Sławek | 55 | rozmowa w parku | 18 |
| `rozmowa.406.07` | …Ciepło dzisiaj. | Adam | 53 | rozmowa w parku | 16 |
| `rozmowa.406.08` | Ma być jeszcze jutro. | Sławek | 55 | rozmowa w parku | 21 |
| `rozmowa.406.09` | To dobrze. | Adam | 53 | rozmowa w parku | 10 |
| `rozmowa.406.10` | No. | Sławek | 55 | rozmowa w parku | 3 |
| `rozmowa.406.11` | To co, idziemy? | Adam | 53 | rozmowa w parku | 15 |
| `rozmowa.406.12` | Posiedźmy jeszcze. Fajnie się gada. | Sławek | 55 | rozmowa w parku | 35 |
| `rozmowa.419.01` | Tato, rusza się. | Hela | 6 | dziecko | 16 |
| `rozmowa.419.02` | Pokaż. O, faktycznie. | Marcin | 35 | tata | 21 |
| `rozmowa.419.03` | Jak wypadnie w przedszkolu, to czyj będzie? | Hela | 6 | dziecko | 43 |
| `rozmowa.419.04` | Twój. Pani schowa. | Marcin | 35 | tata | 18 |
| `rozmowa.419.05` | A jak połknę? | Hela | 6 | dziecko | 13 |
| `rozmowa.419.06` | To też twój. | Marcin | 35 | tata | 12 |
| `rozmowa.419.07` | Ale wróżka go nie znajdzie. | Hela | 6 | dziecko | 27 |
| `rozmowa.419.08` | Napiszemy jej kartkę. | Marcin | 35 | tata | 21 |
| `rozmowa.419.09` | Ty napiszesz. Ja narysuję, gdzie jest. | Hela | 6 | dziecko | 38 |
| `rozmowa.420.01` | Mama mówi, że cię przerosnę. | Amelia | 12 | dziecko | 28 |
| `rozmowa.420.02` | Możliwe. | Daniel | 43 | tata | 8 |
| `rozmowa.420.03` | I co wtedy? | Amelia | 12 | dziecko | 11 |
| `rozmowa.420.04` | Będziesz mi zdejmować rzeczy z szafy. | Daniel | 43 | tata | 37 |
| `rozmowa.420.05` | Teraz ty mi zdejmujesz. | Amelia | 12 | dziecko | 23 |
| `rozmowa.420.06` | No to się wyrówna. | Daniel | 43 | tata | 18 |
| `rozmowa.420.07` | A jak będziesz stary, to się zmniejszysz? | Amelia | 12 | dziecko | 41 |
| `rozmowa.420.08` | Trochę. Dziadek się zmniejszył. | Daniel | 43 | tata | 31 |
| `rozmowa.420.09` | Dziadek był jeszcze wyższy?! | Amelia | 12 | dziecko | 28 |
| `rozmowa.420.10` | O głowę. Tak go przynajmniej pamiętam. | Daniel | 43 | tata | 38 |
| `rozmowa.421.01` | Mama mówiła, że była kartkówka. | Rafał | 45 | tata | 31 |
| `rozmowa.421.02` | Była. | Martyna | 14 | dziecko | 5 |
| `rozmowa.421.03` | I? | Rafał | 45 | tata | 2 |
| `rozmowa.421.04` | Możemy o tym nie gadać? | Martyna | 14 | dziecko | 23 |
| `rozmowa.421.05` | Możemy. | Rafał | 45 | tata | 7 |
| `rozmowa.421.06` | …Dwa. | Martyna | 14 | dziecko | 5 |
| `rozmowa.421.07` | Okej. | Rafał | 45 | tata | 5 |
| `rozmowa.421.08` | Nie krzyczysz? | Martyna | 14 | dziecko | 14 |
| `rozmowa.421.09` | A chcesz? | Rafał | 45 | tata | 9 |
| `rozmowa.421.10` | Nie. Ja to umiem, tylko jak ona chodzi między ławkami, to mi wszystko ucieka. | Martyna | 14 | dziecko | 77 |
| `rozmowa.421.11` | Miałem tak z chemią. | Rafał | 45 | tata | 20 |
| `rozmowa.421.12` | I co zrobiłeś? | Martyna | 14 | dziecko | 14 |
| `rozmowa.421.13` | Usiadłem z tyłu. Ale to nie był najlepszy pomysł. Chodź, wieczorem zrobimy trzy zadania i tyle. | Rafał | 45 | tata | 95 |
| `rozmowa.422.01` | Sprawdziłaś, czy tam jest gaz? | Zenon | 58 | tata | 30 |
| `rozmowa.422.02` | Prąd jest, tato. | Karolina | 27 | rozmowa w parku | 16 |
| `rozmowa.422.03` | A okna szczelne? | Zenon | 58 | tata | 16 |
| `rozmowa.422.04` | Szczelne. | Karolina | 27 | rozmowa w parku | 9 |
| `rozmowa.422.05` | A sąsiedzi? | Zenon | 58 | tata | 11 |
| `rozmowa.422.06` | Też szczelni. | Karolina | 27 | rozmowa w parku | 13 |
| `rozmowa.422.07` | No śmiej się. Wiertarkę ci przywiozę. | Zenon | 58 | tata | 37 |
| `rozmowa.422.08` | Po co mi wiertarka? | Karolina | 27 | rozmowa w parku | 19 |
| `rozmowa.422.09` | Na obrazek, na półkę. Sama nie wywiercisz. | Zenon | 58 | tata | 42 |
| `rozmowa.422.10` | To przyjedziesz i wywiercisz? | Karolina | 27 | rozmowa w parku | 29 |
| `rozmowa.422.11` | W sobotę mogę. W niedzielę też mogę. | Zenon | 58 | tata | 36 |
| `rozmowa.423.01` | Ty masz mój płaszcz? | Beata | 49 | mama | 20 |
| `rozmowa.423.02` | Pożyczyłam. | Łucja | 19 | rozmowa na spacerze | 11 |
| `rozmowa.423.03` | Kiedy? | Beata | 49 | mama | 6 |
| `rozmowa.423.04` | W październiku. | Łucja | 19 | rozmowa na spacerze | 15 |
| `rozmowa.423.05` | Szukałam go całą zimę! | Beata | 49 | mama | 22 |
| `rozmowa.423.06` | Przecież mówiłaś, że go nie nosisz. | Łucja | 19 | rozmowa na spacerze | 35 |
| `rozmowa.423.07` | Bo nie mogłam znaleźć! | Beata | 49 | mama | 22 |
| `rozmowa.423.08` | …Chcesz teraz? | Łucja | 19 | rozmowa na spacerze | 14 |
| `rozmowa.423.09` | Nie. Dobrze ci w nim. Tylko guzik przyszyj. | Beata | 49 | mama | 43 |
| `rozmowa.423.10` | A pokażesz mi jak? | Łucja | 19 | rozmowa na spacerze | 18 |
| `rozmowa.424.01` | I znowu się zgodziłam. | Danuta | 56 | mama | 22 |
| `rozmowa.424.02` | Na co? | Aneta | 31 | rozmowa w parku | 6 |
| `rozmowa.424.03` | Na święta u nas. Dla wszystkich. | Danuta | 56 | mama | 32 |
| `rozmowa.424.04` | Mamo, w tamtym roku płakałaś w spiżarni. | Aneta | 31 | rozmowa w parku | 40 |
| `rozmowa.424.05` | Bo cebula tam stoi. | Danuta | 56 | mama | 19 |
| `rozmowa.424.06` | Mamo. | Aneta | 31 | rozmowa w parku | 5 |
| `rozmowa.424.07` | No dobrze, płakałam. Ale jak ja im powiem? | Danuta | 56 | mama | 42 |
| `rozmowa.424.08` | Normalnie. „W tym roku nie dam rady”. | Aneta | 31 | rozmowa w parku | 37 |
| `rozmowa.424.09` | Powiedz ty jeszcze raz, ja zapamiętam. | Danuta | 56 | mama | 38 |
| `rozmowa.424.10` | „W tym roku nie dam rady”. | Aneta | 31 | rozmowa w parku | 26 |
| `rozmowa.424.11` | Ładnie to mówisz. Ty zadzwoń. | Danuta | 56 | mama | 29 |
| `rozmowa.425.01` | Dostałam! | Gaja | 17 | dziecko | 9 |
| `rozmowa.425.02` | Naprawdę? Tę w lodziarni? | Joanna | 44 | mama | 25 |
| `rozmowa.425.03` | Od poniedziałku. Na próbę. | Gaja | 17 | dziecko | 26 |
| `rozmowa.425.04` | A umowa? | Joanna | 44 | mama | 8 |
| `rozmowa.425.05` | No… mówiła, że będzie. | Gaja | 17 | dziecko | 22 |
| `rozmowa.425.06` | To poproś, żeby była w poniedziałek. | Joanna | 44 | mama | 36 |
| `rozmowa.425.07` | A jak się obrazi? | Gaja | 17 | dziecko | 17 |
| `rozmowa.425.08` | To dobrze, że się obrazi przed, a nie po. | Joanna | 44 | mama | 41 |
| `rozmowa.425.09` | Pójdziesz ze mną? | Gaja | 17 | dziecko | 17 |
| `rozmowa.425.10` | Pójdę na lody. Usiądę obok. Nie będę się odzywać. | Joanna | 44 | mama | 49 |
| `rozmowa.425.11` | Będziesz. | Gaja | 17 | dziecko | 9 |
| `rozmowa.427.01` | Wolniej, Irmina. | Czesława | 74 | rozmowa na spacerze | 16 |
| `rozmowa.427.02` | Ja idę wolno. | Irmina | 71 | rozmowa na spacerze | 13 |
| `rozmowa.427.03` | To jeszcze wolniej. | Czesława | 74 | rozmowa na spacerze | 19 |
| `rozmowa.427.04` | Mój Staszek tak biegał, że się nauczyłam. | Irmina | 71 | rozmowa na spacerze | 41 |
| `rozmowa.427.05` | A mój to stawał przy każdej wystawie. | Czesława | 74 | rozmowa na spacerze | 37 |
| `rozmowa.427.06` | I co oglądał? | Irmina | 71 | rozmowa na spacerze | 13 |
| `rozmowa.427.07` | Śruby. Wszędzie znalazł śruby. | Czesława | 74 | rozmowa na spacerze | 30 |
| `rozmowa.427.08` | …Nakrywam czasem dla dwojga jeszcze. | Irmina | 71 | rozmowa na spacerze | 36 |
| `rozmowa.427.09` | Ja też. Potem mówię: a, niech stoi. | Czesława | 74 | rozmowa na spacerze | 35 |
| `rozmowa.427.10` | Przyjdź w niedzielę. To nie będzie stało na darmo. | Irmina | 71 | rozmowa na spacerze | 50 |
| `rozmowa.428.01` | Na marzec. | Halina | 73 | rozmowa w parku | 10 |
| `rozmowa.428.02` | Który marzec? | Leokadia | 76 | rozmowa w parku | 13 |
| `rozmowa.428.03` | No właśnie zapytałam. Przyszły, ale nie ten. | Halina | 73 | rozmowa w parku | 44 |
| `rozmowa.428.04` | A co ci jest? | Leokadia | 76 | rozmowa w parku | 13 |
| `rozmowa.428.05` | Biodro. | Halina | 73 | rozmowa w parku | 7 |
| `rozmowa.428.06` | Do marca samo przejdzie. Albo nie przejdzie. | Leokadia | 76 | rozmowa w parku | 44 |
| `rozmowa.428.07` | Pani mówi: „a nie może pani wcześniej przyjść, jak będzie okienko”? | Halina | 73 | rozmowa w parku | 67 |
| `rozmowa.428.08` | Możesz? | Leokadia | 76 | rozmowa w parku | 7 |
| `rozmowa.428.09` | Przez okienko to ja już nigdzie nie wejdę. | Halina | 73 | rozmowa w parku | 42 |
| `rozmowa.428.10` | Oj, Halina. Chodź, pójdziemy razem zapytać. | Leokadia | 76 | rozmowa w parku | 43 |
| `rozmowa.429.01` | Ile dajesz mąki? | Zofia | 72 | rozmowa w parku | 16 |
| `rozmowa.429.02` | Ile weźmie. | Genowefa | 78 | rozmowa w parku | 11 |
| `rozmowa.429.03` | Ale tak w szklankach. | Zofia | 72 | rozmowa w parku | 21 |
| `rozmowa.429.04` | No… do momentu. | Genowefa | 78 | rozmowa w parku | 15 |
| `rozmowa.429.05` | Do jakiego? | Zofia | 72 | rozmowa w parku | 11 |
| `rozmowa.429.06` | Aż jest dobre. | Genowefa | 78 | rozmowa w parku | 14 |
| `rozmowa.429.07` | Genia, ja od czterdziestu lat próbuję od ciebie ten przepis wyciągnąć. | Zofia | 72 | rozmowa w parku | 70 |
| `rozmowa.429.08` | Bo ja ci mówię, a ty liczysz. | Genowefa | 78 | rozmowa w parku | 29 |
| `rozmowa.429.09` | To ja przyjdę i popatrzę. | Zofia | 72 | rozmowa w parku | 25 |
| `rozmowa.429.10` | Przyjdź. Ziemniaki obierzesz. | Genowefa | 78 | rozmowa w parku | 29 |
| `rozmowa.431.01` | Czterdzieści osiem. | Tadeusz | 75 | małżeństwo | 19 |
| `rozmowa.431.02` | Siedem. | Helena | 72 | małżeństwo | 7 |
| `rozmowa.431.03` | Osiem. Siedemdziesiąty siódmy. | Tadeusz | 75 | małżeństwo | 30 |
| `rozmowa.431.04` | Ślub był w siedemdziesiątym ósmym. | Helena | 72 | małżeństwo | 34 |
| `rozmowa.431.05` | A ja liczę od tramwaju. | Tadeusz | 75 | małżeństwo | 23 |
| `rozmowa.431.06` | Od jakiego tramwaju? | Helena | 72 | małżeństwo | 20 |
| `rozmowa.431.07` | Co mi stanęłaś na nogę. | Tadeusz | 75 | małżeństwo | 23 |
| `rozmowa.431.08` | To ty mi stanąłeś! | Helena | 72 | małżeństwo | 18 |
| `rozmowa.431.09` | Czterdzieści osiem lat się o to kłócimy. | Tadeusz | 75 | małżeństwo | 40 |
| `rozmowa.431.10` | …No, czyli jednak osiem. | Helena | 72 | małżeństwo | 24 |
| `rozmowa.432.01` | Wziąłeś te białe? | Józefa | 77 | małżeństwo | 17 |
| `rozmowa.432.02` | Wziąłem. | Wacek | 79 | małżeństwo | 8 |
| `rozmowa.432.03` | Które białe? | Józefa | 77 | małżeństwo | 12 |
| `rozmowa.432.04` | No białe. | Wacek | 79 | małżeństwo | 9 |
| `rozmowa.432.05` | Są dwa białe. Okrągłe i podłużne. | Józefa | 77 | małżeństwo | 33 |
| `rozmowa.432.06` | To jedne i drugie. | Wacek | 79 | małżeństwo | 18 |
| `rozmowa.432.07` | Podłużne są moje! | Józefa | 77 | małżeństwo | 17 |
| `rozmowa.432.08` | …A na co są? | Wacek | 79 | małżeństwo | 12 |
| `rozmowa.432.09` | Na stawy. | Józefa | 77 | małżeństwo | 9 |
| `rozmowa.432.10` | A widzisz, a ja się dziwię, że mnie dzisiaj nie bolą. | Wacek | 79 | małżeństwo | 53 |
| `rozmowa.432.11` | Dzwonimy do pani doktor. Chodź. Ale już. | Józefa | 77 | małżeństwo | 40 |
| `rozmowa.433.01` | Zdejmij to. | Ludmiła | 70 | małżeństwo | 11 |
| `rozmowa.433.02` | Czemu? Elegancko. | Czesław | 74 | małżeństwo | 17 |
| `rozmowa.433.03` | Wyglądasz jak na wczasach. | Ludmiła | 70 | małżeństwo | 26 |
| `rozmowa.433.04` | A nie jesteśmy? | Czesław | 74 | małżeństwo | 15 |
| `rozmowa.433.05` | Idziemy do przychodni. | Ludmiła | 70 | małżeństwo | 22 |
| `rozmowa.433.06` | To niech wiedzą, że mam humor. | Czesław | 74 | małżeństwo | 30 |
| `rozmowa.433.07` | Ludzie patrzą. | Ludmiła | 70 | małżeństwo | 14 |
| `rozmowa.433.08` | Pani w kiosku powiedziała, że mi do twarzy. | Czesław | 74 | małżeństwo | 43 |
| `rozmowa.433.09` | Która pani? | Ludmiła | 70 | małżeństwo | 11 |
| `rozmowa.433.10` | Ta miła. | Czesław | 74 | małżeństwo | 8 |
| `rozmowa.433.11` | …Popraw go chociaż. Krzywo masz. O, teraz dobrze. | Ludmiła | 70 | małżeństwo | 49 |
| `rozmowa.435.01` | Słyszysz? Grają. | Zygmunt | 71 | małżeństwo | 16 |
| `rozmowa.435.02` | Gdzie? | Aurelia | 69 | małżeństwo | 6 |
| `rozmowa.435.03` | Tam, z auta. O, przejechało. | Zygmunt | 71 | małżeństwo | 28 |
| `rozmowa.435.04` | To było to, co na weselu Krysi? | Aurelia | 69 | małżeństwo | 31 |
| `rozmowa.435.05` | To było to, co na naszym. | Zygmunt | 71 | małżeństwo | 25 |
| `rozmowa.435.06` | Na naszym orkiestra się upiła. | Aurelia | 69 | małżeństwo | 30 |
| `rozmowa.435.07` | Ale najpierw zagrała. | Zygmunt | 71 | małżeństwo | 21 |
| `rozmowa.435.08` | Ty wtedy zatańczyłeś z moją mamą trzy razy. | Aurelia | 69 | małżeństwo | 43 |
| `rozmowa.435.09` | Bałem się jej odmówić. | Zygmunt | 71 | małżeństwo | 22 |
| `rozmowa.435.10` | Ja też się bałam. | Aurelia | 69 | małżeństwo | 17 |
| `rozmowa.437.01` | Schudłeś. | Bogumiła | 62 | mama | 9 |
| `rozmowa.437.02` | Przytyłem, mamo. Cztery kilo. | Artur | 36 | rozmowa na spacerze | 29 |
| `rozmowa.437.03` | To źle przytyłeś. Na twarzy nie widać. | Bogumiła | 62 | mama | 38 |
| `rozmowa.437.04` | A gdzie ma być widać? | Artur | 36 | rozmowa na spacerze | 21 |
| `rozmowa.437.05` | Gotujesz sobie? | Bogumiła | 62 | mama | 15 |
| `rozmowa.437.06` | Gotuję. | Artur | 36 | rozmowa na spacerze | 7 |
| `rozmowa.437.07` | Co? | Bogumiła | 62 | mama | 3 |
| `rozmowa.437.08` | Ryż. | Artur | 36 | rozmowa na spacerze | 4 |
| `rozmowa.437.09` | Sam ryż? | Bogumiła | 62 | mama | 8 |
| `rozmowa.437.10` | Z sosem. | Artur | 36 | rozmowa na spacerze | 8 |
| `rozmowa.437.11` | Jakim sosem, Artur? | Bogumiła | 62 | mama | 19 |
| `rozmowa.437.12` | …Sojowym. | Artur | 36 | rozmowa na spacerze | 9 |
| `rozmowa.437.13` | Jezus Maria. W niedzielę o pierwszej. | Bogumiła | 62 | mama | 37 |
| `rozmowa.438.01` | I wtedy budujesz bazę, ale nie za dużą. | Tymoteusz | 13 | dziecko | 39 |
| `rozmowa.438.02` | A czemu nie za dużą? | Monika | 42 | mama | 20 |
| `rozmowa.438.03` | Bo cię znajdą. | Tymoteusz | 13 | dziecko | 14 |
| `rozmowa.438.04` | Kto? | Monika | 42 | mama | 4 |
| `rozmowa.438.05` | No inni. Zwykle Kacper. | Tymoteusz | 13 | dziecko | 23 |
| `rozmowa.438.06` | Ten Kacper z drugiego piętra? | Monika | 42 | mama | 29 |
| `rozmowa.438.07` | On w grze jest całkiem inny. | Tymoteusz | 13 | dziecko | 28 |
| `rozmowa.438.08` | A ty jaki jesteś w grze? | Monika | 42 | mama | 24 |
| `rozmowa.438.09` | …Taki, co nikogo nie zostawia. | Tymoteusz | 13 | dziecko | 30 |
| `rozmowa.438.10` | To taki sam. | Monika | 42 | mama | 12 |
| `rozmowa.438.11` | Mamo, nie przy ludziach. | Tymoteusz | 13 | dziecko | 24 |
| `rozmowa.439.01` | Babciu, a skąd wiedziałaś, że to dziadek? | Nela | 24 | rozmowa w parku | 41 |
| `rozmowa.439.02` | Nie wiedziałam. | Stanisława | 76 | babcia | 15 |
| `rozmowa.439.03` | Jak to? | Nela | 24 | rozmowa w parku | 7 |
| `rozmowa.439.04` | Był taki Jurek. Ten to grał na akordeonie. | Stanisława | 76 | babcia | 42 |
| `rozmowa.439.05` | I co z Jurkiem? | Nela | 24 | rozmowa w parku | 15 |
| `rozmowa.439.06` | Nic. Grał. A dziadek przyszedł, jak miałam grypę, i umył okna. | Stanisława | 76 | babcia | 62 |
| `rozmowa.439.07` | Okna? | Nela | 24 | rozmowa w parku | 5 |
| `rozmowa.439.08` | Nie wiedział, co powiedzieć, to umył okna. | Stanisława | 76 | babcia | 42 |
| `rozmowa.439.09` | To jest piękne. | Nela | 24 | rozmowa w parku | 15 |
| `rozmowa.439.10` | Smugi zostawił. Ale trzy miesiące nie zmywałam. | Stanisława | 76 | babcia | 47 |
| `rozmowa.440.01` | Babciu, masz tu sto czterdzieści siedem nieodczytanych. | Inka | 22 | rozmowa w parku | 55 |
| `rozmowa.440.02` | Bo ja czytam z wierzchu. | Urszula | 73 | babcia | 24 |
| `rozmowa.440.03` | A to kto? „Generał Robert”? | Inka | 22 | rozmowa w parku | 27 |
| `rozmowa.440.04` | Napisał, że jestem piękna. | Urszula | 73 | babcia | 26 |
| `rozmowa.440.05` | Babciu, on chce pieniędzy. | Inka | 22 | rozmowa w parku | 26 |
| `rozmowa.440.06` | Wiem. Trzeci taki. | Urszula | 73 | babcia | 18 |
| `rozmowa.440.07` | I co mu piszesz? | Inka | 22 | rozmowa w parku | 16 |
| `rozmowa.440.08` | Pytam, jak zdrowie. Pisze już dwa miesiące. | Urszula | 73 | babcia | 43 |
| `rozmowa.440.09` | I nic mu nie wysłałaś? | Inka | 22 | rozmowa w parku | 22 |
| `rozmowa.440.10` | Przepis na sernik. | Urszula | 73 | babcia | 18 |
| `rozmowa.441.01` | Oczko zgubiłaś. | Rozalia | 70 | babcia | 15 |
| `rozmowa.441.02` | Gdzie? | Dorota | 28 | rozmowa w parku | 6 |
| `rozmowa.441.03` | Tu. Trzy rzędy temu. | Rozalia | 70 | babcia | 20 |
| `rozmowa.441.04` | To co, pruć? | Dorota | 28 | rozmowa w parku | 12 |
| `rozmowa.441.05` | Można pruć. Można powiedzieć, że wzór. | Rozalia | 70 | babcia | 38 |
| `rozmowa.441.06` | Ty prujesz? | Dorota | 28 | rozmowa w parku | 11 |
| `rozmowa.441.07` | Ja kiedyś prułam. Teraz wszystko jest wzór. | Rozalia | 70 | babcia | 43 |
| `rozmowa.441.08` | To ma być szalik dla Michała. | Dorota | 28 | rozmowa w parku | 29 |
| `rozmowa.441.09` | To pruj. Pierwszy szalik musi być równy. | Rozalia | 70 | babcia | 40 |
| `rozmowa.441.10` | A drugi? | Dorota | 28 | rozmowa w parku | 8 |
| `rozmowa.441.11` | Jak będzie nosił pierwszy, to drugi już wszystko zniesie. | Rozalia | 70 | babcia | 57 |
| `rozmowa.442.01` | W sobotę bym pojechał. | Mariusz | 48 | tata | 22 |
| `rozmowa.442.02` | Na ryby? | Wiktor | 20 | rozmowa na spacerze | 8 |
| `rozmowa.442.03` | No. Jakbyś chciał. | Mariusz | 48 | tata | 18 |
| `rozmowa.442.04` | O której? | Wiktor | 20 | rozmowa na spacerze | 9 |
| `rozmowa.442.05` | Czwarta. | Mariusz | 48 | tata | 8 |
| `rozmowa.442.06` | Po południu? | Wiktor | 20 | rozmowa na spacerze | 12 |
| `rozmowa.442.07` | Wiktor. | Mariusz | 48 | tata | 7 |
| `rozmowa.442.08` | Ja o czwartej to wracam, tato. | Wiktor | 20 | rozmowa na spacerze | 30 |
| `rozmowa.442.09` | To wrócisz i pojedziemy. Pośpisz w aucie. | Mariusz | 48 | tata | 41 |
| `rozmowa.442.10` | …A kanapki będą? | Wiktor | 20 | rozmowa na spacerze | 16 |
| `rozmowa.442.11` | Z jajkiem. I herbata z termosu. | Mariusz | 48 | tata | 31 |
| `rozmowa.442.12` | Dobra. | Wiktor | 20 | rozmowa na spacerze | 6 |
| `rozmowa.443.01` | Tato, a kiedy ty zacząłeś się golić? | Filip | 15 | dziecko | 36 |
| `rozmowa.443.02` | Czemu pytasz? | Jarosław | 46 | tata | 13 |
| `rozmowa.443.03` | Tak pytam. | Filip | 15 | dziecko | 10 |
| `rozmowa.443.04` | Pokaż. …O. | Jarosław | 46 | tata | 10 |
| `rozmowa.443.05` | Nie przy ludziach! | Filip | 15 | dziecko | 18 |
| `rozmowa.443.06` | No jest coś. Widać. | Jarosław | 46 | tata | 19 |
| `rozmowa.443.07` | Naprawdę widać? | Filip | 15 | dziecko | 15 |
| `rozmowa.443.08` | Pod światło. Kupimy ci maszynkę. | Jarosław | 46 | tata | 32 |
| `rozmowa.443.09` | Ale mamie nie mów. | Filip | 15 | dziecko | 18 |
| `rozmowa.443.10` | Mama widziała w zeszłym tygodniu. Płakała. | Jarosław | 46 | tata | 42 |
| `rozmowa.444.01` | Tato, on tak skoczył, że w ogóle. | Szymek | 9 | dziecko | 33 |
| `rozmowa.444.02` | Widziałem. | Kamil | 38 | tata | 10 |
| `rozmowa.444.03` | Ty też umiałeś? | Szymek | 9 | dziecko | 15 |
| `rozmowa.444.04` | Umiałem trochę. Dawno. | Kamil | 38 | tata | 22 |
| `rozmowa.444.05` | Pokaż. | Szymek | 9 | dziecko | 6 |
| `rozmowa.444.06` | Teraz? Mam kolano. | Kamil | 38 | tata | 18 |
| `rozmowa.444.07` | Wszyscy mają kolano. | Szymek | 9 | dziecko | 20 |
| `rozmowa.444.08` | Ale moje jest po operacji. | Kamil | 38 | tata | 26 |
| `rozmowa.444.09` | To tylko stań. | Szymek | 9 | dziecko | 14 |
| `rozmowa.444.10` | …Tylko stanę. Trzymaj mi okulary. | Kamil | 38 | tata | 33 |
| `rozmowa.444.11` | Mama nie zobaczy. | Szymek | 9 | dziecko | 17 |
| `rozmowa.444.12` | I tak ma zostać. | Kamil | 38 | tata | 16 |
| `rozmowa.445.01` | On się boi sam. | Kaja | 5 | dziecko | 15 |
| `rozmowa.445.02` | Wiem, kochanie. Gdzie go ostatnio miałaś? | Oskar | 34 | tata | 41 |
| `rozmowa.445.03` | Przy pieskach. | Kaja | 5 | dziecko | 14 |
| `rozmowa.445.04` | Przy których pieskach? | Oskar | 34 | tata | 22 |
| `rozmowa.445.05` | Przy dwóch. | Kaja | 5 | dziecko | 11 |
| `rozmowa.445.06` | To idziemy do piesków. | Oskar | 34 | tata | 22 |
| `rozmowa.445.07` | A jak ktoś go wziął? | Kaja | 5 | dziecko | 20 |
| `rozmowa.445.08` | To na pewno ktoś miły. Miśków nie biorą niemili. | Oskar | 34 | tata | 48 |
| `rozmowa.445.09` | Skąd wiesz? | Kaja | 5 | dziecko | 11 |
| `rozmowa.445.10` | Bo… patrz. Siedzi na ławce. | Oskar | 34 | tata | 27 |
| `rozmowa.445.11` | Misiek! Czekał! | Kaja | 5 | dziecko | 15 |
| `rozmowa.448.01` | Mama zawsze mówiła, że ty jesteś ładniejsza. | Adela | 75 | rozmowa w parku | 44 |
| `rozmowa.448.02` | Mnie mówiła, że ty mądrzejsza. | Jadwiga | 71 | rozmowa w parku | 30 |
| `rozmowa.448.03` | Tak mówiła? | Adela | 75 | rozmowa w parku | 11 |
| `rozmowa.448.04` | Całe życie. Myślałam, że jestem głupia. | Jadwiga | 71 | rozmowa w parku | 39 |
| `rozmowa.448.05` | A ja, że brzydka. | Adela | 75 | rozmowa w parku | 17 |
| `rozmowa.448.06` | O, matko. Siedemdziesiąt lat. | Jadwiga | 71 | rozmowa w parku | 29 |
| `rozmowa.448.07` | Trzeba było wcześniej pogadać. | Adela | 75 | rozmowa w parku | 30 |
| `rozmowa.448.08` | Kiedy? Ty się ciągle uczyłaś. | Jadwiga | 71 | rozmowa w parku | 29 |
| `rozmowa.448.09` | A ty stałaś przed lustrem. | Adela | 75 | rozmowa w parku | 26 |
| `rozmowa.448.10` | …Tylko chleb jeszcze musimy kupić. | Jadwiga | 71 | rozmowa w parku | 34 |
| `rozmowa.451.01` | Do tamtej ławki. | Antoni | 80 | małżeństwo | 16 |
| `rozmowa.451.02` | Do tamtej to było wczoraj. | Franciszka | 78 | małżeństwo | 26 |
| `rozmowa.451.03` | Pani rehabilitantka mówiła: pomału. | Antoni | 80 | małżeństwo | 35 |
| `rozmowa.451.04` | Pani rehabilitantka ma trzydzieści lat, ona nie wie, co to pomału. | Franciszka | 78 | małżeństwo | 66 |
| `rozmowa.451.05` | Dobra, do tamtej i kawałek. | Antoni | 80 | małżeństwo | 27 |
| `rozmowa.451.06` | Jak dojdziesz do drzewa, to dam ci cukierka. | Franciszka | 78 | małżeństwo | 44 |
| `rozmowa.451.07` | Z likierem? | Antoni | 80 | małżeństwo | 11 |
| `rozmowa.451.08` | Z likierem. | Franciszka | 78 | małżeństwo | 11 |
| `rozmowa.451.09` | …To chodźmy do tego dalszego drzewa. | Antoni | 80 | małżeństwo | 36 |
| `rozmowa.458.01` | Chciałem ci coś powiedzieć. | Wiesław | 63 | tata | 27 |
| `rozmowa.458.02` | No? | Tomasz | 34 | rozmowa w parku | 3 |
| `rozmowa.458.03` | Wtedy, jak zdawałeś… że nie przyszedłem. | Wiesław | 63 | tata | 40 |
| `rozmowa.458.04` | Tato, to było piętnaście lat temu. | Tomasz | 34 | rozmowa w parku | 34 |
| `rozmowa.458.05` | No. A ja o tym myślę. Jak nie śpię. | Wiesław | 63 | tata | 35 |
| `rozmowa.458.06` | Mama mówiła, że byłeś w pracy. | Tomasz | 34 | rozmowa w parku | 30 |
| `rozmowa.458.07` | Byłem pod szkołą. W aucie. Nie wszedłem, bo miałem robocze spodnie. | Wiesław | 63 | tata | 67 |
| `rozmowa.458.08` | …Czemu nie powiedziałeś? | Tomasz | 34 | rozmowa w parku | 24 |
| `rozmowa.458.09` | No, teraz mówię. | Wiesław | 63 | tata | 16 |
| `rozmowa.458.10` | Chodź, tato. Postawię ci kawę. | Tomasz | 34 | rozmowa w parku | 30 |
| `rozmowa.460.01` | What did he call it?<br>Jak on to nazwał? | Tom | 29 | rozmowa na spacerze | 20 |
| `rozmowa.460.02` | Zapi… zapi-something. It’s half a baguette.<br>Zapi… zapi-coś tam. To pół bagietki. | Jake | 31 | rozmowa na spacerze | 43 |
| `rozmowa.460.03` | It’s a whole baguette, mate.<br>To cała bagietka, stary. | Tom | 29 | rozmowa na spacerze | 28 |
| `rozmowa.460.04` | With mushrooms. And, like, a lot of ketchup.<br>Z pieczarkami. I z masą keczupu. | Jake | 31 | rozmowa na spacerze | 44 |
| `rozmowa.460.05` | How much was it?<br>Ile zapłaciłeś? | Tom | 29 | rozmowa na spacerze | 16 |
| `rozmowa.460.06` | Fifteen. I don’t know what that is in real money.<br>Piętnaście. Nie wiem, ile to w prawdziwych pieniądzach. | Jake | 31 | rozmowa na spacerze | 49 |
| `rozmowa.460.07` | That is real money.<br>To są prawdziwe pieniądze. | Tom | 29 | rozmowa na spacerze | 19 |
| `rozmowa.460.08` | You know what I mean.<br>Wiesz, o co mi chodzi. | Jake | 31 | rozmowa na spacerze | 21 |
| `rozmowa.460.09` | Is it good?<br>Dobre? | Tom | 29 | rozmowa na spacerze | 11 |
| `rozmowa.460.10` | It’s very hot. Hang on. …Yeah. Get your own.<br>Bardzo gorące. Czekaj. …No. Kup sobie własną. | Jake | 31 | rozmowa na spacerze | 44 |
| `rozmowa.462.01` | How do you say it again?<br>Jak to się jeszcze raz mówi? | Marco | 22 | włoski akcent | 24 |
| `rozmowa.462.02` | „Szczęście”.<br>„Szczęście”. | Lena | 21 | polski akcent | 12 |
| `rozmowa.462.03` | Sh… no. You’re making this up.<br>Sz… nie. Zmyślasz. | Marco | 22 | włoski akcent | 30 |
| `rozmowa.462.04` | It means happiness.<br>To znaczy happiness. | Lena | 21 | polski akcent | 19 |
| `rozmowa.462.05` | You made happiness that difficult?<br>Zrobiliście szczęście aż tak trudne? | Marco | 22 | włoski akcent | 34 |
| `rozmowa.462.06` | Yes. You have to work for it.<br>Tak. Trzeba na nie zapracować. | Lena | 21 | polski akcent | 29 |
| `rozmowa.462.07` | Shch-en… sh-chen-sh-che.<br>Szcz-en… sz-czen-szcze. | Marco | 22 | włoski akcent | 24 |
| `rozmowa.462.08` | That was almost good!<br>To było prawie dobrze! | Lena | 21 | polski akcent | 21 |
| `rozmowa.462.09` | Almost happy.<br>Prawie szczęśliwy. | Marco | 22 | włoski akcent | 13 |
| `rozmowa.462.10` | That’s very Polish of you.<br>To bardzo polskie z twojej strony. | Lena | 21 | polski akcent | 26 |
| `rozmowa.464.01` | She thinks I’m freezing to death.<br>Myśli, że zamarzam tu na śmierć. | Chloe | 24 | rozmowa w parku | 33 |
| `rozmowa.464.02` | It’s twenty degrees.<br>Jest dwadzieścia stopni. | Beth | 25 | rozmowa w parku | 20 |
| `rozmowa.464.03` | I sent her a photo. In a T-shirt.<br>Wysłałam jej zdjęcie. W koszulce. | Chloe | 24 | rozmowa w parku | 33 |
| `rozmowa.464.04` | And?<br>I co? | Beth | 25 | rozmowa w parku | 4 |
| `rozmowa.464.05` | She said, „Where’s your coat?”<br>Napisała: „Gdzie masz kurtkę?” | Chloe | 24 | rozmowa w parku | 30 |
| `rozmowa.464.06` | Bless her.<br>Kochana. | Beth | 25 | rozmowa w parku | 10 |
| `rozmowa.464.07` | She’s posting me socks. From Leeds.<br>Wysyła mi pocztą skarpety. Z Leeds. | Chloe | 24 | rozmowa w parku | 35 |
| `rozmowa.464.08` | They have socks here.<br>Tu mają skarpety. | Beth | 25 | rozmowa w parku | 21 |
| `rozmowa.464.09` | I know. I haven’t got the heart to tell her.<br>Wiem. Nie mam serca jej powiedzieć. | Chloe | 24 | rozmowa w parku | 44 |
| `rozmowa.466.01` | Малий прийшов зі школи й каже: хочу журек.<br>Mały wrócił ze szkoły i mówi: chcę żurek. | Оксана | 34 | rozmowa w parku | 42 |
| `rozmowa.466.02` | О.<br>O. | Наталя | 36 | rozmowa w parku | 2 |
| `rozmowa.466.03` | Я йому: а борщ? А він: борщ у неділю.<br>Ja mu na to: a barszcz? A on: barszcz w niedzielę. | Оксана | 34 | rozmowa w parku | 37 |
| `rozmowa.466.04` | Ну, хоч у неділю.<br>No, chociaż w niedzielę. | Наталя | 36 | rozmowa w parku | 17 |
| `rozmowa.466.05` | І вже сваритися вміє двома мовами.<br>I kłócić się już umie w dwóch językach. | Оксана | 34 | rozmowa w parku | 34 |
| `rozmowa.466.06` | Мій з братом польською говорить, а як плаче, то українською.<br>Mój z bratem mówi po polsku, a jak płacze, to po ukraińsku. | Наталя | 36 | rozmowa w parku | 60 |
| `rozmowa.466.07` | …Мій теж.<br>…Mój też. | Оксана | 34 | rozmowa w parku | 9 |
| `rozmowa.466.08` | Навчиш мене того журеку?<br>Nauczysz mnie tego żurku? | Наталя | 36 | rozmowa w parku | 24 |
| `rozmowa.466.09` | Сама гуглила. Приходь, разом зіпсуємо.<br>Sama szukałam w internecie. Przychodź, razem zepsujemy. | Оксана | 34 | rozmowa w parku | 38 |
| `rozmowa.467.01` | Czekaj, teraz będzie to. | Borys | 18 | para | 24 |
| `rozmowa.467.02` | Co? | Zuza | 18 | para | 3 |
| `rozmowa.467.03` | Zaraz. …Teraz. | Borys | 18 | para | 14 |
| `rozmowa.467.04` | No fajne. | Zuza | 18 | para | 9 |
| `rozmowa.467.05` | Ale słyszysz, co tam jest w tle? | Borys | 18 | para | 32 |
| `rozmowa.467.06` | Ja mam prawą słuchawkę. | Zuza | 18 | para | 23 |
| `rozmowa.467.07` | A, to ty nie masz tego w tle. | Borys | 18 | para | 29 |
| `rozmowa.467.08` | To się zamieńmy. | Zuza | 18 | para | 16 |
| `rozmowa.467.09` | Ale wtedy ja nie będę miał. | Borys | 18 | para | 27 |
| `rozmowa.467.10` | To puść jeszcze raz i się zamieńmy w połowie. | Zuza | 18 | para | 45 |
| `rozmowa.470.01` | Zgadnij ile. | Lola | 20 | rozmowa w parku | 12 |
| `rozmowa.470.02` | Sto. | Iza | 21 | rozmowa w parku | 4 |
| `rozmowa.470.03` | Dwanaście. | Lola | 20 | rozmowa w parku | 10 |
| `rozmowa.470.04` | Co?! | Iza | 21 | rozmowa w parku | 4 |
| `rozmowa.470.05` | I w kieszeni był bilet do kina. Z dwa tysiące czwartego. | Lola | 20 | rozmowa w parku | 56 |
| `rozmowa.470.06` | Na co? | Iza | 21 | rozmowa w parku | 6 |
| `rozmowa.470.07` | Nie widać. Starło się. Ale dwa bilety były. | Lola | 20 | rozmowa w parku | 43 |
| `rozmowa.470.08` | Oj. Czyli ktoś był na randce. | Iza | 21 | rozmowa w parku | 29 |
| `rozmowa.470.09` | No. Zostawiłam je w tej kieszeni. | Lola | 20 | rozmowa w parku | 33 |
| `rozmowa.470.10` | I dobrze. Niech mają. | Iza | 21 | rozmowa w parku | 21 |
| `rozmowa.489.01` | Ja nie mogę na to patrzeć. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 26 |
| `rozmowa.489.02` | To nie patrz. | Michał | 33 | lubi się sprzeczać | 13 |
| `rozmowa.489.03` | No ale się nie da. Zobacz, nawet jak patrzę na ciebie, to masz niebieską twarz. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 79 |
| `rozmowa.489.04` | Ja mam niebieską twarz? | Michał | 33 | lubi się sprzeczać | 23 |
| `rozmowa.489.05` | Teraz czerwoną. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 15 |
| `rozmowa.489.06` | Teraz to każdy ma czerwoną. | Olek | 29 | patrzy raz na nich, raz na ekran | 27 |
| `rozmowa.489.07` | Mnie się podoba. Naprawdę. Trochę jak w Tokio. | Michał | 33 | lubi się sprzeczać | 46 |
| `rozmowa.489.08` | Byłeś w Tokio? | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 14 |
| `rozmowa.489.09` | Nie, ale widziałem. | Michał | 33 | lubi się sprzeczać | 19 |
| `rozmowa.489.10` | Na ekranie. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 11 |
| `rozmowa.489.11` | No na ekranie, a gdzie. | Michał | 33 | lubi się sprzeczać | 23 |
| `rozmowa.489.12` | Moja ciotka mieszka tam, naprzeciwko, na szóstym. Mówi, że nie musi zapalać światła w kuchni. | Olek | 29 | patrzy raz na nich, raz na ekran | 93 |
| `rozmowa.489.13` | No i oszczędność. | Michał | 33 | lubi się sprzeczać | 17 |
| `rozmowa.489.14` | Ona kupiła zasłony. Takie grube, jak w teatrze. Trzy stówy za okno. | Olek | 29 | patrzy raz na nich, raz na ekran | 67 |
| `rozmowa.489.15` | I kto jej za to odda? | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 21 |
| `rozmowa.489.16` | No nikt. Napisała pismo. | Olek | 29 | patrzy raz na nich, raz na ekran | 24 |
| `rozmowa.489.17` | Do kogo? | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 8 |
| `rozmowa.489.18` | Do wszystkich. Ona jest na emeryturze, ona ma czas. | Olek | 29 | patrzy raz na nich, raz na ekran | 51 |
| `rozmowa.489.19` | Ale to przecież podobno w ogóle miało tak nie być, nie? Że mieli tylko elewację odnowić. | Michał | 33 | lubi się sprzeczać | 88 |
| `rozmowa.489.20` | Miasto tak mówi. Że zgoda była na remont, a o ekranie nikt nic. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 63 |
| `rozmowa.489.21` | Czterysta pięćdziesiąt metrów ekranu i nikt nic. | Michał | 33 | lubi się sprzeczać | 48 |
| `rozmowa.489.22` | „Dzień dobry, a co państwo tam wieszają?” „A nic, takie tam.” | Olek | 29 | patrzy raz na nich, raz na ekran | 61 |
| `rozmowa.489.23` | No właśnie! Ja jak chciałam klimatyzator na balkonie powiesić, to mi spółdzielnia przysłała trzy pisma. Trzy. Za klimatyzator. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 126 |
| `rozmowa.489.24` | Bo ty jesteś mała. | Michał | 33 | lubi się sprzeczać | 18 |
| `rozmowa.489.25` | Co to znaczy mała? | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 18 |
| `rozmowa.489.26` | No mała. Jak robisz małą rzecz, to dostajesz pismo. Jak robisz wielką, to się dopiero zastanawiają. | Michał | 33 | lubi się sprzeczać | 99 |
| `rozmowa.489.27` | Kurwa, to jest prawda. | Olek | 29 | patrzy raz na nich, raz na ekran | 22 |
| `rozmowa.489.27.czysta` | Kurczę, to jest prawda. | Olek | 29 | patrzy raz na nich, raz na ekran | 23 |
| `rozmowa.489.28` | To jest smutne, a nie prawda. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 29 |
| `rozmowa.489.29` | Jedno drugiemu nie przeszkadza. | Michał | 33 | lubi się sprzeczać | 31 |
| `rozmowa.489.30` | Dobra, a gdzie jest Zuza? | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 25 |
| `rozmowa.489.31` | Pisała, że wysiada. | Olek | 29 | patrzy raz na nich, raz na ekran | 19 |
| `rozmowa.489.32` | Dziesięć minut temu pisała, że wysiada. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 39 |
| `rozmowa.489.33` | Może wysiada powoli. | Michał | 33 | lubi się sprzeczać | 20 |
| `rozmowa.489.34` | Napisz jej, że stoimy pod tym ekranem. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 38 |
| `rozmowa.489.35` | Napisałem. Odpisała „pod którym”. | Olek | 29 | patrzy raz na nich, raz na ekran | 33 |
| `rozmowa.489.36` | No jak pod którym? Pod tym, co go widać z kosmosu! | Michał | 33 | lubi się sprzeczać | 50 |
| `rozmowa.489.37` | Nie krzycz. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 11 |
| `rozmowa.489.38` | Nie krzyczę, tłumaczę. | Michał | 33 | lubi się sprzeczać | 22 |
| `rozmowa.489.39` | A wiecie, co mnie najbardziej wkurza? Że ja się na to gapię. Stoję, wiem, że to reklama, i się gapię. Już trzeci raz oglądam ten szampon. | Olek | 29 | patrzy raz na nich, raz na ekran | 137 |
| `rozmowa.489.40` | Bo to tak działa. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 17 |
| `rozmowa.489.41` | Ja nie mam nawet włosów na taki szampon. | Olek | 29 | patrzy raz na nich, raz na ekran | 40 |
| `rozmowa.489.42` | No nie masz. | Michał | 33 | lubi się sprzeczać | 12 |
| `rozmowa.489.43` | Dzięki. | Olek | 29 | patrzy raz na nich, raz na ekran | 7 |
| `rozmowa.489.44` | Pamiętacie, jak tu było ciemno? Znaczy nie ciemno, normalnie. Neony były, światła, i już. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 89 |
| `rozmowa.489.45` | Ty nie pamiętasz neonów, ty masz trzydzieści lat. | Michał | 33 | lubi się sprzeczać | 49 |
| `rozmowa.489.46` | Trzydzieści jeden. I moja mama mi opowiadała. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 45 |
| `rozmowa.489.47` | Czyli mama pamięta. | Michał | 33 | lubi się sprzeczać | 19 |
| `rozmowa.489.48` | Czepiasz się. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 13 |
| `rozmowa.489.49` | Trochę się czepiam. Ale zobacz, że ludzie robią zdjęcia. Ta pani robi. Tamci też. | Michał | 33 | lubi się sprzeczać | 81 |
| `rozmowa.489.50` | Bo może zaraz zgaśnie i będą mieli pamiątkę. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 44 |
| `rozmowa.489.51` | Ciotka mówi, że jak zgaśnie, to stawia obiad. | Olek | 29 | patrzy raz na nich, raz na ekran | 45 |
| `rozmowa.489.52` | Wszystkim? | Michał | 33 | lubi się sprzeczać | 10 |
| `rozmowa.489.53` | Całej klatce. | Olek | 29 | patrzy raz na nich, raz na ekran | 13 |
| `rozmowa.489.54` | To ja się tam zamelduję. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 24 |
| `rozmowa.489.55` | A jak nie zgaśnie? | Michał | 33 | lubi się sprzeczać | 18 |
| `rozmowa.489.56` | To ma te zasłony. | Olek | 29 | patrzy raz na nich, raz na ekran | 17 |
| `rozmowa.489.57` | O, jest Zuza. Zuza! Tutaj! | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 26 |
| `rozmowa.489.58` | Nie widzi nas. | Michał | 33 | lubi się sprzeczać | 14 |
| `rozmowa.489.59` | Jak nas nie widzi, przecież świecimy. | Kaśka | 31 | zmęczona po pracy, narzeka z przyjemnością | 37 |
| `rozmowa.489.60` | Patrzy na ekran. | Olek | 29 | patrzy raz na nich, raz na ekran | 16 |
| `rozmowa.489.61` | No i masz. | Michał | 33 | lubi się sprzeczać | 10 |
| `rozmowa.490.01` | Ustalamy jedno. Kto dziś kupuje i o której. | Seba | 25 | organizator, wszystko wie najlepiej | 43 |
| `rozmowa.490.02` | Nie patrz na mnie. | Kamil | 26 | wczoraj nie zdążył do sklepu | 18 |
| `rozmowa.490.03` | Patrzę na ciebie, bo wczoraj ty miałeś kupić. | Seba | 25 | organizator, wszystko wie najlepiej | 45 |
| `rozmowa.490.04` | Ja byłem w sklepie! | Kamil | 26 | wczoraj nie zdążył do sklepu | 19 |
| `rozmowa.490.05` | O której? | Seba | 25 | organizator, wszystko wie najlepiej | 9 |
| `rozmowa.490.06` | No byłem. | Kamil | 26 | wczoraj nie zdążył do sklepu | 9 |
| `rozmowa.490.07` | O której byłeś, Kamil. | Seba | 25 | organizator, wszystko wie najlepiej | 22 |
| `rozmowa.490.08` | O dwudziestej drugiej trzy. | Kamil | 26 | wczoraj nie zdążył do sklepu | 27 |
| `rozmowa.490.09` | Trzy minuty. | Młody | 24 | spokojny, najmniej mówi | 12 |
| `rozmowa.490.10` | Trzy minuty! Stoję z tym czteropakiem, a pani mówi, że kasa nie przyjmie. Ja mówię, proszę pani, trzy minuty. A ona, że to nie ona, to kasa. | Kamil | 26 | wczoraj nie zdążył do sklepu | 140 |
| `rozmowa.490.11` | No bo to kasa. | Seba | 25 | organizator, wszystko wie najlepiej | 14 |
| `rozmowa.490.12` | To co, ja mam z kasą dyskutować? | Kamil | 26 | wczoraj nie zdążył do sklepu | 32 |
| `rozmowa.490.13` | I co zrobiłeś? | Młody | 24 | spokojny, najmniej mówi | 14 |
| `rozmowa.490.14` | Odłożyłem. Kupiłem pierogi. | Kamil | 26 | wczoraj nie zdążył do sklepu | 27 |
| `rozmowa.490.15` | Przyniósł pierogi, rozumiesz? Siedmiu chłopa, mecz, a ten wchodzi z pierogami. | Seba | 25 | organizator, wszystko wie najlepiej | 78 |
| `rozmowa.490.16` | Zjedliście wszystkie. | Kamil | 26 | wczoraj nie zdążył do sklepu | 21 |
| `rozmowa.490.17` | No bo kurwa, co mieliśmy robić. | Seba | 25 | organizator, wszystko wie najlepiej | 31 |
| `rozmowa.490.17.czysta` | No bo kurde, co mieliśmy robić. | Seba | 25 | organizator, wszystko wie najlepiej | 31 |
| `rozmowa.490.18` | Dobre były. Ze szpinakiem. | Młody | 24 | spokojny, najmniej mówi | 26 |
| `rozmowa.490.19` | Nikt cię o szpinak nie pyta. | Seba | 25 | organizator, wszystko wie najlepiej | 28 |
| `rozmowa.490.20` | Ja w ogóle nie rozumiem, jak to ma działać. Jak ktoś chce się napić, to i tak się napije. | Kamil | 26 | wczoraj nie zdążył do sklepu | 89 |
| `rozmowa.490.21` | Mój ojciec mówi, że pod blokiem jest cisza. Pierwszy raz od dwudziestu lat. | Młody | 24 | spokojny, najmniej mówi | 75 |
| `rozmowa.490.22` | Twój ojciec mieszka nad monopolowym. | Kamil | 26 | wczoraj nie zdążył do sklepu | 36 |
| `rozmowa.490.23` | No mówię. Tam było co noc. Krzyki, szkło, ktoś sikał na rowery. | Młody | 24 | spokojny, najmniej mówi | 63 |
| `rozmowa.490.24` | Raz to byliśmy my. | Seba | 25 | organizator, wszystko wie najlepiej | 18 |
| `rozmowa.490.25` | Raz to byliśmy my, tak. | Młody | 24 | spokojny, najmniej mówi | 23 |
| `rozmowa.490.26` | O Jezu, no tak. Ty mu powiedziałeś? | Kamil | 26 | wczoraj nie zdążył do sklepu | 35 |
| `rozmowa.490.27` | Nie. | Młody | 24 | spokojny, najmniej mówi | 4 |
| `rozmowa.490.28` | I nie mów. | Kamil | 26 | wczoraj nie zdążył do sklepu | 10 |
| `rozmowa.490.29` | Dobra, ale do baru możesz iść normalnie, nie? Bar sprzedaje. | Seba | 25 | organizator, wszystko wie najlepiej | 60 |
| `rozmowa.490.30` | Bar sprzedaje za dwie dychy. | Kamil | 26 | wczoraj nie zdążył do sklepu | 28 |
| `rozmowa.490.31` | Za dwadzieścia dwa. | Seba | 25 | organizator, wszystko wie najlepiej | 19 |
| `rozmowa.490.32` | No to właśnie. Czyli jak masz hajs, to pijesz do rana, a jak nie masz, to pierogi. | Kamil | 26 | wczoraj nie zdążył do sklepu | 82 |
| `rozmowa.490.33` | To jest dobre. Weź to zapisz. | Młody | 24 | spokojny, najmniej mówi | 29 |
| `rozmowa.490.34` | Co mam zapisać? | Kamil | 26 | wczoraj nie zdążył do sklepu | 15 |
| `rozmowa.490.35` | No to, o pierogach. | Młody | 24 | spokojny, najmniej mówi | 19 |
| `rozmowa.490.36` | Panowie. Skupienie. Jest nas dzisiaj ilu? | Seba | 25 | organizator, wszystko wie najlepiej | 41 |
| `rozmowa.490.37` | Ja, ty, Młody, Wojtek… | Kamil | 26 | wczoraj nie zdążył do sklepu | 22 |
| `rozmowa.490.38` | Wojtek nie pije. | Seba | 25 | organizator, wszystko wie najlepiej | 16 |
| `rozmowa.490.39` | Od kiedy? | Kamil | 26 | wczoraj nie zdążył do sklepu | 9 |
| `rozmowa.490.40` | Od poniedziałku. | Seba | 25 | organizator, wszystko wie najlepiej | 16 |
| `rozmowa.490.41` | To wróci w piątek. | Kamil | 26 | wczoraj nie zdążył do sklepu | 18 |
| `rozmowa.490.42` | Mówi, że na poważnie. Że mu lepiej się śpi. | Seba | 25 | organizator, wszystko wie najlepiej | 43 |
| `rozmowa.490.43` | Mnie też się lepiej śpi, jak nie piję. | Młody | 24 | spokojny, najmniej mówi | 38 |
| `rozmowa.490.44` | A co wy macie z tym spaniem wszyscy? Mój szef ma zegarek, co mu mówi, jak spał. Przychodzi rano i mówi: „Dzisiaj miałem siedemdziesiąt cztery”. No i co ja mam z tym zrobić? Gratulacje, szefie. | Kamil | 26 | wczoraj nie zdążył do sklepu | 192 |
| `rozmowa.490.45` | Kamil. | Seba | 25 | organizator, wszystko wie najlepiej | 6 |
| `rozmowa.490.46` | No? | Kamil | 26 | wczoraj nie zdążył do sklepu | 3 |
| `rozmowa.490.47` | O której idziesz do sklepu. | Seba | 25 | organizator, wszystko wie najlepiej | 27 |
| `rozmowa.490.48` | O dwudziestej. | Kamil | 26 | wczoraj nie zdążył do sklepu | 14 |
| `rozmowa.490.49` | O dziewiętnastej. | Seba | 25 | organizator, wszystko wie najlepiej | 17 |
| `rozmowa.490.50` | O dziewiętnastej to ja jestem na treningu. | Kamil | 26 | wczoraj nie zdążył do sklepu | 42 |
| `rozmowa.490.51` | Ty masz trening? | Seba | 25 | organizator, wszystko wie najlepiej | 16 |
| `rozmowa.490.52` | No zapisałem się. | Kamil | 26 | wczoraj nie zdążył do sklepu | 17 |
| `rozmowa.490.53` | Serio? | Młody | 24 | spokojny, najmniej mówi | 6 |
| `rozmowa.490.54` | Od poniedziałku. | Kamil | 26 | wczoraj nie zdążył do sklepu | 16 |
| `rozmowa.490.55` | Co się stało w poniedziałek, że wszystkim odbiło? | Seba | 25 | organizator, wszystko wie najlepiej | 49 |
| `rozmowa.490.56` | To ja mogę iść. Ja i tak będę wracał z pracy. | Młody | 24 | spokojny, najmniej mówi | 45 |
| `rozmowa.490.57` | Widzisz? Jeden normalny. | Seba | 25 | organizator, wszystko wie najlepiej | 24 |
| `rozmowa.490.58` | Tylko niech mi ktoś przeleje. | Młody | 24 | spokojny, najmniej mówi | 29 |
| `rozmowa.490.59` | Ja ci przeleję. | Seba | 25 | organizator, wszystko wie najlepiej | 15 |
| `rozmowa.490.60` | On ci nie przeleje. | Kamil | 26 | wczoraj nie zdążył do sklepu | 19 |
| `rozmowa.490.61` | Kiedy ja nie przelałem? | Seba | 25 | organizator, wszystko wie najlepiej | 23 |
| `rozmowa.490.62` | Pizza. Urodziny Wojtka. Taksówka z Mokotowa. | Kamil | 26 | wczoraj nie zdążył do sklepu | 44 |
| `rozmowa.490.63` | Z taksówką to było inaczej. | Seba | 25 | organizator, wszystko wie najlepiej | 27 |
| `rozmowa.490.64` | Było trzydzieści osiem złotych. | Kamil | 26 | wczoraj nie zdążył do sklepu | 31 |
| `rozmowa.490.65` | Ja to mam zapisane. | Młody | 24 | spokojny, najmniej mówi | 19 |
| `rozmowa.490.66` | Co masz zapisane? | Seba | 25 | organizator, wszystko wie najlepiej | 17 |
| `rozmowa.490.67` | Ile mi wisisz. Mam taką notatkę. | Młody | 24 | spokojny, najmniej mówi | 32 |
| `rozmowa.490.68` | I ile tam jest? | Seba | 25 | organizator, wszystko wie najlepiej | 15 |
| `rozmowa.490.69` | Dwieście siedemnaście. | Młody | 24 | spokojny, najmniej mówi | 22 |
| `rozmowa.490.70` | O kurwa. | Kamil | 26 | wczoraj nie zdążył do sklepu | 8 |
| `rozmowa.490.70.czysta` | O kurczę. | Kamil | 26 | wczoraj nie zdążył do sklepu | 9 |
| `rozmowa.490.71` | To niech dzisiaj kupuje Kamil. | Seba | 25 | organizator, wszystko wie najlepiej | 30 |
| `rozmowa.491.01` | Panie Darku, a pan też na sto siedemdziesiąt jeden? | Bożena | 54 | dojeżdża do pracy od lat | 51 |
| `rozmowa.491.02` | Też. Już dwanaście minut stoję. | Darek | 47 | liczy minuty | 31 |
| `rozmowa.491.03` | To dobrze pan trafił. Ja wczoraj dwadzieścia. | Bożena | 54 | dojeżdża do pracy od lat | 45 |
| `rozmowa.491.04` | No, ale niedługo koniec tego dobrego. Metrem będziemy jeździć. | Darek | 47 | liczy minuty | 62 |
| `rozmowa.491.05` | Pan w to wierzy? | Bożena | 54 | dojeżdża do pracy od lat | 16 |
| `rozmowa.491.06` | Ale stacja stoi! Byłem, widziałem. Schody są, windy są, wszystko świeci. | Darek | 47 | liczy minuty | 72 |
| `rozmowa.491.07` | Schody to ja też mam na działce. I co z tego. | Bożena | 54 | dojeżdża do pracy od lat | 45 |
| `rozmowa.491.08` | Początek roku mówią. | Darek | 47 | liczy minuty | 20 |
| `rozmowa.491.09` | Którego dnia? | Bożena | 54 | dojeżdża do pracy od lat | 13 |
| `rozmowa.491.10` | No, tego nie mówią. | Darek | 47 | liczy minuty | 19 |
| `rozmowa.491.11` | Panie Darku. Jak mój mąż mówi, że zrobi coś „na początku roku”, to ja wiem, że mam dzwonić po fachowca. | Bożena | 54 | dojeżdża do pracy od lat | 103 |
| `rozmowa.491.12` | To i tak nieźle, że mówi. | Darek | 47 | liczy minuty | 25 |
| `rozmowa.491.13` | On już tylko mówi. | Bożena | 54 | dojeżdża do pracy od lat | 18 |
| `rozmowa.491.14` | Ja policzyłem. Teraz mam godzinę dziesięć w jedną stronę. A metrem będę miał trzydzieści pięć minut. Razy dwa, razy pięć dni. To jest prawie sześć godzin tygodniowo. | Darek | 47 | liczy minuty | 165 |
| `rozmowa.491.15` | I co pan zrobi z tymi godzinami? | Bożena | 54 | dojeżdża do pracy od lat | 32 |
| `rozmowa.491.16` | No jak to co? Będę w domu. | Darek | 47 | liczy minuty | 26 |
| `rozmowa.491.17` | A żona o tym wie? | Bożena | 54 | dojeżdża do pracy od lat | 17 |
| `rozmowa.491.18` | No… ucieszy się. | Darek | 47 | liczy minuty | 16 |
| `rozmowa.491.19` | Niech pan ją najpierw spyta. | Bożena | 54 | dojeżdża do pracy od lat | 28 |
| `rozmowa.491.20` | Pani Bożeno, pani to potrafi człowieka podnieść na duchu. | Darek | 47 | liczy minuty | 57 |
| `rozmowa.491.21` | Ja się po prostu boję, że nam autobusy zabiorą. Zawsze tak jest. Dadzą metro, a zabiorą autobus. A ja do metra mam kawał drogi, z tym kolanem. | Bożena | 54 | dojeżdża do pracy od lat | 142 |
| `rozmowa.491.22` | Sto siedemdziesiąt jeden zostaje. Ludzie się tak burzyli, że zostaje. | Darek | 47 | liczy minuty | 69 |
| `rozmowa.491.23` | To ja podpisywałam! | Bożena | 54 | dojeżdża do pracy od lat | 19 |
| `rozmowa.491.24` | Co pani podpisywała? | Darek | 47 | liczy minuty | 20 |
| `rozmowa.491.25` | No listę. Dziewczyna chodziła po klatkach, z takim psem. Pies mi wszedł do kuchni. | Bożena | 54 | dojeżdża do pracy od lat | 82 |
| `rozmowa.491.26` | I podpisała pani, żeby pies wyszedł. | Darek | 47 | liczy minuty | 36 |
| `rozmowa.491.27` | Trochę tak było. Ale z przekonaniem. | Bożena | 54 | dojeżdża do pracy od lat | 36 |
| `rozmowa.491.28` | No to dzięki pani mamy autobus. | Darek | 47 | liczy minuty | 31 |
| `rozmowa.491.29` | I gdzie on jest? | Bożena | 54 | dojeżdża do pracy od lat | 16 |
| `rozmowa.491.30` | No nie ma go. | Darek | 47 | liczy minuty | 13 |
| `rozmowa.491.31` | No właśnie. | Bożena | 54 | dojeżdża do pracy od lat | 11 |
| `rozmowa.491.32` | O, jedzie coś. | Darek | 47 | liczy minuty | 14 |
| `rozmowa.491.33` | To nie nasz. | Bożena | 54 | dojeżdża do pracy od lat | 12 |
| `rozmowa.491.34` | Skąd pani wie, przecież nic nie widać. | Darek | 47 | liczy minuty | 38 |
| `rozmowa.491.35` | Po dźwięku. Nasz tak bardziej jęczy. | Bożena | 54 | dojeżdża do pracy od lat | 36 |
| `rozmowa.491.36` | Faktycznie. Nie nasz. | Darek | 47 | liczy minuty | 21 |
| `rozmowa.491.37` | Trzydzieści lat, panie Darku. Ja je wszystkie znam. | Bożena | 54 | dojeżdża do pracy od lat | 51 |
| `rozmowa.491.38` | A pamięta pani, jak mówili, że metro na Bemowo będzie na Euro? | Darek | 47 | liczy minuty | 62 |
| `rozmowa.491.39` | Na które? | Bożena | 54 | dojeżdża do pracy od lat | 9 |
| `rozmowa.491.40` | No na to nasze. Dwa tysiące dwunasty. | Darek | 47 | liczy minuty | 37 |
| `rozmowa.491.41` | To mój Kuba do komunii szedł. A teraz ma brodę i kredyt. | Bożena | 54 | dojeżdża do pracy od lat | 56 |
| `rozmowa.491.42` | Szybciej kredyt spłaci, niż oni skończą. | Darek | 47 | liczy minuty | 40 |
| `rozmowa.491.43` | Nie spłaci. Ma na trzydzieści lat. | Bożena | 54 | dojeżdża do pracy od lat | 34 |
| `rozmowa.491.44` | To się może wyrówna. | Darek | 47 | liczy minuty | 20 |
| `rozmowa.491.45` | Niech pan nie żartuje, on kupił mieszkanie właśnie dlatego, że metro miało być. Deweloper mu mówił: „trzy minuty do metra”. No i ma. Trzy minuty do dziury. | Bożena | 54 | dojeżdża do pracy od lat | 155 |
| `rozmowa.491.46` | Ale teraz to już nie dziura, teraz to już stacja. | Darek | 47 | liczy minuty | 49 |
| `rozmowa.491.47` | No to trzy minuty do zamkniętych drzwi. | Bożena | 54 | dojeżdża do pracy od lat | 39 |
| `rozmowa.491.48` | Jeszcze pani zatęskni za tym przystankiem. | Darek | 47 | liczy minuty | 42 |
| `rozmowa.491.49` | Za tym? Za tą ławką, co jest zawsze mokra? | Bożena | 54 | dojeżdża do pracy od lat | 42 |
| `rozmowa.491.50` | Za towarzystwem. | Darek | 47 | liczy minuty | 16 |
| `rozmowa.491.51` | Oj, pan to by mógł bajki sprzedawać. | Bożena | 54 | dojeżdża do pracy od lat | 36 |
| `rozmowa.491.52` | To co, w metrze też sobie usiądziemy razem? | Darek | 47 | liczy minuty | 43 |
| `rozmowa.491.53` | W metrze nikt z nikim nie rozmawia. Każdy w telefon. | Bożena | 54 | dojeżdża do pracy od lat | 52 |
| `rozmowa.491.54` | To my zaczniemy. | Darek | 47 | liczy minuty | 16 |
| `rozmowa.491.55` | To pomyślą, żeśmy uciekli skądś. | Bożena | 54 | dojeżdża do pracy od lat | 32 |
| `rozmowa.491.56` | O. Jedzie. Słyszy pani? Jęczy. | Darek | 47 | liczy minuty | 30 |
| `rozmowa.491.57` | To nasz. | Bożena | 54 | dojeżdża do pracy od lat | 8 |
| `rozmowa.492.01` | Dobra, to ja opowiem. | Paweł | 38 | dostał karteczkę za wycieraczkę | 21 |
| `rozmowa.492.02` | Tylko krótko. | Marta | 36 | jego żona, ma to policzone | 13 |
| `rozmowa.492.03` | Wracam wczoraj, i pod domem, pod własnym domem, Iwona, mam karteczkę za wycieraczką. | Paweł | 38 | dostał karteczkę za wycieraczkę | 84 |
| `rozmowa.492.04` | Mandat? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 7 |
| `rozmowa.492.05` | Trzysta złotych. | Paweł | 38 | dostał karteczkę za wycieraczkę | 16 |
| `rozmowa.492.06` | To się nazywa opłata dodatkowa. | Marta | 36 | jego żona, ma to policzone | 31 |
| `rozmowa.492.07` | Jak zwał, tak zwał, trzysta złotych! | Paweł | 38 | dostał karteczkę za wycieraczkę | 36 |
| `rozmowa.492.08` | Ale u was jest strefa? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 22 |
| `rozmowa.492.09` | No od września jest! Od siódmego września. | Paweł | 38 | dostał karteczkę za wycieraczkę | 42 |
| `rozmowa.492.10` | O rany, na Odolanach? Tam przecież nic nie ma. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 46 |
| `rozmowa.492.11` | Są parkomaty. | Paweł | 38 | dostał karteczkę za wycieraczkę | 13 |
| `rozmowa.492.12` | On wiedział. Pisałam mu, wyślij wniosek o abonament. W sierpniu mu pisałam. | Marta | 36 | jego żona, ma to policzone | 75 |
| `rozmowa.492.13` | Pisałaś, w środku listy zakupów pisałaś. | Paweł | 38 | dostał karteczkę za wycieraczkę | 40 |
| `rozmowa.492.14` | Bo tylko listy zakupów czytasz. | Marta | 36 | jego żona, ma to policzone | 31 |
| `rozmowa.492.15` | Czekaj. Było tak: mleko, jajka, papier toaletowy, abonament parkingowy, szczypiorek. | Paweł | 38 | dostał karteczkę za wycieraczkę | 84 |
| `rozmowa.492.16` | Nie no, to ukryła. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 18 |
| `rozmowa.492.17` | Ukryła! Dziękuję! | Paweł | 38 | dostał karteczkę za wycieraczkę | 17 |
| `rozmowa.492.18` | Szczypiorek kupiłeś. | Marta | 36 | jego żona, ma to policzone | 20 |
| `rozmowa.492.19` | Kupiłem. | Paweł | 38 | dostał karteczkę za wycieraczkę | 8 |
| `rozmowa.492.20` | Czyli doczytałeś. | Marta | 36 | jego żona, ma to policzone | 17 |
| `rozmowa.492.21` | Paweł, tu nie masz szans. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 25 |
| `rozmowa.492.22` | Ja wiem, że nie mam. Ja tylko chcę, żeby ktoś mnie przytulił. | Paweł | 38 | dostał karteczkę za wycieraczkę | 61 |
| `rozmowa.492.23` | Ja cię przytulę, jak zapłacisz. | Marta | 36 | jego żona, ma to policzone | 31 |
| `rozmowa.492.24` | Ale czekajcie, bo ja nie rozumiem. To jest dobrze czy źle, że ta strefa jest? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 77 |
| `rozmowa.492.25` | Źle. | Paweł | 38 | dostał karteczkę za wycieraczkę | 4 |
| `rozmowa.492.26` | Dobrze. | Marta | 36 | jego żona, ma to policzone | 7 |
| `rozmowa.492.27` | Aha. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 4 |
| `rozmowa.492.28` | Dobrze, bo ja od września parkuję pod klatką. Rozumiesz? Wracam o osiemnastej i jest miejsce. Wcześniej jeździłam w kółko pół godziny i płakałam. | Marta | 36 | jego żona, ma to policzone | 145 |
| `rozmowa.492.29` | Płakała, to prawda. | Paweł | 38 | dostał karteczkę za wycieraczkę | 19 |
| `rozmowa.492.30` | Raz zaparkowałam tak daleko, że wróciłam tramwajem. | Marta | 36 | jego żona, ma to policzone | 51 |
| `rozmowa.492.31` | Do domu? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 8 |
| `rozmowa.492.32` | Do domu, z własnego samochodu. | Marta | 36 | jego żona, ma to policzone | 30 |
| `rozmowa.492.33` | No dobra, ale zasada! Mieszkam, płacę podatki, mam tu dziecko w przedszkolu, i mam płacić za to, że stoję? | Paweł | 38 | dostał karteczkę za wycieraczkę | 106 |
| `rozmowa.492.34` | Za abonament. Raz na rok. Tyle co jedna pizza. | Marta | 36 | jego żona, ma to policzone | 46 |
| `rozmowa.492.35` | To nie chodzi o pizzę. | Paweł | 38 | dostał karteczkę za wycieraczkę | 22 |
| `rozmowa.492.36` | Zawsze chodzi o pizzę. | Marta | 36 | jego żona, ma to policzone | 22 |
| `rozmowa.492.37` | A ile to jest za godzinę, tak normalnie? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 40 |
| `rozmowa.492.38` | Cztery pięćdziesiąt pierwsza. Potem drożej. | Marta | 36 | jego żona, ma to policzone | 43 |
| `rozmowa.492.39` | A tutaj? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 8 |
| `rozmowa.492.40` | Co tutaj? | Marta | 36 | jego żona, ma to policzone | 9 |
| `rozmowa.492.41` | No tutaj, w centrum. Też jest? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 30 |
| `rozmowa.492.42` | Iwona. | Paweł | 38 | dostał karteczkę za wycieraczkę | 6 |
| `rozmowa.492.43` | No co? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 6 |
| `rozmowa.492.44` | Gdzie ty zaparkowałaś? | Paweł | 38 | dostał karteczkę za wycieraczkę | 22 |
| `rozmowa.492.45` | No za rogiem. Było wolne miejsce, to stanęłam. Się nawet ucieszyłam. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 68 |
| `rozmowa.492.46` | A zapłaciłaś? | Marta | 36 | jego żona, ma to policzone | 13 |
| `rozmowa.492.47` | No nie wiedziałam, że trzeba. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 29 |
| `rozmowa.492.48` | W centrum Warszawy nie wiedziałaś, że trzeba. | Paweł | 38 | dostał karteczkę za wycieraczkę | 45 |
| `rozmowa.492.49` | Myślałam, że po szesnastej już nie! | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 35 |
| `rozmowa.492.50` | Do dwudziestej. | Marta | 36 | jego żona, ma to policzone | 15 |
| `rozmowa.492.51` | O kurwa. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 8 |
| `rozmowa.492.51.czysta` | O kurczę blade. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 15 |
| `rozmowa.492.52` | Chodź, przytulę cię. | Paweł | 38 | dostał karteczkę za wycieraczkę | 20 |
| `rozmowa.492.53` | Nie śmiej się! Co się robi? Jest jakaś aplikacja? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 49 |
| `rozmowa.492.54` | Jest. Daj telefon. Jaki masz numer rejestracyjny? | Marta | 36 | jego żona, ma to policzone | 49 |
| `rozmowa.492.55` | Nie pamiętam. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 13 |
| `rozmowa.492.56` | Jak można nie pamiętać? | Paweł | 38 | dostał karteczkę za wycieraczkę | 23 |
| `rozmowa.492.57` | A ty pamiętasz? | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 15 |
| `rozmowa.492.58` | Ja mam na karteczce. | Paweł | 38 | dostał karteczkę za wycieraczkę | 20 |
| `rozmowa.492.59` | Marka? Kolor? | Marta | 36 | jego żona, ma to policzone | 13 |
| `rozmowa.492.60` | Biały. Taki… wysoki. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 20 |
| `rozmowa.492.61` | Wszystkie są białe i wysokie. | Paweł | 38 | dostał karteczkę za wycieraczkę | 29 |
| `rozmowa.492.62` | Dobra, idź, zrób zdjęcie tablicy i mi wyślij. | Marta | 36 | jego żona, ma to policzone | 45 |
| `rozmowa.492.63` | Zamówcie mi coś, jak przyjdzie. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 31 |
| `rozmowa.492.64` | Co? | Paweł | 38 | dostał karteczkę za wycieraczkę | 3 |
| `rozmowa.492.65` | Coś za trzysta złotych, od razu się przyzwyczaję. | Iwona | 37 | przyjaciółka, zaparkowała gdzieś obok | 49 |
| `rozmowa.492.66` | Idź już! | Marta | 36 | jego żona, ma to policzone | 8 |
| `rozmowa.492.67` | Fajna ona jest. | Paweł | 38 | dostał karteczkę za wycieraczkę | 15 |
| `rozmowa.492.68` | Jak tam będzie karteczka, to ty płacisz za kolację. | Marta | 36 | jego żona, ma to policzone | 51 |
| `rozmowa.492.69` | Dlaczego ja? | Paweł | 38 | dostał karteczkę za wycieraczkę | 12 |
| `rozmowa.492.70` | Bo się śmiałeś. | Marta | 36 | jego żona, ma to policzone | 15 |
| `rozmowa.493.01` | Ja mu to powiem normalnie. Panie Zbyszku, rynek spadł. | Natalia | 26 | chce negocjować | 54 |
| `rozmowa.493.02` | Nie mów do niego „rynek”. | Gosia | 27 | boi się właściciela | 25 |
| `rozmowa.493.03` | Czemu? | Natalia | 26 | chce negocjować | 6 |
| `rozmowa.493.04` | Bo on się wtedy robi czerwony. | Gosia | 27 | boi się właściciela | 30 |
| `rozmowa.493.05` | A ile wy płacicie? | Bartek | 28 | właśnie się przeprowadził | 18 |
| `rozmowa.493.06` | Cztery czterysta. Plus media. | Natalia | 26 | chce negocjować | 29 |
| `rozmowa.493.07` | Za dwa pokoje? | Bartek | 28 | właśnie się przeprowadził | 14 |
| `rozmowa.493.08` | Za dwa pokoje i komórkę, w której jest jego rower. | Natalia | 26 | chce negocjować | 50 |
| `rozmowa.493.09` | Jego rower? | Bartek | 28 | właśnie się przeprowadził | 11 |
| `rozmowa.493.10` | On powiedział, że odbierze. | Gosia | 27 | boi się właściciela | 27 |
| `rozmowa.493.11` | Kiedy? | Bartek | 28 | właśnie się przeprowadził | 6 |
| `rozmowa.493.12` | Dwa lata temu. | Gosia | 27 | boi się właściciela | 14 |
| `rozmowa.493.13` | To wy mu przechowujecie rower. To on wam powinien płacić. | Bartek | 28 | właśnie się przeprowadził | 57 |
| `rozmowa.493.14` | Dziękuję! Mówię jej to od dwóch lat. | Natalia | 26 | chce negocjować | 36 |
| `rozmowa.493.15` | Ale on jest miły. Przyniósł nam ogórki. | Gosia | 27 | boi się właściciela | 39 |
| `rozmowa.493.16` | Gosia, za ogórki nie płaci się czterysta złotych miesięcznie. | Natalia | 26 | chce negocjować | 61 |
| `rozmowa.493.17` | Ja teraz płacę trzy osiemset, i też Mokotów. I pani sama zeszła. Mówiła, że stało puste od sierpnia. | Bartek | 28 | właśnie się przeprowadził | 100 |
| `rozmowa.493.18` | Słyszysz? Sama zeszła. | Natalia | 26 | chce negocjować | 22 |
| `rozmowa.493.19` | No bo trafił na normalną. | Gosia | 27 | boi się właściciela | 25 |
| `rozmowa.493.20` | Nie, bo teraz jest tak, że oni szukają nas, a nie my ich. Dwa lata temu pamiętasz, jak było? Staliśmy na klatce, piętnaście osób w kolejce, i jeden chłopak przyniósł ciasto. | Natalia | 26 | chce negocjować | 173 |
| `rozmowa.493.21` | Ciasto dla właściciela? | Bartek | 28 | właśnie się przeprowadził | 23 |
| `rozmowa.493.22` | Szarlotkę. I dostał to mieszkanie! | Natalia | 26 | chce negocjować | 34 |
| `rozmowa.493.23` | Ja do dzisiaj uważam, że to było nie fair. | Gosia | 27 | boi się właściciela | 42 |
| `rozmowa.493.24` | To było genialne. | Bartek | 28 | właśnie się przeprowadził | 17 |
| `rozmowa.493.25` | A teraz niech oni szarlotkę pieką. | Natalia | 26 | chce negocjować | 34 |
| `rozmowa.493.26` | Dobra, ale jak on powie „to proszę się wyprowadzić”? | Gosia | 27 | boi się właściciela | 52 |
| `rozmowa.493.27` | To się wyprowadzimy. | Natalia | 26 | chce negocjować | 20 |
| `rozmowa.493.28` | Ja się nie wyprowadzę. Ja się dopiero rozpakowałam. | Gosia | 27 | boi się właściciela | 51 |
| `rozmowa.493.29` | Mieszkasz tam dwa lata. | Natalia | 26 | chce negocjować | 23 |
| `rozmowa.493.30` | No i dopiero się rozpakowałam. | Gosia | 27 | boi się właściciela | 30 |
| `rozmowa.493.31` | Słuchajcie, mogę coś powiedzieć? Bo ja sprzedaję, ja się na tym znam. | Bartek | 28 | właśnie się przeprowadził | 69 |
| `rozmowa.493.32` | Ty sprzedajesz ekspresy do kawy. | Natalia | 26 | chce negocjować | 32 |
| `rozmowa.493.33` | No i? Człowiek to człowiek. Nie mówisz „za drogo”. Mówisz: „Bardzo nam się tu mieszka, chcemy zostać na dwa lata, ale mamy też inną ofertę”. | Bartek | 28 | właśnie się przeprowadził | 140 |
| `rozmowa.493.34` | Ale nie mamy innej oferty. | Gosia | 27 | boi się właściciela | 26 |
| `rozmowa.493.35` | On o tym nie wie. | Bartek | 28 | właśnie się przeprowadził | 17 |
| `rozmowa.493.36` | Ja się wygadam. Ja się zawsze wygadam. Ja mu się raz przyznałam, że pies był, a psa już nie było. | Gosia | 27 | boi się właściciela | 97 |
| `rozmowa.493.37` | To prawda. Pies był dwa dni, wyjechał, śladu nie było, a ta dzwoni i mówi: „Panie Zbyszku, muszę się do czegoś przyznać”. | Natalia | 26 | chce negocjować | 121 |
| `rozmowa.493.38` | I co on? | Bartek | 28 | właśnie się przeprowadził | 8 |
| `rozmowa.493.39` | Powiedział, że lubi psy. | Gosia | 27 | boi się właściciela | 24 |
| `rozmowa.493.40` | No widzisz! To dobry człowiek. | Bartek | 28 | właśnie się przeprowadził | 30 |
| `rozmowa.493.41` | Bartek, ty jesteś po czyjej stronie? | Natalia | 26 | chce negocjować | 36 |
| `rozmowa.493.42` | Po stronie psa. | Bartek | 28 | właśnie się przeprowadził | 15 |
| `rozmowa.493.43` | To może ja zadzwonię, a ty będziesz pisać mi na kartce, co mam mówić. | Gosia | 27 | boi się właściciela | 69 |
| `rozmowa.493.44` | O nie. Nie. Ostatnio tak robiłyśmy z internetem i masz teraz telewizję. | Natalia | 26 | chce negocjować | 71 |
| `rozmowa.493.45` | Sto dwadzieścia kanałów. | Gosia | 27 | boi się właściciela | 24 |
| `rozmowa.493.46` | My nie mamy telewizora, Gosia! | Natalia | 26 | chce negocjować | 30 |
| `rozmowa.493.47` | Nie macie telewizora? | Bartek | 28 | właśnie się przeprowadził | 21 |
| `rozmowa.493.48` | Nie mamy. | Natalia | 26 | chce negocjować | 9 |
| `rozmowa.493.49` | Ale kanały macie. | Bartek | 28 | właśnie się przeprowadził | 17 |
| `rozmowa.493.50` | Sto dwadzieścia. | Natalia | 26 | chce negocjować | 16 |
| `rozmowa.493.51` | Dobra, to dzwoń ty. Tylko bądź miła. | Gosia | 27 | boi się właściciela | 36 |
| `rozmowa.493.52` | Ja jestem miła. | Natalia | 26 | chce negocjować | 15 |
| `rozmowa.493.53` | Bądź miła jak ja. | Gosia | 27 | boi się właściciela | 17 |
| `rozmowa.493.54` | Kurwa, Gosia, jak ja będę miła jak ty, to nam podniesie. | Natalia | 26 | chce negocjować | 56 |
| `rozmowa.493.54.czysta` | Boże, Gosia, jak ja będę miła jak ty, to nam podniesie. | Natalia | 26 | chce negocjować | 55 |
| `rozmowa.493.55` | Ile chcecie zejść? | Bartek | 28 | właśnie się przeprowadził | 18 |
| `rozmowa.493.56` | Do czterech. | Natalia | 26 | chce negocjować | 12 |
| `rozmowa.493.57` | To powiedz trzy osiemset. | Bartek | 28 | właśnie się przeprowadził | 25 |
| `rozmowa.493.58` | Trzy osiemset?! Przecież on zawału dostanie! | Gosia | 27 | boi się właściciela | 44 |
| `rozmowa.493.59` | I wtedy on powie cztery, i wszyscy są szczęśliwi. | Bartek | 28 | właśnie się przeprowadził | 49 |
| `rozmowa.493.60` | To jest dobre. | Natalia | 26 | chce negocjować | 14 |
| `rozmowa.493.61` | To jest kłamstwo. | Gosia | 27 | boi się właściciela | 17 |
| `rozmowa.493.62` | To jest sprzedaż. | Bartek | 28 | właśnie się przeprowadził | 17 |
| `rozmowa.493.63` | Dzwonię. | Natalia | 26 | chce negocjować | 8 |
| `rozmowa.493.64` | Teraz? Tutaj? | Gosia | 27 | boi się właściciela | 13 |
| `rozmowa.493.65` | Jak nie teraz, to nigdy. Halo? Dzień dobry, panie Zbyszku. Nie, nic się nie stało… Nie, pralka działa. | Natalia | 26 | chce negocjować | 102 |
| `rozmowa.493.66` | Spytaj o rower. | Gosia | 27 | boi się właściciela | 15 |
| `rozmowa.493.67` | Cicho bądź. | Natalia | 26 | chce negocjować | 11 |
| `rozmowa.493.68` | Trzy osiemset. Trzy osiemset. | Bartek | 28 | właśnie się przeprowadził | 29 |
| `rozmowa.493.69` | Tak… No właśnie w sprawie umowy… Aha… Aha. Dobrze. No to… dziękujemy. Do widzenia. | Natalia | 26 | chce negocjować | 82 |
| `rozmowa.493.70` | I co? | Gosia | 27 | boi się właściciela | 5 |
| `rozmowa.493.71` | Sam powiedział, że cztery. | Natalia | 26 | chce negocjować | 26 |
| `rozmowa.493.72` | I wzięłaś? | Bartek | 28 | właśnie się przeprowadził | 10 |
| `rozmowa.493.73` | No wzięłam. | Natalia | 26 | chce negocjować | 11 |
| `rozmowa.493.74` | Bez niczego? Tak po prostu? | Gosia | 27 | boi się właściciela | 27 |
| `rozmowa.493.75` | Mówi, że jesteśmy spokojne. I że wpadnie po rower. | Natalia | 26 | chce negocjować | 50 |
| `rozmowa.494.01` | No jedź. No co jest. No jedźże. | Chłopak | 22 | spieszy się | 31 |
| `rozmowa.494.02` | Widzisz, Jadzia? Stoi. | Teresa | 68 | już raz ją potrącono | 22 |
| `rozmowa.494.03` | Nie stoi, tylko zwolniła. Sama. Ja nic nie robię. | Chłopak | 22 | spieszy się | 49 |
| `rozmowa.494.04` | Zepsuła się panu? | Jadzia | 66 | łagodniejsza | 17 |
| `rozmowa.494.05` | Nie wiem. Jechałem normalnie i nagle… o, zobaczy pani. Dwanaście. Wciskam do końca i dwanaście. | Chłopak | 22 | spieszy się | 95 |
| `rozmowa.494.06` | I bardzo dobrze. | Teresa | 68 | już raz ją potrącono | 16 |
| `rozmowa.494.07` | Jak dobrze, jak ja jestem spóźniony! | Chłopak | 22 | spieszy się | 36 |
| `rozmowa.494.08` | To trzeba było wyjść wcześniej. | Teresa | 68 | już raz ją potrącono | 31 |
| `rozmowa.494.09` | Tereska. | Jadzia | 66 | łagodniejsza | 8 |
| `rozmowa.494.10` | No co, Tereska. Mnie jeden taki w maju przejechał po stopie. Po stopie, proszę pana! I nawet się nie obejrzał. | Teresa | 68 | już raz ją potrącono | 110 |
| `rozmowa.494.11` | To nie byłem ja. | Chłopak | 22 | spieszy się | 16 |
| `rozmowa.494.12` | Ja nie mówię, że pan. Podobny. | Teresa | 68 | już raz ją potrącono | 30 |
| `rozmowa.494.13` | Wszyscy jesteśmy podobni. | Chłopak | 22 | spieszy się | 25 |
| `rozmowa.494.14` | Bo tu jest teraz tak zrobione, wie pan. Że one same zwalniają. Wnuczek mi mówił. Na Chmielnej, na Nowym Świecie, i tam, przy tym nowym placu. | Jadzia | 66 | łagodniejsza | 141 |
| `rozmowa.494.15` | Sama z siebie? | Chłopak | 22 | spieszy się | 14 |
| `rozmowa.494.16` | Satelita jej mówi. | Jadzia | 66 | łagodniejsza | 18 |
| `rozmowa.494.17` | Jaki satelita, Jadzia. | Teresa | 68 | już raz ją potrącono | 22 |
| `rozmowa.494.18` | No tak mówił. Że satelita widzi, gdzie jedzie, i jej każe. | Jadzia | 66 | łagodniejsza | 58 |
| `rozmowa.494.19` | No GPS, tak. To ma sens. Kurwa mać. | Chłopak | 22 | spieszy się | 35 |
| `rozmowa.494.19.czysta` | No GPS, tak. To ma sens. Kurczę no. | Chłopak | 22 | spieszy się | 35 |
| `rozmowa.494.20` | Proszę? | Teresa | 68 | już raz ją potrącono | 7 |
| `rozmowa.494.21` | Przepraszam. Nie do pani. | Chłopak | 22 | spieszy się | 25 |
| `rozmowa.494.22` | Do satelity. | Teresa | 68 | już raz ją potrącono | 12 |
| `rozmowa.494.23` | No tak jakby. | Chłopak | 22 | spieszy się | 13 |
| `rozmowa.494.24` | A daleko pan ma? | Jadzia | 66 | łagodniejsza | 16 |
| `rozmowa.494.25` | Na Powiśle. Na dwunastą. | Chłopak | 22 | spieszy się | 24 |
| `rozmowa.494.26` | To już jest dwunasta. | Jadzia | 66 | łagodniejsza | 21 |
| `rozmowa.494.27` | No wiem, że jest dwunasta! | Chłopak | 22 | spieszy się | 26 |
| `rozmowa.494.28` | Ja bym na piechotę szybciej doszła niż pan na tym. | Teresa | 68 | już raz ją potrącono | 50 |
| `rozmowa.494.29` | Pani mnie teraz nie pociesza. | Chłopak | 22 | spieszy się | 29 |
| `rozmowa.494.30` | A kto powiedział, że ja pana pocieszam? | Teresa | 68 | już raz ją potrącono | 39 |
| `rozmowa.494.31` | Rozmowa o pracę? | Jadzia | 66 | łagodniejsza | 16 |
| `rozmowa.494.32` | Skąd pani wie? | Chłopak | 22 | spieszy się | 14 |
| `rozmowa.494.33` | Koszula. Wyprasowana, ale tylko z przodu. | Jadzia | 66 | łagodniejsza | 41 |
| `rozmowa.494.34` | Widać? | Chłopak | 22 | spieszy się | 6 |
| `rozmowa.494.35` | Z tyłu widać. | Jadzia | 66 | łagodniejsza | 13 |
| `rozmowa.494.36` | Proszę się obrócić. No, no. Kto panu to prasował? | Teresa | 68 | już raz ją potrącono | 49 |
| `rozmowa.494.37` | Ja. | Chłopak | 22 | spieszy się | 3 |
| `rozmowa.494.38` | To widać. | Teresa | 68 | już raz ją potrącono | 9 |
| `rozmowa.494.39` | Myślałem, że będę siedział. | Chłopak | 22 | spieszy się | 27 |
| `rozmowa.494.40` | Bo będzie pan siedział. Niech pan się nie martwi, przodem do nich. | Jadzia | 66 | łagodniejsza | 66 |
| `rozmowa.494.41` | Tylko niech pan tyłem nie wychodzi. | Teresa | 68 | już raz ją potrącono | 35 |
| `rozmowa.494.42` | Dobra. Dziękuję. To co ja mam zrobić, zostawić ją tu? | Chłopak | 22 | spieszy się | 53 |
| `rozmowa.494.43` | Nie tu! Tu się chodzi! Pod ścianę niech pan postawi, tam jest miejsce, takie narysowane. | Teresa | 68 | już raz ją potrącono | 88 |
| `rozmowa.494.44` | Gdzie? | Chłopak | 22 | spieszy się | 6 |
| `rozmowa.494.45` | No tam, za pana plecami. Codziennie to omijam, to wiem. | Teresa | 68 | już raz ją potrącono | 55 |
| `rozmowa.494.46` | A do Powiśla pan zejdzie schodami, koło mostu, to jest dziesięć minut. Ja tam chodziłam do szkoły. | Jadzia | 66 | łagodniejsza | 98 |
| `rozmowa.494.47` | Dziesięć minut to ty chodziłaś w sześćdziesiątym ósmym roku. | Teresa | 68 | już raz ją potrącono | 60 |
| `rozmowa.494.48` | Miałam wtedy osiem lat. To on tym bardziej zdąży. | Jadzia | 66 | łagodniejsza | 49 |
| `rozmowa.494.49` | Zadzwonię, że się spóźnię. | Chłopak | 22 | spieszy się | 26 |
| `rozmowa.494.50` | I niech pan powie prawdę. | Teresa | 68 | już raz ją potrącono | 25 |
| `rozmowa.494.51` | Że co, że hulajnoga? | Chłopak | 22 | spieszy się | 20 |
| `rozmowa.494.52` | Że panu satelita kazał. | Teresa | 68 | już raz ją potrącono | 23 |
| `rozmowa.494.53` | Nie, niech pan nie mówi. Niech pan powie, że starszym paniom pan pomagał. | Jadzia | 66 | łagodniejsza | 73 |
| `rozmowa.494.54` | Ale nie pomagałem. | Chłopak | 22 | spieszy się | 18 |
| `rozmowa.494.55` | Jeszcze pan może. Tereska, daj mu siatkę. | Jadzia | 66 | łagodniejsza | 41 |
| `rozmowa.494.56` | Nie dam mu siatki, tam są jajka. | Teresa | 68 | już raz ją potrącono | 32 |
| `rozmowa.494.57` | To ja lecę. Dziękuję. Naprawdę. | Chłopak | 22 | spieszy się | 31 |
| `rozmowa.494.58` | Niech pan idzie, a nie leci! Po chodniku się idzie! | Teresa | 68 | już raz ją potrącono | 51 |
| `rozmowa.494.59` | Powodzenia! | Jadzia | 66 | łagodniejsza | 11 |
| `rozmowa.494.60` | Miły chłopak. | Teresa | 68 | już raz ją potrącono | 13 |
| `rozmowa.494.61` | Miły. | Jadzia | 66 | łagodniejsza | 5 |
| `rozmowa.494.62` | Gorzej, jak go przyjmą. | Teresa | 68 | już raz ją potrącono | 23 |
| `rozmowa.494.63` | Czemu gorzej? | Jadzia | 66 | łagodniejsza | 13 |
| `rozmowa.494.64` | Bo będzie tu codziennie jeździł. | Teresa | 68 | już raz ją potrącono | 32 |
| `rozmowa.495.01` | Ja nim jeździłem, jak ty byłeś w podstawówce. | Ojciec | 66 | pan Ryszard, uparty | 45 |
| `rozmowa.495.02` | Wiem, tato. | Syn | 38 | Tomek, cierpliwy do czasu | 11 |
| `rozmowa.495.03` | Do Bułgarii nim jechaliśmy. | Ojciec | 66 | pan Ryszard, uparty | 27 |
| `rozmowa.495.04` | Wiem. Rzygałem. | Syn | 38 | Tomek, cierpliwy do czasu | 15 |
| `rozmowa.495.05` | Rzygałeś, bo jadłeś te chipsy. | Ojciec | 66 | pan Ryszard, uparty | 30 |
| `rozmowa.495.06` | Tato. Skup się. Wjechałeś w środę do centrum? | Syn | 38 | Tomek, cierpliwy do czasu | 45 |
| `rozmowa.495.07` | Wjechałem. | Ojciec | 66 | pan Ryszard, uparty | 10 |
| `rozmowa.495.08` | Dieslem. | Syn | 38 | Tomek, cierpliwy do czasu | 8 |
| `rozmowa.495.09` | No a czym? Rowerem miałem lodówkę wieźć? | Ojciec | 66 | pan Ryszard, uparty | 40 |
| `rozmowa.495.10` | Jaką lodówkę? | Syn | 38 | Tomek, cierpliwy do czasu | 13 |
| `rozmowa.495.11` | Ciotce Heni. | Ojciec | 66 | pan Ryszard, uparty | 12 |
| `rozmowa.495.12` | Przecież jest ta strefa, od stycznia. Nie możesz starym dieslem. | Syn | 38 | Tomek, cierpliwy do czasu | 64 |
| `rozmowa.495.13` | Ja tu płacę podatki czterdzieści lat. | Ojciec | 66 | pan Ryszard, uparty | 37 |
| `rozmowa.495.14` | I dlatego możesz. | Syn | 38 | Tomek, cierpliwy do czasu | 17 |
| `rozmowa.495.15` | To mogę czy nie mogę? | Ojciec | 66 | pan Ryszard, uparty | 21 |
| `rozmowa.495.16` | Możesz, bo mieszkasz w Warszawie, płacisz tu podatki i miałeś auto wcześniej. Ale musisz to zgłosić. W urzędzie albo przez internet. | Syn | 38 | Tomek, cierpliwy do czasu | 132 |
| `rozmowa.495.17` | To po co mam zgłaszać, że mogę, jak mogę? | Ojciec | 66 | pan Ryszard, uparty | 41 |
| `rozmowa.495.18` | Żeby oni wiedzieli. | Syn | 38 | Tomek, cierpliwy do czasu | 19 |
| `rozmowa.495.19` | To niech się dowiedzą. Mają komputery. | Ojciec | 66 | pan Ryszard, uparty | 38 |
| `rozmowa.495.20` | Tato, mandat jest do pięciuset złotych. | Syn | 38 | Tomek, cierpliwy do czasu | 39 |
| `rozmowa.495.21` | Pięćset? On cały tyle nie jest wart. | Ojciec | 66 | pan Ryszard, uparty | 36 |
| `rozmowa.495.22` | No właśnie. | Syn | 38 | Tomek, cierpliwy do czasu | 11 |
| `rozmowa.495.23` | Co „no właśnie”? | Ojciec | 66 | pan Ryszard, uparty | 16 |
| `rozmowa.495.24` | Nic. | Syn | 38 | Tomek, cierpliwy do czasu | 4 |
| `rozmowa.495.25` | Powiedz, co miałeś na myśli. | Ojciec | 66 | pan Ryszard, uparty | 28 |
| `rozmowa.495.26` | Że może czas go sprzedać. | Syn | 38 | Tomek, cierpliwy do czasu | 25 |
| `rozmowa.495.27` | Aha. Czyli po to żeśmy przyszli na ławkę. | Ojciec | 66 | pan Ryszard, uparty | 41 |
| `rozmowa.495.28` | Przyszliśmy, bo jest ładnie. | Syn | 38 | Tomek, cierpliwy do czasu | 28 |
| `rozmowa.495.29` | Matka cię nasłała. | Ojciec | 66 | pan Ryszard, uparty | 18 |
| `rozmowa.495.30` | Nikt mnie nie nasłał. | Syn | 38 | Tomek, cierpliwy do czasu | 21 |
| `rozmowa.495.31` | Matka cię nasłała, bo ona od lat chce małe autko. Czerwone. Takie, wiesz, jak pudełko na kanapki. | Ojciec | 66 | pan Ryszard, uparty | 97 |
| `rozmowa.495.32` | Mama ma chore plecy i nie może wsiąść do twojego, bo jest za nisko. | Syn | 38 | Tomek, cierpliwy do czasu | 67 |
| `rozmowa.495.33` | Tego mi nie mówiła. | Ojciec | 66 | pan Ryszard, uparty | 19 |
| `rozmowa.495.34` | Bo jak mówi, to ty mówisz o Bułgarii. | Syn | 38 | Tomek, cierpliwy do czasu | 37 |
| `rozmowa.495.35` | No bo w Bułgarii jej nic nie bolało! | Ojciec | 66 | pan Ryszard, uparty | 36 |
| `rozmowa.495.36` | W Bułgarii miała trzydzieści pięć lat. | Syn | 38 | Tomek, cierpliwy do czasu | 38 |
| `rozmowa.495.37` | Pamiętasz, jak nam tam chłodnica poszła? W tych górach? | Ojciec | 66 | pan Ryszard, uparty | 55 |
| `rozmowa.495.38` | Pamiętam. I pan z osłem. | Syn | 38 | Tomek, cierpliwy do czasu | 24 |
| `rozmowa.495.39` | Pan z osłem! Rany boskie. On miał drut. Tym drutem mi to zrobił i ten drut tam jest do dzisiaj. | Ojciec | 66 | pan Ryszard, uparty | 95 |
| `rozmowa.495.40` | Czekaj, co? | Syn | 38 | Tomek, cierpliwy do czasu | 11 |
| `rozmowa.495.41` | No drut. Trzyma. | Ojciec | 66 | pan Ryszard, uparty | 16 |
| `rozmowa.495.42` | Ty jeździsz trzydzieści lat na bułgarskim drucie? | Syn | 38 | Tomek, cierpliwy do czasu | 49 |
| `rozmowa.495.43` | Dwadzieścia parę! I ani razu nie puścił. A ty mi mówisz: elektryczny. Kto ci do elektrycznego drut włoży? | Ojciec | 66 | pan Ryszard, uparty | 105 |
| `rozmowa.495.44` | Nikt nie mówi elektryczny. Normalny. Benzynowy. Pięcioletni. | Syn | 38 | Tomek, cierpliwy do czasu | 60 |
| `rozmowa.495.45` | I ile to kosztuje? | Ojciec | 66 | pan Ryszard, uparty | 18 |
| `rozmowa.495.46` | No, trzydzieści, czterdzieści tysięcy. | Syn | 38 | Tomek, cierpliwy do czasu | 38 |
| `rozmowa.495.47` | Trzydzieści tysięcy, żeby ciotce lodówkę zawieźć. | Ojciec | 66 | pan Ryszard, uparty | 49 |
| `rozmowa.495.48` | Lodówkę to mógł zawieźć sklep. | Syn | 38 | Tomek, cierpliwy do czasu | 30 |
| `rozmowa.495.49` | Sklep chciał sto dwadzieścia złotych! | Ojciec | 66 | pan Ryszard, uparty | 37 |
| `rozmowa.495.50` | No i widzisz, a mandat pięćset. | Syn | 38 | Tomek, cierpliwy do czasu | 31 |
| `rozmowa.495.51` | Ale nie dostałem mandatu. | Ojciec | 66 | pan Ryszard, uparty | 25 |
| `rozmowa.495.52` | Jeszcze nie dostałeś. | Syn | 38 | Tomek, cierpliwy do czasu | 21 |
| `rozmowa.495.53` | Kiedy to przychodzi? | Ojciec | 66 | pan Ryszard, uparty | 20 |
| `rozmowa.495.54` | Pocztą. Za jakiś czas. | Syn | 38 | Tomek, cierpliwy do czasu | 22 |
| `rozmowa.495.55` | O kurwa. To dlatego ona mnie pytała, czy było coś w skrzynce. | Ojciec | 66 | pan Ryszard, uparty | 61 |
| `rozmowa.495.55.czysta` | O kurczę. To dlatego ona mnie pytała, czy było coś w skrzynce. | Ojciec | 66 | pan Ryszard, uparty | 62 |
| `rozmowa.495.56` | Kto? | Syn | 38 | Tomek, cierpliwy do czasu | 4 |
| `rozmowa.495.57` | No matka. | Ojciec | 66 | pan Ryszard, uparty | 9 |
| `rozmowa.495.58` | Bo ja jej powiedziałem. | Syn | 38 | Tomek, cierpliwy do czasu | 23 |
| `rozmowa.495.59` | Czyli jednak się umówiliście. | Ojciec | 66 | pan Ryszard, uparty | 29 |
| `rozmowa.495.60` | No trochę się umówiliśmy. | Syn | 38 | Tomek, cierpliwy do czasu | 25 |
| `rozmowa.495.61` | Wiedziałem. Siedzę na tej ławce i czuję, że jestem na przesłuchaniu. | Ojciec | 66 | pan Ryszard, uparty | 68 |
| `rozmowa.495.62` | To co, zgłosimy to dzisiaj? Ja ci pomogę, to jest pięć minut. | Syn | 38 | Tomek, cierpliwy do czasu | 61 |
| `rozmowa.495.63` | A jak zgłosimy, to mogę jeździć? | Ojciec | 66 | pan Ryszard, uparty | 32 |
| `rozmowa.495.64` | Możesz. | Syn | 38 | Tomek, cierpliwy do czasu | 7 |
| `rozmowa.495.65` | To po co mam sprzedawać? | Ojciec | 66 | pan Ryszard, uparty | 24 |
| `rozmowa.495.66` | Bo mama nie może wsiąść. | Syn | 38 | Tomek, cierpliwy do czasu | 24 |
| `rozmowa.495.67` | To jest argument. | Ojciec | 66 | pan Ryszard, uparty | 17 |
| `rozmowa.495.68` | No. | Syn | 38 | Tomek, cierpliwy do czasu | 3 |
| `rozmowa.495.69` | A czerwony musi być? | Ojciec | 66 | pan Ryszard, uparty | 20 |
| `rozmowa.495.70` | Tego nie negocjowałem. | Syn | 38 | Tomek, cierpliwy do czasu | 22 |
| `rozmowa.495.71` | To zadzwoń do niej i spytaj, czy może być granatowy. | Ojciec | 66 | pan Ryszard, uparty | 52 |
| `rozmowa.495.72` | Sam zadzwoń. | Syn | 38 | Tomek, cierpliwy do czasu | 12 |
| `rozmowa.495.73` | Ja z nią nie rozmawiam, ona ma ze mną ciche dni. Za tę lodówkę. | Ojciec | 66 | pan Ryszard, uparty | 63 |
| `rozmowa.496.01` | No i tu był parking. Tu, gdzie stoisz, Wiesiek, tu stały samochody. | Ewa | 45 | warszawianka, dumna przewodniczka | 67 |
| `rozmowa.496.02` | A teraz? | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 8 |
| `rozmowa.496.03` | A teraz plac. | Ewa | 45 | warszawianka, dumna przewodniczka | 13 |
| `rozmowa.496.04` | No widzę, że plac. A gdzie rynek? | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 33 |
| `rozmowa.496.05` | Zaczyna się. | Jacek | 48 | jej mąż, nie przepada za spacerami | 12 |
| `rozmowa.496.06` | Wiesiek, daj spokój. Ładnie jest. Zobacz, jakie drzewa. | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 55 |
| `rozmowa.496.07` | Małe. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 5 |
| `rozmowa.496.08` | Bo młode! | Ewa | 45 | warszawianka, dumna przewodniczka | 9 |
| `rozmowa.496.09` | U nas są duże. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 14 |
| `rozmowa.496.10` | Bo u was od Kazimierza Wielkiego rosną. | Jacek | 48 | jej mąż, nie przepada za spacerami | 39 |
| `rozmowa.496.11` | No i właśnie o to chodzi. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 25 |
| `rozmowa.496.12` | Mnie się podoba. Można usiąść, dzieci biegają, nikt nie trąbi. A te krzesła można sobie przestawiać? | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 100 |
| `rozmowa.496.13` | Można! Wszystkie można! | Ewa | 45 | warszawianka, dumna przewodniczka | 23 |
| `rozmowa.496.14` | I nikt ich nie ukradnie? | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 24 |
| `rozmowa.496.15` | Pojedynczo kradną. | Jacek | 48 | jej mąż, nie przepada za spacerami | 18 |
| `rozmowa.496.16` | Nikt nie kradnie, Jacek. | Ewa | 45 | warszawianka, dumna przewodniczka | 24 |
| `rozmowa.496.17` | W Krakowie by nie postały do wieczora. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 38 |
| `rozmowa.496.18` | Czyli w czymś jednak są lepsi. | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 30 |
| `rozmowa.496.19` | Beata, ty po czyjej jesteś stronie? | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 35 |
| `rozmowa.496.20` | Ja jestem na wakacjach. | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 23 |
| `rozmowa.496.21` | Chodźcie, pokażę wam jeszcze Złotą. Też jest zrobiona, cała w zieleni. | Ewa | 45 | warszawianka, dumna przewodniczka | 70 |
| `rozmowa.496.22` | Ewa, byliśmy już na Złotej. | Jacek | 48 | jej mąż, nie przepada za spacerami | 27 |
| `rozmowa.496.23` | Nie byliśmy. | Ewa | 45 | warszawianka, dumna przewodniczka | 12 |
| `rozmowa.496.24` | Byliśmy, tylko szłaś tyłem i opowiadałaś. | Jacek | 48 | jej mąż, nie przepada za spacerami | 41 |
| `rozmowa.496.25` | To tam, gdzie Wiesiek wpadł w krzak? | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 36 |
| `rozmowa.496.26` | Nie wpadłem, tylko oglądałem. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 29 |
| `rozmowa.496.27` | Z bliska. | Jacek | 48 | jej mąż, nie przepada za spacerami | 9 |
| `rozmowa.496.28` | Bo mi rower wjechał! Skąd ja mam wiedzieć, gdzie tu się chodzi, a gdzie jeździ? U nas jest jasne. Dorożka jedzie, to się odsuwasz. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 130 |
| `rozmowa.496.29` | Trzeba patrzeć, jest inna kostka. | Ewa | 45 | warszawianka, dumna przewodniczka | 33 |
| `rozmowa.496.30` | Ja mam na kostkę patrzeć? Ja na wakacjach miałem patrzeć na Pałac. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 66 |
| `rozmowa.496.31` | To patrz. Tam jest. | Jacek | 48 | jej mąż, nie przepada za spacerami | 19 |
| `rozmowa.496.32` | Widzę. Nadal brzydki. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 21 |
| `rozmowa.496.33` | Ooo, nie. Nie mów tak. | Ewa | 45 | warszawianka, dumna przewodniczka | 22 |
| `rozmowa.496.34` | Co, bronisz Stalina? | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 20 |
| `rozmowa.496.35` | Ja nie bronię Stalina, ja bronię Pałacu! Ja tam na basen chodziłam! Ja się tam uczyłam nurkować, ja tam na studniówce byłam. | Ewa | 45 | warszawianka, dumna przewodniczka | 124 |
| `rozmowa.496.36` | Ja jej się tam oświadczyłem. | Jacek | 48 | jej mąż, nie przepada za spacerami | 28 |
| `rozmowa.496.37` | Naprawdę? Na górze? | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 19 |
| `rozmowa.496.38` | W szatni. | Jacek | 48 | jej mąż, nie przepada za spacerami | 9 |
| `rozmowa.496.39` | Jak to w szatni? | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 16 |
| `rozmowa.496.40` | No w szatni, bo winda nie działała, a on się denerwował i nie mógł czekać. | Ewa | 45 | warszawianka, dumna przewodniczka | 74 |
| `rozmowa.496.41` | Miałem pierścionek w kieszeni, a kurtkę już oddałem. Musiałem do pani szatniarki, żeby mi oddała kurtkę. | Jacek | 48 | jej mąż, nie przepada za spacerami | 104 |
| `rozmowa.496.42` | I ona wiedziała pierwsza! Ta pani! Powiedziała mi: „Proszę się zgodzić, bo zamykam”. | Ewa | 45 | warszawianka, dumna przewodniczka | 84 |
| `rozmowa.496.43` | O Jezu, jakie to piękne. | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 24 |
| `rozmowa.496.44` | U nas byś się oświadczył na Wawelu. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 35 |
| `rozmowa.496.45` | Na Wawelu też trzeba kurtkę oddać. | Jacek | 48 | jej mąż, nie przepada za spacerami | 34 |
| `rozmowa.496.46` | Wiesiek, a ty gdzie mi się oświadczyłeś? | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 40 |
| `rozmowa.496.47` | No… u twojej mamy. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 18 |
| `rozmowa.496.48` | W kuchni. Przy zlewie. | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 22 |
| `rozmowa.496.49` | Bo zmywałem! | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 12 |
| `rozmowa.496.50` | I to był ostatni raz, kiedy zmywał. | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 35 |
| `rozmowa.496.51` | Dobra, kto chce lody? | Ewa | 45 | warszawianka, dumna przewodniczka | 21 |
| `rozmowa.496.52` | A drogie tu są? | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 15 |
| `rozmowa.496.53` | Bardzo. | Jacek | 48 | jej mąż, nie przepada za spacerami | 7 |
| `rozmowa.496.54` | To ja chcę dwa. Niech stolica stawia. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 37 |
| `rozmowa.496.55` | Widzisz, Jacek? Mówiłam, że mu się spodoba. | Ewa | 45 | warszawianka, dumna przewodniczka | 43 |
| `rozmowa.496.56` | Ja nie powiedziałem, że mi się podoba. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 38 |
| `rozmowa.496.57` | Ale siedzisz. | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 13 |
| `rozmowa.496.58` | Siedzę, bo mnie nogi bolą. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 26 |
| `rozmowa.496.59` | Siedzisz i się uśmiechasz. | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 26 |
| `rozmowa.496.60` | Bo słońce mi świeci w oczy. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 27 |
| `rozmowa.496.61` | To przestaw sobie krzesło. | Jacek | 48 | jej mąż, nie przepada za spacerami | 26 |
| `rozmowa.496.62` | A mogę? | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 7 |
| `rozmowa.496.63` | No mówię ci, że wszystkie można! | Ewa | 45 | warszawianka, dumna przewodniczka | 32 |
| `rozmowa.496.64` | O. Lekkie. No dobra. To jest niegłupie. | Wiesiek | 50 | kuzyn z Krakowa, szuka dziury w całym | 39 |
| `rozmowa.496.65` | Zapiszcie sobie datę. | Beata | 47 | żona Wieśka, naprawdę jej się podoba | 21 |
| `rozmowa.497.01` | O, zobacz. Tam było moje okno. Jedenaste piętro, trzecie od lewej. | Aneta | 35 | pracowała w tym budynku | 66 |
| `rozmowa.497.02` | Tam, gdzie nie ma szyby? | Kuba | 32 | młodszy kolega, nowy w Warszawie | 24 |
| `rozmowa.497.03` | Tam, gdzie nie ma szyby. | Aneta | 35 | pracowała w tym budynku | 24 |
| `rozmowa.497.04` | Trochę smutno. | Kuba | 32 | młodszy kolega, nowy w Warszawie | 14 |
| `rozmowa.497.05` | No trochę. Ja tam przepłakałam z pół dwa tysiące osiemnastego. | Aneta | 35 | pracowała w tym budynku | 62 |
| `rozmowa.497.06` | Aż tak? | Kuba | 32 | młodszy kolega, nowy w Warszawie | 7 |
| `rozmowa.497.07` | Miałam szefową, która mówiła „kochana”. Jak ktoś w pracy mówi do ciebie „kochana”, to uciekaj. | Aneta | 35 | pracowała w tym budynku | 94 |
| `rozmowa.497.08` | Nasza mówi „słoneczko”. | Kuba | 32 | młodszy kolega, nowy w Warszawie | 23 |
| `rozmowa.497.09` | No to wiesz. | Aneta | 35 | pracowała w tym budynku | 12 |
| `rozmowa.497.10` | Przepraszam państwa. Państwo tam pracowali? | Leszek | 71 | stawiał te mury | 43 |
| `rozmowa.497.11` | Ja pracowałam. Dawno. | Aneta | 35 | pracowała w tym budynku | 21 |
| `rozmowa.497.12` | A ja go budowałem. | Leszek | 71 | stawiał te mury | 18 |
| `rozmowa.497.13` | Serio? | Kuba | 32 | młodszy kolega, nowy w Warszawie | 6 |
| `rozmowa.497.14` | Dziewięćdziesiąty szósty, siódmy. Ja byłem od szalunków. Do osiemnastego piętra, potem mnie dali na inną budowę. | Leszek | 71 | stawiał te mury | 112 |
| `rozmowa.497.15` | O rany. To pan robił mój sufit. | Aneta | 35 | pracowała w tym budynku | 31 |
| `rozmowa.497.16` | Pani sufit, tak. I podłogę tego nad panią. | Leszek | 71 | stawiał te mury | 42 |
| `rozmowa.497.17` | I co, dobrze zrobione? | Kuba | 32 | młodszy kolega, nowy w Warszawie | 22 |
| `rozmowa.497.18` | Panie. To jest tak zrobione, że oni się z tym jeszcze namęczą. | Leszek | 71 | stawiał te mury | 62 |
| `rozmowa.497.19` | Podobno najpierw środek wyrywają, a potem dopiero resztę. | Aneta | 35 | pracowała w tym budynku | 57 |
| `rozmowa.497.20` | No bo jak inaczej, tu ludzie chodzą, tramwaje. Nie wysadzą. Będą tak dłubać. Jak zęba. | Leszek | 71 | stawiał te mury | 86 |
| `rozmowa.497.21` | Trzydzieści lat i do rozbiórki. Ja mam starsze meble. | Kuba | 32 | młodszy kolega, nowy w Warszawie | 53 |
| `rozmowa.497.22` | Ja mam starszą kurtkę. Tę. | Leszek | 71 | stawiał te mury | 26 |
| `rozmowa.497.23` | A na co to wymieniają? | Aneta | 35 | pracowała w tym budynku | 22 |
| `rozmowa.497.24` | Na wyższy. Prawie dwa razy. | Kuba | 32 | młodszy kolega, nowy w Warszawie | 27 |
| `rozmowa.497.25` | I ten wyższy też rozbiorą. | Leszek | 71 | stawiał te mury | 26 |
| `rozmowa.497.26` | Niech pan nie mówi. | Kuba | 32 | młodszy kolega, nowy w Warszawie | 19 |
| `rozmowa.497.27` | Ja już nie zobaczę, ale pan zobaczy. Pan sobie wtedy przypomni, że taki jeden panu mówił. | Leszek | 71 | stawiał te mury | 89 |
| `rozmowa.497.28` | A pamięta pan ten znak na dachu? Ten samochodowy, co się kręcił? | Aneta | 35 | pracowała w tym budynku | 64 |
| `rozmowa.497.29` | No jak nie, jak było go z Woli widać. Żona mówiła: „Leszek, patrz, twoje się kręci”. | Leszek | 71 | stawiał te mury | 84 |
| `rozmowa.497.30` | Ja na niego patrzyłam, jak czekałam na autobus. Liczyłam obroty. | Aneta | 35 | pracowała w tym budynku | 64 |
| `rozmowa.497.31` | I ile było? | Kuba | 32 | młodszy kolega, nowy w Warszawie | 11 |
| `rozmowa.497.32` | Nie wiem, zawsze przyjeżdżał autobus. | Aneta | 35 | pracowała w tym budynku | 37 |
| `rozmowa.497.33` | Pani, a w środku jak tam było? Bo ja nigdy nie byłem. | Leszek | 71 | stawiał te mury | 53 |
| `rozmowa.497.34` | Jak to pan nie był, przecież pan budował. | Aneta | 35 | pracowała w tym budynku | 41 |
| `rozmowa.497.35` | Ale potem. Jak już było zrobione. To już nas nie wpuszczali. Raz podszedłem, to ochroniarz mówi: „Pan do kogo?” | Leszek | 71 | stawiał te mury | 111 |
| `rozmowa.497.36` | I co pan powiedział? | Aneta | 35 | pracowała w tym budynku | 20 |
| `rozmowa.497.37` | Że do nikogo. No bo do kogo. | Leszek | 71 | stawiał te mury | 28 |
| `rozmowa.497.38` | Kurczę. | Kuba | 32 | młodszy kolega, nowy w Warszawie | 7 |
| `rozmowa.497.39` | To ja panu powiem. Była taka wykładzina, szara. Ekspres, co zawsze przeciekał. I z kuchni było widać całą Wolę, aż po horyzont. Jak była burza, to wszyscy szli do kuchni. | Aneta | 35 | pracowała w tym budynku | 170 |
| `rozmowa.497.40` | To ładnie. | Leszek | 71 | stawiał te mury | 10 |
| `rozmowa.497.41` | To było najładniejsze w tej pracy. | Aneta | 35 | pracowała w tym budynku | 34 |
| `rozmowa.497.42` | No. To dobrze, że ktoś patrzył. | Leszek | 71 | stawiał te mury | 31 |
| `rozmowa.497.43` | Pan by się z nami napił kawy? My mamy jeszcze pół godziny. | Kuba | 32 | młodszy kolega, nowy w Warszawie | 58 |
| `rozmowa.497.44` | Kuba, mamy piętnaście minut. | Aneta | 35 | pracowała w tym budynku | 28 |
| `rozmowa.497.45` | Słoneczko nam wybaczy. | Kuba | 32 | młodszy kolega, nowy w Warszawie | 22 |
| `rozmowa.497.46` | A dziękuję. Ja kawy nie mogę, serce. Ale herbatę to bym mógł. | Leszek | 71 | stawiał te mury | 61 |
| `rozmowa.497.47` | To chodźmy na herbatę. | Aneta | 35 | pracowała w tym budynku | 22 |
| `rozmowa.497.48` | Tylko ja jeszcze chwilę popatrzę. O, widzicie państwo? Ten facet w żółtym kasku. On to źle trzyma. | Leszek | 71 | stawiał te mury | 98 |
| `rozmowa.497.49` | Z tej odległości pan widzi? | Kuba | 32 | młodszy kolega, nowy w Warszawie | 27 |
| `rozmowa.497.50` | Ja to z domu widzę. | Leszek | 71 | stawiał te mury | 19 |
| `rozmowa.497.51` | Niech mu pan nie krzyczy. | Aneta | 35 | pracowała w tym budynku | 25 |
| `rozmowa.497.52` | Nie będę krzyczał. Ja mu tylko powiem. | Leszek | 71 | stawiał te mury | 38 |
| `rozmowa.498.01` | Ty spałeś dzisiaj? | Renata | 46 | nie śpi od tygodnia | 18 |
| `rozmowa.498.02` | O której? | Krzysztof | 49 | sąsiad z góry | 9 |
| `rozmowa.498.03` | No w nocy, Krzysiek. W nocy się śpi. | Renata | 46 | nie śpi od tygodnia | 36 |
| `rozmowa.498.04` | Do drugiej spałem. | Krzysztof | 49 | sąsiad z góry | 18 |
| `rozmowa.498.05` | No właśnie. Bo o drugiej przejechał. | Renata | 46 | nie śpi od tygodnia | 36 |
| `rozmowa.498.06` | Trzech ich było. | Krzysztof | 49 | sąsiad z góry | 16 |
| `rozmowa.498.07` | Ja jednego słyszałam. Ale trzy razy. | Renata | 46 | nie śpi od tygodnia | 36 |
| `rozmowa.498.08` | Nie, to było trzech. Pierwszy taki niski, potem dwa wyższe. I jeden strzelał z rury. | Krzysztof | 49 | sąsiad z góry | 84 |
| `rozmowa.498.09` | Ja myślałam, że to na serio strzelają. Położyłam się na podłogę. | Renata | 46 | nie śpi od tygodnia | 64 |
| `rozmowa.498.10` | Na podłogę? | Krzysztof | 49 | sąsiad z góry | 11 |
| `rozmowa.498.11` | No co, na filmach tak robią! Leżę na tej podłodze, w piżamie, i myślę: Renata, masz czterdzieści sześć lat, jutro zebranie. | Renata | 46 | nie śpi od tygodnia | 123 |
| `rozmowa.498.12` | Ja chodzę na balkon i im grożę. | Krzysztof | 49 | sąsiad z góry | 31 |
| `rozmowa.498.13` | Czym? | Renata | 46 | nie śpi od tygodnia | 5 |
| `rozmowa.498.14` | Kapciem. | Krzysztof | 49 | sąsiad z góry | 8 |
| `rozmowa.498.15` | Tata serio grozi kapciem. Mam filmik. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 37 |
| `rozmowa.498.16` | Usuń ten filmik. | Krzysztof | 49 | sąsiad z góry | 16 |
| `rozmowa.498.17` | Ma cztery tysiące wyświetleń. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 29 |
| `rozmowa.498.18` | Ile? | Krzysztof | 49 | sąsiad z góry | 4 |
| `rozmowa.498.19` | Pokaż. No pokaż. O Matko Boska, Krzysiek, w tych gaciach? | Renata | 46 | nie śpi od tygodnia | 57 |
| `rozmowa.498.20` | Igor, usuń to w tej chwili. | Krzysztof | 49 | sąsiad z góry | 27 |
| `rozmowa.498.21` | Ludzie cię kochają. „Szeryf z Marszałkowskiej”. Ktoś napisał, że chce taki kubek. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 81 |
| `rozmowa.498.22` | A gdzie policja? Bo ja dzwoniłam. Pani mi mówi: „A czy widzi pani numer rejestracyjny?” Proszę pani, ja widzę podłogę! | Renata | 46 | nie śpi od tygodnia | 118 |
| `rozmowa.498.23` | Zanim przyjadą, to tamci są już w Piasecznie. | Krzysztof | 49 | sąsiad z góry | 45 |
| `rozmowa.498.24` | Bo oni się skrzykują. Mają grupy. Piszą, gdzie o której. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 56 |
| `rozmowa.498.25` | A ty skąd to wiesz? | Renata | 46 | nie śpi od tygodnia | 19 |
| `rozmowa.498.26` | No… wszyscy wiedzą. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 19 |
| `rozmowa.498.27` | Igor. | Krzysztof | 49 | sąsiad z góry | 5 |
| `rozmowa.498.28` | Co? | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 3 |
| `rozmowa.498.29` | Skąd ty to wiesz? | Krzysztof | 49 | sąsiad z góry | 17 |
| `rozmowa.498.30` | Kolega mi mówił. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 16 |
| `rozmowa.498.31` | Jaki kolega. | Krzysztof | 49 | sąsiad z góry | 12 |
| `rozmowa.498.32` | Tato, ja jeżdżę twoim kombi. Tam się w trzy minuty robi setka. Z górki. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 71 |
| `rozmowa.498.33` | Czyli byłeś. | Renata | 46 | nie śpi od tygodnia | 12 |
| `rozmowa.498.34` | Raz. Popatrzeć. Stałem na chodniku. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 35 |
| `rozmowa.498.35` | Ja cię kurwa zabiję. | Krzysztof | 49 | sąsiad z góry | 20 |
| `rozmowa.498.35.czysta` | Ja cię chyba uduszę. | Krzysztof | 49 | sąsiad z góry | 20 |
| `rozmowa.498.36` | Ale tylko stałem! I powiem wam, że to jest nudne. Stoi się dwie godziny na parkingu, wszyscy patrzą sobie w silniki, a potem ktoś robi „wruuum” i koniec. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 153 |
| `rozmowa.498.37` | I ten koniec jest pod moim oknem. | Renata | 46 | nie śpi od tygodnia | 33 |
| `rozmowa.498.38` | No ten koniec jest u pani, tak. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 31 |
| `rozmowa.498.39` | W zeszłym roku na tym przejściu dziewczyna ledwo odskoczyła. Ja to widziałem. Ja do dzisiaj, jak idę z psem, to patrzę trzy razy. | Krzysztof | 49 | sąsiad z góry | 129 |
| `rozmowa.498.40` | Ja też. | Renata | 46 | nie śpi od tygodnia | 7 |
| `rozmowa.498.41` | I to nie chodzi, że głośno. Znaczy chodzi, że głośno. Ale to jest dwie tony, rozumiesz? Dwie tony i jakiś chłopak, co ma prawko od wtorku. | Krzysztof | 49 | sąsiad z góry | 138 |
| `rozmowa.498.42` | Ja mam od środy. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 16 |
| `rozmowa.498.43` | No właśnie! | Krzysztof | 49 | sąsiad z góry | 11 |
| `rozmowa.498.44` | Dobra, już, rozumiem. Nie pojadę więcej. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 40 |
| `rozmowa.498.45` | I tego kolegę też nie chcę widzieć. | Krzysztof | 49 | sąsiad z góry | 35 |
| `rozmowa.498.46` | Którego? | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 8 |
| `rozmowa.498.47` | Tego, co ci mówił. | Krzysztof | 49 | sąsiad z góry | 18 |
| `rozmowa.498.48` | Tato, to był Maciek. Ty go uczyłeś jeździć. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 43 |
| `rozmowa.498.49` | Maciek? | Krzysztof | 49 | sąsiad z góry | 7 |
| `rozmowa.498.50` | Ten miły? Co mi szafę wnosił? | Renata | 46 | nie śpi od tygodnia | 29 |
| `rozmowa.498.51` | Ten miły. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 9 |
| `rozmowa.498.52` | Ja z nim porozmawiam. | Krzysztof | 49 | sąsiad z góry | 21 |
| `rozmowa.498.53` | Tylko bez kapcia. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 17 |
| `rozmowa.498.54` | A może by te progi zrobili. Albo kamery. Moja siostra na Pradze ma kamerę i mówi, że cisza jak na wsi. | Renata | 46 | nie śpi od tygodnia | 102 |
| `rozmowa.498.55` | Pisałem. W marcu pisałem. | Krzysztof | 49 | sąsiad z góry | 25 |
| `rozmowa.498.56` | I co? | Renata | 46 | nie śpi od tygodnia | 5 |
| `rozmowa.498.57` | Odpisali, że dziękują za zgłoszenie. | Krzysztof | 49 | sąsiad z góry | 36 |
| `rozmowa.498.58` | No to jak dziękują, to ładnie. | Renata | 46 | nie śpi od tygodnia | 30 |
| `rozmowa.498.59` | Ładnie. | Krzysztof | 49 | sąsiad z góry | 7 |
| `rozmowa.498.60` | A może puścimy im ten filmik? Serio. Napiszemy: „Szeryf prosi o ciszę po dwudziestej drugiej”. Oni to wszyscy oglądają. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 119 |
| `rozmowa.498.61` | To nie jest głupie. | Renata | 46 | nie śpi od tygodnia | 19 |
| `rozmowa.498.62` | To jest bardzo głupie. | Krzysztof | 49 | sąsiad z góry | 22 |
| `rozmowa.498.63` | Krzysiek, ja bym mogła wreszcie spać. | Renata | 46 | nie śpi od tygodnia | 37 |
| `rozmowa.498.64` | Ale w spodniach mnie nagrasz. | Krzysztof | 49 | sąsiad z góry | 29 |
| `rozmowa.498.65` | W spodniach nie zadziała. | Igor | 21 | syn Krzysztofa, właśnie zrobił prawo jazdy | 25 |
| `rozmowa.601.01` | Двадцять хвилин, Денисе. Двадцять.<br>Dwadzieścia minut, Denis. Dwadzieścia. | Аліна | 21 | udaje obrażoną, rozbawiona | 34 |
| `rozmowa.601.02` | Та я тут був! Я під пальмою стояв!<br>Przecież tu byłem! Pod palmą stałem! | Денис | 22 | zdyszany, tłumaczy się | 34 |
| `rozmowa.601.03` | Я писала: під Ротондою.<br>Pisałam: pod Rotundą. | Аліна | 21 | udaje obrażoną, rozbawiona | 23 |
| `rozmowa.601.04` | Ну так… вона ж кругла. Я думав, це про рондо.<br>No tak… ona jest okrągła. Myślałem, że chodzi o rondo. | Денис | 22 | zdyszany, tłumaczy się | 45 |
| `rozmowa.601.05` | Ти чотири роки в Варшаві.<br>Jesteś w Warszawie cztery lata. | Аліна | 21 | udaje obrażoną, rozbawiona | 25 |
| `rozmowa.601.06` | Три з половиною! І я на Празі живу, у нас там пальми нема.<br>Trzy i pół! I mieszkam na Pradze, tam nie mamy palmy. | Денис | 22 | zdyszany, tłumaczy się | 58 |
| `rozmowa.601.07` | А телефон?<br>A telefon? | Аліна | 21 | udaje obrażoną, rozbawiona | 10 |
| `rozmowa.601.08` | Сів.<br>Padł. | Денис | 22 | zdyszany, tłumaczy się | 4 |
| `rozmowa.601.09` | Ти мені щойно з нього сторіс лайкнув.<br>Przed chwilą polubiłeś z niego moją relację. | Аліна | 21 | udaje obrażoną, rozbawiona | 37 |
| `rozmowa.601.10` | …Блядь. Ну, він потім сів.<br>…Kurwa. No, potem padł. | Денис | 22 | zdyszany, tłumaczy się | 26 |
| `rozmowa.601.10.czysta` | …Чорт. Ну, він потім сів.<br>czytaj: Чорт. Ну, він потім сів.<br>…Cholera. No, potem padł. | Денис | 22 | zdyszany, tłumaczy się | 24 |
| `rozmowa.601.11` | Добре. Кава з тебе. І те тістечко, з маком.<br>Dobra. Stawiasz kawę. I to ciastko, z makiem. | Аліна | 21 | udaje obrażoną, rozbawiona | 43 |
| `rozmowa.601.12` | Два тістечка. Тільки не ображайся.<br>Dwa ciastka. Tylko się nie obrażaj. | Денис | 22 | zdyszany, tłumaczy się | 34 |
| `rozmowa.601.13` | Та я не ображаюсь. Я голодна, дурню. Пішли.<br>Nie obrażam się. Jestem głodna, głupku. Chodź. | Аліна | 21 | udaje obrażoną, rozbawiona | 43 |
| `rozmowa.602.01` | Моя вже мене виправляє. При людях, розумієш?<br>Moja już mnie poprawia. Przy ludziach, rozumiesz? | Оля | 37 | zmęczona, ciepła | 44 |
| `rozmowa.602.02` | А що ти сказала?<br>A co powiedziałaś? | Ірина | 41 | praktyczna, dowcipna | 16 |
| `rozmowa.602.03` | Та в магазині. Кажу: «проше пані, дві булки». А вона: «Мамо, бу-у-лки».<br>No w sklepie. Mówię: „proszę pani, dwie bułki”. A ona: „Mamo, bu-u-łki”. | Оля | 37 | zmęczona, ciepła | 71 |
| `rozmowa.602.04` | Моя перестала зі мною в чергу ставати. Каже, їй соромно.<br>Moja przestała ze mną stać w kolejce. Mówi, że jej wstyd. | Ірина | 41 | praktyczna, dowcipna | 56 |
| `rozmowa.602.05` | А потім прийшла і питає: «Мам, а як українською „ołówek”?»<br>A potem przychodzi i pyta: „Mamo, a jak po ukraińsku będzie »ołówek«?” | Оля | 37 | zmęczona, ciepła | 58 |
| `rozmowa.602.06` | Ой.<br>Oj. | Ірина | 41 | praktyczna, dowcipna | 3 |
| `rozmowa.602.07` | Отож. Я стою і думаю: сміятися мені чи плакати.<br>No właśnie. Stoję i myślę: śmiać się czy płakać. | Оля | 37 | zmęczona, ciepła | 47 |
| `rozmowa.602.08` | І що ти?<br>I co ty? | Ірина | 41 | praktyczna, dowcipna | 8 |
| `rozmowa.602.09` | Сказала: «Олівець, сонечко». Записала на холодильнику.<br>Powiedziałam: „Oliweć, słoneczko”. Zapisałam na lodówce. | Оля | 37 | zmęczona, ciepła | 54 |
| `rozmowa.602.10` | У нас весь холодильник у таких папірцях. Чоловік каже, скоро молоко не знайдемо.<br>U nas cała lodówka w takich karteczkach. Mąż mówi, że niedługo nie znajdziemy mleka. | Ірина | 41 | praktyczna, dowcipna | 80 |
| `rozmowa.602.11` | А ти в суботу приходь зі своєю. Хай між собою балакають.<br>A ty w sobotę przyjdź ze swoją. Niech między sobą gadają. | Оля | 37 | zmęczona, ciepła | 56 |
| `rozmowa.602.12` | Прийду. Вареників наліплю. Бо ті, з пачки, ну… ти ж сама знаєш.<br>Przyjdę. Nalepię pierogów. Bo te z paczki, no… sama wiesz. | Ірина | 41 | praktyczna, dowcipna | 63 |
| `rozmowa.603.01` | Він каже: «Це на вчора». Як це, блядь, на вчора?<br>On mówi: „To na wczoraj”. Jak to, kurwa, na wczoraj? | Сашко | 27 | wkurzony, szybki | 48 |
| `rozmowa.603.01.czysta` | Він каже: «Це на вчора». Як це, блін, на вчора?<br>On mówi: „To na wczoraj”. Jak to, kurde, na wczoraj? | Сашко | 27 | wkurzony, szybki | 47 |
| `rozmowa.603.02` | Спокійно. Кава є?<br>Spokojnie. Kawa jest? | Вітя | 47 | stary wyjadacz, spokojny | 17 |
| `rozmowa.603.03` | Ми цю яму у вівторок закопали!<br>Zakopaliśmy ten dół we wtorek! | Сашко | 27 | wkurzony, szybki | 30 |
| `rozmowa.603.04` | А в середу приїхали водопровідники і розкопали.<br>A w środę przyjechali wodociągowcy i rozkopali. | Вітя | 47 | stary wyjadacz, spokojny | 47 |
| `rozmowa.603.05` | А завтра?<br>A jutro? | Сашко | 27 | wkurzony, szybki | 9 |
| `rozmowa.603.06` | Завтра газ.<br>Jutro gaz. | Вітя | 47 | stary wyjadacz, spokojny | 11 |
| `rozmowa.603.07` | Та ну. А чого вони не можуть разом?<br>No weź. A czemu nie mogą razem? | Сашко | 27 | wkurzony, szybki | 35 |
| `rozmowa.603.08` | Сашко. Я в цьому місті дев'ять років. Цю яму я копаю… вчетверте.<br>Saszko. Jestem w tym mieście dziewięć lat. Ten dół kopię… czwarty raz. | Вітя | 47 | stary wyjadacz, spokojny | 64 |
| `rozmowa.603.09` | Цю саму?<br>Ten sam? | Сашко | 27 | wkurzony, szybki | 8 |
| `rozmowa.603.10` | Цю саму. Я її вже по каменях впізнаю.<br>Ten sam. Poznaję go już po kamieniach. | Вітя | 47 | stary wyjadacz, spokojny | 37 |
| `rozmowa.603.11` | Пиздець.<br>Ja pierdolę. | Сашко | 27 | wkurzony, szybki | 8 |
| `rozmowa.603.11.czysta` | Капець.<br>Masakra. | Сашко | 27 | wkurzony, szybki | 7 |
| `rozmowa.603.12` | Чого капець? Робота є. Пий каву, поки гаряча.<br>Czemu masakra? Robota jest. Pij kawę, póki gorąca. | Вітя | 47 | stary wyjadacz, spokojny | 45 |
| `rozmowa.604.01` | Дивись. Злота, чотири, квартира чотири. А він пише: «сорок чотири».<br>Patrz. Złota cztery, mieszkania cztery. A on pisze: „czterdzieści cztery”. | Ярик | 24 | kurier, zgubiony | 67 |
| `rozmowa.604.02` | То це ж хмарочос. Он той, як вітрило.<br>To przecież ten wieżowiec. O tamten, jak żagiel. | Настя | 26 | bystra, bez litości | 37 |
| `rozmowa.604.03` | Там охорона мене не пускає. Кажуть: «Який поверх?» А я звідки знаю?<br>Tam mnie ochrona nie wpuszcza. Mówią: „Które piętro?”. A skąd mam wiedzieć? | Ярик | 24 | kurier, zgubiony | 67 |
| `rozmowa.604.04` | Подзвони.<br>Zadzwoń. | Настя | 26 | bystra, bez litości | 9 |
| `rozmowa.604.05` | Дзвонив! Він каже: «Зараз спущусь». Це було… тринадцять хвилин тому.<br>Dzwoniłem! Mówi: „Zaraz zejdę”. To było… trzynaście minut temu. | Ярик | 24 | kurier, zgubiony | 68 |
| `rozmowa.604.06` | Ну так там п'ятдесят два поверхи.<br>No bo tam są pięćdziesiąt dwa piętra. | Настя | 26 | bystra, bez litości | 33 |
| `rozmowa.604.07` | Він що, сходами йде?!<br>To co on, schodami idzie?! | Ярик | 24 | kurier, zgubiony | 21 |
| `rozmowa.604.08` | А що там?<br>A co tam masz? | Настя | 26 | bystra, bez litości | 9 |
| `rozmowa.604.09` | Суп.<br>Zupę. | Ярик | 24 | kurier, zgubiony | 4 |
| `rozmowa.604.10` | Ой, Ярику. То вже не суп. То вже історія.<br>Oj, Jarik. To już nie zupa. To już historia. | Настя | 26 | bystra, bez litości | 41 |
| `rozmowa.604.11` | Чекай… дзвонить. Так! Так, я внизу! …Що значить «не ваш»?<br>Czekaj… dzwoni. Tak! Tak, jestem na dole! …Jak to „nie pana”? | Ярик | 24 | kurier, zgubiony | 57 |
| `rozmowa.604.12` | Чотири дріб чотири. Я ж казала.<br>Cztery łamane przez cztery. Mówiłam. | Настя | 26 | bystra, bez litości | 31 |
| `rozmowa.604.13` | Ти казала «вітрило»!<br>Mówiłaś „żagiel”! | Ярик | 24 | kurier, zgubiony | 20 |
| `rozmowa.605.01` | О. А цей я знаю. Такий самий у Москві стоїть.<br>O. A ten znam. Taki sam stoi w Moskwie. | Бабуся Галя | 70 | stanowcza, ciekawska | 45 |
| `rozmowa.605.02` | Бабо, тихіше.<br>Babciu, ciszej. | Максим | 18 | cierpliwy, trochę zażenowany | 13 |
| `rozmowa.605.03` | А що я такого сказала? Стоїть же!<br>A co ja takiego powiedziałam? No stoi! | Бабуся Галя | 70 | stanowcza, ciekawska | 33 |
| `rozmowa.605.04` | Тут це… ну, болюча тема. Поїхали краще нагору, там видно все місто.<br>Tu to jest… no, drażliwy temat. Lepiej wjedźmy na górę, stamtąd widać całe miasto. | Максим | 18 | cierpliwy, trochę zażenowany | 67 |
| `rozmowa.605.05` | Скільки?<br>Ile? | Бабуся Галя | 70 | stanowcza, ciekawska | 8 |
| `rozmowa.605.06` | Та я заплачу.<br>Przecież ja zapłacę. | Максим | 18 | cierpliwy, trochę zażenowany | 13 |
| `rozmowa.605.07` | Я не питаю, хто. Я питаю, скільки.<br>Nie pytam, kto. Pytam, ile. | Бабуся Галя | 70 | stanowcza, ciekawska | 34 |
| `rozmowa.605.08` | …Двадцять вісім.<br>…Dwadzieścia osiem. | Максим | 18 | cierpliwy, trochę zażenowany | 16 |
| `rozmowa.605.09` | За ліфт?! Та я за ці гроші полуниці куплю. Два кіло!<br>Za windę?! Za te pieniądze kupię truskawek. Dwa kilo! | Бабуся Галя | 70 | stanowcza, ciekawska | 52 |
| `rozmowa.605.10` | Бабо, ну це ж один раз.<br>Babciu, to przecież jeden raz. | Максим | 18 | cierpliwy, trochę zażenowany | 23 |
| `rozmowa.605.11` | Отож. Один раз і подивлюся. Знизу.<br>No właśnie. Jeden raz popatrzę. Z dołu. | Бабуся Галя | 70 | stanowcza, ciekawska | 34 |
| `rozmowa.605.12` | Бабо… одне фото. На тлі годинника. Для мами.<br>Babciu… jedno zdjęcie. Na tle zegara. Dla mamy. | Максим | 18 | cierpliwy, trochę zażenowany | 44 |
| `rozmowa.605.13` | Ну добре. Тільки щоб шпиль не з голови ріс. Як минулого разу.<br>No dobrze. Tylko żeby iglica nie wyrastała mi z głowy. Jak ostatnio. | Бабуся Галя | 70 | stanowcza, ciekawska | 61 |
| `rozmowa.606.01` | Стоп, стоп. А що ви написали в третьому?<br>Stop, stop. A co napisaliście w trzecim? | Катя | 23 | rozemocjonowana | 40 |
| `rozmowa.606.02` | «Dwie książki». Легко.<br>czytaj: Двє кшьонжкі. Легко.<br>„Dwie książki”. Łatwe. | Богдан | 25 | pewny siebie, do czasu | 20 |
| `rozmowa.606.03` | А я «dwa». Блядь.<br>czytaj: А я два. Блядь.<br>A ja „dwa”. Kurwa. | Катя | 23 | rozemocjonowana | 15 |
| `rozmowa.606.03.czysta` | А я «dwa». Блін.<br>A ja „dwa”. Kurde. | Катя | 23 | rozemocjonowana | 16 |
| `rozmowa.606.04` | Та не переживай. Там же прохідний п'ятдесят відсотків.<br>Nie przejmuj się. Przecież próg to pięćdziesiąt procent. | Богдан | 25 | pewny siebie, do czasu | 54 |
| `rozmowa.606.05` | А усний? Мені дали картинку. Там пан, собака і парасолька. І все!<br>A ustny? Dali mi obrazek. Pan, pies i parasolka. I tyle! | Катя | 23 | rozemocjonowana | 65 |
| `rozmowa.606.06` | І що ти сказала?<br>I co powiedziałaś? | Богдан | 25 | pewny siebie, do czasu | 16 |
| `rozmowa.606.07` | Що собака йде на роботу.<br>Że pies idzie do pracy. | Катя | 23 | rozemocjonowana | 24 |
| `rozmowa.606.08` | Геніально.<br>Genialne. | Богдан | 25 | pewny siebie, do czasu | 10 |
| `rozmowa.606.09` | Вона сміялася! Екзаменаторка! Це добре чи погано?<br>Śmiała się! Egzaminatorka! To dobrze czy źle? | Катя | 23 | rozemocjonowana | 49 |
| `rozmowa.606.10` | Це добре. А я говорив п'ять хвилин про екологію. Без жодної помилки.<br>To dobrze. A ja mówiłem pięć minut o ekologii. Bez jednego błędu. | Богдан | 25 | pewny siebie, do czasu | 68 |
| `rozmowa.606.11` | Богдане. Тебе питали про сім'ю.<br>Bohdan. Pytali cię o rodzinę. | Леся | 24 | cicha, dobija jednym zdaniem | 31 |
| `rozmowa.606.12` | …Що?<br>…Co? | Богдан | 25 | pewny siebie, do czasu | 4 |
| `rozmowa.606.13` | Я за дверима стояла. «Proszę opowiedzieć o rodzinie».<br>czytaj: Я за дверима стояла. Проше оповєдзєчь о родзінє.<br>Stałam za drzwiami. „Proszę opowiedzieć o rodzinie”. | Леся | 24 | cicha, dobija jednym zdaniem | 48 |
| `rozmowa.606.14` | О боже. Пішли їсти.<br>O Boże. Chodźmy coś zjeść. | Катя | 23 | rozemocjonowana | 19 |
| `rozmowa.607.01` | 我跟你们说，这个就是饺子。<br>Mówię wam, to są po prostu jiaozi. | Wei | 25 | pewny siebie, rozmowny | 13 |
| `rozmowa.607.02` | 人家叫 pierogi。<br>czytaj: 人家叫皮耶罗吉。<br>Oni mówią na to pierogi. | Mei | 25 | rozbawiona, rzeczowa | 8 |
| `rozmowa.607.03` | 叫什么都行，反正是饺子。皮、馅儿、煮一下，完了。<br>Niech mówią, jak chcą, to są jiaozi. Ciasto, farsz, gotujesz i już. | Wei | 25 | pewny siebie, rozmowny | 24 |
| `rozmowa.607.04` | 里面是土豆。<br>W środku są ziemniaki. | Guo | 70 | głodny, krótko | 6 |
| `rozmowa.607.05` | ……什么？<br>czytaj: 什么？<br>…Co? | Wei | 25 | pewny siebie, rozmowny | 3 |
| `rozmowa.607.06` | 土豆，还有奶酪。<br>Ziemniaki i ser. | Guo | 70 | głodny, krótko | 8 |
| `rozmowa.607.07` | 面包着土豆？那不是主食包主食吗！<br>Ziemniaki w cieście? Przecież to zapychacz w zapychaczu! | Wei | 25 | pewny siebie, rozmowny | 16 |
| `rozmowa.607.08` | 你先尝一个再说。昨天谁一个人吃了十二个？<br>Najpierw spróbuj, potem gadaj. A kto wczoraj sam zjadł dwanaście? | Mei | 25 | rozbawiona, rzeczowa | 20 |
| `rozmowa.607.09` | 那是……那是为了研究。<br>To było… to było badawczo. | Wei | 25 | pewny siebie, rozmowny | 11 |
| `rozmowa.607.10` | 有醋吗？<br>Mają ocet? | Guo | 70 | głodny, krótko | 4 |
| `rozmowa.607.11` | 没有醋。有酸奶油。<br>Octu nie ma. Jest śmietana. | Mei | 25 | rozbawiona, rzeczowa | 9 |
| `rozmowa.607.12` | 我想回家。<br>Chcę do domu. | Guo | 70 | głodny, krótko | 5 |
| `rozmowa.607.13` | 别啊！走走走，再研究一盘。<br>No nie! Chodźcie, zbadamy jeszcze jeden talerz. | Wei | 25 | pewny siebie, rozmowny | 13 |
| `rozmowa.608.01` | 地图说往左。<br>Mapa mówi, że w lewo. | Mei | 25 | traci cierpliwość | 6 |
| `rozmowa.608.02` | 不对不对，往右。你看那个大楼，刚才在我们后面。<br>Nie, nie, w prawo. Zobacz, ten wieżowiec był przed chwilą za nami. | Wei | 25 | uparty | 23 |
| `rozmowa.608.03` | 那个大楼从哪儿看都一样！<br>Ten wieżowiec z każdej strony wygląda tak samo! | Mei | 25 | traci cierpliwość | 12 |
| `rozmowa.608.04` | 像北京展览馆。<br>Podobny do Hali Wystawowej w Pekinie. | Guo | 70 | spokojny | 7 |
| `rozmowa.608.05` | 对吧！我也觉得像。就是高了一点儿。<br>No nie? Też mi się wydaje. Tylko trochę wyższy. | Wei | 25 | uparty | 17 |
| `rozmowa.608.06` | 高了一百五十米，一点儿。<br>Sto pięćdziesiąt metrów, trochę. | Mei | 25 | traci cierpliwość | 12 |
| `rozmowa.608.07` | 我们问一下别人吧。<br>Może kogoś zapytajmy. | Wei | 25 | uparty | 9 |
| `rozmowa.608.08` | 你去问。<br>Ty zapytaj. | Mei | 25 | traci cierpliwość | 4 |
| `rozmowa.608.09` | 我波兰语就会一句：dzień dobry。<br>czytaj: 我波兰语就会一句：金，多布雷。<br>Po polsku umiem tylko: dzień dobry. | Wei | 25 | uparty | 15 |
| `rozmowa.608.10` | 够了。然后用手指。<br>Wystarczy. Resztę pokażesz palcem. | Guo | 70 | spokojny | 9 |
| `rozmowa.608.11` | 等一下……地图转过来了。是往右。<br>Czekajcie… mapa się obróciła. Jednak w prawo. | Mei | 25 | traci cierpliwość | 16 |
| `rozmowa.608.12` | 我说什么来着！<br>A nie mówiłem! | Wei | 25 | uparty | 7 |
| `rozmowa.608.13` | 你闭嘴。<br>Cicho bądź. | Mei | 25 | traci cierpliwość | 4 |

Razem: 4331 plików, 123 204 znaków.

### telefon

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `rozmowa.501.00` | No cześć, kochanie. Słuchaj, jestem pod Bożenką, co mam kupić? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 62 |
| `rozmowa.501.01` | Mleko, no. Jakie mleko? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 23 |
| `rozmowa.501.02` | Normalne. Ale oni mają osiem normalnych. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 40 |
| `rozmowa.501.03` | Dobra, to z krową. Co jeszcze? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 30 |
| `rozmowa.501.04` | Czekaj, wolniej, bo ja nie zapisuję. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 36 |
| `rozmowa.501.05` | No nie zapisuję, zapamiętuję. Mleko, masło, szczypiorek… | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 56 |
| `rozmowa.501.06` | Jaki proszek? Proszek do pieczenia czy do prania? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 49 |
| `rozmowa.501.07` | No to mów „do prania”, bo ostatnio był problem. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 47 |
| `rozmowa.501.08` | Aśka, to był jeden raz. I ciasto wyszło. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 40 |
| `rozmowa.501.09` | Awokado? Ale miękkie czy twarde? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 32 |
| `rozmowa.501.10` | A skąd ja mam wiedzieć, jakie będzie w czwartek? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 48 |
| `rozmowa.501.11` | Dobra. Wezmę dwa i zobaczymy, które wygra. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 42 |
| `rozmowa.501.99` | Dobra, wchodzę, bo mnie tu ludzie omijają. Pa, pa. Zadzwonię od kasy. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 69 |
| `most.501.502` | A właśnie, skoro mówimy o zakupach. Widziałaś to nowe BWM, co ci wysłałem? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 74 |
| `most.501.503` | A ten szczypiorek to do kanapek? Bo właśnie, z tymi kanapkami… byłem u Kacpra na zebraniu. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 90 |
| `most.501.504` | To może ja od razu wezmę więcej, bo dzwoniła twoja mama. Do mnie, nie wiem czemu do mnie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 89 |
| `most.501.505` | Czekaj, bo stoję przy kremach do opalania i mi się przypomniało. Musimy dzisiaj zdecydować z wakacjami. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 103 |
| `most.501.506` | A, i jeszcze proszek do łazienki. Bo właśnie, byłem tam dzisiaj, widziałem łazienkę. Spokojnie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 95 |
| `rozmowa.502.00` | Halo, Asia? Możesz rozmawiać? Słuchaj, widziałaś to BWM, co ci wysłałem? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 72 |
| `rozmowa.502.01` | No ale wejdź w zdjęcia. Nie w to pierwsze, w to z boku. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 55 |
| `rozmowa.502.02` | Granatowy, nie czarny. To się tak świeci. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 41 |
| `rozmowa.502.03` | Ile ma przejechane? No… sto osiemdziesiąt. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 42 |
| `rozmowa.502.04` | Tysięcy, Asia, no przecież nie metrów. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 38 |
| `rozmowa.502.05` | Ale Niemiec nim jeździł. Starszy pan. Lekarz. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 45 |
| `rozmowa.502.06` | No tak pisze w ogłoszeniu. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 26 |
| `rozmowa.502.07` | Wiem, że wszyscy tak piszą. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 27 |
| `rozmowa.502.08` | Ja nie mówię, że kupujemy. Ja mówię, że jedziemy popatrzeć. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 59 |
| `rozmowa.502.09` | Do Radomia. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 11 |
| `rozmowa.502.10` | No halo? Jesteś tam? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 20 |
| `rozmowa.502.11` | To weźmiemy dzieci, będzie wycieczka. Tam jest zamek jakiś. Chyba. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 66 |
| `rozmowa.502.99` | Dobra, to jeszcze pogadamy. Ale zobacz to zdjęcie z boku! No pa. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 64 |
| `most.502.501` | Dobra, zostawmy auto, bo ja tu stoję pod Bożenką. Co mam kupić? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 63 |
| `most.502.503` | A skoro o pieniądzach mowa, to nasz syn ma więcej niż my. Byłem na tym zebraniu. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 80 |
| `most.502.504` | Bo większe auto by się przydało, wiesz? Dzwoniła twoja mama. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 60 |
| `most.502.505` | No dobra, to jak nie auto, to chociaż wakacje. Musimy dzisiaj zdecydować. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 73 |
| `most.502.506` | Wiem, wiem, najpierw łazienka. Właśnie, byłem tam dzisiaj. Tylko spokojnie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 75 |
| `rozmowa.503.00` | Halo? No wyszedłem właśnie z tego zebrania. Trzymasz się czegoś? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 64 |
| `rozmowa.503.01` | Nie, nie, nic złego. Znaczy… usiądź. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 36 |
| `rozmowa.503.02` | Kacper sprzedaje kanapki. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 25 |
| `rozmowa.503.03` | No kanapki. W szkole. Na przerwach. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 35 |
| `rozmowa.503.04` | Te, co mu robisz rano. On je kroi na cztery i sprzedaje po trzy złote. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 70 |
| `rozmowa.503.05` | Mnie się nie śmiej, ja musiałem siedzieć poważny. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 49 |
| `rozmowa.503.06` | Pani mówi, że ma kolejkę. Że się dzieci zapisują. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 49 |
| `rozmowa.503.07` | Podobno najlepiej idą te z pastą jajeczną. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 42 |
| `rozmowa.503.08` | No ja też byłem trochę dumny, co mam ci powiedzieć. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 51 |
| `rozmowa.503.09` | Powiedziałem, że z nim porozmawiam. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 35 |
| `rozmowa.503.10` | No i porozmawiam. Muszę go spytać, gdzie są te pieniądze. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 57 |
| `rozmowa.503.11` | Bo to wychodzi z osiemset złotych, Asia. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 40 |
| `rozmowa.503.99` | Dobra, to nic mu nie mów, dopóki nie wrócę. Pa, kochanie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 57 |
| `most.503.501` | Teraz to trzeba kupić więcej chleba, nie? Ja akurat jestem pod sklepem. Co mam wziąć? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 85 |
| `most.503.502` | Jak on tak zarabia, to może się nam dorzuci. Widziałaś to BWM, co ci wysłałem? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 78 |
| `most.503.504` | Twoja mama będzie zachwycona. A właśnie, dzwoniła. Do mnie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 59 |
| `most.503.505` | To chłopak sobie zarobił na wakacje. Właśnie, bo musimy dzisiaj z tymi wakacjami zdecydować. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 92 |
| `most.503.506` | Dobrze, że chociaż jedna dobra wiadomość, bo byłem też zobaczyć łazienkę. Tylko spokojnie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 90 |
| `rozmowa.504.00` | No hej. Dzwoniła twoja mama. Tak, do mnie. Nie wiem czemu do mnie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 66 |
| `rozmowa.504.01` | Że przyjeżdża w piątek. Na weekend. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 35 |
| `rozmowa.504.02` | No tak, ale ona powiedziała „na weekend i zobaczymy”. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 53 |
| `rozmowa.504.03` | Mnie to „zobaczymy” trochę martwi. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 34 |
| `rozmowa.504.04` | Nie no, lubię ją. Lubię. Bardzo ją lubię. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 41 |
| `rozmowa.504.05` | Aśka, ostatnio przestawiła mi garnki. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 37 |
| `rozmowa.504.06` | Ja dwa miesiące szukałem pokrywki. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 34 |
| `rozmowa.504.07` | Dobrze, ja wiem, że pomaga. Ona mi wyprasowała dżinsy. W kant. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 62 |
| `rozmowa.504.08` | Byłem w nich w pracy, wyglądałem jak listonosz. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 47 |
| `rozmowa.504.09` | Nie, nic jej nie powiedziałem. Podziękowałem. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 45 |
| `rozmowa.504.10` | Ty z nią porozmawiaj, ty jesteś córka. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 38 |
| `rozmowa.504.11` | To chociaż schowaj te garnki. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 29 |
| `rozmowa.504.99` | Dobra, będzie fajnie. Będzie rosół. No, pa. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 43 |
| `most.504.501` | To trzeba coś mieć w lodówce. Ja stoję pod Bożenką, co mam kupić? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 65 |
| `most.504.502` | A jakbyśmy mieli większy samochód, tobyśmy po nią pojechali. Widziałaś to BWM, co ci wysłałem? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 94 |
| `most.504.503` | Ona pewnie Kacpra zapyta o szkołę. No właśnie, bo ja byłem na tym zebraniu. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 75 |
| `most.504.505` | A może byśmy wtedy akurat wyjechali, co? Bo z tymi wakacjami musimy dzisiaj zdecydować. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 87 |
| `most.504.506` | Tylko gdzie ona się będzie myła? Bo widziałem dzisiaj łazienkę. Spokojnie, wysłuchaj mnie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 90 |
| `rozmowa.505.00` | Asia, jesteś przy komputerze? Bo musimy dzisiaj zdecydować z tymi wakacjami. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 76 |
| `rozmowa.505.01` | No bo dzisiaj jest promocja. Jutro nie będzie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 46 |
| `rozmowa.505.02` | Wiem, że wczoraj też tak pisali. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 32 |
| `rozmowa.505.03` | Dobra, to jest tak: albo Kreta, albo Łeba. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 42 |
| `rozmowa.505.04` | No właśnie w tym rzecz, że kosztuje tyle samo. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 46 |
| `rozmowa.505.05` | Na Krecie masz jedzenie. W Łebie masz gofra za trzydzieści cztery złote. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 72 |
| `rozmowa.505.06` | Ale samolot jest o czwartej rano. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 33 |
| `rozmowa.505.07` | O czwartej wylot. Czyli wstajemy o pierwszej. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 45 |
| `rozmowa.505.08` | To się w ogóle nie kładziemy, no. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 33 |
| `rozmowa.505.09` | Z Kacprem. No. Wiem. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 20 |
| `rozmowa.505.10` | A pamiętasz, jak w Łebie padało jedenaście dni? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 47 |
| `rozmowa.505.11` | Dziesięć i pół. Bo raz poszliśmy na gofra. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 42 |
| `rozmowa.505.99` | To klikam Kretę. Klikam, Asia! No, kliknięte chyba. Pa, sprawdzę maila. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 71 |
| `most.505.501` | Dobra, krem kupimy na miejscu. A teraz mi powiedz, bo stoję pod sklepem, co mam kupić? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 86 |
| `most.505.502` | Albo byśmy pojechali samochodem. Widziałaś to BWM, co ci wysłałem? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 66 |
| `most.505.503` | Tylko Kacprowi trzeba powiedzieć. A, z Kacprem to jest cała historia. Byłem na zebraniu. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 88 |
| `most.505.504` | A twoja mama popilnuje kota. Właśnie, bo ona dzwoniła. Do mnie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 63 |
| `most.505.506` | Tam chociaż będzie normalna łazienka. Bo naszą dzisiaj widziałem. Tylko spokojnie. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 82 |
| `rozmowa.506.00` | No cześć. Byłem w mieszkaniu, widziałem łazienkę. Spokojnie. Najpierw mnie wysłuchaj. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 85 |
| `rozmowa.506.01` | Płytki są. Położone. Ładnie, równo. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 35 |
| `rozmowa.506.02` | Tylko że to nie są nasze płytki. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 32 |
| `rozmowa.506.03` | No nie nasze. Jakieś inne. Z rybkami. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 37 |
| `rozmowa.506.04` | Rybki, takie małe, co druga. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 28 |
| `rozmowa.506.05` | Pan Zenek mówi, że takie przyszły, to takie położył. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 52 |
| `rozmowa.506.06` | No spytałem! On mówi: „Myślałem, że dla dziecka”. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 49 |
| `rozmowa.506.07` | Kacper ma trzynaście lat, no wiem. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 34 |
| `rozmowa.506.08` | A nasze, słuchaj, nasze ma jakiś pan na Bielanach. Już mu położyli. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 67 |
| `rozmowa.506.09` | Podobno zadowolony. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 19 |
| `rozmowa.506.10` | Nie płacz. Asia. Ty się śmiejesz czy płaczesz? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 46 |
| `rozmowa.506.11` | No ja też nie wiem. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 19 |
| `rozmowa.506.99` | Wyślę ci zdjęcie. Może się przyzwyczaimy. No pa, kocham cię. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 60 |
| `most.506.501` | Dobra, to ja ci na pocieszenie coś kupię. Jestem pod Bożenką. Co mam wziąć? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 75 |
| `most.506.502` | To może na poprawę humoru. Widziałaś to BWM, co ci wysłałem? | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 60 |
| `most.506.503` | Ale za to Kacper sobie radzi. Słuchaj, byłem na tym zebraniu. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 61 |
| `most.506.504` | I jeszcze jedno. Dzwoniła twoja mama. No tak, akurat teraz. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 59 |
| `most.506.505` | Wiesz co, ja bym już chciał być na wakacjach. Właśnie, bo musimy dzisiaj zdecydować. | Marek | 41 | mąż dzwoni do żony, ciepły, trochę rozkojarzony | 84 |
| `rozmowa.507.00` | Stary. Stary, odbierz szybciej następnym razem. Słuchaj, poznałem dziewczynę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 77 |
| `rozmowa.507.01` | W tramwaju. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 11 |
| `rozmowa.507.02` | No normalnie, w czwórce. Nadepnąłem jej na nogę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 48 |
| `rozmowa.507.03` | Nie, no przeprosiłem! I ona mówi, że spoko, bo to nie jej buty. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 63 |
| `rozmowa.507.04` | No siostry. I tak żeśmy zaczęli gadać. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 38 |
| `rozmowa.507.05` | Zuzia. Studiuje weterynarię. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 28 |
| `rozmowa.507.06` | Przejechałem swój przystanek. Przejechałem, stary, pięć przystanków. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 68 |
| `rozmowa.507.07` | No i wysiadła, a ja dalej jadę jak debil. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 41 |
| `rozmowa.507.07.czysta` | No i wysiadła, a ja dalej jadę jak głupek. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 42 |
| `rozmowa.507.08` | Nie, no mam numer! Mam! Tylko… | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 30 |
| `rozmowa.507.09` | Zapisałem i nie wiem, czy to jest siedem, czy jeden. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 52 |
| `rozmowa.507.10` | Na ręce pisałem, no, bateria mi padła. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 38 |
| `rozmowa.507.11` | Zadzwoniłem na ten z jedynką. Odebrał ksiądz. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 45 |
| `rozmowa.507.99` | Dobra, dzwonię na ten z siódemką. Trzymaj kciuki. Nara. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 55 |
| `most.507.508` | I teraz potrzebuję normalnego pokoju, no bo gdzie ją zaproszę? Właśnie, byłem oglądać ten na Woli. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 98 |
| `most.507.509` | No i dlatego poszedłem na siłownię. Nie śmiej się. Byłem. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 57 |
| `most.507.510` | A wiesz, co jej powiedziałem, jak spytała, gdzie pracuję? Bo właśnie… rzuciłem robotę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 86 |
| `most.507.511` | Może bym ją wziął na ten koncert. Tylko że właśnie, z tymi biletami jest problem. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 81 |
| `most.507.512` | Na kawę muszę mieć, nie? Ej, ile ty masz pustych butelek w domu? | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 64 |
| `rozmowa.508.00` | Siema, Bartek. Byłem oglądać ten pokój. Ten na Woli. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 52 |
| `rozmowa.508.01` | No na zdjęciach był duży. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 25 |
| `rozmowa.508.02` | Bo facet robił zdjęcie z szafy. Serio. Stał w szafie. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 53 |
| `rozmowa.508.03` | Łóżko jest, okno jest… znaczy okno jest na korytarz. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 52 |
| `rozmowa.508.04` | No na korytarz. Widzisz, kto idzie do kibla. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 44 |
| `rozmowa.508.05` | Tysiąc dziewięćset. Plus media. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 31 |
| `rozmowa.508.06` | I jest jeden współlokator. Gra na perkusji. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 43 |
| `rozmowa.508.07` | Ale elektronicznej! W słuchawkach. Słychać tylko takie: tup, tup, tup. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 70 |
| `rozmowa.508.08` | No kurwa, wiem, że to jest dramat. Ale blisko do roboty. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 56 |
| `rozmowa.508.08.czysta` | No kurde, wiem, że to jest dramat. Ale blisko do roboty. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 56 |
| `rozmowa.508.09` | Powiedziałem, że się zastanowię. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 32 |
| `rozmowa.508.10` | A on mi na to, że mam trzech chętnych za sobą. Odwracam się, nie ma nikogo. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 75 |
| `rozmowa.508.99` | Dobra, szukam dalej. Jak coś, to śpię u ciebie. No, nara. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 57 |
| `most.508.507` | Ale słuchaj, jest też dobra wiadomość. Jak stamtąd wracałem, to poznałem dziewczynę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 84 |
| `most.508.509` | Ja tam nawet pudła nie wniosę, bo ręką nie ruszam. Byłem na siłowni. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 68 |
| `most.508.510` | Zresztą i tak nie wiem, z czego bym płacił. Bo rzuciłem robotę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 63 |
| `most.508.511` | Dobra, nieważne, mieszkanie nie ucieknie. Ale z tymi biletami na koncert jest problem. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 86 |
| `most.508.512` | Zanim się wyprowadzę, muszę oddać butelki. Właśnie, ile ty masz pustych w domu? | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 79 |
| `rozmowa.509.00` | No siema. Nie mogę podnieść telefonu do ucha, wiesz? Byłem na siłowni. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 70 |
| `rozmowa.509.01` | No byłem! Pierwszy raz od marca. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 32 |
| `rozmowa.509.02` | Ręce. Ręce mnie bolą, plecy, wszystko. Śmiać się nie mogę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 58 |
| `rozmowa.509.03` | Nie rozśmieszaj mnie, mówię serio. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 34 |
| `rozmowa.509.04` | Trener. No wziąłem trenera, bo pierwszy był za darmo. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 53 |
| `rozmowa.509.05` | Ma na imię Dorian. Czaisz? Dorian. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 34 |
| `rozmowa.509.06` | I on mi mówi: „Pokaż, ile bierzesz”. No to wziąłem. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 51 |
| `rozmowa.509.07` | No i mnie przygniotło. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 22 |
| `rozmowa.509.08` | Leżę, a jakaś babcia mi to zdjęła. Jedną ręką, stary. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 53 |
| `rozmowa.509.09` | Mówi: „Synku, oddychaj”. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 24 |
| `rozmowa.509.10` | No i mam karnet. Na rok. Nie wiem, jak to się stało. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 52 |
| `rozmowa.509.99` | Dobra, idę, muszę znaleźć jakąś windę. Trzymaj się. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 51 |
| `most.509.507` | Ale opłaciło się, bo wracam stamtąd, ledwo stoję, i poznałem dziewczynę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 72 |
| `most.509.508` | I ten karnet to jest na Woli, wiesz czemu? Bo byłem tam oglądać pokój. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 70 |
| `most.509.510` | Teraz mam czas chodzić codziennie. Bo wiesz… rzuciłem robotę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 61 |
| `most.509.511` | Do soboty mi przejdzie. Tylko właśnie, z tą sobotą i z tymi biletami jest problem. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 82 |
| `most.509.512` | Jedyne, co dziś podniosłem, to worek z butelkami. Ty, a ile ty masz pustych w domu? | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 83 |
| `rozmowa.510.00` | Bartek, siedzisz? Zrobiłem to. Rzuciłem robotę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 47 |
| `rozmowa.510.01` | No dzisiaj. Godzinę temu. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 25 |
| `rozmowa.510.02` | Wszedłem do szefa i mówię: „Panie Robercie, ja odchodzę”. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 57 |
| `rozmowa.510.03` | A on do mnie: „Dobrze, a kto ty jesteś?” | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 40 |
| `rozmowa.510.04` | Dwa lata, stary. Dwa lata tam kurwa siedzę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 43 |
| `rozmowa.510.04.czysta` | Dwa lata, stary. Dwa lata tam kurde siedzę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 43 |
| `rozmowa.510.05` | Mówię, Kuba, z magazynu. A on: „Kuba to ten wysoki”. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 52 |
| `rozmowa.510.06` | No nie jestem wysoki! | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 21 |
| `rozmowa.510.07` | Więc nie wiem, czy ja się zwolniłem, czy zwolniłem tego wysokiego. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 66 |
| `rozmowa.510.08` | Mam okres wypowiedzenia miesiąc. Znaczy jeden z nas ma. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 55 |
| `rozmowa.510.09` | Nie wiem, co będę robił. Coś się znajdzie. Mogę jeździć z jedzeniem. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 68 |
| `rozmowa.510.10` | No nie mam roweru, wiem. Nie wchodź w szczegóły. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 48 |
| `rozmowa.510.99` | Nic nie mów mojej mamie, jak ją spotkasz. No. Dzięki, nara. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 59 |
| `most.510.507` | Ale słuchaj, bo to nie wszystko. Wsiadam potem do tramwaju, wkurzony, i poznałem dziewczynę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 92 |
| `most.510.508` | To teraz muszę znaleźć coś tańszego. Byłem oglądać pokój, ten na Woli. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 70 |
| `most.510.509` | Z tych nerwów poszedłem na siłownię. Pierwszy raz od marca. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 59 |
| `most.510.511` | Przynajmniej mam wolną sobotę. Tylko że z tymi biletami na koncert jest problem. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 80 |
| `most.510.512` | Na razie to mam taki plan finansowy: ile ty masz pustych butelek w domu? | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 72 |
| `rozmowa.511.00` | Ej, słuchaj, mam problem. Pamiętasz te bilety na koncert? Na sobotę? | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 68 |
| `rozmowa.511.01` | No mam je. Mam. Tylko że one są na sobotę, ale w Gdańsku. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 57 |
| `rozmowa.511.02` | No ja też myślałem, że oni grają w Warszawie! | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 45 |
| `rozmowa.511.03` | Bo grali! Wczoraj! | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 18 |
| `rozmowa.511.04` | Nie krzycz. Nie krzycz, bo ja jestem na ulicy. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 46 |
| `rozmowa.511.05` | Dwieście czterdzieści od łebka. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 31 |
| `rozmowa.511.06` | No to są dwie opcje. Albo sprzedajemy, albo jedziemy. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 53 |
| `rozmowa.511.07` | Pociąg jest o ósmej. Wracamy o szóstej rano. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 44 |
| `rozmowa.511.08` | No nie śpimy. Kto śpi na koncertach. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 36 |
| `rozmowa.511.09` | Ty masz w niedzielę chrzciny? Jakie chrzciny? | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 45 |
| `rozmowa.511.10` | Jesteś chrzestnym?! Stary, od kiedy? | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 36 |
| `rozmowa.511.11` | To pojedziesz prosto z dworca. W garniaku na koncert, i masz z głowy. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 69 |
| `rozmowa.511.99` | Dobra, kupuję pociąg, zanim się rozmyślisz. No, nara. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 53 |
| `most.511.507` | A mogę wziąć jeszcze jedną osobę? Bo słuchaj, poznałem dziewczynę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 66 |
| `most.511.508` | A tak w ogóle, to może ja się przeprowadzę do Gdańska. Bo byłem oglądać ten pokój na Woli… | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 90 |
| `most.511.509` | Tylko nie każ mi tam skakać, bo ja się ruszać nie mogę. Byłem na siłowni. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 73 |
| `most.511.510` | Wrócę kiedy bądź, ja w poniedziałek nigdzie nie muszę. Rzuciłem robotę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 71 |
| `most.511.512` | Na bilet na pociąg to już prawie mam. Ty, ile ty masz pustych butelek w domu? | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 77 |
| `rozmowa.512.00` | Siema. Słuchaj, ile ty masz pustych butelek w domu? | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 51 |
| `rozmowa.512.01` | No pytam poważnie. Bo ja właśnie zarobiłem czterdzieści dwa złote. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 66 |
| `rozmowa.512.02` | Na kaucji! Oddałem wszystkie po urodzinach Wojtka. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 50 |
| `rozmowa.512.03` | Dwa worki. Jechałem z tym autobusem, wszyscy na mnie patrzyli jak na Mikołaja. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 78 |
| `rozmowa.512.04` | I automat mi zjadł osiem sztuk i się zaciął. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 44 |
| `rozmowa.512.05` | No i stoję, za mną kolejka, a on miga. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 38 |
| `rozmowa.512.06` | Przyszła pani i kopnęła. Pracownica! I poszło. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 46 |
| `rozmowa.512.07` | A jednej mi nie przyjął, bo zgnieciona. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 39 |
| `rozmowa.512.08` | Dmuchałem w nią, stary. Pół sklepu patrzyło, jak dmucham w butelkę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 67 |
| `rozmowa.512.09` | No pięćdziesiąt groszy to pięćdziesiąt groszy! | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 46 |
| `rozmowa.512.10` | To ja wpadnę po twoje. Fifty-fifty. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 35 |
| `rozmowa.512.99` | Dobra, weź je nie zgniataj, dopóki nie przyjdę. Na razie. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 57 |
| `most.512.507` | Ale czekaj, najlepsze. Wracam z tymi workami tramwajem i poznałem dziewczynę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 77 |
| `most.512.508` | Bo ja się muszę tego pozbyć przed przeprowadzką. Byłem oglądać ten pokój na Woli. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 81 |
| `most.512.509` | Te worki tak mnie wykończyły? Nie, to nie worki. Byłem na siłowni. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 66 |
| `most.512.510` | Śmiej się, śmiej, ale to jest teraz moja jedyna pensja. Rzuciłem robotę. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 72 |
| `most.512.511` | I to by było na pociąg. Bo właśnie, z tymi biletami na koncert jest problem. | Kuba | 24 | dzwoni do kumpla, szybki, luźny | 76 |
| `rozmowa.513.00` | Madzia? No jestem, jestem. Dobra, opowiadam ci tę randkę. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 57 |
| `rozmowa.513.01` | Nie, no wyglądał jak na zdjęciach. To był jedyny plus. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 54 |
| `rozmowa.513.02` | Przyszedł z mamą. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 17 |
| `rozmowa.513.03` | No z mamą! Znaczy ona go przywiozła i pomachała mi z auta. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 58 |
| `rozmowa.513.04` | Trzydzieści cztery lata, Magda. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 31 |
| `rozmowa.513.05` | Potem było nawet miło. Zamówił rybę. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 36 |
| `rozmowa.513.06` | I tę rybę mi przez godzinę opisywał. Skąd jest, co jadła. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 57 |
| `rozmowa.513.07` | No jest z jakiejś firmy od ryb, to jego praca. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 46 |
| `rozmowa.513.08` | A na koniec mówi, że mama pyta, czy ja jestem poważna. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 54 |
| `rozmowa.513.09` | Pisali sobie! Pod stołem! On jej zdawał relację! | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 48 |
| `rozmowa.513.10` | No ale wiesz co… był uroczy. Trochę. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 36 |
| `rozmowa.513.11` | Napisał rano. Sam. Chyba sam. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 29 |
| `rozmowa.513.99` | Dobra, muszę kończyć. Jak napisze jego mama, to ci prześlę. Buziaki. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 68 |
| `most.513.514` | Ale to nic. Jak ja dzisiaj z tą randką w głowie przyszłam do pracy, to nie uwierzysz, co zrobiła szefowa. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 105 |
| `most.513.515` | I wiesz, że ja go chyba wezmę na to wesele? Tylko że właśnie, ratuj, sukienka mi się nie zapina. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 96 |
| `most.513.516` | Powiedziałam mu, że mam kota, i on: „A co je?” Właśnie, byłam dziś z Prezesem u weterynarza. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 92 |
| `most.513.517` | Ja się muszę przewietrzyć. Słuchaj, mam pomysł. Jedziemy w piątek nad morze. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 76 |
| `most.513.518` | Ale to jeszcze nie koniec. Wracam z tej randki, patrzę w telefon, a tam… nie krzycz. Łukasz napisał. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 100 |
| `rozmowa.514.00` | Hej. Masz minutę? Bo ja muszę komuś powiedzieć, co ta kobieta dzisiaj zrobiła. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 78 |
| `rozmowa.514.01` | No szefowa, a kto. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 18 |
| `rozmowa.514.02` | Zrobiła zebranie o tym, że mamy za dużo zebrań. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 47 |
| `rozmowa.514.03` | Dwie godziny. Przysięgam. Były slajdy. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 38 |
| `rozmowa.514.04` | I potem mówi: „Umówmy się na kolejne spotkanie, żeby to podsumować”. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 68 |
| `rozmowa.514.05` | Ja się tak ugryzłam w policzek, że mi krew poleciała. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 53 |
| `rozmowa.514.06` | Nie, nie powiedziałam nic. Paweł powiedział. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 44 |
| `rozmowa.514.07` | Paweł powiedział „ja pierdolę” i miał włączony mikrofon. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 56 |
| `rozmowa.514.07.czysta` | Paweł powiedział „ja nie mogę” i miał włączony mikrofon. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 56 |
| `rozmowa.514.08` | No online było, pół firmy słyszało. Zarząd słyszał. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 51 |
| `rozmowa.514.09` | Cisza. Taka cisza, Magda, że słyszałam lodówkę. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 47 |
| `rozmowa.514.10` | A ona mówi: „Dziękuję za szczery feedback”. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 43 |
| `rozmowa.514.11` | I on dostał awans. Nie żartuję. Od poniedziałku. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 48 |
| `rozmowa.514.99` | Dobra, wracam tam, bo mam spotkanie. No właśnie. Pa. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 52 |
| `most.514.513` | No i ja z tego wszystkiego nie opowiedziałam ci najważniejszego. Byłam wczoraj na tej randce. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 93 |
| `most.514.515` | I ona też będzie na tym weselu, wiesz? A ja mam sukienkę, która się nie zapina. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 79 |
| `most.514.516` | Wyszłam wcześniej, bo kot. Byliśmy u weterynarza z Prezesem. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 60 |
| `most.514.517` | Ja muszę stąd wyjechać. Słuchaj, jedziemy w piątek nad morze. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 61 |
| `most.514.518` | I w środku tego zebrania zerkam na telefon. Obiecaj, że nie będziesz krzyczeć. Łukasz napisał. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 94 |
| `rozmowa.515.00` | Magda, ratuj. Wesele jest w sobotę, a ja mam sukienkę, która się nie zapina. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 76 |
| `rozmowa.515.01` | No kupiłam w kwietniu. W kwietniu się zapinała. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 47 |
| `rozmowa.515.02` | Do połowy. Do połowy się zapina, a potem jest życie. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 52 |
| `rozmowa.515.03` | Nie oddam, bo metkę odcięłam. Jak ostatnia kretynka. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 52 |
| `rozmowa.515.04` | Ta zielona? W zielonej byłam na ślubie Kingi. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 45 |
| `rozmowa.515.05` | Tam będą ci sami ludzie. I ten sam fotograf. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 44 |
| `rozmowa.515.06` | No i co z tego, że nikt nie pamięta. Ja pamiętam. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 49 |
| `rozmowa.515.07` | Twoja? Ta czerwona? Ty byś mi dała? | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 35 |
| `rozmowa.515.08` | Ale ty masz sto siedemdziesiąt pięć, a ja sto sześćdziesiąt. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 60 |
| `rozmowa.515.09` | Na szpilkach, no. Na szpilkach i na krześle. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 44 |
| `rozmowa.515.10` | Dobra, to ja wpadnę i zmierzę. I weź agrafki. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 45 |
| `rozmowa.515.11` | Dużo agrafek. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 13 |
| `rozmowa.515.99` | Jesteś kochana. Będę o siódmej. Pa, pa, pa. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 43 |
| `most.515.513` | A wiesz, kogo biorę? Bo ja ci jeszcze nie opowiedziałam tej randki. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 67 |
| `most.515.514` | Tylko muszę się wyrwać z pracy. A propos, nie wiesz, co dziś zrobiła szefowa. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 77 |
| `most.515.516` | Przynajmniej nie jestem w tej rodzinie najgrubsza. Byłam z Prezesem u weterynarza. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 82 |
| `most.515.517` | Albo wiesz co, olejmy to wesele. Jedziemy nad morze. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 52 |
| `most.515.518` | Bo ja muszę wyglądać. Tam może być Łukasz. No właśnie… nie krzycz. Napisał. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 75 |
| `rozmowa.516.00` | Hej, no wychodzimy właśnie od weterynarza. Tak, z Prezesem. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 59 |
| `rozmowa.516.01` | Żyje, żyje. Ja mniej. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 21 |
| `rozmowa.516.02` | Zapłaciłam czterysta złotych, żeby się dowiedzieć, że on jest gruby. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 68 |
| `rozmowa.516.03` | Pani powiedziała „otyłość”. Przy nim. On to słyszał. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 52 |
| `rozmowa.516.04` | Osiem i pół kilo. Pani wołała koleżankę, żeby zobaczyła. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 56 |
| `rozmowa.516.05` | Ja go nie przekarmiam! On ma porcje. Z wagi. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 44 |
| `rozmowa.516.06` | No i okazało się, że sąsiadka też mu daje. I ten pan z dołu. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 60 |
| `rozmowa.516.07` | On ma trzy domy, Magda. On nas wszystkich oszukuje. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 51 |
| `rozmowa.516.08` | U pana z dołu nazywa się Zbigniew. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 34 |
| `rozmowa.516.09` | No zdrada. Czuję się zdradzona, jak Boga kocham. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 48 |
| `rozmowa.516.10` | Teraz siedzi w transporterze i na mnie nie patrzy. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 50 |
| `rozmowa.516.99` | Dobra, bo on zaczyna śpiewać i ludzie się oglądają. Pa. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 55 |
| `most.516.513` | Tylko on mnie wczoraj przywitał, jak wróciłam z tej randki. Bo ja ci jeszcze nie opowiedziałam! | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 95 |
| `most.516.514` | I jeszcze musiałam to odpracować. A w pracy, słuchaj, co ta kobieta dzisiaj zrobiła. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 84 |
| `most.516.515` | Oboje musimy na dietę. Bo wesele w sobotę, a mnie się sukienka nie zapina. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 74 |
| `most.516.517` | Sąsiadka się nim zajmie, skoro taka chętna. A my, słuchaj, jedziemy w piątek nad morze. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 87 |
| `most.516.518` | A propos zdrady. Nie krzycz. Łukasz napisał. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 44 |
| `rozmowa.517.00` | No cześć. Słuchaj, mam pomysł. Jedziemy w piątek nad morze. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 59 |
| `rozmowa.517.01` | No tak po prostu. Ty, ja, koc. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 30 |
| `rozmowa.517.02` | Wiem, że pracujesz. Wszyscy pracują. Weź chorobowe. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 51 |
| `rozmowa.517.03` | Nie na mnie, na siebie. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 23 |
| `rozmowa.517.04` | Pociągiem do Gdańska, potem kolejką, i o dziesiątej jesteś w morzu. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 67 |
| `rozmowa.517.05` | No w lodowatym, ale w morzu. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 28 |
| `rozmowa.517.06` | Znalazłam pokój. Jest tani, bo jest nad smażalnią. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 50 |
| `rozmowa.517.07` | Będziemy pachnieć rybą. Trudno. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 31 |
| `rozmowa.517.08` | Magda, kiedy my ostatnio gdzieś byłyśmy? No kiedy? | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 50 |
| `rozmowa.517.09` | Radom się nie liczy. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 20 |
| `rozmowa.517.10` | Bo w Radomiu byłyśmy przez pomyłkę! | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 35 |
| `rozmowa.517.11` | No właśnie. To pakuj się. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 25 |
| `rozmowa.517.99` | Dobra, rezerwuję! Nie ma odwrotu! Pa! | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 37 |
| `most.517.513` | I tam ci wszystko opowiem na spokojnie. Albo dobra, teraz ci opowiem. Tę randkę. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 80 |
| `most.517.514` | Bo ja w tej pracy zwariuję. Wiesz, co ta kobieta dzisiaj zrobiła? | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 65 |
| `most.517.515` | O matko, czekaj. Przecież w sobotę jest wesele. I ta sukienka się nie zapina! | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 77 |
| `most.517.516` | Tylko co z kotem. Właśnie, bo ja wychodzę od weterynarza, z Prezesem. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 69 |
| `most.517.518` | I bez telefonów. Zwłaszcza ja. Bo… nie krzycz. Łukasz napisał. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 62 |
| `rozmowa.518.00` | Magda. Nie krzycz. Obiecaj, że nie będziesz krzyczeć. Łukasz napisał. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 69 |
| `rozmowa.518.01` | Prosiłam, żebyś nie krzyczała. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 30 |
| `rozmowa.518.02` | No napisał: „Hej, co u ciebie”. I taką emotkę. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 46 |
| `rozmowa.518.03` | No tę z okiem. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 14 |
| `rozmowa.518.04` | Po dwóch latach, wiem. Po tym, jak zabrał blender. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 50 |
| `rozmowa.518.05` | Nie odpisałam! Znaczy… nie odpisałam dużo. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 42 |
| `rozmowa.518.06` | „Hej”. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 6 |
| `rozmowa.518.07` | No samo „hej”! „Hej” to jest nic! | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 33 |
| `rozmowa.518.08` | I on zaraz: „Może kawa?” I ja mu na to: „A może blender?” | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 57 |
| `rozmowa.518.09` | No i nie odpisał. Dwie godziny już nie odpisuje. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 48 |
| `rozmowa.518.10` | Nie, nie czekam. Sprawdzam tylko. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 33 |
| `rozmowa.518.11` | Dobra, daj mi hasło, zmienisz mi hasło i nie powiesz jakie. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 59 |
| `rozmowa.518.99` | Dobra, kasuję numer. Kasuję… no potem skasuję. Pa. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 50 |
| `most.518.513` | A ja byłam przecież na randce wczoraj! Z normalnym! Znaczy… no właśnie, posłuchaj. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 82 |
| `most.518.514` | Dobra, zmieńmy temat, bo zwariuję. Wiesz, co dzisiaj zrobiła szefowa? | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 69 |
| `most.518.515` | I on będzie na tym weselu, Magda. A ja się nie dopinam. Sukienka się nie zapina. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 80 |
| `most.518.516` | Jedyny facet w moim życiu to jest kot. I też nie jest łatwo, byliśmy dziś u weterynarza. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 88 |
| `most.518.517` | Wiesz co? Dość. Jedziemy w piątek nad morze. | Ola | 31 | dzwoni do przyjaciółki, mówi szybko, przeżywa | 44 |
| `rozmowa.519.00` | Krysiu? Dodzwoniłam się. Nie do ciebie, do przychodni się dodzwoniłam. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 70 |
| `rozmowa.519.01` | Byłam czterdziesta druga w kolejce. Czterdziesta druga! | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 55 |
| `rozmowa.519.02` | No to włączyłam na głośnik i obrałam ziemniaki. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 47 |
| `rozmowa.519.03` | I jak byłam trzecia, to mnie rozłączyło. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 40 |
| `rozmowa.519.04` | Nie, nie płakałam. Zrobiłam placki. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 35 |
| `rozmowa.519.05` | I za drugim razem pani odbiera i mówi: marzec. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 46 |
| `rozmowa.519.06` | Który marzec, pytam. A ona, że za rok. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 38 |
| `rozmowa.519.07` | Mówię: proszę pani, ja mam sześćdziesiąt sześć lat i serce. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 59 |
| `rozmowa.519.08` | A ona: „Wszyscy mają, proszę pani”. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 35 |
| `rozmowa.519.09` | No i co miałam powiedzieć. Zapisałam się. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 41 |
| `rozmowa.519.10` | A prywatnie to jutro o ósmej. Trzysta złotych. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 46 |
| `rozmowa.519.99` | No to ja już kończę, bo mi się denerwować nie wolno. Pa, Krysiu. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 64 |
| `most.519.520` | Ale na obiad to jeszcze mam siły gotować. Właśnie, Antoś był wczoraj na obiedzie. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 81 |
| `most.519.521` | Z tych nerwów wzięłam się za sernik. Ty mi powiedz, ile mama dawała jajek? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 74 |
| `most.519.522` | Mnie to najlepiej na serce robi działka. Właśnie z niej jadę. Ty wiesz, ile ja mam cukinii? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 91 |
| `most.519.523` | A serce to ja mam mocne, bo posłuchaj. Dzwonił do mnie policjant. Nie policjant, oszust. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 88 |
| `most.519.524` | I jeszcze mi ta spod czwórki ciśnienie podnosi. Znowu to zrobiła. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 65 |
| `most.519.525` | Ale jest też dobra wiadomość, Krysiu. Przyszło sanatorium! Ciechocinek! | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 71 |
| `rozmowa.520.00` | Krysiu, to ja. Słuchaj, Antoś był wczoraj na obiedzie. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 54 |
| `rozmowa.520.01` | No sam przyjechał. Metrem. Urósł. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 33 |
| `rozmowa.520.02` | I on mi mówi, że nie je mięsa. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 30 |
| `rozmowa.520.03` | No od kiedy, od wtorku. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 23 |
| `rozmowa.520.04` | A ja zrobiłam schabowe. Sześć sztuk. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 36 |
| `rozmowa.520.05` | Mówię: Antosiu, a kurczak? A on, że kurczak to też zwierzę. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 59 |
| `rozmowa.520.06` | To mu dałam rosół. No i patrzy w ten rosół. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 43 |
| `rozmowa.520.07` | Mówię mu, że to warzywny. Bóg mi wybaczy. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 41 |
| `rozmowa.520.08` | Dwa talerze zjadł! I mówi: „Babciu, nikt nie robi takiego warzywnego jak ty”. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 77 |
| `rozmowa.520.09` | No nie powiedziałam mu. A ty byś powiedziała? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 45 |
| `rozmowa.520.10` | Teraz chce przepis dla dziewczyny. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 34 |
| `rozmowa.520.99` | I co ja mu teraz napiszę? No, pomyśl. Całuję cię. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 49 |
| `most.520.519` | Zdenerwowałam się trochę, a mnie nie wolno. Bo ja się do kardiologa dodzwoniłam. Do przychodni. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 95 |
| `most.520.521` | Na deser chciałam mu dać sernik. I właśnie, ile się daje jajek do tego sernika mamy? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 84 |
| `most.520.522` | To chociaż cukinię mu dam, to przecież nie zwierzę. Ty wiesz, ile ja mam cukinii? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 81 |
| `most.520.523` | On mnie uczył, żeby nie odbierać obcych numerów. I dobrze. Bo dzwonił do mnie policjant. Oszust, nie policjant. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 111 |
| `most.520.524` | Jednego schabowego zaniosłam sąsiadce. Tej spod czwórki. Bo ona znowu to zrobiła. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 81 |
| `most.520.525` | Będzie musiał sobie sam gotować, bo ja wyjeżdżam. Przyszło sanatorium, Krysiu! Ciechocinek! | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 91 |
| `rozmowa.521.00` | Krysia, ty mi powiedz, ile się daje jajek do tego sernika mamy. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 63 |
| `rozmowa.521.01` | No właśnie, bo ja mam zapisane „siedem albo jak wyjdzie”. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 57 |
| `rozmowa.521.02` | Jej ręką napisane. I plama z masła. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 35 |
| `rozmowa.521.03` | To ja dałam siedem. I opadł. Tak opadł, że można zupę nalać. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 60 |
| `rozmowa.521.04` | Otwierałam, no. Raz. Tylko zajrzałam. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 37 |
| `rozmowa.521.05` | Mama też zaglądała! Ona siedziała na taborecie i patrzyła w ten piekarnik jak w telewizor. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 90 |
| `rozmowa.521.06` | A ty pamiętasz, jak go kot zjadł? Na Boże Ciało? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 48 |
| `rozmowa.521.07` | I ona dorobiła krem i powiedziała gościom, że tak ma być. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 57 |
| `rozmowa.521.08` | No. To ja też dziś dorobię krem. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 32 |
| `rozmowa.521.09` | Tylko ten ser już nie jest taki. Ani te jajka. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 46 |
| `rozmowa.521.10` | Ani my, no właśnie. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 19 |
| `rozmowa.521.99` | Dobrze, to ja wracam do kuchni, bo się coś przypala. Pa, kochana. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 65 |
| `most.521.519` | Mnie i tak za dużo nie wolno, przez to serce. Właśnie, dodzwoniłam się do przychodni. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 85 |
| `most.521.520` | Antoś by zjadł i taki. On był wczoraj na obiedzie, wiesz? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 57 |
| `most.521.522` | Następnym razem zrobię z cukinią. Bo ty wiesz, ile ja mam cukinii? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 66 |
| `most.521.523` | A opadł, bo mnie telefon od piekarnika oderwał. Dzwonił policjant. Nie policjant, oszust. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 89 |
| `most.521.524` | Kawałek zaniosę tej spod czwórki. Chociaż ona znowu to zrobiła. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 63 |
| `most.521.525` | Nie dojadę z nim zresztą, bo wyjeżdżam. Przyszło sanatorium! Ciechocinek, trzy tygodnie! | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 88 |
| `rozmowa.522.00` | Halo, Krysiu? No jestem, jestem, z działki jadę. Ty wiesz, ile ja mam cukinii? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 78 |
| `rozmowa.522.01` | Trzydzieści jeden. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 18 |
| `rozmowa.522.02` | No nie wiem, jak to się stało. W niedzielę były cztery. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 55 |
| `rozmowa.522.03` | Dałam sąsiadce, dałam dozorcy, dałam panu w kiosku. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 51 |
| `rozmowa.522.04` | Pan w kiosku mi powiedział, że już ma. Od innej pani. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 53 |
| `rozmowa.522.05` | One wszystkie teraz rozdają. Ludzie na mój widok przechodzą na drugą stronę. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 76 |
| `rozmowa.522.06` | A w altance jest jeż. Wprowadził się. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 37 |
| `rozmowa.522.07` | No nie wyrzucę go, przecież to jego dom teraz. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 46 |
| `rozmowa.522.08` | Mój Stasiu by się ucieszył. On zawsze chciał jeża. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 50 |
| `rozmowa.522.09` | No. Pięć lat będzie w sierpniu. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 31 |
| `rozmowa.522.10` | Posadziłam mu te malwy, co lubił. Przyjęły się. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 47 |
| `rozmowa.522.99` | Przywiozę ci cukinii. Nie mów, że nie chcesz, już mam zapakowane. Pa. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 69 |
| `most.522.519` | Lekarz mi kazał się ruszać, to się ruszam. A właśnie, dodzwoniłam się. Do przychodni. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 85 |
| `most.522.520` | Antosiowi dam z pięć. Bo wiesz, był u mnie wczoraj na obiedzie. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 63 |
| `most.522.521` | I porzeczki mam, do sernika by były. Właśnie, ile się daje jajek do tego sernika mamy? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 86 |
| `most.522.523` | Tam mnie chociaż nikt nie znajdzie. Bo do domu mi dzwonił policjant. Nie policjant, oszust. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 91 |
| `most.522.524` | Dwie dałam tej spod czwórki. Bo ona, słuchaj, znowu to zrobiła. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 63 |
| `most.522.525` | Tylko kto mi będzie podlewał, jak wyjadę. Bo przyszło sanatorium, Krysiu! Ciechocinek! | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 86 |
| `rozmowa.523.00` | Krysiu, siedzisz? Dzwonił do mnie policjant. Nie policjant, oszust. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 67 |
| `rozmowa.523.01` | Nic mi nie jest. Posłuchaj. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 27 |
| `rozmowa.523.02` | Mówi, że mam na koncie włamanie i mam wypłacić wszystko i oddać koledze. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 72 |
| `rozmowa.523.03` | Pod śmietnikiem. Dowód rzeczowy. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 32 |
| `rozmowa.523.04` | A ja mu mówię: chwileczkę, synku, tylko okulary znajdę. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 55 |
| `rozmowa.523.05` | I poszłam podlać kwiatki. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 25 |
| `rozmowa.523.06` | Wracam po dwudziestu minutach, on dalej czeka! Taki cierpliwy. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 62 |
| `rozmowa.523.07` | To mu opowiedziałam o biodrze. Całą operację. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 45 |
| `rozmowa.523.08` | I on w końcu mówi: „Proszę pani, ja mam jeszcze inne sprawy”. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 61 |
| `rozmowa.523.09` | A ja: a mama wie, co ty robisz? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 31 |
| `rozmowa.523.10` | Rozłączył się. Zgłosiłam to, pewnie. Zaraz potem. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 49 |
| `rozmowa.523.11` | Ale ręce mi się trzęsły, wiesz? Potem. Dopiero potem. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 53 |
| `rozmowa.523.99` | Ty też nie odbieraj, jak nie znasz. Pamiętaj. No, z Bogiem. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 59 |
| `most.523.519` | Potem sobie zmierzyłam ciśnienie i od razu do przychodni zadzwoniłam. No i dodzwoniłam się. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 91 |
| `most.523.520` | Antoś był ze mnie dumny, jak mu opowiedziałam. Bo był wczoraj na obiedzie. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 74 |
| `most.523.521` | Na uspokojenie upiekłam sernik. Tylko powiedz mi, ile mama dawała jajek? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 72 |
| `most.523.522` | I pojechałam na działkę, żeby ochłonąć. Ty wiesz, ile ja mam cukinii? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 69 |
| `most.523.524` | To już wolę prawdziwe kłopoty. Bo ta spod czwórki znowu to zrobiła. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 67 |
| `most.523.525` | A następny telefon, myślę sobie, znowu oszust. A to sanatorium! Przyszło, Krysiu! Ciechocinek! | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 94 |
| `rozmowa.524.00` | Krysiu, ja tylko na chwilkę. Ta spod czwórki znowu to zrobiła. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 62 |
| `rozmowa.524.01` | No buty. Buty na klatce. Osiem par. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 35 |
| `rozmowa.524.02` | Sama jest! Jedna osoba, osiem par. To ja się pytam, kto w nich chodzi. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 70 |
| `rozmowa.524.03` | Napisałam karteczkę. Grzecznie. „Prosimy o niepozostawianie obuwia”. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 68 |
| `rozmowa.524.04` | A ona pod spodem dopisała: „A kto to jest my?” | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 46 |
| `rozmowa.524.05` | No ja jestem my! | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 16 |
| `rozmowa.524.06` | Więc wczoraj wychodzę, a tam dziewiąta para. Kalosze. Różowe. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 61 |
| `rozmowa.524.07` | Ona mi robi na złość, Krysiu. Tymi kaloszami. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 45 |
| `rozmowa.524.08` | A dzisiaj, słuchaj, dzwoni do drzwi. Z ciastem. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 47 |
| `rozmowa.524.09` | Że ma imieniny i że jest sama. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 30 |
| `rozmowa.524.10` | No i siedziałyśmy do ósmej. Bardzo porządna kobieta. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 52 |
| `rozmowa.524.11` | Kalosze mi pożyczyła. Na działkę. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 33 |
| `rozmowa.524.99` | No, to tyle chciałam. Pa, Krysiu, odezwij się. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 46 |
| `most.524.519` | Ona zna jednego kardiologa, wiesz? Bo ja się dodzwoniłam. Do przychodni. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 72 |
| `most.524.520` | Resztę ciasta schowałam dla Antosia. On był wczoraj na obiedzie. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 64 |
| `most.524.521` | Ale jej ciasto lepsze od mojego. Mój sernik opadł. Ile się daje jajek, tak jak mama robiła? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 91 |
| `most.524.522` | I w tych kaloszach byłam dziś na działce. Ty wiesz, ile ja mam cukinii? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 71 |
| `most.524.523` | Ona też miała taki telefon jak ja. Bo do mnie, Krysiu, dzwonił policjant. Nie policjant, oszust. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 96 |
| `most.524.525` | Klucze jej zostawię, jak wyjadę. Bo przyszło, Krysiu! Sanatorium przyszło! Ciechocinek! | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 87 |
| `rozmowa.525.00` | Krysiu, przyszło! Sanatorium przyszło! Ciechocinek, trzy tygodnie. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 66 |
| `rozmowa.525.01` | Dwa lata czekałam. Już myślałam, że mnie nie dożyją. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 52 |
| `rozmowa.525.02` | Za dwanaście dni mam jechać. I nie mam stroju. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 46 |
| `rozmowa.525.03` | No kąpielowego. Mam ten granatowy, ale on pamięta Gierka. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 57 |
| `rozmowa.525.04` | A Wandzia mi mówiła, że tam są tańce. Codziennie. I że trzeba uważać. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 69 |
| `rozmowa.525.05` | No na panów, na co. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 19 |
| `rozmowa.525.06` | Ona pojechała na kręgosłup, a wróciła z Henrykiem. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 50 |
| `rozmowa.525.07` | Nie, ja nikogo nie szukam. Gdzie ja bym go postawiła. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 53 |
| `rozmowa.525.08` | Ale sukienkę wezmę. Tę w grochy. Na wszelki wypadek. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 52 |
| `rozmowa.525.09` | Nie śmiej się! Do kolacji też się trzeba ubrać. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 47 |
| `rozmowa.525.99` | Jak spotkam Henryka, to ci dam znać. No, całuję, pa. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 52 |
| `most.525.519` | Może mi tam to serce ktoś obejrzy, bo tutaj… Dodzwoniłam się wreszcie do przychodni. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 84 |
| `most.525.520` | Tylko Antosia mi szkoda zostawić. On był wczoraj na obiedzie, wiesz? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 68 |
| `most.525.521` | Na drogę upiekłam sernik. I powiedz mi, ile się daje jajek do tego sernika mamy? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 80 |
| `most.525.522` | Tylko działka mi zarośnie przez te trzy tygodnie. Ty wiesz, ile ja mam cukinii? | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 79 |
| `most.525.523` | I nikomu nie mówię, że mnie nie będzie. Bo dzwonił do mnie policjant. Nie policjant, oszust. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 92 |
| `most.525.524` | Kwiatki mi podleje ta spod czwórki. A, właśnie, bo ona znowu to zrobiła. | Halina | 66 | dzwoni do siostry, rzeczowa, opowiada po kolei | 72 |

Razem: 450 plików, 25 072 znaków.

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
| Rozmowy i reakcje | 4357 | 124 136 |
| W tym niezatwierdzone szkice | 250 | 6557 |
| **Razem** | **5143** | **158 981** |

<!-- spis: koniec -->
