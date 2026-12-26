# Postacie i mimika: źródła

W grze (chyba że adres ma `?postacie=stare`) są 43 postacie Microsoft Rocketbox: `public/postacie` (teksty licencji w `licencje.txt`), lista w `src/people/postacie-spis.js`. Pozostałe źródła posłużyły tylko do prób poza grą.

Jak odtworzyć pliki: z wydania rocketbox-threejs v0.2.1 potrzebne są paczki `mid` i `low`. `scripts/postacie-starsze.py` robi tekstury starszych kobiet (parametry niżej), a `scripts/postacie.mjs` wypieka siatki i tekstury.

## Microsoft Rocketbox

- Źródło: <https://github.com/microsoft/Microsoft-Rocketbox>. Licencja MIT, Copyright (c) 2020 Microsoft (`LICENSE.md`; README: „The library of avatars is now released under MIT License”).
- Autorzy: Mar Gonzalez-Franco i Eyal Ofek (Microsoft Research), Markus Wojcik (Rocketbox, zespół, który stworzył postacie), Fang Ma (Goldsmiths, kształty twarzy ARKit i Vive) oraz współautorzy artykułu.
- Artykuł: M. Gonzalez-Franco i in., „The Rocketbox Library and the Utility of Freely Available Rigged Avatars”, Frontiers in Virtual Reality 1:561558, 2020, <https://doi.org/10.3389/frvir.2020.561558>.
- Pochodzenie twarzy: modele są rzeźbione, a zdjęcia osób ze studia posłużyły jako wzór i źródło tekstur, potem mocno zmienione i wymieszane (według artykułu). O zgodach fotografowanych osób przeczytana część artykułu nie mówi.

## Starsze kobiety

W zestawie nie ma żadnej starszej kobiety (przejrzane wszystkie 115 postaci). Siedem odmian (`starsza: true` w spisie) powstało z tekstur tego samego zestawu: włosy są rozjaśnione do siwych, a zmarszczki i fałdy skóry pochodzą z tekstury starszego mężczyzny. Skrypt: nazwa kobiety, nazwa mężczyzny, siwizna, siła zmarszczek.

| Kobieta | Zmarszczki z | Siwizna | Siła |
|---|---|---|---|
| Female_Adult_02 | Business_Male_07 | 1 | 1 |
| Female_Adult_05 | Male_Adult_03 | 0,85 | 1 |
| Female_Adult_09 | Male_Adult_03 | 0,9 | 1 |
| Female_Adult_13 | Business_Male_07 | 1 | 1 |
| Female_Adult_14 | Business_Male_07 | 0,85 | 1 |
| Business_Female_02 | Business_Male_07 | 1 | 1 |
| Business_Female_03 | Male_Adult_03 | 1 | 1 |

## rocketbox-threejs

- Wersja GLB do three.js: <https://github.com/ch-bas/rocketbox-threejs>, wydanie v0.2.1, licencja MIT, Copyright (c) 2026 bassem chagra. Postacie w środku nadal na licencji MIT Microsoftu.
- Oba teksty licencji są w `public/postacie/licencje.txt`, a autorzy także w Ustawieniach gry.

## Tekstury KTX2

- Koder: ktx2-encoder 0.6.0, HU SONG, licencja MIT: <https://github.com/gz65555/ktx2-encoder>. Tylko narzędzie, poza projektem.
- Transkoder w grze: Basis Universal, Binomial LLC, licencja Apache 2.0: <https://github.com/BinomialLLC/basis_universal>, pliki z paczki three.js w `public/postacie/basis`.

## MakeHuman i MPFB

- Zasoby: <https://static.makehumancommunity.org/assets/assetpacks.html>, paczki „MakeHuman system assets”, „Faceunits 01” (Mika Suominen) i „Visemes 02”, licencja CC0.
- MPFB 2.0.18, GPL-3.0: tylko narzędzie w Blenderze. Według `LICENSE.md` autorzy nie roszczą praw do wyeksportowanych postaci.

## Usta i mimika

- Rhubarb Lip Sync 1.14.0, Daniel S. Wolf, licencja MIT: <https://github.com/DanielSWolf/rhubarb-lip-sync>. Tylko narzędzie: liczy kształty ust przed grą.
- TalkingHead, Mika Suominen, licencja MIT: <https://github.com/met4citizen/TalkingHead>. Wzięty sam pomysł na mruganie, wzrok i nastroje, bez kodu.

## Skater gracza

- Głowa: Male_Adult_06, dłonie i przedramiona: Male_Adult_16, obie z Microsoft Rocketbox (licencja MIT, opis wyżej). Twarz nie przedstawia żadnej prawdziwej osoby.
- Kurtka, koszulka, bokserki, pasek, spodnie, buty, włosy i słuchawki są własne: wykroje i tekstury powstały w Blenderze i numpy. Pliki gry: `public/skaterzy/loki*`.
- Splot tkanin (`public/skaterzy/tkaniny.webp`): Rough Linen, Denim Fabric 04, Cotton Jersey i Scuba Suede z Poly Haven (polyhaven.com), zdjęcia colormass, obróbka Rico Cilliers, licencja CC0. Pomniejszone do kafli 27 cm: normalna w kanałach RG, jasność w B.
- Sprawdzone i niewzięte: spodnie mindfront_male_trousers_1 (Mindfront, CC BY 4.0, MakeHuman), bo są wąskie, a krój skatera ma być luźny.

## Ubrania z MakeHuman

Gotowe siatki i tekstury ubrań, butów i włosów dopasowane do sylwetek z Rocketbox (`public/postacie/szafa.dat`, `s*.ktx2`), z paczek na [files.makehumancommunity.org](https://files.makehumancommunity.org/asset_packs/). Licencję sprawdzono w każdym pliku osobno (`.mhclo`, `.obj`, `.mhmat`), nie tylko w opisie paczki; pozycje z nagłówkiem AGPL3 pominięto, nawet jeśli paczka podaje CC BY lub CC0.

| Plik | Do czego | Autor | Licencja | Paczka |
|---|---|---|---|---|
| female_casualsuit02 | dół | MakeHuman: Data Collection AB, Joel Palmius, Jonas Hauquier | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | makehuman_system_assets |
| male_casualsuit02 | góra | MakeHuman: Data Collection AB, Joel Palmius, Jonas Hauquier | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | makehuman_system_assets |
| male_casualsuit03 | góra | MakeHuman: Data Collection AB, Joel Palmius, Jonas Hauquier | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | makehuman_system_assets |
| male_casualsuit06 | góra | MakeHuman: Data Collection AB, Joel Palmius, Jonas Hauquier | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | makehuman_system_assets |
| mindfront_male_trousers_1 | dół | Mindfront | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | pants02_ccby |
| punkduck_running_shoes_01 | buty | punkduck | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | shoes02_ccby |
| toigo_fisherman_sweater | góra | Margaret Toigo | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | shirts01_cc0 |

Zmiany: dopasowanie do innej sylwetki i głów, zmienione długości i szerokości, uproszczone dalsze wersje siatek, tekstury odbarwione do szarej bazy i zmniejszone, usunięte naszywki, dołożone ściągacze. Do dopasowania służy siatka bazowa MakeHuman (CC0). Koszulki, bluzy, jersey i koszule mają własne, malowane tkaniny i napisy na fałdach z oryginału. Pozostałe części (czapki, okulary, skarpety, spodenki, biżuteria, torebka, bandana, tatuaż) są własne.

Sploty tkanin (`t1`–`t4`): [rough_linen](https://polyhaven.com/a/rough_linen), [denim_fabric_04](https://polyhaven.com/a/denim_fabric_04), [cotton_jersey](https://polyhaven.com/a/cotton_jersey), [scuba_suede](https://polyhaven.com/a/scuba_suede), Poly Haven, CC0.


## Setka zestawów (`setka.dat`, `z0`–`z25.ktx2`)

100 zestawów młodych przechodniów z 5 głów i wymiennych części ubrań. Modele, ubrania i zestawienia kolorów przygotował ChatGPT na zlecenie Tadeusza (25 grudnia 2026). Pakuje je `scripts/setka.mjs`, rysuje `src/people/setka.js`, a `?setka=0` wyłącza.

- Głowy, dłonie, ciało i skóra: [MakeHuman hm08 i system assets](https://static.makehumancommunity.org/assets/assetpacks.html), Data Collection AB, Joel Palmius, Jonas Hauquier, [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Szkielet i poza wyjściowa: Microsoft Rocketbox w wersji rocketbox-threejs, MIT (jak wyżej).
- Uproszczenie siatek: meshoptimizer, MIT. Ubrania, włosy i dodatki: własne.

Zmiany przy pakowaniu: osie i numery kości gry, trzecia dokładność (ok. 1200 trójkątów), węższe rękawy (do 20%), tekstury 512 px w KTX2.

Dokładne tekstury setki (`u0`–`u14.ktx2`, opcja grafiki „Tekstury ludzi”): kolor 2048 px i mapy wypukłości 1024 px z pełnych modeli tych samych pięciu postaci, źródła i licencje jak wyżej. Pakuje je `scripts/setka-ultra.mjs`. Włosy i oczy zostają w 512 px.

Dłonie: w paczkach palce są proste i rozstawione, a cała dłoń to jedna kość. `dlonie()` w `scripts/setka.mjs` zgina je raz przy pakowaniu (kąty w `PALCE`, po jednej tabeli na męski i damski kształt), więc gra nic nie dolicza. Plików źródłowych nie zmieniamy.

### Miasto-02 (te same pliki `setka.dat` oraz `z26`–`z106.ktx2`)

119 dalszych postaci od ChatGPT na zlecenie Tadeusza (25 grudnia 2026): seniorzy, dzieci, pracownicy biur, metal i punk, młodzi z kręconą grzywką, skejci (S1–S8, tylko w Zagrodzie) i ubrania inspirowane krojami z filmów o modzie, bez ich kadrów i twarzy. Ciała, twarze i tekstury skóry: MakeHuman hm08, MPFB i zasoby systemowe (Data Collection AB, Joel Palmius, Jonas Hauquier), CC0. Szkielet i pozy: Microsoft Rocketbox (MIT) i rocketbox-threejs, Bassem Chagra (MIT). Twarze są fikcyjne. Wypukły znak W na 12 koszulkach usuwa `scripts/setka.mjs`, bo przypominał znak z filmu.

### Skóra bez wąsów

Z1 i S4 (rudy i blond) miały wspólną skórę z czarnymi wąsami, które z daleka wyglądały jak otwarte usta. `scripts/setka.mjs` (`zamaluj`) robi z niej kopię bez wąsów i dopisuje ją jako ostatnią warstwę (`z107.ktx2`, 23 KB). Pozostałe 21 osób ma skórę bez zmian.
