# LoD2: bryły budynków z kształtem dachu, cztery arkusze centrum

Źródło: Główny Urząd Geodezji i Kartografii, `https://opendata.geoportal.gov.pl/InneDane/Budynki3D/LOD2/1465_gml.zip`, katalog `Modele_3D`. Paczka na serwerze ma datę 14 listopada 2018. Pobrane 28 grudnia 2026, tylko te cztery pliki. Warunki: dane bezpłatne, dowolne wykorzystanie (`docs/geoportal-wysokosci.md`).

| Plik | Spakowany | Rozpakowany | Budynków | Wschód (m) | Północ (m) |
|---|---|---|---|---|---|
| `1465_N-34-138-B-d-2-2.gml.gz` | 1,9 MB | 40,5 MB | 1430 | 634344–636575 | 486598–489027 |
| `1465_N-34-138-B-d-2-4.gml.gz` | 1,5 MB | 30,8 MB | 1258 | 634443–636605 | 484294–486724 |
| `1465_N-34-139-A-c-1-1.gml.gz` | 2,4 MB | 50,5 MB | 1682 | 636483–638708 | 486674–489060 |
| `1465_N-34-139-A-c-1-3.gml.gz` | 3,1 MB | 77,7 MB | 1860 | 636549–638763 | 484303–486735 |

- Format: CityGML 2.0, spakowane gzipem. Treść jest taka jak w paczce, sumy kontrolne CRC się zgadzają.
- Układ: EPSG:2180 (PUWG 1992). Współrzędne w pliku idą w kolejności **wschód, północ, wysokość**, w metrach.
- Wysokości: nad poziomem morza, układ PL-KRON86-NH. Skan NMPT i NMT w grze może być w innym układzie wysokości, więc przed porównaniem trzeba to sprawdzić.
- Wiek danych: rok źródła jest przy każdym budynku w atrybucie `aktZrodla` (np. 2012). Nowszych budynków w pliku nie ma.
- To surowe dane do przetworzenia. Gra ich nie czyta i nie powinny trafić na main.
