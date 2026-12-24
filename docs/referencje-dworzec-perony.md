# Dworzec Centralny, zejście na perony: źródła i plan (w toku)

Stan z 24.12.2026, 12:50: przeczytane tylko `robocze/brief2.md` i `docs/referencje-dworzec.md`. Kod gry bez zmian. OSM, nowe zdjęcia i wymiary podziemi jeszcze niesprawdzone.

## Ustalone (z `docs/referencje-dworzec.md`)

- Zejście w hali: szerokie czarne schody z poręczą pośrodku, po bokach schody ruchome, białe murki, tabliczki „per. 1–2” i „3–4” (PLAN, S1, S2, C9, F1 2:34–2:56).
- W modelu to złudzenie głębi, zejść się nie da.
- Obrys hali z OSM: skrzydła od u = −59 do 59 m; plan dworca jest już przeliczony na tę skalę.

## Do sprawdzenia (założenia z zadania, bez źródła)

- Poziom galerii z lokalami pod halą, a pod nim cztery perony wyspowe i osiem torów w tunelu średnicowym.
- Brak wymiarów: głębokość galerii i peronów, długość i szerokość peronów, rozstaw torów, miejsca i biegi schodów, słupy.

## Szkic planu

1. Skrypt podsumowujący `data/raw/osm.json` wokół dworca: `railway=platform`, `railway=rail`, `level`, `layer`, `tunnel`, `highway=steps`, `conveying`.
2. Zdjęcia z Commons, rzuty i filmy; wymiary z podaniem źródła.
3. Sprawdzić, czy `src/underground/levels.js` i `plan.js` przyjmą dworzec jako kolejną część (maska głębi, `setLevel`, `AREA`, `teleport`, oznaczenia schodów dla deski), zamiast pisać drugi system.
4. Pierwsza wersja: hala → galeria → jeden peron i z powrotem, z kolizjami, światłem i testem przejścia. Potem reszta peronów, wygląd, pociągi, podróżni.

## Następny krok

Punkt 1 szkicu, a równolegle przeczytać `docs/referencje-podziemia.md`, `docs/referencje-metro-centrum.md`, `src/underground/{levels,przejscie,plan,index,metro-plan}.js` i `src/landmarks/{dworzec-hala,schody}.js`.
