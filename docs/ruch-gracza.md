# Ruch gracza pieszo

Kod: `src/player/movement.js` (masa, skok), `stride.js` (rytm kroku i kamera), `legs.js` (stopy i poza), `body.js` (widoczne ciało), `motion.js` (ustawienie). Test: `node scripts/player-test.mjs`.

## Co wiemy ze źródeł

- W chodzie 0,6–2,2 m/s częstość kroków rośnie od ok. 1,5 do 2,4 Hz, a pochylenie głowy równoważy jej ruch w pionie, więc wzrok trzyma cel. Hirasaki, Moore, Raphan, Cohen 1999: https://link.springer.com/doi/10.1007/s002210050781
- Główna częstość ruchu głowy w pionie to ok. 2 Hz. MacDougall, Moore: https://cspeech.ucd.ie/Fred/docs/MacDougallMoore.pdf
- W chodzie środek ciężkości jest najwyżej w połowie podporu, najniżej, gdy obie stopy stoją; wychylenia to ok. 5 cm w pionie i 6 cm na boki. https://ouhsc.edu/bserdac/dthompso/web/gait/knmatics/gait.htm
- W sprincie prędkość dochodzi do pełnej wykładniczo, ze stałą ok. 0,8–0,9 s. https://cran.r-project.org/web/packages/shorts/readme/README.html
- W biegu podpór skraca się z prędkością, a rośnie faza lotu. Cavagna: https://doi.org/10.3390%2Fsym2031270

## Co dobraliśmy sami

Źródła nie podają wychyleń głowy w biegu w centymetrach. Przyjęte: chód 4,8 cm w pionie i 3,2 cm na boki, bieg 8,8 cm i 4 cm. Kroki na sekundę w biegu, ugięcie po lądowaniu, wysokość skoku i czas zmęczenia (ok. 25 s) też są dobrane na oko.
