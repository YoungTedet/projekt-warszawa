# Warszawa 3D · obsada do 15 000 trójkątów

Wersja do integracji obejmuje moduł ES, szkielety, ubrania, mapy i profile 238 postaci. Sposób podłączenia opisuje [Garderoba-15.md](Garderoba-15.md), a zadanie dla osoby integrującej [Dla-Claude-15.md](Dla-Claude-15.md). Biblioteka nie została jeszcze podłączona do gry.

## Włączenie w grze

```js
const cast = createCityCast({ baseURL, residents, triangleBudget: 15000 })
const actor = await cast.create('M098', { detail: 0 })
scene.add(actor.root)
console.log(actor.diagnostics.budget.triangles)
// In the animation loop, call actor.sample(seconds, 'walk').
// At despawn, detach actor.root and call actor.dispose().
// Call cast.dispose() once after releasing the entire cast.
```

- Pominięcie limitu w konfiguracji obsady zachowuje geometrię wybranego poziomu. W pojedynczym wywołaniu `cast.create` można zastąpić limit lub wyłączyć go przez `triangleBudget: null`. Najmniejszy akceptowany limit to 15 000. Dla tańszych modeli wybierz `detail: 1`, `2` albo `3`.
- Po dopasowaniu warstw biblioteka dzieli budżet między części postaci, pilnuje granicy ust, wag kości i mimiki. Włosy mają osobne reguły redukcji. Zmiana stroju przez `cast.closet` przywraca geometrię wyjściową i ponownie oblicza budżet. Nie zmieniaj bezpośrednio widoczności ukrytych części.
- Licznik obejmuje geometrię w `actor.rig`, w tym rezerwę na pojawiające się w ruchu elementy i rower. Rzeczywista liczba widocznych trójkątów może być mniejsza. Rekwizyty poza tym węzłem, np. osobne torby, trzeba mierzyć dodatkowo.
- Czas tworzenia i przebierania obejmuje redukcję na CPU. U aktora pozostaje geometria potrzebna do kolejnej przymiarki. Gry nie należy uruchamiać ze wszystkimi 238 aktorami jednocześnie. Zaplanuj wczytywanie na żądanie, ponowne użycie zasobów i pomiar czasu klatek w mieście.
- Limit dotyczy rysowania po złożeniu postaci. W archiwum pozostają wspólne zasoby wejściowe do przebierania. Pominięto osobny katalog kreatora `web/wardrobe`. Ręcznie zoptymalizowany plik `glb/Lucja-15000.glb` jest dodatkową próbką obok archiwum. Nie dodawaj go jako drugiej Łucji.

## Wyniki kontroli

Sprawdzono moduł `web/warszawa.js` dla wszystkich 238 postaci w podstawowych strojach na każdym z czterech poziomów. W tabeli dla każdej osoby uwzględniono największą widoczną liczbę trójkątów w sprawdzonych klatkach. Średnie zaokrąglono. Test objął pozę, chód oraz bieg lub jazdę rowerem. Dla A03, B09, M001 i M098 sprawdzono też zmianę oraz przywrócenie stroju.

| Poziom | Minimum | Średnia | Maksimum | Olga M098 |
| --- | ---: | ---: | ---: | ---: |
| 0 · wysoki | 14 717 | 14 966 | 14 999 | 14 980 |
| 1 · niski | 6 297 | 11 269 | 14 999 | 11 215 |
| 2 · bardzo niski | 3 050 | 5 477 | 12 547 | 5 302 |
| 3 · minimalny | 1 602 | 2 976 | 10 918 | 2 796 |

W 952 wariantach nie wykryto błędów testu. Po zwolnieniu aktorów i zamknięciu obsady liczniki garderoby spadły do zera. Kontrola styku ust i twarzy na siedmiu modelach zachowała wszystkie 510 połączeń w pozie bazowej. W próbkach mimiki redukcja nie zwiększyła zmierzonej szczeliny. W oryginale A03 przy uśmiechu pozostaje lokalne odchylenie do 0,96 mm.

### Olga M098

Wśród 200 zapisów mieszkańców zmieniono tylko parametry brzucha i talii Olgi. W wykroju kurtki C02 nad lekką warstwą zmniejszono nadmiar materiału pod biustem i z tyłu. Na niższych poziomach poprawiono dopasowanie kieszeni do zapiętej kurtki oraz zakrywanie spodniej warstwy.

W pozie przy 1,75 s test przecina siatkę co 2 cm. Porównuje najbardziej wysunięte punkty z przodu kurtki w okolicach brzucha (98–114 cm od podłoża) i biustu (116–130 cm). Różnice wyniosły kolejno 42,9 / 43,6 / 42,5 / 43,4 mm. Szerokość talii w osobnym teście wyniosła 285 / 285 / 276 / 285 mm. W folderze źródłowym porównaj `kadry/Olga-M098-przed-po.png` z widokiem [Olgi w profilu](http://127.0.0.1:48466/?id=M098&angle=88&view=torso&zoom=.86).

### Granice testów

Kontrola geometrii nie obejmuje oceny każdego stroju w każdej klatce. Przy dużym zbliżeniu na minimalnym poziomie widać uproszczenia mankietów, szwów i kieszeni. U M073 na styku spodni z kurtką i u M023 na plecach podczas biegu nadal trzeba sprawdzić przenikanie warstw. Próbkowanie przodu i tyłu tułowia w pozie, chodzie i biegu nie wykryło wystającej skóry u M098. W jednym wariancie M036 wykryto około 1 mm². Wydajność, rozmiar wydania gry i przejścia między odległościami wymagają osobnego pomiaru po integracji.

## Powtórzenie w katalogu źródłowym Silnik

1. Po instalacji zależności wykonaj `npm run build` i `npm run test:budzet`. Test zapisuje raporty JSON w `tmp/city-budget-bundle-lod*.json`. Sam test profilu uruchamia `npm run test:profil`.
2. Uruchom `npm run test:obsada` oraz `node src/test-closet.mjs`.
3. Polecenie `npm run porownanie` buduje lokalny podgląd i udostępnia go na porcie 48466. Jeśli już działa, wystarczy otworzyć link. Lewa strona pokazuje aktualny model w wybranym detalu, prawa ten sam model z limitem. Widok sprzed zmiany kroju jest na planszy PNG.
4. Polecenie `python3 -B src/pack-city15.py --check` sprawdza pliki biblioteki i odwołania do zasobów. Bez opcji skrypt tworzy archiwum i sprawdza sumy CRC. Istniejące wydanie jest chronione przed nadpisaniem.

Wykorzystano Three.js do animacji szkieletowej i podglądu, meshoptimizer do redukcji oraz kompresji geometrii i zasoby MakeHuman jako bazę sylwetek. Dołączono licencje MIT dla Three.js i meshoptimizer oraz informację CC0 dla zasobów MakeHuman.
