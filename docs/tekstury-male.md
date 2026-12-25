# Tekstury przedmiotów: źródła

Licencja wszystkich plików: CC0. Sprawdzone 25.12.2026 na stronie każdego materiału z tabeli oraz na stronach licencji: <https://docs.ambientcg.com/license/> („All ambientCG assets are provided under the Creative Commons CC0 1.0 Universal License”) i <https://polyhaven.com/license>. Pobrane tego samego dnia w wersji 1K JPG, bez konta.

Format w `gotowe/` (w grze `public/tex/male/`): szary obraz 512 × 2048, cztery kwadraty jeden pod drugim: jasność względem średniej (0,5 = bez zmiany), normalna x, normalna y, chropowatość. Tak samo jak w `public/tex`, tylko bok 512 zamiast 1024. Barwa z oryginału nie jest używana.
Włókna drewna i sklejki, szlif stali i pasy wikliny biegną wzdłuż x obrazu. Składa je `zloz.py` z ustawień w `warstwy.json`; bok kafla w tabeli jest taki sam jak tam.

| Warstwa | Materiał | Źródło | Autor | Bok kafla | Zmiany |
|---|---|---|---|---|---|
| `drewno` | listwy, ławki, krzesła, maszty; słoje bez spoin | <https://ambientcg.com/a/Wood089> | ambientCG | 0,6 m (na oko) | mocniejsza rzeźba |
| `drewno-malowane` | malowane deski ze spoinami | <https://polyhaven.com/a/blue_painted_planks> | Rob Tuytel | 1,0 m (jak w źródle) | złagodzony kontrast |
| `sklejka` | rampy, blaty, parkany | <https://polyhaven.com/a/plywood> | Rob Tuytel | 1,0 m (w źródle 0,5 m) | dwa razy większa skala |
| `plotno` | parasole, markizy, leżaki | <https://polyhaven.com/a/rough_linen> | colormass (zdjęcia), Rico Cilliers (obróbka) | 0,5 m (w źródle 0,27 m) | grubszy splot i mocniejszy kontrast, żeby było go widać z 1–3 m |
| `metal-malowany` | latarnie, słupki, kosze, wiaty, paczkomaty | farba: <https://ambientcg.com/a/Metal027>, odpryski: <https://ambientcg.com/a/PaintedMetal004> | ambientCG | 1,2 m (na oko) | prawie gładka farba, odpryski tylko w trzech miejscach kafla |
| `stal` | poręcze, okucia, stal szczotkowana | <https://ambientcg.com/a/Metal009> | ambientCG | 0,5 m (na oko) | mocniejsza rzeźba |
| `plastik` | pojemniki, obudowy, zderzaki, krzesła | groszek: <https://ambientcg.com/a/Plastic013A>, rysy: <https://ambientcg.com/a/Plastic006> | ambientCG | 0,4 m (na oko) | wzmocniony groszek, rysy bardzo słabe |
| `wiklina` | krzesła ogródków | <https://ambientcg.com/a/Wicker010A> | ambientCG | 0,5 m (na oko) | bez zmian |
