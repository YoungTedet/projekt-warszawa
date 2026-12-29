# Dźwięk

Dźwięki miasta i większość dźwięków deski to wolne nagrania z `public/snd` (spis: `dzwieki-zrodla.md`), reszta jest syntezowana w przeglądarce. Dźwięk rusza po pierwszym kliknięciu lub klawiszu.

## Droga sygnału

źródła → szyna (`deska`, `miasto`, `ludzie`, `glosy`) → głośność całości i klawisz M → kompresor → krzywa ograniczająca (najwyżej 0,95) → głośniki

- `src/audio.js`: klasa `Sound`, dźwięki miasta, ludzi i kroków, wywołanie raz na klatkę (`world`).
- `src/audio/mixer.js`: szyny, suwaki w Ustawieniach, zapis `warszawa3d.dzwiek` w przeglądarce. Wartość spoza 0–1 wraca do 100%.
- `src/audio/recipes.js`: przepisy bez WebAudio. `HITS` to uderzenia w 4–8 wariantach, `LOOPS` to pętle.
- `src/audio/bank.js`: gotowe bufory, losowanie wariantu (nigdy dwa razy z rzędu ten sam), najwyżej 44 krótkie dźwięki naraz.
- `src/audio/board.js`: zdarzenia i stan deski zamienione na dźwięki.
- `src/audio/files.js`: spis nagrań, tworzy go `scripts/nagrania.py`.

## Deska

- Z nagrań: wybicie, lądowanie, złapanie stopami, klekot, głuche uderzenie, upadek, szurnięcie przy odpychaniu, otarcie o przechodnia (`brush`) oraz toczenie po asfalcie, betonie i granicie. Prędkość nagranych przejazdów jest nieznana, 5 m/s to szacunek.
- Z syntezy: ślizgi, krawędzie, fugi, poślizg i toczenie po drewnie, trawie i szynie.
- Szurnięcie trwa tyle, ile stopa pcha (`contactOf` w `src/skate/ruch.js`); zdarzenie `push` przychodzi w chwili dotknięcia ziemi.

- Pętla toczenia opisuje nawierzchnię przy 5 m/s. Tempo odtwarzania idzie za prędkością, więc ton rośnie sam.
- Sześć pętli toczenia: asfalt (także kostka, płyty i chodnik), beton, granit, drewno, trawa, szyna. „Granit” to posadzka pod ziemią, schody i podesty. Asfalt nie ma zapasowej syntezy, więc do wczytania nagrania kółka milczą.
- Głośność i jasność toczenia rosną aż do 14 m/s (`pace` w `board.js`). Od ok. 5 m/s dochodzi wiatr w uszach, także w locie.
- Fugi betonu, granitu i szyn to osobne stuki przedniej i tylnej osi. Powyżej 11 na sekundę gra tylko część, żeby nie terkotały. Deski mają je w pętli, a kostka, płyty i chodnik nie mają ich wcale.
- Lądowanie: siła wynika z prędkości spadania od najwyższego punktu lotu.
- Ślizg: osobno osie i blat, osobno metal i kamień. Wejście na metal dzwoni ok. sekundy.

## Kroki gracza

- Kroki gracza (`krok:*`, `bieg:*`), wybicie i lądowanie są z nagrań. Bieg po kostce, granicie i metalu używa nagrań chodu. Trawa to nagrana ziemia. Oddech i szelest ubrania są syntezowane.
- Nagrania kroków zaczynają się zapowiedzią lektora: `clean()` w `scripts/nagrania.py` omija sekundy z listy `skip`, a `DROP` wyrzuca wycinki, w których wykrywacz mowy dał ponad 0,35.
- `even()` wyrównuje głośność kroków jednej nawierzchni; wartości `gain` w `MORE` zrównują je z dawną syntezą.
- Klakson na gracza działa na tym samym poziomie, na którym hamują auta (`sim.level` w `traffic.js`), więc auto z wiaduktu nie trąbi na kogoś pod nim.

## Skaterzy, rowery i ogródki

- `src/audio/skaterzy.js` (`Ekipa`): deski innych skaterów z tych samych nagrań co deska gracza, ciszej (`CISZEJ`) i do 26 m (`ZASIEG`). Zdarzenia wynikają ze stanu klatki przejazdu; ślizg poznaje po tym, że deska w „locie” trzyma stałą wysokość. Kółka i ślizg mają dwaj najbliżsi.
- Szum opon (`Street.rolling`) mają dwa najbliższe jadące rowery lub hulajnogi. Hulajnoga używa nagrania roweru w szybszym tempie. Silnika nie słychać, bo nie ma wolnego nagrania.
- Naczynia i przesuwane krzesła odzywają się rzadko, tylko przy stolikach ogródków (`PROP.CAFE`) i przy obsłudze budek.
- Poziomy zmierzone w grze, dB(A): ulica −37 do −39, kroki w chodzie ok. −36, rozmowa z bliska do −30. Wróble i kroki w biegu były za głośne i są ściszone.

## Metro i Dworzec

- `src/audio/tory.js` (`Rails`): nagrane pętle pociągów. Prędkość zmienia głośność, wysokość i jasność jazdy. Gdy nagrania nie ma, `ready()` zwraca `false` i gra synteza.
- Metro (`metro()` w `src/audio.js`): jazda, postój, hala ze schodami, drzwi, winda i rozruch, który gra raz na odjazd (`leave()`). Dworzec (`src/audio/station.js`): jazda, hamulce i drzwi.
- Fragmenty z prawdziwych stacji nie mogą zawierać komunikatów ani zrozumiałych rozmów. Po zmianie wycinka sprawdź go lokalną transkrypcją.

## Nagrania

W `files.js` wpisz `nazwa: { list: ['plik.m4a'], gain, v }`, a pliki włóż do `public/snd/`. Wczytują się 1,5 s po starcie dźwięku. Brak pliku lub błąd odczytu zostawia syntezę. Każde nagranie musi mieć tu wpis: nazwa, autor, adres, licencja, data, użycie. Dla plików z `nagrania.py` robi to `nagrania-spis.py`.

Nagrań z BigSoundBank nie używamy: serwis prosi, żeby programy i asystenci AI nie pobierali stamtąd audio.

### Miasto z nagrań

`src/audio/files.js` powstaje ze `scripts/nagrania.py`: skrypt wycina fragmenty wolnych nagrań z `robocze/dzwiek/nagrania` (poza gitem) i zapisuje je w `public/snd`. Potem `scripts/nagrania-spis.py` odświeża `docs/dzwieki-zrodla.md`, `public/snd/autorzy.txt` i stronę do odsłuchu `robocze/dzwiek/miasto.html`. Dźwięk bez wpisu w `scripts/nagrania-zrodla.json` zatrzymuje skrypt.

`src/audio/miasto.js` wiąże nagrania z obiektami z gry. `Vehicles`: do 3 tramwajów (słychać je z 230 m) i 7 aut (95 m), z Dopplerem; stukot przy zmianie odcinka toru, dzwonek przy odjeździe i przed osobą na torach. `Walkers`: krok pada wtedy, gdy faza chodu mija 0 lub 0,5; gra 6 najbliższych osób. Zasięgi i głośności są w `HEAR`. Klaksony, syrena i dzwonki rowerów: `Street.horns()`.

Gwar (`src/audio/gwar.js`) ma 14 wersji na zmianę, własny suwak i cichnie, gdy ktoś mówi obok. Pliki `glosy/gwar.*` są w prywatnym repozytorium; bez nich gra działa bez gwaru.

## Dźwięki wygenerowane modelem

Stan: próba do odsłuchu. W grze i w repozytorium nie ma żadnego takiego pliku. Gdy jakiś trafi do gry, dopisz tu jego nazwę, opis, ziarno i datę.

- Dźwięki z tej grupy wygenerował model, nie są nagraniami ani dziełem człowieka. Tak trzeba je opisywać.
- Model: Stable Audio 3 Small SFX (Stability AI), wersja MLX z `huggingface.co/stabilityai/stable-audio-3-optimized`, wagi `30cb2644da54bfa63275d1bc7f1fa67fc718680f`. Kod: `github.com/Stability-AI/stable-audio-3`, `4007b6f2987bcb760626c2b4ae3e3541753984e9` (MIT).
- Licencja modelu: [Stability AI Community License](https://stability.ai/community-license-agreement) z 5.07.2024. Między użytkownikiem a Stability AI wyniki należą do użytkownika, w zakresie dopuszczonym przez prawo. Licencja jest darmowa poniżej 1 mln USD rocznego przychodu.
- **Przed użyciem komercyjnym trzeba się zarejestrować w Stability AI.**
- **Wynikami nie wolno trenować ani ulepszać modeli bazowych generatywnej AI.** To ograniczenie z licencji modelu; kto udostępnia pliki dalej, powinien o nim napisać.
- Koder tekstu to T5Gemma, więc obowiązują też [Gemma Terms of Use](https://ai.google.dev/gemma/terms) z 1.04.2024. Google nie rości sobie praw do wyników.
- Wag i kodu modelu nie wkładamy do repozytorium: ich rozpowszechnianie ma dodatkowe warunki (kopia licencji, plik Notice, „Powered by Stability AI”).

## Rozmowy i gwar

- Ambienty z miejsc (`Street.tla()` i `truck()` w `street.js`): ogródki do 48 m (jeden z dwóch zapisów na ogródek), tłum od 8 osób w promieniu 38 m, duże skrzyżowanie według liczby świateł do 80 m, skatepark przy Zagrodzie do 100 m, śmieciarka co 4–10 minut w dzień. Pętle z rozmowami robi `crowd()` w `scripts/nagrania.py`: trzy warstwy z różnych chwil i filtr dolnoprzepustowy, żeby nie dało się rozróżnić obcych słów.
- `mixer.talk` (0–1) ścisza szynę „miasto” o najwyżej 4 dB, gdy ktoś mówi blisko gracza.
- Sztucznego gwaru nie ma: syntetyczne głosy brzmiały źle i nie wracają. Gwar powstaje z nagranych rozmów pociętych na kawałki, z których nie da się odczytać zdań.
- `src/audio/gwar.js` liczy głośność gwaru z liczby ludzi w pobliżu. Nie jest podłączony, dopóki nie wybierzemy wariantów.

## Sprawdzanie

- `node scripts/audio-test.mjs`: przepisy, suwaki, stany deski, 5 minut jazdy bez narastania źródeł.
- `node scripts/audio-test.mjs --chrome PORT`: poziomy, widmo, przesterowanie i trzaski w prawdziwym WebAudio. Potrzebuje serwera deweloperskiego i Chrome sterowanego przez HTTP (`/js`).
- Liczby nie zastąpią odsłuchu: po zmianie brzmienia trzeba posłuchać.

## Grające krawędzie

`src/audio/grajace.js`: krawędź spotu z trzecim polem linii (`[a, b, 'klawisze']` albo `[a, b, 'dzwon']`) gra pod ślizgiem. Klawisze stroją do pentatoniki i rosną od `a` (basy) do `b`, dzwon bije raz na końcu `b`. Oba dźwięki są syntezowane w `src/audio/recipes.js` (`klawisz`, `dzwon`). Sprawdza `npm run test:grajace`.

Nagrania wyścigu na hulajnogach mają osobny spis źródeł: [dzwieki-wyscig.md](dzwieki-wyscig.md).
