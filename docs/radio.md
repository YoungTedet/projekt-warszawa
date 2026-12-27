# Radio i telefon w grze

Telefon otwiera krzyżak w lewo na padzie albo klawisz P. Chowa go przycisk „Schowaj telefon”, klawisz P albo przytrzymane B (kółko) na padzie. Na pulpicie są dwie aplikacje: Radio i Aparat.

## Dwie wersje radia

Przełącznik „Skąd grać” w aplikacji Radio:

1. **YouTube** – oficjalny odtwarzacz w ramce, widoczny na ekranie telefonu. Po schowaniu telefonu zostaje samo małe okienko z filmem, a w aparacie radio staje, bo zasady YouTube nie pozwalają grać w tle ani zasłaniać filmu.
2. **Moje pliki** – gracz wskazuje własny folder, najlepiej z podfolderami `OldOnce` i `Radio Classic`. Gra rozpoznaje piosenki po nazwach plików, a pozostałe pokazuje jako „Inne z Twojego folderu”. Pliki nie opuszczają komputera. Ta wersja gra też przy schowanym telefonie.

Gra nie zawiera nagrań piosenek, tekstów ani okładek. W repozytorium są tylko tytuły, wykonawcy, długości i numery filmów. Prowadzący Mikail i Jacek są zmyśleni, a ich głosy pochodzą z ElevenLabs (`glosy/radio`), więc przed upublicznieniem repozytorium trzeba je usunąć razem z resztą `glosy/` (`docs/przed-upublicznieniem.md`). Teksty: `docs/radio-teksty.md`.

W Safari trzeba raz kliknąć w film, bo przeglądarka nie puszcza dźwięku z ramki bez kliknięcia. Telefon prosi o to już podczas pierwszej zapowiedzi, a potem piosenki zmieniają się same. Sam pad nie wystarcza. W Chrome kliknięcie nie jest potrzebne (sprawdzone 27.12.2026).

## Źródła

- YouTube IFrame Player API: https://developers.google.com/youtube/iframe_api_reference
- zasady dla programistów (widoczny odtwarzacz, najmniejszy rozmiar, bez grania w tle): https://developers.google.com/youtube/terms/developer-policies
- błąd 153 i nagłówek `Referer` w ramce: https://til.simonwillison.net/youtube/fixing-153-embed

## Sprawdzone gotowe rozwiązania

| Rozwiązanie | Licencja | Decyzja |
|---|---|---|
| YouTube IFrame API | usługa YouTube | użyte, jedyny dozwolony sposób grania z YouTube |
| react-player, plyr, youtube-player | MIT | niepotrzebne, to nakładki na to samo API, a plyr dodatkowo zakrywa przyciski YouTube |
| browser-fs-access | Apache-2.0 | niepotrzebne, dwa wywołania przeglądarki wystarczają; pomysł z zapasowym polem `webkitdirectory` dla Safari jest ten sam |
| fuse.js | Apache-2.0 | niepotrzebne, dopasowanie po słowach tytułu i wykonawcy jest dokładniejsze przy krótkiej liście |

## Wygląd telefonu

Układ i ruch są wzorowane na współczesnych telefonach (dok, wyspa u góry, aplikacja wyrastająca z ikony), ale rysunki, ikony i tapeta są własne i nie zawierają znaków ani plików Apple. Sprawdzone gotowe rozwiązania: devices.css (sama ramka), Framework7 i Konsta UI (MIT, całe frameworki dla kilku ekranów), okikio/spring-easing (MIT). Żadnego nie dołączyliśmy: ramka to kilka linii CSS, a sprężynę liczy `sprezyna()` w `src/ui/telefon.js` i zapisuje jako [`linear()`](https://developer.chrome.com/docs/css-ui/css-linear-easing-function). Ruszają się tylko `transform`, `opacity` i `clip-path`, a rozmycia tła nie ma, bo kosztowałoby kartę w każdej klatce gry.
Spotify nie wchodzi w grę: [zasady dla programistów](https://developer.spotify.com/policy) zabraniają używania ich muzyki w grach.

## Głośność

Filmu z YouTube nie da się podgłośnić ponad 100%, więc gdy radio gra, cichnie gra: miasto o 9 dB, gwar o 10, ludzie o 5, deska o 3 (`POD_RADIEM` w `src/audio/mixer.js`). Szyna radia ma zapas `GLOSNIEJ` (1,6), dzięki któremu suwaki poniżej 80% mniej ściszają film.
