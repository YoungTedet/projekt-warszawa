// Spis pól atlasu public/img/grafiki-y.webp i grafiki-c.webp (obrazy z AI, opis i polecenia w docs/grafiki.md). Bez three.js, bo czytają go też testy.
// Pole: [x, y, szerokość, wysokość] w pikselach od lewego górnego rogu.
// PLAKATY 2:3 (słupy, wiaty, podziemia), BRANZE 2:3 (witryny), WIELKIE 1:1 (fasady), SZEROKIE 2,1:1 (tablice), BANERY 2:5 (Pałac),
// SCIANY: rocznik i kaczka (ściany szczytowe), bociany (mural 1:4).
export const ATLAS = { w: 4096, h: 7168 };
export const PLAKATY = ['metro', 'kran', 'syreny', 'cegla', 'slon', 'marmury', 'palac', 'neon', 'marszalek', 'tram', 'stereo', 'kino', 'palma', 'syrena', 'bazyliszek', 'sodowa', 'mleczny', 'keret', 'kartki', 'henryk', 'rotunda', 'telewizja', 'dworzec', 'szyby', 'schody', 'taras', 'okienko', 'pa_boba', 'pa_tmeble', 'pa_ogryzek', 'pa_hmm', 'pa_zaraz', 'pa_ikra', 'pa_odlot', 'pa_glodo', 'pa_mbanan', 'pa_calf', 'pa_nieflix', 'pa_wrobel', 'pa_outpost', 'pa_grapefruit', 'pa_dekatlenek', 'pa_starbak', 'pa_makdonica', 'pa_rozmaz', 'pa_bozenka', 'pa_kalafour'];
export const BRANZE = ['moda', 'koszula', 'buty', 'szewc', 'optyk', 'kawa', 'chleb', 'pierscionek', 'apteka', 'krem', 'ksiazki', 'telefon', 'spadl', 'kwiaty', 'sport', 'rower', 'podroz', 'wlosy', 'lody', 'wuzetka', 'pyzy', 'fajrant', 'zegar', 'burger', 'pizza', 'warzywa', 'zegarek', 'mieszkanie', 'moda2', 'koszula2', 'buty2', 'optyk2', 'kawa2', 'chleb2', 'krem2', 'kwiaty2', 'wlosy2', 'gazetka', 'zegary', 'zloto', 'bank', 'winyle', 'kebab', 'pierogi', 'menu', 'wi_ccc', 'wi_ojo', 'wi_worbox', 'wi_lukier', 'wi_uniklo', 'wi_manko', 'wi_slon', 'wi_rutyna', 'wi_fullprice', 'wi_adi', 'wi_tkloww', 'wi_bobr', 'wi_popasy', 'wi_ropucha', 'wi_pajton', 'wi_kolacz'];
export const SZEROKIE = ['zielna', 'wieden', 'chmielna', 'sloik', 'korek', 'spij', 'noca', 'sdworzec', 'sszyby', 'ps_ogryzek', 'taxi', 'zwolnij', 'ps_wrobel', 'odwilz'];
export const EKRANY = ['ekorek', 'epies', 'einfo', 'eogorki', 'equiz', 'edruzyna', 'eschody', 'etelewizja', 'esofa', 'ebasen', 'eciastko', 'efiolet'];
export const KARTKI = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'z9', 'z11', 'z13', 'z14', 'z15', 'z16'];
export const BANERY = ['sokol', 'piwnicznykot', 'pokoje', 'btaras', 'bzegar', 'lalki'];
export const WIELKIE = ['karton', 'sawa', 'plaza', 'pianino', 'wieje', 'wniesiemy', 'rodzina', 'tydzien', 'obronione', 'sezon', 'wladek', 'pogoda'];
export const SCIANY = ['rocznik', 'kaczka', 'bociany'];
export const DOMOWE = ['dc_ccc', 'dc_worbox', 'dc_uniklo', 'dc_manko', 'dc_rutyna', 'dc_fullprice', 'dc_adi', 'dc_tkloww', 'dc_bobr', 'dc_popasy', 'dc_tkloww2', 'dc_ropucha2', 'dc_ojo'];
export const ZNAKI = ['zn_ccc', 'zn_ojo', 'zn_worbox', 'zn_lukier', 'zn_uniklo', 'zn_manko', 'zn_slon', 'zn_rutyna', 'zn_fullprice', 'zn_adi', 'zn_tkloww', 'zn_bobr', 'zn_popasy', 'zn_ropucha', 'zn_pajton', 'zn_kolacz'];
// Równe siatki pól: shader liczy położenie zdjęcia z numeru.
export const GRID = {
  PLAKATY: { x: 4, y: 4, w: 332, h: 496, dx: 340, dy: 504, cols: 10, n: 47 },
  BRANZE: { x: 4, y: 2524, w: 288, h: 432, dx: 296, dy: 440, cols: 9, n: 61 },
  SZEROKIE: { x: 2668, y: 2524, w: 544, h: 262, dx: 552, dy: 270, cols: 2, n: 14 },
  EKRANY: { x: 4, y: 5604, w: 454, h: 302, dx: 462, dy: 310, cols: 4, n: 12 },
  KARTKI: { x: 4, y: 6534, w: 144, h: 202, dx: 152, dy: 210, cols: 7, n: 14 },
  BANERY: { x: 1068, y: 6534, w: 142, h: 348, dx: 150, dy: 356, cols: 6, n: 6 },
  ZNAKI: { x: 2668, y: 4414, w: 346, h: 86, dx: 354, dy: 94, cols: 4, n: 16 },
};
export const CELLS = {
  metro: [4, 4, 332, 496], kran: [344, 4, 332, 496], syreny: [684, 4, 332, 496], cegla: [1024, 4, 332, 496], slon: [1364, 4, 332, 496], marmury: [1704, 4, 332, 496], palac: [2044, 4, 332, 496], neon: [2384, 4, 332, 496], marszalek: [2724, 4, 332, 496], tram: [3064, 4, 332, 496], stereo: [4, 508, 332, 496], kino: [344, 508, 332, 496], palma: [684, 508, 332, 496], syrena: [1024, 508, 332, 496], bazyliszek: [1364, 508, 332, 496], sodowa: [1704, 508, 332, 496], mleczny: [2044, 508, 332, 496], keret: [2384, 508, 332, 496], kartki: [2724, 508, 332, 496], henryk: [3064, 508, 332, 496], rotunda: [4, 1012, 332, 496], telewizja: [344, 1012, 332, 496], dworzec: [684, 1012, 332, 496], szyby: [1024, 1012, 332, 496], schody: [1364, 1012, 332, 496], taras: [1704, 1012, 332, 496], okienko: [2044, 1012, 332, 496], pa_boba: [2384, 1012, 332, 496], pa_tmeble: [2724, 1012, 332, 496], pa_ogryzek: [3064, 1012, 332, 496], pa_hmm: [4, 1516, 332, 496], pa_zaraz: [344, 1516, 332, 496], pa_ikra: [684, 1516, 332, 496], pa_odlot: [1024, 1516, 332, 496], pa_glodo: [1364, 1516, 332, 496], pa_mbanan: [1704, 1516, 332, 496], pa_calf: [2044, 1516, 332, 496], pa_nieflix: [2384, 1516, 332, 496], pa_wrobel: [2724, 1516, 332, 496], pa_outpost: [3064, 1516, 332, 496], pa_grapefruit: [4, 2020, 332, 496], pa_dekatlenek: [344, 2020, 332, 496], pa_starbak: [684, 2020, 332, 496], pa_makdonica: [1024, 2020, 332, 496], pa_rozmaz: [1364, 2020, 332, 496], pa_bozenka: [1704, 2020, 332, 496], pa_kalafour: [2044, 2020, 332, 496],
  moda: [4, 2524, 288, 432], koszula: [300, 2524, 288, 432], buty: [596, 2524, 288, 432], szewc: [892, 2524, 288, 432], optyk: [1188, 2524, 288, 432], kawa: [1484, 2524, 288, 432], chleb: [1780, 2524, 288, 432], pierscionek: [2076, 2524, 288, 432], apteka: [2372, 2524, 288, 432], krem: [4, 2964, 288, 432], ksiazki: [300, 2964, 288, 432], telefon: [596, 2964, 288, 432], spadl: [892, 2964, 288, 432], kwiaty: [1188, 2964, 288, 432], sport: [1484, 2964, 288, 432], rower: [1780, 2964, 288, 432], podroz: [2076, 2964, 288, 432], wlosy: [2372, 2964, 288, 432], lody: [4, 3404, 288, 432], wuzetka: [300, 3404, 288, 432], pyzy: [596, 3404, 288, 432], fajrant: [892, 3404, 288, 432], zegar: [1188, 3404, 288, 432], burger: [1484, 3404, 288, 432], pizza: [1780, 3404, 288, 432], warzywa: [2076, 3404, 288, 432], zegarek: [2372, 3404, 288, 432], mieszkanie: [4, 3844, 288, 432], moda2: [300, 3844, 288, 432], koszula2: [596, 3844, 288, 432], buty2: [892, 3844, 288, 432], optyk2: [1188, 3844, 288, 432], kawa2: [1484, 3844, 288, 432], chleb2: [1780, 3844, 288, 432], krem2: [2076, 3844, 288, 432], kwiaty2: [2372, 3844, 288, 432], wlosy2: [4, 4284, 288, 432], gazetka: [300, 4284, 288, 432], zegary: [596, 4284, 288, 432], zloto: [892, 4284, 288, 432], bank: [1188, 4284, 288, 432], winyle: [1484, 4284, 288, 432], kebab: [1780, 4284, 288, 432], pierogi: [2076, 4284, 288, 432], menu: [2372, 4284, 288, 432], wi_ccc: [4, 4724, 288, 432], wi_ojo: [300, 4724, 288, 432], wi_worbox: [596, 4724, 288, 432], wi_lukier: [892, 4724, 288, 432], wi_uniklo: [1188, 4724, 288, 432], wi_manko: [1484, 4724, 288, 432], wi_slon: [1780, 4724, 288, 432], wi_rutyna: [2076, 4724, 288, 432], wi_fullprice: [2372, 4724, 288, 432], wi_adi: [4, 5164, 288, 432], wi_tkloww: [300, 5164, 288, 432], wi_bobr: [596, 5164, 288, 432], wi_popasy: [892, 5164, 288, 432], wi_ropucha: [1188, 5164, 288, 432], wi_pajton: [1484, 5164, 288, 432], wi_kolacz: [1780, 5164, 288, 432],
  zielna: [2668, 2524, 544, 262], wieden: [3220, 2524, 544, 262], chmielna: [2668, 2794, 544, 262], sloik: [3220, 2794, 544, 262], korek: [2668, 3064, 544, 262], spij: [3220, 3064, 544, 262], noca: [2668, 3334, 544, 262], sdworzec: [3220, 3334, 544, 262], sszyby: [2668, 3604, 544, 262], ps_ogryzek: [3220, 3604, 544, 262], taxi: [2668, 3874, 544, 262], zwolnij: [3220, 3874, 544, 262], ps_wrobel: [2668, 4144, 544, 262], odwilz: [3220, 4144, 544, 262],
  ekorek: [4, 5604, 454, 302], epies: [466, 5604, 454, 302], einfo: [928, 5604, 454, 302], eogorki: [1390, 5604, 454, 302], equiz: [4, 5914, 454, 302], edruzyna: [466, 5914, 454, 302], eschody: [928, 5914, 454, 302], etelewizja: [1390, 5914, 454, 302], esofa: [4, 6224, 454, 302], ebasen: [466, 6224, 454, 302], eciastko: [928, 6224, 454, 302], efiolet: [1390, 6224, 454, 302],
  z1: [4, 6534, 144, 202], z2: [156, 6534, 144, 202], z3: [308, 6534, 144, 202], z4: [460, 6534, 144, 202], z5: [612, 6534, 144, 202], z6: [764, 6534, 144, 202], z7: [916, 6534, 144, 202], z8: [4, 6744, 144, 202], z9: [156, 6744, 144, 202], z11: [308, 6744, 144, 202], z13: [460, 6744, 144, 202], z14: [612, 6744, 144, 202], z15: [764, 6744, 144, 202], z16: [916, 6744, 144, 202],
  sokol: [1068, 6534, 142, 348], piwnicznykot: [1218, 6534, 142, 348], pokoje: [1368, 6534, 142, 348], btaras: [1518, 6534, 142, 348], bzegar: [1668, 6534, 142, 348], lalki: [1818, 6534, 142, 348],
  karton: [3772, 2490, 314, 360], sawa: [3710, 2122, 360, 360], plaza: [3772, 3226, 298, 360], pianino: [3772, 2858, 304, 360], wieje: [1968, 6764, 360, 360], wniesiemy: [2336, 6764, 360, 360], rodzina: [2704, 6764, 360, 360], tydzien: [3684, 5882, 360, 360], obronione: [3684, 6250, 360, 360], sezon: [2848, 6278, 360, 360], wladek: [3216, 6278, 360, 360], pogoda: [3584, 6618, 360, 360],
  rocznik: [3404, 4, 450, 950], kaczka: [3684, 5370, 360, 504], bociany: [3862, 4, 212, 846],
  dc_ccc: [3404, 962, 432, 572], dc_worbox: [3404, 1542, 432, 572], dc_uniklo: [1852, 5604, 432, 572], dc_manko: [1968, 6184, 432, 572], dc_rutyna: [2292, 5604, 432, 572], dc_fullprice: [2668, 4790, 432, 572], dc_adi: [2408, 6184, 432, 572], dc_tkloww: [2732, 5370, 432, 572], dc_bobr: [3108, 4790, 432, 572], dc_popasy: [3548, 4790, 432, 572], dc_tkloww2: [3172, 5370, 504, 446], dc_ropucha2: [3172, 5824, 504, 446], dc_ojo: [3404, 2122, 298, 394],
  zn_ccc: [2668, 4414, 346, 86], zn_ojo: [3022, 4414, 346, 86], zn_worbox: [3376, 4414, 346, 86], zn_lukier: [3730, 4414, 346, 86], zn_uniklo: [2668, 4508, 346, 86], zn_manko: [3022, 4508, 346, 86], zn_slon: [3376, 4508, 346, 86], zn_rutyna: [3730, 4508, 346, 86], zn_fullprice: [2668, 4602, 346, 86], zn_adi: [3022, 4602, 346, 86], zn_tkloww: [3376, 4602, 346, 86], zn_bobr: [3730, 4602, 346, 86], zn_popasy: [2668, 4696, 346, 86], zn_ropucha: [3022, 4696, 346, 86], zn_pajton: [3376, 4696, 346, 86], zn_kolacz: [3730, 4696, 346, 86],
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
  [305, 410, 'zielna', 0], [305, 410, 'odwilz', 1], [-341, 508, 'ps_ogryzek', 0], [-341, 508, 'zwolnij', 1],
];
// Przejścia podziemne: [x, z, nazwa] nośnika, promień 1,5 m; bierze ją nośnik o pasującym kształcie, reszta dobiera się sama.
export const DOL = [
  [367.8, 189.5, 'zwolnij'], [352.3, 195.4, 'noca'], [352.4, 204.8, 'sloik'], [363.9, 198.1, 'ps_ogryzek'], [365, 192.2, 'ps_wrobel'], [422.7, 210.1, 'odwilz'], [430.7, 193.9, 'zielna'], [431.4, 199.5, 'sloik'],
  [365.4, 178, 'korek'], [414.5, 174.3, 'chmielna'], [428.1, 175.6, 'noca'], [357.4, 197.1, 'zielna'], [357.6, 205, 'wieden'], [357.8, 209.4, 'sszyby'], [358.5, 218.7, 'korek'], [358.9, 201, 'taxi'],
  [426.9, 207.7, 'sszyby'], [428, 215.7, 'taxi'], [352.6, 209.4, 'spij'], [353.3, 217.6, 'chmielna'], [365.2, 220.1, 'zwolnij'], [364.2, 209.7, 'odwilz'], [435.4, 202.5, 'sdworzec'], [436.5, 210.5, 'wieden'],
  [437.5, 218.6, 'zwolnij'], [443.1, 234.4, 'ps_wrobel'], [437.5, 245, 'korek'], [415.6, 253.5, 'sdworzec'], [375.4, 268.9, 'wieden'], [367.3, 262.9, 'sdworzec'], [355.2, 242.9, 'spij'], [359.5, 214, 'sdworzec'],
  [430.1, 211.3, 'chmielna'], [348, 166.8, 'edruzyna'], [350.1, 168.3, 'etelewizja'], [350.9, 182.3, 'epies'], [370.7, 189.7, 'einfo'], [417.4, 188.3, 'eogorki'], [400, 181.1, 'ekorek'], [389, 181.5, 'ebasen'],
  [359.6, 178.4, 'efiolet'], [354.7, 187.1, 'eciastko'], [427, 180.5, 'equiz'], [433.1, 182, 'etelewizja'], [434.2, 192.4, 'esofa'], [424.2, 219.1, 'efiolet'], [419, 172.5, 'efiolet'], [426.5, 178.2, 'ebasen'],
  [370.2, 179.3, 'esofa'], [353.9, 221.6, 'esofa'], [357.7, 232.2, 'equiz'], [362.3, 246.7, 'epies'], [365, 250.5, 'eciastko'], [368.1, 253.1, 'einfo'], [381.5, 257.6, 'ebasen'], [424.4, 235.9, 'esofa'],
  [382.9, 250.2, 'ekorek'], [375.6, 248.9, 'efiolet'], [368.6, 242.8, 'eschody'], [365.9, 236.6, 'edruzyna'], [437.9, 222.2, 'eciastko'], [438, 225.8, 'epies'], [426.2, 233.2, 'etelewizja'], [424.8, 222.8, 'edruzyna'],
  [439.8, 231.7, 'eschody'], [443.6, 238.5, 'ebasen'], [433.8, 243.4, 'ekorek'], [371.6, 257.7, 'etelewizja'], [377.5, 259.5, 'esofa'], [369.2, 260.1, 'eogorki'], [377.2, 263.2, 'equiz'], [369.4, 268.6, 'eschody'],
  [356.6, 244.7, 'ekorek'], [357.1, 241.1, 'ebasen'],
];
// Pojedyncze wielkie nośniki. DOMY: plansze na Domach Centrum od północy na południe; czego brakuje, dobiera się samo z WIELKIE.
export const MIEJSCA = { szczyt: 'rocznik', mural: 'bociany', czerwona: 'kaczka', dach: 'chmielna', hala1: 'wieden', hala2: 'sdworzec', tarasy1: 'sszyby', tarasy2: 'ps_wrobel', tarasy3: 'ps_ogryzek', tarasy4: 'pa_boba' };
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
export const SIDE = { zielna: 0, wieden: 0, chmielna: 1, sloik: 0, spij: 0, noca: 0, sdworzec: 0, sszyby: 1, ps_ogryzek: 0, taxi: 1, ps_wrobel: 0 };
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
