# Kino letnie „Odlot” pod Pałacem (28 grudnia 2026)

Kod: `src/landmarks/kino-odlot.js` (układ, kolizje, kto siedzi), `src/landmarks/decor/kino-odlot.js` (rysowanie), `src/landmarks/decor/kino-film.js` (film i znak), `src/people/kino-widok.js` (widzowie, tylko nocą).
Życzenie Tadeusza: „kino letnie lot (u nas odlot), za dnia jest tam pusto, a w nocy siedzą ludzie i coś oglądają”, ze zdjęciem widowni o zmierzchu.
Źródła, z których spisaliśmy wygląd (oglądane w przeglądarce, nic nie zapisane): zdjęcia i filmy organizatora oraz sponsora, lista z linkami w `docs/referencje-filmy-2.md`, rozdział 5.

| Element | Skąd | Pewność |
|---|---|---|
| Ekran na osi wieży, przodem na południe, w czarnej kratownicy, z szarymi polami po bokach i kolumnami głośnikowymi | zdjęcia organizatora, zdjęcie Tadeusza | pewne, wymiary na oko (ok. 16 × 6,5 m) |
| Pas ogrodzenia z fioletowo-błękitnym banerem pod ekranem | zdjęcia z 2025 i 2026 | wygląd pewny, napis nasz |
| Dwa bloki po 8 rzędów z przejściem środkiem, za alejką mniejszy sektor w kilku kolorach | film z drona | pewne; liczba miejsc zmniejszona z ok. 900 do 359 |
| Granatowe leżaki z białym nadrukiem na klapie | zdjęcia | pewne |
| Kabina z dwóch kontenerów, dolny granatowy, górny jasny z dwoma oknami | zdjęcia i film | pewne |
| Czarny kontener z barem, czerwone namioty, pomarańczowe pufy, różowe leżaki pod palmami, ramka do zdjęć, ścianka z wyciętym samolotem, znak z trzech krzywych tabliczek | zdjęcia i film | pewne; dokładne miejsca przyjęte |
| Dokładne położenie | ekran przesunięty na u = 154, na południe od jezdni, która w grze biegnie przez u = 147 | dopasowane do mapy |
| Za dnia rozstawione, puste leżaki, szary ekran, zamknięty bar | ujęcie z drona przed seansem | pewne przed seansem, w południe domysł |

Nazwa, znak z tabliczkami, plakat z repertuarem, menu i film (sześć ujęć po 7 sekund z napisami) są wymyślone i narysowane w kodzie. Prawdziwego znaku linii lotniczych, plakatów ani kadrów z filmów nie ma.
Z gotowych rozwiązań: kontenery z `decor/budowa.js`, postacie, liście i poświata z kodu gry. Gotowego modelu leżaka na CC0 lub CC BY dostępnego bez konta nie szukaliśmy ponownie, bo prosty leżak z placu Centralnego wystarczył za wzór.

Do poprawiania: wiersze i odstępy leżaków w `RZEDY`, zapełnienie widowni w `WIDZOWIE`, pozy w `lezak()` (`clips.js`; to 19 wierszy tekstury ruchów, która jest teraz pełna, H = 8192).
