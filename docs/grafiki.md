# Grafiki reklamowe w grze

**Wszystkie obrazy z tej listy powstały w AI** (generator obrazów w Kie.ai) 24.12.2026. Nie przedstawiają prawdziwych osób, sklepów, marek ani wydarzeń. Nazwy firm są zmyślone i pochodzą z `src/data/shops.js` albo zostały wymyślone na potrzeby plakatów.

- Model: `gpt-image-2-5-sunburst-text-to-image` w Kie.ai. Cena: 10 kredytów za arkusz 2K, 16 za 4K (1 kredyt = 0,005 USD).
- Koszt razem: **142 kredytów = 0.71 USD**, przy limicie 2,00 USD. Jedno zadanie (`wielkie1`, pierwsza próba) upadło po stronie serwisu i nie zostało policzone.
- Każdy arkusz zawierał od 4 do 8 osobnych obrazów na tle magenta, które potem wycięto. Z 80 obrazów 76 trafiło do atlasu, a 4 odrzucono.
- Obrazy `cien`, `warzywa` i `auto` poprawiono ręcznie: usunięta drobna postać wyglądająca na dziecko, bełkot na tabliczce i znaczek na masce auta. `wisla` i `teatr` mają dołożone tło u góry.

## Pliki

| Plik | Co to jest |
|---|---|
| `public/img/grafiki-y.webp` | jasność, 4096 × 4096 |
| `public/img/grafiki-c.webp` | barwa, 2048 × 4096 (Cb w górnej połowie, Cr w dolnej) |
| `src/data/grafiki.js` | spis pól atlasu, dobór zdjęcia do branży (`tradeOf`) |
| `src/world/grafiki.js` | wczytanie, shader i narzędzia (`fotoUv`, `fotoCrop`, `fotoPatch`, `FotoBuilder`) |

## Gdzie są

| Grupa | Miejsce w grze |
|---|---|
| `PLAKATY` | słupy ogłoszeniowe, gabloty wiat |
| `BRANZE` | witryny i szyldy lokali według branży, małe plansze Domów Centrum |
| `WIELKIE` | plansze na Domach Centrum |
| `SZEROKIE` | wolnostojące tablice, tablica na dachu w Al. Jerozolimskich |
| `BANERY` | banery między kolumnami Pałacu Kultury |
| `wisla`, `teatr`, `bociany` | ściany szczytowe; `laka` jest w atlasie jako zapas |

## Arkusze i polecenia

### plakaty1 (4:3, 2K, 10 kredytów)

Obrazy: kino, jazz, lalka, beton, bieg, neony, cien, mazury.

```text
A contact sheet of 8 separate, finished, print-ready street posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every poster is a perfect upright rectangle with a 2:3 aspect ratio, all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each poster is a different campaign by a different top Polish graphic designer, summer 2026: professional editorial typography, strong hierarchy, generous margins, real print design quality in the tradition of the Polish school of posters, not clip art. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no brands, no QR codes.

Row 1:
1. Open-air rooftop cinema. Photograph of adults in deckchairs on a city rooftop at dusk, a glowing blank screen, warm string lights, blue hour skyline. Text: "LETNIE KINO" large, "na dachu", "czerwiec – sierpień".
2. Jazz festival by the river. Bold flat cut-paper composition of a double bass and river waves in orange, cream and deep navy. Text: "JAZZ" very large, "nad Wisłą", "12–14 czerwca".
3. Theatre premiere. Painterly surreal image: a wooden puppet and a black cat sharing one shadow, dark red background. Text: "LALKA I KOT", "Teatr Pod Schodami", "premiera".
4. Photography exhibition. Black and white photograph of sunlight cutting across a brutalist concrete staircase, with one flat yellow block. Text: "ŚWIATŁO I BETON", "wystawa fotografii".

Row 2:
5. City running event. Dynamic photograph of adult runners from behind on a riverside boulevard at sunrise, motion blur, coral and teal. Text: "BIEG SYRENY", "10 km", "27 czerwca".
6. Electronic music night. Abstract neon gradient light trails forming a circle on black. Text: "NOC NEONÓW", "19 czerwca".
7. Public city campaign about trees. Aerial photograph of one huge green tree crown casting shade on a pale summer street with small figures resting in the shadow. Text: "WIĘCEJ CIENIA", "Sadzimy drzewa w mieście".
8. Tourism campaign. Photograph of a small white sailing yacht on a wide calm lake with reeds, golden morning light. Text: "MAZURY", "Złap wiatr".
```

### plakaty2 (4:3, 2K, 10 kredytów)

Obrazy: ogrod, hamlet, stacja, tatry, kran, krzeslo, smaki, ruch.

```text
A contact sheet of 8 separate, finished, print-ready street posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each poster is a different campaign by a different top Polish graphic designer, summer 2026: professional editorial typography, strong hierarchy, generous margins, real print design quality in the tradition of the Polish school of posters, not clip art. All people are adults and are not anyone famous. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Classical music festival. Elegant photograph of a cellist's hands and bow, deep green background. Text: "MUZYKA W OGRODZIE", "festiwal letni", "3–26 lipca".
2. Shakespeare premiere, conceptual poster: a white paper crown casting the shadow of a skull on ochre paper. Text: "HAMLET", "Teatr Pod Sufitem".
3. Feature film, thriller: cinematic photograph of an empty night railway platform with a single lit window and a woman in a red coat seen from behind. Text: "CICHA STACJA", "w kinach od 19 czerwca".
4. Tourism campaign: photograph of high rocky mountain peaks above a sea of morning mist, one hiker small in the frame. Text: "TATRY", "Wyżej niż poniedziałek".
5. Public campaign about tap water: photograph of a clear glass of water splashing on a plain bright blue background. Text: "PIJ Z KRANU", "Dobra woda jest w domu".
6. Design exhibition: strict geometric composition of a red plywood chair on a pale grey background. Text: "KRZESŁO", "100 lat polskiego projektu", "wystawa".
7. Food market: top-down photograph of strawberries, new potatoes, dill, radishes and a loaf of bread on a linen cloth. Text: "KIERMASZ SMAKÓW", "w każdą sobotę".
8. Contemporary dance: photograph of two adult dancers in flowing sand-coloured costumes jumping against a plain terracotta wall. Text: "RUCH", "tydzień tańca", "8–14 czerwca".
```

### plakaty3 (4:3, 2K, 10 kredytów)

Obrazy: koncert, sasiedzi, opera, baltyk, rower, dlaczego, ksiazka, nic.

```text
A contact sheet of 8 separate, finished, print-ready street posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each poster is a different campaign by a different top Polish graphic designer, summer 2026: professional editorial typography, strong hierarchy, generous margins, real print design quality in the tradition of the Polish school of posters, not clip art. All people are adults and are not anyone famous. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Rock concert: high-contrast duotone photograph (crimson and black) of a guitarist silhouette in stage light. Text: "NOCNA ZMIANA", "koncert", "20 czerwca".
2. Romantic comedy film: bright photograph of a man and a woman in their fifties leaning out of two neighbouring balconies with flower boxes, laughing. Text: "SĄSIEDZI", "komedia", "w kinach".
3. Opera in the open air: a red velvet curtain opening onto a starry night sky. Text: "OPERA POD GWIAZDAMI", "lipiec 2026".
4. Tourism: aerial photograph of a wide sandy Baltic beach with rows of wicker beach baskets and pale green sea. Text: "BAŁTYK", "Bliżej, niż myślisz".
5. City cycling campaign: photograph from the side of a smiling woman in a helmet riding a city bicycle along a tree-lined avenue, panning motion blur. Text: "DO PRACY ROWEREM", "czerwiec 2026".
6. Science museum: photograph of a huge soap bubble refracting rainbow colours on black. Text: "DLACZEGO?", "wystawa o ciekawości".
7. Book fair: colourful paper sculpture of birds flying out of an open book on a warm yellow background. Text: "KIERMASZ KSIĄŻKI", "11–14 czerwca".
8. Public campaign for quiet and rest in parks: a minimal photograph of an empty hammock between two birch trees. Text: "NIC NIE MUSISZ", "Parki miejskie zapraszają".
```

### branze1 (4:3, 2K, 10 kredytów)

Obrazy: moda, koszula, buty, optyk, kawa, chleb, pierscionek, apteka.

```text
A contact sheet of 8 separate, finished, shop-window posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a shop-window poster from a different professional advertising campaign, Poland, June 2026: high-end commercial photography with one clear hero subject, real natural materials and skin texture, clean composition, consistent soft warm summer daylight, colours of a premium print. All people are adults aged 25 to 60, ordinary models who are not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded, packaging is blank. Typography is minimal, modern and elegant. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes. Where no text is given, the picture has no lettering at all.

1. Women's fashion: a woman in a loose sage-green linen suit walking past a sunlit cream wall. Text: "LATO 2026", "nowa kolekcja".
2. Men's fashion: a man in his forties in a white linen shirt and navy trousers sitting on stone steps. No text.
3. Shoes: a pair of tan leather loafers and a pair of white leather sneakers on stacked terracotta blocks, hard summer shadow. Text: "W DROGĘ".
4. Optician: close portrait of a smiling woman around fifty with grey hair and thick tortoiseshell glasses, pale blue background. Text: "Widzisz różnicę?".
5. Coffee bar: iced latte in a tall glass with milk swirling, condensation, on a wooden bar in sunlight. Text: "Kawa na lodzie".
6. Bakery: rustic sourdough loaf cut open, flour in the air, dark wood. Text: "Prosto z pieca".
7. Jeweller: macro of an amber and gold ring on dark green velvet. No text.
8. Pharmacy: calm still life of blank amber glass bottles, chamomile flowers and a white mortar on a clean mint background. Text: "Zdrowego lata".
```

### branze2 (4:3, 2K, 10 kredytów)

Obrazy: krem, ksiazki, telefon, kwiaty, sport, podroz, wlosy, lody.

```text
A contact sheet of 8 separate, finished, shop-window posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a shop-window poster from a different professional advertising campaign, Poland, June 2026: high-end commercial photography with one clear hero subject, real natural materials and skin texture, clean composition, consistent soft warm summer daylight, colours of a premium print. All people are adults aged 25 to 60, ordinary models who are not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded, packaging is blank. Typography is minimal, modern and elegant. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes. Where no text is given, the picture has no lettering at all.

1. Cosmetics: blank glass serum bottle and cream jar on wet stone with water ripples and pink peony petals. Text: "Lekka pielęgnacja".
2. Bookshop: a stack of colourful blank-covered books on a windowsill with a cup of tea and evening sun. Text: "Czytaj powoli".
3. Electronics: a generic slim smartphone with a plain gradient screen and wireless headphones floating on a graphite background, precise studio light. Text: "Nowe w ofercie".
4. Florist: a lavish bouquet of peonies, cornflowers and daisies in the hands of a florist in a linen apron, face not visible. No text.
5. Sports shop: a woman runner mid-stride on a bridge at sunrise, dynamic low angle. Text: "RUSZ SIĘ".
6. Travel agency: aerial view of a turquoise rocky cove with one white boat. Text: "Morze czeka".
7. Hairdresser: portrait in profile of a woman with glossy copper bob haircut against a plain warm grey background. No text.
8. Ice cream parlour: a waffle cone with three scoops, strawberry, pistachio and cream, held up against a clear blue sky. Text: "Lody naturalne".
```

### branze3 (4:3, 2K, 10 kredytów)

Obrazy: bistro, burger, pizza, spritz, warzywa, zegarek, mieszkanie, rzeczy.

```text
A contact sheet of 8 separate, finished, shop-window posters, laid out in a strict grid of 4 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:3 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a shop-window poster from a different professional advertising campaign, Poland, June 2026: high-end commercial photography with one clear hero subject, real natural materials and skin texture, clean composition, consistent soft warm summer daylight, colours of a premium print. All people are adults aged 25 to 60, ordinary models who are not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded, packaging is blank. Typography is minimal, modern and elegant. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes. Where no text is given, the picture has no lettering at all.

1. Bistro: top-down plate of seasonal Polish summer food, chilled beetroot soup with egg and dill beside new potatoes, on a dark table. Text: "Menu sezonowe".
2. Burger bar: a tall juicy burger with melting cheese on a dark background, dramatic light. Text: "Prosto z rusztu".
3. Pizzeria: a wood-fired margherita being lifted by the slice, stretching cheese, basil. No text.
4. Cocktail bar: an orange spritz in a wine glass with ice on a zinc bar, evening light bokeh. Text: "Dobry wieczór".
5. Greengrocer and delicatessen: wooden crates of strawberries, tomatoes, asparagus and peas in morning light. Text: "Świeże codziennie".
6. Watchmaker: macro of a classic unbranded wristwatch with a blank cream dial and leather strap. No text.
7. Bank: a relaxed couple in their thirties drinking coffee on moving boxes in a bright empty new flat. Text: "Na swoim".
8. Gift and home shop: ceramic vases, a linen lampshade and coloured glass on a shelf against a mustard wall. Text: "Ładne rzeczy".
```

### wielkie2 (1:1, 2K, 10 kredytów)

Obrazy: okulary, fotel, bursztyn, tempo.

```text
A contact sheet of 4 separate, finished, large-format facade advertisements, laid out in a strict grid of 2 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a different large-format campaign for a department store facade in a Polish city, June 2026: high-end commercial photography, bold simple composition readable from 100 metres, one clear hero, plenty of calm space, consistent bright summer light. All people are adults aged 25 to 60, not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded. Large confident professional typography. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Optician: laughing man around sixty in round red glasses on a flat turquoise background. Text: "WYRAŹNIE LEPIEJ" and small "Optyk Soczewka".
2. Furniture and home: a single coral armchair and a tall green plant in a pale sunlit room. Text: "Usiądź" and small "Galeria Szuflada".
3. Jeweller: elegant close-up of a woman's neck and hand with a gold chain and amber pendant, wearing a black turtleneck, dark background. Text: "Bursztyn na nowo" and small "Jubiler Karat".
4. Sports: a cyclist seen from above on an empty red running track, long shadow, graphic composition. Text: "TWOJE TEMPO" and small "Sklep Impuls".
```

### szerokie (4:3, 2K, 10 kredytów)

Obrazy: filizanki, urlop, pieczywo, telefonistka, tramwaj, piwonie.

```text
A contact sheet of 6 separate, finished, roadside billboard advertisements, laid out in a strict grid of 2 columns by 3 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a different large-format campaign for roadside billboards in a Polish city, June 2026: high-end commercial photography, bold simple composition readable from 100 metres, one clear hero, plenty of calm space, consistent bright summer light. All people are adults aged 25 to 60, not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded. Large confident professional typography. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Coffee: a row of four coffee cups seen from above on a warm terracotta background, strong shadows. Text: "Dzień dobry, Warszawo" and small "Kawa Riviera".
2. Travel: an empty coastal road along a turquoise sea at golden hour. Text: "Urlop zaczyna się tutaj" and small "Biuro Podróży Mewa".
3. Bakery: a basket of golden rolls and poppy-seed bagels on a linen cloth, morning sunlight on the left, calm space on the right. Text: "Codziennie od szóstej" and small "Piekarnia Lubczyk".
4. Phone network repair and electronics: a smiling woman around thirty in a yellow raincoat talking on a generic phone against a flat violet background. Text: "Słychać Cię" and small "Telefony Impuls".
5. City campaign for public transport: a modern yellow and red low-floor tram with no markings in motion blur between green trees. Text: "Miasto jedzie razem".
6. Garden and flowers: a dense field of peonies and cornflowers in summer light. Text: "Kwitniemy" and small "Kwiaty Malwina".
```

### sciany (16:9, 4K, 16 kredytów)

Obrazy: teatr (trzy pozostałe obrazy odrzucone: zły kształt ramki).

```text
Four separate, finished artworks for the blind gable walls of city buildings, laid out side by side in one row on a flat pure magenta (#FF00FF) background, all exactly the same height (about 94% of the image height), seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with a magenta margin around the outside. No frames, no mockups, no buildings around them, no shadows.
Widths relative to height, from left to right: A is 0.47, B is 0.71, C is 0.25, D is 0.25.
All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.
A (tall advertisement): cinematic photograph of a small lit passenger ship on a wide river at night, a big moon, a glowing city skyline reflected in water, deep blue with orange light; calm sky in the upper half carries the typography. Text: "WISŁA PO ZMROKU", "rejsy do świtu", "czerwiec – wrzesień".
B (theatre advertisement): bold modern poster, a laughing white plaster comedy mask made of folded paper on a deep burgundy background, theatrical light. Text: "TEATR POD SUFITEM", "komedia w trzech piętrach".
C (very tall painted mural, no text): hand-painted city mural of white storks and cranes flying up over stylised rooftops and a river, muted teal, ochre and brick red, visible brush and roller texture of paint on plaster.
D (very tall painted mural, no text): hand-painted city mural of a giant wild meadow, poppies, chamomile, grasses and one bumblebee, on a pale cream wall, large flat shapes, visible roller texture.
```

### sciany2 (16:9, 4K, 16 kredytów)

Obrazy: wisla, bociany, laka (teatr odrzucony: zlepione litery w napisie).

```text
Four separate, finished flat artworks laid out side by side in one row on a flat pure magenta (#FF00FF) background. Each artwork is a plain RECTANGLE with four exact 90-degree corners and a perfectly straight horizontal top edge, like a sheet of paper; no pointed tops, no house shapes. All four have exactly the same height (about 94% of the image height) and are seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with a magenta margin around the outside. No frames, no mockups, no buildings around them, no shadows.
Widths relative to height, from left to right: A is 0.47, B is 0.71, C is 0.25, D is 0.25 (C and D are very narrow and tall).
All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.
A (tall advertisement): cinematic photograph of a small lit passenger ship on a wide river at night, a big moon, a modern high-rise city skyline reflected in water, deep blue with orange light; calm sky in the upper half carries the typography. Text: "WISŁA PO ZMROKU", "rejsy do świtu", "czerwiec – wrzesień".
B (theatre advertisement): bold modern poster, a laughing white comedy mask made of folded paper on a deep burgundy background, theatrical light. Text: "TEATR POD SUFITEM", "komedia w trzech piętrach".
C (narrow tall painting, no text): hand-painted city mural of white storks flying up above stylised rooftops and a river, each bird fully inside the narrow format, muted teal, ochre and brick red, visible brush and roller texture of paint on plaster.
D (narrow tall painting, no text): hand-painted city mural of a giant wild meadow, poppies, chamomile, grasses and one bumblebee, on a pale cream wall, large flat shapes, visible roller texture.
```

### banery (21:9, 2K, 10 kredytów)

Obrazy: noc, echo, wiatr, lalki, projektor, liscie.

```text
A contact sheet of 6 separate, finished, print-ready vertical banners, laid out in a strict grid of 6 columns by 1 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 2:5 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a tall narrow fabric banner hung between the columns of a monumental 1950s stone palace that houses theatres, a cinema and a museum in Warsaw, summer 2026. Elegant, restrained, professional graphic design in the tradition of the Polish school of posters, one strong image per banner. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. a white full moon with a small human figure sitting on it, deep teal night. Text: "NOC", "premiera".
2. concentric hand-drawn circles spreading on water, warm yellow and black. Text: "ECHO", "teatr".
3. wind drawn as flowing cream ribbons lifting a red scarf, brick red background. Text: "WIATR", "czerwiec".
4. a hand-made wooden marionette with strings, seen in full, beige background with one red accent. Text: "LALKI", "wystawa".
5. a film projector beam cutting through darkness with dust particles. Text: "KINO", "co wieczór".
6. large botanical leaves layered like cut paper, dark green and pale mint. Text: "OGRÓD", "lipiec".
```

### wielkie3 (1:1, 2K, 10 kredytów)

Obrazy: rogalik, lekko, owoce, auto.

```text
A contact sheet of 4 separate, finished, large-format facade advertisements, laid out in a strict grid of 2 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a different large-format campaign for a department store facade in a Polish city, June 2026: high-end commercial photography, bold simple composition readable from 100 metres, one clear hero, plenty of calm space, consistent bright summer light. All people are adults aged 25 to 60, not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded. Large confident professional typography. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Coffee and pastries: a giant croissant balanced on a tiny espresso cup, flat pink background, hard shadow. Text: "Małe śniadanie" and small "Kawiarnia Okruszek".
2. Menswear: a man in his fifties with a shaved head in a loose terracotta suit laughing against a flat cream wall. Text: "LEKKO" and small "Moda Len".
3. Groceries: a heap of wet red cherries filling the whole frame with one single yellow cherry. Text: "Sezon na owoce" and small "Ropucha".
4. Travel: an old small turquoise car with a surfboard and suitcases on the roof on an empty sand dune road. Text: "Jedź przed siebie" and small "Biuro Podróży Mewa".
```

### wielkie1 (1:1, 2K, 10 kredytów)

Obrazy: lato, skora, skacz, rozdzial.

```text
A contact sheet of 4 separate, finished, large-format facade advertisements, laid out in a strict grid of 2 columns by 2 rows on a flat pure magenta (#FF00FF) background. Every image is a perfect upright rectangle with a 1:1 aspect ratio (width:height), all the same size, seen flat and straight on, separated by even magenta gutters about 1.5% of the image width, with the same magenta margin around the outside. No shadows, no frames, no mockups, no overlapping.
Each is a different large-format campaign for a department store facade in a Polish city, June 2026: high-end commercial photography, bold simple composition readable from 100 metres, one clear hero, plenty of calm space, consistent bright summer light. All people are adults aged 25 to 60, not anyone famous, fully and tastefully dressed, with natural correct hands and faces. Products are generic and unbranded. Large confident professional typography. All lettering is in Polish, spelled exactly as given in quotes, with correct Polish diacritics. Use only the quoted text and nothing else: no extra words, no small filler text, no logos, no real brands, no QR codes.

1. Fashion: three adults of different ages in colourful light summer coats walking in a line against a flat cobalt blue background. Text: "LATO W MIEŚCIE" and small "Butik Mgiełka".
2. Drugstore: extreme clean close-up of a woman with freckles, eyes closed, sunlight on her face, soft peach background. Text: "Skóra lubi słońce z umiarem" and small "Drogeria Rozmaryn".
3. Shoes: a giant pair of yellow canvas sneakers jumping over a grey puddle, frozen water splash, pale background. Text: "SKACZ" and small "Obuwie Trzewik".
4. Books and music: a man in a deckchair hidden behind a huge open orange book on a green lawn seen from above. Text: "Jeszcze jeden rozdział" and small "Kartka i Nuta".
```
