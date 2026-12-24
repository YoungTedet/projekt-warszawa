# Grafiki reklamowe w grze

**Zdjęcia i ilustracje na reklamach powstały w AI** (generator obrazów w Kie.ai) 24.12.2026. Nie przedstawiają prawdziwych osób ani wydarzeń. Napisy, układ i proste rysunki (Rotunda, Dworzec, mozaika dachu, plansza telewizyjna) składa kod HTML, więc polskie znaki są poprawne. Marki, ceny, sklepy, terminy imprez i oferty są zmyślone; prawdziwe są tylko historie Warszawy z tabeli niżej.

- Modele w Kie.ai: `gpt-image-2-5-sunburst-text-to-image` (arkusze, 10 kredytów za 2K, 16 za 4K) i od 24.12.2026 `nano-banana-3` (pojedyncze zdjęcia bez napisów: 4 kredyty za 1K, 6 za 2K). 1 kredyt = 0,005 USD.
- Koszt razem według `robocze/grafiki/dziennik.jsonl`: **916 kredytów = 4,58 USD** (169 prób, 2 nieudane i nieobciążone). Z tego `nano-banana-3`: 140 prób, 634 kredytów. Suma zgadza się ze spadkiem salda na koncie.
- Do generatora nie trafiają cudze grafiki ani zdjęcia, a w poleceniach nie ma prawdziwych marek.
- W obu atlasach jest 345 obrazów. Napisy i znaki sklepów zawsze składa kod; nowe reklamy (`najnowsze.py`) biorą znak sieci wprost z szyldu (`szyld()`).

## Pliki

| Plik | Co to jest |
|---|---|
| `public/img/grafiki-y.webp` | jasność, 4096 × 8192 (4,0 MB) |
| `public/img/grafiki-c.webp` | barwa, 2048 × 8192, Cb w górnej połowie, Cr w dolnej (0,6 MB) |
| `public/img/towary-y.webp`, `towary-c.webp` | drugi atlas: towary i sylwetki w witrynach, 4096 × 2048; wczytuje się po pierwszym, do tego czasu wnętrza są ciemne |
| `src/data/grafiki.js` | **wynik generatora**: spis pól, dobór do branży, przypięcia. Nie edytuj ręcznie |
| `src/data/domy-centrum.js` | najemcy, plansze i szyldy Domów Centrum |
| `src/world/grafiki.js` | wczytanie, shader i narzędzia (`fotoUv`, `fotoFit`, `fotoCrop`, `fotoPatch`, `FotoBuilder`) |
| `scripts/grafiki/reklamy.py`, `nowe.py`, `uklady.py`, `sklepy.py`, `parodie.py`, `najnowsze.py` | układy reklam w HTML; `baza.py` to wspólne narzędzia, `sklepy.py` parodie marek ze znakami |
| `scripts/grafiki/skladaj.mjs` | zamienia układy na PNG (Chrome z CDP) |
| `scripts/grafiki/spis.json`, `grafiki-dane.js`, `atlas.py` | co wchodzi do atlasu, szablon danych i budowanie |
| `scripts/grafiki/nazwy.mjs` | sprawdza, czy każda nazwa ma pole w atlasie |

Surowe zdjęcia i wycinki leżą poza gitem w `robocze/grafiki/raw` i `ciecie` (inny katalog podaje zmienna `GRAFIKI`). Bez nich atlasu nie da się przebudować od zera.

Zmiana reklamy: popraw układ, `python3 scripts/grafiki/sklepy.py`, `node scripts/grafiki/skladaj.mjs sklepy nazwa_pola`, `python3 scripts/grafiki/atlas.py`, `node scripts/grafiki/nazwy.mjs`, `npm run test:domy`.

## Gdzie są

| Grupa | Miejsce w grze |
|---|---|
| `PLAKATY` 2:3 | słupy ogłoszeniowe, wiaty, gabloty i kolumny w przejściu podziemnym, ekrany nad schodami metra, filary w hali Dworca Centralnego |
| `BRANZE` 2:3 | witryny i szyldy lokali według branży, lokale w przejściu i na Dworcu; `wi_*` tylko w witrynach własnej sieci (`MARKI`) |
| `KARTKI` | kartki na drzwiach lokali |
| `SZEROKIE` 2,1:1 | wolnostojące tablice, ściany przejścia, tablice na peronach i nad torami metra, antresola Dworca, Złote Tarasy, dach w Al. Jerozolimskich |
| `bn_*`, `bz_*` (w trzech grupach) | parodie sieci na słupach i wiatach (2:3), na ścianach przejść i torów metra (szerokie), na ekranach w przejściu (3:2); przypięcia pod ziemią: `DOL` |
| `EKRANY` 3:2 | ekrany w przejściu, zmiana co 8 s; wszystkie zmieniają się prawie naraz, więc sąsiednie nie pokazują tego samego |
| `WIELKIE` | siatki reklamowe na ścianach domów (`SIATKI`, `decor/siatki.js`); wcześniej wisiały na Domach Centrum |
| `LESSI` 4:1 | szyld, menu, kwadraty i pasy budki Kebab Lessi; wycinki wskazuje `part()` w `decor/lessi.js` |
| `DOMOWE` | plansze najemców na Domach Centrum |
| `TOWARY` 3:2 | ściany z towarem we wnętrzach lokali na ulicy i w przejściach; `towarOf()` dobiera je z nazwy lokalu |
| `SYLWETKI` | sprzedawcy, klienci i manekiny we wnętrzach; zielone tło wycina shader |
| `ZNAKI` 4:1 | znaki sieci na szyldach (`ZNAK` w `domy-centrum.js`) |
| `BANERY` 2:5 | banery między kolumnami Pałacu Kultury |
| `SCIANY` | ściany szczytowe (`rocznik`, `kaczka`) i mural (`bociany`) |

Plakat `kino` („Kino było tutaj") jest prawdziwy tylko przy Złotej, więc `TYLKO_TU` nie pozwala mu zawisnąć dalej niż 140 m od miejsca dawnego Relaksu. Pod ziemią `hang` liczy odległości osobno (z + 10 000).

## Parodie marek

Zasada (wskazówki Tadeusza z 24.12.2026): nazwa jest bliska brzmieniu oryginału, najlepiej przez odwrócenie sensu albo prostą zamianę w tym samym języku. Znak, krój i hasło są własne, z żartem; nie kopiujemy logo, haseł, maskotek ani kampanii. Ta sama marka ma wszędzie tę samą nazwę i znak. Prawdziwe nazwy występują tylko w dokumentach i we wzorcach wyszukiwania w `shops.js`.

Z plakatów i witryn sieci bierzemy ogólne reguły: jeden produkt na gładkim tle, duży znak, jedno krótkie hasło, cena w polu.

| Prawdziwa marka | W grze | Żart w znaku | Gdzie wisi |
|---|---|---|---|
| CCC | ĆĆĆ | litery coraz cichsze, kreski to kapcie | Junior: szyld, witryna, plansza; elewacja Złotych Tarasów |
| eobuwie | ojobuwie | litery „o" patrzą na siebie | Junior: szyld, witryna, ekran |
| Worldbox | WÓRBOX | połowa w worku | Junior: szyld, witryna, plansza |
| Luca | Lukier | pączek z polewą | Junior i Sawa: szyld, witryna |
| Uniqlo | UNIKŁO | nazwa znika | Junior: szyld, witryna, plansza |
| Mango | MANKO | „o" to moneta, która się potoczyła | Junior: szyld, witryna, plansza; elewacja Złotych Tarasów |
| Flying Tiger | Swimming Elephant | słoń płynie, trąba jest rurką | Sawa, Złote Tarasy, al. Jana Pawła II: szyld, witryna |
| Rituals | Rutyna | kropla zamiast kropki | Sawa: szyld, witryna, plansza; elewacja Złotych Tarasów |
| HalfPrice | FullPrice | procent z pełnymi kółkami | Sawa: szyld, witryna, plansza |
| adidas | adi | reszta nazwy odcięta nożyczkami | Sawa: szyld, witryna, plansza |
| TK Maxx | TK Loww | litery schodzą w dół | Wars: szyld, witryna, dwie plansze, łącznik |
| Boardriders | Bobrajders | ogon bobra jako deska | Wars: szyld, witryna, plansza, nadbudowa |
| Popeyes | Popasy | grube litery z panierki | Wars: szyld, witryna, plansza, nadbudowa |
| Żabka | Ropucha | oczy w literach | Wars i 30 sklepów w mieście: szyld, witryna, plansza, siatka przy Złotej; elewacja Złotych Tarasów |
| Paytion | Kantor Pajton | wąż | pasaż: szyld, witryna |
| Kołacz na Okrągło | Kołacz na Kwadrat | kwadratowy ślimak | pasaż: szyld, witryna |
| Coca-Cola | Boba Bola | kulki tapioki zamiast kropki | plakaty w całym mieście (słupy, wiaty, metro, przejście, Dworzec); wysoki ekran na Złotych Tarasach |
| T-Mobile | T-Meble | telefon na kanapie | jw., salon przy Złotej: szyld, witryna |
| Apple | Ogryzek | ogryzek jako luksusowy gadżet | jw., ekran na Złotych Tarasach |
| H&M | Hmm… | wahanie zamiast mody | jw., jeden sklep: szyld, witryna; elewacja Złotych Tarasów |
| Zara | ZARAZ | kolekcja, na którą się czeka | jw.; elewacja Złotych Tarasów |
| IKEA | IKRA | ziarenka ikry po nazwie | jw., furgonetka |
| LOT | ODLOT | lot z parasolem | jw. |
| Glovo | Głodo | zupa w plecaku | jw. |
| mBank | mBanan | banan zamiast telefonu | jw., 2 oddziały: szyld, witryna |
| Red Bull | Red Calf | jeszcze nie wół | jw. |
| Netflix | NIEFLIX | ogląda tylko pies | jw. |
| Wedel | Wróbel | ćwierć tabliczki | jw., duży ekran na rotundzie Złotych Tarasów |
| Lussi Kebab & Bar | Kebab Lessi | „less” znaczy mniej: „Kebab i nic więcej”; obok nazwy mały rożen | cała budka przy al. Jerozolimskich |
| InPost | OutPost | paczka odlatuje | jw., furgonetka |
| Orange | grapefruit | kwadratowy owoc | jw., salon przy Marszałkowskiej i kiosk w przejściu: szyld, witryna |
| Decathlon | Dekatlenek | wszystkie sporty naraz | jw. |
| Starbucks | Starbąk | trzmiel na kubku | plakaty, 4 kawiarnie: szyld, witryna |
| McDonald's | MakDonica | frytki w doniczce | plakaty, 2 lokale i Dworzec: szyld, witryna |
| Rossmann | Rozmaz | rozmazany tusz | plakaty, 6 drogerii, Dworzec i kiosk w przejściu: szyld, witryna; elewacja Złotych Tarasów |
| Biedronka | Bożenka | kasjerka z kapustą | plakaty, sklep przy Chmielnej i Dworzec: szyld, witryna |
| Carrefour | Kalafour | kalafior na głowie | plakaty, 6 sklepów: szyld, witryna; elewacja Złotych Tarasów |
| Caffè Nero | Caffè Zero | zero to pusta filiżanka z góry | 6 kawiarni |
| Gorąco Polecam | Zimno Odradzam | śnieżynka | 6 piekarni, kiosk w przejściu |
| Costa | Cośtam | znak zapytania | 2 kawiarnie, plakat „Na metro czekaliśmy" |
| Relay | Delay | klapki tablicy odjazdów, +5 minut | 1 kiosk, kiosk w przejściu |
| Inmedio | Outmedio | strzałka na zewnątrz | gotowy znak, w danych nie ma teraz lokalu |
| DOZ | Apteka Doza | kapsułka | 2 apteki, Dworzec |
| Alior Bank | Aligator Bank | szczęki | 4 oddziały, napis na Dworcu |
| Poczta Polska | Poczta Wolska | koperta; od Woli | 2 placówki |
| Lotto | Motto | cudzysłów | gotowy znak, w danych nie ma teraz lokalu |
| Bank Millennium | Bank Minimum | minus | 2 oddziały |
| Pekao | Bank Kakao | kubek z parą | 3 oddziały |
| PKO | Bank OKO | litery O to oczy | szyld na dachu, reklama „Sto dukatów" |
| Subway | Upway | strzałka w górę | 1 lokal |
| Burger King | Burger Queen | bułka w koronie | 1 lokal |
| KFC | KFK | pisklę | 1 lokal |
| Pizza Hut | Pizza But | but z kawałka pizzy | 1 lokal |
| Blikle | Pączki Blisko | pączek | gotowy znak, w danych nie ma teraz lokalu |
| Empik | Epik | tom I | 1 księgarnia |
| Media Markt | Media Mrok | zgaszona żarówka | elewacja Złotych Tarasów |
| Reserved | REVERSED | koniec nazwy w lustrze | jw. |
| Van Graaf | Pan Graf | cylinder i monokl | jw. |
| Sephora | SFORA | łapa odbita szminką | jw. |
| Intersport | Interspać | drzemka zamiast treningu | jw. |
| Hard Rock Cafe | Soft Rock Cafe | poduszka | jw., także litery na dachu |
| Multikino | MINIKINO | „mini” drobnym drukiem | litery na dachu Złotych Tarasów |
| Allegro | adagio | tempo zamiast szybkiej dostawy: żółw z paczką | plakaty na słupach, wiatach i w przejściach |
| Play | Pauza | dwie kreski pauzy | jw. |
| Plus | Minus | minus | jw. |
| Prince Polo | Książę Golf | książę gra wafelkiem | jw. |
| Zalando | zwracando | strzałka zwrotu | jw. |
| Tymbark | Tymczasem | sok czeka na autobus | jw. |
| Bolt | nakrętka | nakrętka zamiast śruby | jw. |
| Ryanair | RANOAIR | odlot przed świtem | jw., hala Dworca |

Znaki najemców Złotych Tarasów wybrano z planu centrum (https://zlotetarasy.pl/plan-centrum, odczyt 24.12.2026); rozmieszczenie na ścianach jest zmyślone. Spis i miejsca: `NAMES` i `shop()` w `src/landmarks/decor/tarasy-szyldy.js`, znaki: grupa `TARASY` w `spis.json`. Narysowane kodem, bez kosztu.

Nazwy tych dwudziestu plakatów są wstępne; zmienia się je w `NAZWY` w `scripts/grafiki/parodie.py`.
Nazwy, kolory i wzorce sieci na szyldach są w `src/data/sieci.js` (potem `npm run data:build`), a znaki 4:1 w tym samym `parodie.py`. Zmiana nazwy z plakatu wymaga poprawki w obu plikach i w `MARKI` w `grafiki-dane.js`. Bez pary zostają żarty ogólne: Piekarnia Lubczyk (Lubaszka), Lombard Skarbiec.

## Historie i źródła

Sprawdzone 24.12.2026. Zdania, których nie dało się potwierdzić, usunięto (między innymi „co pół godziny" przy autobusach nocnych i cenę „pół grosza" za wodę).

| Reklama | Co jest prawdą | Źródło |
|---|---|---|
| `metro` | pierwsza uchwała o budowie 1925, otwarcie 7.04.1995 | pl.wikipedia: Metro w Warszawie |
| `kran`, `rocznik` | wodociąg ruszył 3.07.1886 | dzieje.pl; mpwik.com.pl |
| `slon` | kości słonicy leśnej, 115–132 tys. lat, znalezione na budowie metra Płocka | pl.wikipedia: Płocka (stacja metra) |
| `tram` | pierwszy tramwaj elektryczny 26.03.1908, pl. Krasińskich – pl. Unii Lubelskiej, 25 minut | pl.wikipedia: Tramwaje w Warszawie |
| `stereo` | Fotoplastikon, Al. Jerozolimskie 51, od 1905 r.; 24 stanowiska. Część źródeł podaje rok 1901 | https://www.1944.pl/en/article/the-photoplasticon,5272.html (1905); Wikipedia (1901); reklama mówi „ponad sto lat" |
| `kino` | kino Relax 24.10.1970 – 10.2006 | pl.wikipedia: Kino Relax |
| `neon` | pierwszy neon 1926, róg Marszałkowskiej i Al. Jerozolimskich; źródła różnią się co do reklamowanej firmy, więc jej nie podajemy | dzieje.pl; Culture Trip |
| `marszalek` | ulica nazwana od marszałka wielkiego koronnego Franciszka Bielińskiego, 1757 | en.wikipedia; Muzeum Warszawy |
| `marmury` | marmury z szwedzkiego łupu z 1656 r. wydobyte z Wisły | culture.pl; tvn24.pl; Przegląd Historyczny (Kowalski) |
| `cegla` | cegły na odbudowę wożono z Wrocławia i Szczecina | muzeumwarszawy.pl; wroclaw.pl |
| `palac`, `sokol`, `piwnicznykot`, `pokoje`, `bzegar` | 3288 pomieszczeń, koty na poziomie −2, tarcze zegara 6 m; gniazdo sokołów wysoko na wieży; źródła podają różne piętra (42., 43., 45.), więc reklama nie podaje żadnego | pl.wikipedia: PKiN; PAP; Super Express |
| `taras`, `btaras` | taras widokowy na 30. piętrze, 114 m | pkin.pl; PAP |
| `keret` | najwęższy dom w szczelinie: 92 cm w najwęższym i 152 cm w najszerszym miejscu | culture.pl; competitionline.com |
| `mleczny`, `okienko` | pierwszy bar mleczny: Stanisław Dłużewski, 1896, Nowy Świat | pl.wikipedia: Bar mleczny |
| `zielna` | centrala telefoniczna Cedergrena przy Zielnej, 1904 | pl.wikipedia: Ulica Zielna; telepolis.pl |
| `wieden` | Dworzec Wiedeński otwarty 14.06.1845 przy rogu Al. Jerozolimskich i Marszałkowskiej | pl.wikipedia |
| `dworzec`, `sdworzec` | Dworzec Centralny budowano 1100 dni, otwarcie 5.12.1975 | tvp.info |
| `szyby`, `sszyby` | 4780 szyb w dachu Złotych Tarasów | nbi.com.pl (Skanska), 2007 |
| `schody`, `eschody` | pierwsze ruchome schody: Trasa W-Z, 1949 | IPN; culture.pl; en.wikipedia |
| `rotunda` | Rotunda ukończona w 1966 r., umówione miejsce spotkań | en.wikipedia: PKO Rotunda; notesfrompoland.com; bankomania.pkobp.pl |
| `telewizja`, `etelewizja` | próbna emisja z Prudentialu 5.10.1938, odbiorników było niewiele (pięć, kilkanaście albo ok. 30 zależnie od źródła, więc reklama mówi „mało kto") | https://dzieje.pl/node/13564; https://www.parkiet.com/100-lat-gospodarki/art20472581-radary-z-warszawskiej-pragi |
| `wuzetka` | nazwa ciastka najpewniej od Trasy W-Z (są też inne teorie) | pl.wikipedia: Wuzetka |
| `kaczka` | legenda o złotej kaczce: sto dukatów do wydania w jeden dzień | pl.wikipedia: legenda |
| `szewc` | tradycja szewska Chmielnej, pracownia Kielmana od 1883 | Muzeum Warszawy |
| `karton` | bazar na placu Defilad w latach 90.; przymierzanie na kartonie to scena obyczajowa bez źródła, więc reklama nie podaje jej jako faktu | pl.wikipedia; rp.pl |
| `noca` | nocne linie z literą N spod Dworca Centralnego | https://transitapp.com/en/region/warszawa/ztm-warszawa/autobus-n14 i …/autobus-n16 |
| `plaza` | dwa przystanki metra M2: Świętokrzyska – Centrum Nauki Kopernik | en.wikipedia: List of Warsaw Metro stations (C11, C12, C13) |
| `syrena`, `bazyliszek`, `optyk` | legendy warszawskie, żart bez twierdzenia o faktach | nie dotyczy |

## Kebab Lessi

Budka stoi na obrysie OSM `w237839064`: `src/landmarks/lessi.js` (bryły, stoliki, ludzie) i `decor/lessi.js` (szyldy, wnętrze, światło, para). Układy: `scripts/grafiki/lessi.py`. Prawdziwą nazwę z OSM zamienia `INNA_NAZWA` w `src/data/sieci.js`.
Układ budki (ciemna attyka, kasetony na narożach, daszek, okno od Alej, lodówka obok) według zdjęcia obejrzanego jako wzór, nieużytego w grze: Wikimedia Commons, „Bar lussi i wschodni pawilon.jpg”, Panek, 11.04.2024, CC BY-SA 4.0. Ceny, hasła i znak są zmyślone, podobnie wnętrze, tył i wschodnia ściana.

## Przejścia podziemne i jasność nocą

Lokale w przejściach to lista `LOKALE` w `src/underground/druk.js`: 45 nazw na 81 lokali. Sieci biorą znak z atlasu (`ZNAK`), reszta to zmyślone kioski z napisem rysowanym kodem.
Nocą świecące szyldy, plakaty i ekrany na ulicy przechodzą przez `fotoCap()` w `src/world/grafiki.js`: jasność ma granicę wspólną dla wszystkich barw, więc czerwień nie różowieje.

## Wnętrza lokali

Wnętrze za szybą liczy shader `sInside` w `src/world/shopfront.js`; w przejściach używa go `src/underground/witryny.js`. Ściany, regały i lada biorą zdjęcie z grupy `TOWARY` (31 branż, pole 3,3 × 2,2 m, co drugie jest odbiciem), a ludzie i manekiny z grupy `SYLWETKI` (0–5 ludzie, 6–11 manekiny). Numer 31 oznacza brak zdjęcia i dawny rysunek z kodu. Shader mieści najwyżej 31 branż. Nowy lokal o nietypowej nazwie dopisz do `TOWAR` w `scripts/grafiki/grafiki-dane.js`, bo inaczej dostanie towar według rodzaju wnętrza.

Szyld w przejściu przy muzeum mieści się między filarami. Sprawdzone promieniami dla wszystkich 81 lokali z pięciu stron (0°, ±35°, ±55°): żaden filar ani sąsiedni szyld nie zasłania napisu. Jedyny wynik dodatni to okrągły słup stojący na środku skrzyżowania.

## Pola atlasu

- `PLAKATY` (61): `metro`, `kran`, `syreny`, `cegla`, `slon`, `marmury`, `palac`, `neon`, `marszalek`, `tram`, `stereo`, `kino`, `palma`, `syrena`, `bazyliszek`, `sodowa`, `mleczny`, `keret`, `kartki`, `henryk`, `rotunda`, `telewizja`, `dworzec`, `szyby`, `schody`, `taras`, `okienko`, `pa_boba`, `pa_tmeble`, `pa_ogryzek`, `pa_hmm`, `pa_zaraz`, `pa_ikra`, `pa_odlot`, `pa_glodo`, `pa_mbanan`, `pa_calf`, `pa_nieflix`, `pa_wrobel`, `pa_outpost`, `pa_grapefruit`, `pa_dekatlenek`, `pa_starbak`, `pa_makdonica`, `pa_rozmaz`, `pa_bozenka`, `pa_kalafour`, `bn_adi`, `bn_rutyna`, `bn_uniklo`, `bn_manko`, `bn_kapcie`, `bn_zimno`, `bz_adagio`, `bz_pauza`, `bz_ksiaze`, `bz_zwracando`, `bz_tymczasem`, `bz_nakretka`, `bz_ranoair`, `bz_minus`
- `BRANZE` (85): `moda`, `koszula`, `buty`, `szewc`, `optyk`, `kawa`, `chleb`, `pierscionek`, `apteka`, `krem`, `ksiazki`, `telefon`, `spadl`, `kwiaty`, `sport`, `rower`, `podroz`, `wlosy`, `lody`, `wuzetka`, `pyzy`, `fajrant`, `zegar`, `burger`, `pizza`, `warzywa`, `zegarek`, `mieszkanie`, `moda2`, `koszula2`, `buty2`, `optyk2`, `kawa2`, `chleb2`, `krem2`, `kwiaty2`, `wlosy2`, `gazetka`, `zegary`, `zloto`, `bank`, `winyle`, `kebab`, `pierogi`, `menu`, `wi_ccc`, `wi_ojo`, `wi_worbox`, `wi_lukier`, `wi_uniklo`, `wi_manko`, `wi_slon`, `wi_rutyna`, `wi_fullprice`, `wi_adi`, `wi_tkloww`, `wi_bobr`, `wi_popasy`, `wi_ropucha`, `wi_pajton`, `wi_kolacz`, `wi_starbak`, `wi_makdonica`, `wi_rozmaz`, `wi_bozenka`, `wi_kalafour`, `wi_mbanan`, `wi_tmeble`, `wi_grapefruit`, `wi_hmm`, `wi_zapiekanka`, `wi_zero`, `wi_costam`, `wi_doza`, `wi_poczta`, `wi_minimum`, `wi_kakao`, `wi_queen`, `wi_upway`, `wi_kfk`, `wi_but`, `wi_epik`, `wi_aligator`, `wi_delay`, `wi_zimno`
- `SZEROKIE` (30): `zielna`, `wieden`, `chmielna`, `sloik`, `korek`, `spij`, `noca`, `sdworzec`, `sszyby`, `ps_ogryzek`, `taxi`, `zwolnij`, `ps_wrobel`, `odwilz`, `bn_mrok`, `bn_interspac`, `bn_softrock`, `bn_minikino`, `bn_but`, `bn_upway`, `bn_aligator`, `bn_queen`, `bn_reversed`, `bn_delay`, `bz_boba`, `bz_nieflix`, `bz_ikra`, `bz_glodo`, `bz_odlot`, `bz_bozenka`
- `EKRANY` (24): `ekorek`, `epies`, `einfo`, `eogorki`, `equiz`, `edruzyna`, `eschody`, `etelewizja`, `esofa`, `ebasen`, `eciastko`, `efiolet`, `bn_graf`, `bn_sfora`, `bn_slon`, `bn_kfk`, `bn_epik`, `bn_tkloww`, `bn_fullprice`, `bn_motto`, `bz_starbak`, `bz_makdonica`, `bz_calf`, `bz_dekatlenek`
- `KARTKI` (14): `z1`, `z2`, `z3`, `z4`, `z5`, `z6`, `z7`, `z8`, `z9`, `z11`, `z13`, `z14`, `z15`, `z16`
- `BANERY` (6): `sokol`, `piwnicznykot`, `pokoje`, `btaras`, `bzegar`, `lalki`
- `WIELKIE` (12): `karton`, `sawa`, `plaza`, `pianino`, `wieje`, `wniesiemy`, `rodzina`, `tydzien`, `obronione`, `sezon`, `wladek`, `pogoda`
- `SCIANY` (3): `rocznik`, `kaczka`, `bociany`
- `LESSI` (4): `le_szyld`, `le_menu`, `le_kwadraty`, `le_pasy`
- `DOMOWE` (13): `dc_ccc`, `dc_worbox`, `dc_uniklo`, `dc_manko`, `dc_rutyna`, `dc_fullprice`, `dc_adi`, `dc_tkloww`, `dc_bobr`, `dc_popasy`, `dc_tkloww2`, `dc_ropucha2`, `dc_ojo`
- `ZNAKI` (44): `zn_ccc`, `zn_ojo`, `zn_worbox`, `zn_lukier`, `zn_uniklo`, `zn_manko`, `zn_slon`, `zn_rutyna`, `zn_fullprice`, `zn_adi`, `zn_tkloww`, `zn_bobr`, `zn_popasy`, `zn_ropucha`, `zn_pajton`, `zn_kolacz`, `zn_starbak`, `zn_makdonica`, `zn_rozmaz`, `zn_bozenka`, `zn_kalafour`, `zn_mbanan`, `zn_tmeble`, `zn_grapefruit`, `zn_hmm`, `zn_zaraz`, `zn_zero`, `zn_zimno`, `zn_delay`, `zn_outmedio`, `zn_costam`, `zn_doza`, `zn_aligator`, `zn_poczta`, `zn_motto`, `zn_minimum`, `zn_upway`, `zn_queen`, `zn_kakao`, `zn_oko`, `zn_blisko`, `zn_kfk`, `zn_but`, `zn_epik`

## Arkusze i polecenia

Polecenia przepisane z dziennika. Nie wszystkie obrazy z arkuszy trafiły do atlasu.

### plakaty1 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, print-ready street posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every poster is a perfect upright rectangle with a 2:3 aspect ratio, all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each poster is a different campaign by a different top Polish graphic designer, summer 2026: professional editorial typography, strong hierarchy, generous margins, real print design quality in the tradition of the Polish school of posters, not clip art. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no brands, no QR codes.

Row 1:
1. Open-air rooftop cinema. Photograph of adults in deckchairs on a city rooftop at dusk, a glowing blank screen, warm string lights, blue hour skyline. Text: "LETNIE KINO" large, "na dachu", "czerwiec – sierpień".
2. Jazz festival by the river. Bold flat cut-paper composition of a double bass and river waves in orange, cream and deep navy. Text: "JAZZ" very large, "nad Wisłą", "12–14 czerwca".
3. Theatre premiere. Painterly surreal image: a wooden puppet and a black cat sharing one shadow, dark red background. Text: "LALKA I KOT", "Teatr Pod Schodami", "premiera".
4. Photography exhibition. Black and white photograph of sunlight cutting across a brutalist concrete staircase, with one flat yellow block. Text: "ŚWIATŁO I BETON", "wystawa fotografii".

Row 2:
5. City running event. Dynamic photograph of adult runners from behind on a riverside boulevard at sunrise, motion blur, coral and teal. Text: "BIEG SYRENY", "10 km", "27 czerwca".
6. Electronic music night. Abstract neon gradient light trails forming a circle on black. Text: "NOC NEONÓW", "19 czerwca".
7. Public city campaign about trees. Aerial photograph of one huge green tree crown casting shade on a pale summer street with small figures resting in the shadow. Text: "WIĘCEJ CIENIA", "Sadzimy drzewa w mieście".
8. Tourism campaign. Photograph of a small white sailing yacht on a wide calm lake with reeds, golden morning light. Text: "MAZURY", "Złap wiatr".
```

### plakaty2 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, print-ready street posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each poster is a different campaign by a different top Polish graphic designer, summer 2026: professional editorial typography, strong hierarchy, generous margins, real print design quality in the tradition of the Polish school of posters, not clip art. All people are adults and are not anyone famous. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Classical music festival. Elegant photograph of a cellist's hands and bow, deep green background. Text: "MUZYKA W OGRODZIE", "festiwal letni", "3–26 lipca".
2. Shakespeare premiere, conceptual poster: a white paper crown casting the shadow of a skull on ochre paper. Text: "HAMLET", "Teatr Pod Sufitem".
3. Feature film, thriller: cinematic photograph of an empty night railway platform with a single lit window and a woman in a red coat seen from behind. Text: "CICHA STACJA", "w kinach od 19 czerwca".
4. Tourism campaign: photograph of high rocky mountain peaks above a sea of morning mist, one hiker small in the frame. Text: "TATRY", "Wyżej niż poniedziałek".
5. Public campaign about tap water: photograph of a clear glass of water splashing on a plain bright blue background. Text: "PIJ Z KRANU", "Dobra woda jest w domu".
6. Design exhibition: strict geometric composition of a red plywood chair on a pale grey background. Text: "KRZESŁO", "100 lat polskiego projektu", "wystawa".
7. Food market: top-down photograph of strawberries, new potatoes, dill, radishes and a loaf of bread on a linen cloth. Text: "KIERMASZ SMAKÓW", "w każdą sobotę".
8. Contemporary dance: photograph of two adult dancers in flowing sand-coloured costumes jumping against a plain terracotta wall. Text: "RUCH", "tydzień tańca", "8–14 czerwca".
```

### plakaty3 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, print-ready street posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each poster is a different campaign by a different top Polish graphic designer, summer 2026: professional editorial typography, strong hierarchy, generous margins, real print design quality in the tradition of the Polish school of posters, not clip art. All people are adults and are not anyone famous. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Rock concert: high-contrast duotone photograph (crimson and black) of a guitarist silhouette in stage light. Text: "NOCNA ZMIANA", "koncert", "20 czerwca".
2. Romantic comedy film: bright photograph of a man and a woman in their fifties leaning out of two neighbouring balconies with flower boxes, laughing. Text: "SĄSIEDZI", "komedia", "w kinach".
3. Opera in the open air: a red velvet curtain opening onto a starry night sky. Text: "OPERA POD GWIAZDAMI", "lipiec 2026".
4. Tourism: aerial photograph of a wide sandy Baltic beach with rows of wicker beach baskets and pale green sea. Text: "BAŁTYK", "Bliżej, niż myślisz".
5. City cycling campaign: photograph from the side of a smiling woman in a helmet riding a city bicycle along a tree-lined avenue, panning motion blur. Text: "DO PRACY ROWEREM", "czerwiec 2026".
6. Science museum: photograph of a huge soap bubble refracting rainbow colours on black. Text: "DLACZEGO?", "wystawa o ciekawości".
7. Book fair: colourful paper sculpture of birds flying out of an open book on a warm yellow background. Text: "KIERMASZ KSIĄŻKI", "11–14 czerwca".
8. Public campaign for quiet and rest in parks: a minimal photograph of an empty hammock between two birch trees. Text: "NIC NIE MUSISZ", "Parki miejskie zapraszają".
```

### branze1 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, shop-window posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a shop-window poster from a different professional advertising campaign, Poland, June 2026: high-end commercial photography with one clear hero subject, real natural materials and skin texture, clean composition, consistent soft warm summer daylight, colours of a premium print. All people are adults aged 25 to 60, ordinary models who are not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded, packaging is blank. Typography is minimal, modern and elegant. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes. Where no text is given, the picture has no lettering at all.

1. Women's fashion: a woman in a loose sage-green linen suit walking past a sunlit cream wall. Text: "LATO 2026", "nowa kolekcja".
2. Men's fashion: a man in his forties in a white linen shirt and navy trousers sitting on stone steps. No text.
3. Shoes: a pair of tan leather loafers and a pair of white leather sneakers on stacked terracotta blocks, hard summer shadow. Text: "W DROGĘ".
4. Optician: close portrait of a smiling woman around fifty with grey hair and thick tortoiseshell glasses, pale blue background. Text: "Widzisz różnicę?".
5. Coffee bar: iced latte in a tall glass with milk swirling, condensation, on a wooden bar in sunlight. Text: "Kawa na lodzie".
6. Bakery: rustic sourdough loaf cut open, flour in the air, dark wood. Text: "Prosto z pieca".
7. Jeweller: macro of an amber and gold ring on dark green velvet. No text.
8. Pharmacy: calm still life of blank amber glass bottles, chamomile flowers and a white mortar on a clean mint background. Text: "Zdrowego lata".
```

### branze2 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, shop-window posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a shop-window poster from a different professional advertising campaign, Poland, June 2026: high-end commercial photography with one clear hero subject, real natural materials and skin texture, clean composition, consistent soft warm summer daylight, colours of a premium print. All people are adults aged 25 to 60, ordinary models who are not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded, packaging is blank. Typography is minimal, modern and elegant. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes. Where no text is given, the picture has no lettering at all.

1. Cosmetics: blank glass serum bottle and cream jar on wet stone with water ripples and pink peony petals. Text: "Lekka pielęgnacja".
2. Bookshop: a stack of colourful blank-covered books on a windowsill with a cup of tea and evening sun. Text: "Czytaj powoli".
3. Electronics: a generic slim smartphone with a plain gradient screen and wireless headphones floating on a graphite background, precise studio light. Text: "Nowe w ofercie".
4. Florist: a lavish bouquet of peonies, cornflowers and daisies in the hands of a florist in a linen apron, face not visible. No text.
5. Sports shop: a woman runner mid-stride on a bridge at sunrise, dynamic low angle. Text: "RUSZ SIĘ".
6. Travel agency: aerial view of a turquoise rocky cove with one white boat. Text: "Morze czeka".
7. Hairdresser: portrait in profile of a woman with glossy copper bob haircut against a plain warm grey background. No text.
8. Ice cream parlour: a waffle cone with three scoops, strawberry, pistachio and cream, held up against a clear blue sky. Text: "Lody naturalne".
```

### branze3 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, shop-window posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a shop-window poster from a different professional advertising campaign, Poland, June 2026: high-end commercial photography with one clear hero subject, real natural materials and skin texture, clean composition, consistent soft warm summer daylight, colours of a premium print. All people are adults aged 25 to 60, ordinary models who are not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded, packaging is blank. Typography is minimal, modern and elegant. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes. Where no text is given, the picture has no lettering at all.

1. Bistro: top-down plate of seasonal Polish summer food, chilled beetroot soup with egg and dill beside new potatoes, on a dark table. Text: "Menu sezonowe".
2. Burger bar: a tall juicy burger with melting cheese on a dark background, dramatic light. Text: "Prosto z rusztu".
3. Pizzeria: a wood-fired margherita being lifted by the slice, stretching cheese, basil. No text.
4. Cocktail bar: an orange spritz in a wine glass with ice on a zinc bar, evening light bokeh. Text: "Dobry wieczór".
5. Greengrocer and delicatessen: wooden crates of strawberries, tomatoes, asparagus and peas in morning light. Text: "Świeże codziennie".
6. Watchmaker: macro of a classic unbranded wristwatch with a blank cream dial and leather strap. No text.
7. Bank: a relaxed couple in their thirties drinking coffee on moving boxes in a bright empty new flat. Text: "Na swoim".
8. Gift and home shop: ceramic vases, a linen lampshade and coloured glass on a shelf against a mustard wall. Text: "Ładne rzeczy".
```

### wielkie2 (1:1, 2K, 10 kredytów)

```text
A contact sheet of 4 separate, finished, large-format facade advertisements, laid out in a strict grid of 2 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a different large-format campaign for a department store facade in a Polish city, June 2026: high-end commercial photography, bold simple composition readable from 100 metres, one clear hero, plenty of calm space, consistent bright summer light. All people are adults aged 25 to 60, not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded. Large confident professional typography. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Optician: laughing man around sixty in round red glasses on a flat turquoise background. Text: "WYRAŹNIE LEPIEJ" and small "Optyk Soczewka".
2. Furniture and home: a single coral armchair and a tall green plant in a pale sunlit room. Text: "Usiądź" and small "Galeria Szuflada".
3. Jeweller: elegant close-up of a woman's neck and hand with a gold chain and amber pendant, wearing a black turtleneck, dark background. Text: "Bursztyn na nowo" and small "Jubiler Karat".
4. Sports: a cyclist seen from above on an empty red running track, long shadow, graphic composition. Text: "TWOJE TEMPO" and small "Sklep Impuls".
```

### szerokie (4:3, 2K, 10 kredytów)

```text
A contact sheet of 6 separate, finished, roadside billboard advertisements, laid out in a strict grid of 2 columns by 3 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a different large-format campaign for roadside billboards in a Polish city, June 2026: high-end commercial photography, bold simple composition readable from 100 metres, one clear hero, plenty of calm space, consistent bright summer light. All people are adults aged 25 to 60, not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded. Large confident professional typography. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Coffee: a row of four coffee cups seen from above on a warm terracotta background, strong shadows. Text: "Dzień dobry, Warszawo" and small "Cośtam".
2. Travel: an empty coastal road along a turquoise sea at golden hour. Text: "Urlop zaczyna się tutaj" and small "Biuro Podróży Mewa".
3. Bakery: a basket of golden rolls and poppy-seed bagels on a linen cloth, morning sunlight on the left, calm space on the right. Text: "Codziennie od szóstej" and small "Piekarnia Lubczyk".
4. Phone network repair and electronics: a smiling woman around thirty in a yellow raincoat talking on a generic phone against a flat violet background. Text: "Słychać Cię" and small "Telefony Impuls".
5. City campaign for public transport: a modern yellow and red low-floor tram with no markings in motion blur between green trees. Text: "Miasto jedzie razem".
6. Garden and flowers: a dense field of peonies and cornflowers in summer light. Text: "Kwitniemy" and small "Kwiaty Malwina".
```

### sciany (16:9, 4K, 16 kredytów)

```text
Four separate, finished artworks for the blind gable walls of city buildings, laid out side by side in one row on a flat pure magenta (#FF00FF) background, all exactly the same height (about 94% of the image height), seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with a magenta margin around the outside. No frames, no mockups, no buildings around them, no shadows.
Widths relative to height, from left to right: A is 0.47, B is 0.71, C is 0.25, D is 0.25.
All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.
A (tall advertisement): cinematic photograph of a small lit passenger ship on a wide river at night, a big moon, a glowing city skyline reflected in water, deep blue with orange light; calm sky in the upper half carries the typography. Text: "WISŁA PO ZMROKU", "rejsy do świtu", "czerwiec – wrzesień".
B (theatre advertisement): bold modern poster, a laughing white plaster comedy mask made of folded paper on a deep burgundy background, theatrical light. Text: "TEATR POD SUFITEM", "komedia w trzech piętrach".
C (very tall painted mural, no text): hand-painted city mural of white storks and cranes flying up over stylised rooftops and a river, muted teal, ochre and brick red, visible brush and roller texture of paint on plaster.
D (very tall painted mural, no text): hand-painted city mural of a giant wild meadow, poppies, chamomile, grasses and one bumblebee, on a pale cream wall, large flat shapes, visible roller texture.
```

### sciany2 (16:9, 4K, 16 kredytów)

```text
Four separate, finished flat artworks laid out side by side in one row on a flat pure magenta (#FF00FF) background. Each artwork is a plain RECTANGLE with four exact 90-degree corners and a perfectly straight horizontal top edge, like a sheet of paper; no pointed tops, no house shapes. All four have exactly the same height (about 94% of the image height) and are seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with a magenta margin around the outside. No frames, no mockups, no buildings around them, no shadows.
Widths relative to height, from left to right: A is 0.47, B is 0.71, C is 0.25, D is 0.25 (C and D are very narrow and tall).
All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.
A (tall advertisement): cinematic photograph of a small lit passenger ship on a wide river at night, a big moon, a modern high-rise city skyline reflected in water, deep blue with orange light; calm sky in the upper half carries the typography. Text: "WISŁA PO ZMROKU", "rejsy do świtu", "czerwiec – wrzesień".
B (theatre advertisement): bold modern poster, a laughing white comedy mask made of folded paper on a deep burgundy background, theatrical light. Text: "TEATR POD SUFITEM", "komedia w trzech piętrach".
C (narrow tall painting, no text): hand-painted city mural of white storks flying up above stylised rooftops and a river, each bird fully inside the narrow format, muted teal, ochre and brick red, visible brush and roller texture of paint on plaster.
D (narrow tall painting, no text): hand-painted city mural of a giant wild meadow, poppies, chamomile, grasses and one bumblebee, on a pale cream wall, large flat shapes, visible roller texture.
```

### banery (21:9, 2K, 10 kredytów)

```text
A contact sheet of 6 separate, finished, print-ready vertical banners, laid out in a strict grid of 6 columns by 1 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:5 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a tall narrow fabric banner hung between the columns of a monumental 1950s stone palace that houses theatres, a cinema and a museum in Warsaw, summer 2026. Elegant, restrained, professional graphic design in the tradition of the Polish school of posters, one strong image per banner. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. a white full moon with a small human figure sitting on it, deep teal night. Text: "NOC", "premiera".
2. concentric hand-drawn circles spreading on water, warm yellow and black. Text: "ECHO", "teatr".
3. wind drawn as flowing cream ribbons lifting a red scarf, brick red background. Text: "WIATR", "czerwiec".
4. a hand-made wooden marionette with strings, seen in full, beige background with one red accent. Text: "LALKI", "wystawa".
5. a film projector beam cutting through darkness with dust particles. Text: "KINO", "co wieczór".
6. large botanical leaves layered like cut paper, dark green and pale mint. Text: "OGRÓD", "lipiec".
```

### wielkie3 (1:1, 2K, 10 kredytów)

```text
A contact sheet of 4 separate, finished, large-format facade advertisements, laid out in a strict grid of 2 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a different large-format campaign for a department store facade in a Polish city, June 2026: high-end commercial photography, bold simple composition readable from 100 metres, one clear hero, plenty of calm space, consistent bright summer light. All people are adults aged 25 to 60, not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded. Large confident professional typography. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Coffee and pastries: a giant croissant balanced on a tiny espresso cup, flat pink background, hard shadow. Text: "Małe śniadanie" and small "Kawiarnia Okruszek".
2. Menswear: a man in his fifties with a shaved head in a loose terracotta suit laughing against a flat cream wall. Text: "LEKKO" and small "Moda Len".
3. Groceries: a heap of wet red cherries filling the whole frame with one single yellow cherry. Text: "Sezon na owoce" and small "Ropucha".
4. Travel: an old small turquoise car with a surfboard and suitcases on the roof on an empty sand dune road. Text: "Jedź przed siebie" and small "Biuro Podróży Mewa".
```

### wielkie1 (1:1, 2K, 10 kredytów)

```text
A contact sheet of 4 separate, finished, large-format facade advertisements, laid out in a strict grid of 2 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a different large-format campaign for a department store facade in a Polish city, June 2026: high-end commercial photography, bold simple composition readable from 100 metres, one clear hero, plenty of calm space, consistent bright summer light. All people are adults aged 25 to 60, not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded. Large confident professional typography. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Fashion: three adults of different ages in colourful light summer coats walking in a line against a flat cobalt blue background. Text: "LATO W MIEŚCIE" and small "Butik Mgiełka".
2. Drugstore: extreme clean close-up of a woman with freckles, eyes closed, sunlight on her face, soft peach background. Text: "Skóra lubi słońce z umiarem" and small "Drogeria Rozmaryn".
3. Shoes: a giant pair of yellow canvas sneakers jumping over a grey puddle, frozen water splash, pale background. Text: "SKACZ" and small "Obuwie Trzewik".
4. Books and music: a man in a deckchair hidden behind a huge open orange book on a green lawn seen from above. Text: "Jeszcze jeden rozdział" and small "Kartka i Nuta".
```

### nowe1 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, street and shop posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These eight pieces come from eight unrelated companies and eight different designers with different budgets and taste, exactly like the mix hanging in a real Polish street. Each one has its own typeface, colour palette, density, layout and mood. No two may share a composition: vary where the text sits (top, bottom, centre, vertical, across the picture, filling everything). Do not use the recipe of a short headline at the top left over a clean empty background. Where a photograph is described it must look like a real photograph from an actual shoot or press reportage in Poland, not stock and not AI-smooth: available light or direct flash, 35 mm film grain, ordinary faces of different ages and builds, pores, wrinkles, creased clothes, real clutter, slightly off-centre framing. Nobody poses or smiles at the camera on a plain background. All people are adults, nobody famous, hands and faces anatomically correct. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no filler text, no real brands or logos, no phone numbers, no web addresses, no QR codes.

1. Discount supermarket price poster, loud and dense: a cut-out photograph of a plastic punnet of slightly uneven strawberries, saturated green background, a huge yellow price burst taking a third of the page. Text: "TRUSKAWKI", "polskie, 500 g", price "6,99 zł", tiny line at the bottom "Oferta do wyczerpania zapasów", brand in fat rounded white letters "ropucha".
2. Key art for a TV crime series: a heavy-set woman detective of about sixty in a wet parka on the staircase of a 1970s Polish housing block, greenish fluorescent tube light, seen from the landing below, face half in shadow. Narrow condensed white type at the very bottom with a cast list. Text: "CZWARTE PIĘTRO", "serial kryminalny", "ZARĘBA  KLIMCZUK  NOWOTNA  BUREK", "nowy sezon".
3. Social campaign about loneliness, black and white reportage: an old man in a cardigan sitting at a kitchen table with two glasses of tea, one untouched, lace curtain, block of flats behind the window. One sentence in small typewriter letters in the middle of the picture. Text: "Pan Henryk zawsze robi dwie herbaty.", "Zapukaj do sąsiada."
4. Cheap amateur poster made by a small local business in a basic office program: stretched red letters with a yellow outline and a blue gradient background, badly cut-out photos of an old wall unit, an armchair and a pendulum clock, everything centred and too big. Text: "SKUP STARYCH MEBLI", "gotówka od ręki", "zegary, lampy, porcelana", "DOJAZD GRATIS!!!".
5. Mobile phone operator: flash photograph of a stout woman of about seventy in a flowery apron on an allotment garden, talking on a phone and gesturing with a trowel, mouth open mid-sentence. The photo sits in a tilted rough-cut shape on flat hot orange with thick lilac letters running up the side. Text: "GADAJ ILE CHCESZ", "29 zł miesięcznie*", tiny "*przy umowie na 24 miesiące", "Telefony Impuls".
6. Purely typographic poster without any picture for an electronic music festival: gigantic black letters cropped by the edges and broken into horizontal slices on fluorescent green, small text rotated by 90 degrees. Text: "SZUM", "festiwal muzyki elektronicznej", "3–5 lipca".
7. Hand-printed linocut theatre poster on rough cream paper in black and one red: a straw-wrapped rose bush with a human posture playing a fiddle, uneven ink, carved hand lettering integrated with the drawing at the bottom. Text: "WESELE", "Teatr Pod Schodami", "premiera 12 czerwca".
8. Property developer hoarding: slightly kitschy architectural visualisation of a new five-storey apartment block at dusk, purple sky, too-green lawn, transparent cut-out people, glossy dark navy panel with thin gold letters on the lower half. Text: "Osiedle Lipowa", "Ostatnie 12 mieszkań", "od 14 900 zł/m²", tiny "Wizualizacja ma charakter poglądowy".
```

### foto1 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, editorial photographs, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Eight photographs by eight different photographers, so light, lens, colour rendering, distance and mood clearly differ from picture to picture. Where a photograph is described it must look like a real photograph from an actual shoot or press reportage in Poland, not stock and not AI-smooth: available light or direct flash, 35 mm film grain, ordinary faces of different ages and builds, pores, wrinkles, creased clothes, real clutter, slightly off-centre framing. Nobody poses or smiles at the camera on a plain background. All people are adults, nobody famous, hands and faces anatomically correct. These are raw photographs without any graphic design: absolutely no lettering, no signs, no logos, no price tags, no watermarks anywhere in the pictures.

1. Close view of an old shoemaker's cracked, glue-stained hands stitching a leather sole at a cluttered bench, window light from the left.
2. Barber shop, direct flash: seen from behind, a heavy man with a thick neck getting his nape shaved with clippers, hair on the cape, tiled wall, barber cut by the frame edge.
3. Four in the morning in a small bakery: a stocky woman baker in her fifties pulls dark loaves from an oven on a long peel, flour on forearms, motion blur, orange light.
4. A sceptical man of about fifty-five with stubble wearing a round metal optician's trial frame with loose lenses, squinting past the camera, cramped old examination room.
5. Tailor's workshop: a seamstress of about sixty with pins between her lips marks the sleeve of a checked jacket on a stout man, both cut off at the edges, warm lamp light.
6. Rainy morning: a florist in a wet hooded raincoat, seen from the side, carries two zinc buckets full of peonies and sweet peas across a cobbled street, raindrops on the lens.
7. A man of about forty sneezing violently into a handkerchief in the middle of a tall flowering meadow, sun behind him, pollen glowing in the air, funny and unflattering.
8. Tiny coffee bar: a tattooed barista with a big beard almost hidden by a cloud of steam, grainy, dark, only the milk jug sharp.
```

### foto2 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, editorial photographs, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Eight photographs by eight different photographers, so light, lens, colour rendering, distance and mood clearly differ from picture to picture. Where a photograph is described it must look like a real photograph from an actual shoot or press reportage in Poland, not stock and not AI-smooth: available light or direct flash, 35 mm film grain, ordinary faces of different ages and builds, pores, wrinkles, creased clothes, real clutter, slightly off-centre framing. Nobody poses or smiles at the camera on a plain background. All people are adults, nobody famous, hands and faces anatomically correct. These are raw photographs without any graphic design: absolutely no lettering, no signs, no logos, no price tags, no watermarks anywhere in the pictures.

1. Fashion reportage, direct flash at dusk: a tall grey-haired woman of about sixty-five in a huge checked coat and red tights steps off a tram, looking down at the step.
2. Fashion reportage: a big bearded man in a terracotta linen shirt eats a dripping ice cream on the concrete steps of a 1960s housing block, hard midday sun.
3. An amateur runner of about fifty with a soaked T-shirt bends over with hands on knees on a riverside path at grey dawn in drizzle, breath visible.
4. View from the stern of a scratched wooden kayak on a dark Masurian lake among reeds, the back of a paddler in a faded cap, water on the lens, overcast.
5. A couple in their thirties sits on newspapers on the floor of an empty unrenovated flat with peeling wallpaper, eating dumplings from a takeaway box under a bare bulb.
6. Midnight, direct flash: two friends lean over dripping kebabs on a wet pavement, sauce on the fingers, one laughs with a full mouth.
7. Harsh flash food snapshot from above: a chipped plate of boiled pierogi with fried onion and a fork on a patterned oilcloth, elbow of the eater in the frame.
8. Extreme close-up of the cheek, ear and neck of a freckled woman of about sixty-five with fine wrinkles, a smear of white cream on the cheekbone, wet hair, side light.
```

### foto3 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 6 separate, finished, editorial photographs, laid out in a strict grid of 3 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 3:2 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Six photographs by six different photographers, so light, lens, colour rendering, distance and mood clearly differ from picture to picture. Where a photograph is described it must look like a real photograph from an actual shoot or press reportage in Poland, not stock and not AI-smooth: available light or direct flash, 35 mm film grain, ordinary faces of different ages and builds, pores, wrinkles, creased clothes, real clutter, slightly off-centre framing. Nobody poses or smiles at the camera on a plain background. All people are adults, nobody famous, hands and faces anatomically correct. These are raw photographs without any graphic design: absolutely no lettering, no signs, no logos, no price tags, no watermarks anywhere in the pictures.

1. Polish Baltic beach on a windy day seen from behind the crowd: dozens of striped fabric windbreaks, sunburnt backs, grey-green sea.
2. Long table at an allotment garden in the evening: seven people of different ages talking over plates and jars, nobody looks at the camera, string of bulbs.
3. Two sweating movers carry a mustard-coloured sofa across a pedestrian crossing in a city with tenement houses, one walks backwards.
4. A shaggy brown mongrel dog in mid-air jumping from a wooden pier into a lake, frozen splash, dull sky.
5. Muddy amateur football team of men and women aged thirty to fifty collapsing in a heap after a goal on a rain-soaked pitch, floodlight.
6. Inside a tram at night in the rain: tired passengers, reflections and coloured city lights in wet windows, an older man asleep.
```

### nowe2 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, street posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These eight pieces come from eight unrelated companies and eight different designers with different budgets and taste, exactly like the mix hanging in a real Polish street. Each one has its own typeface, colour palette, density, layout and mood. No two may share a composition: vary where the text sits (top, bottom, centre, vertical, across the picture, filling everything). Do not use the recipe of a short headline at the top left over a clean empty background. Where a photograph is described it must look like a real photograph from an actual shoot or press reportage in Poland, not stock and not AI-smooth: available light or direct flash, 35 mm film grain, ordinary faces of different ages and builds, pores, wrinkles, creased clothes, real clutter, slightly off-centre framing. Nobody poses or smiles at the camera on a plain background. All people are adults, nobody famous, hands and faces anatomically correct. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no filler text, no real brands or logos, no phone numbers, no web addresses, no QR codes.

1. Poster for a Polish comedy film: warm overexposed photograph of six grown-up relatives of different ages squeezed on a garden bench in front of a tiny allotment shed, one holds a cat, all bickering. Title hand-painted across their knees, narrow credits block at the very bottom. Text: "DZIAŁKA NR 7", "komedia rodzinna", "WRONA  KUDŁA  PIĄTEK  MALINOWSKA", "w kinach od 26 czerwca".
2. Traditional Polish paper cut-out (wycinanka) with roosters and flowers in vivid colours filling the whole page symmetrically, lettering cut from paper in a central circle. Text: "JARMARK ŚWIĘTOJAŃSKI", "20–23 czerwca".
3. Cheap flashy poster for a local boxing evening: two sweaty heavyweight boxers of about thirty-five photographed with hard flash face to face, flames and lightning, chrome bevelled letters, black and gold. Text: "GALA BOKSU", "KOWAL kontra RZEPA", "sobota, godz. 19".
4. Blood donation campaign, flat screen-print: one huge red drop made of a crowd of tiny walking people seen from above, lots of raw paper, text set along the edge of the drop at the bottom right. Text: "Pół litra wystarczy", "Oddaj krew".
5. Museum exhibition poster: detail of a cracked seventeenth-century style oil portrait of a stern moustached nobleman, only the eyes and nose fill the whole page, one vertical yellow strip on the right with black text. Text: "PATRZĄ NA NAS", "portret staropolski", "do 30 sierpnia".
6. Two-colour risograph illustration, misregistered pink and blue ink, naive drawing of dumplings, pots, plants and hands climbing over each other, chunky hand-drawn letters mixed into the drawing. Text: "NOCNY TARG", "jedzenie i winyle", "piątki do północy".
7. Horror film: almost completely black photograph of a cellar corridor of an old block with wooden doors and one swinging bulb, a barely visible barefoot figure at the end; thin scratched white letters low in the dark. Text: "PIWNICA", "Nie schodź po słoiki.", "od piątku w kinach".
8. Surreal photo-collage in the tradition of the Polish school of posters: a double bass with the head of a carp in a bow tie, torn paper edges, muted ochre and teal, brush-written letters around it. Text: "JAZZ NA CHŁODNO", "Klub Kontrabas", "czwartki, 20:00".
```

### nowe3 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate, finished, shop posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These eight pieces come from eight unrelated companies and eight different designers with different budgets and taste, exactly like the mix hanging in a real Polish street. Each one has its own typeface, colour palette, density, layout and mood. No two may share a composition: vary where the text sits (top, bottom, centre, vertical, across the picture, filling everything). Do not use the recipe of a short headline at the top left over a clean empty background. Where a photograph is described it must look like a real photograph from an actual shoot or press reportage in Poland, not stock and not AI-smooth: available light or direct flash, 35 mm film grain, ordinary faces of different ages and builds, pores, wrinkles, creased clothes, real clutter, slightly off-centre framing. Nobody poses or smiles at the camera on a plain background. All people are adults, nobody famous, hands and faces anatomically correct. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no filler text, no real brands or logos, no phone numbers, no web addresses, no QR codes.

1. Travel agency last-minute poster: overloaded and cheerful, faded photo strips of a Greek harbour and a hotel pool, a slanted red bar and a huge price. Text: "LAST MINUTE", "KRETA", "7 dni od 1899 zł*", tiny "*liczba miejsc ograniczona", "Biuro Podróży Mewa".
2. Bank poster: cool matter-of-fact photograph of a tired nurse of about forty-five waiting at a night bus stop, lower third is a solid dark green block with a sober serif sentence. Text: "Pensja przychodzi w nocy.", "Pani też.", "Bank Dębowy".
3. Book launch poster: the cover of a crime novel photographed on a wet wooden jetty with a thermos, blurred lake; quotation set in elegant italics above. Text on the cover: "DOM NA SKARPIE", "Hanna Wilk". Text above: "Przeczytałam w jedną noc."
4. Cheap pizza flyer blown up to a poster: red and green stripes, over-saturated crooked photo of a pepperoni pizza, comic letters. Text: "2 PIZZE W CENIE 1", "we wtorki i środy", "Pizzeria Kopytko".
5. Repair shop poster: dirty hands holding an old smartphone with a cracked screen over a bench full of screws, yellow-black hazard stripe at the top, stencil letters. Text: "SPADŁ?", "Szyba od 149 zł, w godzinę", "Serwis Kabelek".
6. Vintage-looking pharmacy poster: faded 1970s offset illustration of a huge lemon with a scarf and a thermometer, warm brown and yellow ink. Text: "Na katar w czerwcu", "Apteka Rumianek".
7. Second-hand clothes shop: photocopied black and white collage with ransom-note cut letters on bright pink paper, crumpled jeans, a boot and a cat. Text: "NOWA DOSTAWA", "każda sztuka 15 zł", "w sobotę od rana".
8. Hairdresser poster in the taste of the nineties: soft-focus photograph of a middle-aged woman with a big permed hairstyle, pastel gradient, script lettering. Text: "Salon u Romana", "trwała, balejaż, modelowanie", "bez zapisów".
```

### wielkie4 (1:1, 2K, 10 kredytów)

```text
A contact sheet of 4 separate, finished, large facade banners, laid out in a strict grid of 2 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These four pieces come from four unrelated companies and four different designers with different budgets and taste, exactly like the mix hanging in a real Polish city facade. Each one has its own typeface, colour palette, density, layout and mood. No two may share a composition: vary where the text sits (top, bottom, centre, vertical, across the picture, filling everything). Do not use the recipe of a short headline at the top left over a clean empty background. Where a photograph is described it must look like a real photograph from an actual shoot or press reportage in Poland, not stock and not AI-smooth: available light or direct flash, 35 mm film grain, ordinary faces of different ages and builds, pores, wrinkles, creased clothes, real clutter, slightly off-centre framing. Nobody poses or smiles at the camera on a plain background. All people are adults, nobody famous, hands and faces anatomically correct. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no filler text, no real brands or logos, no phone numbers, no web addresses, no QR codes.

1. Clothing campaign shot in a real street in gusty rain: a stout woman of about fifty, a lanky man of about seventy and a man of about thirty fight the wind in long linen coats, umbrella turned inside out, tilted horizon, grain. Narrow elegant letters squeezed along the bottom edge. Text: "Na każdą pogodę, czyli na polską", "Moda Len".
2. Furniture shop: photograph looking up a narrow tenement staircase where two sweating movers are stuck with a red armchair, one swears; brand on a hand-drawn cardboard tag hanging from the armchair. Text: "Wniesiemy.", "Galeria Szuflada".
3. Television family series key art: nine very different actors aged twenty-five to eighty jammed behind a wedding table with half-eaten cake, everyone looks somewhere else, flash photograph from the nineties; title in thick custom red letters over the tablecloth. Text: "RODZINA BĄK", "nowe odcinki w każdą niedzielę".
4. Discount supermarket facade: grid of four strong colour fields with cut-out photos of a chicken, a loaf of bread, a bunch of radishes and a jar of pickles, each with its own price circle, crowded and practical. Text: "ropucha", "TANI TYDZIEŃ", "14,99", "3,49", "2,29", "5,99".
```

### wielkie5 (1:1, 2K, 10 kredytów)

```text
A contact sheet of 4 separate, finished, large facade banners, laid out in a strict grid of 2 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These four pieces come from four unrelated companies and four different designers with different budgets and taste, exactly like the mix hanging in a real Polish city facade. Each one has its own typeface, colour palette, density, layout and mood. No two may share a composition: vary where the text sits (top, bottom, centre, vertical, across the picture, filling everything). Do not use the recipe of a short headline at the top left over a clean empty background. Where a photograph is described it must look like a real photograph from an actual shoot or press reportage in Poland, not stock and not AI-smooth: available light or direct flash, 35 mm film grain, ordinary faces of different ages and builds, pores, wrinkles, creased clothes, real clutter, slightly off-centre framing. Nobody poses or smiles at the camera on a plain background. All people are adults, nobody famous, hands and faces anatomically correct. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no filler text, no real brands or logos, no phone numbers, no web addresses, no QR codes.

1. Amateur sports shop campaign: exhausted muddy woman goalkeeper of about forty in oversized gloves lying in a puddle holding the ball, shot from the ground, floodlights and rain; enormous condensed letters partly hidden behind her. Text: "OBRONIONE", "Sklep Impuls".
2. Drugstore: extreme macro of an older woman's eye with deep laughter lines and freckles filling the whole picture edge to edge, one short sentence following the curve of a wrinkle in tiny white letters. Text: "Zapracowałam na każdą.", "Drogeria Rozmaryn".
3. Theatre season banner: bold three-colour cut-paper illustration, a giant hand holding a tiny city street like a puppet stage, black, vermilion and off-white, letters built from cut paper across the top half. Text: "SEZON NA SCENIE", "Teatr Pod Mostem".
4. Holiday campaign: slightly faded amateur slide photograph of a sunburnt middle-aged couple asleep under a beach windbreak on a Baltic beach, with a white slide-mount border and handwriting in blue pen on the border. Text: "Władek i Jola, dzień trzeci", "Biuro Podróży Mewa".
```

### szerokie2 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 6 separate, finished, billboards, laid out in a strict grid of 2 columns by 3 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2.1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These six pieces come from six unrelated companies and six different designers with different budgets and taste, exactly like the mix hanging in a real Polish street. Each one has its own typeface, colour palette, density, layout and mood. No two may share a composition: vary where the text sits (top, bottom, centre, vertical, across the picture, filling everything). Do not use the recipe of a short headline at the top left over a clean empty background. Where a photograph is described it must look like a real photograph from an actual shoot or press reportage in Poland, not stock and not AI-smooth: available light or direct flash, 35 mm film grain, ordinary faces of different ages and builds, pores, wrinkles, creased clothes, real clutter, slightly off-centre framing. Nobody poses or smiles at the camera on a plain background. All people are adults, nobody famous, hands and faces anatomically correct. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no filler text, no real brands or logos, no phone numbers, no web addresses, no QR codes.

1. Tyre garage billboard made cheaply: yellow background, stack of tyres cut out badly, fat black and red letters filling everything. Text: "OPONY", "wymiana od ręki", "także w sobotę".
2. Radio station: documentary photograph of a taxi driver of about sixty singing at the wheel at night, seen through the wet windscreen; text in small white letters in the lower right corner only. Text: "I tak zaśpiewasz.", "Radio Peron".
3. City traffic-calming campaign: aerial photograph of a real Polish housing-estate street with a cat walking over a zebra crossing, long shadows; huge white letters painted on the asphalt as road marking. Text: "ZWOLNIJ", "Tu się mieszka".
4. Meat and dairy promotion in a supermarket: dark red background, photograph of ham slices on paper on the right, price in a white circle, dense layout with a thin white frame. Text: "SZYNKA WIEJSKA", "3,99 zł / 100 g", "ropucha".
5. Property developer billboard: glossy wide architectural visualisation of apartment blocks by a river with sailing boats, unreal blue sky, white strip at the bottom with teal letters. Text: "Zamieszkaj nad wodą", "Etap III w sprzedaży", "Osiedle Zakole".
6. Film billboard, wide cinematic still: a snowplough on an empty country road in fog with its lights on, a small figure in front of it, widely spaced thin letters in the centre and a line of names below. Text: "ODWILŻ", "reżyseria Marta Sowa", "w kinach".
```

### waw1 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate photographs, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These are real photographs taken by 8 different working photographers in Warsaw, Poland: advertising shoots with a sense of humour, press reportage, archive prints. They must look like actual photographs, never like stock, 3D or AI: believable available light or direct flash, optical depth of field, fine 35 mm grain, true skin with pores, wrinkles, blotches and uneven teeth, creased ordinary clothes, worn real objects, small accidents of framing. Ordinary people with interesting plain faces of different ages, all adults, nobody famous, anatomically correct hands. Nobody poses or smiles into the camera unless stated. Different light, palette and distance in every picture. Leave the calm area mentioned in each description empty for typography that will be added later. Absolutely no lettering, signs, numbers, labels, logos or watermarks anywhere; any packaging is blank.

1. Coffee advertisement: a tired heavy-set man of about sixty with a grey moustache, in a worn beige raincoat, stands alone on an underground station platform holding a small white paper coffee cup in both hands, glancing sideways into the dark tunnel; pale terrazzo floor, cool fluorescent light, blurred red stripe on the wall. Upper half of the picture is plain dim wall.
2. Tap water campaign: an extremely serious sommelier of about sixty-five in a black waistcoat, white apron and bow tie holds a wine glass of perfectly clear water against the light and inspects it with one raised eyebrow, a plain kitchen tap out of focus beside him; dark green wall. Empty dark green upper third.
3. City swimming pool campaign: five women aged about sixty-five to eighty in bright floral rubber bathing caps and modest one-piece swimsuits lean with their arms on the tiled edge of an old municipal indoor pool, seen from slightly above, shoulders in the water, gossiping and laughing with each other, nobody looks at the camera; turquoise water with light reflections. Empty water in the lower 40% of the picture.
4. Pastry shop: hard flash photograph from directly above of one square Polish chocolate sponge cake with a thick layer of white whipped cream, chocolate glaze and a small rosette of cream with a cherry on top, on a thin white porcelain plate with a chipped rim, a small fork that already took the corner, crumbs, on a plain dusty pink formica table. Cake in the lower half.
5. Watchmaker: an old watchmaker of about seventy-five with a black loupe screwed in one eye bends over a disassembled wristwatch at a cluttered workbench, warm desk lamp, dozens of old clocks out of focus with blank dials behind him, tiny screws, tweezers in his spotted hands. Dark empty top third.
6. Housing advertisement with humour: a stout man of about fifty in a tight grey suit, seen from the front, is stuck sideways in an extremely narrow gap between two old brick firewalls of tenement houses, belly pulled in, cheek against the bricks, holding a briefcase above his head; strip of pale sky at the top. Vertical composition, brick walls fill both sides.
7. Street food: strong reddened hands of a market woman of about seventy in a flowered apron, knitted fingerless gloves, hold out a big open glass jar full of steaming grey potato dumplings with fried bacon bits, a fork stuck in it, the jar wrapped in a chequered cloth; foggy morning market out of focus behind; direct flash. Head cut off by the frame.
8. Night photograph in the technical basement of a monumental 1950s building: a big battered tabby tomcat with a torn ear sits like a boss on a thick insulated heating pipe under one bare bulb, staring straight into the lens, long corridor with pipes and valves behind him. Lower half of the picture is dark concrete floor.
```

### waw2 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 8 separate photographs, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These are real photographs taken by 8 different working photographers in Warsaw, Poland: advertising shoots with a sense of humour, press reportage, archive prints. They must look like actual photographs, never like stock, 3D or AI: believable available light or direct flash, optical depth of field, fine 35 mm grain, true skin with pores, wrinkles, blotches and uneven teeth, creased ordinary clothes, worn real objects, small accidents of framing. Ordinary people with interesting plain faces of different ages, all adults, nobody famous, anatomically correct hands. Nobody poses or smiles into the camera unless stated. Different light, palette and distance in every picture. Leave the calm area mentioned in each description empty for typography that will be added later. Absolutely no lettering, signs, numbers, labels, logos or watermarks anywhere; any packaging is blank.

1. A real peregrine falcon perched on the weathered sandstone ledge of a monumental 1950s high-rise tower, seen from the side at close range, feathers ruffled by the wind, one yellow foot with an identification ring, far below a hazy evening city of flats and streets completely out of focus. Upper 40% is empty hazy sky.
2. Drinks advertisement styled like 1970s Polish colour slide film: a stout cheerful woman of about fifty-five in a white work coat and a starched white headscarf stands behind a small battered metal street soda-water cart under a plain faded parasol on a hot Warsaw pavement, pouring red raspberry syrup from a height into a thick faceted glass of fizzy water, sweating, sun glare. Upper third is plain pale parasol and sky.
3. Museum exhibition photograph: a carved seventeenth-century white marble architectural fragment, a scroll with acanthus leaf, half buried in wet river sand and mussel shells on the exposed bed of a wide shallow river at very low water, overcast morning, a plain steel bridge far away in mist. Lower 40% is empty wet sand.
4. Museum exhibition photograph: one single old handmade red brick with chipped corners, traces of old lime mortar and a thumb print in the clay, standing upright like a portrait sitter on a plain light grey paper background, soft side light, seen exactly from the front. Brick takes the middle third, plenty of empty grey around.
5. Drinks advertisement: an unlabelled brown half-litre beer bottle dripping with condensation held by the neck in the rough hand of a roofer sitting on the ridge of a tenement roof in evening sun, his scuffed boots and tin roof visible, old courtyards below out of focus. Upper third is empty warm sky.
6. Milk bar reportage: through a tiled serving hatch in a cheap Polish canteen the arms of a cook in a white coat push out a plate with a heap of dumplings, a wrinkled hand of an old customer in a tweed jacket reaches for it, tray with a glass of pink compote, steam, neon tube light. Faces not visible. Upper third is plain white tiles.
7. Night tram stop in June rain: an elegant man of about seventy in a white suit and straw hat waits next to a fully grown potted palm tree that he has obviously just bought, both under one umbrella, wet tracks reflect the lights; deadpan. Upper third dark sky.
8. Shoemaker's workshop: a mountain of worn-out old shoes of all kinds piled up to the ceiling in a tiny basement workshop, and in the middle of it the bald head and glasses of the shoemaker of about sixty looking out as if from a trench, one bulb. Upper fifth dark.
```

### waw4 (4:3, 2K, 10 kredytów)

```text
A contact sheet of 6 separate photographs, laid out in a strict grid of 2 columns by 3 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2.1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These are real photographs taken by 6 different working photographers in Warsaw, Poland: advertising shoots with a sense of humour, press reportage, archive prints. They must look like actual photographs, never like stock, 3D or AI: believable available light or direct flash, optical depth of field, fine 35 mm grain, true skin with pores, wrinkles, blotches and uneven teeth, creased ordinary clothes, worn real objects, small accidents of framing. Ordinary people with interesting plain faces of different ages, all adults, nobody famous, anatomically correct hands. Nobody poses or smiles into the camera unless stated. Different light, palette and distance in every picture. Leave the calm area mentioned in each description empty for typography that will be added later. Absolutely no lettering, signs, numbers, labels, logos or watermarks anywhere; any packaging is blank.

1. Archive photograph from about 1908, sepia toned glass plate with scratches and soft corners: a long row of about ten telephone operators, women in long dark skirts and white high-collared blouses with headsets, seated from behind and three-quarter view at a huge wooden manual switchboard with cords, one supervisor of about fifty stands and looks strictly. One woman in the foreground has turned her head to the camera, slightly amused.
2. Archive photograph from about 1908, black and white glass plate: an early electric tram with an open driver's platform and two men in uniform with big moustaches on a wide cobbled Warsaw boulevard with tenement houses, horse cabs and pedestrians in hats around, slight motion blur, no numbers or signs on the tram.
3. Painted travel poster illustration in the flat gouache style of the 1930s, not a photograph: a black steam express with a long plume of white steam leaves a neoclassical nineteenth-century railway terminus with two low towers, at dawn, elegant travellers on the platform, limited palette of cream, vermilion, bottle green and black. Right third is flat plume of steam.
4. Wide view on a hot evening pedestrian street in central Warsaw, seen from a low table: two frosted unlabelled brown beer bottles and two half-full glasses with foam on a wobbly metal table on cobbles, behind them, out of focus, the legs of an elderly couple dancing in socks, shoes taken off next to the table. Left half calm and blurred.
5. Direct flash photograph: a middle-aged man on a night train corridor clutches a big bag from which twelve large glass jars with pickles, stew and dumplings in twist-off lids stick out, as if they were gold, looking around suspiciously; the jars dominate the right half; left third is plain dark compartment wall.
6. Wide photograph: a yellow and red tram completely filled with people on a summer evening passes a street with a long line of standing cars, a passenger of about sixty in the open tram window eats an ice cream and looks down with pity at a sweating driver in a convertible right next to him. No signs or numbers.
```

### waw5 (21:9, 2K, 10 kredytów)

```text
A contact sheet of 4 separate posters, laid out in a strict grid of 4 columns by 1 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These are NOT photographs. Each picture is an original hand-made poster illustration in the spirit of the Polish school of posters of the 1960s: tempera, linocut, torn paper and brush, bold metaphor, visible paper grain, slightly rough printing ink, limited palette. 4 different artists with different hands. Absolutely no lettering, numbers, logos or signatures. Leave the calm area mentioned empty.

1. A huge prehistoric straight-tusked elephant, drawn in black linocut with white cuts, sits politely squeezed on a tiny bench of an underground station, its trunk holding a small bunch of flowers, waiting; one flat colour field of warm red behind, cream paper. Upper quarter empty cream.
2. A comic basilisk, half rooster half lizard, with enormous round dark sunglasses, looks into a small hand mirror and is shocked; brush and tempera, bottle green, ochre and black on raw paper. Lower quarter empty.
3. A mermaid seen from behind, drawn with one thick ink brush line, rides an old bicycle, her tail wound around the pedals, sword stuck in the luggage rack with a shopping net; two colours: ultramarine and coral on white paper; not nude: striped swimsuit top. Upper third empty.
4. A monumental stepped tower with a spire built out of torn paper strips in ochre and grey, on its top a falcon in profile much too large, in its cellar window a cat with glowing yellow eyes; night blue background. Middle left empty.
```

### waw3 (3:2, 2K, 10 kredytów)

```text
A contact sheet of 6 separate photographs, laid out in a strict grid of 3 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
These are real photographs taken by 6 different working photographers in Warsaw, Poland: advertising shoots with a sense of humour, press reportage, archive prints. They must look like actual photographs, never like stock, 3D or AI: believable available light or direct flash, optical depth of field, fine 35 mm grain, true skin with pores, wrinkles, blotches and uneven teeth, creased ordinary clothes, worn real objects, small accidents of framing. Ordinary people with interesting plain faces of different ages, all adults, nobody famous, anatomically correct hands. Nobody poses or smiles into the camera unless stated. Different light, palette and distance in every picture. Leave the calm area mentioned in each description empty for typography that will be added later. Absolutely no lettering, signs, numbers, labels, logos or watermarks anywhere; any packaging is blank.

1. Scanned amateur flash snapshot from a Polish street market in winter 1992, slightly faded colours: a lanky man of about thirty-five in a thick padded jacket, woollen hat and stiff new blue jeans that are far too long stands on a flattened piece of cardboard laid on snow slush between folding tables piled with clothes and looks down doubtfully at his trouser legs, while a stout market woman of about fifty in a sheepskin coat holds a big mirror in front of him and nods with conviction.
2. Department store reportage: a big man of about fifty-five in a short-sleeved shirt has fallen asleep with his mouth open on a tiny velvet stool in front of a row of closed changing-room curtains, seven paper shopping bags (blank) and a red leather handbag on his knees; a woman's hand sticks out from one closed curtain holding an empty clothes hanger. Upper third is plain beige wall.
3. Bank advertisement: a live white duck painted-looking in solid gleaming gold feathers stands on the counter of an ordinary Polish bank branch, looking sternly at a clerk of about forty-five in a cardigan who looks back over his glasses, desk lamp, stamp, stack of blank forms, a single gold coin in front of the duck. Absurd but photographed completely matter-of-fact. Upper third is plain wood panelling.
4. Hot June afternoon on a wide sandy river beach in the middle of a city: a man of about seventy in a pressed shirt, tie, rolled-up trousers and a paper hat made of newspaper (print unreadable, blurred) sits in a folding chair with his feet in the shallow river, eating cherries from a jar; bridge pylon behind in haze. Upper third pale sky.
5. Removal of an upright piano: four sweating men of different ages rest on the pavement around a black upright piano in front of an old tenement gate, one of them, a huge man in a work shirt, sits and plays it with total concentration; summer noon light. Upper quarter grey plaster wall.
6. Close portrait: an old hairdresser of about seventy in a pink nylon smock with perfectly blown-up lilac-white hair, tired amused face, holds a comb like a conductor's baton, 1980s dryer hoods behind her, direct flash. Left third plain wall.
```

### Zdjęcia nano-banana-3

- `nb_lowisko` (3:4, 2K, 6 kredytów): Real advertising photograph for an off-price department store, shot by a working commercial photographer on medium format with a sense of deadpan humour. A stocky man in his fifties with a grey moustache, wearing olive fishing waders, a knitted cap and a checked flannel shirt, sits on a small folding stool on the edge of an enormous knee-high heap of folded and tangled clothes, shoes, handbags and lampshades, as if on a river bank. He holds a fishing rod and has just hooked an elegant camel wool coat, which dangles from the line at his eye level; he looks at it with quiet professional satisfaction. Seamless plain emerald green studio backdrop (#0c5b49), floor the same colour. The man and the heap fill only the lower 60 percent of the picture, the coat hangs at the centre right; the top 30 percent is completely empty plain green backdrop. Soft directional key light from the left, real shadows, natural skin with pores, slightly imperfect clothes, no gloss, no digital smoothness. Absolutely no text, letters, logos, labels, brand marks or watermarks anywhere, no patterns resembling known brands. Vertical 3:4, full frame, no borders.
- `nb_dreptak` (3:4, 2K, 6 kredytów): Shoe shop campaign. Seen only from the knees down: a tight queue of seven very different people standing in profile in a row, all in brand-new shoes (red patent pumps, chunky brown lace-ups, yellow rain boots, white plain sneakers, burgundy loafers, green suede ankle boots, tiny children's sandals), a small dachshund at the end of the queue wearing no shoes and looking at them. Plain pale sky-blue backdrop (#bfe0ee) and floor. The legs fill the lower 45 percent, everything above is empty plain pale blue.
- `nb_butonet` (3:4, 2K, 6 kredytów): Shoe delivery campaign. A person carries an absurdly tall leaning tower of about fourteen plain unprinted cardboard shoeboxes, so that only the hands and the legs in rolled-up trousers and mint green sneakers are visible; one box in the middle is open and a cat looks out of it. Plain dark navy backdrop (#14213d). The figure stands in the right half, the left third is empty plain navy.
- `nb_kanciapa` (3:4, 2K, 6 kredytów): Streetwear campaign. A tiny grandmother aged about eighty with white hair and large glasses, wearing a hugely oversized plain black hoodie, wide cargo trousers and chunky trainers, sits on concrete basement steps with a classic checked shopping trolley beside her, elbows on her knees, looking straight into the camera with total confidence. Direct on-camera flash, dark concrete stairwell around her, a little acid yellow-green light from the side. She fills the lower 65 percent, the top is dark empty concrete wall.
- `nb_zwykle` (3:4, 2K, 6 kredytów): Campaign for plain basic clothing. Three men of the same family standing shoulder to shoulder, seen from the thighs up: a grandfather of eighty, a father of fifty and a son of eighteen, all wearing exactly the same plain heavy grey marl crew-neck sweatshirt, all with the same sceptical expression and the same big ears. Plain warm off-white backdrop (#efece4), flat soft daylight. They fill the lower 62 percent, the upper part is empty off-white.
- `nb_figa` (3:4, 2K, 6 kredytów): Women's fashion campaign. A striking woman aged about forty-eight with short silver-streaked dark hair in a long plum-coloured wool coat, seen in full length, standing in strong wind that blows the coat sideways like a sail; she calmly eats a fresh fig and looks away. Plain white-grey backdrop (#f1efec), hard sunlight with a crisp shadow. She stands slightly left of centre and fills 75 percent of the height, the right side is empty.
- `nb_laznia` (3:4, 2K, 6 kredytów): Bath and body cosmetics campaign. A large serious man of about sixty with a big belly and hairy shoulders sits in an old freestanding enamel bathtub far too small for him, a white towel wrapped as a turban on his head, eyes closed in complete bliss, foam up to his chest, one foot sticking out; light steam. Plain sage green backdrop (#6d7f6b). The bathtub fills the lower 55 percent, the top is empty plain sage green.
- `nb_metka` (3:4, 2K, 6 kredytów): Off-price fashion campaign. A woman of about thirty-five in a beautifully cut long coat which is completely covered with hundreds of small blank white paper swing tags on strings, fluttering like feathers as she spins around, laughing with her mouth open, motion slightly blurred at the hem. Plain strong raspberry pink backdrop (#d81e5b). She fills the lower 72 percent and stands in the right two thirds, the top left is empty backdrop.
- `nb_zryw` (3:4, 2K, 6 kredytów): Sports shop campaign. A slightly overweight man of about forty-five in plain royal-blue running shorts and a plain white top is being pulled off the ground by an enormous happy Bernese mountain dog on a tight leash, both frozen in mid-air mid-stride, his face full of panic and joy, plain white running shoes. Plain cobalt blue backdrop (#1546ff). The pair fills the lower 55 percent running to the right, the top is empty cobalt.
- `nb_deska` (3:4, 2K, 6 kredytów): Surf, skate and snow shop campaign. A tanned man of about fifty with long grey-blond hair in a black wetsuit stands perfectly still holding a plain cream longboard surfboard upright, up to his ankles in a small street puddle on wet cobblestones, snowflakes falling on his shoulders, looking at the horizon as if waiting for a wave. Behind him a plain deep petrol blue backdrop (#0f3d56). He stands in the right half and fills 80 percent of the height, the left half is empty petrol blue.
- `nb_takmaks` (3:4, 2K, 6 kredytów): Real advertising photograph for an off-price department store, shot by a working commercial photographer on medium format with a sense of deadpan humour. A stocky man in his fifties with a grey moustache, wearing olive fishing waders, a knitted cap and a checked flannel shirt, sits on a small folding stool on the edge of an enormous knee-high heap of folded and tangled clothes, shoes, handbags and lampshades, as if on a river bank. He holds a fishing rod and has just hooked an elegant camel wool coat, which dangles from the line at his eye level; he looks at it with quiet professional satisfaction. Seamless plain bright signal red studio backdrop (#d3151d), floor the same colour. The man and the heap fill only the lower 60 percent of the picture, the coat hangs at the centre right; the top 30 percent is completely empty plain red backdrop. Soft directional key light from the left, real shadows, natural skin with pores, slightly imperfect clothes, no gloss, no digital smoothness. Absolutely no text, letters, logos, labels, brand marks or watermarks anywhere, no patterns resembling known brands. Vertical 3:4, full frame, no borders.
- `nb_popasy` (3:4, 2K, 6 kredytów): Fried chicken restaurant campaign. A bride of about thirty in a white lace dress and a groom in a slightly too large grey suit stand side by side after the ceremony; instead of a bouquet she proudly holds a big paper bucket (plain, unprinted, cream white) full of very crispy golden fried chicken pieces, the groom has just taken a huge bite of a drumstick and has crumbs on his lapel. Plain strong orange backdrop (#f47a1f). They are seen from the knees up and fill the lower 65 percent, the top is empty orange.
- `nb_ropucha_szer` (4:3, 2K, 6 kredytów): Convenience shop campaign. Six in the morning: a sleepy man of about fifty in striped flannel pyjamas, a winter coat thrown over them and bath slippers walks across a wet empty city crossing carrying a baguette under his arm, a bottle of milk and a pineapple; behind him, out of focus, dark tenement houses and one warmly lit green shop window without any sign. Blue dawn light, real street, wet asphalt. He walks in the right half, the left half is dark and calm.
- `nb_takmaks_szer` (4:3, 2K, 6 kredytów): Off-price department store campaign. A woman of about sixty in an elegant evening gown and hiking boots stands triumphantly on top of a small mountain of folded clothes, lamps, pots and suitcases like a mountaineer on a summit, holding up a ridiculous golden table lamp in the shape of a pineapple. Plain bright signal red backdrop (#d3151d). She stands in the left half, the right half is empty red.
- `w_ccc` (2:3, 1K, 4 kredytów): A single pair of red patent women's pumps and one lonely brown men's slipper standing next to them on a white plinth, plain bright yellow backdrop. Objects in the lower half, top half empty.
- `w_ojo` (2:3, 1K, 4 kredytów): One mint green sneaker flying out of a plain cardboard box, laces in the air, plain dark navy backdrop. Lower two thirds, top empty navy.
- `w_worbox` (2:3, 1K, 4 kredytów): A folded plain black heavy hoodie lying on a concrete cellar shelf between jars of pickled cucumbers without labels, hard flash. Lower two thirds, top dark empty concrete.
- `w_lukier` (2:3, 1K, 4 kredytów): A huge bun with thick white icing slowly dripping over a black marble edge, macro, warm bakery light, near black background. Lower half, top empty black.
- `w_uniklo` (2:3, 1K, 4 kredytów): A perfectly folded stack of plain T-shirts in twelve colours of a rainbow, one single sock lying on top, plain white backdrop. Lower two thirds, top empty white.
- `w_manko` (2:3, 1K, 4 kredytów): A small elegant plum leather handbag hanging by its handle on a bent bare branch, hard sunlight and crisp shadow, plain light grey backdrop. Centre, top quarter empty.
- `w_rys` (2:3, 1K, 4 kredytów): A pile of absurd cheap colourful gifts: a cactus-shaped lamp, a rubber duck in glasses, a pineapple mug, striped candles, a wooden toy lynx jumping over them, plain light mint backdrop. Lower half, top empty.
- `w_rutyna` (2:3, 1K, 4 kredytów): A plain cream ceramic jar of body cream without label, a folded linen towel, a sprig of rosemary, morning steam, plain sage green backdrop. Lower half, top empty.
- `w_bieda` (2:3, 1K, 4 kredytów): An elegant designer-looking red armchair cut exactly in half with a clean saw cut, sawdust on the floor, plain raspberry pink backdrop. Lower half, top empty.
- `w_zadyszka` (2:3, 1K, 4 kredytów): A plain white running shoe without any markings lying on its side, completely exhausted, tongue hanging out like a dog's tongue, small puddle of sweat, plain cobalt blue backdrop. Lower half, top empty.
- `w_takmaks` (2:3, 1K, 4 kredytów): A shopping basket overflowing with a trumpet, a silk scarf, a frying pan, one ski boot and a crystal vase, plain signal red backdrop. Lower half, top empty.
- `w_bobr` (2:3, 1K, 4 kredytów): A skateboard deck of plain light wood with a neat semicircular bite gnawed out of its edge by a beaver, wood chips around it, plain petrol blue backdrop. Lower two thirds, top empty.
- `w_popasy` (2:3, 1K, 4 kredytów): One gigantic extremely crispy piece of golden fried chicken on a small silver pedestal like a trophy, plain strong orange backdrop. Lower half, top empty.
- `w_ropucha` (2:3, 1K, 4 kredytów): A hot dog in a bun lying in a paper tray, next to a small green porcelain toad figurine looking at it with desire, plain dark green backdrop. Lower half, top empty.
- `w_pajton` (2:3, 1K, 4 kredytów): Neat stacks of plain coins without readable faces and a rolled up green toy snake made of felt wrapped around them, plain dark green backdrop. Lower half, top empty.
- `w_kolacz` (2:3, 1K, 4 kredytów): A big square spiral-shaped traditional Moravian-style cake with crumble and plum jam, cut into perfect squares, on brown paper, cream backdrop. Seen from slightly above. Lower two thirds, top empty.
- `p_boba` (2:3, 2K, 6 kredytów): Soft drink campaign. A huge glass of very fizzy dark cola with big ice cubes AND large black tapioca pearls at the bottom, a fat straw, water drops on the glass, standing in snow, low angle. Plain bright red backdrop. The glass is in the lower 65 percent, top empty red.
- `p_tmeble` (2:3, 2K, 6 kredytów): A man in his sixties sits on a hot-pink sofa in the middle of an empty mountain meadow, holding an old corded telephone receiver, cord leading nowhere, enjoying himself. Sky is a plain pale pink. Lower 60 percent, top empty.
- `p_ogryzek` (2:3, 2K, 6 kredytów): Minimal technology launch photograph. A single neatly eaten green apple core standing upright on a thin aluminium slab, perfectly lit from the side like a luxury gadget, plain light grey backdrop. Small in the centre, lots of empty space above.
- `p_hmm` (2:3, 2K, 6 kredytów): Fashion chain campaign. A stylish young woman and her grandmother wear the same loud floral shirt and look at each other with deep doubt, hand on chin. Plain warm white backdrop. Lower 65 percent, top empty.
- `p_zaraz` (2:3, 2K, 6 kredytów): Minimalist fashion campaign. A tall thin man in an oversized black suit lies asleep across three plain metal waiting-room chairs, elegant pose, plain grey backdrop, hard light. Lower 50 percent, top empty.
- `p_ikra` (2:3, 2K, 6 kredytów): Furniture store campaign. A plain wooden table with only one leg mounted; a couple in their thirties sit on the floor among wooden boards and screws, calmly eating red caviar from a tiny jar with an Allen key. Plain strong blue backdrop, the woman wears a yellow sweater. Lower 60 percent, top empty blue.
- `p_odlot` (2:3, 2K, 6 kredytów): Airline campaign. A smiling pensioner in a brown coat floats horizontally in the clear blue sky above white clouds, holding an ordinary open umbrella and a leather suitcase, socks visible. In the middle, top quarter empty sky.
- `p_glodo` (2:3, 2K, 6 kredytów): Food delivery campaign. A courier cyclist seen from behind riding in heavy rain at night with a gigantic plain yellow cube backpack three times too big, from which a steaming soup tureen peeks out. Wet street bokeh. Lower 65 percent, top dark empty.
- `p_mbanan` (2:3, 2K, 6 kredytów): Banking campaign. A serious bank adviser in a grey suit at a plain white desk holds a ripe banana to his ear as a telephone and takes notes; the customer opposite waits patiently. Plain light backdrop. Lower 60 percent, top empty.
- `p_rudy` (2:3, 2K, 6 kredytów): Energy drink campaign. A small chubby ginger bull calf stands on the edge of a swimming-pool diving board wearing tiny swimming goggles, very determined, plain light silver-blue sky. Lower 60 percent, top empty.
- `p_nieflix` (2:3, 2K, 6 kredytów): Streaming campaign. A family of four and a dog on a worn sofa in a dark living room, faces lit by the red glow of a screen we do not see, all people asleep with mouths open, only the dog watches with great interest. Lower 60 percent, top black and empty.
- `p_wrobel` (2:3, 2K, 6 kredytów): Chocolate campaign. A plump sparrow stands on a broken bar of plain dark chocolate and holds a crumb in its beak, chocolate shavings, warm dark brown backdrop. Lower 55 percent, top empty brown.
- `p_wypost` (2:3, 2K, 6 kredytów): A yellow and dark grey outdoor parcel locker wall without any markings stands alone in the middle of a rye field at sunset, one open door reveals a surprised goose sitting on a parcel. Lower 60 percent, top empty sky.
- `p_grejfrut` (2:3, 2K, 6 kredytów): Telecom campaign. A ripe grapefruit cut into a perfect cube, juicy pink-orange flesh on the front face, on a plain black backdrop, juice drop falling, strong orange light. Centre, top 35 percent empty black.
- `p_dekat` (2:3, 2K, 6 kredytów): Sports superstore campaign. A calm elderly couple in mismatched sports gear all at once: ski goggles, swimming ring, tennis racket, hiking boots, bicycle helmet, fishing vest, standing proudly like a family portrait. Plain medium blue backdrop. Lower 70 percent, top empty blue.
- `p_starbak` (2:3, 2K, 6 kredytów): Coffee chain campaign. A fat fluffy bumblebee sits on the rim of a plain white takeaway coffee cup, with a moustache of milk foam, plain deep green backdrop. Lower 60 percent, top empty green.
- `p_makdonica` (2:3, 2K, 6 kredytów): Fast food campaign. A terracotta flower pot filled with golden French fries growing like a plant, a small watering can pouring ketchup next to it, plain warm yellow backdrop. Lower 60 percent, top empty yellow.
- `p_rozmaz` (2:3, 2K, 6 kredytów): Drugstore campaign. Portrait of a woman of about sixty laughing until tears, mascara hopelessly smeared under both eyes, red lipstick slightly outside the lips, plain white backdrop. Lower 70 percent, top empty white.
- `p_bozenka` (2:3, 2K, 6 kredytów): Supermarket campaign. A cheerful cashier of about fifty in a plain red apron with black dots holds a huge savoy cabbage like a newborn baby, plain yellow backdrop. Lower 65 percent, top empty yellow.
- `p_kalafiur` (2:3, 2K, 6 kredytów): Supermarket campaign. A gentleman in an elegant dark blue coat wears a whole cauliflower on his head as if it were a fur hat, haughty profile, plain pale blue backdrop. Lower 65 percent, top empty.
- `w_slon` (2:3, 1K, 4 kredytów): A pile of absurd cheap colourful gifts: a cactus-shaped lamp, a rubber duck in glasses, a pineapple mug, striped candles, a small painted wooden toy elephant wearing swimming goggles and an inflatable ring, floating in a tiny blue paddling pool in the middle of them, plain light mint backdrop. Lower half, top empty.
- `lessi_zap` (2:3, 2K, 6 kredytów): Photorealistic advertising photograph for a street food kiosk. One very long toasted baguette half with melted golden cheese, sliced mushrooms, zigzag of ketchup and fresh chives, lying diagonally from the lower left corner to the right edge on a plain deep red background, so long that its end leaves the frame. Hard direct flash light, real food texture, crumbs, slight steam, honest and slightly imperfect, not glossy. The upper 40 percent of the picture is empty plain red background. No text, no letters, no logos, no people.

Każde polecenie kończyło się tym samym opisem stylu: zwykli ludzie, prawdziwe cienie, bez napisów, logo i cech znanych marek.

- `n_mrok` (16:9, 1K, 4 kredyty): A family of three on a sofa seen from the front, lit only by a single candle on the table and a tiny red standby light of a dark switched-off television, calm amused faces, deep charcoal background, warm and dark mood. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_interspac` (16:9, 1K, 4 kredyty): A man about 45 in an old-fashioned blue tracksuit sound asleep on his side on a yellow gym mat, a round grey kettlebell used as a pillow with a small towel on it, plain light grey-blue studio wall and floor, soft light, comic but realistic. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_softrock` (16:9, 1K, 4 kredyty): An electric guitar entirely upholstered in tufted lilac velvet like a sofa cushion, with buttons and stitched seams, soft puffy body, standing against a plain deep plum studio background, soft side light. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_minikino` (16:9, 1K, 4 kredyty): A miniature cinema built inside an open plain cardboard matchbox: a single tiny row of red velvet seats, a tiny glowing blank white screen, and one enormous single piece of popcorn beside it for scale, plain dark magenta background, macro photograph. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_but` (16:9, 1K, 4 kredyty): A single brown leather winter boot standing upright and stuffed like a dish with a hot pizza slice sticking out of the top, melted cheese stretching over the edge of the boot, plain warm mustard yellow studio background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_upway` (16:9, 1K, 4 kredyty): An absurdly tall narrow sandwich stack more than a dozen layers high of bread, lettuce, tomato, cheese and ham, slightly leaning, held by one long wooden skewer, plain fresh green studio background, the stack is near the right side and reaches almost to the top edge. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_aligator` (16:9, 1K, 4 kredyty): A real alligator in a neat dark green suit jacket and tie sitting upright behind a tidy bank desk with a pen and a small desk lamp, friendly toothy expression, plain pale green office wall, deadpan corporate portrait. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_queen` (16:9, 1K, 4 kredyty): A big juicy cheeseburger with sesame bun wearing a small slightly crooked golden crown, resting on a dark red velvet cushion with tassels like a royal jewel, plain warm brown background, dramatic portrait light. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_reversed` (16:9, 1K, 4 kredyty): A young man standing seen from the front whose long beige trench coat, shirt and tie and cap are all worn back to front so that buttons and tie are at his back and the coat back covers his chest, deadpan face, plain off-white studio background, fashion catalogue light. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_delay` (16:9, 1K, 4 kredyty): A woman about 35 sitting on an upright grey suitcase on an empty railway platform, holding a paper cup of coffee, a pigeon asleep on her second bag, long evening light, soft blurred empty platform and dark blue sky background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_graf` (3:2, 1K, 4 kredyty): An elegant elderly gentleman in a tailcoat, white bow tie, top hat and monocle standing in a crowded ordinary city bus among passengers in winter jackets, holding the yellow grab rail with a white glove, dignified look, daylight through windows. Composition: gentleman in the right half, left half calmer and darker. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_sfora` (3:2, 1K, 4 kredyty): A groomed small white poodle sitting on a glossy black dressing table beside a plain unbranded glass perfume bottle, a pink lipstick lying next to its paw, a faint pink lipstick kiss mark on its forehead, plain deep magenta background, beauty advertising light. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_slon` (3:2, 1K, 4 kredyty): An Asian elephant swimming calmly in a turquoise indoor swimming pool lane, its trunk held up like a snorkel, small orange swimming goggles, colourful lane ropes, seen from slightly above. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_kfk` (3:2, 1K, 4 kredyty): A real yellow chick standing alone on a plain red table looking suspiciously at an empty paper bucket with no print, plain red studio background, hard comic light. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_epik` (3:2, 1K, 4 kredyty): A person in a wool sweater lying inside a small tent that is a gigantic open hardcover book standing like a roof on a living room floor, reading by a warm torch, dark blue room. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_tkloww` (3:2, 1K, 4 kredyty): A woman about 60 in a red coat and handbag bending backwards doing the limbo under a very low clothes rail full of colourful shirts, delighted face, plain bright yellow studio background, frozen motion. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_fullprice` (3:2, 1K, 4 kredyty): A man about 50 in a smart coat proudly holding up an extremely long blank white paper shop receipt that trails on the floor in loops, plain teal studio background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_motto` (3:2, 1K, 4 kredyty): A large glass jar of pickled cucumbers with dill, among the cucumbers float several plain coloured blank balls without numbers, plain sunny yellow background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_adi` (2:3, 1K, 4 kredyty): A single white running shoe without any stripes or marks, its front third cleanly cut away by large steel tailor scissors lying beside it, foam layers visible in the cut, plain orange studio background. Composition: subject in the lower two thirds, the top third is plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_rutyna` (2:3, 1K, 4 kredyty): A man about 40 with a neutral face sitting in a bathtub full of foam wearing a shirt collar and tie, holding a toothbrush, small plain amber glass bottle on the tub edge, plain sage green tiled wall, soft morning light. Composition: subject in the lower two thirds, the top third is plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_uniklo` (2:3, 1K, 4 kredyty): A grey knitted sweater, jeans and scarf standing upright in the air as if worn by a completely invisible person, no body, empty collar and sleeves, a coat hanger falling beside, plain red studio background. Composition: subject in the lower two thirds, the top third is plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_manko` (2:3, 1K, 4 kredyty): An open old wooden and metal shop till drawer, completely empty except for one small plain golden blank coin rolling out over the edge, plain warm beige background. Composition: subject in the lower two thirds, the top third is plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_kapcie` (2:3, 1K, 4 kredyty): A pair of soft checked felt house slippers tiptoeing on their toes by themselves across a dark wooden floor in a narrow beam of light from a slightly open door, night, deep navy blue darkness above. Composition: subject in the lower two thirds, the top third is plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `n_zimno` (2:3, 1K, 4 kredyty): A frosted bread roll covered with ice crystals and small icicles lying on a wooden baker's peel, cold vapour around it, plain pale icy blue background. Composition: subject in the lower two thirds, the top third is plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.

- `w_zero` (2:3, 1K, 4 kredyty): A completely empty white espresso cup seen from above at an angle with only a thin brown coffee ring at the bottom, on a dark navy table, plain dark navy background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_costam` (2:3, 1K, 4 kredyty): A barista with a moustache in a burgundy apron shrugging with both palms up, a coffee cup covered by a small upside-down paper bag on the counter in front of him, plain deep burgundy background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_doza` (2:3, 1K, 4 kredyty): One enormous two-tone capsule, half white half coral, tucked into a tiny bed with white linen like a patient, plain teal background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_poczta` (2:3, 1K, 4 kredyty): A garden snail crawling on a wooden table carrying a small brown paper envelope tied with string on its shell, plain warm red background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_minimum` (2:3, 1K, 4 kredyty): One single tiny plain coin without any print standing on a huge velvet museum cushion under a glass dome, plain magenta background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_kakao` (2:3, 1K, 4 kredyty): A white mug of thick hot cocoa in which a few plain shiny coins without print float like marshmallows, plain warm brown background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_queen` (2:3, 1K, 4 kredyty): A cheeseburger wearing a small golden crown looking into a small gilded hand mirror that shows its reflection, plain dark brown background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_upway` (2:3, 1K, 4 kredyty): A man in a green apron on a tall wooden ladder putting the last slice of bread on a sandwich as tall as he is, plain green background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_kfk` (2:3, 1K, 4 kredyty): Three yellow chicks standing in a neat queue like at a police line-up in front of a plain red wall, serious expressions, hard comic light. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_but` (2:3, 1K, 4 kredyty): A pair of brown leather shoes in an open pizza box lined with paper, melted cheese instead of shoelaces, plain warm yellow background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_epik` (2:3, 1K, 4 kredyty): A person completely hidden behind an extremely thick open book with a plain blank cream cover, only hands and the top of the hair visible, plain black background with warm lamp light. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_aligator` (2:3, 1K, 4 kredyty): A small green baby alligator sitting inside a transparent glass piggy-bank jar full of plain coins without print, guarding them, plain pale green background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_adagio` (2:3, 1K, 4 kredyty): A tortoise walking slowly with a small plain cardboard parcel strapped on its shell, plain warm orange background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_pauza` (2:3, 1K, 4 kredyty): A woman in her sixties sleeping peacefully in a hammock with a plain old mobile phone lying on her belly under a tiny knitted blanket, plain violet background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_ksiaze` (2:3, 1K, 4 kredyty): A very elegant prince aged about fifty in a velvet jacket and small crown playing golf with a chocolate-covered wafer bar without wrapper lying on the tee instead of a ball, plain dark blue background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_zwracando` (2:3, 1K, 4 kredyty): A delivery man handing a tall pile of plain cardboard boxes to a woman in the doorway, while she hands him an even taller pile of the same boxes back, both smiling politely, plain light orange background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_tymczasem` (2:3, 1K, 4 kredyty): A glass bottle of apple and mint juice without any label standing on a park bench next to a kitchen timer, waiting like a passenger, plain fresh green background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_nakretka` (2:3, 1K, 4 kredyty): A small city taxi scooter without markings held together by one enormous shiny steel nut at the handlebar, a confused young man in a helmet holds a wrench, plain mint green background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_ranoair` (2:3, 1K, 4 kredyty): A family of four in pyjamas and coats with suitcases asleep standing up, leaning on each other like dominoes, at four in the morning, plain very dark blue background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_minus` (2:3, 1K, 4 kredyty): A man in a green jumper proudly holding a very small mobile phone with a magnifying glass, plain green background. Composition: subject in the lower 60 percent, the top 40 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_boba` (16:9, 1K, 4 kredyty): Two old friends in winter coats and wool hats at a small outdoor table drink dark cola with black tapioca pearls through wide straws, one straw has a pearl stuck and the man's cheeks are sucked in comically, plain bright red background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_nieflix` (16:9, 1K, 4 kredyty): A cat sitting very upright in an armchair in the dark watching an unseen screen with a red glow on its face while its owner sleeps on the carpet, black background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_ikra` (16:9, 1K, 4 kredyty): A yellow armchair assembled completely wrong with legs sticking up and backrest on the floor, a proud man in a blue sweater sits on it anyway, plain strong blue background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_glodo` (16:9, 1K, 4 kredyty): A courier with a huge plain yellow cube backpack eating pierogi from a plate on a staircase, very satisfied and slightly guilty, plain warm yellow background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_odlot` (16:9, 1K, 4 kredyty): A stork standing in a queue of passengers with a small vintage suitcase, plain pale blue sky background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_bozenka` (16:9, 1K, 4 kredyty): A cheerful cashier of about fifty in a plain red apron with black dots scanning a huge pumpkin with great effort, plain yellow background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_starbak` (3:2, 1K, 4 kredyty): A fat bumblebee asleep on a pile of roasted coffee beans with a tiny cup next to it, plain deep green background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_makdonica` (3:2, 1K, 4 kredyty): A garden gnome without a hat proudly watering a flower pot in which a burger grows like a flower, plain warm yellow background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_calf` (3:2, 1K, 4 kredyty): A small ginger calf trying to jump over a very low wooden fence, all four hooves in the air, extremely determined, plain light silver-blue background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `z_dekat` (3:2, 1K, 4 kredyty): A very calm man of about seventy in an inflatable swimming ring and ski boots stands on a small mountaineering ladder holding a badminton racket, plain medium blue background. Composition: subject in the right half, the left 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks, no famous people. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.
- `w_delay2` (2:3, 1K, 4 kredyty): An old-fashioned twin-bell alarm clock with a plain blank face without numerals wearing a small knitted scarf, sitting on a tiny suitcase like a tired passenger waiting on an empty station bench at dusk, plain very dark navy background. Composition: subject in the lower 55 percent, the top 45 percent of the frame is a plain smooth empty background for a headline. No text, no letters, no numbers, no logos, no brand marks. Photorealistic commercial photograph shot on medium format, believable materials, natural imperfections, subtle grain.

### Towary i sylwetki

- `tw_spozywczy` (3:2, 1K, 4 kredytów): Straight-on photograph of a convenience store shelf wall with bags of crisps, chocolate bars, biscuits, jars, tins, juice cartons and a few cardboard boxes
- `tw_napoje` (3:2, 1K, 4 kredytów): Straight-on photograph of a row of upright glass-door drinks fridges in a convenience store, full of water, juice, soda and beer bottles and cans in many colors
- `tw_owoce` (3:2, 1K, 4 kredytów): Straight-on photograph of a fresh juice and fruit stand back wall: wooden crates of oranges, grapefruits, lemons, apples and pomegranates on tilted shelves, a chrome citrus press and stacked plastic cups on a counter
- `tw_pieczywo` (3:2, 1K, 4 kredytów): Straight-on photograph of a bakery back wall with wooden shelves and wicker baskets full of round rye loaves, long loaves, baguettes and kaiser rolls
- `tw_ciastka` (3:2, 1K, 4 kredytów): Straight-on photograph of a pastry shop display case with glass shelves of doughnuts, layer cakes, cheesecake slices, eclairs and rolls on trays with paper doilies
- `tw_kawiarnia` (3:2, 1K, 4 kredytów): Straight-on photograph of a café back bar: chrome espresso machine on a counter, stacked white cups, glass jars with coffee beans, wooden shelves with plants and bottles, tiled wall
- `tw_grill` (3:2, 1K, 4 kredytów): Straight-on photograph of a kebab and fast food counter back wall: stainless steel, two vertical doner spits, a grill hood, sauce bottles, stacked paper boxes, a serving hatch and warm lamps
- `tw_prasa` (3:2, 1K, 4 kredytów): Straight-on photograph of a newsstand wall: tiered racks densely filled with overlapping colorful magazines and newspapers whose covers show only pictures of faces, landscapes and food
- `tw_ksiazki` (3:2, 1K, 4 kredytów): Straight-on photograph of a bookshop wall of wooden shelves tightly packed with books of different heights, some spines out, some covers facing out, a few stacks lying flat
- `tw_plyty` (3:2, 1K, 4 kredytów): Straight-on photograph of a record shop wall: wooden racks with vinyl record sleeves facing out in rows, crates of records below
- `tw_odziez` (3:2, 1K, 4 kredytów): Straight-on photograph of a womenswear shop wall with two metal rails of dresses, blouses and coats on hangers, folded jumpers on a shelf between them, muted and a few bright colors
- `tw_kurtki` (3:2, 1K, 4 kredytów): Straight-on photograph of a casual clothing shop wall with rails of jackets, shirts and hoodies on hangers and shelves of folded jeans and t-shirts
- `tw_bielizna` (3:2, 1K, 4 kredytów): Straight-on photograph of a small hosiery and lingerie shop wall: hooks with packs of tights, socks, folded pyjamas, plain bras on small hangers, pastel boxes
- `tw_czapki` (3:2, 1K, 4 kredytów): Straight-on photograph of a small stall wall with hooks and shelves full of knitted hats, baseball caps, wool scarves and gloves
- `tw_torebki` (3:2, 1K, 4 kredytów): Straight-on photograph of a handbag shop wall with shelves of leather handbags, shoulder bags, clutches and wallets, some hanging on hooks
- `tw_walizki` (3:2, 1K, 4 kredytów): Straight-on photograph of a luggage shop wall with rows of hard-shell suitcases in several colors and sizes on shelves, backpacks hanging above
- `tw_buty` (3:2, 1K, 4 kredytów): Straight-on photograph of a shoe shop wall with narrow shelves of single shoes: sneakers, leather boots, pumps and loafers, stacked plain shoe boxes at the bottom
- `tw_kosmetyki` (3:2, 1K, 4 kredytów): Straight-on photograph of a drugstore wall with shelves of shampoo, cream jars, lipsticks, perfume bottles, shower gels and make-up palettes
- `tw_apteka` (3:2, 1K, 4 kredytów): Straight-on photograph of a pharmacy back wall with white shelves and drawers, neat rows of small medicine boxes, bottles of syrup and tubes of cream
- `tw_okulary` (3:2, 1K, 4 kredytów): Straight-on photograph of an optician wall with illuminated white shelves holding rows of eyeglass frames and sunglasses, a small mirror
- `tw_zegarki` (3:2, 1K, 4 kredytów): Straight-on photograph of a watch and battery stall wall: display boards with rows of wristwatches, several wall clocks, watch straps hanging on hooks
- `tw_bizuteria` (3:2, 1K, 4 kredytów): Straight-on photograph of a jewellery shop display wall with velvet busts wearing necklaces, trays of rings, earrings on stands and bracelets, dark blue velvet, small spotlights
- `tw_telefony` (3:2, 1K, 4 kredytów): Straight-on photograph of a phone accessories kiosk wall: pegboard with hanging phone cases in many colors, charging cables, earphones, chargers and a few phones on a shelf
- `tw_kwiaty` (3:2, 1K, 4 kredytów): Straight-on photograph of a florist wall: buckets of tulips, roses, chrysanthemums, eucalyptus and sunflowers on stepped shelves, wrapped bouquets, potted plants above
- `tw_pamiatki` (3:2, 1K, 4 kredytów): Straight-on photograph of a souvenir shop wall with shelves of mugs, snow globes, fridge magnets with city pictures, wooden toys, amber, plush toys and painted ceramics
- `tw_parasole` (3:2, 1K, 4 kredytów): Straight-on photograph of an umbrella shop wall: closed umbrellas in many colors hanging in rows with curved wooden handles, two open umbrellas above
- `tw_klucze` (3:2, 1K, 4 kredytów): Straight-on photograph of a key cutting and shoe repair booth wall: hundreds of brass and steel key blanks hanging on hooks, a key cutting machine, heels, shoe polish tins, brushes and laces
- `tw_fryzjer` (3:2, 1K, 4 kredytów): Straight-on photograph of a hair salon wall: three framed mirrors with lights, a narrow counter with combs, brushes, scissors, hairdryers and bottles, tops of barber chairs in front
- `tw_biuro` (3:2, 1K, 4 kredytów): Straight-on photograph of a bank or service office back wall: light wood panels, a reception counter with two monitors seen from behind, leaflet holders with plain leaflets, a plant and a wall clock
- `tw_drobiazgi` (3:2, 1K, 4 kredytów): Straight-on photograph of a gift and homeware shop wall with shelves of colorful candles, mugs, storage tins, small toys, notebooks, picture frames and fairy lights
- `tw_ksero` (3:2, 1K, 4 kredytów): Straight-on photograph of a copy shop wall: a large office photocopier, shelves with reams of white paper, colored binders, envelopes, rolls of paper and a paper cutter
- `lu_1` (3:2, 2K, 6 kredytów): Six full-length photos of ordinary people standing in one row, evenly spaced with wide gaps, on a perfectly uniform flat bright green chroma key background. From left: a woman shop assistant about 50 in a navy apron over a jumper, facing camera, hands resting at waist height; a young man barista in a black apron, facing camera; an older woman customer in a camel coat seen from behind at a slight angle; a man about 40 in a dark jacket seen from behind; a young woman in a grey coat with a shoulder bag in profile looking down; a man about 60 in a checked shirt with glasses, facing camera, arms crossed. All same scale, heads near the top edge, shoes near the bottom edge, soft even light, no shadows on the background, no text, no logos, unremarkable anonymous faces, natural documentary look, photorealistic.
- `lu_2` (3:2, 2K, 6 kredytów): Six life-size shop window mannequins standing in one row, evenly spaced with wide gaps, on a perfectly uniform flat bright green chroma key background. Matte off-white headless mannequins on thin steel stands, dressed for a Warsaw high-street winter 2025 collection. From left: long camel wool coat over a black roll-neck and wide trousers; burgundy midi dress with a belt; men's navy overcoat with grey scarf and dark jeans; cream chunky knit jumper with a brown leather skirt; men's grey suit with a white shirt without tie; bright red short puffer jacket with blue jeans. All same scale, full length, soft even light, no shadows on the background, no text, no logos, photorealistic.

Polecenia `tw_*` kończyły się tak samo: „The wall fills the entire frame edge to edge, camera exactly perpendicular, no perspective, shelves perfectly horizontal, floor and ceiling not visible. Ordinary small shop in Poland in 2025, slightly messy and really used, natural colors, even soft shop lighting, sharp focus everywhere. All packaging, labels and price tags are plain color blocks without any readable letters, no logos, no brand names, no signs, no people, no glass reflections. Photorealistic documentary photo.”

## Polskie reklamy uliczne 2024–2026 jako inspiracja

Bierzemy z nich zasady i formaty, a nie hasła, zdjęcia ani układy. Opisy kampanii pochodzą z podanych artykułów (odczyt 24.12.2026).

| Co opisuje źródło | Czego się z tego uczymy | Źródło |
|---|---|---|
| Przegląd polskich kampanii: produkt, logo i hasło wystarczą, a reklama ma pasować do miejsca | mało słów, jeden przedmiot; historia wisi przy swoim miejscu | https://nowymarketing.pl/perelki-ooh-polskie-kampanie-outdoorowe-ktore-wyroznily-sie-kreacja-i-efektem/ |
| Podsumowanie 2024: kwiaty w słupach na Krakowskim Przedmieściu, meble w pięciu słupach, przewrotne hasła muzeum czekolady | słup może być gablotą z przedmiotem; żart w haśle | https://nowymarketing.pl/dooh-i-ooh-na-przelomie-2024-2025/ |
| Jesień 2026: różowe, celowo puste ramy na przystankach w Warszawie i Poznaniu | pustka przyciąga wzrok; mocny jeden kolor | https://www.wirtualnemedia.pl/zabka-z-niestandardowa-kampania-ooh-puste-ramy-pojawily-sie-na-przystankach,7336803976452512a |
| Supermarket internetowy reklamował się na warszawskich autobusach dwuznacznym hasłem i wywołał spór | granica żartu: unikamy podtekstów | https://nowymarketing.pl/wymacalabym-twoja-bulke-kampania-delio-wywolala-dyskusje-o-granicach-reklamy-ooh/ |
| Wiata sprzyja dłuższemu kontaktowi, nośnik przy arterii wymaga prostoty | drobny dopisek tylko na wiatach i słupach, na dużych tablicach samo hasło | https://www.wirtualnemedia.pl/creative-ooh-jako-element-strategii-marki-od-zasiegu-do-glebokiego-doswiadczenia-odbiorcy,7293642006723040a |
| Nowe warszawskie wiaty: gablota 120 × 180 cm, podświetlona równo | proporcje 2:3 pola `PLAKATY` | https://www.wirtualnemedia.pl/warexpo-zamawia-nowe-wiaty-przystankowe-w-warszawie-z-gablotami-reklamowymi,7359807783340064a |
