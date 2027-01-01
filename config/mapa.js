// Miejsca podpisane na mapie w telefonie (src/ui/mapa.js). at = punkt na mapie [x, z], stoi = gdzie i w którą stronę staje gracz [x, z, kierunek, uniesienie].
// typ: m budynek lub zabytek, p plac albo park, k komunikacja, d deska. waga: im większa, tym wcześniej widać podpis przy oddaleniu.
// Miejsca na deskę dochodzą same z src/skate/spots.js. Pilnuje tego `npm run test:mapa`.
export const MIEJSCA = [
  { id: 'palac', name: 'Pałac Kultury i Nauki', typ: 'm', waga: 10, at: [13, 4], stoi: [230, 70, 287, 14], opis: 'Widok z placu Defilad' },
  { id: 'centralny', name: 'Dworzec Centralny', typ: 'k', waga: 9, at: [-192, 331], stoi: [-97, 281, 245, 4], opis: 'Pociągi, hala i przejścia podziemne' },
  { id: 'tarasy', name: 'Złote Tarasy', typ: 'm', waga: 8, at: [-243, 193], stoi: [-114, 228, 285, 10], opis: 'Szklany dach i Skylight' },
  { id: 'patelnia', name: 'Patelnia, metro Centrum', typ: 'k', waga: 9, at: [318, 175], stoi: [333, 201, 330, -4], opis: 'Zagłębiony plac przy wejściu do metra' },
  { id: 'msn', name: 'Muzeum Sztuki Nowoczesnej', typ: 'm', waga: 8, at: [204, -144], stoi: [289, -120, 285, 6], opis: 'Biały gmach przy Marszałkowskiej' },
  { id: 'dmowskiego', name: 'Rondo Dmowskiego', typ: 'p', waga: 8, at: [395, 215], stoi: [352, 262, 305, 10], opis: 'Tramwaje, Rotunda i Novotel' },
  { id: 'onz', name: 'Rondo ONZ', typ: 'p', waga: 8, at: [-497, -187], stoi: [-470, -165, 150, 16], opis: 'Wieżowce Woli' },
  { id: 'swietokrzyska', name: 'Metro Świętokrzyska', typ: 'k', waga: 7, at: [168, -331], stoi: [168, -319, 0, 0], opis: 'Przesiadka między M1 i M2' },
  { id: 'park', name: 'Park Świętokrzyski', typ: 'p', waga: 7, at: [-13, -241], stoi: [-13, -204, 0, 2], opis: 'Alejki i fontanna za Pałacem' },
  { id: 'placcentralny', name: 'Plac Centralny', typ: 'p', waga: 7, at: [134, -35], stoi: [178, -29, 278, 8], opis: 'Nowy plac między Pałacem a Marszałkowską' },
  { id: 'varso', name: 'Varso Tower', typ: 'm', waga: 7, at: [-405, 330], stoi: [-279, 330, 270, 30], opis: 'Najwyższy budynek w Unii Europejskiej' },
  { id: 'wiecha', name: 'Pasaż Wiecha', typ: 'p', waga: 6, at: [387, -80], stoi: [387, -115, 0, 2], opis: 'Deptak na tyłach Domów Centrum' },
  { id: 'domy', name: 'Domy Centrum', typ: 'm', waga: 6, at: [340, -20], stoi: [272, -20, 90, 4], opis: 'Wars, Sawa i Junior' },
  { id: 'relax', name: 'Relax', typ: 'm', waga: 4, at: [342, -148], stoi: [372, -118, 315, 6], opis: 'Dawne kino z lat siedemdziesiątych' },
  { id: 'rotunda', name: 'Rotunda', typ: 'm', waga: 5, at: [433, 149], stoi: [394, 159, 75, 6], opis: 'Tu umawia się pół Warszawy' },
  { id: 'novotel', name: 'Novotel', typ: 'm', waga: 5, at: [484, 271], stoi: [392, 233, 113, 24], opis: 'Dawny hotel Forum' },
  { id: 'pasta', name: 'PAST-a', typ: 'm', waga: 6, at: [17, -502], stoi: [75, -478, 293, 16], opis: 'Wieżowiec z 1908 roku, zdobyty w Powstaniu' },
  { id: 'grzybowski', name: 'Plac Grzybowski', typ: 'p', waga: 6, at: [-179, -474], stoi: [-179, -453, 0, 2], opis: 'Zieleń przy ulicy Próżnej' },
  { id: 'wszystkich', name: 'Kościół Wszystkich Świętych', typ: 'm', waga: 5, at: [-170, -370], stoi: [-214, -446, 150, 14], opis: 'Największy kościół Warszawy' },
  { id: 'nozykow', name: 'Synagoga Nożyków', typ: 'm', waga: 4, at: [-335, -474], stoi: [-302, -441, 315, 6], opis: 'Jedyna czynna przedwojenna synagoga w mieście' },
  { id: 'intercontinental', name: 'InterContinental', typ: 'm', waga: 5, at: [-240, -61], stoi: [-153, -111, 240, 30], opis: 'Wieżowiec z wyciętym narożnikiem' },
  { id: 'kaskada', name: 'Kaskada', typ: 'm', waga: 3, at: [-397, -8], stoi: [-329, -36, 248, 14], opis: 'Schodkowy biurowiec i podwórka Śliskiej' },
  { id: 'wiadukt', name: 'Wiadukt Jana Pawła II', typ: 'k', waga: 4, at: [-300, 395], stoi: [-262, 395, 270, 6], opis: 'Aleja biegnąca nad torami' },
  { id: 'powstancow', name: 'Plac Powstańców Warszawy', typ: 'p', waga: 5, at: [504, -366], stoi: [488, -328, 23, 6], opis: 'Dawny Prudential' },
  { id: 'filharmonia', name: 'Filharmonia Narodowa', typ: 'm', waga: 4, at: [358, -290], stoi: [361, -359, 180, 8], opis: 'Tu odbywa się Konkurs Chopinowski' },
  { id: 'rogow', name: 'Plac Pięciu Rogów', typ: 'p', waga: 7, at: [632, -66], stoi: [622, -94, 155, 2], opis: 'Deptak z drzewami i jajem „Pisklę”' },
  { id: 'wedel', name: 'Kamienica Wedla', typ: 'm', waga: 4, at: [612, -169], stoi: [590, -150, 55, 12], opis: 'Pijalnia czekolady przy Szpitalnej' },
  { id: 'szlenkier', name: 'Pałac Szlenkierów', typ: 'm', waga: 4, at: [292, -604], stoi: [262, -588, 65, 6], opis: 'Ambasada Włoch przy placu Dąbrowskiego' },
  { id: 'krongold', name: 'Kamienica Krongolda', typ: 'm', waga: 4, at: [-772, 322], stoi: [-804, 284, 140, 12], opis: 'Odnowiony narożnik Złotej i Żelaznej' },
  { id: 'lindleya', name: 'Kościół przy Lindleya', typ: 'm', waga: 4, at: [-604, 738], stoi: [-640, 728, 110, 14], opis: 'Ceglany kościół Dzieciątka Jezus' },
  { id: 'lessi', name: 'Kebab Lessi', typ: 'm', waga: 3, at: [118, 284], stoi: [114, 295, 23, 0], opis: 'Legenda nocnych powrotów' },
];
// Drugi kawałek mapy: okolice Zamku (config/zamek.js). Współrzędne w jego układzie, z początkiem przy Kolumnie Zygmunta.
export const ZAMKOWE = [
  { id: 'zamek', name: 'Zamek Królewski', typ: 'm', waga: 10, at: [85, -54], stoi: [-10, 22, 25, 8], opis: 'Dawna siedziba królów' },
  { id: 'placzamkowy', name: 'Plac Zamkowy', typ: 'p', waga: 9, at: [14, -30], stoi: [14, -12, 20, 4], opis: 'Brama na Stare Miasto' },
  { id: 'zygmunt', name: 'Kolumna Zygmunta', typ: 'm', waga: 8, at: [0, 0], stoi: [-9, 14, 33, 22], opis: 'Najstarszy świecki pomnik w Warszawie' },
  { id: 'syrenka', name: 'Rynek z Syrenką', typ: 'p', waga: 9, at: [-82, -282], stoi: [-92, -272, 45, 4], opis: 'Kolorowe kamienice i ogródki kawiarni' },
  { id: 'schodki', name: 'Kamienne Schodki', typ: 'p', waga: 8, at: [-75, -364], stoi: [-30, -431, 217, 8], opis: 'Schody z Rynku w stronę Wisły' },
  { id: 'barbakan', name: 'Barbakan', typ: 'm', waga: 7, at: [-218, -371], stoi: [-214, -332, 60, 6], opis: 'Ceglane mury obronne' },
  { id: 'katedra', name: 'Archikatedra św. Jana', typ: 'm', waga: 6, at: [8, -180], stoi: [-17, -150, 25, 14], opis: 'Świętojańska, w pół drogi na Rynek' },
];
// Gdzie leży początek układu okolic Zamku w układzie centrum (metry), policzone z obu `origin`.
export const DO_ZAMKU = [503, -1720];
// Oba kawałki mapy: nazwa na przełączniku i duży podpis.
// Ujęcie z góry, w którym zdjęcie z public/przelot przechodzi w żywy obraz (układ danego kawałka). Po zmianie zrób zdjęcia od nowa: scripts/przelot-zdjecia.mjs.
export const KADR = { centrum: { x: 60, z: -20, d: 760, el: 1.02 }, zamek: { x: 10, z: -120, d: 560, el: 1.02 } };
export const KRAJE = { centrum: 'Centrum', zamek: 'Stare Miasto' };
