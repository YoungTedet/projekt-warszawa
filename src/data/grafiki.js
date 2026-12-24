// Spis pól atlasu public/img/grafiki-y.webp i grafiki-c.webp (obrazy z AI, opis i polecenia w docs/grafiki.md). Bez three.js, bo czytają go też testy.
// Pole: [x, y, szerokość, wysokość] w pikselach od lewego górnego rogu.
// PLAKATY 2:3 (słupy, wiaty, podziemia), BRANZE 2:3 (witryny), WIELKIE 1:1 (fasady), SZEROKIE 2,1:1 (tablice), BANERY 2:5 (Pałac),
// SCIANY: rocznik i kaczka (ściany szczytowe), bociany (mural 1:4).
export const ATLAS = { w: 4096, h: 7424 };
export const PLAKATY = ['metro', 'kran', 'syreny', 'cegla', 'slon', 'marmury', 'palac', 'neon', 'marszalek', 'tram', 'stereo', 'kino', 'palma', 'syrena', 'bazyliszek', 'sodowa', 'mleczny', 'keret', 'kartki', 'henryk', 'rotunda', 'telewizja', 'dworzec', 'szyby', 'schody', 'taras', 'okienko', 'pa_boba', 'pa_tmeble', 'pa_ogryzek', 'pa_hmm', 'pa_zaraz', 'pa_ikra', 'pa_odlot', 'pa_glodo', 'pa_mbanan', 'pa_calf', 'pa_nieflix', 'pa_wrobel', 'pa_outpost', 'pa_grapefruit', 'pa_dekatlenek', 'pa_starbak', 'pa_makdonica', 'pa_rozmaz', 'pa_bozenka', 'pa_kalafour'];
export const BRANZE = ['moda', 'koszula', 'buty', 'szewc', 'optyk', 'kawa', 'chleb', 'pierscionek', 'apteka', 'krem', 'ksiazki', 'telefon', 'spadl', 'kwiaty', 'sport', 'rower', 'podroz', 'wlosy', 'lody', 'wuzetka', 'pyzy', 'fajrant', 'zegar', 'burger', 'pizza', 'warzywa', 'zegarek', 'mieszkanie', 'moda2', 'koszula2', 'buty2', 'optyk2', 'kawa2', 'chleb2', 'krem2', 'kwiaty2', 'wlosy2', 'gazetka', 'zegary', 'zloto', 'bank', 'winyle', 'kebab', 'pierogi', 'menu', 'wi_ccc', 'wi_ojo', 'wi_worbox', 'wi_lukier', 'wi_uniklo', 'wi_manko', 'wi_slon', 'wi_rutyna', 'wi_fullprice', 'wi_adi', 'wi_tkloww', 'wi_bobr', 'wi_popasy', 'wi_ropucha', 'wi_pajton', 'wi_kolacz', 'wi_starbak', 'wi_makdonica', 'wi_rozmaz', 'wi_bozenka', 'wi_kalafour', 'wi_mbanan', 'wi_tmeble', 'wi_grapefruit', 'wi_hmm', 'wi_zapiekanka'];
export const SZEROKIE = ['zielna', 'wieden', 'chmielna', 'sloik', 'korek', 'spij', 'noca', 'sdworzec', 'sszyby', 'ps_ogryzek', 'taxi', 'zwolnij', 'ps_wrobel', 'odwilz'];
export const EKRANY = ['ekorek', 'epies', 'einfo', 'eogorki', 'equiz', 'edruzyna', 'eschody', 'etelewizja', 'esofa', 'ebasen', 'eciastko', 'efiolet'];
export const KARTKI = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'z9', 'z11', 'z13', 'z14', 'z15', 'z16'];
export const BANERY = ['sokol', 'piwnicznykot', 'pokoje', 'btaras', 'bzegar', 'lalki'];
export const WIELKIE = ['karton', 'sawa', 'plaza', 'pianino', 'wieje', 'wniesiemy', 'rodzina', 'tydzien', 'obronione', 'sezon', 'wladek', 'pogoda'];
export const SCIANY = ['rocznik', 'kaczka', 'bociany'];
export const DOMOWE = ['dc_ccc', 'dc_worbox', 'dc_uniklo', 'dc_manko', 'dc_rutyna', 'dc_fullprice', 'dc_adi', 'dc_tkloww', 'dc_bobr', 'dc_popasy', 'dc_tkloww2', 'dc_ropucha2', 'dc_ojo'];
export const ZNAKI = ['zn_ccc', 'zn_ojo', 'zn_worbox', 'zn_lukier', 'zn_uniklo', 'zn_manko', 'zn_slon', 'zn_rutyna', 'zn_fullprice', 'zn_adi', 'zn_tkloww', 'zn_bobr', 'zn_popasy', 'zn_ropucha', 'zn_pajton', 'zn_kolacz', 'zn_starbak', 'zn_makdonica', 'zn_rozmaz', 'zn_bozenka', 'zn_kalafour', 'zn_mbanan', 'zn_tmeble', 'zn_grapefruit', 'zn_hmm', 'zn_zaraz', 'zn_zero', 'zn_zimno', 'zn_delay', 'zn_outmedio', 'zn_costam', 'zn_doza', 'zn_aligator', 'zn_poczta', 'zn_motto', 'zn_minimum', 'zn_upway', 'zn_queen', 'zn_kakao', 'zn_oko', 'zn_blisko', 'zn_kfk', 'zn_but', 'zn_epik'];
export const LESSI = ['le_szyld', 'le_menu', 'le_kwadraty', 'le_pasy'];
// Równe siatki pól: shader liczy położenie zdjęcia z numeru.
export const GRID = {
  PLAKATY: { x: 4, y: 3428, w: 322, h: 484, dx: 330, dy: 492, cols: 10, n: 47 },
  BRANZE: { x: 4, y: 4, w: 280, h: 420, dx: 288, dy: 428, cols: 9, n: 71 },
  SZEROKIE: { x: 2596, y: 4, w: 528, h: 254, dx: 536, dy: 262, cols: 2, n: 14 },
  EKRANY: { x: 4, y: 5888, w: 442, h: 294, dx: 450, dy: 302, cols: 4, n: 12 },
  KARTKI: { x: 2596, y: 2850, w: 140, h: 196, dx: 148, dy: 204, cols: 7, n: 14 },
  BANERY: { x: 1700, y: 6794, w: 138, h: 338, dx: 146, dy: 346, cols: 6, n: 6 },
  ZNAKI: { x: 2596, y: 1838, w: 336, h: 84, dx: 344, dy: 92, cols: 4, n: 44 },
  LESSI: { x: 4, y: 6794, w: 840, h: 210, dx: 848, dy: 218, cols: 2, n: 4 },
};
export const CELLS = {
  metro: [4, 3428, 322, 484], kran: [334, 3428, 322, 484], syreny: [664, 3428, 322, 484], cegla: [994, 3428, 322, 484], slon: [1324, 3428, 322, 484], marmury: [1654, 3428, 322, 484], palac: [1984, 3428, 322, 484], neon: [2314, 3428, 322, 484], marszalek: [2644, 3428, 322, 484], tram: [2974, 3428, 322, 484], stereo: [4, 3920, 322, 484], kino: [334, 3920, 322, 484], palma: [664, 3920, 322, 484], syrena: [994, 3920, 322, 484], bazyliszek: [1324, 3920, 322, 484], sodowa: [1654, 3920, 322, 484], mleczny: [1984, 3920, 322, 484], keret: [2314, 3920, 322, 484], kartki: [2644, 3920, 322, 484], henryk: [2974, 3920, 322, 484], rotunda: [4, 4412, 322, 484], telewizja: [334, 4412, 322, 484], dworzec: [664, 4412, 322, 484], szyby: [994, 4412, 322, 484], schody: [1324, 4412, 322, 484], taras: [1654, 4412, 322, 484], okienko: [1984, 4412, 322, 484], pa_boba: [2314, 4412, 322, 484], pa_tmeble: [2644, 4412, 322, 484], pa_ogryzek: [2974, 4412, 322, 484], pa_hmm: [4, 4904, 322, 484], pa_zaraz: [334, 4904, 322, 484], pa_ikra: [664, 4904, 322, 484], pa_odlot: [994, 4904, 322, 484], pa_glodo: [1324, 4904, 322, 484], pa_mbanan: [1654, 4904, 322, 484], pa_calf: [1984, 4904, 322, 484], pa_nieflix: [2314, 4904, 322, 484], pa_wrobel: [2644, 4904, 322, 484], pa_outpost: [2974, 4904, 322, 484], pa_grapefruit: [4, 5396, 322, 484], pa_dekatlenek: [334, 5396, 322, 484], pa_starbak: [664, 5396, 322, 484], pa_makdonica: [994, 5396, 322, 484], pa_rozmaz: [1324, 5396, 322, 484], pa_bozenka: [1654, 5396, 322, 484], pa_kalafour: [1984, 5396, 322, 484],
  moda: [4, 4, 280, 420], koszula: [292, 4, 280, 420], buty: [580, 4, 280, 420], szewc: [868, 4, 280, 420], optyk: [1156, 4, 280, 420], kawa: [1444, 4, 280, 420], chleb: [1732, 4, 280, 420], pierscionek: [2020, 4, 280, 420], apteka: [2308, 4, 280, 420], krem: [4, 432, 280, 420], ksiazki: [292, 432, 280, 420], telefon: [580, 432, 280, 420], spadl: [868, 432, 280, 420], kwiaty: [1156, 432, 280, 420], sport: [1444, 432, 280, 420], rower: [1732, 432, 280, 420], podroz: [2020, 432, 280, 420], wlosy: [2308, 432, 280, 420], lody: [4, 860, 280, 420], wuzetka: [292, 860, 280, 420], pyzy: [580, 860, 280, 420], fajrant: [868, 860, 280, 420], zegar: [1156, 860, 280, 420], burger: [1444, 860, 280, 420], pizza: [1732, 860, 280, 420], warzywa: [2020, 860, 280, 420], zegarek: [2308, 860, 280, 420], mieszkanie: [4, 1288, 280, 420], moda2: [292, 1288, 280, 420], koszula2: [580, 1288, 280, 420], buty2: [868, 1288, 280, 420], optyk2: [1156, 1288, 280, 420], kawa2: [1444, 1288, 280, 420], chleb2: [1732, 1288, 280, 420], krem2: [2020, 1288, 280, 420], kwiaty2: [2308, 1288, 280, 420], wlosy2: [4, 1716, 280, 420], gazetka: [292, 1716, 280, 420], zegary: [580, 1716, 280, 420], zloto: [868, 1716, 280, 420], bank: [1156, 1716, 280, 420], winyle: [1444, 1716, 280, 420], kebab: [1732, 1716, 280, 420], pierogi: [2020, 1716, 280, 420], menu: [2308, 1716, 280, 420], wi_ccc: [4, 2144, 280, 420], wi_ojo: [292, 2144, 280, 420], wi_worbox: [580, 2144, 280, 420], wi_lukier: [868, 2144, 280, 420], wi_uniklo: [1156, 2144, 280, 420], wi_manko: [1444, 2144, 280, 420], wi_slon: [1732, 2144, 280, 420], wi_rutyna: [2020, 2144, 280, 420], wi_fullprice: [2308, 2144, 280, 420], wi_adi: [4, 2572, 280, 420], wi_tkloww: [292, 2572, 280, 420], wi_bobr: [580, 2572, 280, 420], wi_popasy: [868, 2572, 280, 420], wi_ropucha: [1156, 2572, 280, 420], wi_pajton: [1444, 2572, 280, 420], wi_kolacz: [1732, 2572, 280, 420], wi_starbak: [2020, 2572, 280, 420], wi_makdonica: [2308, 2572, 280, 420], wi_rozmaz: [4, 3000, 280, 420], wi_bozenka: [292, 3000, 280, 420], wi_kalafour: [580, 3000, 280, 420], wi_mbanan: [868, 3000, 280, 420], wi_tmeble: [1156, 3000, 280, 420], wi_grapefruit: [1444, 3000, 280, 420], wi_hmm: [1732, 3000, 280, 420], wi_zapiekanka: [2020, 3000, 280, 420],
  zielna: [2596, 4, 528, 254], wieden: [3132, 4, 528, 254], chmielna: [2596, 266, 528, 254], sloik: [3132, 266, 528, 254], korek: [2596, 528, 528, 254], spij: [3132, 528, 528, 254], noca: [2596, 790, 528, 254], sdworzec: [3132, 790, 528, 254], sszyby: [2596, 1052, 528, 254], ps_ogryzek: [3132, 1052, 528, 254], taxi: [2596, 1314, 528, 254], zwolnij: [3132, 1314, 528, 254], ps_wrobel: [2596, 1576, 528, 254], odwilz: [3132, 1576, 528, 254],
  ekorek: [4, 5888, 442, 294], epies: [454, 5888, 442, 294], einfo: [904, 5888, 442, 294], eogorki: [1354, 5888, 442, 294], equiz: [4, 6190, 442, 294], edruzyna: [454, 6190, 442, 294], eschody: [904, 6190, 442, 294], etelewizja: [1354, 6190, 442, 294], esofa: [4, 6492, 442, 294], ebasen: [454, 6492, 442, 294], eciastko: [904, 6492, 442, 294], efiolet: [1354, 6492, 442, 294],
  z1: [2596, 2850, 140, 196], z2: [2744, 2850, 140, 196], z3: [2892, 2850, 140, 196], z4: [3040, 2850, 140, 196], z5: [3188, 2850, 140, 196], z6: [3336, 2850, 140, 196], z7: [3484, 2850, 140, 196], z8: [2596, 3054, 140, 196], z9: [2744, 3054, 140, 196], z11: [2892, 3054, 140, 196], z13: [3040, 3054, 140, 196], z14: [3188, 3054, 140, 196], z15: [3336, 3054, 140, 196], z16: [3484, 3054, 140, 196],
  sokol: [1700, 6794, 138, 338], piwnicznykot: [1846, 6794, 138, 338], pokoje: [1992, 6794, 138, 338], btaras: [2138, 6794, 138, 338], bzegar: [2284, 6794, 138, 338], lalki: [2430, 6794, 138, 338],
  karton: [3304, 3258, 306, 350], sawa: [3732, 4672, 350, 350], plaza: [3800, 5746, 290, 350], pianino: [3790, 6480, 296, 350], wieje: [3732, 5030, 350, 350], wniesiemy: [3732, 5388, 350, 350], rodzina: [2576, 6894, 350, 350], tydzien: [2934, 6894, 350, 350], obronione: [3074, 6480, 350, 350], sezon: [3292, 6838, 350, 350], wladek: [3432, 6480, 350, 350], pogoda: [3650, 6838, 350, 350],
  rocznik: [3632, 2850, 438, 924], kaczka: [3732, 3782, 350, 490], bociany: [1804, 5888, 206, 822],
  dc_ccc: [3668, 4, 420, 556], dc_worbox: [3668, 568, 420, 556], dc_uniklo: [3668, 1132, 420, 556], dc_manko: [2018, 5888, 420, 556], dc_rutyna: [2446, 5888, 420, 556], dc_fullprice: [3304, 3782, 420, 556], dc_adi: [3304, 4346, 420, 556], dc_tkloww: [3304, 4910, 420, 556], dc_bobr: [3304, 5474, 420, 556], dc_popasy: [2874, 5888, 420, 556], dc_tkloww2: [3302, 6038, 490, 434], dc_ropucha2: [2576, 6452, 490, 434], dc_ojo: [3800, 4280, 288, 384],
  zn_ccc: [2596, 1838, 336, 84], zn_ojo: [2940, 1838, 336, 84], zn_worbox: [3284, 1838, 336, 84], zn_lukier: [3628, 1838, 336, 84], zn_uniklo: [2596, 1930, 336, 84], zn_manko: [2940, 1930, 336, 84], zn_slon: [3284, 1930, 336, 84], zn_rutyna: [3628, 1930, 336, 84], zn_fullprice: [2596, 2022, 336, 84], zn_adi: [2940, 2022, 336, 84], zn_tkloww: [3284, 2022, 336, 84], zn_bobr: [3628, 2022, 336, 84], zn_popasy: [2596, 2114, 336, 84], zn_ropucha: [2940, 2114, 336, 84], zn_pajton: [3284, 2114, 336, 84], zn_kolacz: [3628, 2114, 336, 84], zn_starbak: [2596, 2206, 336, 84], zn_makdonica: [2940, 2206, 336, 84], zn_rozmaz: [3284, 2206, 336, 84], zn_bozenka: [3628, 2206, 336, 84], zn_kalafour: [2596, 2298, 336, 84], zn_mbanan: [2940, 2298, 336, 84], zn_tmeble: [3284, 2298, 336, 84], zn_grapefruit: [3628, 2298, 336, 84], zn_hmm: [2596, 2390, 336, 84], zn_zaraz: [2940, 2390, 336, 84], zn_zero: [3284, 2390, 336, 84], zn_zimno: [3628, 2390, 336, 84], zn_delay: [2596, 2482, 336, 84], zn_outmedio: [2940, 2482, 336, 84], zn_costam: [3284, 2482, 336, 84], zn_doza: [3628, 2482, 336, 84], zn_aligator: [2596, 2574, 336, 84], zn_poczta: [2940, 2574, 336, 84], zn_motto: [3284, 2574, 336, 84], zn_minimum: [3628, 2574, 336, 84], zn_upway: [2596, 2666, 336, 84], zn_queen: [2940, 2666, 336, 84], zn_kakao: [3284, 2666, 336, 84], zn_oko: [3628, 2666, 336, 84], zn_blisko: [2596, 2758, 336, 84], zn_kfk: [2940, 2758, 336, 84], zn_but: [3284, 2758, 336, 84], zn_epik: [3628, 2758, 336, 84],
  le_szyld: [4, 6794, 840, 210], le_menu: [852, 6794, 840, 210], le_kwadraty: [4, 7012, 840, 210], le_pasy: [852, 7012, 840, 210],
};

// Branża lokalu z jego nazwy: obrazy, spośród których witryna dostaje dwa różne (najlepiej 3–5 kandydatów).
const KINDS = [
  [/Lodziarnia/, ['lody', 'wuzetka', 'kawa2']], [/Pizzeria|Trattoria|Pizza But/, ['pizza', 'menu', 'fajrant']], [/Kebab|Wrap|KFK/, ['kebab', 'burger', 'fajrant']], [/Burger|Upway|Zapiekanki/, ['burger', 'kebab', 'fajrant']],
  [/^(Bar |Klub|Koktajle|Piwiarnia|Winiarnia)/, ['fajrant', 'pyzy', 'menu']], [/Piekarnia|Zimno Odradzam|Pączk/, ['chleb', 'chleb2', 'kawa2']], [/Cukiernia/, ['wuzetka', 'lody', 'kawa2']], [/^Kaw|Palarnia|Café|Mała Czarna|Caffè Zero|Cośtam/, ['kawa', 'kawa2', 'wuzetka']],
  [/Pierogarnia/, ['pierogi', 'pyzy', 'menu']], [/Bistro|Kuchnia|Restauracja|Jadłodajnia|Oberża|Ramen/, ['pyzy', 'menu', 'pierogi', 'fajrant']], [/Butik|Moda|Atelier|Garderoba/, ['moda', 'moda2', 'koszula2']], [/Krawiec/, ['koszula', 'koszula2', 'moda']], [/Obuwie|Buty|Skóra|Szewc/, ['szewc', 'buty', 'buty2']],
  [/Salon Urody|Paznokcie/, ['krem', 'krem2', 'wlosy2']], [/Fryzjer|Barber|Włosów|Salon/, ['wlosy', 'wlosy2', 'krem2']], [/Optyk/, ['optyk', 'optyk2', 'zegarek']], [/Jubiler/, ['pierscionek', 'zloto', 'zegarek']], [/Zegarmistrz|Lombard/, ['zegar', 'zegarek', 'zegary', 'zloto']],
  [/Apteka|Gabinet (Szałwia|Mięta|Uśmiech|Lipowa|Melisa|Zdrówko|Pod Wagą)/, ['apteka', 'krem', 'optyk2']], [/Gabinet|Studio/, ['krem', 'krem2', 'wlosy2']], [/Bank|Poczta/, ['bank', 'mieszkanie', 'podroz']], [/Kantor|Walut|Delay|Outmedio|Motto|Prasa/, ['podroz', 'winyle', 'zloto']],
  [/Księgarnia|Antykwariat|Papiernia|Epik/, ['ksiazki', 'winyle', 'optyk2']], [/Telefony|Serwis|Foto|Ksero/, ['spadl', 'telefon', 'podroz']], [/Kwia/, ['kwiaty', 'kwiaty2', 'kawa2']], [/Delikatesy|Sklepik|Spiżarnia|Warzywniak|Market|Super|Ropucha|Koszyk/, ['warzywa', 'gazetka', 'chleb2']],
  [/Impuls|Latawiec|Kuferek|Strych/, ['sport', 'rower', 'koszula2']],
];
// Sieci z własną reklamą: w ich witrynach wisi tylko ona.
export const MARKI = { 'ĆĆĆ': 'wi_ccc', 'ojobuwie': 'wi_ojo', 'WÓRBOX': 'wi_worbox', 'Lukier': 'wi_lukier', 'UNIKŁO': 'wi_uniklo', 'MANKO': 'wi_manko', 'Swimming Elephant': 'wi_slon', 'Rutyna': 'wi_rutyna', 'FullPrice': 'wi_fullprice', 'adi': 'wi_adi', 'TK Loww': 'wi_tkloww', 'Bobrajders': 'wi_bobr', 'Popasy': 'wi_popasy', 'Ropucha': 'wi_ropucha', 'Kantor Pajton': 'wi_pajton', 'Kołacz na Kwadrat': 'wi_kolacz', 'Starbąk': 'wi_starbak', 'MakDonica': 'wi_makdonica', 'Rozmaz': 'wi_rozmaz', 'Bożenka': 'wi_bozenka', 'Kalafour': 'wi_kalafour', 'mBanan': 'wi_mbanan', 'T-Meble': 'wi_tmeble', 'grapefruit': 'wi_grapefruit', 'Hmm…': 'wi_hmm' };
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
