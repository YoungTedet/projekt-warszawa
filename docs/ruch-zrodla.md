# Źródła nagrań ruchu

Surowe pliki nie trafiają do repozytorium. W grze są tylko krótkie, przerobione klipy.

## CMU Graphics Lab Motion Capture Database

- Strona: mocap.cs.cmu.edu. Podpis, o który proszą autorzy: dane pochodzą z mocap.cs.cmu.edu, a baza powstała dzięki finansowaniu NSF EIA-0196217.
- Warunki: wolno używać w badaniach i w produktach komercyjnych, także po przeróbce. Nie sprzedajemy samych nagrań, także po konwersji.
- Pliki BVH: konwersja Bruce'a Hahne'a (cgspeed.com), pobrane 24.12.2026 z kopii github.com/Shriinivas/cmubvh. Według jego opisu konwersja nie dodaje własnych ograniczeń.

### Deskorolka: osoba 134

| Co | Nagrania | W grze |
|---|---|---|
| odepchnięcie w jeździe | 134_02, 06, 07, 08, 09 | pięć wariantów na zmianę |
| ruszanie z miejsca | 134_14 | pierwsze odepchnięcie poniżej 0,7 m/s |
| jazda na wprost | 134_02, 07, 09, 10, 11, 13 | fragmenty po 0,35–0,65 s, przenikane i odtwarzane tam i z powrotem |
| skręt na piętach i na palcach | 134_03, 134_15 | średnia poza |
| przysiad | 134_01 | średnia poza, domieszka przy dużej prędkości |

Rzutu deski pod nogi i wskoku nie ma w żadnym wolnym zbiorze (sprawdzone 29.12.2026: CMU 134 ma tylko jazdę, a paczki Unity, Reallusion i CGTrader są płatne). Dlatego `src/skate/wskok.js` bierze z nagrań chód i jazdę, a liczy tylko przejście między nimi i lot deski.

Przeróbka (`scripts/deska-ruch.mjs`, wczytywanie BVH w `scripts/bvh.mjs`): przeniesienie na szkielet gry, początek układu pod przednią stopą, odbicie z goofy do regular, wygładzenie ok. 50 ms, podział odepchnięcia na cztery fazy. Wynik: `src/skate/ruch-dane.js`, 28 KB. Stopy nie są brane wprost z nagrania: przednią trzyma blat, a odpychającą ziemia (`src/skate/ruch.js`).

Odtworzenie: `node scripts/deska-ruch.mjs <katalog z plikami 134_*.bvh>`.

### Przechodnie, stojący i siedzący

Pełna lista (nagranie i nazwa ruchu): `scripts/ruch-spis.txt`; wiersze „odpada po obejrzeniu” nie są w grze. Składanie: `node scripts/ruch.mjs buduj` z plików `robocze/ruch/{cmu,100style,quaternius1,quaternius2}`; wynik: `public/ruchy/klipy.bin` i `src/people/nagrania-spis.js`.

Przeróbka: przeniesienie na szkielet gry (`scripts/bvh.mjs`), wycięcie pętli o podobnym początku i końcu, przyklejenie stóp, ustawienie kolan przy prawie prostych nogach, odsunięcie dłoni od ciała, zapis po 51 liczb na klatkę.

Sprawdzone gotowe narzędzia: `BVHLoader` z three.js czyta te pliki, ale nie zastępuje przeniesienia, a `SkeletonUtils.retargetClip` wymaga siatki ze szkieletem three.js. Nasi ludzie mają kości w teksturze i nogi liczone od stóp, więc zostaje własny skrypt.

### Przejścia między ruchami deskorolkarza

Wygaszanie różnicy zamiast sprężyn (inertialization): wzór na tłumienie krytyczne z `spring.h`, Daniel Holden, github.com/orangeduck/Motion-Matching, licencja MIT. Zapisany na nowo w `Springs.follow` w `src/skate/rider.js`; plików projektu nie dołączamy.

## 100STYLE

- Autorzy: Ian Mason, Sebastian Starke, Taku Komura. Strona: ianxmason.github.io/100style, pliki: zenodo.org/records/8127870. Licencja CC BY 4.0 (creativecommons.org/licenses/by/4.0), sprawdzona 24.12.2026 w opisie zbioru na Zenodo.
- Pobrane 25.12.2026 pojedyncze pliki (28 z 810 nagrań, ok. 88 MB z 1,5 GB) narzędziem `robocze/zachowania/narzedzia/zip_zasieg.py`.
- W grze: chód i stanie z rękami w kieszeniach, za plecami i założonymi, rozmowa przez telefon, starsza osoba, ciężki, dumny i pospieszny krok, ręce na biodrach, patrzenie w górę (klipy `s…` w `scripts/ruch-spis.txt`). Ruch przycięty, zapętlony i przeniesiony na nasz szkielet.

## Quaternius, Universal Animation Library 1 i 2

- Autor: Quaternius (quaternius.com). Licencja CC0, sprawdzona w `License.txt` w obu paczkach. Pobrane 25.12.2026 z opengameart.org (wersje Standard, 25 MB).
- W grze: rozmowa z gestami na stojąco i na siedząco, telefon, siedzenie, kciuk w górę (klipy `q…`).
- Paczka 1 ma inne nazwy kości, więc przed przeróbką zmieniliśmy je w kopii pliku GLB.

## Scenki z przedmiotami i „typy z miasta”

- Klipy `p…` w `scripts/ruch-spis.txt` (książka, laptop, laska, sznurowadło, torba, telefon, nagrywanie stroju, torby z warzywami, przeciskanie się) liczy `scripts/ruch-sceny.mjs`. Nogi i drobny ruch ciała pochodzą z nagrań CMU, a chód z laską ze 100STYLE. Ręce prowadzi przedmiot, bo otwartych nagrań takich czynności nie znaleźliśmy.
- Modele przerabia `scripts/rzeczy.mjs`. Wszystkie są na licencji CC0, sprawdzonej 25.12.2026 na stronach poly.pizza:
  - Kenney: laptop (poly.pizza/m/GnbwSUiVty), ananas (poly.pizza/m/VFFBOLXqB2),
  - Quaternius: książka (poly.pizza/m/JEDMpG0UIR), awokado (poly.pizza/m/ZUN3itcCyX),
  - por (poly.pizza/m/jnfaimryxs) i kapusta (poly.pizza/m/6urnIRBhzr).
- Szklanka, puszka, mata, torba z piłką, klucze, laska i naklejki na laptopie są własne i nie mają marek.

## Inni skaterzy w mieście

- Jazda, triki, gleba i wejście na deskę to ruch naszego deskorolkarza (oparty na nagraniach CMU opisanych wyżej), nagrany skryptem `scripts/skaterzy.mjs` z fizyki `src/skate/skater.js`. Wynik: `public/ruchy/skaterzy.bin` i `src/people/skaterzy-dane.js`. Po zmianie jazdy gracza, Zagrody albo miejscówki uruchom ten skrypt i `npm run test:skaterzy`.
- Chód, bieg i stanie z deską w ręce oraz piątka: nogi i ciało z nagrań CMU (`nCool2`, `nJog2`, `nWaitB`), ręce policzone w tym samym skrypcie.
- Nie znaleźliśmy otwartych nagrań jazdy na deskorolce ani gotowych skaterów do three.js. Baza KIT ma ruch z CMU bez podanej licencji, zbiór Swinburne opisuje składowe trików i nie ma licencji, a SkateboardAI to filmy.

## Anderson Rohr: rozmowy, oklaski, telefon, kawa

29 klipów z identyfikatorem zaczynającym się od `a` (`aTalk1`, `aClap`, `aSitCafe`…) pochodzi z darmowych paczek nagrań ruchu Andersona Rohra: Mocap Pack 01, 03, 04 i 07 (`andersonrohr.gumroad.com/l/mocap_pack1`, `mocap_pack3`, `mocap_pack4`, `mocap_pack7`).
Licencja z pliku w paczce: wolno używać prywatnie i komercyjnie, bez podawania autora; nie wolno rozprowadzać, odsprzedawać ani przepakowywać paczki jako osobnego produktu. Dlatego surowe pliki FBX i BVH zostają poza gitem (`robocze/ruch/rohr`), a w grze są tylko krótkie, przeliczone na nasz szkielet fragmenty.

- `node scripts/fbx.mjs <folder> <pliki.fbx…>` zamienia FBX na BVH (FBXLoader z three.js, MIT), dalej działa zwykły `scripts/ruch.mjs`.
- Osoby mówiące na głos biorą je przez `nagrany()` w `src/people/rozmowa.js`, pozostałe z tabel w `src/people/zachowania.js`.
- `aSitDown` i `aStandUp` (paczka 01 i 07) to siadanie przechodnia na ławce i wstawanie: `src/people/siadanie.js`, sprawdza `npm run test:siadanie`.
- Otwieranie drzwi z paczki 01 (`08_Open_Door`, `09_Open_and_Close_Door`, `10_Close_Door`) czeka: w grze żadne drzwi budynku się nie otwierają.
- Chód z tych paczek odpadł: jest wolny (0,4–0,5 m/s), a w grze ludzie idą szybciej.
- W paczkach nie ma uścisku, podania ręki ani kłótni.

## Chody w naturalnym tempie

21 klipów z identyfikatorem na `k` (`scripts/ruch-spis.txt`): nagrania CMU (osoby 2, 6, 7, 8, 10, 16, 35, 38, 39, 43, 55, 82, 113), jeden z 100STYLE (CC BY 4.0). Mają od 1 do 4 różnych kroków pod rząd (pole `cykle`); dłuższe są złożone z kilku nagrań tej samej osoby. `stride` i `dur` dotyczą jednego cyklu (dwóch kroków), więc naturalna prędkość to `stride / dur`: 12 zwykłych 1,18–1,51 m/s, 6 spokojnych 0,99–1,14 i 3 szybkie 1,53–1,65.

## Gesty nakładane na chód i chody z rzeczami

40 gestów (`g…`, rodzaj `gest` w `scripts/ruch-spis.txt`): liczy się góra ciała, ruch zaczyna się i kończy z opuszczonymi rękami. Pole `reka` w `nagrania-spis.js` mówi, która ręka się rusza (`P`, `L`, `PL`).
35 wycięto z nagrań już opisanych wyżej (Rohr, CMU, Rocketbox, 100STYLE). Dla pięciu nie znalazłem otwartego nagrania w pobranych paczkach, więc ręce prowadzi `scripts/ruch-sceny.mjs`: zegarek, okulary, kaszel w łokieć, szelki plecaka, torba.
11 chodów z rzeczami (`w…`) bierze nogi, miednicę i tułów z chodów CMU (`k…`), a ręce prowadzi przedmiot, w tych samych miejscach co w `clips.js`.

## Życie miasta: osobny plik `zycie.bin`

Klipy `z…` (`scripts/ruch-spis.txt`) robi `node scripts/ruch.mjs zycie`: klatki w `public/ruchy/zycie.bin`, opis w `src/people/zycie-spis.js` (`ZYCIE`, `WIERSZE_ZYCIE`), zapis i pola jak w `klipy.bin`, wiersze liczone od zera. `src` to nagranie: `rohr/…` = paczki Andersona Rohra, numer `07_01` = CMU, `100style/…` = 100STYLE; licencje opisane wyżej. Opcja `lok` wygładza kierunek łokcia przy prawie prostej ręce (`elbows()`), `luz` rozszerza granice szukania pętli. Każdy klip obejrzany na postaciach z setki; odrzucone są w spisie z powodem.

Partia 2: razem 119 klipów (60 postojów, 19 siedzących, 17 jednorazowych, 17 gestów `zg…` do nałożenia na chód, 6 chodów). Pole `reka` przy geście mówi, która ręka się unosi (`P`, `L`, `PL`). Odrzucone zostają w `ruch-spis.txt` jako `# odpada, powód: …`. Bandai Namco Research Motion Dataset odpada (CC BY-NC), Mixamo też (nie wolno rozpowszechniać plików).

## Palce

`node scripts/palce-dane.mjs` robi `public/ruchy/palce.bin` i `src/people/palce-spis.js`. 88 klipów z paczek Rohra ma prawdziwy ruch palców z nagrania (`scripts/palce-bvh.mjs`), 163 bez kości palców dostają ruch policzony z ruchu ręki. Silnik jest w `src/people/palce.js`: stan na osobę, pozy przy trzymanych rzeczach (`POZY`), zginanie w shaderze setki (`wepnijPalce`) i na kościach jedenastki (`palceJedenastki` w `jedenastka/dlonie.js`). Po zmianie `klipy.bin` lub `zycie.bin` uruchom generator i `npm run test:palce`.

## Paczka: `public/ruchy/paczka.bin`, `src/people/paczka-spis.js`

80 klipów z bazy CMU (mocap.cs.cmu.edu), wybranych ze spisu paczki „Free Character Animations” RancidMilk (rancidmilk.itch.io), którą Tadeusz pobrał 26.12.2026. Paczka to te same nagrania CMU przeniesione na inny szkielet, bez palców, więc klipy liczymy z oryginalnych plików BVH o tych samych numerach (`src` w spisie), a paczki nie trzymamy w repo. CMU: „may be copied, modified, or redistributed without permission”; nie wolno sprzedawać samych danych ruchu, także przerobionych. RancidMilk ma tę samą zasadę i prosi, by przekazywać ją dalej. Podziękowanie, o które prosi CMU: „The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.”

Klipy rodzaju `tor` mają drogę osobno: `tor` to trójki na klatkę [do przodu, w prawo, obrót w lewo] w cm i setnych radiana od początku klipu. Postać ustawiona w (x0, z0) z kierunkiem a stoi w klatce i w x = x0 + cos a · p − sin a · b, z = z0 + sin a · p + cos a · b (pomnożone przez wzrost), a jej kierunek to a − obrót. Budowanie: `node scripts/ruch.mjs buduj <id…>`, potem `node scripts/ruch.mjs paczka`.

Pary nagrane razem mają pole `para`: [id drugiej osoby, do przodu, w prawo, obrót w lewo], czyli jej miejsce i kierunek na początku klipu w układzie pierwszej osoby (cm, setne radiana). Oba klipy ruszają w tej samej chwili i trwają tyle samo.

## Bezwładne upadki i wstawanie (grudzień 2026)

- Silnik `src/people/ragdoll.js` napisany według opublikowanej metody XPBD dla brył sztywnych: Müller i in., „Detailed Rigid Body Simulation with Extended Position Based Dynamics” (2020). Sprawdzone gotowe silniki: Rapier (Apache 2.0) i cannon-es (MIT). Oba potrzebują drugiej kopii bryły miasta, a nasze ciało pyta wprost `CollisionWorld`, więc nie dodajemy zależności.
- Wstawanie z ziemi (`public/ruchy/wstawanie.bin`, fabryka `scripts/wstawanie.mjs`) pochodzi z bazy CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, użycie dowolne): 140_09, 140_08, 113_08, 139_16, 140_01, 139_18, 114_02.
- Gesty złości `mowaReceZly` i `mowaPalecZly` w `clips.js` są nasze.

## Odskoki przed deską (`public/ruchy/odskok.bin`)

CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, wolno używać i zmieniać, także w grach): 83_01, 83_04, 83_05, 83_07, 83_13, 83_19, 83_23, 83_33, 83_66 (kroki w bok), 76_03, 76_06, 76_11 (cofanie i uskok), 127_05 (hamowanie z biegu), 120_15, 120_16 (zaskoczenie), 22_12 (potknięcie), 139_27 (spojrzenie przez ramię), 91_32 (przestraszony chód). Pliki BVH z repozytorium Shriinivas/cmubvh. Odświeżenie: `node scripts/ruch.mjs odskok`; opis pól jest na początku `src/people/odskok-spis.js`.
