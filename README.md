# Warszawa 3D

Spacer po centrum Warszawy w przeglądarce: kwartał między al. Jana Pawła II, Marszałkowską, Świętokrzyską i Al. Jerozolimskimi z najbliższym otoczeniem. Miasto powstaje z kodu i danych OpenStreetMap, bez gotowych modeli 3D.

## Uruchomienie

Potrzebny jest Node.js 22.12 lub nowszy.

```bash
npm install
npm run dev
```

Otwórz adres wypisany w terminalu (zwykle http://localhost:5173). Dane miasta są w repozytorium, więc niczego więcej nie trzeba pobierać; `npm run data` odświeża je z OpenStreetMap. Wersję produkcyjną tworzy `npm run build`, a pokazuje `npx vite preview`.

Nagrania rozmów przechodniów są w folderze `glosy/`, więc po pobraniu projektu ludzie od razu rozmawiają na głos. Po dołożeniu nowych plików uruchom ponownie `npm run dev`. **To repozytorium musi zostać prywatne**, dopóki są w nim te nagrania: przed upublicznieniem trzeba je usunąć z plików i z historii ([lista](docs/przed-upublicznieniem.md)).

## Sterowanie

| Klawisz | Działanie |
|---|---|
| WASD lub strzałki + mysz | chodzenie i rozglądanie się |
| Shift | bieg |
| F | lot i lądowanie (także na dachach) |
| Spacja | skok, wyższy i dalszy z rozbiegu (pad: X / □) |
| Spacja / Q | w górę / w dół w locie |
| N | dzień, złota godzina, noc |
| P | telefon: karty i talie, mapy (podróż w dowolne miejsce), radio, aparat (pad: krzyżak w lewo) |
| B | wejście na deskorolkę i zejście z niej |
| E | złap ławkę albo drewnianą płytę i odstaw ją gdzie indziej (pad: B / ○); Q obraca (pad: RB / R1) |
| Enter | menu: miasto, wyzwania, triki, sterowanie, ustawienia, grafika |
| M | dźwięk |
| H | pomoc |
| Esc | uwolnienie kursora |

## Grafika

Przycisk „Grafika” u góry po prawej albo ostatnia zakładka menu (Enter, na padzie Menu / Options). Zmiany widać od razu i zapisują się w przeglądarce.

| Zestaw | Dla kogo |
|---|---|
| Automatyczna (domyślna) | obniża jakość, gdy klatki trwają za długo, i ostrożnie ją przywraca |
| Niska, Średnia | słabsze komputery, praca na baterii |
| Wysoka | pełny wygląd miasta |
| Ultra | pełna rozdzielczość ekranu i największe zasięgi |

Zmiana pojedynczej opcji przełącza zestaw na „Własne”. Mokre ulice, klisza filmowa, wersja kolorów, pole widzenia, limit klatek i licznik klatek nie należą do zestawów, więc działają z każdym. „Przywróć domyślne” wraca do trybu automatycznego. Paski przy opcjach pokazują zmierzony wpływ na płynność; najwięcej daje niższa rozdzielczość. Potem liczą się poświata, wygładzanie krawędzi i cieniowanie zakamarków.

Menu działa z klawiatury (strzałki, Enter, Esc, Tab i Shift + Tab), z pada (krzyżak lub lewa gałka, zderzaki zmieniają zakładki) i myszą. Stopka podpowiada przyciski urządzenia użytego ostatnio.

## Deskorolka

Deską steruje się gestami stóp: przysiad w jedną stronę i szybki ruch w drugą. O triku decyduje kształt gestu, a o wysokości czas przysiadu i tempo wybicia. Na padzie robi to prawa gałka, na klawiaturze mysz albo strzałki. Pierwsze kroki pokazują lekcje na ekranie, a rysunki wszystkich gestów są w menu.

| Działanie | Pad (Xbox / PlayStation) | Klawiatura i mysz |
|---|---|---|
| stopy i deska | prawa gałka | mysz albo strzałki |
| skręt i balans, w locie obrót | lewa gałka | A D |
| odepchnięcie, drugą nogą | A / ✕, X / □ | Spacja, X (przytrzymane: sprint; samo W trzyma spokojną jazdę, a W z Shiftem sprint) |
| hamowanie, ze skrętem powerslide | B / ○ | S |
| revert tuż po lądowaniu | lewa gałka w dół i na bok | C albo S z A lub D |
| chwyt lewą i prawą ręką (na rampie pompowanie) | LT i RT / L2 i R2 | Q i E |
| przelot z rampy na podest | lewa gałka w górę | W |
| postaw znacznik, wróć do niego | LB i krzyżak w dół, LB i krzyżak w górę | T, R |
| kamera: zza deski albo z oczu skatera | R3 (wciśnięta prawa gałka) | V |
| rozglądanie się, gdy patrzysz z oczu | krzyżak | mysz; triki myszą robisz wtedy z przytrzymanym lewym przyciskiem |
| zejdź z deski lub wejdź | Y / △ | B |
| menu | Menu / Options | Enter |

| Trik | Gest (lewa stopa z przodu; goofy i switch odwrotnie) |
|---|---|
| ollie, nollie | dół i szybko w górę; góra i szybko w dół |
| kickflip, heelflip | dół, potem w górę na skos w lewo; w prawo |
| pop shove-it, FS | z dołu łukiem po obwodzie w lewo; w prawo |
| varial kickflip, hardflip | start na dole i w prawo; na dole i w lewo; potem w górę w lewo |
| varial heelflip, inward heelflip | start na dole i w lewo; na dole i w prawo; potem w górę w prawo |
| 360 flip, laser flip | start z prawej, przez dół, w górę w lewo; lustrzanie |
| manual, nose manual | lekko w dół; lekko w górę; ze strzałkami trzymaj Shift, balans W i S |

**Ślizgi.** Wystarczy wyskoczyć w stronę murka, ławki lub poręczy: gra sama wyczuwa krawędź i dociąga do niej deskę, w każdym sterowaniu i bez przycisku. Rodzaj gra oblicza z lotu, czyli z ustawienia deski i miejsca, w którym kończy się tor. Deska wzdłuż to 50-50. Obrót zaczęty w stronę krawędzi to boardslide, a gdy lot kończy się ponad 20 cm przed krawędzią i trafia na nią sam nos, noseslide. Obrót od krawędzi to lipslide, a tuż przed nią tailslide. Resztę obrotu deska dokręca sama. Rodzaj można też wymusić: gałka stóp wychylona w locie od nowa w dół daje 5-0 i tailslide, a w górę nosegrind i noseslide. Najlepszy jest skos do 45°; skok wzdłuż w odległości ponad pół metra, od krawędzi albo wysoko nad nią kończy się zwykłym lądowaniem.

W ślizgu balansuje lewa gałka albo A i D. Lekki ruch stopami w dół albo dowolny w górę przenosi ciężar na ogon albo nos (pełne wychylenie w dół to przysiad do zeskoku), a przytrzymanie w bok obraca deskę o 90°. Zeskok to zwykłe ollie albo flip, także z obrotem.

**Krawężniki.** Wjazd z jezdni w wysoki krawężnik zatrzymuje kółka i kończy się glebą; przy prędkości spacerowej deska tylko staje, a pod bardzo małym kątem zsuwa się wzdłuż kamienia. Na chodnik wskakuje się ollie, wjeżdża w manualu z nosem w górze albo obniżeniem przy przejściu lub bramie. Zjazd na jezdnię nie wymaga niczego. Po wysokich krawężnikach da się ślizgać jak po murkach: ollie pod skosem do 45° albo slappy, czyli najazd w przysiadzie pod małym kątem bez wyskoku. Kamień hamuje mocniej niż stal.

 Po czystym lądowaniu przez chwilę można przedłużyć linię manualem albo revertem. Różne triki podnoszą mnożnik, powtórki dają połowę punktów.

Poziomy trudności (Ustawienia): **łatwy** wybija wysoko, lekko przyciąga do krawędzi i pomaga w balansie, **normalny** sam łapie deskę i delikatnie dociąga do krawędzi, a **hardcore** wybija niżej, nie pomaga, a deskę łapie się osobnym pchnięciem gałki. Zapisują się: poziom, sterowanie, ustawienie stóp, rekordy i zaliczone wyzwania (dziesięć miejsc w kwartale).

### Sterowanie proste

Do wyboru w ustawieniach. Każdy trik ma własny klawisz, a mysz obraca kamerę.

| Klawisz | Działanie |
|---|---|
| W / S | odpychanie / hamowanie, z A lub D powerslide |
| A / D | skręt, a w powietrzu obrót |
| Spacja | przytrzymaj i puść w odpowiednim momencie: ollie |
| J, K, L, U, O | w powietrzu: kickflip, heelflip, shove-it, varial kickflip, 360 flip; drugie naciśnięcie łapie deskę |
| G | przytrzymaj w powietrzu: grab; puść, zanim dotkniesz ziemi |
| W / S nad krawędzią lub w ślizgu | nosegrind i noseslide albo 5-0 i tailslide |
| E w ślizgu | obraca deskę wzdłuż lub w poprzek; samo wejście w ślizg klawisza nie potrzebuje |
| Q | manual (z W: nose manual), balans W / S |
| C | revert tuż po lądowaniu |

### Pad pieszo

Lewa gałka chodzi, prawa rozgląda się, A biegnie, Y wchodzi na deskę, LT i RT opuszczają i unoszą w locie, a Menu otwiera szybkie miejsca, porę dnia, lot i dźwięk. Pad musi zgłaszać w przeglądarce układ standardowy. Dźwięk przeglądarka włącza dopiero po kliknięciu lub naciśnięciu klawisza.

### Na czym jeździć

Po poręczach, ławkach, peronach, niskich murkach, cokołach i cembrowinach fontann. Ślizg sam przechodzi przez łagodne załamania krawędzi, więc fontannę można objechać dookoła. Wpadnięcie do wody to gleba, a trawa mocno hamuje.

W Zagrodzie rampy działają jak prawdziwe: pod górę tracisz prędkość, a rozpęd wyrzuca z krawędzi w powietrze.

Liczy się wyczucie: za niskie wybicie, niedokręcony obrót albo utrata balansu kończą się glebą, a gra pisze, co poszło nie tak. Po upadku deska odjeżdża osobno i zostaje tam, gdzie się zatrzyma, a postać wstaje i dalej idzie pieszo; ten sam przycisk co przysiad skraca zbieranie się. Na deskę wchodzi się samemu klawiszem B (na padzie Y): blisko deski w miejscu, gdzie leży, a z daleka deska jest przywoływana. Powrót do znacznika (R, na padzie LB i krzyżak w górę) działa też pieszo i od razu stawia na desce.

## Testy

```bash
npm test
```

Automatyczny tester przechodzi z Ronda ONZ na Rondo Dmowskiego i z powrotem, wypuszcza 600 losowych piechurów i wypisuje współrzędne miejsc, w których gracz się blokuje lub przenika przez ściany. Pozostałe testy szukają pokrywających się powierzchni i brył bez podparcia, sprawdzają triki botem, pilnują ruchu ulicznego (kolizje, czerwone światła, korki) oraz ustawień grafiki (zapis, zestawy, tryb automatyczny).

Architektura, układ współrzędnych oraz instrukcje dodania landmarku i powiększenia mapy są w [CLAUDE.md](CLAUDE.md).

## Mapa folderów

| Folder | Co zawiera |
|---|---|
| `src/` | gra: `world/` miasto, `landmarks/` ręczne modele, `skate/` deskorolka, `people/` ludzie, `traffic/` ruch, `underground/` metro i przejścia, `ui/` interfejs |
| `config/` | zasięg mapy, miejsca startowe, miejscówki na deskę |
| `scripts/` | pobieranie i budowanie danych, testy, składanie reklam (`grafiki/`) |
| `public/` | gotowe dane miasta, tekstury i atlas reklam |
| `docs/` | źródła, z których odtworzone są miejsca, opis tekstur i reklam, lista prac w toku |

## Wspólna praca

Zasady są w [CONTRIBUTING.md](CONTRIBUTING.md), a lista tego, co jest w toku i co dalej, w [docs/w-toku.md](docs/w-toku.md).

## Źródła i licencje

- **Mapa:** © OpenStreetMap contributors, licencja [ODbL](https://www.openstreetmap.org/copyright). Podpis na mapie musi zostać. Wysokości budynków i kształty dachów: Główny Urząd Geodezji i Kartografii, NMPT i modele LoD2 (`docs/geoportal-wysokosci.md`). Sklepy stoją tam, gdzie w rzeczywistości, i mają prawdziwą branżę, ale nazwy na szyldach są zmyślone.
- **Tekstury:** [Poly Haven](https://polyhaven.com/license), licencja CC0. Lista plików i autorów: [docs/tekstury.md](docs/tekstury.md).
- **Głosy rozmów:** wygenerowane przez sztuczną inteligencję (ElevenLabs, model eleven_v4, plan Starter), głosami z biblioteki ElevenLabs i kilkoma zaprojektowanymi z opisu. Nie naśladują prawdziwych osób. Nagrania służą tylko tej grze i nie obejmie ich licencja kodu. Są w `glosy/`, dopóki repozytorium jest prywatne.
- **Reklamy i szyldy:** parodie. Zdjęcia do nich wygenerował model obrazów, napisy i znaki składa kod. Szczegóły: [docs/grafiki.md](docs/grafiki.md).
- **Zdjęcia miejsc:** służyły tylko jako wzór, nie ma ich w repozytorium. Źródła wymieniają pliki `docs/referencje-*.md`. Nie korzystamy z Google Maps ani Street View.
- Projekt jest prywatny i nie ma jeszcze licencji na kod.
