# Źródła dźwięków

Tabelę tworzy `scripts/nagrania-spis.py` ze `scripts/nagrania-zrodla.json`. Nagrania pobrano 24 i 25.12.2026 bez zakładania kont. Licencja była sprawdzona na stronie konkretnego pliku.
Co zmieniono we wszystkich: wycięcie fragmentu, zamiana na mono, filtr górnoprzepustowy, wyrównanie głośności, krótkie wejście i wyjście, zapis do MP3 96 kb/s. „Pętla” to dodatkowo wycinki tego samego nagrania nałożone na siebie po okręgu.

## Prawdziwe nagrania w grze

| Dźwięk | Nazwa w kodzie | Plików | Źródło |
|---|---|---|---|
| Przejazd starego tramwaju | `tramwaj:stary` | 1 (pętla) | Frankfurt |
| Przejazd nowego tramwaju | `tramwaj:nowy` | 1 (pętla) | Brest |
| Tramwaj z daleka | `tramwaj:daleko` | 1 (pętla) | Frankfurt |
| Pisk na łuku | `tramwaj:luk` | 1 (pętla) | Poczdam |
| Hamowanie tramwaju | `tramwaj:hamulec` | 1 (pętla) | Praga |
| Stukot na zwrotnicy i złączach szyn | `stukot` | 6 | Berlin |
| Dzwonek tramwaju | `dzwonekTramwaju` | 1 | USC, klaksony |
| Drzwi tramwaju | `drzwiTramwaju` | 2 | Kraków, drzwi |
| Przejazd auta 1 | `auto:1` | 1 (pętla) | Kopenhaga |
| Przejazd auta 2 | `auto:2` | 1 (pętla) | USC, pojazdy |
| Przejazd auta 3 | `auto:3` | 1 (pętla) | USC, pojazdy |
| Dostawczy i toczenie autobusu | `dostawczy` | 1 (pętla) | USC, pojazdy |
| Silnik na postoju | `autobus:stoi` | 1 (pętla) | MAN, silnik |
| Autobus rusza | `autobus:rusza` | 2 | MAN, silnik |
| Drzwi autobusu | `drzwiAutobusu` | 3 | MAN, drzwi |
| Klaksony aut | `klakson` | 9 | NSU, klakson, Citroen, klakson, Car Horn, USC, klaksony |
| Klakson autobusu | `klaksonBus` | 5 | MAN, klakson |
| Dalekie trąbienie w korku | `klaksonDaleko` | 4 | USC, pojazdy, USC, klaksony |
| Daleka syrena | `syrena` | 3 | Radiowóz, USC, pojazdy, Karetka |
| Kroki, twarda podeszwa | `przechodzien:twardy` | 14 | USC, kroki 2, USC, kroki 4 |
| Kroki, miękka podeszwa | `przechodzien:miekki` | 13 | USC, kroki 3, USC, kroki 1 |
| Kroki na obcasach | `przechodzien:obcas` | 14 | USC, kroki 1, USC, kroki 4 |
| Walizka na kółkach | `walizka` | 1 (pętla) | Erfurt |
| Dzwonek roweru | `dzwonek` | 5 | Dzwonek qubodup, Dzwonek Leuphana 1, Dzwonek Leuphana 3, Dzwonek bsumusictech, USC, klaksony |
| Zryw gołębi | `golebieStart` | 2 | Kaliningrad |
| Wróble | `wroble` | 1 (pętla) | Barwick |
| Tło ulicy | `ulica` | 1 (pętla) | Brunszwik |
| Fontanna przy Pałacu | `woda` | 1 (pętla) | Pałac Kultury |
| Deska: wybicie | `pop` | 8 | Marsylia, Marsylia 2 |
| Deska: lądowanie | `land` | 9 | Marsylia, Marsylia 2, Montreal skatepark |
| Deska: złapanie stopami | `catch` | 3 | Antwerpia skatepark, Marsylia 2 |
| Deska: klekot i toczenie się luzem | `clatter` | 3 | Antwerpia skatepark, Marsylia, USC drewno |
| Deska: głuche uderzenie o podłoże | `thud` | 3 | USC głuchy upadek |
| Upadek jeźdźca | `bail` | 4 | USC upadek |
| Deska: szurnięcie stopy przy odpychaniu | `push` | 7 | USC bójki |
| Otarcie o przechodnia | `brush` | 4 | USC bójki |
| Deska: toczenie po betonie | `toczenie:beton` | 1 (pętla) | Marsylia |
| Deska: toczenie po granicie | `toczenie:granit` | 1 (pętla) | Marsylia |
| Deska: toczenie po asfalcie | `toczenie:asfalt` | 1 (pętla) | Boulder jazda |
| Deska: terkot na płytkach dla niewidomych (złożony z klekotu deski i toczenia po betonie, scripts/terkot.py) | `terkot` | 1 (pętla) | Antwerpia skatepark, Marsylia, USC drewno |
| Metro: jazda | `metro:jazda` | 1 (pętla) | Metro Bruksela |
| Metro: postój przy peronie | `metro:stoi` | 1 (pętla) | Metro Kabaty |
| Metro: odjazd | `metro:odjazd` | 1 | Metro Bruksela |
| Drzwi metra i pociągów | `drzwiPociagu` | 2 | Metro Kabaty |
| Hala metra i schody ruchome | `schody` | 1 (pętla) | Schody Bruksela |
| Dworzec: jazda pociągu | `pociag:jazda` | 1 (pętla) | Dworzec Centralny |
| Dworzec: hamulce | `pociag:hamulec` | 1 (pętla) | Dworzec Centralny |
| Drzwi windy | `drzwiWindy` | 1 | USC winda |
| Gracz: chód po płytach | `krok:plyty` | 7 | USC, kroki 3 |
| Gracz: chód po asfalcie | `krok:asfalt` | 6 | USC, kroki 2 |
| Gracz: chód i bieg po kostce | `krok:kostka` | 7 | USC, kroki 2 |
| Gracz: chód i bieg po granicie i schodach | `krok:granit` | 8 | USC, kroki 2 |
| Gracz: chód po drewnie | `krok:drewno` | 7 | USC, kroki 4 |
| Gracz: chód po trawie (nagrana ziemia) | `krok:trawa` | 4 | USC, kroki 3 |
| Gracz: chód i bieg po metalu | `krok:metal` | 8 | USC, kroki 2 |
| Gracz: bieg po płytach | `bieg:plyty` | 7 | USC, kroki 3 |
| Gracz: bieg po asfalcie | `bieg:asfalt` | 6 | USC, kroki 3 |
| Gracz: bieg po drewnie | `bieg:drewno` | 8 | USC, kroki 3 |
| Gracz: bieg po trawie (nagrana ziemia) | `bieg:trawa` | 6 | USC, kroki 1 |
| Gracz: bieg po kostce, te same nagrania co chód | `bieg:kostka` | 7 | USC, kroki 2 |
| Gracz: bieg po granicie, te same nagrania co chód | `bieg:granit` | 8 | USC, kroki 2 |
| Gracz: bieg po metalu, te same nagrania co chód | `bieg:metal` | 8 | USC, kroki 2 |
| Gracz: wybicie do skoku | `odbicie` | 4 | USC, kroki 2 |
| Gracz: lądowanie, dwa nałożone kroki | `zeskok` | 5 | USC, kroki 3 |
| Gruchanie gołębi | `gruchanie` | 4 | USC ptaki |
| Wiatr na wysokości i w locie | `wiatr` | 1 (pętla) | USC wiatr |
| Liście na wietrze | `liscie` | 1 (pętla) | Topole Tempelhof |
| Rowery i hulajnogi: szum opon (nagrany rower) | `opony` | 1 (pętla) | Rower Dublin |
| Ogródki: kubki, miski i butelki | `naczynia` | 13 | USC rekwizyty 1, USC rekwizyty 2 |
| Ogródki: przesunięcie krzesła | `krzeslo` | 2 | USC rekwizyty 2 |
| Przejazd auta 4 | `auto:4` | 1 (pętla) | USC, auta 1 |
| Przejazd auta 5 | `auto:5` | 1 (pętla) | USC, auta 2 |
| Silnik auta na postoju | `auto:stoi` | 1 (pętla) | USC, pojazdy |
| Auto rusza spod świateł | `auto:rusza` | 3 | Łada, USC, auta 1 |
| Piszczące hamulce | `hamulec` | 3 | Auto na kostce, USC, auta 2, USC, pojazdy |
| Daleki pisk opon | `pisk` | 1 | USC, auta 2 |
| Drzwi zaparkowanego auta | `drzwiAuta` | 3 | USC, auta 1, USC, pojazdy |
| Motocykl na sąsiedniej ulicy | `motocykl` | 3 | USC, pojazdy, USC, motocykle, Dwa motocykle |
| Skuter na sąsiedniej ulicy | `skuter` | 2 | USC, pojazdy |
| Budowa na placu Centralnym | `budowa` | 1 (pętla) | Budowa |
| Młot pneumatyczny na budowie | `mlot` | 3 | USC, narzędzia |
| Sygnał cofania ciężarówki na budowie | `cofanie` | 1 | Cofanie |
| Szczekanie dużego psa | `szczek:duzy` | 2 | USC, psy |
| Szczekanie średniego psa | `szczek` | 6 | USC, psy |
| Szczekanie małego psa | `szczek:maly` | 4 | USC, psy |
| Wrona w parku | `wrona` | 1 | Ogród Saski |
| Dalekie dzwony kościoła | `dzwony` | 1 | Krakowskie Przedmieście |
| Tło ogródków i restauracji | `restauracja` | 1 (pętla) | Restauracja |
| Tło ogródków i kawiarni | `kawiarnia` | 1 (pętla) | Kawiarnia Capucins |
| Tłum na ruchliwym chodniku | `deptak` | 1 (pętla) | Deptak |
| Rondo i duże skrzyżowania ze światłami | `skrzyzowanie` | 1 (pętla) | Skrzyżowanie w Paryżu |
| Skatepark przy Zagrodzie | `skatepark` | 1 (pętla) | Mały skatepark |
| Śmieciarka za rogiem | `smieciarka` | 2 | Śmieciarka |
| Rozbryzg kałuży pod kołami | `kaluza:kola` | 4 | Pluski Baradari, Pluski rubberduck |
| Krok w kałuży | `kaluza:krok` | 3 | Kroki w wodzie, Pluski rubberduck |
| Sygnał i zamykanie drzwi metra, stary skład | `sygnalMetra:seria81` | 1 | Drzwi na Centrum |
| Sygnał zamykania drzwi metra, nowsze składy | `sygnalMetra` | 1 | Sygnał w wagonie |

## Autorzy i licencje

| Źródło | Tytuł | Autor | Licencja |
|---|---|---|---|
| Antwerpia skatepark | [Skatepark in Park Spoor Noord 1, Antwerpia](https://archive.org/details/aporee_17274_20113) | Maarten Van Overveldt | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Auto na kostce | [Auto jede po kostkách a brzdí](https://commons.wikimedia.org/wiki/File:Auto_jede_po_kostk%C3%A1ch_a_brzd%C3%AD_(BxB_-_JdV).ogg) | Juan de Vojníkov | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Barwick | [House sparrows](https://archive.org/details/aporee_47202_53635) | Mark Wilkinson | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Berlin | [Rush hour traffic rhythms, ticking lights, tyres on rails, Berlin](https://archive.org/details/aporee_54353_62175) | Peter Cusack | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Boulder jazda | [University of Colorado Boulder, 2055 Regent Drive, Boulder, Skateboarding the Norlin Quad](https://archive.org/details/aporee_16676_19377) | dudleyconnor24 (radio aporee) | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Brest | [Brest tramway passing](https://archive.org/details/aporee_41187_47001) | Benjamin Trimoreau | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Brunszwik | [Archetype traffic light clicks, passing trams](https://archive.org/details/aporee_59751_68595) | Peter Cusack | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Budowa | [Construction](https://commons.wikimedia.org/wiki/File:Construction.ogg) | Dsw4 | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Car Horn | [Car Horn](https://commons.wikimedia.org/wiki/File:Car_Horn.wav) | 15HPanska_Ruttner_Jan | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Citroen, klakson | [Citroën 2CV6 Charleston, horn](https://commons.wikimedia.org/wiki/File:WWS_CITROEN2CV6Charlestonhorn.ogg) | Work With Sounds / Technical Museum of Slovenia | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Cofanie | [Back-up beeper](https://commons.wikimedia.org/wiki/File:Back-up_beeper.ogg) | Ke4roh | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Deptak | [Pedestrian place (ID 0526)](https://bigsoundbank.com) | Joseph SARDIN, BigSoundBank.com | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Drzwi na Centrum | [metro, ext, Warszawa, 2017, train type 81 (Russian), door close, take off, Centrum](https://freesound.org/s/430986/) | be_a_hero_not_a_patriot | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Dwa motocykle | [2 motorcycle passing (ID 0906)](https://bigsoundbank.com) | Joseph SARDIN, BigSoundBank.com | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Dworzec Centralny | [Warsaw, central train station, platform 3, train arival commotion](https://archive.org/details/aporee_16309_18911) | maciej janasik | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Dzwonek Leuphana 1 | [Bicycle-bell-1](https://commons.wikimedia.org/wiki/File:Bicycle-bell-1.wav) | Soundscape_Leuphana | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Dzwonek Leuphana 3 | [Bicycle-bell-3](https://commons.wikimedia.org/wiki/File:Bicycle-bell-3.wav) | Soundscape_Leuphana | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Dzwonek bsumusictech | [Bsumusictech bike-bell](https://commons.wikimedia.org/wiki/File:Bsumusictech_bike-bell.wav) | bsumusictech | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Dzwonek qubodup | [Bell-ring](https://commons.wikimedia.org/wiki/File:Bell-ring.flac) | qubodup | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Erfurt | [Erfurt Main Station Forecourt 3](https://archive.org/details/aporee_50718_57840) | Samuel Kudjodzi | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Frankfurt | [Old tram passes by in quiet street, Frankfurt (Oder)](https://archive.org/details/aporee_64345_74261) | Niklas Dahlmann | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Kaliningrad | [Pigeons and passengers](https://archive.org/details/aporee_44867_50985) | alas23/sala | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Karetka | [Sec. 3, Zhongxiao E. Rd., Da’an Dist., Taipei City – Sound of an ambulance](https://archive.org/details/aporee_28673_33035) | Wu, Tsan-Cheng | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Kawiarnia Capucins | [Coffee shop at the capucins (ID 2561)](https://bigsoundbank.com) | Joseph SARDIN, BigSoundBank.com | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Kopenhaga | [Frederiksholms Kanal, canal cyclists and pedestrians](https://archive.org/details/aporee_41201_47015) | Benjamin Trimoreau | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Krakowskie Przedmieście | [Krakowskie Przedmieście, Evening traffic and church bells ringing](https://archive.org/details/aporee_39783_45461) | Karol Walkowski | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Kraków, drzwi | [Type 4N tram doors](https://commons.wikimedia.org/wiki/File:WWS_Type4Ntramdoors.ogg) | Work With Sounds / Museum of Municipal Engineering (Kraków) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Kroki w wodzie | [Water Step Splashes (Yo Frankie!)](https://opengameart.org/content/water-step-splashes-yo-frankie) | Blender Foundation | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| MAN, drzwi | [City Bus MAN SG 220, door opening and closing](https://commons.wikimedia.org/wiki/File:WWS_CityBusMANSG220dooropeningclosing.ogg) | Work With Sounds / Technical Museum of Slovenia | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| MAN, klakson | [City Bus MAN SG 220, horn](https://commons.wikimedia.org/wiki/File:WWS_CityBusMANSG220horn.ogg) | Work With Sounds / Technical Museum of Slovenia | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| MAN, silnik | [City Bus MAN SG 220, engine](https://commons.wikimedia.org/wiki/File:WWS_CityBusMANSG220engine.ogg) | Work With Sounds / Technical Museum of Slovenia | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Marsylia | [Skatepark de la friche de la Belle de Mai, Marseille (z bliska)](https://archive.org/details/aporee_73187_85468) | Jean-François Cavro | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Marsylia 2 | [Skatepark de la friche de la Belle de Mai, Marseille (z pociągami)](https://archive.org/details/aporee_73184_85458) | Jean-François Cavro | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Mały skatepark | [Parisian skate park ambience 2 (ID 3544)](https://bigsoundbank.com) | Joseph SARDIN, BigSoundBank.com | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Metro Bruksela | [WWS Metro](https://commons.wikimedia.org/wiki/File:WWS_Metro.ogg) | Work With Sounds / La Fonderie | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Metro Kabaty | [Kabaty, Warsaw, Metro station Kabaty](https://archive.org/details/aporee_16812_19557) | pape.martin (radio aporee) | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Montreal skatepark | [4 Rue Cloutier, Montréal, Skatepark](https://archive.org/details/aporee_56912_65096) | mustafa | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| NSU, klakson | [Prinz NSU 1200 C, horn](https://commons.wikimedia.org/wiki/File:WWS_CarPrinzNSU1200C8211horn.ogg) | Work With Sounds / Technical Museum of Slovenia | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Ogród Saski | [Ogród Saski, Warszawa: a grove in the Saxon Garden](https://archive.org/details/aporee_56814_64983) | sanefungus | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Pałac Kultury | [Fontanna Muzeum Techniki, Warszawa](https://archive.org/details/aporee_19355_22478) | Anton Mobin | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Pluski Baradari | [Water Splashes](https://opengameart.org/content/water-splashes) | Michel Baradari | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Pluski rubberduck | [40 CC0 water / splash / slime SFX](https://opengameart.org/content/40-cc0-water-splash-slime-sfx) | rubberduck | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Poczdam | [City center with trams and other traffic, Potsdam](https://archive.org/details/aporee_59500_68305) | Niklas Dahlmann | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Praga | [Brzdící a skákající tramvaj](https://commons.wikimedia.org/wiki/File:Brzd%C3%ADc%C3%AD_a_sk%C3%A1kaj%C3%ADc%C3%AD_tramvaj_(BxB_-_JdV).ogg) | Juan de Vojníkov | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Radiowóz | [Police car siren](https://commons.wikimedia.org/wiki/File:WWS_Policecarsiren.ogg) | Work With Sounds / Konrad Gutkowski | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Restauracja | [Restaurant 2 (ID 3376)](https://bigsoundbank.com) | Joseph SARDIN, BigSoundBank.com | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Rower Dublin | [Kilmainham Lane, Dublin, Evening bicycle ride](https://archive.org/details/aporee_68329_79118) | aleknowak.net (radio aporee) | [PD](https://creativecommons.org/publicdomain/mark/1.0/) |
| Schody Bruksela | [WWS Escalator](https://commons.wikimedia.org/wiki/File:WWS_Escalator.ogg) | Work With Sounds / La Fonderie | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Skrzyżowanie w Paryżu | [Parisian crossing 2 (ID 3031)](https://bigsoundbank.com) | Joseph SARDIN, BigSoundBank.com | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Sygnał w wagonie | [Warsaw Metro](https://freesound.org/s/617008/) | tomszyk0 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Topole Tempelhof | [Tempelhofer Feld, Berlin, wind in poplar trees](https://archive.org/details/aporee_13863_30109) | udo noll (radio aporee) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| USC bójki | [R23-04 Wood Floor Scuffle, R19-01 Fight Scuffle](https://archive.org/details/Red_Library_Fights) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC drewno | [Wooden object falls but does not break](https://archive.org/details/SSE_Library_WOOD) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC głuchy upadek | [R15-19 Muffled Body Fall](https://archive.org/details/Red_Library_Fights) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC ptaki | [R01-28 Pigeon Coos](https://archive.org/details/Red_Library_Animals_Birds) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC rekwizyty 1 | [R16-12 Wooden Spoon and Bowl, R17-08 Bottles and Dishes](https://archive.org/details/Red_Library_Foley_Props_1) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC rekwizyty 2 | [R19-11 Set Cup Down on Table, R21-40a Bed or Chair Movement](https://archive.org/details/Red_Library_Foley_Props_2) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC upadek | [Fight and body falls on stone](https://archive.org/details/SSE_Library_FIGHT) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC wiatr | [Steady wind](https://archive.org/details/SSE_Library_WIND) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC winda | [Elevator door open & close](https://archive.org/details/SSE_Library_MACHINES) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, auta 1 | [Red Library: Cars 1](https://archive.org/details/Red_Library_Cars_1) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, auta 2 | [Red Library: Cars 2](https://archive.org/details/Red_Library_Cars_2) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, klaksony | [Red Library: Bells, Horns, Whistles](https://archive.org/details/Red_Library_Bells_Horns_Whistles) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, kroki 1 | [Red Library: Footsteps 1](https://archive.org/details/Red_Library_Footsteps_1) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, kroki 2 | [Red Library: Footsteps 2](https://archive.org/details/Red_Library_Footsteps_2) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, kroki 3 | [Red Library: Footsteps 3](https://archive.org/details/Red_Library_Footsteps_3) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, kroki 4 | [Red Library: Footsteps 4](https://archive.org/details/Red_Library_Footsteps_4) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, motocykle | [Red Library: Motorcycles](https://archive.org/details/Red_Library_Motorcycles) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, narzędzia | [SSE Library: Tools](https://archive.org/details/SSE_Library_TOOLS) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, pojazdy | [SSE Library: Vehicles](https://archive.org/details/SSE_Library_VEHICLES) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| USC, psy | [Red Library: Animals, Dogs](https://archive.org/details/Red_Library_Animals_Dogs) | USC School of Cinematic Arts, Hugh M. Hefner Moving Image Archive (zbiór Sunset Editorial) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Łada | [Henkilöauto, lähtö asfaltilla: a car pulling away on asphalt, Lada 1500 Combi, 1981](https://commons.wikimedia.org/wiki/File:255122_ylearkisto_henkiloauto-lahto-asfaltilla-a-car-pulling-away-on-asphalt-lada-1500-combi-a-1981-model.wav) | Yle Arkisto | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Śmieciarka | [Garbage truck 2 (ID 3578)](https://bigsoundbank.com) | Joseph SARDIN, BigSoundBank.com | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

## Muzyka grajka

| Utwór | Kompozytor | Wykonanie | Licencja nagrania | Uwagi |
|---|---|---|---|---|
| [François, walc](https://freesound.org/s/120715/) | Adam Karasiński (zm. 1920) | nowe wykonanie na próbkach akordeonu: juskiddink, Miles_Thompson | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Próbka akordeonu „accordion notes” (juskiddink, CC BY 4.0) zmieniona: pocięta, przestrojona i zagrana z nut; bas: „accordion bass long Bb” (Miles_Thompson, freesound.org/s/560785, CC0). Nuty: Gebethner i Wolff, ok. 1910, archive.org/details/jbc.bj.uj.edu.pl.NDIGMUZ032592. Plik grajek/francois.mp3. |
| [Siekiera, motyka](https://freesound.org/s/120715/) | melodia bezimienna, znana z 1917 | nowe wykonanie na próbkach akordeonu: juskiddink, Miles_Thompson | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Próbka akordeonu „accordion notes” (juskiddink, CC BY 4.0) zmieniona: pocięta, przestrojona i zagrana z nut; bas: „accordion bass long Bb” (Miles_Thompson, freesound.org/s/560785, CC0). Nuty: B. Rudzki, Warszawa, druk z okładką z 1921. Bez słów. Plik grajek/siekiera-motyka.mp3. |

## Jeszcze wygenerowane

Te dźwięki zostają do czasu, aż znajdzie się dobre wolne nagranie.

| Dźwięk | Skąd jest dziś |
|---|---|
| Deska: ślizgi, krawędzie, fugi, poślizg, toczenie po drewnie, trawie i szynie | synteza; nie ma dość czystego nagrania |
| Oddech gracza i szelest ubrania | synteza |
| Metro i Dworzec: sygnał drzwi, napęd pociągu, hamulce i podmuch metra | synteza |
| Bramki i gong windy | synteza (prawdziwe też są elektroniczne) |
| Sygnalizatory dla niewidomych | synteza (prawdziwe też są elektroniczne) |
| Kebab: skwierczenie | synteza |
| Kliknięcia menu, zegar Pałacu | synteza |
| Gitarzysta na Patelni (gdy nie gra akordeonista) | synteza; akordeonista gra z prawdziwych próbek, patrz „Muzyka grajka” |
| Gwar rozmów | zmontowany z nagrań ElevenLabs, pliki poza tym repozytorium |
| Rozmowy, okrzyki, reakcje | ElevenLabs, zostają |
| Silnik elektryczny hulajnogi | nie ma go w grze: nie znaleźliśmy wolnego nagrania |

## Odrzucone

- BigSoundBank: strona nie pozwala na pobieranie przez AI. Siedem nagrań, które są w grze, Tadeusz pobrał sam; każdy plik ma w sobie zapis CC0.
- Zbiory Universal, Warner i Valentino na archive.org oznaczone jako „public domain”: wgrane przez osoby bez praw.
- Nagrania CC BY-SA (tramwaje z Wiednia, Melbourne, Sydney), NC i ND.
- Dźwięki przerobione z YouTube.
- Patelnia (maciej janasik): na nagraniu gra cudza piosenka.
