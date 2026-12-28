# Plakaty i naklejki w witrynach

Każdy zwykły lokal (616 nazw) ma na szybie własny plakat, naklejkę, metkę, etykietę albo napis z folii. Żaden tekst ani projekt się nie powtarza: jest 66 układów, a sklepy w promieniu 45 m nie dostają tego samego układu, palety ani czcionki. Sieci ze znakiem zostają przy reklamach z atlasu grafik (`docs/grafiki.md`).

## Teksty

`scripts/witryny/tresci/*.txt`, jeden wiersz na lokal:

`nazwa | typ | hasło | dopisek | etykieta | rysunek`

- `/` łamie hasło, `;` rozdziela pozycje cennika.
- Typy: `T` hasło, `P` cena, `M` menu lub cennik, `N` kartka od właściciela, `D` rozmowa z klientem, `Z` zapowiedź, `E` obrazek, `F` napis z folii na szybie, `R` okrągła naklejka, `L` etykieta produktu.
- `rysunek` to nazwa z zestawu Fluent Emoji.
- Lokal bez wiersza dostaje reklamę ogólną z atlasu grafik.

Teksty powstały według zasad z paczki [marketingskills](https://github.com/coreyhaines31/marketingskills) (Corey Haines, MIT; części copywriting, ad-creative, static-ad-templates i awareness-headlines). W skrócie:

- jedna myśl na plakat, konkret zamiast przymiotnika (cena, godzina, liczba, imię),
- głos właściciela, a nie agencji; bez wykrzykników i bez „nie X, tylko Y”,
- dopisek mówi, co zrobić albo kiedy przyjść,
- żadnych prawdziwych marek, nazwisk ani obietnic, których nie da się sprawdzić.

## Jak zrobić atlas od nowa

1. Materiały leżą poza gitem, domyślnie w `robocze/witryny` (inny katalog: zmienna `WITRYNY`): `node_modules` z paczkami `@fontsource/<nazwa>` i `@iconify-json/{fluent-emoji-flat,game-icons,ph,mdi}`.
2. `node scripts/witryny/zrob.mjs podglad plik.png neon` rysuje planszę wybranych układów lub nazw.
3. `node scripts/witryny/zrob.mjs` układa całość (około 30 s) i pisze `public/img/witryny-{y,c}.webp` oraz `src/data/witryny.js` (plik generowany).

- `projekt.mjs` wybiera układ, czcionkę i paletę z nazwy, typu i miejsca. Czcionki i palety są wspólne z szyldami (`scripts/szyldy/projekt.mjs`).
- `rysuj.js` rysuje układy (`UKLADY`) na płótnie 100 × 150.
- `atlas.py` pakuje pola: jasność w pełnej rozdzielczości, barwa w połowie.

## Jak to działa w grze

- `grafiki.js` skleja atlas towarów i plakatów w jedną teksturę na karcie graficznej (`TOWAR_ATLAS`), bo shader witryn ma już komplet 16 tekstur.
- Kolejność pól: najpierw `NAPISOW` napisów z folii (jasność jest kryciem, kolor stały), potem do `NAKLEJEK` naklejki (jasność 0 to szyba, treść zaczyna się od 0,12), na końcu zwykłe plakaty.
- `shopfront.js`: `ownSeed()` dobiera ziarno, przy którym plakat trafia w szeroką szybę z dala od drzwi, a `sWlasny()` czyta pole. Numer plakatu siedzi w `aA.z`: `ad1 + 128 · (numer albo 896 + ad2) + 131072 · kartka`.
- Nocą folia ciemnieje, bo patrzymy na nią pod światło z wnętrza.

## Źródła

- Rysunki: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (Microsoft, MIT).
- Czcionki z paczek [Fontsource](https://fontsource.org), lista i licencje w `docs/szyldy.md`. Dodatkowo:

| Czcionka | Licencja | Autorzy |
|---|---|---|
| caveat | OFL-1.1 | © 2014 The Caveat Project Authors |
| courier-prime | OFL-1.1 | © 2015 The Courier Prime Project Authors |
| patrick-hand | OFL-1.1 | © 2010–2012 Patrick Wagesreiter |
