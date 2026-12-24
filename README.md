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
| M | dźwięk |
| H | pomoc |
| Esc | uwolnienie kursora |

## Deskorolka

| Klawisz | Działanie |
|---|---|
| W / S | odpychanie / hamowanie |
| A / D | skręt, a w powietrzu obrót (frontside i backside 180, 360) |
| Spacja | przytrzymaj i puść w odpowiednim momencie: ollie |
| J, K, L | w powietrzu: kickflip, heelflip, shove-it; drugie naciśnięcie łapie deskę |
| U, O | w powietrzu: varial kickflip i 360 flip, łapane tak samo |
| G | przytrzymaj w powietrzu: grab; puść, zanim dotkniesz ziemi |
| E | nad krawędzią lub poręczą: 50-50 albo boardslide, zależnie od ustawienia deski; balans A / D |
| E + W lub S | W lub S naciśnięte dopiero w locie: nosegrind i noseslide albo 5-0 i tailslide |
| Q | manual (z W: nose manual), balans W / S; łączy triki w jedną linię |
| S + A lub D | przy prędkości: powerslide, czyli szybkie hamowanie bokiem |
| W na rampie | z W przelatujesz nad krawędzią, bez W wracasz na rampę |
| Spacja lub W po glebie | szybsze wstanie |
| R / T | powrót na start / ustawienie startu w tym miejscu |

Jeździć da się po poręczach, ławkach, peronach, a także po niskich murkach, cokołach i cembrowinach fontann. Ślizg sam przechodzi przez łagodne załamania krawędzi, więc fontannę można objechać dookoła. Wpadnięcie do wody to gleba.

Spację można przytrzymać jeszcze przed lądowaniem, żeby od razu naładować następne ollie. E można trzymać wcześniej, zanim deska dotknie krawędzi.

Pad (układ Xbox): lewa gałka skręca, RT odpycha, LT hamuje, A to ollie, X kickflip, B heelflip, LB shove-it, Y ślizg, RB manual, krzyżak w górę 360 flip, w lewo varial kickflip, w dół grab. Prawa gałka obraca kamerę, Start wraca na start, Back go ustawia.

W Zagrodzie rampy działają jak prawdziwe: pod górę tracisz prędkość, a rozpęd wyrzuca z krawędzi w powietrze.

Liczy się wyczucie: za krótkie lub za długie wybicie, zbyt późne złapanie deski albo niedokręcony obrót kończą się glebą.

## Testy

```bash
npm test
```

Automatyczny tester przechodzi z Ronda ONZ na Rondo Dmowskiego i z powrotem, wypuszcza 600 losowych piechurów i wypisuje współrzędne miejsc, w których gracz się blokuje lub przenika przez ściany. Pozostałe testy szukają pokrywających się powierzchni i brył bez podparcia, sprawdzają triki botem oraz pilnują ruchu ulicznego (kolizje, czerwone światła, korki).

Architektura, układ współrzędnych oraz instrukcje dodania landmarku i powiększenia mapy są w [CLAUDE.md](CLAUDE.md).

## Dane

Sklepy i lokale stoją tam, gdzie w rzeczywistości, i mają prawdziwą branżę, ale wszystkie nazwy na szyldach są zmyślone.

© OpenStreetMap contributors, licencja [ODbL](https://www.openstreetmap.org/copyright).
