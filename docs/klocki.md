# Klocki: przedmioty, które wyglądają jak zaślepki

Przegląd z 27.12.2026, robiony z kodu, bez gry. Szukane były rzeczy w zasięgu ręki gracza: gładkie pudełka bez szczegółów i jednokolorowe prostokąty zamiast ekranów, tablic, drzwi i reklam.
Kolumna „razi”: 3 = od razu widać klocek, 2 = widać z kilku metrów, 1 = widać dopiero z bliska. Współrzędne x, z najbliższego egzemplarza w metrach; wzór wykonania: `decor/stacja-rowerow.js`.

## Poprawione

| Przedmiot | Plik | x, z | Sztuk | Raziło | Co jest teraz |
|---|---|---|---|---|---|
| Parkan budowy teatru | `decor/budowa.js` (`parkan`) | 130, −89 | 38 paneli | 3 | plansze, tablica informacyjna, znaki BHP, listwy, lampy |
| Zaplecze budowy: koparka, kontenery, szalunki, palety | `decor/budowa.js` (`zaplecze`) | 88, −101 | 1 koparka, 2 kontenery | 3 | pełne modele z drzwiami, oknami i napisami |
| Kontenery biurowe za muzeum (`tr-budowa`) | `decor/budowa.js` (`kontenery`) | 58, −170 | 8 na 2 piętrach | 3 | przetłoczona blacha, okna, drzwi, klimatyzatory, schody i galeria na piętro |
| Zaplecze remontu Sali Kongresowej: kontenery, płot i materiały | `decor/kongresowa.js` | −115, −50 | 7 kontenerów, 2 toalety, 23 panele płotu, 11 stert | 3 | piętrowe biuro ze schodami, pracownia, magazyn i jadalnia; zbiorniki na wodę, rozdzielnica, mulda z gruzem, płot z planszami firmy |
| Słupy z planem dawnych ulic i tablica trybuny | `decor/plac-meble.js` | 193,5, −51,5 | 3 + 1 | 3 | plan, opis, „tu stoisz” |
| Ramy plenerowej wystawy | `decor/plac-meble.js` | 91,4, −6,1 | 12 | 3 | zdjęcia z atlasu gry i podpisy |
| Windy przy Patelni | `decor/patelnia.js`, `decor/winda.js` | 297,8, 140,3 | 3 | 3 | skrzydła, kaseta wezwań, tablica, kabina |
| Windy i drzwi czerpni stacji Świętokrzyska | `decor/metro-centrum.js` | 428,1, 197,5 | 10 + 2 | 3 | jak wyżej; drzwi z żaluzją, klamką i tabliczką |
| Kosze i stolik do szachów w Zagrodzie | `decor/zagroda.js` | 122,6, −248,5 | 2 + 1 | 3 | drzwiczki, worek, naklejki; szachownica z partią |
| Automaty biletowe metra | `underground/metro-build.js` (`automat`) | 254,7, 26,5 | 8 | 3 | ekran z wyborem biletu, czytnik, kieszeń na bilet |
| Powalony pień, pniak i kloce w Parku Świętokrzyskim | `world/pien.js` | 62, −264 | 1 + 1 + 2 | 3 | skany z Poly Haven, trzy poziomy dokładności |
| Bankomat w przejściu | `underground/przejscie-drobne.js` (`bankomat`) | 437,7, 228,8 | 1 | 3 | ekran, klawiatura, czytnik, kieszeń na banknoty; Aligator Bank |
| Toalety w przejściu | `underground/przejscie-drobne.js` (`toalety`) | 442,7, 242,2 | 1 | 3 | dwoje drzwi z piktogramami, wrzutnik, cennik, świecący szyld |
| Kosze w przejściu i na peronach metra Centrum | `underground/przejscie-drobne.js` (`kosz`) | 351,4, 173,9 | 8 + 6 | 2 | stalowy płaszcz z otworami, obręcz, worek, głębia w środku |
| Kosze na peronach dworca | `underground/dworzec-kosz.js` | −250,6, 385,3 | 32 | 2 | szafka na trzy frakcje: barwne otwory, drzwiczki, opisy z obu stron |
| Tablice ogłoszeń na podwórkach | `world/podworka.js` (`tablica`) | −357,2, −117 | 2 | 3 | korek, siedem czytelnych kartek z pinezkami, odblask szyby, daszek |
| Garaż na podwórku | `world/podworka.js` (`WROTA`) | −353,2, −38,4 | 1 | 3 | dwa skrzydła w ramie, zawiasy, skobel z kłódką, próg, numer z szablonu |
| Stacja transformatorowa | `world/podworka.js` (`TRAFO`) | −379,6, 81,2 | 1 | 3 | ościeżnice, zawiasy, klamki z kłódkami, tablica ostrzegawcza, obróbka dachu, rura spustowa |
| Piaskownice na placach zabaw | `world/podworka.js` (`PIASEK`) | −319,8, −130,6 | 2 | 1 | krawędziaki z siedziskami w narożach, rozgrzebany piasek, babki i zabawki |
| Portal przy Mariańskiej 1 | `world/podworka.js` (`PORTAL`) | −359,5, −148,4 | 1 | 2 | boniowane ościeża, drzwi z kratą i uchwytami, sień za szybą, domofon, tabliczka, lampy |
| Wejście do przychodni | `world/podworka.js` (`WEJSCIE`) | −306,6, −32 | 1 | 2 | rozsuwane drzwi w ramie, hol z rejestracją za szybą, godziny otwarcia, lampy w zadaszeniu |
| Szlabany na parkingach | `world/podworka.js` (`SZLABAN`) | −350,2, −9,4 | 2 | 2 | obudowa z drzwiczkami, ramię w obejmie z odblaskami, słupek z ekranem i przyciskiem |
| Budka parkingowego | `world/podworka.js` (`BUDKA`) | −351,1, −6,7 | 1 | 2 | okna w ramach z widokiem wnętrza, lada, cennik, szyld, drzwi z kartką, klimatyzator |
| Drzwi techniczne muzeum | `decor/drzwi.js` (`dwojeDrzwi`) | 208,2, −177,3 | 5 par | 2 | ościeżnica, zawiasy, samozamykacze, klamka z zamkiem, kratka, blachy, tabliczka |
| Żółte siedziska przy muzeum | `decor/plac-meble.js` | 210,1, −86,1 | 4 | 2 | odlew z zaokrągloną krawędzią na cokole, styk formy, przetarcia, napis z szablonu |
| Kosze na Patelni | `decor/patelnia.js` (`koszPatelni`) | 333,6, 179,1 | 9 | 2 | stalowe pręty w obręczach, worek, daszek z popielnicą, tabliczka |
| Drzwi służbowe w metrze | `underground/stacje-drobne.js` (`drzwiSluzbowe`) | 285,1, 53,7 | 6 na antresoli i kilka na peronach | 2 | stalowa ościeżnica, zawiasy, klamka, kratka, samozamykacz, tabliczka z opisem pomieszczenia |
| Kasety przywołania wind w metrze | `underground/stacje-drobne.js` (`kasetaWindy`) | 252,3, 47,3 | wszystkie poziomy obu stacji | 2 | blacha ze śrubami, podświetlone przyciski góra i dół, zamek, wypukłe znaki |
| Ławki stacji Świętokrzyska | `underground/stacje-drobne.js` (`lawka`) | 171,6, −389,8 | 10 (antresola i peron M2) | 2 | listwy z fazą, stalowe płaskowniki, stopy na śrubach |
| Ekrany odjazdów i słupki kolejki w hali dworca | `decor/dworzec-hala.js` | −206,5, 326,5 | 4 + 2 rzędy | 1 | prawdziwe wiersze odjazdów w ramce, z tyłu plakat, cokół i kratki; słupki toczone, taśma z zaczepami |
| Cokoły kandelabrów na placu | `decor/plac-meble.js` (`plyta`) | 98,4, −14,4 | 8 słupów po 4 płyty | 1 | odlewana ramka, rozeta, klapa z zamkiem i tabliczką |
| Paczkomaty OutPost | `world/paczkomat.js` | −146,4, 162,9 | 36 | 1 | wypukłe drzwiczki ze szparami, uchwyty i zamki, tabliczki z numerami, ekran z menu, czytnik, daszek ze świetlówką, naklejki i instrukcja na bokach; 1308 trójkątów zamiast ok. 10 tys. |
| Skrzynki pocztowe | `world/skrzynka.js` | 235,3, −99 | 11 | 1 | łukowy dach, klapka wrzutu pod okapem, drzwiczki z zawiasami i zamkiem, godziny opróżniania w ramce, znak Poczty Wolskiej; ok. 820 trójkątów |
| Kioski | `world/kiosk.js` | 215,1, 229,4 | 6 | 2 | wnętrze za szybami: regał z towarem, lodówka, kasa, krzesło ze swetrem; okienko z ladą, gazety, markiza, szyld „Bezruch”, światło nocą |
| Zadaszenia z OSM (bryły z `k: 1`) | `world/zadaszenia.js` | −262,6, 404,7 | 88 | 0 | cienka połać z obróbką zamiast płyty 0,5 m; z bliska blacha trapezowa albo deski na płatwiach, rygle, zastrzały, stopy słupów, rynna z rurą, oprawy świecące nocą; szkło na stalowych szprosach przy rondzie ONZ, podsufitka z paneli w wysokich daszkach |
| Zamki wypożyczalni rowerów | `world/street.js` (`dock`) | −439,2, 178 | 24 | 1 | znak „Kółko” na bokach; sam rower z bliska był już gotowym modelem (`docs/modele.md`), prosty zostaje tylko z daleka |
| Kartony spotów | `decor/spoty.js`, `world/podworka.js` (`KARTON`) | −552,8, 150 | 14 (2 pod ziemią) | 2 | gotowy model `cardboard_box_01.glb` w jednej puli z kartonami podwórek; z daleka proste pudło z taśmą |
| Walizki spotu | `decor/rekwizyty.js` (`walizka`) | −169,5, 237,1 | 5 | 2 | zaokrąglona skorupa z żebrami, suwak, podwójne kółka, wysuwany uchwyt, zamek, naklejki i zawieszka bagażowa |
| Sofy spotów | `decor/rekwizyty.js` (`sofa`) | −324,2, 74,7 | 2 | 2 | poduchy z fałdami i lamówką, wałki podłokietników, toczone nóżki, narzucona poduszka |
| Fotele biurowe | `decor/rekwizyty.js` (`fotel`) | 64,3, −421,3 | 3 | 2 | pięć ramion z podwójnymi kółkami, podnośnik, wyprofilowane siedzisko i oparcie, podłokietniki |
| Monitor | `decor/rekwizyty.js` (`monitor`) | 62,8, −424,8 | 1 | 2 | na ekranie montaż filmu z deski; ramka, tył z kratką, stopa, kabel, dioda |
| Ścianka sponsorska | `decor/rekwizyty.js` (`scianka`) | 452,1, 170 | 1 | 2 | czarna tkanina na ramie, znaki dziewięciu zmyślonych marek na przemian z „Złotym Kółkiem”, lampki, z tyłu stelaż z zastrzałami i workami |

## Do zrobienia

W plikach, które wolno było zmieniać, nic z listy nie zostało.

## Znalezione w ostatnich plikach (tylko do wiadomości)

`slupki.js`, `underground/witryny.js`, `tarasy-dach.js` i `stacja-rowerow.js` przeczytane w całości: bez zaślepek. W dwóch pozostałych i obok nich zostało:

| Przedmiot | Plik | x, z | Sztuk | Razi | Propozycja |
|---|---|---|---|---|---|
| Tablica kierunku na czole pociągu metra | `underground/metro-trains.js` (`build`, ostatnie `face` przed lampami) | 281,4, 87,8 (pod ziemią) | 4 typy pociągów, oba czoła | 3 | pomarańczowy prostokąt; napis „Kabaty” lub „Młociny” z `TRACKS[].to`, jak na tablicach peronu |
| Szyba i kabina motorniczego | `underground/metro-trains.js` (`build`, `face` od 1,95 m) | 281,4, 87,8 (pod ziemią) | 4 typy | 2 | gładki ciemny prostokąt; rama, wycieraczka i zarys pulpitu za szybą |
| Siedzenia w wagonach | `underground/metro-trains.js` (`build`, `q.seat`) | 260,1, 33,7 (pod ziemią) | 8–10 ław na wagon | 2 | dwie długie skrzynki na ławę; osobne kubełki co 0,52 m, z podziałem i boczną osłoną |
| Reflektory „okrągłe” | `underground/metro-trains.js` (`lamp: 'okragle'`) | 281,4, 87,8 (pod ziemią) | 2 typy | 1 | są kwadratowe, 16 × 16 cm; krążek w oprawie |
| Koła, wózki i skrzynie pod wagonem i na dachu | `underground/metro-trains.js` (`build`) | 248,1, −23,4 (pod ziemią) | wszystkie wagony | 1 | koła to pudełka 0,8 × 0,82 m, widać je tylko z krawędzi peronu; walce i kilka skrzyń zamiast jednej |
| Telefon upuszczony przy odskoku | `people/upuszczone.js` (`this.phone`) | w losowym miejscu, na kilka sekund | najwyżej 12 | 1 | czarne pudełko 15 × 7 cm; zaokrąglone rogi i świecący ekran |
| Torba podróżna spotu „dworzec” | `decor/spoty.js` (`torba`) | −171,2, 242 | 1 | 2 | walec o dwunastu ścianach z ramkami; miękka bryła z uchwytami i zamkiem, obok nowych walizek |
| Szklane wejścia do metra przy rondzie ONZ | `data/normalize.js`, `world/zadaszenia.js` | −461,1, −141,6 | 7 wejść po 4 płaty | 2 | w `city.json` płaskie płyty na 3,4–4 m; w OSM płaty wznoszą się od 1,3 do 4 m jak „motyle” z `decor/metro.js` |

## Gotowe modele

W `public/modele` leżą m.in. karton, beczka, skrzynki techniczne, paleta, pojemnik 240 l, bariera drogowa i worek na śmieci. Nie ma tam windy, automatu biletowego, tablic ani parkanu.
Koparka jest w `public/modele/spoty.dat` (używa jej spot „Roboty na Marszałkowskiej”), ale ten plik wczytuje tylko `world/spoty-modele.js`. Koparka na budowie teatru powstała więc w kodzie; można ją zastąpić gotową, gdy `spoty-modele.js` będzie wolno zmieniać.
