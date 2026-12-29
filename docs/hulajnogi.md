# Hulajnogi na wynajem

Hulajnogi stojące w mieście (`PROP.SCOOTER`, 198 sztuk w centrum) można wypożyczyć, pojechać nimi dokąd się chce i zostawić w dowolnym miejscu.

- **Wypożyczenie:** przy hulajnodze, także leżącej, E albo B na padzie. Kosztuje 4 zł z portfela (`NAJEM.cena`). Zostawiona hulajnoga jest opłacona, więc można na nią wrócić za darmo, dopóki obsługa jej nie odwiezie (10 minut i 70 m od gracza).
- **Jazda:** W i S albo RT i LT, skręt lewą gałką, spacja albo B poślizg, E albo A podskok, F albo klik lewej gałki dzwonek, V albo klik prawej gałki widok z oczu lub zza pleców (zapamiętany). Najwyżej 30 km/h (`NAJEM.V`), bez turbo i buchów.
- **Zejście:** B na klawiaturze, Y na padzie. Przy większej prędkości gracz zeskakuje w biegu, a hulajnoga się przewraca.
- Telefon, radio, mapa i minimapa działają w trakcie jazdy, a podróż z mapy zabiera hulajnogę ze sobą. Można zjechać schodami do przejść podziemnych i z nich wyjechać.
- W okolicach Zamku wypożyczania jeszcze nie ma.

## Kod

- `src/player/najem-zasady.js`: cena, prędkość, zasięg, ogranicznik (bez three.js). `src/player/najem.js`: `Najem`, czyli wsiadanie, wejście, kamera, zderzenia, zejście.
- Jazda, postać, dźwięk i kierownica są z wyścigu (`src/misje/wyscig`: `Jazda`, `Jezdziec`, `Dzwiek`, `Hulajka`), a kamera to wspólny `kamera.js`. Zmiana progów w `J` zmienia oba miejsca. `Jazda.dno = -Infinity` wpuszcza pod ziemię.
- `Rzeczy.wypozycz()`, `zostaw()` i `najblizsza()` w `src/player/rzeczy.js`; stan `jedzie` ukrywa hulajnogę, `poza` znaczy, że stoi poza swoim miejscem.
- `straznik()` kończy jazdę, gdy gracza przejmie misja, deska, lot albo przeniesienie z menu.
- Test: `npm run test:najem`.

## Gotowe rozwiązania

Szukane przy fizyce wyścigu (grudzień 2026): TreadJS wymaga danych opon samochodowych, a Rapier i cannon-es potrzebują drugiej kopii miasta do zderzeń. Dlatego jazda korzysta z naszego modelu z wyścigu, ze wzorem Pacejki. Nowych modeli ani nagrań nie dodano.
