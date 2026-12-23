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
| 1–6 | szybkie przejście do miejsc |
| H | pomoc |
| Esc | uwolnienie kursora |

## Testy

```bash
npm test
```

Automatyczny tester przechodzi z Ronda ONZ na Rondo Dmowskiego i z powrotem, wypuszcza 600 losowych piechurów i wypisuje współrzędne miejsc, w których gracz się blokuje lub przenika przez ściany. Osobny test szuka pokrywających się powierzchni i brył bez podparcia.

Architektura, układ współrzędnych oraz instrukcje dodania landmarku i powiększenia mapy są w [CLAUDE.md](CLAUDE.md).

## Dane

© OpenStreetMap contributors, licencja [ODbL](https://www.openstreetmap.org/copyright).
