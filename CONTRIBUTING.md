# Jak razem pracujemy

1. Przed pracą pobierz najnowszy `main` i zajrzyj do [docs/w-toku.md](docs/w-toku.md). Dopisz, za co się bierzesz, żeby dwie osoby nie zmieniały tych samych plików.
2. Każda zmiana powstaje na osobnej gałęzi, np. `deska-nowy-grab`:

   ```bash
   git switch main && git pull && git switch -c deska-nowy-grab
   ```

3. Przed wysłaniem uruchom testy i budowanie:

   ```bash
   npm test && npm run build
   ```

4. Wyślij gałąź i otwórz pull request do `main`. Opisz, co się zmieniło, i dodaj zrzut albo adres widoku, np. `?x=230&z=70&yaw=287`. Drugą osobę poproś o obejrzenie.
5. Do `main` trafia tylko to, co przechodzi testy.

## Na co uważać

- Architektura i zasady, które łatwo zepsuć, są w [CLAUDE.md](CLAUDE.md). Interfejs i komentarze piszemy po polsku.
- `public/data/city.json`, `src/data/grafiki.js` i `public/img/` są generowane. Nie poprawiaj ich ręcznie, a przy konflikcie w gicie zbuduj je od nowa.
- Nagrania rozmów (ElevenLabs) są w `glosy/`. Nie zmieniaj repozytorium na publiczne, dopóki tam są, i nie udostępniaj ich poza projektem: [docs/przed-upublicznieniem.md](docs/przed-upublicznieniem.md).
- Kluczy i haseł nigdy nie zapisujemy w repozytorium.
- Cudzych zdjęć nie dodajemy, tylko źródła w `docs/`.
