# Szyldy sklepów

Każdy zwykły lokal (618 nazw) ma własny projekt: układ, czcionki, barwy, godło i tło. Sieci ze znakiem (`src/data/sieci.js`, `ZNAK`) zostają przy swoich logo z atlasu grafik.

## Jak to działa

1. `src/data/nazwy-lokali.js` – nazwy według branż: człon, nazwa, godło. Po zmianie: `npm run data:build`.
2. `scripts/szyldy/projekt.mjs` – losuje projekt z nazwy i miejsca. Wagi układów, hasła i rysunki dla branż są w `BR`, czcionki w `KROJE`, barwy w `PALETY`, obrazy tła w `OB`. Szyldy w promieniu 26 m nie mogą mieć tego samego układu, palety ani czcionki.
3. `scripts/szyldy/rysuj.js` – rysuje układy (`UKLADY`) na płótnie, w centymetrach. Tryb `b` to blask po zmroku.
4. `scripts/szyldy/zrob.mjs` – uruchamia rysowanie w Chromium, układa atlas i pisze `public/img/szyldy-{y,c,m}.webp` oraz `src/data/szyldy.js` (plik generowany).
5. `scripts/szyldy/brzegi.py` – sprawdza w gotowym atlasie, które projekty mają gładkie brzegi (ostatnia liczba w `src/data/szyldy.js`); `zrob.mjs` uruchamia go sam. Na szerokim lokalu gładki projekt przedłuża się kolorem, a wzorzysty wisi jako osobna tablica na listwie (powyżej 2,25 swojej szerokości: dwie tablice).
6. `src/world/szyldy.js` – wczytywanie i shader, `src/world/shopfront.js` – płyta, kaseton, portal, litery na murze albo markiza.

## Jak zrobić szyldy od nowa

Materiały leżą poza gitem, domyślnie w `robocze/szyldy` (inny katalog: zmienna `SZYLDY`):

- `node_modules` z paczkami `@fontsource/<nazwa>` (tabela niżej) i `@iconify-json/{game-icons,mdi,ph,fluent-emoji-flat}` (`npm install` w tym katalogu),
- `obrazy/01.jpg`–`40.jpg`: tła z Kie.ai,
- `lokale.json`: spis miejsc z gry. W trybie dev po wczytaniu miasta wpisz w konsoli `copy(JSON.stringify(__lokale))`.

`node scripts/szyldy/zrob.mjs podglad plik.png neon` rysuje samą planszę wybranych układów lub nazw, a bez argumentów powstaje cały atlas (około 15 s). Nazwa bez projektu dostaje dawny, prosty napis.

## Źródła

- Godła: [game-icons.net](https://game-icons.net) (Lorc, Delapouite i inni autorzy, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/); przemalowane i zmniejszone), [Material Design Icons](https://github.com/Templarian/MaterialDesign) (Pictogrammers, Apache 2.0), [Phosphor](https://github.com/phosphor-icons/core) (MIT).
- Kolorowe rysunki jedzenia i sprzętów: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (Microsoft, MIT).
- Faktury drewna: `public/tex/male` (źródła w `docs/tekstury-male.md`).
- Tła 41 szyldów: obrazy wygenerowane w Kie.ai (nano-banana-3, 25 grudnia 2026), bez wzorców i zdjęć.
- Czcionki z paczek [Fontsource](https://fontsource.org). W repozytorium nie ma plików czcionek, są tylko gotowe napisy na obrazie.

| Czcionka | Licencja | Autorzy |
|---|---|---|
| abril-fatface | OFL-1.1 | © 2011, © (c) 2011, TypeTogether (www.type-together.com-together.com) |
| alfa-slab-one | OFL-1.1 | © 2016 The Alfa Slab One Project Authors |
| allura | OFL-1.1 | © 2010 The Allura Project Authors |
| amarante | OFL-1.1 | © 2011, Sorkin Type Co (www.sorkintype.com) with Reserved Font Name "Amarante". |
| amatic-sc | OFL-1.1 | © 2015 The Amatic SC Project Authors |
| anton | OFL-1.1 | © 2020 The Anton Project Authors |
| antonio | OFL-1.1 | © 2013 The Antonio Project Authors |
| archivo-black | OFL-1.1 | © 2017 The Archivo Black Project Authors |
| audiowide | OFL-1.1 | © 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| baloo-2 | OFL-1.1 | © 2019 The Baloo 2 Project Authors |
| bangers | OFL-1.1 | © 2010 The Bangers Project Authors |
| barlow-condensed | OFL-1.1 | © 2017 The Barlow Project Authors |
| bebas-neue | OFL-1.1 | © 2019 The Bebas Neue Project Authors |
| berkshire-swash | OFL-1.1 | © 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| bevan | OFL-1.1 | © 2016 The Bevan Project Authors |
| big-shoulders-display | OFL-1.1 | "Font Software" refers to the set of files released by the © |
| bodoni-moda | OFL-1.1 | © 2020 The Bodoni Moda Project Authors |
| bungee | OFL-1.1 | © 2023 The Bungee Project Authors |
| bungee-inline | OFL-1.1 | © 2023 The Bungee Project Authors |
| caveat-brush | OFL-1.1 | © 2015 Google Inc. All Rights Reserved. |
| cinzel | OFL-1.1 | © 2020 The Cinzel Project Authors |
| comfortaa | OFL-1.1 | © 2011 The Comfortaa Project Authors |
| cormorant-sc | OFL-1.1 | © 2015 The Cormorant Project Authors (github.com/CatharsisFonts/Cormorant) CormorantSC-Regular.ttf: © 2015 The Cormorant Pro |
| courgette | OFL-1.1 | © 2012, Sorkin Type Co (www.sorkintype.com) with Reserved Font Name "Courgette". |
| damion | OFL-1.1 | © 2014 The Damion Project Authors |
| dancing-script | OFL-1.1 | © 2016 The Dancing Script Project Authors |
| dela-gothic-one | OFL-1.1 | © 2020 The Dela Gothic Project Authors |
| dm-serif-display | OFL-1.1 | © 2014 - 2017 Adobe Systems Incorporated |
| fjalla-one | OFL-1.1 | © 2012 The Fjalla Project Authors |
| fondamento | OFL-1.1 | © 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| forum | OFL-1.1 | © 2011, Denis Masharov. |
| gilda-display | OFL-1.1 | © 2012 The Gilda Display Project Authors |
| grand-hotel | OFL-1.1 | © 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| great-vibes | OFL-1.1 | © 2010 The Great Vibes Pro Project Authors |
| grenze-gotisch | OFL-1.1 | © 2020 The Grenze Gotisch Project Authors |
| holtwood-one-sc | OFL-1.1 | © 2011 The Holtwood Project Authors |
| josefin-sans | OFL-1.1 | © 2010 The Josefin Sans Project Authors |
| kalam | OFL-1.1 | © 2014 Indian Type Foundry  Kalam-Regular.ttf: © (c) 2014 Indian Type Foundry |
| kaushan-script | OFL-1.1 | © 2011, Pablo Impallari , © (c) 2011, Igino Marini. (www.ikern.com |
| league-gothic | OFL-1.1 | © 2020 The League Gothic Project Authors |
| league-spartan | OFL-1.1 | © 2020 The League Spartan Project Authors |
| lemon | OFL-1.1 | © 2011 The Lemon Project Authors |
| limelight | OFL-1.1 | © 2010 by Sorkin Type Co  with Reserved Font Name Limelight. This Font Software is licensed under the SIL Ope |
| lobster | OFL-1.1 | © 2010 The Lobster Project Authors |
| luckiest-guy | Apache-2.0 |  |
| marcellus-sc | OFL-1.1 | © 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| marck-script | OFL-1.1 | © 2011, Denis Masharov, Marck Fogel |
| margarine | OFL-1.1 | © 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| merienda | OFL-1.1 | © 2017 The Merienda Project Authors |
| metamorphous | OFL-1.1 | © 2011, Sorkin Type Co (www.sorkintype.com) with Reserved Font Name "Metamorphous". |
| montserrat | OFL-1.1 | © 2011 The Montserrat Project Authors |
| norican | OFL-1.1 | © 2011 The Norican Project Authors |
| oswald | OFL-1.1 | © 2016 The Oswald Project Authors |
| outfit | OFL-1.1 | © 2021 The Outfit Project Authors |
| pacifico | OFL-1.1 | © 2018 The Pacifico Project Authors |
| parisienne | OFL-1.1 | © 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| paytone-one | OFL-1.1 | © 2011 The Paytone Project Authors |
| playball | OFL-1.1 | © 2011 The Playball Project Authors |
| playfair-display-sc | OFL-1.1 | © 2017 The Playfair Display Project Authors |
| poiret-one | OFL-1.1 | © 2011 The Poiret One Project Authors |
| poppins | OFL-1.1 | © 2020 The Poppins Project Authors |
| purple-purse | OFL-1.1 | © 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| quicksand | OFL-1.1 | © 2019 The Quicksand Project Authors |
| racing-sans-one | OFL-1.1 | © 2012, Pablo Impallari  and Rodrigo Fuenzalida (www.rfuenzalida.com) |
| rammetto-one | OFL-1.1 | © 2011 The Rammetto Project Authors |
| ranchers | OFL-1.1 | © 2012, Pablo Impallari , Brenda Gallo.  |
| red-rose | OFL-1.1 | © 2018 The Red Rose Project Authors |
| ribeye | OFL-1.1 | © 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| righteous | OFL-1.1 | © 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| rokkitt | OFL-1.1 | © 2016 The Rokkit Project Authors |
| rozha-one | OFL-1.1 | © 2014 Indian Type Foundry  |
| sacramento | OFL-1.1 | © 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| saira-extra-condensed | OFL-1.1 | © 2016 The Saira Project Authors , with reserved font name "Saira". SairaExtraCondensed-ExtraLight.ttf: Copy |
| sancreek | OFL-1.1 | © 2011 by vernon adams  |
| sansita-swashed | OFL-1.1 | © 2020 The Sansita Swashed Project Authors |
| shrikhand | OFL-1.1 | © 2015 Jonny Pinhorn  |
| sigmar-one | OFL-1.1 | © 2011 The Sigmar One Project Authors  |
| sonsie-one | OFL-1.1 | © 2011, Sorkin Type Co (www.sorkintype.com) with Reserved Font Name "Sonsie One". |
| space-grotesk | OFL-1.1 | © 2020 The Space Grotesk Project Authors |
| spicy-rice | OFL-1.1 | © 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| sriracha | OFL-1.1 | © 2015, Cadson Demak , © (c) 2014, Pablo Impallari  |
| staatliches | OFL-1.1 | © 2018 The Staatliches Project Authors |
| syne | OFL-1.1 | © 2019 The Syne Project Authors |
| texturina | OFL-1.1 | © 2020 The Texturina Project Authors |
| tilt-neon | OFL-1.1 | © 2019 The Tilt Project Authors |
| titan-one | OFL-1.1 | © 2011 Rodrigo Fuenzalida  |
| ultra | Apache-2.0 |  |
| unbounded | OFL-1.1 | © 2022 The Unbounded Project Authors |
| uncial-antiqua | OFL-1.1 | © 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI)  |
| unica-one | OFL-1.1 | © 2012 The Unica One Project Authors |
| varela-round | OFL-1.1 | © 2023 The Varela Round Project Authors |
| wellfleet | OFL-1.1 | © 2011, Sorkin Type Co (www.sorkintype.com) |
| yellowtail | Apache-2.0 |  |
| yeseva-one | OFL-1.1 | © 2012 The Yeseva One Project Authors  |
| zilla-slab | OFL-1.1 | © 2017, The Mozilla Foundation ZillaSlab-LightItalic.ttf: © 2017, The Mozilla Foundation ZillaSlab-Regular.ttf: © 20 |
