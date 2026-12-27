# Teren wokół Zamku

- **Źródło:** Numeryczny Model Terenu (NMT), siatka co 1 m, Główny Urząd Geodezji i Kartografii. Pobrane 27 grudnia 2026 z usługi WCS `mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF` (w opisie usługi: `fees: none`).
- **Warunki:** „Dane NMT są dostępne bezpłatnie i możliwe do dowolnego wykorzystania.” (https://www.geoportal.gov.pl/pl/dane/numeryczny-model-terenu-nmt/, sprawdzone 27 grudnia 2026).
- **Podpis:** regulamin Geoportalu (§ 3 ust. 2) wymaga podania źródła przy publikacji materiałów z serwisu. Nie jest jasne, czy obejmuje to pobrane dane, więc w grze i w dokumentach podajemy: „Wysokości terenu: GUGiK, NMT”.
- **Wyjątek od zasady „tylko OpenStreetMap”:** dotyczy samych wysokości gruntu w tym kawałku mapy. Zlecenie z 27 grudnia 2026.

`python3 scripts/zamek/teren.py` pobiera wycinek i zapisuje `public/data/zamek-teren.bin`: siatka co 2 m, centymetry, y = 0 to 77 m n.p.m. (`zero` w `config/zamek.js`). Model nie zawiera budynków; mury oporowe są w nim wygładzone do ok. 2 m. Skrypt łagodzi też najostrzejsze uskoki (`wygladz`: różnica ponad 1,8 m między sąsiednimi punktami), bo na siatce co 2 m wychodziły z nich zęby przy Barbakanie i fale na skarpie przy Trasie W-Z. Zmienia to 8% punktów, najmocniej przy samych murach (do 4,2 m); reszta zostaje jak w NMT.

`src/geo/teren.js` podaje wysokość `y(x, z)` i nachylenie `spad(x, z)`. Test `npm run test:teren` porównuje siatkę z 60 odczytami z osobnej usługi punktowej `services.gugik.gov.pl/nmt`.
