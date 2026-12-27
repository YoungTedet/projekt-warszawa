# Przymiarka 15 · obsada Warszawy 3D

Paczka do integracji to `Przymiarka-15.zip`. Zawiera bibliotekę i zasoby 238 osób. Źródła i testy znajdziesz obok archiwum w katalogu `src/`. Sposób działania limitu opisuje [Budzet-15.md](Budzet-15.md). Dołącz tylko jeden komplet zasobów. Działająca gra wymaga jeszcze podłączenia biblioteki, animacji i systemu tłumu. Zakres prac opisuje [Dla-Claude-15.md](Dla-Claude-15.md).

## Kogo wczytać

- **200 mieszkańców** ma ID M001–M200. Plik `web/closet/residents.json` utrwala twarze, sylwetki, włosy i konkretne ubrania po przeglądzie. Każdy ma swój zestaw parametrów i strój. W tej grupie jest 20 seniorów, 9 stylów i 180 osób z jasnej palety karnacji. Imiona mogą się powtarzać.
- **38 indywidualnych projektów** obejmuje Łucję A03, Radka D16, Władkę H02 i [35 osób z katalogu designs](Przymiarka-15.md). Pięć osób z rowerami to Pola D09, Ala D10, Rysiek D14, Kaj D15 i Witek B07. Nie dokładaj roweru drugi raz.
- `cast.people` zawiera wszystkie 238 wpisów z polami `id`, `name`, `generated`, `bike` i `style`. Zapamiętuj ID aktora i oddzielnie zmiany stroju. Domyślne `generateResidents(200)` w tej wersji odtwarza dane JSON deterministycznie. W grze zachowaj JSON z wydania, by późniejsza zmiana algorytmu nie zmieniła istniejących ludzi.

## Podłączenie

Zaimportuj `web/warszawa.js` jako moduł ES w projekcie z bundlerem i wspólną zależnością `three@0.188.0`. Udostępnij zawartość `web/rigs/` i `web/closet/` odpowiednio pod `/modele/rigs/` i `/modele/closet/`. Zachowaj nazwy plików i względne ścieżki do WebP z GLB. Loader z dekoderem Meshopt jest skonfigurowany w bibliotece. Podgląd wymaga WebGL 2.

```js
import {createCityCast} from './web/warszawa.js'

const baseURL = '/modele/'
const response = await fetch(baseURL + 'closet/residents.json')
if (!response.ok) throw Error('Brak listy mieszkańców')
const residents = await response.json()
const cast = createCityCast({baseURL, residents, triangleBudget: 15000})
const olga = await cast.create('M098', {detail: 0})
scene.add(olga.root)

// Wywołuj w pętli gry. t oznacza sekundy.
function update(t) {
  olga.sample(t, 'walk')
}

// Wywołuj przy zmianie stroju, poza pętlą klatek.
async function changeClothes() {
  await cast.closet.dress(olga, {
    top: 'A01-top',
    outer: {id: 'B09-shirt', closed: [1], size: 0.5, color: '#3d8074'},
    bottom: 'D16-bottom',
    shoes: 'B04-shoes'
  })
}
async function restoreClothes() {
  await cast.closet.dress(olga, {})
}

function removeOlga() {
  olga.root.removeFromParent()
  olga.dispose()
}
// Po zwolnieniu wszystkich aktorów, przy zamykaniu świata, użyj cast.dispose().
```

Dla Łucji użyj tej samej metody `await cast.create('A03', {detail: 1})`. Tworzenie katalogu nie wczytuje GLB. Tworzenie konkretnej osoby jest asynchroniczne. Metoda przyjmuje również `signal` z AbortController, `changes` z poprawkami do stroju i `layers` z ustawieniami projektu. Obsłuż anulowanie i nieaktualne odpowiedzi.

## Szafa

W `web/closet/catalog.json` są 249 elementów w 17 kategoriach. Z projektów wyodrębniono 235 ubrań i dodatków. Pozostałe 14 to bazowe fasony kreatora. Pięć fasonów torebek ma dodatkowe sterowanie w zakładce **Detale i torba**. Zasoby garderoby obejmują 989 GLB elementów na dostępnych poziomach detalu, 76 baz ciała w bieliźnie i 396 współdzielonych map WebP. Część detali korzysta z ostatniego dostępnego poziomu. Wczytuj przez bibliotekę.

- `wardrobeItems` zawiera katalog, `wardrobeSlots` nazwy kategorii. `wardrobePlan(actor, changes)` zwraca m.in. komplet `full`, automatycznie zdjęte elementy `removed` i dopasowanie warstw `fit`. Przy generowaniu zestawów sprawdzaj `fit.compatible`. Ręczne łączenie nietypowych krojów jest dostępne.
- `dress` przyjmuje komplet zmian względem bazowego stroju. Brak klucza przywraca domyślną pozycję, `null` ją zdejmuje. Do zmiany jednej kategorii użyj `await cast.closet.setPiece(actor, 'outer', null)`. Odczyt zmian to `cast.closet.current(actor)`. Zapisz je przed zmianą detalu i przekaż jako `changes`.
- `size` od −1 do 1 odpowiada XS–XL, 0 to M. Kolor zapisz w postaci `#RRGGBB`. Dla koszuli `closed: []` oznacza rozpięcie, `[1]` zapięcie tylko najwyższego guzika, `[1,2,3,4,5,6]` pełne zapięcie. Suwak zamyka się od dołu.
- Dopasowanie uwzględnia szerokości tułowia, położenie stawów, luz wykroju i grubość warstw. Przysłonięte powierzchnie są maskowane przy przebieraniu. Podczas ruchu ubrania korzystają ze szkieletu. Na dwóch najniższych poziomach dodatkowo cofane są boki spodniej warstwy pod kurtką. Skrajne pozy i ręcznie dobrane warstwy mogą wciąż powodować miejscowe przenikanie.

## Ruch i wydajność

1. Biblioteka ma 69 kości, pion +Y i przód +Z. Dotychczasowy szkielet tłumu ma 16 kości i przód +X. Przelicz osie na rodzicu i dopasuj animacje według nazw i pozy spoczynkowej. Sprawdź obie ścieżki rysowania, w tym `src/people/crowd.js`, `postacie.js`, `human.js` i `rig.js` w grze.
2. Do testów są `pose`, `walk`, `run` i `cycle` dla rowerzystów. Trasę i obrót prowadzi gra. Zachowaj zachowania, gesty, przedmioty oraz kontakt z podłożem. Pozostałe animacje gry wymagają osobnego dopasowania.
3. Poziomy 0, 1, 2 i 3 to kolejno wysoki, niski, bardzo niski i minimalny. Przy przełączaniu zbuduj nowego aktora w tle, ustaw tę samą fazę ruchu i zmiany stroju, zamień go w jednej klatce i zwolnij poprzedniego. Dla dalekiego tłumu zachowaj grupowanie rysowania. Nie twórz całej obsady jednocześnie.
4. Siatki dopasowane do konkretnej sylwetki i barwione materiały należą do aktora. Pamięć podręczna współdzieli zasoby wejściowe. Zmierz osobno rozmiar wydania, transfer na starcie, liczbę wywołań rysowania, pamięć i czas klatki w mieście.

## Powtarzanie kontroli

W folderze źródłowym Silnik po instalacji zależności uruchom `npm run build`, `npm run test:obsada`, `npm run test:mieszkancy`, `npm run test:szafa` i `npm run test:projekty`. Test obsady mierzy też szerokość talii u Ewy i Olgi oraz linię ramion trzech Monik na czterech poziomach szczegółowości. Do sprawdzania map przydaje się zainstalowane lokalnie `dwebp`. Kontrole geometrii bez tekstur nie wystarczą do oceny wyglądu. Porównaj z Przymiarką uruchomioną przez `python3 -B src/serve.py`.

Obejrzyj szczególnie [Ewę M150](http://127.0.0.1:47924/projekty.html?postac=M150&detal=0), [Olgę M098](http://127.0.0.1:47924/projekty.html?postac=M098&detal=0) oraz Moniki M023, M111 i M199. Przy biegu z tyłu na minimalnym detalu spod koszuli M023 widać fragment bluzki. Sprawdź też B09 przy zmianie warstw. Testy samej biblioteki i podglądu nie potwierdzają działania w mieście.

## Zależności i pochodzenie

Three.js (MIT) obsługuje wspólny szkielet, odczyt GLB i renderowanie. Meshoptimizer (MIT) kompresuje geometrię. Bazy MakeHuman są udostępnione na CC0. Zachowaj załączone pliki LICENCJA. Podczas przygotowania map użyto narzędzia cwebp z libwebp. Do gry trafiają gotowe tekstury WebP.

