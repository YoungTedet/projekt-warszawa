# Warszawa 3D

Przeglądarkowa symulacja centrum Warszawy: Vite + three.js, czysty JavaScript (ESM), bez frameworka UI.
Interfejs i komentarze po polsku. Dane wyłącznie z OpenStreetMap; niczego nie pobieramy ani nie odrysowujemy z Google Maps i Street View.

## Najpierw gotowe rozwiązania

Zasada Tadeusza: nie odkrywać koła na nowo. Zanim zaczniesz cokolwiek robić od zera (kod, shader, animację, dźwięk, model, teksturę, narzędzie), sprawdź, czy istnieje otwarte rozwiązanie, które to przyspieszy, i napisz w raporcie, co znalazłeś i dlaczego to bierzesz albo nie.
Licencja musi pozwalać na publiczne repozytorium: MIT, Apache, BSD, CC0, CC BY (bez NC, ND, SA i niejasnych). Źródło, autora i licencję dopisz do właściwego pliku w `docs/`. Pytaj Tadeusza o rzeczy większe niż 1 GB, płatne, wymagające konta i z niejasną licencją.

## Nagrania głosów

Folder `glosy/` (ElevenLabs) jest w tym prywatnym repozytorium. Przed upublicznieniem trzeba usunąć go z plików i z historii gita, bo nie wolno dać go na otwartej licencji: `docs/przed-upublicznieniem.md`. Nie wrzucaj surowych podejść ani klucza.

## Komendy

| Komenda | Co robi |
|---|---|
| `npm run data` | pobiera OSM (`data:fetch`) i buduje `public/data/city.json` (`data:build`) |
| `npm run data:build` | sama normalizacja, bez sieci (po zmianie `normalize.js`) |
| `npm run dev` / `npm run build` | serwer deweloperski / wersja produkcyjna |
| `npm test` | wszystkie testery po kolei; osobno: `test:geometry`, `test:walk`, `test:skate`, `test:traffic`, `test:domy` (można równolegle) |
| `npm run inspect` | krótkie podsumowanie surowych danych: zasięg ulic, tagi, najwyższe budynki |

Nie wczytuj `data/raw/osm.json` ani `public/data/city.json` do kontekstu (megabajty). Pisz skrypty wypisujące podsumowania.
Po każdej zmianie danych, landmarków, kolizji lub ruchu uruchom `npm test`.

## Przepływ danych

```
Overpass → scripts/fetch-osm.mjs → data/raw/osm.json (poza gitem)
        → scripts/build-data.mjs + src/data/normalize.js → public/data/city.json (w gicie)
        → src/data/load.js → applyLandmarks() → kolizje, siatki kafli, minimapa, nazwy ulic
```

Aplikacja nigdy nie odpytuje API.

## Moduły

- `config/area.js` – bbox, początek układu, bok kafla. `config/places.js` – start i miejsca, wokół których symulacja zagęszcza ludzi. `config/mapa.js` – miejsca podpisane na mapie w telefonie.
- `src/geo/` – projekcja i geometria 2D (bez zależności).
- `src/data/normalize.js` – wysokości, budynki i `building:part`, podparcie brył, ulice, zebry, drzewa. `furniture.js` – latarnie i zaparkowane auta, których nie ma w OSM (rozmieszczenie wymyślone, powtarzalne). `overlaps.js` – wykrywanie i rozsuwanie pokrywających się powierzchni.
- `src/world/` – `world.js` (kafle), `buildings.js` (siatki brył), `facade.js` (shader okien), `ground.js` (nawierzchnie), `surface.js` (faktury nawierzchni w shaderze), `roofs.js` (attyki, kominy, centrale), `furniture.js` (siatki aut i latarni), `trees.js` (instancing), `grass.js` i `flowers.js` z `flowers-atlas.js` (kępki trawy przy graczu, rabaty), `sky.js` (niebo, chmury, słońce, cienie, pory dnia), `noise.js` (wspólny szum GLSL), `shared.js` (uniformy zależne od pory dnia).
- `src/landmarks/` – rejestr i ręczne modele.
- `src/player/` – `controls.js` (wejście z DOM), `movement.js` (fizyka), `collision.js` (kolizje). Dwa ostatnie działają w Node i używa ich tester.
- `src/skate/` – `skater.js` (fizyka deski i trików, bez DOM), `tricks.js` (nazwy, punkty, lista wyzwań), `rider.js` (postać i deska), `session.js` (klawisze, kamera, wskaźniki, dźwięk). Miejscówka: `config/skate.js`. `zagroda.js` – skatepark Zagroda (obrys OSM, rampy, pady; jeden opis dla fizyki, kolizji i rysowania), `edges.js` – wszystkie krawędzie do ślizgu, także niskie bryły (0,25–0,8 m), murki i cembrowiny; `Skater.follow()` przenosi ślizg na sąsiednią krawędź.
- Sterowanie deską: `src/skate/gestures.js` – gesty prawej gałki bez DOM, wspólne dla pada, myszy i strzałek (progi w `GEST`, kształty w `SHAPES`). `input.js` zamienia urządzenia na wejście fizyki, `camera.js` to kamera (`CAM`), `spots.js` wyzwania i lekcje, `labels.js` nazwy przycisków, `fall.js` gleba, `src/player/gamepad.js` pad, `src/ui/menu.js` menu. Nowa sztuczka = wpis w `FLIPS` i `SHAPES` oraz test w `gesture-test.mjs`; poziomy trudności w `LEVELS`. Kąt startu w `SPOTS` jest jak w fizyce (`atan2(-fx, -fz)`), odwrotnie niż w kompasie. Po zmianie murków lub mebli uruchom `npm run test:skate`, bo wyzwanie może stracić krawędź. Zdarzenie `touch` = dotknięcie ziemi, `land` = policzona linia.
- Ślizgi, krawężniki i ruch deski: `src/skate/lock.js` – samoczynne wejście w ślizg (przewiduje tor lotu; zasięg w `LEVELS` i `SIMPLE`, sprawdza `grind-test.mjs`). `kerbs.js` – krawężniki dla deski z `tile.kerbs` (progi w `KERB`, sprawdza `kerb-test.mjs`); czuje je tylko deska, reszta chodzi i jeździ po y = 0, a start wyzwania nie może mieć krawężnika na rozbiegu. `flight.js` – fazy lotu i praca stóp jako ułamek lotu, bez three.js; nowy flip dostaje tam ruch stóp z `axis`, `dir` i `spin`. Obrót deski ma stałe tempo, więc animacja nie zmienia okien łapania. Płynność i lustro goofy sprawdza `ride-test.mjs` (`node scripts/ride-test.mjs <stare src>` mierzy starszą wersję).
- `src/traffic/` – `network.js` (graf dróg, torów i chodników), `traffic.js` (auta, tramwaje, piesi, światła; działa w Node), `models.js` (pojazdy), `render.js` (instancje). `src/people/` – `rig.js` i `clips.js` (szkielet i ruchy w teksturze), `miasto.js` i `obsada.js` (238 osób: siatki i role, `docs/ludzie.md`), `human.js` (tylko cień pod butami i rzeczy w dłoniach), `wardrobe.js` (opis roli osoby), `crowd.js` (tłum), `idlers.js` i `scenes.js` (goście ogródków, przystanki, sceny w stałych miejscach), `props.js`, `birds.js`, `extras.js`. `crew.js` – ludzie w pojazdach i na rowerach (`carCrew`, `busCrew`, `Riders`); po zmianie foteli w `CABIN` popraw też miejsca w `crew.js`. `src/audio-places.js` – nawierzchnia pod stopami dla dźwięku.
- Piesi: `src/people/walkers.js` (bez three.js, `sim.walkers`): `plan()` wybiera pas i tempo 10 razy na sekundę, `move()` prowadzi po ścieżce, `put()` rozmieszcza według `e.busy`; ruchliwe miejsca to lista `BUSY`. Przeszkodę bez kolizji zgłoś przez `post(x, z, r)`, zanim ktoś wejdzie na odcinek. `roles.js` – rola, wiek, tempo i szerokość z ziarna, wspólne dla symulacji i widoku. Chód w `clips.js` ma wersję krótkim krokiem (`low`, `SHORT`), miesza je `stride()` w `crowd.js`; nowy chód musi mieć prawdziwe `stride`, inaczej stopy się ślizgają. `iTurn` = skręt i pochylenie głowy, skręt tułowia (`gaze()`). W `person()` nie zmieniaj kolejności losowania, bo zależy od niej deskorolkarz. Walizkę w `rzeczy-siatka.js` i ruch `TOW` zmieniaj razem. `gateWalk()` w `network.js` łączy otwarte bramy z chodnikiem.
- Zatory pieszych (`walkers.js`): `drozny(e)` raz sprawdza, czy odcinkiem da się przejść (`e.shut`), `detour()` zwraca 1 (objazd), 0 (droga wolna) lub −1 (nie ma jak), wtedy `wroc()` przepina osobę na najbliższy odcinek w zasięgu wzroku (`prosto()`), a jak go nie ma, osoba stoi (`czeka`) zamiast dreptać. `ciasno()` pozwala się przecisnąć obok idących, nigdy obok stojących. Sieć nie może mieć dwóch identycznych odcinków (`once` w `network.js`), bo ludzie krążą między nimi. Po zmianie: `npm run test:chodzenie` (miary na 100 osobominut, `--gdzie` wypisuje miejsca).
- `src/data/props.js` i `street.js` – wyposażenie ulic: prawdziwe z OSM, a ogródki i miejscówka wymyślone. `src/world/`: `details.js` (gzymsy, dachy spadziste), `balconies.js`, `signs.js` (witryny z wnętrzem, szyldy, markizy), `wires.js` (trakcja), `parts.js` (klocki modeli).
- Ulica z bliska: `src/data/streetscape.js` (krawężniki, znaki, tablice, włazy), `src/world/street.js` (wyposażenie), `print.js` (atlas nadruków), `hedge.js` (żywopłoty).
- Jezdnia: `src/data/kerbs.js` (pole odległości, krawężniki, zalewanie szczelin), `src/data/markings.js` (linie, strzałki, linie zatrzymania z `lanes` i `turn:lanes`), `src/world/markings.js` (rysowanie). W kaflu: `paint`, `arrows`, `stops`, `fillers` (łaty asfaltu), `sedum` (rozchodnik), `guard` (perony omijane przez słupy); w drodze `f` (płaskie końce) i `wr` (zużycie przed światłami); w ścieżce `e` i `r` (odcinki przez trawnik i przejazd).
- Chodniki i trawniki: strefy nawierzchni ulic w `PAVING` (`surface.js`), kod 7 w siatce krawężników to opaska z kostki. `src/data/lawns.js` (`edgeLawns`) liczy obrzeża trawników na końcu `applyLandmarks`, więc landmark usuwający trawnik lub alejkę musi działać wcześniej. `offRails` w `street.js` odsuwa meble od szyn; latarnie parkowe dodaje punkt 11 w `streetscape.js`; puste stanowiska parkingu to `tile.bays`.
- Rozmieszczenie: `src/data/placement.js` – `settle()` przesuwa lub usuwa wszystko, co stoi w jezdni, torze, bryle, murku lub innym przedmiocie, a `clashes()` sprawdza to w `test:geometry`. Landmark dodający bryły lub wyposażenie musi działać przed `settle(city)`. Nowy typ `PROP` potrzebuje obrysu w `FOOT` i miejsca w `ORDER`; bez wpisu w `ORDER` zniknie z miasta. Słupy trakcji są w `tile.poles`, `wires.js` tylko je rysuje.
- Metro Świętokrzyska i windy: `landmarks/metro-centrum.js` (`SHEDS`, `LIFT_IDS`, `SHAFTS`). Schody w ziemi: `landmarks/schody.js` (`WELLS`); głębię udaje shader, nie trzeba otworu w masce, a zejść się nie da.
- Elewacje: `src/data/facades.js` opisuje ściany brył: `f` strona (ulica/podwórko), `e` epoka, `fl` kondygnacje, `ad` adres, `rm` dach, `m` mansarda; poprawki ze zdjęć w `KNOWN`. Atrybut `aFace` czyta `facade.js`; siatki bez niego (detale landmarków) idą starszą ścieżką shadera.
- Światło: `src/world/light.js` – model wspólny dla wszystkich materiałów Lambert i Phong (podmienia `THREE.ShaderChunk`): miękkie cienie, światło pośrednie, latarnie, mgiełka, krzywa tonalna. `LightMaps` liczy mapy z góry (wysokość, odsłonięcie nieba, odbicia, lampy) po zbudowaniu miasta. Nowy materiał dostaje to światło sam. Po `lights_fragment_begin` są dostępne `kwP`, `kwN`, `kwLit`, `kwSky`, `kwLampLight`, `kwLampDir`. Pory dnia stroi się w `TIMES` (`sky.js`).
- Dół i góra: `src/landmarks/patelnia.js` – zagłębiony plac przy metrze Centrum i tuby wejść (`pitY(x, z, under)` = wysokość dna, ścieżki dolne w `city.lowPaths`). `src/landmarks/wiadukt.js` – wiadukty al. Jana Pawła II: droga z `up` leży na pomoście, `onDeck()` daje wysokość i pochylenie pojazdu (`c.y`, `c.tilt`). `city.solids` = bryły tylko do kolizji.
- Rondo Dmowskiego i plac Centralny: `decor/rondo.js` (Rotunda, Novotel, Metropol; ścianę Rotundy dla kolizji daje `rotundaWall()`, bo szkło nie jest bryłą), `decor/szyldy.js` (duże szyldy z jednego atlasu, nowa nazwa = wpis w `ROWS`), `landmarks/plac-meble.js` (miejsca i kolizje wyposażenia placu) i `decor/plac-meble.js` (rysowanie). Nawierzchnie placu mają `renderOrder` od −45,9 do −45,6, tuż nad ścieżkami z `LAYERS`: po dodaniu warstwy sprawdź je. `userData.lod = { at, near, far }` działa też na siatkach z `decor/`.
- Plac Centralny i muzeum: `landmarks/plac-meble.js` ma `MEBLE` (miejsca i kolizje), `TABLE` i `onPlac(u, v)` w osiach trybuny (u na południe, v do Pałacu); rabaty górnego placu (`MEBLE.beds`) są wyjmowane z trawników i rysowane jako żwir. `landmarks/muzeum-sztuki.js`: `NOTCH`, `FIELD`, `PORTAL`, `STRIPS`, `TRYB` (trybuna), `MASTS`, `hoarding(i)` i `HOARD_H` (parkan budowy TR); głębokości wykopu to `LEVELS` w `decor/plac-centralny.js`. Pomniki: `landmarks/pomniki.js` i `decor/pomniki.js`; `SHOW_NEON` włącza neon „Warszawa”.
- Dworzec Centralny: `landmarks/dworzec-hala.js` to jeden plan hali dla kolizji i rysunku, w osiach u (wschód) i v (południe): `RIMS` i `HOLES` krawędzie antresoli, `BLOCKS` lokale, `UNDER`, `DECK`, `RAIL` wysokości. Wnętrze rysuje `decor/dworzec-hala.js`, napisy `decor/dworzec-druk.js`. Układ pochodzi ze źródeł w `docs/referencje-dworzec.md`; nie zmieniaj go bez zdjęcia. Ściany lokali mają od zewnątrz skórkę `lobby`, więc druk i okienka wysuwaj o co najmniej 0,14 m. `taxiRank(city)` musi iść po `settle(city)`. Złote Tarasy: `decor/tarasy-dach.js` (siatka i wnętrze w shaderze), `decor/tarasy-szyldy.js`.
- Przejścia podziemne: `src/underground/` – `levels.js` (format kawałków, kolizje), `przejscie.js` (układ: `EXITS`, `COLUMNS`, `LOW`), `plan.js` (całość, `AREA` = zasięg światła), `render.js` (wygląd; `what()` decyduje, co stoi na ścianie), `druk.js` (szyldy i reklamy), `light.js` (oprawy), `index.js` (widoczność, `underground.add`). Pole `rail` kawałka to wysokość murka przy otworze (`false` usuwa go z kolizji), `gutter` to rynna dla rowerów. Otwór z `walls: false` dostaje portal od strony korytarza; jeśli z dołu widać czerń zamiast miasta, brakuje portalu w `gates`. `teleport` z y > 0 włącza lot, pod ziemię podawaj y < 0. Po zmianach uruchom `npm run test:walk` i `npm run test:metro`. Źródła: `docs/referencje-podziemia.md`.
- Kilka stacji metra: rama (`lineFrame`, `arcFrame` w `metro-frame.js`) i układ (`CENTRUM` w `metro-sim.js`) idą parametrem do `Mesh3`, `Prints`, `Trains`, `MetroSim` i `machines`; bez parametru liczą dla Centrum. Peron wyspowy wymaga `side` w `tracks`. Świętokrzyska: `docs/referencje-metro-swietokrzyska.md`.
- Metro Centrum: `src/underground/metro-frame.js` ma osie stacji (s wzdłuż torów na południe, t w bok, wschód dodatni) i poziomy `Y`. `metro-plan.js` to dane bez three.js (posadzki, schody, bramki, windy, lampy), `metro-sim.js` rozkład, bramki, windy i `events` dla dźwięku. Rysują: `metro-build.js`, `metro-mesh.js` (kody `K` wspólne z przejściem, nie zmieniaj znaczenia), `metro-print.js` (nowy napis lub reklama: `put()`; „atlas za mały” = zwiększ `H`), `metro-trains.js`, `metro-people.js`; składa `metro-view.js`. Trasy podróżnych: `metro-routes.js`; po każdej zmianie w `src/underground` uruchom `npm run test:metro`. W `landmarks/schody.js` `MUZEUM` to prawdziwe zejścia, `FAKE()` złudzenia w shaderze. Źródła: `docs/referencje-metro-centrum.md`.
- Obsada: `src/people/obsada-spis.js` i pliki w `public/miasto` są generowane (`scripts/miasto.mjs` z Przymiarki-15, `scripts/grubosc.mjs`, `scripts/rowery-dane.mjs`). Wygląd osoby wynika zawsze z numeru `who.osoba`; nic nie losuje twarzy ani ubrań. Nowa stała postać = wpis w `STALI`. Dawne modele leżą w `archiwum/ludzie` i nie wolno ich importować (`npm run test:obsada`).
- Słupki uliczne: `src/world/slupki.js` (`POST`, `postMaterial`, `postLean`), źródła w `docs/referencje-slupki.md`. Części rozpoznaje shader po kolorze wierzchołka (żółty = kula), więc po zmianie kolorów sprawdź progi `sBall` i `sGrit`.
- Metro Świętokrzyska: `src/underground/swieto-plan.js` (dane w osiach `M1` i `M2`: `ENTRANCES`, `GATES`, `LIFTS`, `COLS`, `SHOPS`), `swieto-build.js` (wygląd antresoli), `swieto-m1.js` (peron M1), `swieto-m2.js` (peron M2 i łącznik), `swieto-view.js` (scena, pociągi). Po zmianie wejść usuń osierocone wlepki (`npm run test:graffiti` je wypisze). Światło: `AREA3` w `plan.js`, trzeci obszar mapy w `light.js`. Zadaszenia z `SHEDS` stoją nad prawdziwymi schodami: po zmianie `entrance()` sprawdź `open`, bo otwór nie może sięgać za tylną ścianę budki. Jak dopisać peron: `docs/referencje-metro-swietokrzyska.md`.
- Podróżni w metrze: `metro-people.js` działa dla każdej stacji, a trasy, drzwi i miejsca czekania to opis `ROUTES` (`metro-routes.js` Centrum, `swieto-routes.js` Świętokrzyska; `R(t)` = odległość od toru, `T(strona, r)` odwrotnie). Trasy przechodzi bot w `swieto-test.mjs`. Dźwięk stacji idzie po `current.sim` i `current.more`; nowa linia potrzebuje w opisie `y` i `area`. Sygnał drzwi: `sygnalMetra`, stary skład `sygnalMetra:seria81` (z trzaskiem drzwi).
- Strop pod ziemią jest twardy dla deski: `Skater.head()`, próg `TUNE.bonk`, wzrost w locie `TUNE.tuck`; pilnuje tego `sufit-test.mjs`. Czoło stropu na uskoku musi patrzeć w stronę wyższego sufitu (`heads` w `metro-plan.js`), inaczej przez szparę widać miasto.
- Podwórka: `src/data/podworka.js` (`ITEMS`, `SIZE`, płotki, nadruki; wspólne dla siatek i kolizji) i `src/world/podworka.js` (modele). Nowy przedmiot = wpis w `ITEMS`, model w `MODEL`, bryła w `yardSolids`. `src/world/drobiazgi.js` – rzeczy na balkonach, klimatyzatory, rury (tylko w `inQuarter`). `src/landmarks/kwartal.js` – Kaskada, przychodnia, wykusze Siennej 45.
- `KNOWN` w `facades.js` przyjmuje też `h` (wysokość w m), `fl`, `roof: [materiał, kolor]`, `blind` (numery ślepych ścian) i `x` (`cy`/`cb` kolor od podwórka i ścian ślepych, `sd` ziarno wzoru, `bal` balkony 0/1, `bc` ich kolor); `over: 2` zawsze zastępuje kolor z OSM. Potem `npm run data:build`.
- Gotowe modele mebli (stoliki, ławki, tablice, donice): `src/world/gotowe.js`, pliki robi `scripts/modele/`, opis i źródła w `docs/modele.md`. Modele 3D bierzemy gotowe (Poly Haven, Sketchfab CC BY lub CC0), nie budujemy od zera.
- Bramy: `src/data/bramy.js` – otwarte przejścia pod budynkami (`GATES`). `openGates()` dopisuje bryle `b.gaps`; `buildings.js` pomija tam ścianę, `collision.js` dzieli bryłę (`splitGate`), wnętrze buduje `src/world/bramy.js`. Działa tylko dla brył z jednym pierścieniem, stojących na ziemi.
- Złota, Chmielna, Zielna: `src/landmarks/zielna.js` i `srodmiescie.js` (pierzeja Zielnej, Relax, pawilony, Emilii Plater 36, maszty Pasażu Wiecha). `decor/sciana.js` (`Wall`) rysuje okna, łuki i gzymsy na jednej ścianie; współrzędne ścian bierz z `city.json` co do centymetra. Zmyślone reklamy: `decor/srodmiescie.js` (`CELL`, `ADS`).
- Ulice okalające kwartał: kolory i piętra w `KNOWN` (także `flat: 1` = dach płaski mimo `roof:shape`; `h` obejmuje wszystkie bryły grupy, też słupy podcieni), skórki w `src/landmarks/obwod.js` (`OBWOD`, poprawki brył w `trimObwod`), ozdoby w `decor/obwod.js`. Ozdobę dachu stawiaj na wysokości okapu (`y1 − rh`), nie kalenicy, bo zawiśnie w powietrzu. Różne kolory brył jednej grupy na tej samej wysokości dachu migoczą: podnieś jedną o 3 cm.
- Witryny i szyldy: `src/world/shopfront.js`, dwie siatki na kafel: `lokale` (do 300 m) i `lokale drobne` (do 110 m). `ROWS` w `shops.js` to grupy z wymyślonym ciągiem witryn (`step`, `h`).
- Pałac Kultury: bryły i wymiary w `landmarks/palac-kultury.js` (`DRUM`, `ENDS`, `WINGS`, `GATES`), wieża i shader kamienia w `decor/palac-kultury.js`, pozostałe strony w `decor/palac-boki.js`, napisy w `palac-napisy.js` (`SIGNS`), posągi i kolumny w `palac-rzezba.js`. Znaczniki `TAG` (czwarta liczba `aWall`, od 2 w górę) mówią shaderowi, co jest gładkie, a co wnętrzem portyku, loggią lub kloszem. `clearPalac(city)` czyści dane OSM wokół Pałacu: nowe schody lub taras dopisz do `inside`.
- Fontanny: `src/data/fountains.js` (które obrysy wody z OSM dostają cembrowinę; jeden opis dla kolizji, rysowania i dźwięku; z czaszą: lista `BOWL`) i `src/world/fountains.js` (woda i krople w shaderze). Alejki w parkach mają nawierzchnię z tagu `surface` (`s` w `paths`: `a` asfalt, `k` kostka, `g` ziemia).
- Zieleń: `trees.js` podmienia przy kompilacji teksty `kwSun`, `kwAmbient` i `kwLamps` z `light.js` i używa `kwFoliage`; po ich zmianie sprawdź korony o trzech porach dnia. Karty liści są ułożone od najważniejszych, więc dalszy model to początek bliższego. `KNOWN` w `trees.js` i `flowers.js` to gatunki i rabaty z OSM; `TREADS` w `grass.js` to przedepty.
- Szkło: `src/world/glass.js` – wspólny GLSL odbić, wnętrz i świateł w oknach dla `facade.js` i `decor/skorki.js` (wstawiać po `<lights_pars_begin>`). `glass-kinds.js` – rodzaje szkła (`GLASS`, `KINDS`), bez three.js, bo czytają go dane i testy; skórka podaje rodzaj w `kind`. `aGlass` ma 4 składowe, w czwartej są spakowane rodzaj szkła, przęsło i kondygnacja. Odbicia idą po mapie wysokości `kwOpen.w` z `light.js`, a niebo z uniformów kopuły (`bindGlass`), więc przed zbudowaniem map światła szyby odbijają samo niebo. Pętle w shaderze szkła mają stałą liczbę kroków (zmienna kosztowała 1,5–4 ms), a zmiany tylko dla nocy zależą od `gDark()`. Skórki są łączone w pola 260 m i mają `renderOrder` −0,5. `aSkin` mają też siatki ludzi: skórki budynków rozpoznawaj po `aGlass`.
- Przyziemia wieżowców: opcja `lobby` w skórce (`landmarks/skorki.js`), wejścia w `DOORS` (`landmarks/wejscia.js`); lokale i ogródki sprzed drzwi znikają same.
- Pojazdy: `src/world/vehicle.js` (materiał i narzędzia), `cars.js` (`TYPES`, `CarFleet`, `parkedCars`, wspólne dla zaparkowanych i jadących). Nowe auto osobowe = gotowy model ze Sketchfaba (CC BY lub CC0; Claude szuka, Tadeusz pobiera GLB) przerobiony w `scripts/auta`: wpis we `flota.mjs` i `atlasy.json`, `atlas.py`, `gotowe.mjs`, `spis.mjs` (robi `src/data/auta.js`), potem udział w `SHAREOF` i `MIX`. Pliki czyta `src/world/nadwozia.js`: cztery wersje z bliska według ustawienia grafiki i trzy dalsze poziomy. Loga prawdziwych marek zastępują parodie. Opis i autorzy: `docs/modele-aut.md`. Ulice z gęstszym ruchem wyznacza `onMain` w `network.js`. `Traffic` potrzebuje `wall(x, z, r, y)`, bo tory pasów odsuwają się od ścian. Auta pojawiają się i znikają tylko tam, gdzie `sim.seen(x, z)` zwraca false; auto czekające poza mapą ma `away` i współrzędne 1e6.
- Tramwaj `rotem` pochodzi z gotowego modelu: `scripts/pojazdy/tramwaj.mjs` → `public/modele/pojazdy/tramwaj.dat`, wymiary, drzwi i przeguby w `src/data/tramwaj.js` (wspólne dla modelu, ruchu i pasażerów). Wspólne narzędzia cięcia siatek: `scripts/pojazdy/wspolne.mjs`.
- Komunikacja: `src/traffic/lines.js` – linie i kierunki według ulicy (`corridor`, `pickLine`), słupki `BUS_STOPS` z OSM; nowy napis = wpis w `BOARDS` (najwyżej 64). `src/traffic/doors.js` – położenia drzwi, podłogi i miejsca, wspólne dla modeli, symulacji i pieszych (`doorsOf`, `doorsOpen`, `freePlaces`, `getOn`, `getOff`, `v.busy`); po zmianie foteli w `crew.js` sprawdź `PLACES`. Taksówka to znacznik `taxi`, a jej warunek w `parkCars` powtarza `dworzec-hala.js`. Stan pojazdu w shaderze pakuje `flags()` w `vehicle.js`. `putCar()` nie wstawia auta bliżej niż 14 m przed światłami. `sim.share.cars` ogranicza liczbę aut, `CarFleet.detail` zasięg szczegółów.
- Szybkie auta (raz na 4–8 min, `?szybkie=1|2|3` = przejazd po 5 s): `src/traffic/szybkie.js` (`FAST`: osiągi; wybór miejsca, wyprzedzanie, obroty silnika), nadwozia `src/world/szybkie.js` (`SPORT`: `draw` na płótnie, `more` części), dźwięk `src/audio/szybkie.js` (`ROAR`; pętle z `scripts/silniki.py`), dym `src/traffic/spaliny.js`. To zwykłe auto z `Traffic` ze znacznikiem `kind.fast`; w `gap()` i `stepCar()` patrzy dalej i mocniej hamuje. Po zmianie: `node scripts/szybkie-test.mjs 15`.
- Dalekie tło: `config/far.js`, `src/world/far.js`, `far-mesh.js`, `far-landmarks.js`, dane `public/data/far.bin` (`npm run data:far`). Pierwszy pas używa `buildBuildings` i `buildTrees`, więc zmiany tam widać też w tle.
- `src/data/shops.js` – prawdziwe miejsca i branże lokali z OSM pod zmyślonymi nazwami; stała sieć ma stały odpowiednik w `CHAINS` (Żabka → Ropucha). Prawdziwe marki nie mogą trafić do `city.json`. Zapis: `sh` w bryle (czwórki x, z, kąt·1000, numer w `city.names`), więc lokal znika razem z bryłą zastąpioną landmarkiem. Odświeżenie samych lokali: `node scripts/fetch-osm.mjs shops`.
- `src/post.js` – etap końcowy: AO z głębi, poświata, korekcja barw. `quality.js` wyłącza AO na najniższej rozdzielczości. `src/geo/grid.js` – siatki przyspieszające budowanie danych.
- `src/landmarks/decor/` – detale landmarków, których nie zapiszą bryły (`rzezbiarz.js` = narzędzie, `iglica.js`, `zagroda.js`, `plac-centralny.js`…); `src/landmarks/skorki.js` i `decor/skorki.js` – elewacje nakładane na bryły z OSM; źródła zdjęć w `docs/referencje-*.md`; `src/audio.js` – dźwięk syntezowany.
- `src/ui/` – HUD, minimapa, nazwy ulic. Nie zna three.js.
- `src/quality.js` – obniża rozdzielczość, gdy klatki trwają zbyt długo.

## Układ współrzędnych

Metry. **x = wschód, z = południe, y = góra**, ziemia na y = 0. Punkt (0, 0) to `AREA.origin`, niezależny od bboxa.
Yaw w konfiguracji i adresie URL: stopnie zgodnie z zegarem od północy. W kodzie three.js `rotation.y = −yaw`.
Pierścienie: zewnętrzny ma dodatnie `signedArea` w (x, z), dziury ujemne; od tego zależą normalne ścian.

W `city.json` współrzędne i wysokości są w **centymetrach** (liczby całkowite). Bryła:
`id`, `g` grupa (obrys nadrzędny), `s` styl, `y0`/`y1` dół/góra, `r` pierścienie `[x,z,x,z…]`, opcjonalnie `n` nazwa, `c`/`rc` kolor ścian/dachu,
`k` wiata, `rs`+`rh` dach: ostrosłup `p`, kopuła `d`, dwuspadowy `g`, czterospadowy `h`, `w` przedziały wysokości ścian po usunięciu wspólnych krawędzi, `loft` zmienny przekrój.

Poza bryłami kafel ma m.in. `props` (piątki: typ, x, z, kąt·1000, długość; typy w `PROP`), `lamps`/`parkLamps`/`cars` (trójki), `fences`, `slabs` (perony); miasto ma `signals` i `skate`.

Style: 0 szkło, 1 tynk, 2 kamień, 3 handel, −1 gładka ściana, −2 świeci nocą.

## Zasady, które łatwo zepsuć

- **Nawierzchnie** leżą na y = 0 i nie zapisują głębi. Kolejność wyznacza `LAYERS` w `ground.js` (`renderOrder`). Nie podnoś warstw o milimetry, bo zaczną migotać.
- **Ziemia nie zasłania**, więc nic nie może schodzić poniżej y = 0. Wyjątki: niecki Zagrody, patelnia i tuby metra, czyli bryła z polem `pit`, rampy i niewidoczna maska głębi z otworami (`renderOrder` −1). Nowy dół blisko patelni trzeba dopisać do otworów jej maski, inaczej go zasłoni.
- **Kolejność wierzchołków**: nawierzchnie rysują się tylko od góry, więc trójkąt w (x, z) musi patrzeć w górę. Odwrócony znika bez błędu.
- **Krawężnik** jako jedyna nawierzchnia zapisuje głębię. Krawędź wyższa niż 0,4 m, z której można zejść bokiem, potrzebuje murka. Murki mają min. 0,45 m, bo niższe dawały przenikanie w teście chodzenia.
- **Światła** w `city.signals` są cofnięte przed przejście (`before` w `street.js`); linie zatrzymania i auta biorą je z tego samego miejsca.
- **Faktury**: warstwa `plaza` leży nad `path`, a ścieżki mają fakturę tła (`walk`), więc zmiana `SLAB` lub `BASE` musi objąć oba. Zużycie asfaltu siedzi w kolorze wierzchołka (b/r > 1), dlatego kolor jezdni nie może być niebieskawy.
- **Peron** rysuje `platform()` w `ground.js` w siatce krawężników (kod 6). Rozchodnik musi być w tym samym kaflu co szyny.
- **Liczba obiektów** kosztuje więcej niż rozdzielczość. Po wczytaniu `World.joinGround()` łączy nawierzchnie w bloki 3 × 3 kafle; nowa nawierzchnia musi mieć te same atrybuty w każdym kaflu, inaczej się nie połączy.
- **Meble przy peronach** mają kolizję liczoną od poziomu peronu (`slabHeight`), inaczej da się wejść na ławkę i wpaść w nią przy zejściu.
- **Detale landmarków** dochodzą po kaflach: zrzuty rób dopiero, gdy `__app.far?.ready`.
- **Wąskie uskoki ścian** mają zero przęseł (`ua === ub`). Nie pomijaj takich odcinków, bo w ścianach powstaną dziury.
- **Pętle po długości ściany** muszą znieść ścianę zerowej długości (NaN zawiesza kartę).
- **Cienie**: dwa okna. Bliskie (`sky.near`, ±46 m, natężenie 0, służy tylko do cienia) odświeża się co drugą klatkę. Dalekie (`sky.sun`, ±320 m, w locie ±900 m) odświeża się co 40 m ruchu, na ziemi bez pojazdów, ludzi i drobnych mebli. To, co stoi, trafia do zapamiętanej mapy (`Sky.castShadows`), a potem dorysowują się tylko ruchome: po zmianie nieruchomej siatki bez wymiany geometrii wywołaj `sky.refresh()`. Nocą cieni słońca nie ma. Oba okna nigdy nie liczą się w jednej klatce. Siatka z `lod.at` ≤ 300 nie rzuca cienia w oknie dalekim, poza nazwami od `drzewa`.
- **Pule**: `World.gather()` zbiera powtarzalne modele z kafli, a `fill()` wypełnia je kaflami w kadrze (`view.js`). Oryginały na warstwie 1 służą tylko cieniom, więc nie używaj jej do niczego innego. Auta mają cztery poziomy (`lods`); w puli `count` to auta w kadrze, `total` razem z zaparkowanymi poza kadrem, tylko do cieni.
- **Podziemia**: obiekt leżący wprost w scenie dostaje `userData.place = 'below'` albo `'both'`, a poziom ustawia `world.setLevel('up' | 'both' | 'down')`. W trakcie `render()` nic nie dodawaj do sceny.
- **Obliczenia w wierzchołkach** są drogie, bo scena ma ich ponad 10 mln: współrzędne cienia liczy `light.js` w pikselach (`kwMatA`, `kwMatB`). `trees.js` podmienia dosłowne teksty `kwLit = kwSun(kwN)` i `= kwAmbient(kwP, kwN)`; zmieniaj oba pliki naraz.
- **Bufor główny** w `post.js` jest 8-bitowy i musi mieć `internalFormat = 'RGBA8'`, inaczej kopiowanie z MSAA zawodzi.
- **Wzory w shaderach** muszą zanikać z odległością (`fade()` w `surface.js`, `detail` w `facade.js`), inaczej migoczą.
- **Daleki plan**: `userData.lod` na siatce i `World.updateLod()` podmieniają drzewa na prostsze i chowają auta.
- **Auta** mają kolizje (`carSolid`), latarnie i drzewa nie.
- **Rampy**: bryła z polem `ramp(x, z)` = wysokość powierzchni. `floor()` po niej prowadzi, `slope()` daje nachylenie, a ścianą jest tylko z boku. Chodzenie i deska używają tego samego.
- **Kolizje**: krok w `move()` musi być krótszy niż promień gracza.
- Panel przeglądarki w tle dusi `requestAnimationFrame`; wydajność mierz czasem `render()` + `readPixels()`, a nie liczbą klatek.

## Zasady z ostatnich etapów (grudzień 2026)

- Postawy ślizgu są w `STANCE` (`src/skate/pose.js`, klucz = id z `GRINDS`), manuali w `manualPose()`. Nowy ślizg = wpis w `GRINDS` i `STANCE`.
- Styk ciała z ziemią przy glebie liczy `Rider.settle()` ze skrajnych wierzchołków siatki (`touchPoints`). Po zmianie ubrania deskorolkarza popraw tę listę; pilnuje tego `ride-test.mjs`. `fall.more` wydłuża leżenie przy szybkiej glebie, klatki w `fall.js` są pisane dla `more = 0`.
- Nowa tekstura: plik 1024 × 4096 (format w `docs/tekstury.md`), wpis na końcu `LAYERS` w `textures.js`; numery warstw są wpisane w `surface.js`, więc kolejności nie zmieniaj. Materiały ścian z własnym odcieniem robi `scripts/tekstury/sciany.py`, a nakłada `texSkin()` w `facade.js`; układ, którego nie wolno przesuwać (cegły, płyty, kafelki), podaj z `grid = true`. Przy „Teksturach” poniżej „pełne” warstwy mają bok 512.
- `kwSun` w `light.js` wygasza słońce na ścianach prawie równoległych do promieni; właściwe cienie liczy `kwSunFull`.
- Na bokach krawężników faktury licz z `kp` (`surface.js`), nie z `gp`, bo zostają pionowe smugi.
- Po usunięciu pola z atlasu reklam sprawdź nazwy (`nazwy.mjs`): nieznana nazwa nie daje błędu, tylko losowy plakat. Fakty na reklamach muszą mieć wpis w `docs/grafiki.md`; marki są zmyślone. `src/data/grafiki.js` jest generowany.
- Menu (`src/ui/menu.js`) samo buduje podpowiedzi w stopce według ostatnio użytego urządzenia; `redraw()` nie może przewijać listy ani tworzyć przycisków od nowa.
- Oznaczenie `cost` w `src/graphics.js` musi wynikać z pomiaru czasu karty, pary na przemian; czas `render` + `readPixels` pod obciążeniem kłamie.
- Tryb automatyczny mierzy dopiero po `settled` i wczytaniu tekstur; do zrzutów i pomiarów ustaw `__app.graphics.use('wysoka')`.
- Schody dla deski: `collision.stairs(x, z, y)`. Stopnie to kawałki podziemi z `ramp.n` lub `ramp.carry`, bryły ze `stairs: true` i opcja `stairs` w `createKit`. Nowe schody bez znacznika są dla deski pochylnią.
- `src/skate/rails.js` – poręcze przy schodach (`y` na początku, `y2` na końcu). Po zmianie poręczy lub schodów popraw je tam i uruchom `npm run test:skate` oraz `node scripts/grind-test.mjs`.
- `src/skate/stand.js` – miejsce i kierunek po glebie lub wejściu na deskę; `enter`, `leave` i znacznik niosą wysokość.
- `levels.gaps` w `plan.js` to balustrady schodów ruchomych: wycinają z kolizji tylko pokryty nimi kawałek ściany.
- Wsiadanie: `boarding.js` prowadzi pasażera także w środku pojazdu (stan `inside`, metoda `ride`); miejsca to listy z `crew.js`, podstawiane przez `board.crew` w `crowd.js`. W testach w Node ten stan nie powstaje, więc zmiany w nim trzeba sprawdzić w grze.
- Nowe pole osoby w `walkers.js` dopisz też do `BLANK`. `Walkers.wet()` liczy zapas także na krawędzi peronu i pasów, `Ground.at()` tego nie robi.
- `stride()` w `crowd.js` pilnuje, żeby stopa podporowa się nie ślizgała; przesunięcie obrazu `ox`, `oz` dodaje tylko tłum uliczny (`glide`), bo w metrze `a.x` jest stanem ruchu.
- Nowe pole auta, tramwaju lub pieszego dopisz do `CAR`, `TRAMCAR` (`traffic.js`) albo `BLANK` (`walkers.js`); dopisywane w locie spowalnia każdy odczyt.
- `CollisionWorld.room` i `Ground.spot` pamiętają wynik dla pól 0,5 m. Bryły dodawaj przez `add`, a po dodaniu nie zmieniaj ich obrysu; `off` wolno przełączać.
- `sim.seen` rozstrzyga, gdzie coś może się pojawić lub zniknąć; `sim.sighted` (pamięta wynik 6–9 klatek) służy tylko do rzadszego liczenia.
- Materiały dodane po wczytaniu miasta przygotuj przez `world.warm(renderer, camera, post.main)`, inaczej pierwszy widok zatnie grę.
- `traffic-test.mjs` ma opcje `--po-kolei` i `--kadr`; po zmianie w ruchu lub u pieszych uruchom też `--kadr`.
- `LightMaps.lamps()` zbiera też oprawy landmarków: siatka z `lampMaterial`, która nie jest instancjami, świeci na otoczenie wierzchołkami o R > 2 (wysokość 2,2–13 m). Materiał rozpoznaje po tekście `bool head = vColor.r > 2.` w `furniture.js`; po jego zmianie popraw `glowing()` w `light.js`.
- Smugi latarni na nawierzchni to piąta liczba w `GLOSS` (`surface.js`); licz je z prawie płaskiej normalnej `Ns`, bo pełna faktura iskrzy w ruchu.
- Kamień Pałacu: płytki dostają ściany rozpoznane po kolorze wierzchołka (`mur` w `decor/palac-kultury.js`), więc po zmianie `STONE`, `RIB` lub `TRIM` sprawdź próg.
- Domy Centrum: `src/data/domy-centrum.js` to jeden spis najemców, lokali, plansz i szyldów. Reklama może tam wisieć tylko dla sklepu z tego samego budynku (`npm run test:domy`). Po zmianie lokali uruchom `npm run data:build`.
- Marki są parodiami: ta sama sieć ma wszędzie tę samą nazwę i znak (`ZNAK`, `MARKI`), a tabela jest w `docs/grafiki.md`.
- `src/data/grafiki.js` jest generowany: zmieniaj `scripts/grafiki/spis.json` i `grafiki-dane.js`, potem `python3 scripts/grafiki/atlas.py`. Surowe obrazy leżą poza gitem w `robocze/grafiki`.
- Siatki na ścianach domów: `SIATKI` w `grafiki-dane.js`, rysuje `decor/siatki.js`; przy balkonach odstęp 1,35 m.
- W jednoliniowych pętlach i shaderach nie wstawiaj komentarza `//`, bo połknie resztę linii.
- Wysokość lądowania: `TUNE.maxDrop` (6 m od wybicia do ziemi), a `s.deep` (0–1) zwęża kąty i pogłębia ugięcie od ok. 3,6 m spadania. `TUNE.tuck` to wzrost skulonego jeźdźca przy opadaniu poniżej ulicy; od niego zależy, czy mieści się pod nadprożem przejścia.
- `hallSpots` w `light.js`: szklane hole (`lobby`) dopisuje `decor/skorki.js`, nocą świecą na chodnik.
- Barwę asfaltu ustala mnożnik na początku `asphalt` w `surface.js`, a nie kolor `road`, bo b/r wierzchołka niesie zużycie.
- `src/skate/leap.js` – pomoc przy skoku nad schodami: próbne loty liczą dobrą prędkość z geometrii, `leap` w `LEVELS` to [odległość od krawędzi, najsłabsze wybicie], `LEAST` najmniejsza część potrzebnej prędkości. Działa tylko tam, gdzie `collision.stairs()` zna stopnie.
- Sieci sklepów: `src/data/sieci.js` (wzorzec z OSM → nazwa, kolory, znak); znaki rysuje `scripts/grafiki/parodie.py`, a reklamę w witrynie wskazuje `MARKI` w `grafiki-dane.js`.
- `src/main.js`: `underground.keep(...)` musi stać w osobnej linii; w komentarzu gracz znika pod ziemią (pilnuje `test:znika`).
- Gra zaczyna się o złotej godzinie; do porównań i pomiarów zawsze podawaj `&pora=day|golden|night`.
- Meble nie stoją w pasie przejścia: `src/data/przejscia.js` liczy pas, `settle()` go pilnuje (`LANE`: które meble i jak daleko wolno odsunąć), `blocked()` sprawdza w `test:geometry`. Miejsce urządzone ręcznie dopisz do `CELOWE`, mebel rozmowy lub scenki do `ROZMOWY`.
- `src/audio/skaterzy.js` (`Ekipa`): dźwięki desek skaterów z flag stanu toru (LOT 1, GLEBA 2, PCHA 4); po zmianie flag w `src/people/skaterzy.js` popraw też ten plik. Krzesła i naczynia odzywają się tylko przy stolikach `PROP.CAFE` i ruchu `barista` (`src/audio/street.js`).
- Skater gracza (`loki`) pobiera się przed pierwszą klatką i wchodzi do gry zaraz po niej (`src/main.js`); nie przenoś tego za wczytywanie miasta, bo gracz zobaczy postać zastępczą.
- `npm run test:shadery` szuka kodu połkniętego przez `//` w napisach z GLSL.
- Rozmowy (`src/audio/lektor.js`): do `REST.chorus` naraz wokół gracza, pełną głośnością i z dymkiem tylko najbliższa. Nowa rozmowa w `rozmowy.json`: `strefy` mówi, gdzie może paść (`stolik`, `przystanek`, `metro`, `biuro`, `kolejka`, `ulica`, `spacer` = para w marszu, `scena` = nigdzie sama z siebie); bez `strefy` pada wszędzie.
- Telefony: `src/data/glosy/telefony.json`, cztery osoby po jednym głosie. Nowa rozmowa potrzebuje zdań w `mosty` do i od wszystkich pozostałych rozmów tej osoby; `chain()` w `glosy.js` składa je w ciąg.
- Graffiti i wlepki: `src/world/graffiti.js` (trzy siatki na miasto; podpisy mają atlas samego krycia i numer farby), dane `graffiti.js` i `graffiti-atlas.js` są generowane (`scripts/graffiti`). Po zmianie budynków, wejść lub mebli ulicznych uruchom `npm run data:graffiti`; opis w `docs/graffiti.md`.

- Siatka osoby ma już czapkę, okulary, słuchawki i torbę (`ma` w spisie), a trzyma tylko rzeczy z `RZECZY` (`obsada.js`). Ruch ust: `aUsta`. Format plików pakuje `zwin` w `scripts/miasto/pakuj.mjs`, odczytuje `rozwin()` w `miasto.js`; zmieniaj oba naraz.
- Opcja „Ludzie z bliska” (`skin` w `graphics.js`) włącza najdokładniejszy poziom do 7 m; pliki `m/<ID>.dat` pobierają się dopiero blisko gracza.

- Nos i ogon w ślizgu: bez ruchu gałki liczy je sam lot (`end`, `short`, `land` z `lock.js`, `lock.tip` w `seek()`): środek deski kończy tor dalej niż oś (`TUNE.tip`) przed krawędzią i nie na wierzchu przeszkody, więc leży na niej koniec deski, a dociąganie celuje w to miejsce (`lock.aim`). Świadomy ruch gałki (`Feet.want`, `fresh` w `gestures.js`) ma pierwszeństwo, `TUNE.aim` = najmniejszy obrót z zamiarem. Przyciąganie do krawędzi (`reach`, `near`, `lift`, `pull` w `LEVELS`) jest celowo słabe (decyzja Tadeusza): `node scripts/grind-test.mjs --losowe` pokazuje, jak często gra wkleja skok obok krawędzi, a niedokładnego gracza na padzie udaje `human()` w `gesture-test.mjs`.
- Bezwładne upadki: `src/people/ragdoll.js` (14 brył, XPBD, zderzenia wprost z `CollisionWorld`), `upadek.js` (lot → leżenie → wstawanie z nagrania, wspólne dla skatera i przechodniów). Skater: `wiotko()` w `skater.js`, próg `TUNE.limp`; `s.bezwladnie = false` wymusza klatki z `fall.js` (tak mierzą je testy). `ubranie` = o ile siatka odstaje od ciała. Po zmianie: `npm run test:ragdoll` i `ride-test.mjs`.
- Potrącony przechodzień: `fright.knock()` w `odskok.js` (stan z ciałem w `L.c`, etapy `pad`, `zly`, `wraca`), widok `lezyPose()` w `odskok-widok.js`, głosy `wscieka()` w `lektor.js`. Kości leżącego idą do 6 wierszy tekstury liczonych na żywo (`WIOTKIE` w `nagrania.js`).
- Pierwsza kolumna tekstury ruchów (klipy z `clips.js`) ma granicę 8192 wierszy, a zostało ok. 40 wolnych; po przekroczeniu ludzie znikają na słabszych kartach.
- Płytki dla niewidomych: `src/skate/plytki.js` bierze te same miejsca, które rysują `tile.tact`, perony i metro; progi `stud*` w `TUNE` i `studs` w `LEVELS`, `s.drga` = drżenie 0–1. Terkot składa `scripts/terkot.py`. Test: `npm run test:plytki`.

## Deskorolka: gdzie jest trudność

Wszystkie progi są w `TUNE` (`src/skate/skater.js`): okno idealnego wybicia, tolerancja łapania deski, kąt lądowania, chwyt i balans na krawędzi. Strony (frontside, backside) liczymy dla ustawienia regular i odwracamy po zmianie na switch. Nowa sztuczka z obrotem deski to wpis w `FLIPS`. Po zmianie progów uruchom `npm run test:skate`: bot sprawdza, że dobre wyczucie wychodzi, a złe kończy się glebą.

Quarter bez W oddaje na rampę, z W przelatuje na drugą stronę (`coping` z `slope()`). `TUNE.buffer` i `TUNE.coyote` wybaczają drobne spóźnienia. Zagroda stoi według rzutu architektów: `docs/referencje-zagroda.md`; zmiana układu w `src/skate/zagroda.js` zmienia naraz fizykę, kolizje i obraz.

## Jak dodać landmark

1. Znajdź grupę OSM: `npm run inspect` albo openstreetmap.org. Id to `w<way>` lub `r<relacja>` obrysu z tagiem `building`.
2. Jeśli bryła z OSM wystarcza, dodaj tylko wpis w `RESTYLE` (styl, kolor) w `src/landmarks/registry.js`.
3. Jeśli nie, utwórz `src/landmarks/<nazwa>.js` z `{ id, name, osm: ['w…'], build(bryłyOsm) }`. Użyj `createKit(this.id, this.name, { x, z, angle })`: lokalne osie (u, v) i metody `box`, `prism`, `loft`, `ellipse`, `raw`. Zwróć `kit.solids`. Wzór: `intercontinental.js`.
4. Dopisz import i wpis w `MODELS`. Bryły z `osm` znikają, a model dostaje kolizje, cienie i okna automatycznie.
5. `npm test`, potem obejrzyj z bliska i z lotu.

## Jak powiększyć obszar

1. Zmień `bbox` w `config/area.js`. **Nie ruszaj `origin`**, bo przesunie landmarki i miejsca.
2. `npm run data && npm test`. Mapa trawy ma własny zasięg: `X0, Z0, W, H` w `src/world/grass.js`.
3. Sprawdź czas ładowania i `renderer.info` (`window.__app` w trybie dev). Wszystkie kafle są w pamięci naraz; przy obszarze kilka razy większym dodaj w `world.js` usuwanie dalekich kafli i podziel `city.json` na pliki kafli.

## Jak dodać rower

Nowy profil w `PROFILES` (`src/player/movement.js`): promień, wysokość oczu, prędkości, przyspieszenie, i podmiana `mover.profile`. Ograniczenie skrętu dopisz w `Mover.update`.

## Testowanie widoków

`?x=230&z=70&y=0&yaw=287&pitch=14&pora=day|golden|night` ustawia kamerę; `y > 0` włącza lot.

## Znane uproszczenia

Teren płaski. Bramy i pasaże pod budynkami (`building_passage`) są zamknięte ścianą, poza pięcioma z `GATES`. Dachy spadziste tylko tam, gdzie OSM ma `roof:shape`. Położenie wycięcia InterContinentala jest przybliżone. Kładki i wiadukty leżą na ziemi, poza al. Jana Pawła II. Mapy światła są liczone z góry, więc nie znają podcieni ani koron drzew.
- Kałuże: `src/data/kaluze.js` (`rozlej()` na końcu `applyLandmarks`, lista w `city.kaluze`; rodzaje: krawężnik przy kratce, koleiny przed światłami, skraj alejki, dołki) i `src/world/kaluze.js` (`Woda`: tafla, kręgi, krople, mokre ślady). Kształt brzegu jest ten sam w fizyce (`glebia`) i w shaderze (`KSZTALT`), zmieniaj oba naraz. Ludzi i auta dokłada w odbiciu `kaluza()` w `efekty.js`, tylko przy pełnych odbiciach szyb. Deskę zwalniają `TUNE.dive` i `TUNE.water`. Po zmianie mebli, ulic lub krawężników uruchom `npm run test:kaluze`. Trybu „Mokre ulice” nie przywracaj: wyglądał jak po powodzi.
- Rozmowy: pola w `src/data/glosy/rozmowy.json`: `strefy` (gdzie rozmowa ma sens), `trzyma` (kto ma co w ręce), `podaje` (kwestia, od kogo, do kogo), `blisko` (tylko przy tym miejscu), `czeka` (wyłączona, dopóki nie ma rekwizytu), `ma` (osoba musi mieć tę rzecz), `pomin` (kwestia pomijana, gdy rzeczy nie widać). Kto siedzi na ziemi, zostaje w swojej pozie (`NA_ZIEMI` w `rozmowa.js`). Zmiany pilnuje `npm run test:glosy`, potem `node scripts/glosy.mjs`.
- `src/people/zywe.js` – oczy, mruganie oraz włosy i spódnice wszystkich osób: procesor liczy stan do 16 m (`zywe()`, wiersze 7 i 8 tablicy `tKto`), wierzchołki rusza `wepnijZycie()`. Cel wzroku zapisuje `gaze()` w `a.patrzy`. Po zmianie plików osób uruchom `npm run test:zywe`.
- Cień pod butami rysuje `contactMesh` (`human.js`): ujemne `iB.w` oznacza osobę z obsady, a jej cień jest mocniejszy i ciaśniejszy.
- Upadki: `grubosc(nr)` (`src/people/grubosc.js`) mówi, o ile ubranie odstaje od brył w `ragdoll.js`; od niej zależą styk z ziemią, odsuwanie rąk i wysokość siedzenia (`seatLift`). `ground()` ze `stand.js` odróżnia prawdziwą podłogę od wysokości gracza poza korytarzem.

## Telefon, radio i aparat

- `src/ui/telefon.js` – telefon (krzyżak w lewo lub P). Zabiera grze tylko krzyżak, A i B (`bez()`), a na klawiaturze strzałki, Enter i Esc. Stany: `ukryty`, `otwarty`, `nizej` (samo okienko z filmem; `rysuj()` włącza je zawsze, gdy film gra, a telefon jest schowany). Wygląd w `telefon.css`, sprężyny liczy `sprezyna()`; animuj tylko `transform`, `opacity` i `clip-path`. `src/ui/aparat.js` – zdjęcia, zbliżenie, galeria w IndexedDB.
- Telefon w dłoni: pieszo rysuje go `.reka` w `telefon.js` (obrazki `public/img/telefon`, recepta w `docs/dlon-z-telefonem.md`; nic nie może zasłonić pola filmu), a na desce i podczas odlotu mapy trzyma go postać: `src/player/telefon-reka.js` nakłada ruch ręki i głowy na gotową pozę, `W_DLONI` to położenie telefonu względem kości dłoni. Po zmianie: `npm run test:telefon`.
- `src/radio/` – `piosenki.js` (stacje i listy: tylko tytuły, wykonawcy i numery filmów), `program.js` (kolejność, zapowiedzi, wiadomości), `radio.js` (całość), `youtube.js` i `pliki.js` (dwa źródła), `nazwy.js` (rozpoznawanie plików po nazwie), `start.js` (podłączenie, ładowane osobno). Głosy prowadzących: `glosy/radio`, spis `radio/piosenki.json`. Opis, źródła i zasady: `docs/radio.md`.
- Film z YouTube musi być widoczny, gdy gra: nie zasłaniaj go, nie zmniejszaj poniżej 200 × 200 px i nie puszczaj samego dźwięku. Nagrań piosenek nie dodajemy do repozytorium ani do gry.
- Po zmianie list, zapowiedzi lub nazw uruchom `npm run test:radio`.
- Odskakiwanie: `src/people/odskok.js` (kto, kiedy i dokąd), `odskok-nagrane.js` (14 nagranych ruchów i ich lustra; `dobierz()` wybiera ruch, skalę i tempo, `gdzie()` daje tor), `odskok-widok.js` (klatki). `FEAR.ucho`: od tej prędkości deskę słychać z tyłu; wtedy `slyszy` i spojrzenie przez ramię, a `wczesniej()` mówi, o ile sekund szybciej ktoś reaguje. Kto nie ma miejsca, kuli się i próbuje znowu (`znowu()`). Po zmianach uruchom sześć części `dodge-test.mjs` i `test:odskok`.
- Deska z oczu skatera: `src/skate/oczy.js` (`OCZY`, bez three.js: `Oczy` liczy kamerę, `Krzyzak` dzieli krzyżak między głowę i telefon). Ustawienie `kamera: 'za' | 'oczy'` w `session.js`; przy glebie kamera sama wraca za skatera. Postać z oczu to osobna siatka bez głowy (`rider.bez`, `rider.zOczu()`), a pełna rzuca wtedy tylko cień (warstwa 1). W tym trybie mysz rusza stopami tylko z lewym przyciskiem (`kradnie()`). Sprawdza `test:oczy`.
- Mapy: `src/ui/mapa.js` (stany `odlot`, `mapa`, `przelot`, `ladowanie`; tor kamery w `tor()`, bez three.js), `mapa-rysunek.js` (rysunek z `city.json` i `far.bin` w obiektach Path2D, barwy dnia i nocy w `KOLORY`), miejsca w `config/mapa.js`. `frame()` w `main.js` podczas map oddaje kamerę mapie, a gdy rysunek zasłania miasto (`zakryta`), nic więcej nie liczy. Gracza stawia `przenies()` w `main.js`. Zanim rysunek zacznie prześwitywać (k ≈ 0,76), kamera musi patrzeć prosto w dół z północą u góry, inaczej obraz się dwoi. Obrazy całego miasta liczy osobny wątek (`mapa-robotnik.js`) zaraz po wczytaniu mieszkańców. Nowe miejsce = wpis w `MIEJSCA`, potem `npm run test:mapa`. Sprawdzone gotowe rozwiązania: Leaflet i MapLibre (BSD) wymagają kafli albo osobnego stylu i ważą 40–250 kB, a dane mapy już są w grze.
- Gracz S01: szczegół z bliska (pory, zarost, pasma włosów, kabel, pasek, kody palców) liczy `scripts/miasto/s01/detal.py`; kolejność: `sklad.py`, `pakuj.py`, `ktx.mjs`. Kod palca licz wzorem (`kody_palcow`), nigdy jako średnią sąsiadów, bo przy zgięciu dłoń się strzępi. Chwyt telefonu to `W_DLONI` i `CHWYT_TEL` (sześć liczb od kciuka do małego i rozstawienie) w `telefon-reka.js`.
- Patelnia nie ma donic ani ław. Lokale pawilonu to bryły `STALLS` w `landmarks/patelnia.js` (kolizja i rysunek), słupy to `POSTS`; głębokość lokali ograniczają otwory nad schodami metra (`PAVILION_WELLS`). Między lokalami w licu są dwa przejścia do korytarza wind: nie zasłaniaj ich nadrukiem.
- Zatoka postojowa wzdłuż drogi wewnętrznej, oddzielona od niej do 4,4 m, dostaje w `streetscape.js` prosty pas asfaltu (`joined` w raporcie). Nie poszerzaj w tym celu progu `gap` w `roadField`: przy szczelinie bliskiej progu krawężnik wychodzi falisty.
- `maska.js`: brzegi płaskich masek (hala, Świętokrzyska) mają pionowy fartuch, bo wspólna maska leży tam kilka metrów niżej. Nowa płaska maska musi trafić do tej samej pętli.
- Trybuna na placu Centralnym: opcja `granite: true` w `createKit` daje ścianom i wierzchom płyty granitowe (`gr` w bryle, kod 12 w `surfaceTone`). `trybRail()` w `muzeum-sztuki.js` to jedna linia rurki dla rysunku i deski, a `clearTribune()` usuwa ścieżki OSM z wnętrza trybuny, bo piesi chodzą po y = 0.
- Woda wodotrysków w posadzce (Pasaż Wiecha, trawnik przy Złotej) to ta sama tafla co kałuże: `wodotryski()` w `src/data/kaluze.js` (rodzaje `PLYTA` i `NIECKA`), dokładane w `Woda`, a nie w `city.kaluze`. Kształt wody zmieniaj naraz w `glebia()` i `GLEBIA` (shader i odbicia w `efekty.js`).
- Spot przy Marszałkowskiej: `src/landmarks/spot-murek.js` (`SPOT`, `boardY`, kolizje, rurka) i `decor/spot-murek.js`. Podjazd, płyta i rampa są dla kolizji jedną bryłą z `ramp`, bo o osobną deska się zatrzymuje. `own: true` w `createKit` wyłącza kolizję bryły, a landmark podaje własną w `city.solids`; `slab: true` to beton zamiast granitu. Pilnuje tego `grind-test.mjs`.
