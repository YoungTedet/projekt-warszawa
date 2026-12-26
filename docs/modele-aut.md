# Modele aut

Auta w grze powstały z gotowych modeli. Wszystkie są na licencji [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), więc autorów trzeba podawać także w napisach końcowych gry.

| Id w grze | Model | Autor | Licencja | Nazwa w grze |
|---|---|---|---|---|
| bawaria | [BMW M2](https://sketchfab.com/3d-models/bmw-m2-394feedd0a0742c595917c7b0f6edcad) | Manuel Contento | CC BY 4.0 | BWM (nowe) |
| gruchot | [BMW M3 E30](https://sketchfab.com/3d-models/free-bmw-m3-e30-ac3c7013434e403e8faff87948caf422) | Martin Trafas | CC BY 4.0 | BWM (stare, rozbite) |
| ferrati | [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) | Khronos Group (Eric Chadwick i inni) | CC BY 4.0 | FERRATI |
| maluch | [Polski Fiat (Fiat 126p)](https://sketchfab.com/3d-models/polski-fiat-fiat-126p-edc1b9d866484e048b4c54d917cca900) | Martin Trafas | CC BY 4.0 | KWIAT 126p |
| zuk | [(FREE) Żuk 3D model](https://sketchfab.com/3d-models/free-zuk-3d-model-bb4OJb5V4L0hgYjM3vtGvPB7ZMt) | Karol Miklas | CC BY 4.0 | ŻUCZEK |
| lada | [LADA 2107](https://sketchfab.com/3d-models/lada-2107-31201f80892b404a8e49c272490a664c) | tiunov.se | CC BY 4.0 | ŁATA 2107 |
| logan | [Dacia Logan Low Poly](https://sketchfab.com/3d-models/dacia-logan-low-poly-aedc2d2f43fb40639d17b77f3f5c8d47) | Dan | CC BY 4.0 | DACZA |
| octavia | [low-poly Škoda Octavia RS 2020](https://sketchfab.com/3d-models/low-poly-skoda-octavia-rs-2020-d567807ce57e415ba9a1ffdf07e0cf5b) | D_U | CC BY 4.0 | SZKODA |
| passat | [low-poly Volkswagen Passat B8](https://sketchfab.com/3d-models/low-poly-volkswagen-passat-b8-de203c04b4da40c8beb9a460ffe3eb7e) | D.U. | CC BY 4.0 | PASAT (znak WV) |
| mazda | [Free Mazda 6 Sedan 2011 AR/VR, LowPoly 3D Model](https://sketchfab.com/3d-models/free-mazda-6-sedan-2011-arvr-lowpoly-3d-model-5742c2b07f224d53916307cc1e0f9cc5) | 3D_Mill | CC BY 4.0 | GWIAZDA 6 |
| milano | [Milano '95 - Low poly model](https://sketchfab.com/3d-models/milano-95-low-poly-model-122a22d210234596ad23623588d0d166) | Daniel Zhabotinsky | CC BY 4.0 | PUNKT |
| taxi | [Taxi 2](https://sketchfab.com/3d-models/taxi-2-0b5310fbf2c14b3e807c63f2ee1ca7bf) | solid3DDD | CC BY 4.0 | DACZA, taksówka |
| duster | [Dacia Duster Low Poly](https://sketchfab.com/3d-models/dacia-duster-low-poly-ea275644cd634593b6a97eacf0ede405) | Danut_Stanciu | CC BY 4.0 | DUSTEK |
| mercedes | [Mercedes E Class W212](https://sketchfab.com/3d-models/mercedes-e-class-w212-119c5e10733142b197aa53b86f6aeb04) | Peter_D | CC BY 4.0 | MERCYŚ |
| ducato | [2014 Fiat Ducato](https://sketchfab.com/3d-models/2014-fiat-ducato-8a651ad182414bb0a8b6c6d8d5bd7c01) | razor24 | CC BY 4.0 | DUKATO |
| karetka | [Ambulance](https://sketchfab.com/3d-models/ambulance-1061168f9ec345db81cffb81c17f3649) | RCC Design (retrovalorem) | CC BY 4.0 | bez znaku, napis AMBULANS |
| zestaw | [Generic passenger car pack](https://sketchfab.com/3d-models/generic-passenger-car-pack-20f9af9b8a404d5cb022ac6fe87f21f5) | Comrade1280 | CC BY 4.0 | dziewięć aut bez marki: compact, hatchback, sedan, wagon, coupe, suv, offroad, minivan, pickup |

## Tramwaj

Skład `rotem` (nowe tramwaje dwukierunkowe) powstał z modelu [Adelaide Alstom Citadis 302 (Original)](https://sketchfab.com/3d-models/adelaide-alstom-citadis-302-original-6ee414e9f05347ca9b3f1e0e062b99c0), autor MiguelRamos, CC BY 4.0. Zmiany: warszawskie barwy, nasze tablice z linią i kierunkiem, bez napisów i znaków przewoźnika i producenta, podział na pięć członów, trzy poziomy szczegółów. Przeróbka: `node scripts/pojazdy/tramwaj.mjs <plik.glb>`, wymiary w `src/data/tramwaj.js`, wynik w `public/modele/pojazdy/tramwaj.dat`.

## Autobus

Krótki autobus 12 m (`solo`) powstał z modelu [MAN Lion's City 12G EfficiencyHybrid](https://sketchfab.com/3d-models/man-lions-city-12g-efficiencyhybrid-f4910577387c491bb37832d4abb1b01e), autor KarpWorkz, CC BY 4.0. Zmiany: siatka uproszczona do dwóch wersji (z bliska i z daleka), barwy warszawskie zamiast oryginalnych, usunięte znaki i napisy producenta, nasze koła, tablice kierunkowe, numery boczne i rozsuwane drzwi. Dane robi `node scripts/pojazdy/autobus.mjs <autobus.glb>`. Na niskim „Zasięgu szczegółów” jeździ dawny, prosty model.

Napisy na tablicach i znaczkach: krój DejaVu Sans Bold (licencja DejaVu, wolna).

## Co zmieniliśmy

- Usunięte loga i nazwy prawdziwych marek, tablice autorów i niewidoczne wnętrza; w ich miejsce nasze parodie i polskie tablice.
- Lakier przemalowany na neutralny, żeby każde auto mogło mieć własny kolor; stare BWM dostało rdzę i wgniecenia.
- Siatki uproszczone do czterech wersji z bliska (ustawienie grafiki niska, średnia, wysoka, ultra) i trzech dalszych, opony i tablice własne, policzone zacienienie szczelin.

## Jak dodać auto

1. Plik GLB z teksturami do 1024 px leży poza repozytorium. Zarejestruj układ tekstur w `scripts/auta/atlasy.json` i opis części w `scripts/auta/flota.mjs`.
2. `python3 scripts/auta/atlas.py <id> <plik.glb> <katalog tekstur>`, potem `node scripts/auta/gotowe.mjs <id> <plik.glb>` (`SZYBKO=1` pomija zacienienie) i `node scripts/auta/spis.mjs`.
3. Dopisz udział w `SHAREOF` (`src/world/cars.js`) i `MIX` (`src/traffic/traffic.js`), obejrzyj auto z bliska i z daleka.
4. Dopisz autora do tabeli powyżej.
