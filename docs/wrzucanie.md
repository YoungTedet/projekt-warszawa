# Gra pod linkiem

Gra jest zbiorem plików statycznych i nie potrzebuje serwera. Cloudflare Workers po każdej zmianie na `main` sam uruchamia `npm run build` i publikuje folder `dist` (`npx wrangler deploy`, ustawienia w `wrangler.jsonc`). Repozytorium zostaje prywatne, publiczna jest tylko zbudowana gra.

- Limity darmowego planu, sprawdzone 1 stycznia 2027: 20 000 plików, 25 MiB na plik, 3000 minut budowania na miesiąc, ruch do plików bez opłat. Gra miała wtedy ok. 7400 plików i 392 MB, największy plik 13 MB.
- Wszystko z `public/` i nagrania z `glosy/` są po wrzuceniu dostępne dla każdego. Nie wkładaj tam surowych paczek, prywatnych zdjęć ani kluczy.
- Autorów pokazuje `/autorzy.html` (link w rogu ekranu), składany z `docs/` przez `scripts/autorzy.mjs`. Nowy dokument ze źródłami dopisz tam do `DOCS`.
- Artefakt Claude odpada: blokuje film z YouTube w radiu i pobieranie plików, a adres nie przenosi `?obszar=zamek`, którego używa podróż na Stare Miasto.
- Adres gry: https://projekt-warszawa.tadek-paprocki.workers.dev. Ustawienia w panelu (Settings, Build): „Build command” `npm run build`, „Deploy command” `npx wrangler deploy`. Gdy drugie pole jest złe, build kończy się sukcesem, ale pod adresem zostaje stara wersja albo szablon „Hello world”.
