# Głosy

Zapowiedzi i rozmowy. Nagrań jeszcze nie ma: gotowe są teksty zapowiedzi, szkice rozmów i system odtwarzania. Bez nagrań gra działa jak dotąd.

O czym rozmawiają przechodnie, decyduje Tadeusz. Wpisów ze stanem `szkic` nie wolno nagrywać.

## Jak zmienić tekst

- `src/data/glosy/zapowiedzi.json`: zapowiedzi. Klucz (kierunek, numer linii, tor) musi zgadzać się z nazwą w grze.
- `src/data/glosy/rozmowy.json`: rozmowy i reakcje. Plik powstaje skryptem z tekstów Tadeusza, więc nie poprawiaj go ręcznie.
- `src/data/glosy/przystanki.json`: nazwy i położenie przystanków z OpenStreetMap.

`tekst` trafia do napisów, a `mowa` (opcjonalna) do syntezatora, np. „pe-ka-pe”. Liczba znaków dotyczy tego, co czyta syntezator. Po zmianie uruchom `node scripts/glosy.mjs` (odświeża spis poniżej) i `npm run test:glosy`. Zmieniony tekst trzeba nagrać od nowa, bo nazwa pliku zostaje ta sama.

Pola rozmowy: `kiedy` to `rozmowa`, `telefon` albo `trik`; `gdzie` to nazwa z `miejsca` (brak pola oznacza dowolne miejsce, z przechodniami z tłumu); `noc` ogranicza scenę do nocy. Osoby mają płeć (`k`, `m`) i wiek w latach. `obcy` stoi krok dalej, a `stala` to ktoś, kto już jest na miejscu, np. sprzedawca. `pauza` przy kwestii to cisza przed nią w sekundach. Kwestia z samym wielokropkiem jest pauzą i nie ma nagrania.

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

- Najwięcej trzy głosy naraz, po jednym na każde głośniki i jedna rozmowa.
- Ta sama rozmowa lub ogólny komunikat wraca najwcześniej po 15 minutach, a wcześniej lecą inne rozmowy z tego miejsca. Między rozmowami jest 8–20 s przerwy.
- Wariant reakcji wraca dopiero, gdy padły wszystkie inne tego typu świadka.
- Gdy gracz odchodzi, rozmowa cichnie z odległością i kończy się między kwestiami, nigdy w pół słowa. Po powrocie w ciągu minuty leci dalej od pierwszej niesłyszanej kwestii, później zaczyna się od nowa.
- Rozmówców ustawia `aktorzy.js`, tylko wtedy, gdy gracz ich nie widzi: liczba osób, płeć i wiek są takie jak w tekście.
- Rozmówcy dostają pole `talk` (`{ mate, says }`), z którego ruch postaci bierze patrzenie na siebie.
- Na Dworcu pierwszeństwo ma peron, na którym stoi gracz. Pozostałe perony słychać, gdy głośniki milczą.
- Zapowiedź, która się spóźniła, przepada. Zdanie bez jednej z części nie jest odtwarzane.
- Następny przystanek wynika z kierunku jazdy i położenia przystanków, a nie z rozkładu linii. Gdy nie wiadomo, gra go nie podaje.
- Peron wyspowy na Politechnice potwierdza Wikipedia. Na Świętokrzyskiej wynika z liczby peronów i krawędzi (2 i 4), więc wyjście po lewej jest tam wnioskiem.

## Kod

- `src/audio/glosy.js`: teksty, nazwy plików, składanie zapowiedzi.
- `src/audio/lektor.js`: kto i kiedy mówi; działa w Node.
- `src/audio/voices.js`: wczytywanie i odtwarzanie, szyna `glosy` i pogłos `room` z `mixer.js`.
- `src/audio/aktorzy.js`: postacie rozmówców. `src/audio/proba.js`: dźwięki zastępcze, adres `?glosy=proba` na serwerze deweloperskim.
- `src/audio/pliki.js`: spis nagrań. `src/ui/napisy.js`: napisy, domyślnie wyłączone.
- Suwak „Głosy” oraz opcje „Napisy” i „Bez przekleństw” pojawiają się w Ustawieniach dopiero, gdy są nagrania.

## Nagrania

Pliki leżą w `glosy/` w katalogu projektu, poza gitem, pod nazwą z tabeli: `glosy/metro.wjazd.kabaty.mp3` (także `.m4a`, `.ogg`). Po dołożeniu plików uruchom ponownie serwer albo budowanie. Wersja produkcyjna zawiera nagrania, które były w katalogu w chwili budowania.

## ElevenLabs: koszt i prawa (sprawdzone 24.12.2026)

Koszt zależy od liczby znaków. Cennik API podaje 0,08 $ za 1000 znaków w modelach v3, v4 i Multilingual v2 oraz 0,04 $ w modelach Flash i Turbo. Plany miesięczne: Free 10 000 znaków, Starter 6 $ i 75 000, Creator 22 $ i 275 000. Każde powtórzenie nagrania zużywa znaki od nowa.

| Pytanie | Odpowiedź |
|---|---|
| Użycie w grze, plan płatny | Tak, także komercyjnie (§1(c)). Według strony pomocy prawo zostaje po zakończeniu subskrypcji, jeśli nagranie powstało w jej trakcie. Wyjątkiem są usługi beta. |
| Użycie w grze, plan darmowy | Tylko niekomercyjnie (regulamin, §1(c)). „elevenlabs.io” lub „11.ai” w tytule przy publikacji wymaga strona pomocy, a nie regulamin. |
| Prawa do nagrań | Zostają przy użytkowniku, a ElevenLabs dostaje szeroką licencję na treści. Użycie do ulepszania usług można wyłączyć w ustawieniach konta. |
| Głosy prawdziwych osób | Zakazane bez ich zgody. Używamy tylko głosów standardowych lub zaprojektowanych i nie naśladujemy lektorów metra. |
| Osobne pliki, publiczne repozytorium | W regulaminie dla EOG nie ma wprost takiego zakazu. Pobranych nagrań wolno używać poza serwisem (§4(a)) na warunkach regulaminu i zasad użycia. Te zabraniają udostępniać nagrania na luźniejszych warunkach niż własne i używać ich do uczenia modeli AI. |

Wniosek dla repozytorium jest nasz, nie ElevenLabs: pliki zostają poza gitem. Publiczne repozytorium, zwłaszcza z otwartą licencją, pozwalałoby innym na więcej, niż wolno nam.

Źródła: [cennik API](https://elevenlabs.io/pricing/api), [regulamin dla EOG](https://elevenlabs.io/terms-of-use-eu), [publikowanie nagrań](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform), [zasady użycia](https://elevenlabs.io/use-policy), [modele i języki](https://elevenlabs.io/docs/overview/models).

## Spis kwestii

<!-- spis: początek -->

### Metro: wjazd pociągu

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.wjazd.kabaty` | Pociąg w kierunku Kabaty wjeżdża na peron zachodni. Prosimy odsunąć się od krawędzi. | Zapowiedź w metrze | 40 | spokojny, wyraźny | 84 |
| `metro.wjazd.mlociny` | Pociąg w kierunku Młociny wjeżdża na peron wschodni. Prosimy odsunąć się od krawędzi. | Zapowiedź w metrze | 40 | spokojny, wyraźny | 85 |

Razem: 2 plików, 169 znaków.

### Metro: stacja

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.stacja.0` | Stacja Centrum. Wyjście po prawej stronie. | Głos w pociągu metra | 35 | krótko, uprzejmie | 42 |

Razem: 1 plików, 42 znaków.

### Metro: następna stacja

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.nastepna.kabaty` | Kierunek Kabaty. Następna stacja: Politechnika. Wyjście po lewej stronie. | Głos w pociągu metra | 35 | krótko, uprzejmie | 73 |
| `metro.nastepna.mlociny` | Kierunek Młociny. Następna stacja: Świętokrzyska. Wyjście po lewej stronie. | Głos w pociągu metra | 35 | krótko, uprzejmie | 75 |

Razem: 2 plików, 148 znaków.

### Metro: komunikaty

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.ogolne.0` | Prosimy nie biegać po schodach ruchomych. One i tak jadą. | Zapowiedź w metrze | 40 | spokojny, wyraźny | 57 |
| `metro.ogolne.1` | Prosimy nie zostawiać bagażu bez opieki. Sam do domu nie trafi. | Zapowiedź w metrze | 40 | spokojny, wyraźny | 63 |
| `metro.ogolne.2` | Prosimy stać po prawej stronie schodów ruchomych. Lewa jest dla spóźnionych. | Zapowiedź w metrze | 40 | spokojny, wyraźny | 76 |
| `metro.ogolne.3` | Zanim wsiądziesz, pozwól innym wysiąść. Będzie luźniej. | Zapowiedź w metrze | 40 | spokojny, wyraźny | 55 |

Razem: 4 plików, 251 znaków.

### Metro: do deskorolkarza

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `metro.deska.0` | Na stacji nie jeździmy na deskorolce. Tak, mówimy właśnie do ciebie. | Zapowiedź w metrze | 40 | spokojny, wyraźny | 68 |

Razem: 1 plików, 68 znaków.

### Dworzec, część: rodzaj pociągu

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.pociag.strzala` | Pociąg ekspresowy PKaPe Interkicia<br>czytaj: Pociąg ekspresowy pe-ka-pe Interkicia | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 37 |
| `dworzec.pociag.wagony` | Pociąg dalekobieżny PKaPe Interkicia<br>czytaj: Pociąg dalekobieżny pe-ka-pe Interkicia | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 39 |
| `dworzec.pociag.regio` | Pociąg osobowy Kolei Mazowszanek | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 32 |

Razem: 3 plików, 108 znaków.

### Dworzec, część: stacja docelowa

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.do.lublin-glowny` | do stacji Lublin Główny, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 24 |
| `dworzec.do.bialystok` | do stacji Białystok, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.do.terespol` | do stacji Terespol, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.do.gdynia-glowna` | do stacji Gdynia Główna, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 24 |
| `dworzec.do.olsztyn-glowny` | do stacji Olsztyn Główny, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 25 |
| `dworzec.do.suwalki` | do stacji Suwałki, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.do.krakow-glowny` | do stacji Kraków Główny, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 24 |
| `dworzec.do.wroclaw-glowny` | do stacji Wrocław Główny, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 25 |
| `dworzec.do.poznan-glowny` | do stacji Poznań Główny, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 24 |
| `dworzec.do.katowice` | do stacji Katowice, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.do.lodz-fabryczna` | do stacji Łódź Fabryczna, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 25 |
| `dworzec.do.zakopane` | do stacji Zakopane, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.do.minsk-mazowiecki` | do stacji Mińsk Mazowiecki, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 27 |
| `dworzec.do.deblin` | do stacji Dęblin, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.do.skierniewice` | do stacji Skierniewice, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |
| `dworzec.do.radom-glowny` | do stacji Radom Główny, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |

Razem: 16 plików, 356 znaków.

### Dworzec, część: stacje po drodze

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.przez.deblin-pulawy` | przez stacje Dęblin i Puławy, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 29 |
| `dworzec.przez.malkinia-lapy` | przez stacje Małkinia i Łapy, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 29 |
| `dworzec.przez.minsk-maz-siedlce` | przez stacje Mińsk Mazowiecki i Siedlce, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 40 |
| `dworzec.przez.malbork-gdansk-gl` | przez stacje Malbork i Gdańsk Główny, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 37 |
| `dworzec.przez.dzialdowo` | przez stację Działdowo, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |
| `dworzec.przez.bialystok-augustow` | przez stacje Białystok i Augustów, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 34 |
| `dworzec.przez.opoczno-pld` | przez stację Opoczno Południe, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 30 |
| `dworzec.przez.czestochowa-opole` | przez stacje Częstochowa i Opole, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 33 |
| `dworzec.przez.kutno-konin` | przez stacje Kutno i Konin, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 27 |
| `dworzec.przez.zawiercie` | przez stację Zawiercie, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |
| `dworzec.przez.skierniewice` | przez stację Skierniewice, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 26 |
| `dworzec.przez.krakow-gl` | przez stację Kraków Główny, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 27 |
| `dworzec.przez.wschodnia-sulejowek` | przez stacje Warszawa Wschodnia i Sulejówek, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.przez.otwock-pilawa` | przez stacje Otwock i Pilawa, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 29 |
| `dworzec.przez.zachodnia-zyrardow` | przez stacje Warszawa Zachodnia i Żyrardów, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 43 |
| `dworzec.przez.piaseczno-warka` | przez stacje Piaseczno i Warka, | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 31 |

Razem: 16 plików, 505 znaków.

### Dworzec, część: wjazd na tor

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.wjezdza.1` | wjeżdża na tor 1 przy peronie 2.<br>czytaj: wjeżdża na tor pierwszy przy peronie drugim. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.wjezdza.2` | wjeżdża na tor 2 przy peronie 3.<br>czytaj: wjeżdża na tor drugi przy peronie trzecim. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 42 |
| `dworzec.wjezdza.3` | wjeżdża na tor 3 przy peronie 2.<br>czytaj: wjeżdża na tor trzeci przy peronie drugim. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 42 |
| `dworzec.wjezdza.4` | wjeżdża na tor 4 przy peronie 3.<br>czytaj: wjeżdża na tor czwarty przy peronie trzecim. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.wjezdza.5` | wjeżdża na tor 5 przy peronie 1.<br>czytaj: wjeżdża na tor piąty przy peronie pierwszym. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.wjezdza.6` | wjeżdża na tor 6 przy peronie 4.<br>czytaj: wjeżdża na tor szósty przy peronie czwartym. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |
| `dworzec.wjezdza.7` | wjeżdża na tor 7 przy peronie 1.<br>czytaj: wjeżdża na tor siódmy przy peronie pierwszym. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 45 |
| `dworzec.wjezdza.8` | wjeżdża na tor 8 przy peronie 4.<br>czytaj: wjeżdża na tor ósmy przy peronie czwartym. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 42 |

Razem: 8 plików, 347 znaków.

### Dworzec, część: odjazd z toru

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.odjedzie.1` | odjedzie z toru 1 przy peronie 2<br>czytaj: odjedzie z toru pierwszego przy peronie drugim | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 46 |
| `dworzec.odjedzie.2` | odjedzie z toru 2 przy peronie 3<br>czytaj: odjedzie z toru drugiego przy peronie trzecim | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 45 |
| `dworzec.odjedzie.3` | odjedzie z toru 3 przy peronie 2<br>czytaj: odjedzie z toru trzeciego przy peronie drugim | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 45 |
| `dworzec.odjedzie.4` | odjedzie z toru 4 przy peronie 3<br>czytaj: odjedzie z toru czwartego przy peronie trzecim | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 46 |
| `dworzec.odjedzie.5` | odjedzie z toru 5 przy peronie 1<br>czytaj: odjedzie z toru piątego przy peronie pierwszym | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 46 |
| `dworzec.odjedzie.6` | odjedzie z toru 6 przy peronie 4<br>czytaj: odjedzie z toru szóstego przy peronie czwartym | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 46 |
| `dworzec.odjedzie.7` | odjedzie z toru 7 przy peronie 1<br>czytaj: odjedzie z toru siódmego przy peronie pierwszym | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 47 |
| `dworzec.odjedzie.8` | odjedzie z toru 8 przy peronie 4<br>czytaj: odjedzie z toru ósmego przy peronie czwartym | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |

Razem: 8 plików, 365 znaków.

### Dworzec, część: godzina

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.godzina.00` | o godzinie zerowej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.godzina.01` | o godzinie pierwszej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.godzina.02` | o godzinie drugiej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.godzina.03` | o godzinie trzeciej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.godzina.04` | o godzinie czwartej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.godzina.05` | o godzinie piątej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.godzina.06` | o godzinie szóstej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.godzina.07` | o godzinie siódmej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.godzina.08` | o godzinie ósmej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.godzina.09` | o godzinie dziewiątej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.10` | o godzinie dziesiątej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.11` | o godzinie jedenastej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.12` | o godzinie dwunastej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.godzina.13` | o godzinie trzynastej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.14` | o godzinie czternastej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 22 |
| `dworzec.godzina.15` | o godzinie piętnastej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.16` | o godzinie szesnastej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.godzina.17` | o godzinie siedemnastej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 23 |
| `dworzec.godzina.18` | o godzinie osiemnastej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 22 |
| `dworzec.godzina.19` | o godzinie dziewiętnastej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 25 |
| `dworzec.godzina.20` | o godzinie dwudziestej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 22 |
| `dworzec.godzina.21` | o godzinie dwudziestej pierwszej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 32 |
| `dworzec.godzina.22` | o godzinie dwudziestej drugiej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 30 |
| `dworzec.godzina.23` | o godzinie dwudziestej trzeciej | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 31 |

Razem: 24 plików, 516 znaków.

### Dworzec, część: minuty

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.minuta.01` | zero jeden | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.02` | zero dwa | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 8 |
| `dworzec.minuta.03` | zero trzy | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 9 |
| `dworzec.minuta.04` | zero cztery | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.05` | zero pięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 9 |
| `dworzec.minuta.06` | zero sześć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.07` | zero siedem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.08` | zero osiem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.09` | zero dziewięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 13 |
| `dworzec.minuta.10` | dziesięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 8 |
| `dworzec.minuta.11` | jedenaście | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.12` | dwanaście | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 9 |
| `dworzec.minuta.13` | trzynaście | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.14` | czternaście | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.15` | piętnaście | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.16` | szesnaście | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 10 |
| `dworzec.minuta.17` | siedemnaście | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 12 |
| `dworzec.minuta.18` | osiemnaście | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.19` | dziewiętnaście | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 14 |
| `dworzec.minuta.20` | dwadzieścia | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.21` | dwadzieścia jeden | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.22` | dwadzieścia dwa | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 15 |
| `dworzec.minuta.23` | dwadzieścia trzy | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.24` | dwadzieścia cztery | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.25` | dwadzieścia pięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.26` | dwadzieścia sześć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.27` | dwadzieścia siedem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.28` | dwadzieścia osiem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.29` | dwadzieścia dziewięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.minuta.30` | trzydzieści | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 11 |
| `dworzec.minuta.31` | trzydzieści jeden | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.32` | trzydzieści dwa | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 15 |
| `dworzec.minuta.33` | trzydzieści trzy | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.34` | trzydzieści cztery | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.35` | trzydzieści pięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.36` | trzydzieści sześć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.37` | trzydzieści siedem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.38` | trzydzieści osiem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.39` | trzydzieści dziewięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 20 |
| `dworzec.minuta.40` | czterdzieści | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 12 |
| `dworzec.minuta.41` | czterdzieści jeden | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.42` | czterdzieści dwa | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.43` | czterdzieści trzy | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.44` | czterdzieści cztery | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.minuta.45` | czterdzieści pięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.46` | czterdzieści sześć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.47` | czterdzieści siedem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.minuta.48` | czterdzieści osiem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.49` | czterdzieści dziewięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |
| `dworzec.minuta.50` | pięćdziesiąt | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 12 |
| `dworzec.minuta.51` | pięćdziesiąt jeden | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.52` | pięćdziesiąt dwa | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 16 |
| `dworzec.minuta.53` | pięćdziesiąt trzy | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.54` | pięćdziesiąt cztery | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.minuta.55` | pięćdziesiąt pięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 17 |
| `dworzec.minuta.56` | pięćdziesiąt sześć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.57` | pięćdziesiąt siedem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 19 |
| `dworzec.minuta.58` | pięćdziesiąt osiem | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 18 |
| `dworzec.minuta.59` | pięćdziesiąt dziewięć | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 21 |

Razem: 59 plików, 876 znaków.

### Dworzec, część: krawędź peronu

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.krawedz.0` | Prosimy odsunąć się od krawędzi peronu. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 39 |

Razem: 1 plików, 39 znaków.

### Dworzec, część: zakończenie odjazdu

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.wsiadac.0` | Prosimy wsiadać. Życzymy przyjemnej podróży. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 44 |

Razem: 1 plików, 44 znaków.

### Dworzec, część: planowy odjazd

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.planowo.0` | planowy odjazd | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 14 |

Razem: 1 plików, 14 znaków.

### Dworzec, część: opóźnienie

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.opozniony.5` | jest opóźniony o około 5 minut.<br>czytaj: jest opóźniony o około pięć minut. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 34 |
| `dworzec.opozniony.10` | jest opóźniony o około 10 minut.<br>czytaj: jest opóźniony o około dziesięć minut. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 38 |
| `dworzec.opozniony.15` | jest opóźniony o około 15 minut.<br>czytaj: jest opóźniony o około piętnaście minut. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 40 |
| `dworzec.opozniony.20` | jest opóźniony o około 20 minut.<br>czytaj: jest opóźniony o około dwadzieścia minut. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 41 |

Razem: 4 plików, 153 znaków.

### Dworzec, część: przeprosiny

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.przepraszamy.0` | Opóźnienie może się zmienić. Przepraszamy. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 42 |

Razem: 1 plików, 42 znaków.

### Dworzec: komunikaty

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `dworzec.ogolne.0` | Prosimy nie zostawiać bagażu bez opieki. Walizka na kółkach daleko nie zajdzie, ale próbuje. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 92 |
| `dworzec.ogolne.1` | Przypominamy: numer toru to nie numer peronu. Warto sprawdzić oba. | Zapowiedź na Dworcu | 50 | rzeczowy, równe tempo | 66 |

Razem: 2 plików, 158 znaków.

### Tramwaje i autobusy, część: linia

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `pojazd.linia.4` | Linia 4,<br>czytaj: Linia cztery, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 13 |
| `pojazd.linia.7` | Linia 7,<br>czytaj: Linia siedem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 13 |
| `pojazd.linia.9` | Linia 9,<br>czytaj: Linia dziewięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 15 |
| `pojazd.linia.10` | Linia 10,<br>czytaj: Linia dziesięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 15 |
| `pojazd.linia.11` | Linia 11,<br>czytaj: Linia jedenaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.linia.15` | Linia 15,<br>czytaj: Linia piętnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.linia.16` | Linia 16,<br>czytaj: Linia szesnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.linia.17` | Linia 17,<br>czytaj: Linia siedemnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 19 |
| `pojazd.linia.18` | Linia 18,<br>czytaj: Linia osiemnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.linia.19` | Linia 19,<br>czytaj: Linia dziewiętnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.linia.22` | Linia 22,<br>czytaj: Linia dwadzieścia dwa, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 22 |
| `pojazd.linia.24` | Linia 24,<br>czytaj: Linia dwadzieścia cztery, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 25 |
| `pojazd.linia.25` | Linia 25,<br>czytaj: Linia dwadzieścia pięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.linia.33` | Linia 33,<br>czytaj: Linia trzydzieści trzy, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.linia.106` | Linia 106,<br>czytaj: Linia sto sześć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.linia.117` | Linia 117,<br>czytaj: Linia sto siedemnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.linia.127` | Linia 127,<br>czytaj: Linia sto dwadzieścia siedem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 29 |
| `pojazd.linia.128` | Linia 128,<br>czytaj: Linia sto dwadzieścia osiem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.linia.131` | Linia 131,<br>czytaj: Linia sto trzydzieści jeden, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.linia.158` | Linia 158,<br>czytaj: Linia sto pięćdziesiąt osiem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 29 |
| `pojazd.linia.160` | Linia 160,<br>czytaj: Linia sto sześćdziesiąt, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |
| `pojazd.linia.171` | Linia 171,<br>czytaj: Linia sto siedemdziesiąt jeden, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 31 |
| `pojazd.linia.174` | Linia 174,<br>czytaj: Linia sto siedemdziesiąt cztery, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 32 |
| `pojazd.linia.175` | Linia 175,<br>czytaj: Linia sto siedemdziesiąt pięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 30 |
| `pojazd.linia.178` | Linia 178,<br>czytaj: Linia sto siedemdziesiąt osiem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 31 |
| `pojazd.linia.504` | Linia 504,<br>czytaj: Linia pięćset cztery, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.linia.507` | Linia 507,<br>czytaj: Linia pięćset siedem, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.linia.517` | Linia 517,<br>czytaj: Linia pięćset siedemnaście, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |
| `pojazd.linia.520` | Linia 520,<br>czytaj: Linia pięćset dwadzieścia, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 26 |
| `pojazd.linia.521` | Linia 521,<br>czytaj: Linia pięćset dwadzieścia jeden, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 32 |
| `pojazd.linia.525` | Linia 525,<br>czytaj: Linia pięćset dwadzieścia pięć, | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 31 |

Razem: 31 plików, 717 znaków.

### Tramwaje i autobusy, część: kierunek

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `pojazd.kierunek.annopol` | kierunek Annopol. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.banacha` | kierunek Banacha. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.bokserska` | kierunek Bokserska. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 19 |
| `pojazd.kierunek.browarna` | kierunek Browarna. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.ch-reduta` | kierunek CH Reduta.<br>czytaj: kierunek Centrum Handlowe Reduta. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 33 |
| `pojazd.kierunek.chomiczowka` | kierunek Chomiczówka. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.dworzec-centralny` | kierunek Dworzec Centralny. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |
| `pojazd.kierunek.falenica` | kierunek Falenica. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.goclaw` | kierunek Gocław. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.goclawek` | kierunek Gocławek. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.grodzisk` | kierunek Grodzisk. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.kaweczynska-bazylika` | kierunek Kawęczyńska-Bazylika. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 30 |
| `pojazd.kierunek.kielecka` | kierunek Kielecka. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.konwiktorska` | kierunek Konwiktorska. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 22 |
| `pojazd.kierunek.mariensztat` | kierunek Mariensztat. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.marymont-potok` | kierunek Marymont-Potok. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |
| `pojazd.kierunek.marysin` | kierunek Marysin. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.metro-mlociny` | kierunek Metro Młociny. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.kierunek.miasteczko-wilanow` | kierunek Miasteczko Wilanów. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.kierunek.miedzylesie` | kierunek Międzylesie. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.nowe-bemowo` | kierunek Nowe Bemowo. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.nowe-wlochy` | kierunek Nowe Włochy. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 21 |
| `pojazd.kierunek.osiedle-kabaty` | kierunek Osiedle Kabaty. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |
| `pojazd.kierunek.ostroroga` | kierunek Ostroroga. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 19 |
| `pojazd.kierunek.p-r-al-krakowska` | kierunek P+R Al. Krakowska.<br>czytaj: kierunek pe plus er, Aleja Krakowska. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 37 |
| `pojazd.kierunek.piaski` | kierunek Piaski. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.pkp-sluzewiec` | kierunek PKP Służewiec.<br>czytaj: kierunek pe-ka-pe Służewiec. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.kierunek.pl-narutowicza` | kierunek Pl. Narutowicza.<br>czytaj: kierunek Plac Narutowicza. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 26 |
| `pojazd.kierunek.pl-pilsudskiego` | kierunek Pl. Piłsudskiego.<br>czytaj: kierunek Plac Piłsudskiego. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |
| `pojazd.kierunek.pl-trzech-krzyzy` | kierunek Pl. Trzech Krzyży.<br>czytaj: kierunek Plac Trzech Krzyży. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.kierunek.rondo-onz` | kierunek Rondo ONZ.<br>czytaj: kierunek Rondo o-en-zet. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |
| `pojazd.kierunek.sadyba` | kierunek Sadyba. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.sielce` | kierunek Sielce. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.skorosze` | kierunek Skorosze. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 18 |
| `pojazd.kierunek.stegny` | kierunek Stegny. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.szczesliwice` | kierunek Szczęśliwice. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 22 |
| `pojazd.kierunek.terminal-autokarowy` | kierunek Terminal Autokarowy. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 29 |
| `pojazd.kierunek.torwar` | kierunek Torwar. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 16 |
| `pojazd.kierunek.ursus-niedzwiadek` | kierunek Ursus-Niedźwiadek. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |
| `pojazd.kierunek.wiatraczna` | kierunek Wiatraczna. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 20 |
| `pojazd.kierunek.winnica` | kierunek Winnica. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.witolin` | kierunek Witolin. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.wyscigi` | kierunek Wyścigi. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.kierunek.zeran-fso` | kierunek Żerań FSO.<br>czytaj: kierunek Żerań ef-es-o. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 23 |
| `pojazd.kierunek.zeran-wschodni` | kierunek Żerań Wschodni. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 24 |

Razem: 45 plików, 975 znaków.

### Tramwaje i autobusy: przystanek

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `pojazd.przystanek.aleja-jana-pawla-ii` | Przystanek: Aleja Jana Pawła II.<br>czytaj: Przystanek: Aleja Jana Pawła Drugiego. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 38 |
| `pojazd.przystanek.centrum` | Przystanek: Centrum. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 20 |
| `pojazd.przystanek.dworzec-centralny` | Przystanek: Dworzec Centralny. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 30 |
| `pojazd.przystanek.emilii-plater` | Przystanek: Emilii Plater. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 26 |
| `pojazd.przystanek.hoza` | Przystanek: Hoża. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 17 |
| `pojazd.przystanek.metro-swietokrzyska` | Przystanek: Metro Świętokrzyska. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 32 |
| `pojazd.przystanek.plac-grzybowski` | Przystanek: Plac Grzybowski. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 28 |
| `pojazd.przystanek.plac-powstancow-warszawy` | Przystanek: Plac Powstańców Warszawy. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 37 |
| `pojazd.przystanek.plac-starynkiewicza` | Przystanek: Plac Starynkiewicza. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 32 |
| `pojazd.przystanek.rondo-onz` | Przystanek: Rondo ONZ.<br>czytaj: Przystanek: Rondo o-en-zet. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 27 |

Razem: 10 plików, 287 znaków.

### Tramwaje i autobusy: następny przystanek

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `pojazd.nastepny.aleja-jana-pawla-ii` | Następny przystanek: Aleja Jana Pawła II.<br>czytaj: Następny przystanek: Aleja Jana Pawła Drugiego. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 47 |
| `pojazd.nastepny.centrum` | Następny przystanek: Centrum. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 29 |
| `pojazd.nastepny.dworzec-centralny` | Następny przystanek: Dworzec Centralny. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 39 |
| `pojazd.nastepny.emilii-plater` | Następny przystanek: Emilii Plater. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 35 |
| `pojazd.nastepny.hoza` | Następny przystanek: Hoża. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 26 |
| `pojazd.nastepny.metro-swietokrzyska` | Następny przystanek: Metro Świętokrzyska. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 41 |
| `pojazd.nastepny.plac-grzybowski` | Następny przystanek: Plac Grzybowski. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 37 |
| `pojazd.nastepny.plac-powstancow-warszawy` | Następny przystanek: Plac Powstańców Warszawy. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 46 |
| `pojazd.nastepny.plac-starynkiewicza` | Następny przystanek: Plac Starynkiewicza. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 41 |
| `pojazd.nastepny.rondo-onz` | Następny przystanek: Rondo ONZ.<br>czytaj: Następny przystanek: Rondo o-en-zet. | Głos w tramwaju i autobusie | 45 | ciepły, spokojny | 36 |

Razem: 10 plików, 377 znaków.

### Rozmowy

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `rozmowa.19.01` | Ile?! Za kebaba?! (szkic) | Zbychu | 58 | oburzony | 17 |
| `rozmowa.19.02` | Ciszej, wstyd robisz. (szkic) | Jarek | 58 | spokojny | 21 |
| `rozmowa.19.03` | Ja za tyle to się kiedyś najadłem, najebałem i na taksówkę było. (szkic) | Zbychu | 58 | oburzony | 64 |
| `rozmowa.19.03.czysta` | Ja za tyle to się kiedyś najadłem, napiłem i na taksówkę było. (szkic) | Zbychu | 58 | oburzony | 62 |
| `rozmowa.19.04` | Kiedyś to ty włosy miałeś. (szkic) | Jarek | 58 | spokojny | 26 |
| `rozmowa.19.05` | Weź mnie nie denerwuj. (szkic) | Zbychu | 58 | oburzony | 22 |
| `rozmowa.19.06` | Pamiętasz, jak tu po studniówce staliśmy? (szkic) | Jarek | 58 | spokojny | 41 |
| `rozmowa.19.07` | Pamiętam. Lało. Rzygałeś za tą budką. (szkic) | Zbychu | 58 | oburzony | 37 |
| `rozmowa.19.08` | To ty rzygałeś. (szkic) | Jarek | 58 | spokojny | 15 |
| `rozmowa.19.09` | Obaj rzygaliśmy. A Beata trzymała nam marynarki. (szkic) | Zbychu | 58 | oburzony | 48 |
| `rozmowa.19.10` | Beata… Co u niej? (szkic) | Jarek | 58 | spokojny | 17 |
| `rozmowa.19.11` | Jarek. To jest moja żona. (szkic) | Zbychu | 58 | oburzony | 25 |
| `rozmowa.19.12` | No wiem, kurwa, pytam grzecznie! (szkic) | Jarek | 58 | spokojny | 32 |
| `rozmowa.19.12.czysta` | No wiem przecież, pytam grzecznie! (szkic) | Jarek | 58 | spokojny | 34 |
| `rozmowa.19.13` | A, dobrze. Kolano jej robią. (szkic) | Zbychu | 58 | oburzony | 28 |
| `rozmowa.19.14` | Widzisz. Studniówka, a zaraz kolano. (szkic) | Jarek | 58 | spokojny | 36 |
| `rozmowa.19.15` | Bierzemy duże. Pierdolić to. (szkic) | Zbychu | 58 | oburzony | 28 |
| `rozmowa.19.15.czysta` | Bierzemy duże. A co tam. (szkic) | Zbychu | 58 | oburzony | 24 |
| `rozmowa.20.01` | Znowu gadają, że zburzą. (szkic) | Heniek | 74 | zrzędliwy | 24 |
| `rozmowa.20.02` | Od trzydziestu lat, kurwa, burzą. (szkic) | Staszek | 75 | ciepły | 33 |
| `rozmowa.20.02.czysta` | Od trzydziestu lat burzą. (szkic) | Staszek | 75 | ciepły | 25 |
| `rozmowa.20.03` | Ja bym zburzył. Ruski prezent. (szkic) | Heniek | 74 | zrzędliwy | 30 |
| `rozmowa.20.04` | A gdzie byś na randki chodził, jak nie tu? Basen, kino, wódka w bufecie. (szkic) | Staszek | 75 | ciepły | 72 |
| `rozmowa.20.05` | To akurat prawda. (szkic) | Heniek | 74 | zrzędliwy | 17 |
| `rozmowa.20.06` | Dankę tu poznałeś. (szkic) | Staszek | 75 | ciepły | 18 |
| `rozmowa.20.07` | Na basenie. Miała czepek w kwiatki. (szkic) | Heniek | 74 | zrzędliwy | 35 |
| `rozmowa.20.08` | I byś zburzył? (szkic) | Staszek | 75 | ciepły | 14 |
| `rozmowa.20.09` | …Basen bym zostawił. (szkic)<br>czytaj: Basen bym zostawił. | Heniek | 74 | zrzędliwy | 19 |
| `rozmowa.20.10` | Ile to już, bez niej? (szkic) | Staszek | 75 | ciepły | 21 |
| `rozmowa.20.11` | Sześć lat w marcu. (szkic) | Heniek | 74 | zrzędliwy | 18 |
| `rozmowa.20.12` | No. (szkic) | Staszek | 75 | ciepły | 3 |
| `rozmowa.20.13` | No. Brzydki jest, skurwysyn. (szkic) | Heniek | 74 | zrzędliwy | 28 |
| `rozmowa.20.13.czysta` | No. Brzydki jest, drań. (szkic) | Heniek | 74 | zrzędliwy | 23 |
| `rozmowa.20.14` | Brzydki. Ale wieczorem, jak zaświecą… (szkic) | Staszek | 75 | ciepły | 37 |
| `rozmowa.20.15` | Wieczorem to i ty ujdziesz. (szkic) | Heniek | 74 | zrzędliwy | 27 |
| `rozmowa.21.01` | Umiesz coś? (szkic) | Kaja | 21 | spanikowany | 11 |
| `rozmowa.21.02` | Nic. Kompletnie, kurwa, nic. (szkic) | Wera | 21 | zrezygnowany | 28 |
| `rozmowa.21.02.czysta` | Nic. Kompletnie nic. (szkic) | Wera | 21 | zrezygnowany | 20 |
| `rozmowa.21.03` | Jezu, dobrze, bo ja też. (szkic) | Kaja | 21 | spanikowany | 24 |
| `rozmowa.21.04` | Trzy godziny robiłam fiszki. Wiesz, co pamiętam? Że mam ładne pismo. (szkic) | Wera | 21 | zrezygnowany | 68 |
| `rozmowa.21.05` | Marta mówiła, że zawsze daje to samo. (szkic) | Kaja | 21 | spanikowany | 37 |
| `rozmowa.21.06` | Co? (szkic) | Wera | 21 | zrezygnowany | 3 |
| `rozmowa.21.07` | No nie wiem, bo oblała. (szkic) | Kaja | 21 | spanikowany | 23 |
| `rozmowa.21.08` | Zajebiście. Dzięki, Marta. (szkic) | Wera | 21 | zrezygnowany | 26 |
| `rozmowa.21.08.czysta` | No pięknie. Dzięki, Marta. (szkic) | Wera | 21 | zrezygnowany | 26 |
| `rozmowa.21.09` | Ej, a jak po prostu nie wysiądziemy? (szkic) | Kaja | 21 | spanikowany | 36 |
| `rozmowa.21.10` | W sensie? (szkic) | Wera | 21 | zrezygnowany | 9 |
| `rozmowa.21.11` | W sensie jedziemy do końca. Kabaty. Las. Nowe życie. (szkic) | Kaja | 21 | spanikowany | 52 |
| `rozmowa.21.12` | Matka mnie zabije. (szkic) | Wera | 21 | zrezygnowany | 18 |
| `rozmowa.21.13` | W lesie nas nie znajdzie. (szkic) | Kaja | 21 | spanikowany | 25 |
| `rozmowa.21.14` | …Mam bułkę i pół Hamstera. (szkic)<br>czytaj: Mam bułkę i pół Hamstera. | Wera | 21 | zrezygnowany | 25 |
| `rozmowa.21.15` | To ze dwa dni przeżyjemy. (szkic) | Kaja | 21 | spanikowany | 25 |
| `rozmowa.21.16` | Dobra, nie, chodź. Siadamy z tyłu i ściągamy od Michała. (szkic) | Wera | 21 | zrezygnowany | 56 |
| `rozmowa.21.17` | Michał też nic nie umie. (szkic) | Kaja | 21 | spanikowany | 24 |
| `rozmowa.21.18` | Ale wygląda, jakby umiał. (szkic) | Wera | 21 | zrezygnowany | 25 |
| `rozmowa.22.01` | Mówiłam, chodźmy z buta. (szkic) | Ona | 28 | zmarznięty, zły | 24 |
| `rozmowa.22.02` | Zaraz będzie. (szkic) | On | 29 | optymistyczny | 13 |
| `rozmowa.22.03` | Dziesięć minut temu też było zaraz. (szkic) | Ona | 28 | zmarznięty, zły | 35 |
| `rozmowa.22.04` | No to teraz jest bliżej. (szkic) | On | 29 | optymistyczny | 24 |
| `rozmowa.22.05` | Nogi mi odpadają, zimno mi i chce mi się sikać. (szkic) | Ona | 28 | zmarznięty, zły | 47 |
| `rozmowa.22.06` | To po co z buta, jak ci nogi odpadają? (szkic) | On | 29 | optymistyczny | 38 |
| `rozmowa.22.07` | Nie bądź teraz logiczny, dobra? (szkic) | Ona | 28 | zmarznięty, zły | 31 |
| `rozmowa.22.08` | A kto na trzygodzinny spacer zakłada nowe buty? (szkic) | On | 29 | optymistyczny | 47 |
| `rozmowa.22.09` | A kto powiedział „wyskoczymy na chwilę”?! Kto, Adrian?! (szkic) | Ona | 28 | zmarznięty, zły | 55 |
| `rozmowa.22.10` | O, jedzie. (szkic) | On | 29 | optymistyczny | 10 |
| `rozmowa.22.11` | To nie nasz. (szkic) | Ona | 28 | zmarznięty, zły | 12 |
| `rozmowa.22.12` | Ale w dobrą stronę. (szkic) | On | 29 | optymistyczny | 19 |
| `rozmowa.22.13` | Ostatnio „w dobrą stronę” to wylądowaliśmy na Okęciu. O drugiej w nocy. (szkic) | Ona | 28 | zmarznięty, zły | 71 |
| `rozmowa.22.14` | I było zajebiście. (szkic) | On | 29 | optymistyczny | 18 |
| `rozmowa.22.14.czysta` | I było super. (szkic) | On | 29 | optymistyczny | 13 |
| `rozmowa.22.15` | …No było. Dobra, wsiadaj, kurwa. (szkic)<br>czytaj: No było. Dobra, wsiadaj, kurwa. | Ona | 28 | zmarznięty, zły | 31 |
| `rozmowa.22.15.czysta` | …No było. Dobra, wsiadaj już. (szkic)<br>czytaj: No było. Dobra, wsiadaj już. | Ona | 28 | zmarznięty, zły | 28 |
| `rozmowa.23.01` | Ile dziś calli? (szkic) | Marcin | 34 | suchy | 15 |
| `rozmowa.23.02` | Sześć. Sześć, kurwa. Na dwóch miałem wyłączoną kamerę i jadłem ryż. (szkic) | Przemek | 33 | zmęczony | 67 |
| `rozmowa.23.02.czysta` | Sześć. Sześć, rozumiesz? Na dwóch miałem wyłączoną kamerę i jadłem ryż. (szkic) | Przemek | 33 | zmęczony | 71 |
| `rozmowa.23.03` | A na czwartym byłem ja. (szkic) | Marcin | 34 | suchy | 23 |
| `rozmowa.23.04` | Byłeś? Co mówiłeś? (szkic) | Przemek | 33 | zmęczony | 18 |
| `rozmowa.23.05` | „Tak, zgadzam się z przedmówcą.” (szkic) | Marcin | 34 | suchy | 32 |
| `rozmowa.23.06` | A kto był przedmówcą? (szkic) | Przemek | 33 | zmęczony | 21 |
| `rozmowa.23.07` | Ty. (szkic) | Marcin | 34 | suchy | 3 |
| `rozmowa.23.08` | Ja nic nie mówiłem. (szkic) | Przemek | 33 | zmęczony | 19 |
| `rozmowa.23.09` | No właśnie się zorientowałem. (szkic) | Marcin | 34 | suchy | 29 |
| `rozmowa.23.10` | Stary, ja nie wiem, co my tu robimy. Mama mnie pyta, a ja mówię „w IT”. (szkic) | Przemek | 33 | zmęczony | 71 |
| `rozmowa.23.11` | Ty jesteś w HR. (szkic) | Marcin | 34 | suchy | 15 |
| `rozmowa.23.12` | Ale ona się cieszy. (szkic) | Przemek | 33 | zmęczony | 19 |
| `rozmowa.23.13` | Słyszałeś, że mają zwalniać? (szkic) | Marcin | 34 | suchy | 28 |
| `rozmowa.23.14` | Skąd wiesz? (szkic) | Przemek | 33 | zmęczony | 11 |
| `rozmowa.23.15` | Owoce zabrali z kuchni. (szkic) | Marcin | 34 | suchy | 23 |
| `rozmowa.23.16` | O kurwa. To poważnie. (szkic) | Przemek | 33 | zmęczony | 21 |
| `rozmowa.23.16.czysta` | O kurde. To poważnie. (szkic) | Przemek | 33 | zmęczony | 21 |
| `rozmowa.24.01` | Który peron?! (szkic) | Mama | 40 | wściekły | 13 |
| `rozmowa.24.02` | Trzeci! (szkic) | Tata | 42 | spanikowany | 7 |
| `rozmowa.24.03` | Na tablicy jest drugi! (szkic) | Syn | 10 | rzeczowy | 22 |
| `rozmowa.24.04` | Cholera jasna, drugi! Nawrót! (szkic) | Tata | 42 | spanikowany | 29 |
| `rozmowa.24.05` | Grzesiek, ja cię zabiję, ja cię normalnie zabiję! (szkic) | Mama | 40 | wściekły | 49 |
| `rozmowa.24.06` | Zmienili! (szkic) | Tata | 42 | spanikowany | 9 |
| `rozmowa.24.07` | Nie zmienili, tylko nie czytasz! (szkic) | Mama | 40 | wściekły | 32 |
| `rozmowa.24.08` | Tato, on ma opóźnienie. Czemu biegniemy? (szkic) | Syn | 10 | rzeczowy | 40 |
| `rozmowa.24.09` | Bo jak nie będziemy biec, to przyjedzie! (szkic) | Tata | 42 | spanikowany | 40 |
| `rozmowa.24.10` | Kto ma bilety? (szkic) | Mama | 40 | wściekły | 14 |
| `rozmowa.24.11` | Ty. (szkic) | Tata | 42 | spanikowany | 3 |
| `rozmowa.24.12` | Ja mam psa i kanapki! (szkic) | Mama | 40 | wściekły | 21 |
| `rozmowa.24.13` | To kto, kurwa, ma bilety?! (szkic) | Tata | 42 | spanikowany | 26 |
| `rozmowa.24.13.czysta` | To kto w końcu ma bilety?! (szkic) | Tata | 42 | spanikowany | 26 |
| `rozmowa.24.14` | Babcia. (szkic) | Syn | 10 | rzeczowy | 7 |
| `rozmowa.24.15` | A gdzie jest babcia? (szkic) | Mama | 40 | wściekły | 20 |
| `rozmowa.24.16` | Została przy pączkach. (szkic) | Syn | 10 | rzeczowy | 22 |
| `rozmowa.25.01` | Śpi ci? (szkic) | Karolina | 32 | niewyspany | 7 |
| `rozmowa.25.02` | Śpi. W dzień. W nocy ma, kurwa, festiwal. (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 41 |
| `rozmowa.25.02.czysta` | Śpi. W dzień. W nocy ma festiwal. (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 33 |
| `rozmowa.25.03` | Mój wstaje o czwartej i mówi „koparka”. Tylko tyle. „Koparka.” I patrzy. (szkic) | Karolina | 32 | niewyspany | 72 |
| `rozmowa.25.04` | Boże, jak z horroru. (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 20 |
| `rozmowa.25.05` | A Paweł udaje, że śpi. Ja wiem, że udaje. On wie, że ja wiem. (szkic) | Karolina | 32 | niewyspany | 61 |
| `rozmowa.25.06` | Mój to samo! „Nie słyszałem.” Człowieku, sąsiedzi słyszeli! (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 59 |
| `rozmowa.25.07` | Wiesz, że ja wczoraj płakałam, bo mi się jogurt skończył? (szkic) | Karolina | 32 | niewyspany | 57 |
| `rozmowa.25.08` | Ja na reklamie banku. (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 21 |
| `rozmowa.25.09` | Na której? (szkic) | Karolina | 32 | niewyspany | 10 |
| `rozmowa.25.10` | Z tym pieskiem. (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 15 |
| `rozmowa.25.11` | O kurde, też na niej płakałam. (szkic) | Karolina | 32 | niewyspany | 30 |
| `rozmowa.25.12` | Stasiu, nie jemy piachu! Stasiu! …A, dobra, chuj, niech je. (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 59 |
| `rozmowa.25.12.czysta` | Stasiu, nie jemy piachu! Stasiu! …A, dobra, niech je. (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 53 |
| `rozmowa.25.13` | Podobno na odporność. (szkic) | Karolina | 32 | niewyspany | 21 |
| `rozmowa.25.14` | Masz może wino? (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 15 |
| `rozmowa.25.15` | Mam w bidonie. (szkic) | Karolina | 32 | niewyspany | 14 |
| `rozmowa.25.16` | Kocham cię. (szkic) | Ewelina | 33 | niewyspany, rozbawiony | 11 |
| `rozmowa.26.01` | No jestem. Pod Rotundą. Ty też? To gdzie, kurwa? (szkic) | Telefon | 28 | zniecierpliwiony | 48 |
| `rozmowa.26.01.czysta` | No jestem. Pod Rotundą. Ty też? To gdzie? (szkic) | Telefon | 28 | zniecierpliwiony | 41 |
| `rozmowa.26.02` | Pomachaj. Nie, to jakiś dziadek macha. Teraz mu, kurwa, odmachałem. (szkic) | Telefon | 28 | zniecierpliwiony | 67 |
| `rozmowa.26.02.czysta` | Pomachaj. Nie, to jakiś dziadek macha. No i mu odmachałem. (szkic) | Telefon | 28 | zniecierpliwiony | 58 |
| `rozmowa.26.03` | W czarnej kurtce. Stary, tu jest ze sto osób w czarnej kurtce, jak na pogrzebie. (szkic) | Telefon | 28 | zniecierpliwiony | 80 |
| `rozmowa.26.04` | To krzyknij coś. No krzyknij! Co się wstydzisz, i tak cię tu nikt nie zna. (szkic) | Telefon | 28 | zniecierpliwiony | 74 |
| `rozmowa.26.05` | O, ktoś krzyczy! To ty? A, nie, typ się z laską kłóci. (szkic) | Telefon | 28 | zniecierpliwiony | 54 |
| `rozmowa.26.06` | Czekaj. Jaka Rotunda? Co masz przed sobą? (szkic) | Telefon | 28 | zniecierpliwiony | 41 |
| `rozmowa.26.07` | Jaki, kurwa, Wawel? (szkic) | Telefon | 28 | zniecierpliwiony | 19 |
| `rozmowa.26.07.czysta` | Jaki znowu Wawel? (szkic) | Telefon | 28 | zniecierpliwiony | 17 |
| `rozmowa.27.01` | Dziadku, a na samej górze ktoś mieszka? (szkic) | Wnuczka | 7 | ciekawy | 39 |
| `rozmowa.27.02` | Sokoły. (szkic) | Dziadek | 70 | żartobliwy | 7 |
| `rozmowa.27.03` | Takie prawdziwe? (szkic) | Wnuczka | 7 | ciekawy | 16 |
| `rozmowa.27.04` | Prawdziwe. Gniazdo mają na czterdziestym którymś piętrze. Jednego małego nazwali Wuzetka. (szkic) | Dziadek | 70 | żartobliwy | 89 |
| `rozmowa.27.05` | Jak ciastko! (szkic) | Wnuczka | 7 | ciekawy | 12 |
| `rozmowa.27.06` | Jak ciastko. A drugi był Prezes. (szkic) | Dziadek | 70 | żartobliwy | 32 |
| `rozmowa.27.07` | A co one jedzą? (szkic) | Wnuczka | 7 | ciekawy | 15 |
| `rozmowa.27.08` | No… gołębie. (szkic) | Dziadek | 70 | żartobliwy | 12 |
| `rozmowa.27.09` | TE gołębie?! (szkic) | Wnuczka | 7 | ciekawy | 12 |
| `rozmowa.27.10` | Nie no, te to nie. Te są nasze. (szkic) | Dziadek | 70 | żartobliwy | 31 |
| `rozmowa.27.11` | Dziadku, a ty kłamiesz? (szkic) | Wnuczka | 7 | ciekawy | 23 |
| `rozmowa.27.12` | Trochę. (szkic) | Dziadek | 70 | żartobliwy | 7 |
| `rozmowa.27.13` | Mama mówi, że ty też jesteś stary sokół. (szkic) | Wnuczka | 7 | ciekawy | 40 |
| `rozmowa.27.14` | Tak powiedziała? (szkic) | Dziadek | 70 | żartobliwy | 16 |
| `rozmowa.27.15` | Powiedziała „stary cap”. Ale ja wolę sokół. (szkic) | Wnuczka | 7 | ciekawy | 43 |
| `rozmowa.28.01` | Łagodny, ostry, mieszany? (szkic) | Sprzedawca | 50 | stoicki, ciepły | 25 |
| `rozmowa.28.02` | Szefie. Ostry. Żeby bolało. (szkic) | Klient | 27 | zrozpaczony | 27 |
| `rozmowa.28.03` | Ciężki dzień? (szkic) | Sprzedawca | 50 | stoicki, ciepły | 13 |
| `rozmowa.28.04` | Rzuciła mnie. (szkic) | Klient | 27 | zrozpaczony | 13 |
| `rozmowa.28.05` | Uuu. To mieszany. (szkic) | Sprzedawca | 50 | stoicki, ciepły | 17 |
| `rozmowa.28.06` | Ale ja chcę ostry! (szkic) | Klient | 27 | zrozpaczony | 18 |
| `rozmowa.28.07` | Panie, ja tu stoję trzydzieści lat. Rzuceni biorą ostry, a rano mają dwa problemy. (szkic) | Sprzedawca | 50 | stoicki, ciepły | 82 |
| `rozmowa.28.08` | …Kurwa, mądre. (szkic)<br>czytaj: Kurwa, mądre. | Klient | 27 | zrozpaczony | 13 |
| `rozmowa.28.08.czysta` | …Kurde, mądre. (szkic)<br>czytaj: Kurde, mądre. | Klient | 27 | zrozpaczony | 13 |
| `rozmowa.28.09` | Długo byliście? (szkic) | Sprzedawca | 50 | stoicki, ciepły | 15 |
| `rozmowa.28.10` | Cztery miesiące. (szkic) | Klient | 27 | zrozpaczony | 16 |
| `rozmowa.28.11` | Cztery miesiące?! Człowieku, ja mam starszy olej! (szkic) | Sprzedawca | 50 | stoicki, ciepły | 49 |
| `rozmowa.28.12` | Ale to była ona, szefie. Ta jedyna. (szkic) | Klient | 27 | zrozpaczony | 35 |
| `rozmowa.28.13` | We wtorek był tu jeden. Też jedyna. Wczoraj przyszedł z następną. (szkic) | Sprzedawca | 50 | stoicki, ciepły | 65 |
| `rozmowa.28.14` | Tak? (szkic) | Klient | 27 | zrozpaczony | 4 |
| `rozmowa.28.15` | Tak. Jedz pan, stygnie. Frytki gratis. (szkic) | Sprzedawca | 50 | stoicki, ciepły | 38 |
| `rozmowa.29.01` | No już dojeżdżam, pięć minut! (szkic) | Telefon | 32 | zdyszany, bezczelny | 29 |
| `rozmowa.29.02` | Jaki wiatr? Nie, to… klima. W taksówce. (szkic) | Telefon | 32 | zdyszany, bezczelny | 39 |
| `rozmowa.29.03` | Jakie sapanie? Kierowca sapie. No gruby jest, co ci poradzę. (szkic) | Telefon | 32 | zdyszany, bezczelny | 60 |
| `rozmowa.29.04` | Przepraszam pana, nie pan! …Nie, nie do ciebie, do kierowcy. (szkic) | Telefon | 32 | zdyszany, bezczelny | 60 |
| `rozmowa.29.05` | Dobra, kurwa, idę. Idę z buta. Zaspałam, okej? (szkic) | Telefon | 32 | zdyszany, bezczelny | 46 |
| `rozmowa.29.05.czysta` | Dobra, no idę. Idę z buta. Zaspałam, okej? (szkic) | Telefon | 32 | zdyszany, bezczelny | 42 |
| `rozmowa.29.06` | Nie, nie w południe. O szesnastej zaspałam. Położyłam się na chwilę! (szkic) | Telefon | 32 | zdyszany, bezczelny | 68 |
| `rozmowa.29.07` | To zamów mi wino. Nie kieliszek. No jak to jakie? Mokre! (szkic) | Telefon | 32 | zdyszany, bezczelny | 56 |
| `rozmowa.29.08` | Pół godziny. Ale naprawdę pół, nie moje pół. (szkic) | Telefon | 32 | zdyszany, bezczelny | 44 |
| `rozmowa.30.01` | Ja pierdolę, widziałeś?! (szkic) | Oskar | 16 | zachwycony | 24 |
| `rozmowa.30.01.czysta` | O ja cię, widziałeś?! (szkic) | Oskar | 16 | zachwycony | 21 |
| `rozmowa.30.02` | No i co. Też bym tak umiał. (szkic) | Dominik | 16 | obronny | 27 |
| `rozmowa.30.03` | Typie, ty się wyjebałeś na płaskim. Bez deski. (szkic) | Oskar | 16 | zachwycony | 46 |
| `rozmowa.30.03.czysta` | Typie, ty się wywaliłeś na płaskim. Bez deski. (szkic) | Oskar | 16 | zachwycony | 46 |
| `rozmowa.30.04` | Ślisko było! (szkic) | Dominik | 16 | obronny | 12 |
| `rozmowa.30.05` | W lipcu? (szkic) | Oskar | 16 | zachwycony | 8 |
| `rozmowa.30.06` | Miałem złe buty. (szkic) | Dominik | 16 | obronny | 16 |
| `rozmowa.30.07` | To podejdź i zapytaj go, jak to robi. (szkic) | Oskar | 16 | zachwycony | 37 |
| `rozmowa.30.08` | Sam podejdź. (szkic) | Dominik | 16 | obronny | 12 |
| `rozmowa.30.09` | Ty chcesz się uczyć! (szkic) | Oskar | 16 | zachwycony | 20 |
| `rozmowa.30.10` | Ale co mam powiedzieć? „Dzień dobry, jest pan zajebisty”? (szkic) | Dominik | 16 | obronny | 57 |
| `rozmowa.30.10.czysta` | Ale co mam powiedzieć? „Dzień dobry, jest pan mega”? (szkic) | Dominik | 16 | obronny | 52 |
| `rozmowa.30.11` | No, na przykład. (szkic) | Oskar | 16 | zachwycony | 16 |
| `rozmowa.30.12` | Wyjdę na debila. (szkic) | Dominik | 16 | obronny | 16 |
| `rozmowa.30.13` | Już wyszedłeś, on tu patrzy od minuty. (szkic) | Oskar | 16 | zachwycony | 38 |
| `rozmowa.30.14` | Patrzy?! O kurwa. Udawaj, że gadamy. (szkic) | Dominik | 16 | obronny | 36 |
| `rozmowa.30.14.czysta` | Patrzy?! O nie. Udawaj, że gadamy. (szkic) | Dominik | 16 | obronny | 34 |
| `rozmowa.30.15` | Przecież gadamy. (szkic) | Oskar | 16 | zachwycony | 16 |
| `rozmowa.31.01` | Przepraszam, jak ja stąd wyjdę? (szkic) | Przyjezdny | 45 | zagubiony | 31 |
| `rozmowa.31.02` | Gdzie pan chce? (szkic) | Miejscowy | 50 | życzliwy | 15 |
| `rozmowa.31.03` | Już mi wszystko jedno. Na powietrze. (szkic) | Przyjezdny | 45 | zagubiony | 36 |
| `rozmowa.31.04` | A gdzie pan miał być? (szkic) | Miejscowy | 50 | życzliwy | 21 |
| `rozmowa.31.05` | Pod Pałacem. Czterdzieści minut temu. Trzy razy wyszedłem i trzy razy po złej stronie. (szkic) | Przyjezdny | 45 | zagubiony | 86 |
| `rozmowa.31.06` | Klasyk. Ja tu mieszkam od urodzenia i też, kurwa, czasem loteria. (szkic) | Miejscowy | 50 | życzliwy | 65 |
| `rozmowa.31.06.czysta` | Klasyk. Ja tu mieszkam od urodzenia i też czasem loteria. (szkic) | Miejscowy | 50 | życzliwy | 57 |
| `rozmowa.31.07` | Tę panią z kwiatami mijałem z pięć razy. Zaczęła mi machać. (szkic) | Przyjezdny | 45 | zagubiony | 59 |
| `rozmowa.31.08` | Pani Jadzia. Kupił pan coś? (szkic) | Miejscowy | 50 | życzliwy | 27 |
| `rozmowa.31.09` | Dwa bukiety. Z litości. (szkic) | Przyjezdny | 45 | zagubiony | 23 |
| `rozmowa.31.10` | Czyjej? (szkic) | Miejscowy | 50 | życzliwy | 7 |
| `rozmowa.31.11` | Jej. Do mnie. (szkic) | Przyjezdny | 45 | zagubiony | 13 |
| `rozmowa.31.12` | Dobra, chodź pan. Te schody, potem w lewo, nie patrzeć na pączki. (szkic) | Miejscowy | 50 | życzliwy | 65 |
| `rozmowa.31.13` | A co z pączkami? (szkic) | Przyjezdny | 45 | zagubiony | 16 |
| `rozmowa.31.14` | Pączki są w trzech miejscach. Na pączki się wszyscy nacinają. (szkic) | Miejscowy | 50 | życzliwy | 61 |
| `rozmowa.32.01` | Dobra, kto co? Szybko, bo zamarzam. (szkic) | Kuba | 24 | głośny | 35 |
| `rozmowa.32.02` | Ja nic. (szkic) | Ola | 23 | niewinny | 7 |
| `rozmowa.32.03` | Nie, kurwa. Nie. Nie robimy tego znowu. (szkic) | Michał | 25 | oburzony | 39 |
| `rozmowa.32.03.czysta` | Nie. Nie, nie, nie. Nie robimy tego znowu. (szkic) | Michał | 25 | oburzony | 42 |
| `rozmowa.32.04` | Ale co? (szkic) | Ola | 23 | niewinny | 7 |
| `rozmowa.32.05` | „Ja nic”, a potem mi pół kebaba wpierdalasz. (szkic) | Michał | 25 | oburzony | 44 |
| `rozmowa.32.05.czysta` | „Ja nic”, a potem mi pół kebaba wcinasz. (szkic) | Michał | 25 | oburzony | 40 |
| `rozmowa.32.06` | Gryza wzięłam! (szkic) | Ola | 23 | niewinny | 14 |
| `rozmowa.32.07` | Mięso wzięłaś! Zostawiłaś mi kapustę! (szkic) | Michał | 25 | oburzony | 37 |
| `rozmowa.32.08` | To trzy czy cztery? (szkic) | Sprzedawca | 50 | stoicki | 19 |
| `rozmowa.32.09` | Trzy. (szkic) | Kuba | 24 | głośny | 5 |
| `rozmowa.32.10` | Cztery. (szkic) | Michał | 25 | oburzony | 7 |
| `rozmowa.32.11` | Szefie, cztery, ja płacę, niech oni się już zamkną. (szkic) | Bartek | 24 | pojednawczy | 51 |
| `rozmowa.32.12` | Sos? (szkic) | Sprzedawca | 50 | stoicki | 4 |
| `rozmowa.32.13` | Ostry. Najostrzejszy, jaki pan ma. (szkic) | Kuba | 24 | głośny | 34 |
| `rozmowa.32.14` | Typie, ty po ostrym ostatnio ryczałeś w Unterze. (szkic) | Bartek | 24 | pojednawczy | 48 |
| `rozmowa.32.15` | Bo Kaśka napisała! (szkic) | Kuba | 24 | głośny | 18 |
| `rozmowa.32.16` | Kaśka ci napisała „wszystkiego najlepszego”. (szkic) | Bartek | 24 | pojednawczy | 44 |
| `rozmowa.32.17` | No właśnie. Z kropką. (szkic) | Kuba | 24 | głośny | 21 |
| `rozmowa.32.18` | Z kropką? O kurwa, stary. To przytul się. (szkic) | Ola | 23 | niewinny | 41 |
| `rozmowa.32.18.czysta` | Z kropką? O matko, stary. To przytul się. (szkic) | Ola | 23 | niewinny | 41 |
| `rozmowa.32.19` | Cztery razy, proszę. Kolega ma podwójne mięso. Za tę kropkę. (szkic) | Sprzedawca | 50 | stoicki | 60 |
| `rozmowa.33.01` | Dwieście trzydzieści siedem metrów, proszę państwa, ponad trzy tysiące pomieszczeń… (szkic) | Przewodnik | 45 | recytujący | 83 |
| `rozmowa.33.02` | A taras ile kosztuje? (szkic) | Pan z aparatem | 55 | głośny | 21 |
| `rozmowa.33.03` | Zaraz do tego dojdziemy. W sześćdziesiątym piątym był tu pokaz Diora… (szkic) | Przewodnik | 45 | recytujący | 69 |
| `rozmowa.33.04` | Tego Diora? (szkic) | Pani w kapeluszu | 68 | z przekąsem | 11 |
| `rozmowa.33.05` | Tego. Za Gomułki. (szkic) | Przewodnik | 45 | recytujący | 17 |
| `rozmowa.33.06` | A ja wtedy w kolejce po rajstopy stałam. No szlag by to. (szkic) | Pani w kapeluszu | 68 | z przekąsem | 56 |
| `rozmowa.33.07` | A na dwudziestym siódmym piętrze pierwsze biuro w Polsce miała Boba Bola. (szkic) | Przewodnik | 45 | recytujący | 73 |
| `rozmowa.33.08` | Za komuny? Boba Bola? (szkic) | Pan z aparatem | 55 | głośny | 21 |
| `rozmowa.33.09` | Od siedemdziesiątego drugiego. (szkic) | Przewodnik | 45 | recytujący | 30 |
| `rozmowa.33.10` | To był, kurna, ustrój. Człowieka zamykali, a na górze bąbelki. (szkic) | Pan z aparatem | 55 | głośny | 62 |
| `rozmowa.33.11` | Mamo, ten pan powiedział „kurna”. (szkic) | Chłopiec | 8 | oburzony | 33 |
| `rozmowa.33.12` | Słyszałam. Nie powtarzaj. (szkic) | Mama chłopca | 35 | opanowany | 25 |
| `rozmowa.33.13` | Tata mówi gorzej. (szkic) | Chłopiec | 8 | oburzony | 17 |
| `rozmowa.33.14` | Tata prowadzi samochód. (szkic) | Mama chłopca | 35 | opanowany | 23 |
| `rozmowa.33.15` | Idziemy. Są wszyscy? (szkic) | Przewodnik | 45 | recytujący | 20 |
| `rozmowa.33.16` | Leszka nie ma. (szkic) | Pani w kapeluszu | 68 | z przekąsem | 14 |
| `rozmowa.33.17` | Znowu? Ja pierniczę, trzeci dzień. Zapiekanka? (szkic) | Przewodnik | 45 | recytujący | 46 |
| `rozmowa.33.18` | Zapiekanka. (szkic) | Pani w kapeluszu | 68 | z przekąsem | 11 |
| `rozmowa.34.01` | Karny był. Koniec. Nie gadam. (szkic) | Darek | 35 | obrażony | 29 |
| `rozmowa.34.02` | Jaki, kurwa, karny?! On się sam wyjebał! (szkic) | Łysy | 38 | wzburzony | 40 |
| `rozmowa.34.02.czysta` | Jaki karny?! On się sam wywalił! (szkic) | Łysy | 38 | wzburzony | 32 |
| `rozmowa.34.03` | Kopnął go! (szkic) | Darek | 35 | obrażony | 10 |
| `rozmowa.34.04` | W co go kopnął? W dumę? (szkic) | Łysy | 38 | wzburzony | 23 |
| `rozmowa.34.05` | Chłopaki, ciszej, pani stoi. (szkic) | Młody | 20 | nieśmiały | 28 |
| `rozmowa.34.06` | O, przepraszam panią. (szkic) | Łysy | 38 | wzburzony | 21 |
| `rozmowa.34.07` | A nic, nic. Ja z Woli jestem. (szkic) | Starsza pani | 74 | pogodny, stanowczy | 29 |
| `rozmowa.34.08` | To niech pani powie. Wchodzi gość w pole karne, dostaje w kostkę. Co jest? (szkic) | Darek | 35 | obrażony | 74 |
| `rozmowa.34.09` | A piłkę miał? (szkic) | Starsza pani | 74 | pogodny, stanowczy | 13 |
| `rozmowa.34.10` | Miał! (szkic) | Darek | 35 | obrażony | 5 |
| `rozmowa.34.11` | Nie miał! Wypuścił! (szkic) | Łysy | 38 | wzburzony | 19 |
| `rozmowa.34.12` | To jak wypuścił, to chuja, nie karny. (szkic) | Starsza pani | 74 | pogodny, stanowczy | 37 |
| `rozmowa.34.12.czysta` | To jak wypuścił, to figę, nie karny. (szkic) | Starsza pani | 74 | pogodny, stanowczy | 36 |
| `rozmowa.34.13` | Kocham panią. (szkic) | Łysy | 38 | wzburzony | 13 |
| `rozmowa.34.14` | Czterdzieści lat z mężem na mecze jeździłam. Sędzia też był ślepy, tylko inny. (szkic) | Starsza pani | 74 | pogodny, stanowczy | 78 |
| `rozmowa.34.15` | Pani się na pewno zna? (szkic) | Darek | 35 | obrażony | 22 |
| `rozmowa.34.16` | Synku, ja spalonego tłumaczyłam, jak twój ojciec robił w pieluchę. (szkic) | Starsza pani | 74 | pogodny, stanowczy | 66 |
| `rozmowa.35.01` | Ej, ej, ej, patrz na tego. (szkic) | Igor | 18 | podekscytowany | 26 |
| `rozmowa.35.02` | O kurwa. Czyste to było. (szkic) | Lena | 18 | pewny siebie | 24 |
| `rozmowa.35.02.czysta` | O rany. Czyste to było. (szkic) | Lena | 18 | pewny siebie | 23 |
| `rozmowa.35.03` | Fart. (szkic) | Szymon | 17 | obrażony | 5 |
| `rozmowa.35.04` | Trzeci raz? (szkic) | Lena | 18 | pewny siebie | 11 |
| `rozmowa.35.05` | Duży fart. (szkic) | Szymon | 17 | obrażony | 10 |
| `rozmowa.35.06` | Szymon, ty od miesiąca kickflipa nie ustałeś. (szkic) | Igor | 18 | podekscytowany | 45 |
| `rozmowa.35.07` | Bo mam kolano zjebane! (szkic) | Szymon | 17 | obrażony | 22 |
| `rozmowa.35.07.czysta` | Bo mam kolano rozwalone! (szkic) | Szymon | 17 | obrażony | 24 |
| `rozmowa.35.08` | Wczoraj był nadgarstek. (szkic) | Tymek | 18 | spokojny | 23 |
| `rozmowa.35.09` | Też zjebany. Cały jestem zjebany, zadowolony? (szkic) | Szymon | 17 | obrażony | 45 |
| `rozmowa.35.09.czysta` | Też rozwalony. Cały jestem rozwalony, zadowolony? (szkic) | Szymon | 17 | obrażony | 49 |
| `rozmowa.35.10` | A pamiętasz, jak wjechałeś w tego pana z tortem? (szkic) | Lena | 18 | pewny siebie | 48 |
| `rozmowa.35.11` | On wyszedł mi na linię! (szkic) | Szymon | 17 | obrażony | 23 |
| `rozmowa.35.12` | Typ niósł tort dla córki, Szymon. Dla córki. (szkic) | Igor | 18 | podekscytowany | 44 |
| `rozmowa.35.13` | Oddałem mu za ten tort! (szkic) | Szymon | 17 | obrażony | 23 |
| `rozmowa.35.14` | Ja oddałem. Dalej mi wisisz sześć dych. (szkic) | Tymek | 18 | spokojny | 39 |
| `rozmowa.35.15` | Dobra, pierdolę was, idę ja. (szkic) | Lena | 18 | pewny siebie | 28 |
| `rozmowa.35.15.czysta` | Dobra, mam was dość, idę ja. (szkic) | Lena | 18 | pewny siebie | 28 |
| `rozmowa.35.16` | Dawaj, Lena! Jak ustoisz, Szymon stawia kebsa! (szkic) | Igor | 18 | podekscytowany | 46 |
| `rozmowa.35.17` | Czemu, kurwa, ja?! (szkic) | Szymon | 17 | obrażony | 18 |
| `rozmowa.35.17.czysta` | Czemu znowu ja?! (szkic) | Szymon | 17 | obrażony | 16 |
| `rozmowa.36.01` | Siedem minut temu miał być. (szkic) | Pani z zakupami | 52 | zmęczony | 27 |
| `rozmowa.36.02` | W apce jest, że odjechał. (szkic) | Student | 21 | spokojny | 25 |
| `rozmowa.36.03` | Jak odjechał? Ja tu stoję od kwadransa! Co, niewidzialny był? (szkic) | Pan w garniturze | 42 | wściekły | 61 |
| `rozmowa.36.04` | Ja tylko czytam. (szkic) | Student | 21 | spokojny | 16 |
| `rozmowa.36.05` | O dziewiątej mam spotkanie. No zajebią mnie. (szkic) | Pan w garniturze | 42 | wściekły | 44 |
| `rozmowa.36.05.czysta` | O dziewiątej mam spotkanie. No zabiją mnie. (szkic) | Pan w garniturze | 42 | wściekły | 43 |
| `rozmowa.36.06` | Mnie się mrożonki rozmrażają, a pan o spotkaniu. (szkic) | Pani z zakupami | 52 | zmęczony | 48 |
| `rozmowa.36.07` | A kiedyś to człowiek stał i nie wiedział nic. I spokojniejszy był. (szkic) | Starszy pan | 75 | łagodny | 66 |
| `rozmowa.36.08` | Niech pan mnie nie wkurwia, dobrze? Z całym szacunkiem. (szkic) | Pan w garniturze | 42 | wściekły | 55 |
| `rozmowa.36.08.czysta` | Niech pan mnie nie denerwuje, dobrze? Z całym szacunkiem. (szkic) | Pan w garniturze | 42 | wściekły | 57 |
| `rozmowa.36.09` | Z całym szacunkiem to ja mam dziś wolne. (szkic) | Starszy pan | 75 | łagodny | 40 |
| `rozmowa.36.10` | O, jedzie! (szkic) | Student | 21 | spokojny | 10 |
| `rozmowa.36.11` | No nareszcie! (szkic) | Pani z zakupami | 52 | zmęczony | 13 |
| `rozmowa.36.12` | …Zjazd do zajezdni. (szkic)<br>czytaj: Zjazd do zajezdni. | Student | 21 | spokojny | 18 |
| `rozmowa.36.13` | Ja pierdolę. (szkic) | Pan w garniturze | 42 | wściekły | 12 |
| `rozmowa.36.13.czysta` | No nie wierzę. (szkic) | Pan w garniturze | 42 | wściekły | 14 |
| `rozmowa.36.14` | Ja też. (szkic) | Pani z zakupami | 52 | zmęczony | 7 |
| `rozmowa.36.15` | Chce ktoś cukierka? Miętowe mam. (szkic) | Starszy pan | 75 | łagodny | 32 |
| `rozmowa.36.16` | …Dawaj pan. (szkic)<br>czytaj: Dawaj pan. | Pan w garniturze | 42 | wściekły | 10 |
| `rozmowa.37.01` | Dzień dobry, Gdańsk, który peron? (szkic) | Mama | 42 | zdenerwowany | 33 |
| `rozmowa.37.02` | Trzeci. Ale on ma czterdzieści minut. (szkic) | Pan z informacji | 50 | urzędowy | 37 |
| `rozmowa.37.03` | Do odjazdu? (szkic) | Mama | 42 | zdenerwowany | 11 |
| `rozmowa.37.04` | Opóźnienia. (szkic) | Pan z informacji | 50 | urzędowy | 11 |
| `rozmowa.37.05` | No i po co mnie, kur… czę, budziłaś o piątej? (szkic) | Tata | 45 | zrezygnowany | 45 |
| `rozmowa.37.06` | Tata prawie powiedział. (szkic) | Córka | 14 | zawstydzony | 23 |
| `rozmowa.37.07` | Prawie się nie liczy. (szkic) | Tata | 45 | zrezygnowany | 21 |
| `rozmowa.37.08` | Bo jak cię obudzę o szóstej, to wychodzimy o ósmej, Robert! Co roku to samo! (szkic) | Mama | 42 | zdenerwowany | 76 |
| `rozmowa.37.09` | Ja muszę siku. (szkic) | Syn | 7 | marudny | 14 |
| `rozmowa.37.10` | Pytałam w domu! (szkic) | Mama | 42 | zdenerwowany | 15 |
| `rozmowa.37.11` | W domu nie musiałem. (szkic) | Syn | 7 | marudny | 20 |
| `rozmowa.37.12` | Zjedzcie coś. Mam jajka. (szkic) | Babcia | 72 | stanowczy | 24 |
| `rozmowa.37.13` | Babciu, nie, błagam, wali na cały wagon. (szkic) | Córka | 14 | zawstydzony | 40 |
| `rozmowa.37.14` | Wali! W osiemdziesiątym pierwszym by ci nie waliło! (szkic) | Babcia | 72 | stanowczy | 51 |
| `rozmowa.37.15` | Mamo, dawaj to jajko. (szkic) | Tata | 45 | zrezygnowany | 21 |
| `rozmowa.37.16` | Robert, nie tu. (szkic) | Mama | 42 | zdenerwowany | 15 |
| `rozmowa.37.17` | Czterdzieści minut, Beata. Czterdzieści minut. Daj mi zjeść jajko. (szkic) | Tata | 45 | zrezygnowany | 66 |
| `rozmowa.38.01` | Chodź, coś ci pokażę. Widzisz tego typa z książką? (szkic) | Bartek | 30 | przekorny | 50 |
| `rozmowa.38.02` | Którego? Tu jest z dziesięciu kamiennych typów. (szkic) | Magda | 29 | sceptyczny, potem zaskoczony | 47 |
| `rozmowa.38.03` | No tego. Czytaj, co ma na okładce. (szkic) | Bartek | 30 | przekorny | 34 |
| `rozmowa.38.04` | Marks… Engels… Lenin. No i? (szkic) | Magda | 29 | sceptyczny, potem zaskoczony | 27 |
| `rozmowa.38.05` | A pod Leninem? (szkic) | Bartek | 30 | przekorny | 14 |
| `rozmowa.38.06` | Nic. Tynk. (szkic) | Magda | 29 | sceptyczny, potem zaskoczony | 10 |
| `rozmowa.38.07` | Przypatrz się. (szkic) | Bartek | 30 | przekorny | 14 |
| `rozmowa.38.08` | …O ty w dupę. Tam jest Stalin. (szkic)<br>czytaj: O ty w dupę. Tam jest Stalin. | Magda | 29 | sceptyczny, potem zaskoczony | 29 |
| `rozmowa.38.08.czysta` | …No nie gadaj. Tam jest Stalin. (szkic)<br>czytaj: No nie gadaj. Tam jest Stalin. | Magda | 29 | sceptyczny, potem zaskoczony | 30 |
| `rozmowa.38.09` | No! Zatynkowali dziada, jak przestał być modny. (szkic) | Bartek | 30 | przekorny | 47 |
| `rozmowa.38.10` | I tak go widać. (szkic) | Magda | 29 | sceptyczny, potem zaskoczony | 15 |
| `rozmowa.38.11` | Bo to po polsku zrobione. Szpachla i do domu. (szkic) | Bartek | 30 | przekorny | 45 |
| `rozmowa.38.12` | Czekaj, to cały Pałac był jego? (szkic) | Magda | 29 | sceptyczny, potem zaskoczony | 31 |
| `rozmowa.38.13` | Imienia Józefa Stalina, oficjalnie. Potem zdjęli napisy i udawali, że nie było tematu. (szkic) | Bartek | 30 | przekorny | 86 |
| `rozmowa.38.14` | Jak ja z tatuażem po Marcinie. (szkic) | Magda | 29 | sceptyczny, potem zaskoczony | 30 |
| `rozmowa.38.15` | Też widać, jak się człowiek przypatrzy. (szkic) | Bartek | 30 | przekorny | 39 |
| `rozmowa.38.16` | Spierdalaj, Bartek. (szkic) | Magda | 29 | sceptyczny, potem zaskoczony | 19 |
| `rozmowa.38.16.czysta` | Spadaj, Bartek. (szkic) | Magda | 29 | sceptyczny, potem zaskoczony | 15 |
| `rozmowa.39.01` | Panie, a to prawda, że tam na dole jest schron atomowy? (szkic) | Kurierka | 26 | ciekawski | 55 |
| `rozmowa.39.02` | Każdy o to pyta. Każdy, kurwa, jeden. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 37 |
| `rozmowa.39.02.czysta` | Każdy o to pyta. Każdy jeden. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 29 |
| `rozmowa.39.03` | Ja słyszałem, że pięć pięter w dół i kolejka do Komitetu. (szkic) | Kolega | 35 | podekscytowany | 57 |
| `rozmowa.39.04` | Dwa piętra. Dwa. I rury. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 24 |
| `rozmowa.39.05` | No ale pan by przecież nie powiedział, jakby był. (szkic) | Kurierka | 26 | ciekawski | 49 |
| `rozmowa.39.06` | Pani, jakby tam był schron, to ja bym w nim spał, a nie tu marzł. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 65 |
| `rozmowa.39.07` | Czyli nic tam nie ma? (szkic) | Kolega | 35 | podekscytowany | 21 |
| `rozmowa.39.08` | Koty są. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 8 |
| `rozmowa.39.09` | Jakie koty? (szkic) | Kurierka | 26 | ciekawski | 11 |
| `rozmowa.39.10` | Normalne. Od myszy. Kiedyś ich było kilkadziesiąt, teraz mniej. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 63 |
| `rozmowa.39.11` | Boże, jak słodko! Można zobaczyć? (szkic) | Kurierka | 26 | ciekawski | 33 |
| `rozmowa.39.12` | Nie można. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 10 |
| `rozmowa.39.13` | To co pan tam na dole robi całą noc? (szkic) | Kolega | 35 | podekscytowany | 36 |
| `rozmowa.39.14` | Mówię do kota. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 14 |
| `rozmowa.39.15` | A on? (szkic) | Kurierka | 26 | ciekawski | 5 |
| `rozmowa.39.16` | Ma mnie w dupie. Jak kierownik. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 31 |
| `rozmowa.39.16.czysta` | Ma mnie w nosie. Jak kierownik. (szkic) | Ochroniarz | 55 | zmęczony, suchy | 31 |
| `rozmowa.39.17` | Aha! Czyli jest kierownik schronu! (szkic) | Kolega | 35 | podekscytowany | 34 |
| `rozmowa.39.18` | …Idźcie wy już, dobra? (szkic)<br>czytaj: Idźcie wy już, dobra? | Ochroniarz | 55 | zmęczony, suchy | 21 |
| `rozmowa.40.01` | Tu, dziecko, w sześćdziesiątym siódmym grali Rolling Stonesi. (szkic) | Dziadek | 78 | gawędziarski | 61 |
| `rozmowa.40.02` | Ci Rolling Stonesi? Serio? Za komuny? (szkic) | Zuza | 22 | życzliwy | 37 |
| `rozmowa.40.03` | Trzynastego kwietnia. Dwa koncerty jednego dnia. (szkic) | Dziadek | 78 | gawędziarski | 48 |
| `rozmowa.40.04` | Dziadek nie był w środku. (szkic) | Olek | 23 | przekorny | 25 |
| `rozmowa.40.05` | Byłem obok! (szkic) | Dziadek | 78 | gawędziarski | 11 |
| `rozmowa.40.06` | No mówię. (szkic) | Olek | 23 | przekorny | 9 |
| `rozmowa.40.07` | Bo bilety poszły dla swoich. Siedział jeden z drugim w krawacie i nie wiedział, na co patrzy. A my na mrozie. (szkic) | Dziadek | 78 | gawędziarski | 109 |
| `rozmowa.40.08` | W kwietniu. (szkic) | Olek | 23 | przekorny | 11 |
| `rozmowa.40.09` | Zimny był kwiecień! I milicja nas pałami, gazem. Ja takie bydlę z wodą, armatkę, pierwszy raz w życiu widziałem. (szkic) | Dziadek | 78 | gawędziarski | 112 |
| `rozmowa.40.10` | Jezu. I co dziadek zrobił? (szkic) | Zuza | 22 | życzliwy | 26 |
| `rozmowa.40.11` | Spierdalałem, dziecko. Jak wszyscy. (szkic) | Dziadek | 78 | gawędziarski | 35 |
| `rozmowa.40.11.czysta` | Wiałem, dziecko. Jak wszyscy. (szkic) | Dziadek | 78 | gawędziarski | 29 |
| `rozmowa.40.12` | Dziadek! (szkic) | Olek | 23 | przekorny | 8 |
| `rozmowa.40.13` | No co? Miałem dziewiętnaście lat i nowe buty. (szkic) | Dziadek | 78 | gawędziarski | 45 |
| `rozmowa.40.14` | A słyszał dziadek chociaż coś? (szkic) | Zuza | 22 | życzliwy | 30 |
| `rozmowa.40.15` | Bas. Przez ścianę. I powiem ci, że to był najlepszy koncert w moim życiu. (szkic) | Dziadek | 78 | gawędziarski | 73 |
| `rozmowa.41.01` | Przepraszam, te schody znowu nie działają? (szkic) | Podróżna | 35 | uprzejmy, zdziwiony | 42 |
| `rozmowa.41.02` | Działają. Tylko nie jadą. (szkic) | Mirek | 56 | zrzędliwy | 25 |
| `rozmowa.41.03` | Niech pani nie narzeka, one pamiętają Breżniewa. (szkic) | Rysiu | 60 | jowialny | 48 |
| `rozmowa.41.04` | Kogo? (szkic) | Podróżna | 35 | uprzejmy, zdziwiony | 5 |
| `rozmowa.41.05` | No, Leonida. Przecież to dla niego ten dworzec cisnęli. Siedemdziesiąty piąty, grudzień. Miał przyjechać, to musiało stać. (szkic) | Rysiu | 60 | jowialny | 122 |
| `rozmowa.41.06` | Trzy lata, od dziury w ziemi do otwarcia. Dziś w trzy lata to by przetarg unieważnili. (szkic) | Mirek | 56 | zrzędliwy | 86 |
| `rozmowa.41.07` | To chyba dobrze, że szybko? (szkic) | Podróżna | 35 | uprzejmy, zdziwiony | 27 |
| `rozmowa.41.08` | Szybko, szybko. A potem odpadało, ciekło i poprawiali latami. (szkic) | Rysiu | 60 | jowialny | 61 |
| `rozmowa.41.09` | Ale marmur był! Zegary z Włoch, schody z zagranicy! (szkic) | Mirek | 56 | zrzędliwy | 51 |
| `rozmowa.41.10` | I drzwi, co się same otwierały. Ludzie przyjeżdżali, żeby przez te drzwi przejść. Bez kitu. (szkic) | Rysiu | 60 | jowialny | 91 |
| `rozmowa.41.11` | I co, spodobało mu się? (szkic) | Podróżna | 35 | uprzejmy, zdziwiony | 23 |
| `rozmowa.41.12` | Komu? (szkic) | Rysiu | 60 | jowialny | 5 |
| `rozmowa.41.13` | No Breżniewowi. (szkic) | Podróżna | 35 | uprzejmy, zdziwiony | 15 |
| `rozmowa.41.14` | A chuj go wie. Ważne, że nic mu na łeb nie spadło. (szkic) | Mirek | 56 | zrzędliwy | 50 |
| `rozmowa.41.14.czysta` | A kto go tam wie. Ważne, że nic mu na łeb nie spadło. (szkic) | Mirek | 56 | zrzędliwy | 53 |
| `rozmowa.41.15` | To ja jednak pójdę po tych schodach. (szkic) | Podróżna | 35 | uprzejmy, zdziwiony | 36 |
| `rozmowa.41.16` | O, i to jest zdrowe podejście. (szkic) | Rysiu | 60 | jowialny | 30 |
| `rozmowa.42.01` | Jak ruszy, to patrzcie w okno. Między Centrum a Politechniką. (szkic) | Wojtek | 28 | tajemniczy | 61 |
| `rozmowa.42.02` | Po co? Tam jest tunel, Wojtek. Czarno. (szkic) | Iga | 27 | ironiczny | 38 |
| `rozmowa.42.03` | Właśnie nie. Tam jest stacja. (szkic) | Wojtek | 28 | tajemniczy | 29 |
| `rozmowa.42.04` | Jaka, kurwa, stacja? (szkic) | Kamil | 29 | zbulwersowany | 20 |
| `rozmowa.42.04.czysta` | Jaka znowu stacja? (szkic) | Kamil | 29 | zbulwersowany | 18 |
| `rozmowa.42.05` | Plac Konstytucji. Zrobili miejsce i nigdy nie dokończyli. Stoją słupy i pusto. (szkic) | Wojtek | 28 | tajemniczy | 78 |
| `rozmowa.42.06` | Pierdolisz. (szkic) | Iga | 27 | ironiczny | 11 |
| `rozmowa.42.06.czysta` | Ściemniasz. (szkic) | Iga | 27 | ironiczny | 11 |
| `rozmowa.42.07` | Przysięgam. I druga taka jest na Muranowie. (szkic) | Wojtek | 28 | tajemniczy | 43 |
| `rozmowa.42.08` | Czyli codziennie jeżdżę przez stację widmo i nikt mi, kurwa, nie powiedział? (szkic) | Kamil | 29 | zbulwersowany | 76 |
| `rozmowa.42.08.czysta` | Czyli codziennie jeżdżę przez stację widmo i nikt mi nie powiedział? (szkic) | Kamil | 29 | zbulwersowany | 68 |
| `rozmowa.42.09` | Bo patrzysz w telefon. (szkic) | Wojtek | 28 | tajemniczy | 22 |
| `rozmowa.42.10` | A czemu nie dokończyli? (szkic) | Iga | 27 | ironiczny | 23 |
| `rozmowa.42.11` | Kasa. Osiemdziesiąty dziewiąty, inflacja, wiadomo. (szkic) | Wojtek | 28 | tajemniczy | 50 |
| `rozmowa.42.12` | Czyli jak zwykle. (szkic) | Kamil | 29 | zbulwersowany | 17 |
| `rozmowa.42.13` | To jest nic. Za Stalina kopali metro na pięćdziesiąt metrów w dół. Rzucili to w cholerę i na Targówku do dziś został zalany tunel. (szkic) | Wojtek | 28 | tajemniczy | 130 |
| `rozmowa.42.14` | Zalany? Tak pod ludźmi? (szkic) | Iga | 27 | ironiczny | 23 |
| `rozmowa.42.15` | Pod blokami. Ludzie śpią, a pod nimi czarna woda. (szkic) | Wojtek | 28 | tajemniczy | 49 |
| `rozmowa.42.16` | Dzięki, Wojtek. Ja mieszkam na Targówku. (szkic) | Iga | 27 | ironiczny | 40 |
| `rozmowa.45.01` | Widzisz tamten hotel? Ten wysoki, stary? (szkic) | Dawid | 28 | przejęty, zakłopotany | 40 |
| `rozmowa.45.02` | Dawid, jak to jest zaproszenie, to za wcześnie. (szkic) | Julka | 27 | zaczepny | 47 |
| `rozmowa.45.03` | Co? Nie! Boże. Chodzi mi o historię. (szkic) | Dawid | 28 | przejęty, zakłopotany | 36 |
| `rozmowa.45.04` | Aha. Szkoda. (szkic) | Julka | 27 | zaczepny | 12 |
| `rozmowa.45.05` | …Dobra, zgubiłem wątek. (szkic)<br>czytaj: Dobra, zgubiłem wątek. | Dawid | 28 | przejęty, zakłopotany | 22 |
| `rozmowa.45.06` | Hotel. (szkic) | Julka | 27 | zaczepny | 6 |
| `rozmowa.45.07` | No. Prudential. Przed wojną najwyższy w Warszawie. I w Powstaniu Niemcy przyjebali w niego pociskiem, dwie tony. Dwie tony, rozumiesz? Jak samochód. (szkic) | Dawid | 28 | przejęty, zakłopotany | 148 |
| `rozmowa.45.07.czysta` | No. Prudential. Przed wojną najwyższy w Warszawie. I w Powstaniu Niemcy przywalili w niego pociskiem, dwie tony. Dwie tony, rozumiesz? Jak samochód. (szkic) | Dawid | 28 | przejęty, zakłopotany | 148 |
| `rozmowa.45.08` | I stoi? (szkic) | Julka | 27 | zaczepny | 7 |
| `rozmowa.45.09` | Stoi! Sam szkielet został, ale się nie przewrócił. A na Kopernika jeden gość siedział na dachu z aparatem i to złapał. Dokładnie moment uderzenia. (szkic) | Dawid | 28 | przejęty, zakłopotany | 146 |
| `rozmowa.45.10` | Czekaj, to jest to zdjęcie z tym wielkim dymem? (szkic) | Julka | 27 | zaczepny | 47 |
| `rozmowa.45.11` | To jest to zdjęcie. (szkic) | Dawid | 28 | przejęty, zakłopotany | 19 |
| `rozmowa.45.12` | Ja je miałam w podręczniku. Myślałam, że to gdzieś… nie wiem, dalej. (szkic) | Julka | 27 | zaczepny | 68 |
| `rozmowa.45.13` | No właśnie. A to jest dwa przystanki od kebaba. (szkic) | Dawid | 28 | przejęty, zakłopotany | 47 |
| `rozmowa.45.14` | Dobra, to było lepsze niż twój opis na Cinderze. (szkic) | Julka | 27 | zaczepny | 48 |
| `rozmowa.45.15` | Co było nie tak z moim opisem? (szkic) | Dawid | 28 | przejęty, zakłopotany | 30 |
| `rozmowa.45.16` | „Lubię podróże i śmiech.” Kurwa, Dawid. (szkic) | Julka | 27 | zaczepny | 39 |
| `rozmowa.45.16.czysta` | „Lubię podróże i śmiech.” No błagam, Dawid. (szkic) | Julka | 27 | zaczepny | 43 |
| `rozmowa.46.01` | Gdzie jedziemy? (szkic) | Taksówkarz | 58 | gawędziarski | 15 |
| `rozmowa.46.02` | Solidarności, przy tym kościele, co wystaje. (szkic) | Pasażer | 32 | niedowierzający | 44 |
| `rozmowa.46.03` | On nie wystaje. On się odsunął. (szkic) | Taksówkarz | 58 | gawędziarski | 31 |
| `rozmowa.46.04` | Ta, jasne. (szkic) | Pasażer | 32 | niedowierzający | 10 |
| `rozmowa.46.05` | Bez jaj! W sześćdziesiątym drugim. Poszerzali ulicę, a on stał na drodze. To go na szyny, na rolki i dwadzieścia jeden metrów do tyłu. (szkic) | Taksówkarz | 58 | gawędziarski | 134 |
| `rozmowa.46.06` | Cały kościół? (szkic) | Pasażerka | 30 | rozbawiony | 13 |
| `rozmowa.46.07` | Cały. Prawie siedem tysięcy ton. W nocy, niby w tajemnicy. (szkic) | Taksówkarz | 58 | gawędziarski | 58 |
| `rozmowa.46.08` | I nic nie pękło? (szkic) | Pasażer | 32 | niedowierzający | 16 |
| `rozmowa.46.09` | Stoi, nie? Niecałe cztery godziny jechał. Jak dziś Wisłostradą w piątek. (szkic) | Taksówkarz | 58 | gawędziarski | 72 |
| `rozmowa.46.10` | Weź sobie wyobraź, wracasz najebany do domu, a tu kościół jedzie. (szkic) | Pasażerka | 30 | rozbawiony | 65 |
| `rozmowa.46.10.czysta` | Weź sobie wyobraź, wracasz nawalony do domu, a tu kościół jedzie. (szkic) | Pasażerka | 30 | rozbawiony | 65 |
| `rozmowa.46.11` | Mój wujek! (szkic) | Taksówkarz | 58 | gawędziarski | 10 |
| `rozmowa.46.12` | Co wujek? (szkic) | Pasażer | 32 | niedowierzający | 9 |
| `rozmowa.46.13` | No wracał! Przyszedł do domu i mówi do ciotki: Halina, kościół się rusza. Wpierdol dostał taki, że trzy dni nie pił. (szkic) | Taksówkarz | 58 | gawędziarski | 116 |
| `rozmowa.46.13.czysta` | No wracał! Przyszedł do domu i mówi do ciotki: Halina, kościół się rusza. Łomot dostał taki, że trzy dni nie pił. (szkic) | Taksówkarz | 58 | gawędziarski | 113 |
| `rozmowa.46.14` | A rano? (szkic) | Pasażerka | 30 | rozbawiony | 7 |
| `rozmowa.46.15` | A rano ciotka idzie na mszę i patrzy. No i co? Przepraszać musiała. Jedyny raz w życiu. (szkic) | Taksówkarz | 58 | gawędziarski | 87 |
| `rozmowa.47.01` | Ty, a tę o kaczce znasz? (szkic) | Seba | 31 | przejęty | 24 |
| `rozmowa.47.02` | Jakiej kaczce? (szkic) | Grucha | 32 | flegmatyczny | 14 |
| `rozmowa.47.03` | Złotej. Pod zamkiem na Tamce, w piwnicy, jezioro. I pływa kaczka, co jest królewną. (szkic) | Seba | 31 | przejęty | 83 |
| `rozmowa.47.04` | Co ty bierzesz? (szkic) | Grucha | 32 | flegmatyczny | 15 |
| `rozmowa.47.05` | To legenda jest, debilu! Warszawska! I ona mówi: masz sto dukatów dziennie, przez trzy dni. Musisz wszystko przepierdolić, co do grosza. Ale tylko na siebie. (szkic) | Seba | 31 | przejęty | 157 |
| `rozmowa.47.05.czysta` | To legenda jest, głąbie! Warszawska! I ona mówi: masz sto dukatów dziennie, przez trzy dni. Musisz wszystko przepuścić, co do grosza. Ale tylko na siebie. (szkic) | Seba | 31 | przejęty | 154 |
| `rozmowa.47.06` | I to jest zadanie? To jest moje życie po wypłacie. (szkic) | Grucha | 32 | flegmatyczny | 50 |
| `rozmowa.47.07` | Czekaj. Nie wolno ci się z nikim podzielić. (szkic) | Seba | 31 | przejęty | 43 |
| `rozmowa.47.08` | I co, udało się któremuś? (szkic) | Grucha | 32 | flegmatyczny | 25 |
| `rozmowa.47.09` | Żołnierz jeden, prawie. Ostatniego dnia, ostatni grosz mu został. I dał żebrakowi. (szkic) | Seba | 31 | przejęty | 82 |
| `rozmowa.47.10` | No i dobrze zrobił. (szkic) | Grucha | 32 | flegmatyczny | 19 |
| `rozmowa.47.11` | No i chuj, kaczka zniknęła, zamek zniknął. Wszystko. (szkic) | Seba | 31 | przejęty | 52 |
| `rozmowa.47.11.czysta` | No i klops, kaczka zniknęła, zamek zniknął. Wszystko. (szkic) | Seba | 31 | przejęty | 53 |
| `rozmowa.47.12` | Bo się podzielił? To jest pojebana kaczka. (szkic) | Grucha | 32 | flegmatyczny | 42 |
| `rozmowa.47.12.czysta` | Bo się podzielił? To jest porąbana kaczka. (szkic) | Grucha | 32 | flegmatyczny | 42 |
| `rozmowa.47.13` | No trochę jest. (szkic) | Seba | 31 | przejęty | 15 |
| `rozmowa.47.14` | Masz jeszcze to piwo? (szkic) | Grucha | 32 | flegmatyczny | 21 |
| `rozmowa.47.15` | Ostatnie. (szkic) | Seba | 31 | przejęty | 9 |
| `rozmowa.47.16` | Dasz łyka? (szkic) | Grucha | 32 | flegmatyczny | 10 |
| `rozmowa.47.17` | …Kaczka patrzy. (szkic)<br>czytaj: Kaczka patrzy. | Seba | 31 | przejęty | 14 |
| `rozmowa.48.01` | Osiemnaście metrów. Trzy tysiące. Plus czynsz. Kurwa, plus czynsz! (szkic) | Natalia | 28 | rozgoryczony | 66 |
| `rozmowa.48.01.czysta` | Osiemnaście metrów. Trzy tysiące. Plus czynsz. Rozumiesz? Plus czynsz! (szkic) | Natalia | 28 | rozgoryczony | 70 |
| `rozmowa.48.02` | A okno ma? (szkic) | Tomek | 30 | suchy | 10 |
| `rozmowa.48.03` | Ma. Na inne okno. (szkic) | Natalia | 28 | rozgoryczony | 17 |
| `rozmowa.48.04` | To weźcie ten najwęższy dom, na Woli. (szkic) | Gosia | 29 | pogodny | 37 |
| `rozmowa.48.05` | Jaki najwęższy dom? (szkic) | Natalia | 28 | rozgoryczony | 19 |
| `rozmowa.48.06` | No między blokami, Chłodna róg Żelaznej. Dom Kereta. W najwęższym miejscu siedemdziesiąt dwa centymetry. (szkic) | Gosia | 29 | pogodny | 104 |
| `rozmowa.48.07` | Ja mam więcej w pasie. (szkic) | Tomek | 30 | suchy | 22 |
| `rozmowa.48.08` | Czternaście metrów całość. Łóżko na górze, po drabinie. I kibel z prysznicem w jednym. (szkic) | Gosia | 29 | pogodny | 86 |
| `rozmowa.48.09` | I ktoś tam mieszka? (szkic) | Natalia | 28 | rozgoryczony | 19 |
| `rozmowa.48.10` | Zrobili to dla pisarza, z Izraela. Jego mama była z Warszawy, przeżyła wojnę. To jest w ogóle miejsce, gdzie było getto. Zaraz obok szła kładka. (szkic) | Gosia | 29 | pogodny | 144 |
| `rozmowa.48.11` | O. To już mi głupio, że się śmiałam. (szkic) | Natalia | 28 | rozgoryczony | 36 |
| `rozmowa.48.12` | Nie no, on sam jest śmieszny. Zajebiste opowiadania pisze. (szkic) | Gosia | 29 | pogodny | 58 |
| `rozmowa.48.12.czysta` | Nie no, on sam jest śmieszny. Świetne opowiadania pisze. (szkic) | Gosia | 29 | pogodny | 56 |
| `rozmowa.48.13` | Czyli dom wielkości szafy i jest dziełem sztuki. (szkic) | Tomek | 30 | suchy | 48 |
| `rozmowa.48.14` | A moja kawalerka wielkości szafy i jest „przytulna, dla singla”. (szkic) | Natalia | 28 | rozgoryczony | 64 |
| `rozmowa.48.15` | Napisz do nich, że też jesteś artystką. (szkic) | Tomek | 30 | suchy | 39 |
| `rozmowa.48.16` | Jestem. Żyję, kurwa, z warszawskiej pensji. (szkic) | Natalia | 28 | rozgoryczony | 43 |
| `rozmowa.48.16.czysta` | Jestem. Żyję z warszawskiej pensji. (szkic) | Natalia | 28 | rozgoryczony | 35 |
| `rozmowa.49.01` | Ty. Ten typ w czarnej kurtce. (szkic) | Maks | 22 | konspiracyjny | 29 |
| `rozmowa.49.02` | No? (szkic) | Filip | 22 | coraz bardziej przestraszony | 3 |
| `rozmowa.49.03` | Trzeci raz nas mija. (szkic) | Maks | 22 | konspiracyjny | 20 |
| `rozmowa.49.04` | Bo jest zima i wszyscy mają czarne kurtki. (szkic) | Filip | 22 | coraz bardziej przestraszony | 42 |
| `rozmowa.49.05` | Ale on idzie tak samo. Identycznie, kurwa. Patrz na rękę. (szkic) | Maks | 22 | konspiracyjny | 57 |
| `rozmowa.49.05.czysta` | Ale on idzie tak samo. Identycznie, mówię ci. Patrz na rękę. (szkic) | Maks | 22 | konspiracyjny | 60 |
| `rozmowa.49.06` | …O chuj. (szkic)<br>czytaj: O chuj. | Filip | 22 | coraz bardziej przestraszony | 7 |
| `rozmowa.49.06.czysta` | …O kurde. (szkic)<br>czytaj: O kurde. | Filip | 22 | coraz bardziej przestraszony | 8 |
| `rozmowa.49.07` | I ten na desce. Wczoraj skoczył ze schodów. Z sześciu metrów. I pojechał dalej. (szkic) | Maks | 22 | konspiracyjny | 79 |
| `rozmowa.49.08` | Z sześciu? (szkic) | Filip | 22 | coraz bardziej przestraszony | 10 |
| `rozmowa.49.09` | No. A z sześciu i dziesięciu centymetrów się wyjebał. Jakby ktoś granicę ustawił. (szkic) | Maks | 22 | konspiracyjny | 81 |
| `rozmowa.49.09.czysta` | No. A z sześciu i dziesięciu centymetrów się wywalił. Jakby ktoś granicę ustawił. (szkic) | Maks | 22 | konspiracyjny | 81 |
| `rozmowa.49.10` | Stary, przerażasz mnie. (szkic) | Filip | 22 | coraz bardziej przestraszony | 23 |
| `rozmowa.49.11` | A pamiętasz, żeby coś było za Wisłą? (szkic) | Maks | 22 | konspiracyjny | 36 |
| `rozmowa.49.12` | Praga jest za Wisłą. (szkic) | Filip | 22 | coraz bardziej przestraszony | 20 |
| `rozmowa.49.13` | Ale byłeś tam? Tak naprawdę? (szkic) | Maks | 22 | konspiracyjny | 28 |
| `rozmowa.49.14` | No właśnie. (szkic) | Maks | 22 | konspiracyjny | 11 |
| `rozmowa.49.15` | Dobra, koniec. Idziemy do Lessiego. Kebab jest prawdziwy. (szkic) | Filip | 22 | coraz bardziej przestraszony | 57 |
| `rozmowa.49.16` | Na pewno? Zawsze smakuje dokładnie tak samo. (szkic) | Maks | 22 | konspiracyjny | 44 |
| `rozmowa.50.01` | Te kurwy z PeŁo znowu Polskę Niemcom sprzedają! (szkic) | Dziadek | 76 | wykrzykujący, zacietrzewiony | 47 |
| `rozmowa.50.01.czysta` | Te łobuzy z PeŁo znowu Polskę Niemcom sprzedają! (szkic) | Dziadek | 76 | wykrzykujący, zacietrzewiony | 48 |
| `rozmowa.50.02` | Dzień dobry. (szkic) | Student | 22 | spokojny, ironiczny | 12 |
| `rozmowa.50.03` | Jaki dobry?! Sprzedali! Wszystko sprzedali! (szkic) | Dziadek | 76 | wykrzykujący, zacietrzewiony | 43 |
| `rozmowa.50.04` | Panie, ciszej, ludzie idą. (szkic) | Pani z siatką | 60 | zmęczony, trzeźwy | 26 |
| `rozmowa.50.05` | A niech idą! Do Berlina niech idą! (szkic) | Dziadek | 76 | wykrzykujący, zacietrzewiony | 34 |
| `rozmowa.50.06` | A za ile poszła? (szkic) | Student | 22 | spokojny, ironiczny | 16 |
| `rozmowa.50.07` | Kto? (szkic) | Dziadek | 76 | wykrzykujący, zacietrzewiony | 4 |
| `rozmowa.50.08` | No, Polska. (szkic) | Student | 22 | spokojny, ironiczny | 11 |
| `rozmowa.50.09` | Za bezcen, gówniarzu! (szkic) | Dziadek | 76 | wykrzykujący, zacietrzewiony | 21 |
| `rozmowa.50.09.czysta` | Za bezcen, smarkaczu! (szkic) | Dziadek | 76 | wykrzykujący, zacietrzewiony | 21 |
| `rozmowa.50.10` | A PiSk to niby święci? (szkic) | Pani z siatką | 60 | zmęczony, trzeźwy | 22 |
| `rozmowa.50.11` | PiSk przynajmniej kradł po polsku! (szkic) | Dziadek | 76 | wykrzykujący, zacietrzewiony | 34 |
| `rozmowa.50.12` | Proszę pana, a ta reklamówka to nie z niemieckiego marketu? (szkic) | Student | 22 | spokojny, ironiczny | 59 |
| `rozmowa.50.13` | …Promocja była. Na masło. (szkic)<br>czytaj: Promocja była. Na masło. | Dziadek | 76 | wykrzykujący, zacietrzewiony | 24 |
| `rozmowa.50.14` | Po ile? (szkic) | Pani z siatką | 60 | zmęczony, trzeźwy | 7 |
| `rozmowa.50.15` | Trzy dziewięćdziesiąt dziewięć. (szkic) | Dziadek | 76 | wykrzykujący, zacietrzewiony | 31 |
| `rozmowa.50.16` | O kurwa. Gdzie?! (szkic) | Pani z siatką | 60 | zmęczony, trzeźwy | 16 |
| `rozmowa.50.16.czysta` | O matko. Gdzie?! (szkic) | Pani z siatką | 60 | zmęczony, trzeźwy | 16 |
| `rozmowa.51.01` | Drzagowski musi wygrać. Musi i koniec. (szkic) | Martyna | 45 | przejęty | 38 |
| `rozmowa.51.02` | Który raz już musi? (szkic) | Leszek | 52 | suchy | 19 |
| `rozmowa.51.03` | No, znowu. (szkic) | Martyna | 45 | przejęty | 10 |
| `rozmowa.51.04` | Przecież on już jest prezydentem. (szkic) | Grażyna | 50 | kpiący | 33 |
| `rozmowa.51.05` | Warszawy! A ma być Polski! (szkic) | Martyna | 45 | przejęty | 26 |
| `rozmowa.51.06` | Ostatnio też wygrał. Na dwie godziny. (szkic) | Leszek | 52 | suchy | 37 |
| `rozmowa.51.07` | Nie przypominaj mi. Ja już, kurwa, szampana otworzyłam. (szkic) | Martyna | 45 | przejęty | 55 |
| `rozmowa.51.07.czysta` | Nie przypominaj mi. Ja już szampana otworzyłam. (szkic) | Martyna | 45 | przejęty | 47 |
| `rozmowa.51.08` | I co z nim zrobiłaś? (szkic) | Grażyna | 50 | kpiący | 20 |
| `rozmowa.51.09` | Wypiłam. Pół ze szczęścia, pół z rozpaczy. (szkic) | Martyna | 45 | przejęty | 42 |
| `rozmowa.51.10` | A mój szwagier odwrotnie. O dziewiątej płakał, a w nocy tańczył na stole. (szkic) | Leszek | 52 | suchy | 73 |
| `rozmowa.51.11` | I jak wy razem święta robicie? (szkic) | Grażyna | 50 | kpiący | 30 |
| `rozmowa.51.12` | Osobno. (szkic) | Leszek | 52 | suchy | 7 |
| `rozmowa.51.13` | Teraz wygra. Do trzech razy sztuka. (szkic) | Martyna | 45 | przejęty | 35 |
| `rozmowa.51.14` | Ja na niego zagłosuję, jak ten autobus przyjedzie o czasie. (szkic) | Grażyna | 50 | kpiący | 59 |
| `rozmowa.51.15` | No to chłop ma przejebane. (szkic) | Leszek | 52 | suchy | 26 |
| `rozmowa.51.15.czysta` | No to chłop ma przechlapane. (szkic) | Leszek | 52 | suchy | 28 |
| `rozmowa.52.01` | Zasady są takie. Nie gadamy o polityce, o księdzu i o tym, czemu nie mam dzieci. (szkic) | Ewa | 34 | zorganizowany | 80 |
| `rozmowa.52.02` | To o czym, kurwa? (szkic) | Piotrek | 30 | zrezygnowany | 17 |
| `rozmowa.52.02.czysta` | To o czym niby? (szkic) | Piotrek | 30 | zrezygnowany | 15 |
| `rozmowa.52.03` | O karpiu. (szkic) | Ewa | 34 | zorganizowany | 9 |
| `rozmowa.52.04` | O karpia pokłóciliśmy się rok temu. (szkic) | Piotrek | 30 | zrezygnowany | 35 |
| `rozmowa.52.05` | Bo go wypuściłeś do Wisły! (szkic) | Ewa | 34 | zorganizowany | 26 |
| `rozmowa.52.06` | Patrzył na mnie! (szkic) | Piotrek | 30 | zrezygnowany | 16 |
| `rozmowa.52.07` | Dobra. Wujek Zenek zaczyna o PeŁo, a ty mówisz: „podaj barszcz”. (szkic) | Ewa | 34 | zorganizowany | 64 |
| `rozmowa.52.08` | A jak ciocia zacznie o PiSku? (szkic) | Piotrek | 30 | zrezygnowany | 29 |
| `rozmowa.52.09` | „Podaj uszka.” (szkic) | Ewa | 34 | zorganizowany | 14 |
| `rozmowa.52.10` | A jak zaczną oboje naraz? (szkic) | Piotrek | 30 | zrezygnowany | 25 |
| `rozmowa.52.11` | To wychodzimy na pasterkę. (szkic) | Ewa | 34 | zorganizowany | 26 |
| `rozmowa.52.12` | O osiemnastej? (szkic) | Piotrek | 30 | zrezygnowany | 14 |
| `rozmowa.52.13` | Będziemy pierwsi. (szkic) | Ewa | 34 | zorganizowany | 17 |
| `rozmowa.52.14` | A jak zapytają, czy ja dalej z Kamilem? (szkic) | Piotrek | 30 | zrezygnowany | 39 |
| `rozmowa.52.15` | To mówisz, że tak. I niech się udławią. (szkic) | Ewa | 34 | zorganizowany | 39 |
| `rozmowa.52.16` | Babcia wczoraj dzwoniła. Pytała, czy Kamil lubi makowiec. (szkic) | Piotrek | 30 | zrezygnowany | 57 |
| `rozmowa.52.17` | Serio? …Kurwa, zaraz się popłaczę. (szkic) | Ewa | 34 | zorganizowany | 34 |
| `rozmowa.52.17.czysta` | Serio? …Kurde, zaraz się popłaczę. (szkic) | Ewa | 34 | zorganizowany | 34 |
| `rozmowa.53.01` | Jak jedziesz, baranie?! (szkic) | Kierowca | 48 | wściekły | 23 |
| `rozmowa.53.02` | Ścieżką jadę! To jest ścieżka! (szkic) | Rowerzysta | 33 | oburzony | 30 |
| `rozmowa.53.03` | A to jest mój skręt! (szkic) | Kierowca | 48 | wściekły | 20 |
| `rozmowa.53.04` | Twój? Kupiłeś go?! (szkic) | Rowerzysta | 33 | oburzony | 18 |
| `rozmowa.53.05` | Panowie, ja mam zielone. (szkic) | Piesza | 40 | stanowczy | 24 |
| `rozmowa.53.06` | Chwila, kurwa! (szkic) | Kierowca | 48 | wściekły | 14 |
| `rozmowa.53.06.czysta` | Chwila, no! (szkic) | Kierowca | 48 | wściekły | 11 |
| `rozmowa.53.07` | Jaka chwila? Zielone mam! (szkic) | Piesza | 40 | stanowczy | 25 |
| `rozmowa.53.08` | Bo oni jeżdżą jak święte krowy! (szkic) | Kierowca | 48 | wściekły | 31 |
| `rozmowa.53.09` | A ty stoisz na pasach, geniuszu! (szkic) | Rowerzysta | 33 | oburzony | 32 |
| `rozmowa.53.10` | Sorry, sorry, sorry, przepraszam! (szkic) | Chłopak na hulajnodze | 17 | zdyszany | 33 |
| `rozmowa.53.11` | …Widziałeś to? (szkic)<br>czytaj: Widziałeś to? | Kierowca | 48 | wściekły | 13 |
| `rozmowa.53.12` | Widziałem. We dwóch na jednej. Z pizzą. (szkic) | Rowerzysta | 33 | oburzony | 39 |
| `rozmowa.53.13` | Ja pierdolę, co za debile. (szkic) | Kierowca | 48 | wściekły | 26 |
| `rozmowa.53.13.czysta` | No nie wierzę, co za debile. (szkic) | Kierowca | 48 | wściekły | 28 |
| `rozmowa.53.14` | No debile. (szkic) | Rowerzysta | 33 | oburzony | 10 |
| `rozmowa.53.15` | Dobra, jedź pan. (szkic) | Kierowca | 48 | wściekły | 16 |
| `rozmowa.53.16` | Nie, nie, pan pierwszy. (szkic) | Rowerzysta | 33 | oburzony | 23 |
| `rozmowa.53.17` | Ja, kurwa, idę pierwsza! (szkic) | Piesza | 40 | stanowczy | 24 |
| `rozmowa.53.17.czysta` | Ja idę pierwsza! (szkic) | Piesza | 40 | stanowczy | 16 |
| `rozmowa.54.01` | Ja to jestem warszawiak. Z dziada pradziada. (szkic) | Krystian | 31 | dumny | 44 |
| `rozmowa.54.02` | Krystian, ty jesteś z Radomia. (szkic) | Aneta | 30 | kpiący | 30 |
| `rozmowa.54.03` | Dziadek był z Warszawy! (szkic) | Krystian | 31 | dumny | 23 |
| `rozmowa.54.04` | Dziadek był w Warszawie. Raz. W wojsku. (szkic) | Aneta | 30 | kpiący | 39 |
| `rozmowa.54.05` | A ty skąd, Aneta? (szkic) | Olek | 31 | spokojny | 17 |
| `rozmowa.54.06` | Siedlce. I się, kurwa, nie wstydzę. (szkic) | Aneta | 30 | kpiący | 35 |
| `rozmowa.54.06.czysta` | Siedlce. I się nie wstydzę. (szkic) | Aneta | 30 | kpiący | 27 |
| `rozmowa.54.07` | A ja z Ursynowa. (szkic) | Olek | 31 | spokojny | 16 |
| `rozmowa.54.08` | Ursynów się nie liczy, tam pola były. (szkic) | Krystian | 31 | dumny | 37 |
| `rozmowa.54.09` | Stary, ja mam trzy minuty do metra. (szkic) | Olek | 31 | spokojny | 35 |
| `rozmowa.54.10` | Co niedzielę wraca z torbą słoików i mówi „u nas na Mokotowie”. (szkic) | Aneta | 30 | kpiący | 63 |
| `rozmowa.54.11` | Bo mieszkam na Mokotowie! (szkic) | Krystian | 31 | dumny | 25 |
| `rozmowa.54.12` | W pokoju bez okna. Z trzema informatykami. (szkic) | Aneta | 30 | kpiący | 42 |
| `rozmowa.54.13` | A co dziś przywiozłeś? (szkic) | Olek | 31 | spokojny | 22 |
| `rozmowa.54.14` | …Gołąbki. Od mamy. (szkic)<br>czytaj: Gołąbki. Od mamy. | Krystian | 31 | dumny | 17 |
| `rozmowa.54.15` | To przestań pierdolić i dawaj gołąbki. (szkic) | Olek | 31 | spokojny | 38 |
| `rozmowa.54.15.czysta` | To przestań chrzanić i dawaj gołąbki. (szkic) | Olek | 31 | spokojny | 37 |
| `rozmowa.55.01` | Kierowniku, nie będę ściemniał. Na piwo zbieram. (szkic) | Waldek | 57 | szczery, pogodny | 48 |
| `rozmowa.55.02` | Szanuję. Ale nie mam gotówki. (szkic) | Łukasz | 33 | niepewny | 29 |
| `rozmowa.55.03` | Przelew na telefon przyjmuję. (szkic) | Waldek | 57 | szczery, pogodny | 29 |
| `rozmowa.55.04` | Serio? (szkic) | Łukasz | 33 | niepewny | 6 |
| `rozmowa.55.05` | Panie, dwudziesty pierwszy wiek! Nikt już, kurwa, drobnych nie nosi. Trzeba się dostosować. (szkic) | Waldek | 57 | szczery, pogodny | 91 |
| `rozmowa.55.05.czysta` | Panie, dwudziesty pierwszy wiek! Nikt już drobnych nie nosi. Trzeba się dostosować. (szkic) | Waldek | 57 | szczery, pogodny | 83 |
| `rozmowa.55.06` | A może panu bułkę kupię? (szkic) | Magda | 31 | życzliwy | 24 |
| `rozmowa.55.07` | Pani, ja dziś trzy bułki dostałem. Chce pani jedną? (szkic) | Waldek | 57 | szczery, pogodny | 51 |
| `rozmowa.55.08` | …A z czym? (szkic)<br>czytaj: A z czym? | Magda | 31 | życzliwy | 9 |
| `rozmowa.55.09` | Z serem. I jedna z tym, no, z hummusem. Tego nie ruszam. (szkic) | Waldek | 57 | szczery, pogodny | 56 |
| `rozmowa.55.10` | Tę z hummusem bym wzięła. (szkic) | Magda | 31 | życzliwy | 25 |
| `rozmowa.55.11` | Magda, ty właśnie bierzesz jedzenie od bezdomnego. (szkic) | Łukasz | 33 | niepewny | 50 |
| `rozmowa.55.12` | Jakiego, kurwa, bezdomnego? Ja na Pradze mieszkam! (szkic) | Waldek | 57 | szczery, pogodny | 50 |
| `rozmowa.55.12.czysta` | Jakiego bezdomnego? Ja na Pradze mieszkam! (szkic) | Waldek | 57 | szczery, pogodny | 42 |
| `rozmowa.55.13` | To czemu pan zbiera? (szkic) | Łukasz | 33 | niepewny | 20 |
| `rozmowa.55.14` | Bo mi żona na piwo nie daje! (szkic) | Waldek | 57 | szczery, pogodny | 28 |
| `rozmowa.56.01` | Nie odwracaj się. Norbert stoi przy bankomacie. (szkic) | Patrycja | 26 | szeptany, podekscytowany | 47 |
| `rozmowa.56.02` | Gdzie? (szkic) | Sandra | 26 | spanikowany, udający spokój | 6 |
| `rozmowa.56.03` | Mówiłam, nie odwracaj się, kurwa! (szkic) | Patrycja | 26 | szeptany, podekscytowany | 33 |
| `rozmowa.56.03.czysta` | Mówiłam, nie odwracaj się! (szkic) | Patrycja | 26 | szeptany, podekscytowany | 26 |
| `rozmowa.56.04` | Z kim jest? (szkic) | Sandra | 26 | spanikowany, udający spokój | 11 |
| `rozmowa.56.05` | Z jakąś w beżowym płaszczu. (szkic) | Patrycja | 26 | szeptany, podekscytowany | 27 |
| `rozmowa.56.06` | Ładna? (szkic) | Sandra | 26 | spanikowany, udający spokój | 6 |
| `rozmowa.56.07` | …Nie. (szkic)<br>czytaj: Nie. | Patrycja | 26 | szeptany, podekscytowany | 4 |
| `rozmowa.56.08` | Pati. (szkic) | Sandra | 26 | spanikowany, udający spokój | 5 |
| `rozmowa.56.09` | No ładna, no. Przykro mi. (szkic) | Patrycja | 26 | szeptany, podekscytowany | 25 |
| `rozmowa.56.10` | Czekaj. On ma moją czapkę. On ma, kurwa, moją czapkę! (szkic) | Sandra | 26 | spanikowany, udający spokój | 53 |
| `rozmowa.56.10.czysta` | Czekaj. On ma moją czapkę. On ma moją czapkę! (szkic) | Sandra | 26 | spanikowany, udający spokój | 45 |
| `rozmowa.56.11` | Mam iść i mu ją zdjąć? (szkic) | Patrycja | 26 | szeptany, podekscytowany | 22 |
| `rozmowa.56.12` | Nie. Jestem ponad to. (szkic) | Sandra | 26 | spanikowany, udający spokój | 21 |
| `rozmowa.56.13` | Idzie tu. (szkic) | Patrycja | 26 | szeptany, podekscytowany | 9 |
| `rozmowa.56.14` | O Boże. Jak wyglądam? (szkic) | Sandra | 26 | spanikowany, udający spokój | 21 |
| `rozmowa.56.15` | Masz sos na brodzie. Od Lessiego. (szkic) | Patrycja | 26 | szeptany, podekscytowany | 33 |
| `rozmowa.56.16` | No i chuj. …Norbert! Hej! Jak miło! Oddawaj czapkę. (szkic) | Sandra | 26 | spanikowany, udający spokój | 51 |
| `rozmowa.56.16.czysta` | No i trudno. …Norbert! Hej! Jak miło! Oddawaj czapkę. (szkic) | Sandra | 26 | spanikowany, udający spokój | 53 |

Razem: 635 plików, 21 768 znaków.

### Reakcje na upadek deskorolkarza

| Plik | Tekst | Mówca | Wiek | Ton | Znaki |
|---|---|---|---:|---|---:|
| `reakcja.gleba.a` | No i po co było ci to? Taki młody, a taki głupi. (szkic) | Starsza pani | 60–99 | karcący, z troską | 48 |
| `reakcja.gleba.9` | Jezus Maria! Nic ci nie jest? (szkic) | Kobieta | 15–59 | żywy, rozbawiony | 29 |
| `reakcja.gleba.10` | Kask, człowieku! Kask! (szkic) | Kobieta | 15–59 | żywy, rozbawiony | 22 |
| `reakcja.gleba.11` | Dawaj, wstawaj, prawie to miałeś! (szkic) | Kobieta | 15–59 | żywy, rozbawiony | 33 |
| `reakcja.gleba.12` | Widzisz, Antek? I dlatego nie dostaniesz deski. (szkic) | Kobieta | 15–59 | żywy, rozbawiony | 47 |
| `reakcja.gleba.13` | Uuu. To będzie siniak na pół dupy. (szkic) | Kobieta | 15–59 | żywy, rozbawiony | 34 |
| `reakcja.gleba.13.czysta` | Uuu. To będzie siniak na pół tyłka. (szkic) | Kobieta | 15–59 | żywy, rozbawiony | 35 |
| `reakcja.gleba.14` | Mój były też tak jeździł. Też debil. (szkic) | Kobieta | 15–59 | żywy, rozbawiony | 36 |
| `reakcja.gleba.15` | Krew ci leci. Nie no, tu, na łokciu. Masz chusteczkę. (szkic) | Kobieta | 15–59 | żywy, rozbawiony | 53 |
| `reakcja.gleba.16` | Przepraszam, ja się nie śmieję… Dobra, śmieję się. (szkic) | Kobieta | 15–59 | żywy, rozbawiony | 50 |
| `reakcja.gleba.b` | Jooo, dobre! (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 12 |
| `reakcja.gleba.c` | Widziałeś to?! (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 14 |
| `reakcja.gleba.1` | O kurwa. Aż mnie zabolało. (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 26 |
| `reakcja.gleba.1.czysta` | O kurde. Aż mnie zabolało. (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 26 |
| `reakcja.gleba.2` | Chodnik jeden, ty zero. (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 23 |
| `reakcja.gleba.3` | Stary, wstawaj, nikt nie widział. (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 33 |
| `reakcja.gleba.4` | Ja pierdolę, ale wyjebał! (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 25 |
| `reakcja.gleba.4.czysta` | O matko, ale wyrżnął! (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 21 |
| `reakcja.gleba.5` | Ej, żyjesz? Deska cała? (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 23 |
| `reakcja.gleba.6` | I chuj, i cały misterny plan… (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 29 |
| `reakcja.gleba.6.czysta` | No i cały misterny plan… (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 24 |
| `reakcja.gleba.7` | No i dlatego ja jeżdżę tramwajem. (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 33 |
| `reakcja.gleba.8` | Czekaj, czekaj, jeszcze raz, bo nie nagrałem! (szkic) | Mężczyzna | 15–59 | głośny, rozbawiony | 45 |
| `reakcja.gleba.17` | Panie, ja w siedemdziesiątym ósmym z tych schodów na sankach, na bani. I nic! (szkic) | Starszy pan | 60–99 | gawędziarski | 77 |
| `reakcja.gleba.18` | Do wesela się zagoi. A jak nie, to chuj, i tak się pan rozwiedzie. (szkic) | Starszy pan | 60–99 | gawędziarski | 66 |
| `reakcja.gleba.18.czysta` | Do wesela się zagoi. A jak nie, to trudno, i tak się pan rozwiedzie. (szkic) | Starszy pan | 60–99 | gawędziarski | 68 |

Razem: 26 plików, 932 znaków.

### Suma znaków

| Część | Pliki | Znaki |
|---|---:|---:|
| Metro | 10 | 678 |
| Dworzec | 144 | 3523 |
| Tramwaje i autobusy | 96 | 2356 |
| Rozmowy i reakcje zatwierdzone | 0 | 0 |
| Rozmowy i reakcje, szkice | 661 | 22 700 |
| **Razem** | **911** | **29 257** |

<!-- spis: koniec -->
