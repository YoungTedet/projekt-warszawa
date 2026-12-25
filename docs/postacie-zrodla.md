# Postacie i mimika: źródła

W grze, tylko z parametrem `?postacie=nowe`, jest 14 postaci Microsoft Rocketbox: `public/postacie` (teksty licencji w `licencje.txt`), lista w `src/people/postacie-spis.js`. Pliki wypieka `scripts/postacie.mjs` z wydania rocketbox-threejs v0.2.1 (`mid` i `low`). Pozostałe źródła posłużyły tylko do prób poza grą.

## Microsoft Rocketbox

- Źródło: <https://github.com/microsoft/Microsoft-Rocketbox>. Licencja MIT, Copyright (c) 2020 Microsoft (`LICENSE.md`; README: „The library of avatars is now released under MIT License”).
- Autorzy: Mar Gonzalez-Franco i Eyal Ofek (Microsoft Research), Markus Wojcik (Rocketbox, zespół, który stworzył postacie), Fang Ma (Goldsmiths, kształty twarzy ARKit i Vive) oraz współautorzy artykułu.
- Artykuł: M. Gonzalez-Franco i in., „The Rocketbox Library and the Utility of Freely Available Rigged Avatars”, Frontiers in Virtual Reality 1:561558, 2020, <https://doi.org/10.3389/frvir.2020.561558>.
- Pochodzenie twarzy: modele są rzeźbione, a zdjęcia osób ze studia posłużyły jako wzór i źródło tekstur, potem mocno zmienione i wymieszane (według artykułu). O zgodach fotografowanych osób przeczytana część artykułu nie mówi.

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
