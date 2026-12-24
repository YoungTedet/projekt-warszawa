// Spis pól atlasu public/img/grafiki-y.webp i grafiki-c.webp (obrazy z AI, opis i polecenia w docs/grafiki.md). Bez three.js, bo czytają go też testy.
// Pole: [x, y, szerokość, wysokość] w pikselach od lewego górnego rogu.
// PLAKATY 2:3 (słupy, wiaty, podziemia), BRANZE 2:3 (witryny), WIELKIE 1:1 (fasady), SZEROKIE 2,1:1 (tablice), BANERY 2:5 (Pałac),
// SCIANY: rocznik i kaczka (ściany szczytowe), bociany (mural 1:4).
export const ATLAS = { w: 4096, h: 6656 };
export const PLAKATY = ['metro', 'kran', 'syreny', 'cegla', 'slon', 'marmury', 'palac', 'neon', 'marszalek', 'tram', 'stereo', 'kino', 'palma', 'syrena', 'bazyliszek', 'sodowa', 'mleczny', 'keret', 'kartki', 'henryk', 'rotunda', 'telewizja', 'dworzec', 'szyby', 'schody', 'taras', 'okienko', 'pietro', 'wesele', 'meble', 'gala', 'nocny', 'patrza', 'piwnica', 'krew', 'dzialka', 'karp', 'repertuar', 'szum', 'katar'];
export const BRANZE = ['moda', 'koszula', 'buty', 'szewc', 'optyk', 'kawa', 'chleb', 'pierscionek', 'apteka', 'krem', 'ksiazki', 'telefon', 'spadl', 'kwiaty', 'sport', 'rower', 'podroz', 'wlosy', 'lody', 'wuzetka', 'pyzy', 'fajrant', 'zegar', 'burger', 'pizza', 'warzywa', 'zegarek', 'mieszkanie', 'moda2', 'koszula2', 'buty2', 'optyk2', 'kawa2', 'chleb2', 'krem2', 'kwiaty2', 'wlosy2', 'gazetka', 'zegary', 'zloto', 'bank', 'winyle', 'kebab', 'pierogi', 'menu', 'wi_ccc', 'wi_ojo', 'wi_worbox', 'wi_lukier', 'wi_uniklo', 'wi_manko', 'wi_slon', 'wi_rutyna', 'wi_fullprice', 'wi_adi', 'wi_tkloww', 'wi_bobr', 'wi_popasy', 'wi_ropucha', 'wi_pajton', 'wi_kolacz'];
export const SZEROKIE = ['zielna', 'wieden', 'chmielna', 'sloik', 'korek', 'spij', 'noca', 'sdworzec', 'sszyby', 'opony', 'taxi', 'zwolnij', 'szynka', 'odwilz'];
export const EKRANY = ['ekorek', 'epies', 'einfo', 'eogorki', 'equiz', 'edruzyna', 'eschody', 'etelewizja', 'esofa', 'ebasen', 'eciastko', 'efiolet'];
export const KARTKI = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'z9', 'z11', 'z13', 'z14', 'z15', 'z16'];
export const BANERY = ['sokol', 'piwnicznykot', 'pokoje', 'btaras', 'bzegar', 'lalki'];
export const WIELKIE = ['karton', 'sawa', 'plaza', 'pianino', 'wieje', 'wniesiemy', 'rodzina', 'tydzien', 'obronione', 'sezon', 'wladek', 'pogoda'];
export const SCIANY = ['rocznik', 'kaczka', 'bociany'];
export const DOMOWE = ['dc_ccc', 'dc_worbox', 'dc_uniklo', 'dc_manko', 'dc_rutyna', 'dc_fullprice', 'dc_adi', 'dc_tkloww', 'dc_bobr', 'dc_popasy', 'dc_tkloww2', 'dc_ropucha2', 'dc_ojo'];
export const ZNAKI = ['zn_ccc', 'zn_ojo', 'zn_worbox', 'zn_lukier', 'zn_uniklo', 'zn_manko', 'zn_slon', 'zn_rutyna', 'zn_fullprice', 'zn_adi', 'zn_tkloww', 'zn_bobr', 'zn_popasy', 'zn_ropucha', 'zn_pajton', 'zn_kolacz'];
// Równe siatki pól: shader liczy położenie zdjęcia z numeru.
export const GRID = {
  PLAKATY: { x: 4, y: 4, w: 328, h: 492, dx: 336, dy: 500, cols: 10, n: 40 },
  BRANZE: { x: 4, y: 2004, w: 284, h: 428, dx: 292, dy: 436, cols: 9, n: 61 },
  SZEROKIE: { x: 2632, y: 2004, w: 538, h: 258, dx: 546, dy: 266, cols: 2, n: 14 },
  EKRANY: { x: 4, y: 5056, w: 448, h: 300, dx: 456, dy: 308, cols: 4, n: 12 },
  KARTKI: { x: 4, y: 5980, w: 142, h: 200, dx: 150, dy: 208, cols: 7, n: 14 },
  BANERY: { x: 1054, y: 5980, w: 140, h: 344, dx: 148, dy: 352, cols: 6, n: 6 },
  ZNAKI: { x: 2632, y: 3866, w: 342, h: 86, dx: 350, dy: 94, cols: 4, n: 16 },
};
export const CELLS = {
  metro: [4, 4, 328, 492], kran: [340, 4, 328, 492], syreny: [676, 4, 328, 492], cegla: [1012, 4, 328, 492], slon: [1348, 4, 328, 492], marmury: [1684, 4, 328, 492], palac: [2020, 4, 328, 492], neon: [2356, 4, 328, 492], marszalek: [2692, 4, 328, 492], tram: [3028, 4, 328, 492], stereo: [4, 504, 328, 492], kino: [340, 504, 328, 492], palma: [676, 504, 328, 492], syrena: [1012, 504, 328, 492], bazyliszek: [1348, 504, 328, 492], sodowa: [1684, 504, 328, 492], mleczny: [2020, 504, 328, 492], keret: [2356, 504, 328, 492], kartki: [2692, 504, 328, 492], henryk: [3028, 504, 328, 492], rotunda: [4, 1004, 328, 492], telewizja: [340, 1004, 328, 492], dworzec: [676, 1004, 328, 492], szyby: [1012, 1004, 328, 492], schody: [1348, 1004, 328, 492], taras: [1684, 1004, 328, 492], okienko: [2020, 1004, 328, 492], pietro: [2356, 1004, 328, 492], wesele: [2692, 1004, 328, 492], meble: [3028, 1004, 328, 492], gala: [4, 1504, 328, 492], nocny: [340, 1504, 328, 492], patrza: [676, 1504, 328, 492], piwnica: [1012, 1504, 328, 492], krew: [1348, 1504, 328, 492], dzialka: [1684, 1504, 328, 492], karp: [2020, 1504, 328, 492], repertuar: [2356, 1504, 328, 492], szum: [2692, 1504, 328, 492], katar: [3028, 1504, 328, 492],
  moda: [4, 2004, 284, 428], koszula: [296, 2004, 284, 428], buty: [588, 2004, 284, 428], szewc: [880, 2004, 284, 428], optyk: [1172, 2004, 284, 428], kawa: [1464, 2004, 284, 428], chleb: [1756, 2004, 284, 428], pierscionek: [2048, 2004, 284, 428], apteka: [2340, 2004, 284, 428], krem: [4, 2440, 284, 428], ksiazki: [296, 2440, 284, 428], telefon: [588, 2440, 284, 428], spadl: [880, 2440, 284, 428], kwiaty: [1172, 2440, 284, 428], sport: [1464, 2440, 284, 428], rower: [1756, 2440, 284, 428], podroz: [2048, 2440, 284, 428], wlosy: [2340, 2440, 284, 428], lody: [4, 2876, 284, 428], wuzetka: [296, 2876, 284, 428], pyzy: [588, 2876, 284, 428], fajrant: [880, 2876, 284, 428], zegar: [1172, 2876, 284, 428], burger: [1464, 2876, 284, 428], pizza: [1756, 2876, 284, 428], warzywa: [2048, 2876, 284, 428], zegarek: [2340, 2876, 284, 428], mieszkanie: [4, 3312, 284, 428], moda2: [296, 3312, 284, 428], koszula2: [588, 3312, 284, 428], buty2: [880, 3312, 284, 428], optyk2: [1172, 3312, 284, 428], kawa2: [1464, 3312, 284, 428], chleb2: [1756, 3312, 284, 428], krem2: [2048, 3312, 284, 428], kwiaty2: [2340, 3312, 284, 428], wlosy2: [4, 3748, 284, 428], gazetka: [296, 3748, 284, 428], zegary: [588, 3748, 284, 428], zloto: [880, 3748, 284, 428], bank: [1172, 3748, 284, 428], winyle: [1464, 3748, 284, 428], kebab: [1756, 3748, 284, 428], pierogi: [2048, 3748, 284, 428], menu: [2340, 3748, 284, 428], wi_ccc: [4, 4184, 284, 428], wi_ojo: [296, 4184, 284, 428], wi_worbox: [588, 4184, 284, 428], wi_lukier: [880, 4184, 284, 428], wi_uniklo: [1172, 4184, 284, 428], wi_manko: [1464, 4184, 284, 428], wi_slon: [1756, 4184, 284, 428], wi_rutyna: [2048, 4184, 284, 428], wi_fullprice: [2340, 4184, 284, 428], wi_adi: [4, 4620, 284, 428], wi_tkloww: [296, 4620, 284, 428], wi_bobr: [588, 4620, 284, 428], wi_popasy: [880, 4620, 284, 428], wi_ropucha: [1172, 4620, 284, 428], wi_pajton: [1464, 4620, 284, 428], wi_kolacz: [1756, 4620, 284, 428],
  zielna: [2632, 2004, 538, 258], wieden: [3178, 2004, 538, 258], chmielna: [2632, 2270, 538, 258], sloik: [3178, 2270, 538, 258], korek: [2632, 2536, 538, 258], spij: [3178, 2536, 538, 258], noca: [2632, 2802, 538, 258], sdworzec: [3178, 2802, 538, 258], sszyby: [2632, 3068, 538, 258], opony: [3178, 3068, 538, 258], taxi: [2632, 3334, 538, 258], zwolnij: [3178, 3334, 538, 258], szynka: [2632, 3600, 538, 258], odwilz: [3178, 3600, 538, 258],
  ekorek: [4, 5056, 448, 300], epies: [460, 5056, 448, 300], einfo: [916, 5056, 448, 300], eogorki: [1372, 5056, 448, 300], equiz: [4, 5364, 448, 300], edruzyna: [460, 5364, 448, 300], eschody: [916, 5364, 448, 300], etelewizja: [1372, 5364, 448, 300], esofa: [4, 5672, 448, 300], ebasen: [460, 5672, 448, 300], eciastko: [916, 5672, 448, 300], efiolet: [1372, 5672, 448, 300],
  z1: [4, 5980, 142, 200], z2: [154, 5980, 142, 200], z3: [304, 5980, 142, 200], z4: [454, 5980, 142, 200], z5: [604, 5980, 142, 200], z6: [754, 5980, 142, 200], z7: [904, 5980, 142, 200], z8: [4, 6188, 142, 200], z9: [154, 6188, 142, 200], z11: [304, 6188, 142, 200], z13: [454, 6188, 142, 200], z14: [604, 6188, 142, 200], z15: [754, 6188, 142, 200], z16: [904, 6188, 142, 200],
  sokol: [1054, 5980, 140, 344], piwnicznykot: [1202, 5980, 140, 344], pokoje: [1350, 5980, 140, 344], btaras: [1498, 5980, 140, 344], bzegar: [1646, 5980, 140, 344], lalki: [1794, 5980, 140, 344],
  karton: [2954, 6118, 310, 356], sawa: [3724, 2032, 356, 356], plaza: [3272, 6118, 294, 356], pianino: [3178, 5754, 300, 356], wieje: [3724, 2396, 356, 356], wniesiemy: [3724, 2760, 356, 356], rodzina: [3724, 3124, 356, 356], tydzien: [3724, 3488, 356, 356], obronione: [3572, 4816, 356, 356], sezon: [3572, 5180, 356, 356], wladek: [2954, 5390, 356, 356], pogoda: [2814, 5754, 356, 356],
  rocznik: [3364, 4, 446, 940], kaczka: [3724, 1526, 356, 498], bociany: [3818, 4, 210, 836],
  dc_ccc: [3364, 952, 428, 566], dc_worbox: [1828, 5056, 428, 566], dc_uniklo: [1942, 5630, 428, 566], dc_manko: [2264, 5056, 428, 566], dc_rutyna: [2632, 4242, 428, 566], dc_fullprice: [2378, 5630, 428, 566], dc_adi: [2700, 4816, 428, 566], dc_tkloww: [3068, 4242, 428, 566], dc_bobr: [3504, 4242, 428, 566], dc_popasy: [3136, 4816, 428, 566], dc_tkloww2: [1942, 6204, 498, 440], dc_ropucha2: [2448, 6204, 498, 440], dc_ojo: [3364, 1526, 294, 390],
  zn_ccc: [2632, 3866, 342, 86], zn_ojo: [2982, 3866, 342, 86], zn_worbox: [3332, 3866, 342, 86], zn_lukier: [3682, 3866, 342, 86], zn_uniklo: [2632, 3960, 342, 86], zn_manko: [2982, 3960, 342, 86], zn_slon: [3332, 3960, 342, 86], zn_rutyna: [3682, 3960, 342, 86], zn_fullprice: [2632, 4054, 342, 86], zn_adi: [2982, 4054, 342, 86], zn_tkloww: [3332, 4054, 342, 86], zn_bobr: [3682, 4054, 342, 86], zn_popasy: [2632, 4148, 342, 86], zn_ropucha: [2982, 4148, 342, 86], zn_pajton: [3332, 4148, 342, 86], zn_kolacz: [3682, 4148, 342, 86],
};

// Branża lokalu z jego nazwy: obrazy, spośród których witryna dostaje dwa różne (najlepiej 3–5 kandydatów).
const KINDS = [
  [/Lodziarnia/, ['lody', 'wuzetka', 'kawa2']], [/Pizzeria|Trattoria|Placka/, ['pizza', 'menu', 'fajrant']], [/Kebab|Wrap|Kogut/, ['kebab', 'burger', 'fajrant']], [/Burger|Bułka|Buła|Zapiekanki/, ['burger', 'kebab', 'fajrant']],
  [/^(Bar |Klub|Koktajle|Piwiarnia|Winiarnia)/, ['fajrant', 'pyzy', 'menu']], [/Piekarnia|Pieca|Pączk/, ['chleb', 'chleb2', 'kawa2']], [/Cukiernia/, ['wuzetka', 'lody', 'kawa2']], [/^Kaw|Palarnia|Café|Mała Czarna|Cezar|Kubek/, ['kawa', 'kawa2', 'wuzetka']],
  [/Pierogarnia/, ['pierogi', 'pyzy', 'menu']], [/Bistro|Kuchnia|Restauracja|Jadłodajnia|Oberża|Ramen/, ['pyzy', 'menu', 'pierogi', 'fajrant']], [/Butik|Moda|Atelier|Garderoba/, ['moda', 'moda2', 'koszula2']], [/Krawiec/, ['koszula', 'koszula2', 'moda']], [/Obuwie|Buty|Skóra|Szewc/, ['szewc', 'buty', 'buty2']],
  [/Salon Urody|Paznokcie|Drogeria/, ['krem', 'krem2', 'wlosy2']], [/Fryzjer|Barber|Włosów|Salon/, ['wlosy', 'wlosy2', 'krem2']], [/Optyk/, ['optyk', 'optyk2', 'zegarek']], [/Jubiler/, ['pierscionek', 'zloto', 'zegarek']], [/Zegarmistrz|Lombard/, ['zegar', 'zegarek', 'zegary', 'zloto']],
  [/Apteka|Gabinet (Szałwia|Mięta|Uśmiech|Lipowa|Melisa|Zdrówko|Pod Wagą)/, ['apteka', 'krem', 'optyk2']], [/Gabinet|Studio/, ['krem', 'krem2', 'wlosy2']], [/Bank|Poczta/, ['bank', 'mieszkanie', 'podroz']], [/Kantor|Walut|Kiosk|Prasa/, ['podroz', 'winyle', 'zloto']],
  [/Księgarnia|Antykwariat|Papiernia|Kartka/, ['ksiazki', 'winyle', 'optyk2']], [/Telefony|Serwis|Foto|Ksero/, ['spadl', 'telefon', 'podroz']], [/Kwia/, ['kwiaty', 'kwiaty2', 'kawa2']], [/Delikatesy|Sklepik|Spiżarnia|Warzywniak|Market|Super|Ropucha|Koszyk|Ważka/, ['warzywa', 'gazetka', 'chleb2']],
  [/Impuls|Latawiec|Kuferek|Strych/, ['sport', 'rower', 'koszula2']],
];
// Sieci z własną reklamą: w ich witrynach wisi tylko ona.
export const MARKI = { 'ĆĆĆ': 'wi_ccc', 'ojobuwie': 'wi_ojo', 'WÓRBOX': 'wi_worbox', 'Lukier': 'wi_lukier', 'UNIKŁO': 'wi_uniklo', 'MANKO': 'wi_manko', 'Swimming Elephant': 'wi_slon', 'Rutyna': 'wi_rutyna', 'FullPrice': 'wi_fullprice', 'adi': 'wi_adi', 'TK Loww': 'wi_tkloww', 'Bobrajders': 'wi_bobr', 'Popasy': 'wi_popasy', 'Ropucha': 'wi_ropucha', 'Kantor Pajton': 'wi_pajton', 'Kołacz na Kwadrat': 'wi_kolacz' };
const OTHER = ['ksiazki', 'kwiaty2', 'winyle', 'rower'];
export const tradeOf = (name) => MARKI[name] ? [MARKI[name]] : (KINDS.find(([re]) => re.test(name)) ?? [0, OTHER])[1];
// Kartki na drzwiach pasujące tylko do niektórych lokali; pozostałe z KARTKI trafiają wszędzie.
const KARTKI_TYLKO = { z1: /Kuchnia|Restauracja|Bistro|Bar |Pizzeria|Trattoria|Burger|Pierogarnia|Ramen/, z4: /Butik|Moda|Obuwie|Buty/, z15: /Kaw|Bistro|Piekarnia|Café|Bułka|Kubek/, z14: /Księgarnia|Antykwariat|Papiernia|Sklepik|Kuferek|Strych/ };

// Nośniki z reklamą na stałe: [x, z, nazwa, numer]. Bierze ją nośnik oddalony najwyżej o 4 m. Numer: słup 0–3 duże, 4–8 małe; wiata i tablica 0–1; lokal 0 plansza, 1 wnętrze i szyld.
// Reklama z historią miejsca wisi przy tym miejscu; źródła historii: docs/grafiki.md.
export const PINS = [
  // Rondo Dmowskiego: pierwszy neon i nazwa Marszałkowskiej; Rotunda jako miejsce spotkań
  [402, 159, 'neon', 0], [402, 159, 'marszalek', 1], [402, 159, 'metro', 2], [468, 170, 'kartki', 0], [458, 189, 'rotunda', 0], [458, 189, 'tram', 1], [448, 278, 'neon', 0], [448, 278, 'marszalek', 1],
  // Aleje Jerozolimskie: palma na wschód od ronda, Fotoplastykon na zachód
  [528, 151, 'palma', 0], [560, 179, 'palma', 0], [325, 247, 'stereo', 0], [344, 269, 'stereo', 0], [264, 230, 'stereo', 0], [294, 228, 'dworzec', 0], [222, 295, 'dworzec', 0],
  // Złota i Pasaż Wiecha: kino Relax; Marszałkowska: tramwaj, metro
  [324, -25, 'kino', 0], [324, -25, 'rotunda', 1], [327, -6, 'marszalek', 1], [314, -41, 'tram', 0], [272, -152, 'marszalek', 0], [210, 104, 'schody', 0], [210, 104, 'metro', 1], [348, 41, 'marszalek', 0], [350, 53, 'neon', 0], [230, -272, 'tram', 0], [230, -272, 'cegla', 1],
  // Świętokrzyska: stacja metra, dalej na wschód Prudential; na zachód ulica Żelazna z Domem Kereta
  [145, -352, 'slon', 0], [145, -352, 'schody', 1], [76, -334, 'slon', 0], [99, -368, 'metro', 0], [133, -399, 'telewizja', 0], [-316, -336, 'keret', 0], [-207, -238, 'keret', 0],
  // Pałac Kultury i plac Defilad
  [98, 124, 'taras', 0], [98, 124, 'palac', 1], [25, 152, 'palac', 0], [-47, 175, 'taras', 0], [2, -144, 'palac', 0], [-74, -116, 'taras', 0], [-143, -89, 'palac', 0],
  // Dworzec Centralny i Złote Tarasy
  [-177, 388, 'dworzec', 0], [-163, 421, 'dworzec', 0], [-154, 440, 'palma', 0], [10, 330, 'dworzec', 0], [-38, 297, 'dworzec', 0], [-40, 248, 'dworzec', 0], [-106, 235, 'szyby', 0], [-115, 201, 'szyby', 0], [-57, 245, 'schody', 0],
  // Tablice przy jezdniach
  [305, 410, 'zielna', 0], [305, 410, 'odwilz', 1], [-341, 508, 'opony', 0], [-341, 508, 'zwolnij', 1],
];
// Przejścia podziemne: [x, z, nazwa] nośnika, promień 1,5 m; bierze ją nośnik o pasującym kształcie, reszta dobiera się sama.
export const DOL = [
  [367.8, 189.5, 'zwolnij'], [352.3, 195.4, 'noca'], [352.4, 204.8, 'sloik'], [363.9, 198.1, 'opony'], [365, 192.2, 'szynka'], [422.7, 210.1, 'odwilz'], [430.7, 193.9, 'zielna'], [431.4, 199.5, 'sloik'],
  [365.4, 178, 'korek'], [414.5, 174.3, 'chmielna'], [428.1, 175.6, 'noca'], [357.4, 197.1, 'zielna'], [357.6, 205, 'wieden'], [357.8, 209.4, 'sszyby'], [358.5, 218.7, 'korek'], [358.9, 201, 'taxi'],
  [426.9, 207.7, 'sszyby'], [428, 215.7, 'taxi'], [352.6, 209.4, 'spij'], [353.3, 217.6, 'chmielna'], [365.2, 220.1, 'zwolnij'], [364.2, 209.7, 'odwilz'], [435.4, 202.5, 'sdworzec'], [436.5, 210.5, 'wieden'],
  [437.5, 218.6, 'zwolnij'], [443.1, 234.4, 'szynka'], [437.5, 245, 'korek'], [415.6, 253.5, 'sdworzec'], [375.4, 268.9, 'wieden'], [367.3, 262.9, 'sdworzec'], [355.2, 242.9, 'spij'], [359.5, 214, 'sdworzec'],
  [430.1, 211.3, 'chmielna'], [348, 166.8, 'edruzyna'], [350.1, 168.3, 'etelewizja'], [350.9, 182.3, 'epies'], [370.7, 189.7, 'einfo'], [417.4, 188.3, 'eogorki'], [400, 181.1, 'ekorek'], [389, 181.5, 'ebasen'],
  [359.6, 178.4, 'efiolet'], [354.7, 187.1, 'eciastko'], [427, 180.5, 'equiz'], [433.1, 182, 'etelewizja'], [434.2, 192.4, 'esofa'], [424.2, 219.1, 'efiolet'], [419, 172.5, 'efiolet'], [426.5, 178.2, 'ebasen'],
  [370.2, 179.3, 'esofa'], [353.9, 221.6, 'esofa'], [357.7, 232.2, 'equiz'], [362.3, 246.7, 'epies'], [365, 250.5, 'eciastko'], [368.1, 253.1, 'einfo'], [381.5, 257.6, 'ebasen'], [424.4, 235.9, 'esofa'],
  [382.9, 250.2, 'ekorek'], [375.6, 248.9, 'efiolet'], [368.6, 242.8, 'eschody'], [365.9, 236.6, 'edruzyna'], [437.9, 222.2, 'eciastko'], [438, 225.8, 'epies'], [426.2, 233.2, 'etelewizja'], [424.8, 222.8, 'edruzyna'],
  [439.8, 231.7, 'eschody'], [443.6, 238.5, 'ebasen'], [433.8, 243.4, 'ekorek'], [371.6, 257.7, 'etelewizja'], [377.5, 259.5, 'esofa'], [369.2, 260.1, 'eogorki'], [377.2, 263.2, 'equiz'], [369.4, 268.6, 'eschody'],
  [356.6, 244.7, 'ekorek'], [357.1, 241.1, 'ebasen'],
];
// Pojedyncze wielkie nośniki. DOMY: plansze na Domach Centrum od północy na południe; czego brakuje, dobiera się samo z WIELKIE.
export const MIEJSCA = { szczyt: 'rocznik', mural: 'bociany', czerwona: 'kaczka', dach: 'chmielna', hala1: 'wieden', hala2: 'sdworzec', tarasy1: 'sszyby', tarasy2: 'sloik', tarasy3: 'korek', tarasy4: 'fajrant' };
// Siatki wielkoformatowe na ścianach domów (landmarks/decor/siatki.js): [obraz, x0, z0, x1, z1 ściany w kolejności obrysu, dół, wysokość, odstęp rusztowania przy balkonach].
export const SIATKI = [
  ['sawa', 440.91, -35.88, 451.67, -39.89, 11.5, 10.3, 1.35],
  ['wieje', 452.13, 468.99, 456.89, 481.84, 11.5, 12.5],
  ['plaza', 436.4, -510.34, 449.17, -514.66, 8.7, 12.5],
  ['karton', 266.47, 286.88, 280.01, 282.22, 11.5, 12.5, 1.35],
  ['rodzina', 278.45, -356.5, 283.02, -343.89, 11.8, 12.2],
  ['wladek', 45.62, 363.34, 76.96, 352.17, 7.5, 12.5],
  ['pogoda', 129.81, 333.87, 144.66, 328.93, 7.7, 12.5],
  ['obronione', -34.68, -445.71, -63.44, -437.52, 11.5, 12.5, 1.35],
  ['wniesiemy', -383.22, -74.26, -387.48, -86.55, 12.2, 11.8, 1.35],
  ['pianino', 248.36, 459.28, 241.74, 439.86, 8.7, 12.5],
  ['tydzien', -458.49, 202.82, -454.28, 217.53, 11.5, 12.5, 1.35],
  ['sezon', 453.51, -381.51, 440.41, -376.15, 8.5, 12.5],
];
// Obrazy, które wisiały na Domach Centrum: wracać tam nie mogą (domy-test.mjs), bo wiszą tam reklamy najemców.
export const DOMY = ['sawa', 'karton', 'wniesiemy', 'wieje', 'rodzina', 'pianino', 'obronione', 'plaza', 'pogoda', 'tydzien', 'wladek', 'sezon'];
// Pary o podobnym układzie albo z tym samym zdjęciem: nie zawisną obok siebie.
export const PODOBNE = [['kran', 'rocznik'], ['palac', 'sokol'], ['stereo', 'zielna'], ['mleczny', 'okienko'], ['mleczny', 'menu'], ['taras', 'palac'], ['dworzec', 'sdworzec'], ['szyby', 'sszyby'], ['schody', 'eschody'], ['telewizja', 'etelewizja'], ['korek', 'ekorek'], ['warzywa', 'gazetka'], ['zegar', 'zegarek'], ['zegarek', 'zegary'], ['rotunda', 'zielna'], ['telefon', 'zielna'], ['pyzy', 'pierogi'], ['syreny', 'ebasen'], ['wuzetka', 'eciastko'], ['wieje', 'efiolet']];

// Wysokość (0 góra, 1 dół), na której zdjęcie branży ma motyw bez napisu; stąd bierze się poziomy wycinek na szyld. Bez wpisu obraz nie trafia na szyldy.
export const STRIP = { kwiaty2: 0.40, chleb2: 0.55, chleb: 0.40, burger: 0.60, zegarek: 0.32, pierscionek: 0.52, krem: 0.30, optyk: 0.36, kawa: 0.62, wlosy: 0.35, buty: 0.35, szewc: 0.55, koszula: 0.35, apteka: 0.42, moda: 0.25, sport: 0.40, wuzetka: 0.42, pyzy: 0.56, fajrant: 0.40, spadl: 0.50, ksiazki: 0.88, winyle: 0.62 };
// Przy docinaniu z boków: 0 zostawia lewą krawędź, 1 prawą (tam jest napis), domyślnie środek.
export const SIDE = { zielna: 0, wieden: 0, chmielna: 1, sloik: 0, spij: 0, noca: 0, sdworzec: 0, sszyby: 1, opony: 0, taxi: 1, szynka: 0 };
// Środek poziomego wycinka z napisem (0 góra, 1 dół), gdy obraz jest za wysoki na nośnik.
export const MID = {};

// Plakat, którego treść jest prawdziwa tylko w jednym miejscu: [x, z, promień w metrach]. Dalej nie zawiśnie („Kino było tutaj”: dawne kino Relax).
export const TYLKO_TU = { kino: [318, -60, 140] };

// Przydział bez powtórek: pamięta, co gdzie wisi, i daje obraz, którego najbliższa kopia jest najdalej.
const hung = new Map(), given = new Map(), twins = new Map(), put = (n, x, z) => { if (!hung.has(n)) hung.set(n, []); hung.get(n).push(x, z); };
const link = (a, b) => { if (!twins.has(a)) twins.set(a, []); twins.get(a).push(b); }; for (const [a, b] of PODOBNE) { link(a, b); link(b, a); }
for (const [x, z, n] of PINS) put(n, x, z);
const rnd = (x, z, k) => { const s = Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const far = (n, x, z) => { const l = hung.get(n) ?? []; let d = 1e9; for (let i = 0; i < l.length; i += 2) d = Math.min(d, Math.hypot(l[i] - x, l[i + 1] - z)); return d; };
export const pinAt = (x, z, nr = 0) => PINS.find((p) => (p[3] ?? 0) === nr && Math.hypot(p[0] - x, p[1] - z) < 4)?.[2];
export function hang(pool, x, z, nr = 0) {
  const key = `${pool[0]}|${pool.length}|${x.toFixed(1)}|${z.toFixed(1)}|${nr}`; if (given.has(key)) return given.get(key);
  let best = pinAt(x, z, nr), top = -1; if (!best || !CELLS[best]) { pool.forEach((n, i) => { const t = TYLKO_TU[n]; if (t && Math.hypot(t[0] - x, t[1] - z) > t[2]) return; let d = Math.min(far(n, x, z), 160); for (const t of twins.get(n) ?? []) d = Math.min(d, far(t, x, z) * 2); d += rnd(x, z, nr * 53 + i) * 24; if (d > top) { top = d; best = n; } }); put(best, x, z); }
  given.set(key, best); return best;
}
// Dwa obrazy do witryny (numery w BRANZE) i kartka na drzwi (numer w KARTKI, 63 = zwykła biała).
export function shopAds(name, x, z) {
  const own = tradeOf(name).filter((n) => BRANZE.includes(n)), a = hang(own, x, z, 0), rest = own.filter((n) => n !== a), b = rest.length ? hang(rest, x, z, 1) : a, notes = KARTKI.filter((n) => !KARTKI_TYLKO[n] || KARTKI_TYLKO[n].test(name));
  return [BRANZE.includes(a) ? BRANZE.indexOf(a) : BRANZE.indexOf(own[0]), BRANZE.includes(b) ? BRANZE.indexOf(b) : BRANZE.indexOf(own[0]), notes.length ? KARTKI.indexOf(hang(notes, x, z, 2)) : 63];
}
