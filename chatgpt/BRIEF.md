# Modele postaci do gry „Warszawa 3D”: brief dla ChatGPT

## Zadanie w skrócie

Robimy przeglądarkową grę 3D: spacer i deskorolka po centrum Warszawy (three.js). Potrzebujemy 20 realistycznych, modnie ubranych przechodniów. Obecne modele właściciel gry ocenia na 3/10, chce co najmniej 6/10.

**Zacznij od jednej osoby, numeru 16.** Pokaż ją z przodu, z boku i z tyłu oraz oddaj plik GLB. Dopiero po akceptacji zrób 01, 11, 17 i 21, a potem resztę.

Zdjęcia pokazują tylko styl: ubranie, fryzurę i sylwetkę. Twarze mają być zmyślone.

## Co jest nie tak z obecnymi modelami

- Skóra wygląda jak glina, a twarze jak u lalek.
- Włosy są gładką czapką, bez pasm i nieregularnego obrysu.
- Ubrania są napompowane, bez prawdziwych fałd. Ramiona wyglądają jak poduszki, a szwy jak sznurki.
- Skóra przebija przez koszulki.
- Kolor skóry zlewa się z jasnym ubraniem.
- Ta sama twarz trafia się kilka razy w tłumie.

Stan obecny: `jak-jest-teraz.jpg`.

## Czego już się nauczyliśmy

- Najwięcej realizmu daje ubranie: luźny krój, ciężar tkaniny i fałdy w łokciach, pasie, kolanach i przy kostkach.
- Gracz widzi ludzi z odległości 1–5 m, a tłum z 10–50 m. Liczy się sylwetka, fryzura i twarz, w tej kolejności.
- Światło w grze jest niskie i ciepłe (złota godzina). Cienie liczy gra, więc nie mogą być namalowane na teksturze.
- Skórę, połysk włosów i splot tkanin poprawia też nasz shader. Potrzebuje czystego koloru bazowego i mapy normalnych.
- Postacie chodzą, siedzą, rozmawiają i trzymają telefon. Ubranie zlane z ciałem albo ręce sklejone z tułowiem psują każdy ruch.

## Zasady

1. Twarze zmyślone, bez podobieństwa do osób ze zdjęć i do znanych ludzi.
2. Bez logo, herbów, nazw marek i czytelnych napisów. Pasy, numer lub własny abstrakcyjny wzór są w porządku.
3. Skład ma pasować do centrum Warszawy. Karnację i wiek podaje opis każdej osoby.
4. Gra może kiedyś trafić do publicznego repozytorium. Jeśli użyjesz gotowych materiałów, to tylko na licencji MIT, CC0 lub CC BY, i wypisz źródła z autorami.

## Wymagania techniczne

| Cecha | Wymaganie |
|---|---|
| Format | GLB (glTF 2.0) z teksturami w środku, jeden plik na osobę |
| Skala i osie | metry, Y w górę, przód w stronę +Z, podeszwy na y = 0, środek w (0, 0) |
| Poza | A, ręce ok. 40° od tułowia, jak w manekinach z folderu `modele` |
| Siatka | 15–40 tys. trójkątów, bez dziur i luźnych kawałków; uprościmy ją sami |
| Części | najlepiej osobne siatki: głowa, włosy, ciało, góra, dół, buty, dodatki |
| Tekstury | kolor bazowy i mapa normalnych 2048 px, do tego szorstkość; bez wypalonych cieni |
| Włosy | pasma lub karty z przezroczystością, nie jedna gładka bryła |
| Dłonie | pięć osobnych palców, lekko rozchylonych |
| Usta i oczy | usta zamknięte, oczy otwarte; gałki oczne osobno, jeśli się da |

### Szkielet

Szkielet nie jest konieczny: jeśli nie umiesz go dodać, oddaj samą siatkę w pozie A, a kości podepniemy sami. Jeśli umiesz, użyj szkieletu z manekinów (16 kości, wzrost wzorcowy 1,76 m):

`miednica → kregoslup → klatka → glowa`, `klatka → ramieL → przedramieL → dlonL` (tak samo `P`), `miednica → udoL → golenL → stopaL` (tak samo `P`).

Wysokości stawów na manekinie: biodra 0,92 m, kolana 0,495 m, kostki 0,085 m, barki 1,415 m, szyja 1,475 m. Rozstaw bioder to ±0,088 m, a barków ±0,172 m. Manekiny pochodzą z Microsoft Rocketbox (MIT). Służą do pozy i proporcji, nie do kopiowania wyglądu. Manekin nie ma skóry pod szyją, bo w grze zakrywa ją ubranie.

## Co oddać

- `16.glb`, `01.glb` itd., nazwane numerem osoby.
- Do każdej osoby jeden obraz z widokiem z przodu, z boku i z tyłu oraz zbliżenie twarzy.
- Krótką notatkę: liczba trójkątów, użyte źródła i licencje, znane braki.

## Jak ocenimy wynik

1. Z 3 m osoba wygląda jak człowiek na ulicy, a nie jak manekin.
2. Strój da się rozpoznać ze zdjęcia: krój, długość, kolory, dodatki.
3. Fałdy wynikają z ciężaru tkaniny, a nie z losowych fal.
4. Włosy mają nieregularny obrys.
5. Między rękami a tułowiem i między nogami widać prześwit.
6. Nie ma logo, napisów ani cudzej twarzy.

## 20 osób

Pod każdym opisem jest gotowe polecenie po angielsku, które można wkleić do narzędzia 3D razem ze zdjęciem.

### 01 (pierwsza piątka)

Zdjęcie: `zdjecia/01.jpg` ([Pexels](https://www.pexels.com/photo/11862262/))

Krótka czarna bomberka, czarny krótki top, bardzo szerokie jasnoniebieskie jeansy, biało-różowe sneakersy, ciemne włosy spięte w kok z luźnymi pasmami.

```
SUBJECT: one realistic, stylish young woman, about 22, light European (Slavic) complexion, dark brown hair in a loose bun with free strands. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: cropped boxy black bomber jacket worn open, black cropped top, very wide light-blue baggy jeans pooling on the shoes, white and pink sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no print on the top.
```

### 02

Zdjęcie: `zdjecia/02.jpg` ([Pexels](https://www.pexels.com/photo/18846711/))

Rozpięta czerwono-biała kurtka sportowa, czerwony top, proste jeansy z podwiniętą nogawką, czarno-białe wysokie sneakersy, białe skarpety, czerwone okulary, opaska, czarna torebka na ramię.

```
SUBJECT: one realistic, stylish young woman, about 24, light European (Slavic) complexion, dark curly hair tied up, headband, red sunglasses. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: open red and white colour-block track jacket, red ribbed top, mid-blue straight jeans with turned-up cuffs, black belt, white socks, black and white high-top sneakers, small black shoulder bag. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no sports brand marks.
```

### 03

Zdjęcie: `zdjecia/03.jpg` ([Pexels](https://www.pexels.com/photo/27690143/))

Granatowe jeansy „barrel” (beczkowaty krój), kremowy top z fakturą, długie proste włosy, wąskie okulary, białe buty.

```
SUBJECT: one realistic, stylish young woman, about 25, light European (Slavic) complexion, long straight light-brown hair, narrow black sunglasses. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: cream textured sleeveless top, dark indigo barrel-leg jeans curving out at the knee and in at the ankle, white low sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin.
```

### 04

Zdjęcie: `zdjecia/04.jpg` ([Pexels](https://www.pexels.com/photo/37217928/))

Czarny koronkowy gorset, bardzo szerokie sprane szare jeansy, długie ciemne włosy.

```
SUBJECT: one realistic, stylish adult woman, about 25, light European (Slavic) complexion, long dark straight hair. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: black lace corset top with boning, very wide washed grey jeans with a low rise, black pointed shoes. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; not revealing, full coverage.
```

### 05

Zdjęcie: `zdjecia/05.jpg` ([Pexels](https://www.pexels.com/photo/39529601/))

Czarny krótki T-shirt bez rękawów, ciemne jeansowe bojówki za kolano, okulary w ciemnych oprawkach, duże kolczyki koła, ciemne włosy.

```
SUBJECT: one realistic, stylish adult woman, about 23, light European (Slavic) complexion, dark hair tied back, dark-rimmed glasses, hoop earrings. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: black sleeveless cropped T-shirt, very dark teal denim cargo culottes ending below the knee with large side pockets, black boots. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; the shirt print must be our own invented graphic or none.
```

### 06

Zdjęcie: `zdjecia/06.jpg` ([Pexels](https://www.pexels.com/photo/34264016/))

Za duża czarna bluza z naszywkami, oliwkowa czapka, bardzo szerokie sprane bojówki jeansowe, długie włosy z jaśniejszymi końcówkami.

```
SUBJECT: one realistic, stylish young woman, about 21, light European (Slavic) complexion, long brown hair with lighter ends, olive beanie. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: oversized black varsity sweatshirt with a few abstract patches, extremely wide faded grey-blue cargo jeans, chunky sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no readable lettering, no team names.
```

### 08

Zdjęcie: `zdjecia/08.jpg` ([Pexels](https://www.pexels.com/photo/19079613/))

Koszulka piłkarska w biało-błękitne pasy z numerem 10, jasne szerokie jeansy, długie falowane ciemne włosy.

```
SUBJECT: one realistic, stylish young woman, about 24, light European (Slavic) complexion, long wavy dark brown hair. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: loose football jersey with vertical white and sky-blue stripes and a plain number 10, tucked in at the front, light-blue wide-leg jeans, white sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no club crest, no federation badge, no sports brand marks.
```

### 10

Zdjęcie: `zdjecia/10.jpg` ([Pexels](https://www.pexels.com/photo/29738025/))

Niebieskie spodnie spadochronowe ze ściągaczami, krótki kolorowy top z łat, dwa rude koczki, szare sneakersy, delikatne tatuaże.

```
SUBJECT: one realistic, stylish adult woman, about 26, light European (Slavic) complexion, reddish hair in two small buns, a few small invented tattoos. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: petrol-blue parachute trousers with drawstrings at waist and ankles, cropped sleeveless patchwork top, grey running sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no readable lettering.
```

### 11 (pierwsza piątka)

Zdjęcie: `zdjecia/11.jpg` ([Pexels](https://www.pexels.com/photo/39899227/))

Długa plisowana bordowa spódnica, krótka kremowa kurtka, czarna skórzana torebka, bordowe zamszowe chodaki. Twarzy na zdjęciu nie ma: jasny bob.

```
SUBJECT: one realistic, stylish adult woman, about 30, light European (Slavic) complexion, blonde chin-length bob. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: burgundy ankle-length finely pleated skirt, short cream nylon blouson, black leather shoulder bag with a wide strap, burgundy suede clogs. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; the photo shows no face: invent one.
```

### 12

Zdjęcie: `zdjecia/12.jpg` ([Pexels](https://www.pexels.com/photo/20447502/))

Beżowy trencz, kremowy golf, czarne słuchawki nauszne, papierowy kubek kawy, telefon, ciemnobrązowe spodnie. Ciemne włosy spięte z tyłu.

```
SUBJECT: one realistic, stylish adult woman, about 28, light European (Slavic) complexion, dark hair pulled back. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: beige double-breasted trench coat worn open, cream turtleneck, dark brown straight trousers, black ankle boots, black over-ear headphones; paper coffee cup and phone as separate objects. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no logo on the cup, phone or headphones.
```

### 16 (pierwsza piątka)

Zdjęcie: `zdjecia/16.jpg` ([Pexels](https://www.pexels.com/photo/36510884/))

Kremowy sweter polo z krótkim zamkiem i jednym szarozielonym rękawem, luźne jasne jeansy z przetarciami, wąs, krótka grzywka, białe sneakersy.

```
SUBJECT: one realistic, stylish young man, about 25, light European (Slavic) complexion, moustache, short dark hair with a fringe. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: cream chunky-knit half-zip polo sweater with one grey-green sleeve, loose light-blue distressed jeans, white retro sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.80 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin.
```

### 17 (pierwsza piątka)

Zdjęcie: `zdjecia/17.jpg` ([Pexels](https://www.pexels.com/photo/29132579/))

Za duży czarny T-shirt, długie szerokie jeansowe szorty (jorty), białe skarpety w paski, masywne białe sneakersy, czarne okulary, koraliki na szyi, ciemne loki.

```
SUBJECT: one realistic, stylish young man, about 20, light European (Slavic) complexion, dark curly mop of hair, black sunglasses, bead necklace. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: oversized faded black T-shirt with dropped shoulders, very wide knee-length denim shorts, white crew socks with two stripes, chunky white sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.80 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no three-stripe or other brand marks.
```

### 18

Zdjęcie: `zdjecia/18.jpg` ([Pexels](https://www.pexels.com/photo/15988336/))

Czerwona bluza z naszywkami, wystający biały T-shirt, szerokie czarne dresy, białe sneakersy, krótkie ciemne włosy.

```
SUBJECT: one realistic, stylish young man, about 24, light European (Slavic) complexion, short neat dark hair. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: red crew-neck sweatshirt with a few abstract embroidered patches, longer white T-shirt showing under the hem, wide black jersey sweatpants, white leather sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.80 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no readable letters, no brand marks.
```

### 20

Zdjęcie: `zdjecia/20.jpg` ([Pexels](https://www.pexels.com/photo/40908366/))

Czarna skórzana kurtka, biały T-shirt, czarne dzwony, pasek, botki, czarne włosy z grzywką. Uroda wschodnioazjatycka.

```
SUBJECT: one realistic, stylish young man, about 24, East Asian, black hair with a messy fringe. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: worn black leather blouson jacket with a front zip, white T-shirt tucked in, black flared trousers, thin black belt, black leather boots. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.80 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin.
```

### 21 (pierwsza piątka)

Zdjęcie: `zdjecia/21.jpg` ([Pexels](https://www.pexels.com/photo/35033748/))

Zielony sweter w wypukłe kwadraty, oliwkowa czapka, okrągłe okulary, czarna nerka przez ramię, niebieskie jeansy, zegarek, krótka broda. Czarnoskóry.

```
SUBJECT: one realistic, stylish man, about 30, Black, short beard, olive ribbed beanie, round dark sunglasses. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: grass-green knitted sweater with a raised block pattern, black sling bag across the chest, straight blue jeans, wristwatch, brown suede shoes. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.80 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin.
```

### 22

Zdjęcie: `zdjecia/22.jpg` ([Pexels](https://www.pexels.com/photo/23196310/))

Koszulka piłkarska pół czerwona, pół granatowa, z kołnierzykiem, czarne bojówki, wielkie loki.

```
SUBJECT: one realistic, stylish young man, about 22, light European (Slavic) complexion, very large voluminous dark curly hair. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: loose polo-collar football jersey, one half red and one half navy, black cargo trousers, black sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.80 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no club crest, no dates, no sports brand marks.
```

### 23

Zdjęcie: `zdjecia/23.jpg` ([Pexels](https://www.pexels.com/photo/18075381/))

Lniana piaskowa marynarka i szorty, koszula w liście, brązowy pasek i mokasyny, włosy do brody.

```
SUBJECT: one realistic, stylish man, about 28, light European (Slavic) complexion, chin-length brown hair parted in the middle. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: sand-coloured linen blazer and matching tailored linen shorts, short-sleeved shirt with a green leaf print, brown leather belt, brown suede loafers without socks. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.80 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin.
```

### 24

Zdjęcie: `zdjecia/24.jpg` ([Pexels](https://www.pexels.com/photo/17037281/))

Cały w czerni: rozpinana techniczna bluza z kapturem, bojówki, ciężkie buty, srebrne okulary sportowe.

```
SUBJECT: one realistic, stylish man, about 27, light European (Slavic) complexion, short dark curly hair, silver wraparound sunglasses. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: matte black zip-up technical hoodie with the hood down, black T-shirt, black cargo trousers with straps, heavy black boots. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.80 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no brand label on the chest.
```

### 26

Zdjęcie: `zdjecia/26.jpg` ([Pexels](https://www.pexels.com/photo/36274404/))

Czarny sweter z białym rysunkiem, pod nim biała koszula i krawat w kratę, wielkie sprane jeansy, czarno-białe buty, długie cienkie warkoczyki. Czarnoskóra.

```
SUBJECT: one realistic, stylish young woman, about 23, Black, long thin blonde-brown braids. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: black knitted sweater with one abstract white line drawing, white shirt collar and tails showing, grey checked tie hanging below the sweater, huge faded blue wide-leg jeans, black and white sneakers. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.70 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; the drawing must be our own abstract line, no letters.
```

### 29

Zdjęcie: `zdjecia/29.jpg` ([Pexels](https://www.pexels.com/photo/30451277/))

Czerwona wełniana kurtka robocza z naszywanymi kieszeniami i metalowymi broszkami, jedwabna chusta na głowie pod brązową czapką, żółte okulary, krawat w kropki.

```
SUBJECT: one realistic, stylish man, about 35, light European (Slavic) complexion, light stubble, yellow-tinted glasses. Invented face, not a likeness of anyone, not the person in the photo. Natural adult proportions, relaxed neutral expression, mouth closed, eyes open.
STRUCTURE: full body from head to soles, standing in a symmetrical A-pose, arms about 40 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip-width apart. Outfit: bright red wool chore jacket with patch pockets and five small brass insect brooches, coral silk scarf tied under the chin and worn under a brown baseball cap, white shirt, red tie with white dots, dark trousers, black shoes. Clothes are loose, separate layers with real thickness, real drape and natural folds at elbows, waist, knees and ankles; clear gap between arms and torso and between the legs. Hair is built from layered strands with an irregular silhouette, not a smooth cap.
MATERIALS: photorealistic PBR. Skin with subtle colour variation, slightly glossy forehead, nose and lips. Visible fabric weave, thin seams (1-2 mm), stitched hems, worn denim. Even, neutral base colour with no baked shadows or highlights.
SCALE: 1.80 m tall, Y up, facing +Z, soles at y = 0, centred on the origin.
EXCLUSIONS: no logos, crests, brand names or readable text; no base, floor, props or background; no cartoon or doll look; no fused fingers; no clothing melted into skin; no logo on the cap.
```

