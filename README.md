# Warszawa 3D

Spacer po centrum Warszawy w przeglądarce: kwartał między al. Jana Pawła II, Marszałkowską, Świętokrzyską i Al. Jerozolimskimi z najbliższym otoczeniem. Miasto powstaje w całości z kodu i danych OpenStreetMap, bez gotowych modeli i zdjęć.

## Uruchomienie

Potrzebny jest Node.js 22.12 lub nowszy.

```bash
npm install && npm run data && npm run dev
```

Otwórz adres wypisany w terminalu. `npm run data` można pominąć, bo gotowy plik jest w repozytorium. Uruchom je, żeby odświeżyć dane.

## Sterowanie

| Klawisz | Działanie |
|---|---|
| WASD lub strzałki + mysz | chodzenie i rozglądanie się |
| Shift | bieg |
| F | lot i lądowanie (także na dachach) |
| Spacja / Q | w górę / w dół w locie |
| N | dzień, złota godzina, noc |
| 1–8 | szybkie przejście do miejsc (7 to miejscówka na deskę, 8 to skatepark Zagroda) |
| B | wejście na deskorolkę i zejście z niej |
| Enter | menu: miejsca, wyzwania, triki, sterowanie, ustawienia |
| M | dźwięk |
| H | pomoc |
| Esc | uwolnienie kursora |

## Deskorolka

Deską steruje się gestami stóp: przysiad w jedną stronę i szybki ruch w drugą. O triku decyduje kształt gestu, a o wysokości czas przysiadu i tempo wybicia. Na padzie robi to prawa gałka, na klawiaturze mysz albo strzałki. Pierwsze kroki pokazują lekcje na ekranie, a rysunki wszystkich gestów są w menu.

| Działanie | Pad (Xbox / PlayStation) | Klawiatura i mysz |
|---|---|---|
| stopy i deska | prawa gałka | mysz albo strzałki |
| skręt i balans, w locie obrót | lewa gałka | A D |
| odepchnięcie, drugą nogą | A / ✕, X / □ | Spacja, X (samo W rozpędza do spokojnej jazdy) |
| hamowanie, ze skrętem powerslide | B / ○ | S |
| revert tuż po lądowaniu | lewa gałka w dół i na bok | C albo S z A lub D |
| chwyt lewą i prawą ręką (na rampie pompowanie) | LT i RT / L2 i R2 | Q i E |
| przelot z rampy na podest | lewa gałka w górę | W |
| postaw znacznik, wróć do niego | LB i krzyżak w dół, LB i krzyżak w górę | T, R |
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

Ślizg nie ma przycisku: trzeba wskoczyć na krawędź. Wzdłuż wychodzi 50-50, w poprzek boardslide, a lekki ruch w dół lub w górę w locie zmienia je w 5-0 i tailslide albo nosegrind i noseslide. Po czystym lądowaniu przez chwilę można przedłużyć linię manualem albo revertem. Różne triki podnoszą mnożnik, powtórki dają połowę punktów.

Poziomy trudności (Ustawienia): **łatwy** wybija wysoko, przyciąga do krawędzi i pomaga w balansie, **normalny** sam łapie deskę, a **hardcore** wybija niżej, nie pomaga, a deskę łapie się osobnym pchnięciem gałki. Zapisują się: poziom, sterowanie, ustawienie stóp, rekordy i zaliczone wyzwania (dziesięć miejsc w kwartale).

### Sterowanie proste

Do wyboru w ustawieniach. Każdy trik ma własny klawisz, a mysz obraca kamerę.

| Klawisz | Działanie |
|---|---|
| W / S | odpychanie / hamowanie, z A lub D powerslide |
| A / D | skręt, a w powietrzu obrót |
| Spacja | przytrzymaj i puść w odpowiednim momencie: ollie |
| J, K, L, U, O | w powietrzu: kickflip, heelflip, shove-it, varial kickflip, 360 flip; drugie naciśnięcie łapie deskę |
| G | przytrzymaj w powietrzu: grab; puść, zanim dotkniesz ziemi |
| E | ślizg; W lub S naciśnięte dopiero w locie: nosegrind i noseslide albo 5-0 i tailslide |
| Q | manual (z W: nose manual), balans W / S |
| C | revert tuż po lądowaniu |

### Pad pieszo

Lewa gałka chodzi, prawa rozgląda się, A biegnie, Y wchodzi na deskę, LT i RT opuszczają i unoszą w locie, a Menu otwiera szybkie miejsca, porę dnia, lot i dźwięk. Pad musi zgłaszać w przeglądarce układ standardowy. Dźwięk przeglądarka włącza dopiero po kliknięciu lub naciśnięciu klawisza.

### Na czym jeździć

Po poręczach, ławkach, peronach, niskich murkach, cokołach i cembrowinach fontann. Ślizg sam przechodzi przez łagodne załamania krawędzi, więc fontannę można objechać dookoła. Wpadnięcie do wody to gleba, a trawa mocno hamuje.

W Zagrodzie rampy działają jak prawdziwe: pod górę tracisz prędkość, a rozpęd wyrzuca z krawędzi w powietrze.

Liczy się wyczucie: za niskie wybicie, niedokręcony obrót albo utrata balansu kończą się glebą, a gra pisze, co poszło nie tak.

## Testy

```bash
npm test
```

Automatyczny tester przechodzi z Ronda ONZ na Rondo Dmowskiego i z powrotem, wypuszcza 600 losowych piechurów i wypisuje współrzędne miejsc, w których gracz się blokuje lub przenika przez ściany. Pozostałe testy szukają pokrywających się powierzchni i brył bez podparcia, sprawdzają triki botem oraz pilnują ruchu ulicznego (kolizje, czerwone światła, korki).

Architektura, układ współrzędnych oraz instrukcje dodania landmarku i powiększenia mapy są w [CLAUDE.md](CLAUDE.md).

## Dane

Sklepy i lokale stoją tam, gdzie w rzeczywistości, i mają prawdziwą branżę, ale wszystkie nazwy na szyldach są zmyślone.

© OpenStreetMap contributors, licencja [ODbL](https://www.openstreetmap.org/copyright).
