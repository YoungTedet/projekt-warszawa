# Jedenastka

Jedenaście postaci z paczki Przymiarka-05 (przygotował ją dla Tadeusza ChatGPT): Stefania, Zenon, Ada, Kamil, Olga, Grzesiek, Tamara, Sara, Edmund, Rysiek i Halina.

- `src/people/jedenastka/warszawa.js` – biblioteka z paczki, bez zmian. Składa twarze, stroje, dodatki i ruch.
- `public/modele/rigs/` – bazy GLB z paczki, bez zmian. Pobierają się dopiero, gdy postać jest potrzebna.
- `src/people/jedenastka/index.js` – nasze podłączenie do pieszych i rowerzystów, limity poziomów detalu, dwa pasy na dresie Tamary.
- `src/people/jedenastka/scal.js` – poziomy 2 i 3 jako jedna siatka i jedno rysowanie.

`?jedenastka=nie` w adresie wyłącza postacie. W pojeździe, na ławce i w odskoku widać zwykłą sylwetkę, bo paczka nie ma tych ruchów.

Licencje: bazy MakeHuman są na CC0 (`docs/licencje/jedenastka-MakeHuman.txt`), biblioteka zawiera meshoptimizer (MIT, `docs/licencje/jedenastka-meshopt.md`) i korzysta z three.js (MIT). Znaki i napisy na ubraniach są zmyślone.
