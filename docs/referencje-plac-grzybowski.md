# Plac Grzybowski i okolica: źródła

Układ (obrys stawu, murki, trawniki, ławki, kosze, drzewa, bryły kościoła i arkad, osie ulic, zatoka przy Twardej) pochodzi z OpenStreetMap. Wygląd: zrzuty ekranu, które Tadeusz zrobił sam i przysłał 31.12.2026 (zdjęcia z sierpnia 2021, sierpnia 2024 i maja 2026; przy różnicach ważniejsze są nowsze). Zdjęcia służyły tylko do porównania, nic z nich nie trafiło do plików gry.

## Co z czego

| W grze | Źródło | Przyjęte przez nas |
|---|---|---|
| staw, kładki, stopnie | obrys wody i schodów z OSM | głębokość (ścieżki 0,75 m, dno 0,97 m poniżej płyty), kształt kamieni na brzegu, trysk |
| murki, ławy, ławki z desek | OSM | wymiary, kierunek siedzisk |
| granitowe kostki, donice, słupki, lampki, plansze wystawy | zdjęcia | dokładne miejsca; treść plansz jest zmyślona |
| rośliny | trawniki z OSM, zdjęcia | gatunki w rabatach |
| kościół Wszystkich Świętych | `building:part` z OSM (rzut, wysokości, miedź) | podział elewacji, profile, wymiary okien; środek fasady jest na zdjęciach zasłonięty drzewami i rusztowaniem, więc portale i pilastry są odtworzone w przybliżeniu |
| arkady | obrys i wysokość z OSM, zdjęcia | przekrój, kraty |
| bloki Bagno 3, 5, 7, Atelier Residence, Twarda 1 | bryły z OSM i skanu GUGiK | rytm okien, kolory, rozstaw słupów |
| kostka na Bagno i przy arkadach, szyny po tramwaju | osie ulic z OSM, zdjęcia | odsunięcie szyn od osi (1,9 m), rozmiar kostki |

Rusztowań na kościele (2026) nie ma celowo, bo są tymczasowe. Marki ze zdjęć nie trafiły do gry.

## Gotowe rozwiązania

Gotowego modelu tego kościoła na otwartej licencji nie znaleźliśmy (wyszukiwanie 31.12.2026), więc jest zbudowany od zera. Wzięte: OpenStreetMap (ODbL), faktury CC0, które gra już ma, oraz własne narzędzia projektu (`Wall`, `Carver`, skórki, woda fontann, teren karty z obelisku).

## Pliki

`src/geo/staw.js` (teren i woda), `src/landmarks/plac-grzybowski.js`, `kosciol-grzybowski.js`, `okolica-grzybowski.js` (dane i kolizje, `JEZDNIE_GLSL` = kostka i szyny w shaderze asfaltu) i te same nazwy w `src/landmarks/decor/`.
