# Dźwięki wyścigu na hulajnogach

Tabelę tworzy `scripts/wyscig/dzwieki.py`. Wszystkie nagrania mają licencję [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), pobrano je 29 grudnia 2026 z dwóch paczek npm:

- [`game-sound-effects`](https://www.npmjs.com/package/game-sound-effects): nagrania Kenneya, OpenGameArt i Freesound. Autorów pojedynczych plików wymienia `more-sounds.json` w repozytorium paczki.
- [`@fastmotion/sfx`](https://www.npmjs.com/package/@fastmotion/sfx): SFX Kit firmy Wyzowl.

Silnik w kole jest syntezowany, bo wolnego nagrania hulajnogi elektrycznej nie znaleziono. Wiatr, opony, dzwonek, klaksony, gołębie i silniki aut to nagrania miasta z `dzwieki-zrodla.md`.

| Dźwięk | Nazwa | Plików | Z czego złożony |
|---|---|---|---|
| Pęka niesiona szyba | `w:szklo` | 4 | Kenney: impactGlass_heavy_000, impactGlass_heavy_001, impactGlass_heavy_002, impactGlass_heavy_003, impactGlass_light_000, impactGlass_light_001, impactGlass_light_002, impactGlass_light_003, impactGlass_light_004, impactGlass_medium_000, impactGlass_medium_001, impactGlass_medium_002, impactGlass_medium_003, impactGlass_medium_004, impactPlate_heavy_000, impactPlate_heavy_001, impactPlate_heavy_002, impactPlate_heavy_003 |
| Wjazd w kartony | `w:karton` | 5 | Kenney: bookPlace1, bookPlace2, bookPlace3, impactPlank_medium_000, impactPlank_medium_001, impactPlank_medium_002, impactPlank_medium_003, impactPlank_medium_004, impactSoft_heavy_000, impactSoft_heavy_001, impactSoft_heavy_002, impactSoft_heavy_003, impactSoft_heavy_004; OpenGameArt: paper-1, paper-2, paper-3, paper-4, paper-5 |
| Trącony pachołek | `w:pacholek` | 5 | Kenney: impactGeneric_light_000, impactGeneric_light_001, impactGeneric_light_002, impactGeneric_light_003, impactGeneric_light_004, impactPlate_light_000, impactPlate_light_001, impactPlate_light_002, impactPlate_light_003, impactPlate_light_004, impactSoft_medium_000, impactSoft_medium_001, impactSoft_medium_002, impactSoft_medium_003, impactSoft_medium_004 |
| Gleba z hulajnogą | `w:gleba` | 5 | Freesound (zbiór FSD50K, tylko klipy CC0): tire_skid-1; Kenney: impactMetal_heavy_000, impactMetal_heavy_001, impactMetal_heavy_002, impactMetal_heavy_003, impactMetal_heavy_004, impactMetal_light_000, impactMetal_light_001, impactMetal_light_002, impactMetal_light_003, impactMetal_light_004, impactPunch_heavy_000, impactPunch_heavy_001, impactPunch_heavy_002, impactPunch_heavy_003, impactPunch_heavy_004, impactTin_medium_000, impactTin_medium_001, impactTin_medium_002, impactTin_medium_003, impactTin_medium_004; OpenGameArt: chain-1 |
| Dziura i krawężnik: łoskot zawieszenia | `w:hak` | 5 | Kenney: impactMetal_light_000, impactMetal_light_001, impactMetal_light_002, impactMetal_light_003, impactMetal_light_004, impactPunch_medium_000, impactPunch_medium_001, impactPunch_medium_002, impactPunch_medium_003, impactPunch_medium_004; OpenGameArt: chain-2, chain-3, chain-4 |
| Otwierana puszka | `w:puszka` | 3 | Kenney: impactTin_medium_000, impactTin_medium_001, impactTin_medium_002, metalClick; OpenGameArt: hiss-1, hiss-2, hiss-3 |
| Krótki pisk opony przy zerwaniu i ostrym hamowaniu | `w:pisniecie` | 3 | Freesound (zbiór FSD50K, tylko klipy CC0): tire_skid-1, tire_skid-2, tire_skid-3 |
| Zderzenie dwóch hulajnóg | `w:tarcza` | 4 | Kenney: impactMetal_medium_000, impactMetal_medium_001, impactMetal_medium_002, impactMetal_medium_003, impactPlate_light_000, impactPlate_light_001, impactPlate_light_002, impactPlate_light_003 |
| Świst mijanego słupa, auta, człowieka | `w:mija` | 4 | SFX Kit, Wyzowl: whoosh-fast-hard, whoosh-fast-medium, whoosh-medium-hard, whoosh-medium-medium |
| Start turbo | `w:turbo` | 2 | SFX Kit, Wyzowl: digital-power-up, whoosh-medium-hard, whoosh-slow-hard |
| Wydech po buchu | `w:wydech` | 3 | OpenGameArt: breath-1 |
| Zaskoczony przechodzień | `w:oj` | 2 | Freesound (zbiór FSD50K, tylko klipy CC0): gasp-1, gasp-2 |
| Konfetti na mecie | `w:konfetti` | 1 | SFX Kit, Wyzowl: celebration-confetti, celebration-popper |
| Brawa na mecie | `w:brawa` | 1 | OpenGameArt: applause-1, crowd-1 |
| Opona w poślizgu (pętla) | `w:pisk` | 1 | Freesound (zbiór FSD50K, tylko klipy CC0): tire_skid-4 |
| Serce w fazie (pętla) | `w:serce` | 1 | OpenGameArt: heartbeat-1 |
| Gwar przy starcie i mecie (pętla) | `w:tlum` | 1 | OpenGameArt: crowd-1 |
