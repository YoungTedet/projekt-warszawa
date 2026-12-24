# Co jest w toku (24.12.2026, 12:42)

Ostatni sprawdzony stan: commit `e8ceeab` (deska, ludzie, płynność, światło etap 2, reklamy etap 1, menu grafiki). Zmiany po nim są w trakcie i mogą być niesprawdzone.

| Część | Co zostało | Pliki |
|---|---|---|
| Reklamy | przepalone jasne plakaty i prostokąt pod znakiem nocą, znaki na kioskach w przejściu, przejście wzdłuż bez bliskich powtórek, witryny z bliska, źródła prawdziwych plakatów w `docs/grafiki.md` | `scripts/grafiki/`, `src/data/shops.js`, `src/underground/render.js` |
| Triki, etap 2 | zeskok z krawędzi (nogi za proste), loty na rampie, siedem chwytów, przegląd flipów, lipslide | `src/skate/` |
| Ludzie, etap 2 | twarze z bliska (zróżnicowanie, grzywki), tłok w autobusie, włosy falowane | `src/people/` |
| Shadery, etap 3 | płyty placu Defilad (najpierw ustalić, której części dotyczy zdjęcie spod Teatru Studio), korony od spodu, woda i fontanny, elewacje poza Pałacem | `src/world/` |
| Płynność, etap 2 | zacięcia po skoku do miejsca, wczytywanie, liczba wywołań; pomiar w ciszy `robocze/plynnosc/pomiar.sh` | `src/traffic/`, `src/world/world.js` |

## Potem

1. Pełny `npm test`, build, wspólny pomiar przed i po bez obciążenia Maca.
2. Zejście na perony Dworca Centralnego (dziś się nie da), według zdjęć i danych OSM.
3. Kolejne porównania ze zdjęciami: otoczenie Pałacu, metro Centrum, Dworzec.

Zasady dla agentów i podział plików: `robocze/brief2.md` (poza gitem). Kie.ai: decyzją Tadeusza z 24.12.2026 reklamy generuje `nano-banana-3` do wyczerpania salda (11:47: 1201,96 kredytu), bez doładowań; dziennik w `robocze/grafiki/dziennik.jsonl`.

## Kebab Lessi (zlecenie Tadeusza, 24.12, 12:50): pierwsze zadanie reklam po 13:10

- Pierwowzór: bar Lussi (szyld „Lussi Kebab & Bar”), OSM `w237839064`, dziś w grze zwykła czerwona bryła ok. 6,5 × 3 m przy x = 119, z = 283, między pawilonami stacji Śródmieście, na osi Pałacu.
- Zdjęcie: Wikimedia Commons, „File:Bar lussi i wschodni pawilon.jpg”. Widać: niska buda na planie z występem, ciemna attyka z wielkimi pochyłymi literami i czerwonymi kasetonami na narożach, pod nią spadzisty czerwony daszek, okno sprzedaży z ladą, czerwona lodówka z napojami, stojące stoliki i czerwony kosz obok, mniejsza budka z jedzeniem po zachodniej stronie.
- Wersja w grze: klasyczna, czerwona buda i żółty szyld „Kebab Lessi”; rożen, zapiekanki, tablice menu z cenami, para, światło nocą, kolejka i ludzie przy ladzie także nocą. Reklamy napojów jako Boba Bola. Nie blokować przejścia, przystanku ani wejść na dworzec.
- Inne źródła: architekturaibiznes.pl (29.02.2024), notesfrompoland.com (4.03.2024), se.pl (rozbiórka).

## Triki na rampie: zostało (13:01)

Obejrzenie banku, obrotu, chwytu i pochyłej poręczy po zmianie tułowia, sprawdzenie sylwetki na rampie w `ride-test.mjs`, źródła w docs. Potem chwyty, flipy, odpychanie i lipslide.

## Od 13:11 pracują równolegle

Kebab Lessi; chwyty i obroty na desce; zejście na perony Dworca; twarze i włosy ludzi; zacięcie przy obrocie kamery; plac Defilad, drzewa i woda; ogólnie lepsza grafika (12 stałych widoków przed i po); gracz pieszo: kamera w rytm biegu, dłuższe rozpędzanie, widoczne ciało w pierwszej osobie.
