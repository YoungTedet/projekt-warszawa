# Okolice Zamku: jak gra radzi sobie z terenem

Cała gra zakłada ziemię na y = 0. Zamiast to zmieniać, **symulacja zostaje płaska**: y oznacza wszędzie wysokość nad gruntem w danym miejscu (kolizje, ludzie, deska, meble, mapy światła). Teren dodaje dopiero obraz.

1. **Podniesienie w shaderze.** Wspólny fragment `project_vertex` dodaje wierzchołkowi `teren(x, z) − teren(kamera)`. Kamera zostaje w płaskim układzie, więc odległości i zanikanie wzorów działają bez zmian. Teksturą jest siatka z `zamek-teren.bin`, dzielona na te same trójkąty co w `Teren.y()`.
2. **Cienie** mają mapy zapamiętywane między klatkami, więc tam poziom odniesienia jest stały (plac Zamkowy), a nie zależny od kamery.
3. **Budynki są sztywne.** Przy budowie siatki wierzchołek dostaje `y − teren(x, z) + podstawa`, więc po podniesieniu ściany i dachy są proste. Podstawa to najniższy punkt terenu pod obrysem, a ściana sięga od niej w dół zbocza. Kolizja zostaje od y = 0.
4. **Nawierzchnie** są cięte po oczkach siatki (2 m, ta sama przekątna), inaczej duży trójkąt przecina zbocze. Zbocze ma zasłaniać to, co za nim, więc najpierw rysuje się sama głębia terenu z `polygonOffset`.
5. **Murki, płoty i poręcze** są cięte co 2 m wzdłuż, żeby szły po zboczu. Schody: stopnie w obrazie, a w kolizji pochylnia ze znacznikiem `stairs`.
6. **Odrzucanie poza kadrem** (`Frustum.intersectsSphere`) w tym kawałku powiększa kulę o zakres wysokości.
7. **Deska** dostaje przyspieszenie z `Teren.spad()`: z górki jedzie sama, pod górę zwalnia.

Wybór obszaru: `src/obszar.js` czyta `?obszar=zamek`. Centrum nie wczytuje terenu i ma pozostać bez żadnej różnicy.
