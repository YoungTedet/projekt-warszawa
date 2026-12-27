# Okolice Zamku: jak gra radzi sobie z terenem

Cała gra zakłada ziemię na y = 0. Zamiast to zmieniać, **symulacja zostaje płaska**: y oznacza wszędzie wysokość nad gruntem w danym miejscu (kolizje, ludzie, deska, meble, mapy światła). Teren dodaje dopiero obraz.

1. **Podniesienie w shaderze, w jednym miejscu** (`src/world/teren-gl.js`). W tym kawałku mapy opakowujemy `gl.shaderSource`: każdy shader wierzchołków, który używa `projectionMatrix`, dostaje nowe `main`. Po starym `main` odtwarza z `gl_Position` punkt świata (x, z) i dodaje `podniesienie − poziom odniesienia`. Nie trzeba więc zmieniać trzydziestu plików ze shaderami. Niebo i smuga samolotu są pominięte (kierunki, nie punkty).
   - Siatka wysokości: tekstura na jednostce 31, której three.js nie używa. Poziomy odniesienia: blok uniformów na wiązaniu 23. Oba podpina opakowane `gl.useProgram` przy pierwszym użyciu programu.
   - Kamera zostaje w płaskim układzie; poziom odniesienia w kadrze to `teren(kamera)`.
   - Varying `kwLift` niesie podniesienie do shadera pikseli: potrzebują go tylko współrzędne cienia w `light.js`.
2. **Cienie** (rzut równoległy, `projectionMatrix[2][3] == 0`) mają mapy zapamiętywane między klatkami, więc poziom odniesienia jest tam stały: plac Zamkowy.
3. **Budynki są sztywne.** Atrybut `aBaza` (jedna wartość na grupę brył) zastępuje teren pod wierzchołkiem; brak atrybutu daje 0 i zwykły teren. Baza to 75. centyl terenu na obrysie, a poniżej niej dochodzi osobna siatka cokołów do gruntu. Szyldy, balkony i dachy dostają bazę najbliższego budynku. Kolizja zostaje od y = 0.
4. **Nawierzchnie** są cięte po oczkach siatki (2 m, ta sama przekątna), inaczej duży trójkąt przecina zbocze. Zbocze ma zasłaniać to, co za nim, więc najpierw rysuje się sama głębia terenu z `polygonOffset`.
5. **Murki, płoty i poręcze** są cięte co 2 m wzdłuż, żeby szły po zboczu. Schody: stopnie w obrazie, a w kolizji pochylnia ze znacznikiem `stairs`.
6. **Odrzucanie poza kadrem** (`Frustum.intersectsSphere`) w tym kawałku powiększa kulę o zakres wysokości.
7. **Deska** dostaje przyspieszenie z `Teren.spad()`: z górki jedzie sama, pod górę zwalnia.

Wybór obszaru: `src/obszar.js` czyta `?obszar=zamek`. Centrum nie wczytuje terenu i ma pozostać bez żadnej różnicy.

## Stan po etapach 1–8

Gotowe: teren, dane, wczytanie z `?obszar=zamek`, chodzenie i deska, zabytki, ludzie, podróż z Map w telefonie.
Uproszczone: okna i detale Zamku, posągi, Arkady Kubickiego. Brakuje tunelu Trasy W-Z i dalekiego tła. Skarpa przy Trasie faluje, a trawa przy murach ma ząbkowany brzeg.
Smugi latarni na posadzce mają tu 9 próbek zamiast 3 (`SMUGI` w `surface.js`), bo mapa lamp jest gęstsza niż w centrum.
