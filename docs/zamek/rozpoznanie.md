# Okolice Zamku Królewskiego: rozpoznanie

Sama notatka i dane, w grze nic się nie zmienia. Stan OpenStreetMap: 27 grudnia 2026.

Plik `osm.json.gz` (Overpass, © autorzy OpenStreetMap, ODbL) obejmuje prostokąt 52,2455–52,2515 N, 21,0085–21,0195 E, czyli ok. 750 × 670 m: Zamek z ogrodami, plac Zamkowy, Rynek z Syrenką, mury z Barbakanem, Mariensztat i Trasę W-Z.

## Co jest w OSM

| Rzecz | Liczba | Uwagi |
|---|---|---|
| Budynki | 352 | wysokość w metrach ma 16, liczbę pięter 234, kształt dachu 94 |
| Części budynków (`building:part`) | 351 | wysokość ma 251 |
| Sam Zamek (`r64436`) | 118 części | wysokości od 10 do 45 m, więc bryła z wieżą wyjdzie z danych |
| Ścieżki i place | ok. 890 | `footway`, `pedestrian`, `path` |
| Schody | 263 | wiele z liczbą stopni |
| Jezdnie | ok. 200 | w tym Trasa W-Z; 38 odcinków z tagiem `tunnel`, 28 z `bridge` |
| Mury i płoty | 138 `wall`, 91 `retaining_wall`, 22 `city_wall`, 102 `fence` | wysokość ma tylko część murów |
| Drzewa | 1077 | pojedyncze punkty |

Kolumna Zygmunta, Syrenka i pomniki to w danych tylko obrysy lub punkty: potrzebują własnych modeli. 113 budynków nie ma ani wysokości, ani pięter.

## Czego nie ma: teren

OSM nie podaje tu wysokości gruntu. Kilka punktów sprawdziłem w usłudze NMT Głównego Urzędu Geodezji i Kartografii (`services.gugik.gov.pl/nmt`, m n.p.m.):

| Miejsce | Wysokość | Względem placu Zamkowego |
|---|---|---|
| Rondo Dmowskiego (w grze y = 0) | 113,7 | +7 |
| Plac Zamkowy, Kolumna | 106,4 | 0 |
| Rynek, Syrenka | 103,9 | −2,5 |
| Barbakan | 97,2 | −9 |
| Pałac pod Blachą | 94,3 | −12 |
| Arkady Kubickiego | 89,2 | −17 |
| Mariensztat, rynek | 85,2 | −21 |
| Ogrody Zamkowe | 84,1 | −22 |
| Kamienne Schodki: góra i dół | 103,7 i 83,7 | −3 i −23 |

Pomiar punktowy może trafić na mur lub taras (Barbakan, Arkady), więc przed budową trzeba pobrać siatkę wysokości, a nie pojedyncze punkty.

## Jak to dołączyć

**Polecam osobny kawałek mapy, wczytywany po podróży w Mapach.**

- Od północnej krawędzi gry (52,2370) do tego obszaru brakuje ok. 950 m miasta. Ciągła mapa wymagałaby zbudowania także Krakowskiego Przedmieścia i okolic placu Piłsudskiego.
- Gra ma płaski teren na y = 0, a tu różnica wynosi ok. 23 m. Nawierzchnie, kolizje, piesi, auta i deska zakładają płaską ziemię. W osobnym kawałku można wprowadzić teren bez ryzyka dla gotowego centrum.
- Pamięć: wszystkie kafle są wczytane naraz, więc osobny kawałek nie dokłada się do centrum.

Kolejność prac: siatka wysokości i funkcja `teren(x, z)`, potem nawierzchnie i kolizje na zboczu, budynki osadzone na terenie, schody i mury, a na końcu Zamek, Kolumna, Syrenka i Barbakan jako osobne modele.

Do decyzji: zasada projektu mówi „dane wyłącznie z OpenStreetMap”. Teren trzeba wziąć z innego źródła, najpewniej z NMT GUGiK. Warunków licencji jeszcze nie sprawdziłem.
