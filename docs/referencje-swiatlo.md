# Światło i noc: źródła

Zdjęcia z Wikimedia Commons, tylko oglądane; nic nie zostało odrysowane ani dołączone do projektu.

| Zdjęcie | Co z niego wzięte |
|---|---|
| „Ulica Świętokrzyska w Warszawie.jpg” (18.01.2024) | ciemne niebo, jasna jezdnia, smugi latarni ciągnące się ku patrzącemu (na zdjęciu jest mokro) |
| „Ul. Dorotowska w Warszawie nocą, 2026.jpg” | sucha jezdnia: łagodny połysk w stronę latarni, plama światła i ciemność poza nią |
| „Świętokrzyska 14-18, Warsaw, September 2025.jpg” | korony jasne tylko przy oprawach, dalej ciemne; ściany oświetlone od dołu |
| „Evening street traffic Aleja Jana Pawła II Warsaw.jpg” | światła aut na jezdni |
| „Warszawa PKiN noca (1).jpg” i „(3).jpg” (29.08.2025) | plac Defilad z góry: kałuże światła pod masztami, jasne muzeum, barwy Pałacu |
| „Green transformation of the square next to Rondo Dmowskiego … December 2026 (1).jpg” i „(4).jpg” | witryny i światło na chodniku |

Przybliżone: natężenia i zasięgi lamp są dobrane na oko do zdjęć, nie zmierzone. Złota godzina (azymut 278°, wysokość 20°, jak w Warszawie około 20 maja i 24 lipca, mniej więcej o 18:10) i dzień (212°, 50°) to położenia słońca wybrane dla czytelnych cieni; nie znaleziono zdjęć porównawczych złotej godziny.

## Nawierzchnie: barwa jezdni, płyt i torów (Wikimedia Commons, tylko do porównania wzrokowego i pomiaru barw)

- „Ulica Marszałkowska w Warszawie 2024.jpg” – asfalt 92/100/105, płyty torowiska 173/169/140 (sRGB w słońcu).
- „Teatr Studio w Warszawie 2016.jpg” – jasne płyty przy Pałacu 157/157/148, ciemne pasy 105/111/114.
- „New pedestrian crossing (Złota street) at Marszałkowska, Warsaw.jpg” – świeży asfalt 85/78/69.
- „Pedestrian crossing Złota Street - Marszalkowska, Warsaw.jpg”, „Ulica Marszałkowska w Warszawie 2024d.jpg” – kontekst.

## Obraz: naświetlenie, niebo i chmury (Wikimedia Commons, oglądane w przeglądarce)

| Zdjęcie | Co z niego wzięte |
|---|---|
| „Ulica Marszałkowska w Warszawie 2024.jpg”, „Ulica Marszałkowska w Warszawie 2024d.jpg” | osobne kłęby chmur z szarym spodem, ciemniejsza i mniej jaskrawa zieleń drzew niż w grze |
| „Teatr Studio w Warszawie 2016.jpg” | cień czytelny mimo słońca, chmury o postrzępionych brzegach |
| „Świętokrzyska street, 2026, Warsaw, Poland.jpg”, „Świętokrzyska-Kopernika junction, 2026, Warsaw, Poland.jpg” | w ulicy w cieniu aparat naświetla ściany jasno, a niebo blednie |
| „Katowice 1 Maja 50 2026.jpg”, „Katowice al. Korfantego 2026.jpg” | złota godzina: ciepłe ściany, chłodny cień, chmury ciepłe od strony słońca (inne miasto, tylko światło) |
| „Ulica Świętokrzyska w Warszawie.jpg”, „Ul. Dorotowska w Warszawie nocą, 2026.jpg” | nocne niebo prawie czarne i szarobrunatne, nie granatowe |

Przybliżone: progi światłomierza (`see` w `TIMES`) i wielkość chmur są dobrane na oko; kształty chmur są wymyślone.

Noc: łuna miasta na elewacjach i jasne od spodu chmury są dobrane na oko. Mgiełka w dzień (zasięg 2700 m) zabiera około 14% kontrastu na 500 m i 27% na kilometr; to także ocena, nie pomiar.

## Słoneczny dzień: zieleń, cienie i niebo

Porównanie z „Ulica Marszałkowska w Warszawie 2024”, „Ulica Marszałkowska w Warszawie 2024d” i „Teatr Studio w Warszawie 2016” (Wikimedia Commons). Mediany z całych kadrów, więc są zgrubne: ujęcia są inne niż w grze.

| Co | Zdjęcia | Gra przed | Gra po |
|---|---|---|---|
| zieleń (R/G/B) | 38/55/22, 52/65/28, 58/70/41 | 71–109 / 90–118 / 30–61 | 51–85 / 70–98 / 18–45 |
| najciemniejsze 5% obrazu | 31–33 | 43–57 | 29–44 |

Wniosek: `leaf` w `TIMES` przyciemnia zieleń w krzywej tonalnej, niebo daje w cieniu mniej światła, a kontrast dnia jest większy.

## Detale ścian przy ulicy (25.12.2026)

`src/world/detal.js` buduje z bliska (do 80 m, do ok. 8 m wysokości) opaski, parapety, gzymsy, zworniki, boniowanie i okienka piwnic. Podział i wymiary okien pochodzą z tego samego wzoru co w `facade.js`; same ozdoby są typowe dla epoki budynku, a nie odrysowane z konkretnej kamienicy. Okienka piwnic i osprzęt na szczytach przychodni (kratki, rury, skrzynka, tabliczka) są wymyślone.

Szukane gotowe rozwiązania: zestawy gzymsów i okien w wynikach wyszukiwania były płatne albo bez licencji CC0 (CGTrader, TurboSquid), więc żadnego nie pobrano. Tynk, beton i cegła zostają z Poly Haven (CC0, spis w `docs/tekstury.md`). Manekiny i towar w witrynach to własne obrazy z atlasu opisanego w `docs/grafiki.md`.
