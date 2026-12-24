# Dźwięk

Wszystko jest syntezowane w przeglądarce, bez plików. Dźwięk rusza po pierwszym kliknięciu lub klawiszu.

## Droga sygnału

źródła → szyna (`deska`, `miasto`, `ludzie`) → głośność całości i klawisz M → kompresor → krzywa ograniczająca (najwyżej 0,95) → głośniki

- `src/audio.js`: klasa `Sound`, dźwięki miasta, ludzi i kroków, wywołanie raz na klatkę (`world`).
- `src/audio/mixer.js`: szyny, suwaki w Ustawieniach, zapis `warszawa3d.dzwiek` w przeglądarce. Wartość spoza 0–1 wraca do 100%.
- `src/audio/recipes.js`: przepisy bez WebAudio. `HITS` to uderzenia w 4–8 wariantach, `LOOPS` to pętle.
- `src/audio/bank.js`: gotowe bufory, losowanie wariantu (nigdy dwa razy z rzędu ten sam), najwyżej 32 krótkie dźwięki naraz.
- `src/audio/board.js`: zdarzenia i stan deski zamienione na dźwięki.
- `src/audio/files.js`: spis nagrań; na razie pusty.

## Deska

- Pętla toczenia opisuje nawierzchnię przy 5 m/s. Tempo odtwarzania idzie za prędkością, więc ton rośnie sam.
- Osiem pętli toczenia: asfalt, beton, granit, płyty (także chodnik), kostka, drewno, trawa, szyna. „Granit” to posadzka pod ziemią, schody i podesty. Place mają kostkę.
- Fugi płyt, betonu, granitu i szyn to osobne stuki przedniej i tylnej osi. Kostka i deski mają je w pętli.
- Lądowanie: siła wynika z prędkości spadania od najwyższego punktu lotu.
- Ślizg: osobno osie i blat, osobno metal i kamień. Wejście na metal dzwoni ok. sekundy.

## Nagrania

W `files.js` wpisz `nazwa: { list: ['plik.m4a'], gain, v }`, a pliki włóż do `public/snd/`. Wczytują się 1,5 s po starcie dźwięku. Brak pliku lub błąd odczytu zostawia syntezę. Każde nagranie musi mieć tu wpis: nazwa, autor, adres, licencja, data, użycie. Na razie nie ma żadnych.

BigSoundBank (CC0) prosi, żeby programy i asystenci AI nie pobierali plików audio, więc pliki stamtąd pobiera człowiek.

## Sprawdzanie

- `node scripts/audio-test.mjs`: przepisy, suwaki, stany deski, 5 minut jazdy bez narastania źródeł.
- `node scripts/audio-test.mjs --chrome PORT`: poziomy, widmo, przesterowanie i trzaski w prawdziwym WebAudio. Potrzebuje serwera deweloperskiego i Chrome sterowanego przez HTTP (`/js`).
- Liczby nie zastąpią odsłuchu: po zmianie brzmienia trzeba posłuchać.
