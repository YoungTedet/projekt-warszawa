// Spis pól atlasu public/img/grafiki-y.webp i grafiki-c.webp (obrazy z AI, opis i polecenia w docs/grafiki.md). Bez three.js, bo czytają go też testy.
// Pole: [x, y, szerokość, wysokość] w pikselach od lewego górnego rogu.
// PLAKATY 2:3 (słupy, wiaty, podziemia), BRANZE 2:3 (witryny), WIELKIE 1:1 (fasady), SZEROKIE 2,1:1 (tablice), BANERY 2:5 (Pałac),
// SCIANY: rocznik i kaczka (ściany szczytowe), bociany (mural 1:4).
export const ATLAS = { w: 4096, h: 8192 };
export const ATLAS2 = { w: 4096, h: 2048 };
export const PLAKATY = ['metro', 'kran', 'syreny', 'cegla', 'slon', 'marmury', 'palac', 'neon', 'marszalek', 'tram', 'stereo', 'kino', 'palma', 'syrena', 'bazyliszek', 'sodowa', 'mleczny', 'keret', 'kartki', 'henryk', 'rotunda', 'telewizja', 'dworzec', 'szyby', 'schody', 'taras', 'okienko', 'pa_boba', 'pa_tmeble', 'pa_ogryzek', 'pa_hmm', 'pa_zaraz', 'pa_ikra', 'pa_odlot', 'pa_glodo', 'pa_mbanan', 'pa_calf', 'pa_nieflix', 'pa_wrobel', 'pa_outpost', 'pa_grapefruit', 'pa_dekatlenek', 'pa_starbak', 'pa_makdonica', 'pa_rozmaz', 'pa_bozenka', 'pa_kalafour', 'bn_adi', 'bn_rutyna', 'bn_uniklo', 'bn_manko', 'bn_kapcie', 'bn_zimno', 'bz_adagio', 'bz_pauza', 'bz_ksiaze', 'bz_zwracando', 'bz_tymczasem', 'bz_nakretka', 'bz_ranoair', 'bz_minus'];
export const BRANZE = ['moda', 'koszula', 'buty', 'szewc', 'optyk', 'kawa', 'chleb', 'pierscionek', 'apteka', 'krem', 'ksiazki', 'telefon', 'spadl', 'kwiaty', 'sport', 'rower', 'podroz', 'wlosy', 'lody', 'wuzetka', 'pyzy', 'fajrant', 'zegar', 'burger', 'pizza', 'warzywa', 'zegarek', 'mieszkanie', 'moda2', 'koszula2', 'buty2', 'optyk2', 'kawa2', 'chleb2', 'krem2', 'kwiaty2', 'wlosy2', 'gazetka', 'zegary', 'zloto', 'bank', 'winyle', 'kebab', 'pierogi', 'menu', 'wi_ccc', 'wi_ojo', 'wi_worbox', 'wi_lukier', 'wi_uniklo', 'wi_manko', 'wi_slon', 'wi_rutyna', 'wi_fullprice', 'wi_adi', 'wi_tkloww', 'wi_bobr', 'wi_popasy', 'wi_ropucha', 'wi_pajton', 'wi_kolacz', 'wi_starbak', 'wi_makdonica', 'wi_rozmaz', 'wi_bozenka', 'wi_kalafour', 'wi_mbanan', 'wi_tmeble', 'wi_grapefruit', 'wi_hmm', 'wi_zapiekanka', 'wi_zero', 'wi_costam', 'wi_doza', 'wi_poczta', 'wi_minimum', 'wi_kakao', 'wi_queen', 'wi_upway', 'wi_kfk', 'wi_but', 'wi_epik', 'wi_aligator', 'wi_delay', 'wi_zimno'];
export const SZEROKIE = ['zielna', 'wieden', 'chmielna', 'sloik', 'korek', 'spij', 'noca', 'sdworzec', 'sszyby', 'ps_ogryzek', 'taxi', 'zwolnij', 'ps_wrobel', 'odwilz', 'bn_mrok', 'bn_interspac', 'bn_softrock', 'bn_minikino', 'bn_but', 'bn_upway', 'bn_aligator', 'bn_queen', 'bn_reversed', 'bn_delay', 'bz_boba', 'bz_nieflix', 'bz_ikra', 'bz_glodo', 'bz_odlot', 'bz_bozenka'];
export const EKRANY = ['ekorek', 'epies', 'einfo', 'eogorki', 'equiz', 'edruzyna', 'eschody', 'etelewizja', 'esofa', 'ebasen', 'eciastko', 'efiolet', 'bn_graf', 'bn_sfora', 'bn_slon', 'bn_kfk', 'bn_epik', 'bn_tkloww', 'bn_fullprice', 'bn_motto', 'bz_starbak', 'bz_makdonica', 'bz_calf', 'bz_dekatlenek'];
export const KARTKI = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'z9', 'z11', 'z13', 'z14', 'z15', 'z16'];
export const BANERY = ['sokol', 'piwnicznykot', 'pokoje', 'btaras', 'bzegar', 'lalki'];
export const WIELKIE = ['karton', 'sawa', 'plaza', 'pianino', 'wieje', 'wniesiemy', 'rodzina', 'tydzien', 'obronione', 'sezon', 'wladek', 'pogoda'];
export const SCIANY = ['rocznik', 'kaczka', 'bociany'];
export const DOMOWE = ['dc_ccc', 'dc_worbox', 'dc_uniklo', 'dc_manko', 'dc_rutyna', 'dc_fullprice', 'dc_adi', 'dc_tkloww', 'dc_bobr', 'dc_popasy', 'dc_tkloww2', 'dc_ropucha2', 'dc_ojo'];
export const ZNAKI = ['zn_ccc', 'zn_ojo', 'zn_worbox', 'zn_lukier', 'zn_uniklo', 'zn_manko', 'zn_slon', 'zn_rutyna', 'zn_fullprice', 'zn_adi', 'zn_tkloww', 'zn_bobr', 'zn_popasy', 'zn_ropucha', 'zn_pajton', 'zn_kolacz', 'zn_starbak', 'zn_makdonica', 'zn_rozmaz', 'zn_bozenka', 'zn_kalafour', 'zn_mbanan', 'zn_tmeble', 'zn_grapefruit', 'zn_hmm', 'zn_zaraz', 'zn_zero', 'zn_zimno', 'zn_delay', 'zn_outmedio', 'zn_costam', 'zn_doza', 'zn_aligator', 'zn_poczta', 'zn_motto', 'zn_minimum', 'zn_upway', 'zn_queen', 'zn_kakao', 'zn_oko', 'zn_blisko', 'zn_kfk', 'zn_but', 'zn_epik'];
export const TARASY = ['zn_mrok', 'zn_reversed', 'zn_pangraf', 'zn_sfora', 'zn_interspac', 'zn_softrock'];
export const LESSI = ['le_szyld', 'le_menu', 'le_kwadraty', 'le_pasy'];
export const TOWARY = ['tw_spozywczy', 'tw_napoje', 'tw_owoce', 'tw_pieczywo', 'tw_ciastka', 'tw_kawiarnia', 'tw_grill', 'tw_prasa', 'tw_ksiazki', 'tw_plyty', 'tw_odziez', 'tw_kurtki', 'tw_bielizna', 'tw_czapki', 'tw_torebki', 'tw_walizki', 'tw_buty', 'tw_kosmetyki', 'tw_apteka', 'tw_okulary', 'tw_zegarki', 'tw_bizuteria', 'tw_telefony', 'tw_kwiaty', 'tw_pamiatki', 'tw_parasole', 'tw_klucze', 'tw_fryzjer', 'tw_biuro', 'tw_drobiazgi', 'tw_ksero'];
export const SYLWETKI = ['sy_0', 'sy_1', 'sy_2', 'sy_3', 'sy_4', 'sy_5', 'sy_6', 'sy_7', 'sy_8', 'sy_9', 'sy_10', 'sy_11'];
// Równe siatki pól: shader liczy położenie zdjęcia z numeru.
export const GRID = {
  PLAKATY: { x: 4, y: 3634, w: 298, h: 448, dx: 306, dy: 456, cols: 11, n: 61 },
  BRANZE: { x: 1000, y: 4, w: 260, h: 388, dx: 268, dy: 396, cols: 11, n: 85 },
  SZEROKIE: { x: 4, y: 4, w: 490, h: 234, dx: 498, dy: 242, cols: 2, n: 30 },
  EKRANY: { x: 4, y: 6370, w: 408, h: 272, dx: 416, dy: 280, cols: 5, n: 24 },
  KARTKI: { x: 1576, y: 7770, w: 130, h: 182, dx: 138, dy: 190, cols: 7, n: 14 },
  BANERY: { x: 1000, y: 3172, w: 128, h: 312, dx: 136, dy: 320, cols: 6, n: 6 },
  ZNAKI: { x: 2084, y: 6370, w: 312, h: 78, dx: 320, dy: 86, cols: 4, n: 44 },
  LESSI: { x: 4, y: 7770, w: 778, h: 194, dx: 786, dy: 202, cols: 2, n: 4 },
  TOWARY: { x: 4, y: 4, w: 500, h: 332, dx: 508, dy: 340, cols: 6, n: 31 },
  SYLWETKI: { x: 3052, y: 4, w: 182, h: 414, dx: 190, dy: 422, cols: 4, n: 12 },
};
export const CELLS = {
  metro: [4, 3634, 298, 448], kran: [310, 3634, 298, 448], syreny: [616, 3634, 298, 448], cegla: [922, 3634, 298, 448], slon: [1228, 3634, 298, 448], marmury: [1534, 3634, 298, 448], palac: [1840, 3634, 298, 448], neon: [2146, 3634, 298, 448], marszalek: [2452, 3634, 298, 448], tram: [2758, 3634, 298, 448], stereo: [3064, 3634, 298, 448], kino: [4, 4090, 298, 448], palma: [310, 4090, 298, 448], syrena: [616, 4090, 298, 448], bazyliszek: [922, 4090, 298, 448], sodowa: [1228, 4090, 298, 448], mleczny: [1534, 4090, 298, 448], keret: [1840, 4090, 298, 448], kartki: [2146, 4090, 298, 448], henryk: [2452, 4090, 298, 448], rotunda: [2758, 4090, 298, 448], telewizja: [3064, 4090, 298, 448], dworzec: [4, 4546, 298, 448], szyby: [310, 4546, 298, 448], schody: [616, 4546, 298, 448], taras: [922, 4546, 298, 448], okienko: [1228, 4546, 298, 448], pa_boba: [1534, 4546, 298, 448], pa_tmeble: [1840, 4546, 298, 448], pa_ogryzek: [2146, 4546, 298, 448], pa_hmm: [2452, 4546, 298, 448], pa_zaraz: [2758, 4546, 298, 448], pa_ikra: [3064, 4546, 298, 448], pa_odlot: [4, 5002, 298, 448], pa_glodo: [310, 5002, 298, 448], pa_mbanan: [616, 5002, 298, 448], pa_calf: [922, 5002, 298, 448], pa_nieflix: [1228, 5002, 298, 448], pa_wrobel: [1534, 5002, 298, 448], pa_outpost: [1840, 5002, 298, 448], pa_grapefruit: [2146, 5002, 298, 448], pa_dekatlenek: [2452, 5002, 298, 448], pa_starbak: [2758, 5002, 298, 448], pa_makdonica: [3064, 5002, 298, 448], pa_rozmaz: [4, 5458, 298, 448], pa_bozenka: [310, 5458, 298, 448], pa_kalafour: [616, 5458, 298, 448], bn_adi: [922, 5458, 298, 448], bn_rutyna: [1228, 5458, 298, 448], bn_uniklo: [1534, 5458, 298, 448], bn_manko: [1840, 5458, 298, 448], bn_kapcie: [2146, 5458, 298, 448], bn_zimno: [2452, 5458, 298, 448], bz_adagio: [2758, 5458, 298, 448], bz_pauza: [3064, 5458, 298, 448], bz_ksiaze: [4, 5914, 298, 448], bz_zwracando: [310, 5914, 298, 448], bz_tymczasem: [616, 5914, 298, 448], bz_nakretka: [922, 5914, 298, 448], bz_ranoair: [1228, 5914, 298, 448], bz_minus: [1534, 5914, 298, 448],
  moda: [1000, 4, 260, 388], koszula: [1268, 4, 260, 388], buty: [1536, 4, 260, 388], szewc: [1804, 4, 260, 388], optyk: [2072, 4, 260, 388], kawa: [2340, 4, 260, 388], chleb: [2608, 4, 260, 388], pierscionek: [2876, 4, 260, 388], apteka: [3144, 4, 260, 388], krem: [3412, 4, 260, 388], ksiazki: [3680, 4, 260, 388], telefon: [1000, 400, 260, 388], spadl: [1268, 400, 260, 388], kwiaty: [1536, 400, 260, 388], sport: [1804, 400, 260, 388], rower: [2072, 400, 260, 388], podroz: [2340, 400, 260, 388], wlosy: [2608, 400, 260, 388], lody: [2876, 400, 260, 388], wuzetka: [3144, 400, 260, 388], pyzy: [3412, 400, 260, 388], fajrant: [3680, 400, 260, 388], zegar: [1000, 796, 260, 388], burger: [1268, 796, 260, 388], pizza: [1536, 796, 260, 388], warzywa: [1804, 796, 260, 388], zegarek: [2072, 796, 260, 388], mieszkanie: [2340, 796, 260, 388], moda2: [2608, 796, 260, 388], koszula2: [2876, 796, 260, 388], buty2: [3144, 796, 260, 388], optyk2: [3412, 796, 260, 388], kawa2: [3680, 796, 260, 388], chleb2: [1000, 1192, 260, 388], krem2: [1268, 1192, 260, 388], kwiaty2: [1536, 1192, 260, 388], wlosy2: [1804, 1192, 260, 388], gazetka: [2072, 1192, 260, 388], zegary: [2340, 1192, 260, 388], zloto: [2608, 1192, 260, 388], bank: [2876, 1192, 260, 388], winyle: [3144, 1192, 260, 388], kebab: [3412, 1192, 260, 388], pierogi: [3680, 1192, 260, 388], menu: [1000, 1588, 260, 388], wi_ccc: [1268, 1588, 260, 388], wi_ojo: [1536, 1588, 260, 388], wi_worbox: [1804, 1588, 260, 388], wi_lukier: [2072, 1588, 260, 388], wi_uniklo: [2340, 1588, 260, 388], wi_manko: [2608, 1588, 260, 388], wi_slon: [2876, 1588, 260, 388], wi_rutyna: [3144, 1588, 260, 388], wi_fullprice: [3412, 1588, 260, 388], wi_adi: [3680, 1588, 260, 388], wi_tkloww: [1000, 1984, 260, 388], wi_bobr: [1268, 1984, 260, 388], wi_popasy: [1536, 1984, 260, 388], wi_ropucha: [1804, 1984, 260, 388], wi_pajton: [2072, 1984, 260, 388], wi_kolacz: [2340, 1984, 260, 388], wi_starbak: [2608, 1984, 260, 388], wi_makdonica: [2876, 1984, 260, 388], wi_rozmaz: [3144, 1984, 260, 388], wi_bozenka: [3412, 1984, 260, 388], wi_kalafour: [3680, 1984, 260, 388], wi_mbanan: [1000, 2380, 260, 388], wi_tmeble: [1268, 2380, 260, 388], wi_grapefruit: [1536, 2380, 260, 388], wi_hmm: [1804, 2380, 260, 388], wi_zapiekanka: [2072, 2380, 260, 388], wi_zero: [2340, 2380, 260, 388], wi_costam: [2608, 2380, 260, 388], wi_doza: [2876, 2380, 260, 388], wi_poczta: [3144, 2380, 260, 388], wi_minimum: [3412, 2380, 260, 388], wi_kakao: [3680, 2380, 260, 388], wi_queen: [1000, 2776, 260, 388], wi_upway: [1268, 2776, 260, 388], wi_kfk: [1536, 2776, 260, 388], wi_but: [1804, 2776, 260, 388], wi_epik: [2072, 2776, 260, 388], wi_aligator: [2340, 2776, 260, 388], wi_delay: [2608, 2776, 260, 388], wi_zimno: [2876, 2776, 260, 388],
  zielna: [4, 4, 490, 234], wieden: [502, 4, 490, 234], chmielna: [4, 246, 490, 234], sloik: [502, 246, 490, 234], korek: [4, 488, 490, 234], spij: [502, 488, 490, 234], noca: [4, 730, 490, 234], sdworzec: [502, 730, 490, 234], sszyby: [4, 972, 490, 234], ps_ogryzek: [502, 972, 490, 234], taxi: [4, 1214, 490, 234], zwolnij: [502, 1214, 490, 234], ps_wrobel: [4, 1456, 490, 234], odwilz: [502, 1456, 490, 234], bn_mrok: [4, 1698, 490, 234], bn_interspac: [502, 1698, 490, 234], bn_softrock: [4, 1940, 490, 234], bn_minikino: [502, 1940, 490, 234], bn_but: [4, 2182, 490, 234], bn_upway: [502, 2182, 490, 234], bn_aligator: [4, 2424, 490, 234], bn_queen: [502, 2424, 490, 234], bn_reversed: [4, 2666, 490, 234], bn_delay: [502, 2666, 490, 234], bz_boba: [4, 2908, 490, 234], bz_nieflix: [502, 2908, 490, 234], bz_ikra: [4, 3150, 490, 234], bz_glodo: [502, 3150, 490, 234], bz_odlot: [4, 3392, 490, 234], bz_bozenka: [502, 3392, 490, 234],
  ekorek: [4, 6370, 408, 272], epies: [420, 6370, 408, 272], einfo: [836, 6370, 408, 272], eogorki: [1252, 6370, 408, 272], equiz: [1668, 6370, 408, 272], edruzyna: [4, 6650, 408, 272], eschody: [420, 6650, 408, 272], etelewizja: [836, 6650, 408, 272], esofa: [1252, 6650, 408, 272], ebasen: [1668, 6650, 408, 272], eciastko: [4, 6930, 408, 272], efiolet: [420, 6930, 408, 272], bn_graf: [836, 6930, 408, 272], bn_sfora: [1252, 6930, 408, 272], bn_slon: [1668, 6930, 408, 272], bn_kfk: [4, 7210, 408, 272], bn_epik: [420, 7210, 408, 272], bn_tkloww: [836, 7210, 408, 272], bn_fullprice: [1252, 7210, 408, 272], bn_motto: [1668, 7210, 408, 272], bz_starbak: [4, 7490, 408, 272], bz_makdonica: [420, 7490, 408, 272], bz_calf: [836, 7490, 408, 272], bz_dekatlenek: [1252, 7490, 408, 272],
  z1: [1576, 7770, 130, 182], z2: [1714, 7770, 130, 182], z3: [1852, 7770, 130, 182], z4: [1990, 7770, 130, 182], z5: [2128, 7770, 130, 182], z6: [2266, 7770, 130, 182], z7: [2404, 7770, 130, 182], z8: [1576, 7960, 130, 182], z9: [1714, 7960, 130, 182], z11: [1852, 7960, 130, 182], z13: [1990, 7960, 130, 182], z14: [2128, 7960, 130, 182], z15: [2266, 7960, 130, 182], z16: [2404, 7960, 130, 182],
  sokol: [1000, 3172, 128, 312], piwnicznykot: [1136, 3172, 128, 312], pokoje: [1272, 3172, 128, 312], btaras: [1408, 3172, 128, 312], bzegar: [1544, 3172, 128, 312], lalki: [1680, 3172, 128, 312],
  karton: [3766, 6160, 282, 324], sawa: [3766, 3172, 324, 324], plaza: [3766, 6824, 268, 324], pianino: [3766, 6492, 274, 324], wieje: [3766, 3504, 324, 324], wniesiemy: [3766, 3836, 324, 324], rodzina: [3766, 4168, 324, 324], tydzien: [3766, 4500, 324, 324], obronione: [3766, 4832, 324, 324], sezon: [3766, 5164, 324, 324], wladek: [3766, 5496, 324, 324], pogoda: [3766, 5828, 324, 324],
  rocznik: [2542, 7316, 404, 856], kaczka: [2740, 3172, 324, 454], bociany: [2954, 7316, 192, 762],
  dc_ccc: [3370, 3172, 388, 516], dc_worbox: [3370, 3696, 388, 516], dc_uniklo: [3370, 4220, 388, 516], dc_manko: [3370, 4744, 388, 516], dc_rutyna: [3370, 5268, 388, 516], dc_fullprice: [3370, 5792, 388, 516], dc_adi: [3370, 6316, 388, 516], dc_tkloww: [3364, 6840, 388, 516], dc_bobr: [3154, 7364, 388, 516], dc_popasy: [3550, 7364, 388, 516], dc_tkloww2: [1816, 3172, 454, 400], dc_ropucha2: [2278, 3172, 454, 400], dc_ojo: [3072, 3172, 268, 354],
  zn_ccc: [2084, 6370, 312, 78], zn_ojo: [2404, 6370, 312, 78], zn_worbox: [2724, 6370, 312, 78], zn_lukier: [3044, 6370, 312, 78], zn_uniklo: [2084, 6456, 312, 78], zn_manko: [2404, 6456, 312, 78], zn_slon: [2724, 6456, 312, 78], zn_rutyna: [3044, 6456, 312, 78], zn_fullprice: [2084, 6542, 312, 78], zn_adi: [2404, 6542, 312, 78], zn_tkloww: [2724, 6542, 312, 78], zn_bobr: [3044, 6542, 312, 78], zn_popasy: [2084, 6628, 312, 78], zn_ropucha: [2404, 6628, 312, 78], zn_pajton: [2724, 6628, 312, 78], zn_kolacz: [3044, 6628, 312, 78], zn_starbak: [2084, 6714, 312, 78], zn_makdonica: [2404, 6714, 312, 78], zn_rozmaz: [2724, 6714, 312, 78], zn_bozenka: [3044, 6714, 312, 78], zn_kalafour: [2084, 6800, 312, 78], zn_mbanan: [2404, 6800, 312, 78], zn_tmeble: [2724, 6800, 312, 78], zn_grapefruit: [3044, 6800, 312, 78], zn_hmm: [2084, 6886, 312, 78], zn_zaraz: [2404, 6886, 312, 78], zn_zero: [2724, 6886, 312, 78], zn_zimno: [3044, 6886, 312, 78], zn_delay: [2084, 6972, 312, 78], zn_outmedio: [2404, 6972, 312, 78], zn_costam: [2724, 6972, 312, 78], zn_doza: [3044, 6972, 312, 78], zn_aligator: [2084, 7058, 312, 78], zn_poczta: [2404, 7058, 312, 78], zn_motto: [2724, 7058, 312, 78], zn_minimum: [3044, 7058, 312, 78], zn_upway: [2084, 7144, 312, 78], zn_queen: [2404, 7144, 312, 78], zn_kakao: [2724, 7144, 312, 78], zn_oko: [3044, 7144, 312, 78], zn_blisko: [2084, 7230, 312, 78], zn_kfk: [2404, 7230, 312, 78], zn_but: [2724, 7230, 312, 78], zn_epik: [3044, 7230, 312, 78],
  zn_mrok: [3760, 7156, 312, 78], zn_reversed: [3760, 7242, 312, 78], zn_pangraf: [2954, 8086, 312, 78], zn_sfora: [1000, 3492, 312, 78], zn_interspac: [1320, 3492, 312, 78], zn_softrock: [3154, 7888, 312, 78],
  le_szyld: [4, 7770, 778, 194], le_menu: [790, 7770, 778, 194], le_kwadraty: [4, 7972, 778, 194], le_pasy: [790, 7972, 778, 194],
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
export const MARKI = { 'ĆĆĆ': 'wi_ccc', 'ojobuwie': 'wi_ojo', 'WÓRBOX': 'wi_worbox', 'Lukier': 'wi_lukier', 'UNIKŁO': 'wi_uniklo', 'MANKO': 'wi_manko', 'Swimming Elephant': 'wi_slon', 'Rutyna': 'wi_rutyna', 'FullPrice': 'wi_fullprice', 'adi': 'wi_adi', 'TK Loww': 'wi_tkloww', 'Bobrajders': 'wi_bobr', 'Popasy': 'wi_popasy', 'Ropucha': 'wi_ropucha', 'Kantor Pajton': 'wi_pajton', 'Kołacz na Kwadrat': 'wi_kolacz', 'Starbąk': 'wi_starbak', 'MakDonica': 'wi_makdonica', 'Rozmaz': 'wi_rozmaz', 'Bożenka': 'wi_bozenka', 'Kalafour': 'wi_kalafour', 'mBanan': 'wi_mbanan', 'T-Meble': 'wi_tmeble', 'grapefruit': 'wi_grapefruit', 'Hmm…': 'wi_hmm', 'Caffè Zero': 'wi_zero', 'Cośtam': 'wi_costam', 'Apteka Doza': 'wi_doza', 'Poczta Wolska': 'wi_poczta', 'Bank Minimum': 'wi_minimum', 'Bank Kakao': 'wi_kakao', 'Burger Queen': 'wi_queen', 'Upway': 'wi_upway', 'KFK': 'wi_kfk', 'Pizza But': 'wi_but', 'Epik': 'wi_epik', 'Aligator Bank': 'wi_aligator', 'Delay': 'wi_delay', 'Zimno Odradzam': 'wi_zimno' };
const OTHER = ['ksiazki', 'kwiaty2', 'winyle', 'rower'];
export const tradeOf = (name) => MARKI[name] ? [MARKI[name]] : (KINDS.find(([re]) => re.test(name)) ?? [0, OTHER])[1];
// Zdjęcie ściany z towarem w głębi lokalu, według nazwy; numer w TOWARY, 31 = brak. Gdy nazwa nic nie mówi, decyduje rodzaj wnętrza (INSIDE w shopfront.js).
const TOWAR = [
  [/Warzywniak|SOK /, 'owoce'], [/Ropucha/, 'spozywczy'], [/Cukiernia|Pączk|Lodziarnia|Kołacz|Lukier/, 'ciastka'], [/Piekarnia|Zimno Odradzam/, 'pieczywo'], [/Burger|Kebab|Zapiekanki|Pizz|Wrap|KFK|Upway|MakDonica|Popasy|HOT DOG|PIEROG|Pierog/i, 'grill'],
  [/^Kaw|Palarnia|Café|Caffè|Mała Czarna|Cośtam|Starbąk|Bistro|Kuchnia|Restauracja|Trattoria|Jadłodajnia|Oberża|Ramen/, 'kawiarnia'], [/^(Bar|Klub|Koktajle|Piwiarnia|Winiarnia) /, 'napoje'],
  [/Kantor|KANTOR|Bank|Poczta|Walut|PRZELEWY/, 'biuro'], [/Winyle|Epik/, 'plyty'], [/KSIĄŻK|Księgarnia|Antykwariat/, 'ksiazki'], [/Prasa|Delay|Outmedio|Motto/, 'prasa'], [/Ksero|KSERO|Papiernia/, 'ksero'], [/TYTOŃ/, 'napoje'],
  [/BIELIZNA|RAJSTOPY/, 'bielizna'], [/ODZIEŻ/, 'odziez'], [/CZAPKI/, 'czapki'], [/TOREBKI|^Skóra/, 'torebki'], [/WALIZKI/, 'walizki'], [/PARASOLE/, 'parasole'], [/Obuwie|Buty|ĆĆĆ|ojobuwie|^adi$/, 'buty'],
  [/UNIKŁO|WÓRBOX|FullPrice|TK Loww|Bobrajders|Hmm…/, 'kurtki'], [/Rozmaz|Rutyna|KOSMETYKI|Perfumeria/, 'kosmetyki'], [/Apteka|Gabinet (Szałwia|Mięta|Uśmiech|Lipowa|Melisa|Zdrówko|Pod Wagą)/, 'apteka'],
  [/Optyk|OKULARY/, 'okulary'], [/Zegarmistrz|ZEGARKI/, 'zegarki'], [/Jubiler|Lombard|LOMBARD|ZŁOTA|BIŻUTERIA/, 'bizuteria'], [/Telefony|TELEFON|Serwis|T-Meble|grapefruit|ETUI|Foto/, 'telefony'], [/Kwia|KWIATY/, 'kwiaty'],
  [/UPOMINKI/, 'pamiatki'], [/Szewc|KLUCZE/, 'klucze'], [/Krawiec/, 'kurtki'], [/Fryzjer|Barber|Włosów|Salon|Studio|Gabinet|Paznokcie/, 'fryzjer'],
], TOWAR_RODZAJ = ['spozywczy', 'kawiarnia', 'biuro', 'odziez', 'pieczywo', 'drobiazgi'];
export const towarOf = (name, kind) => { const i = TOWARY.indexOf('tw_' + (TOWAR.find(([re]) => re.test(name))?.[1] ?? TOWAR_RODZAJ[kind])); return i < 0 ? 31 : i; };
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
  [324, -25, 'kino', 0], [324, -25, 'rotunda', 1], [314, -41, 'tram', 0], [272, -152, 'marszalek', 0], [210, 104, 'schody', 0], [210, 104, 'metro', 1], [348, 41, 'marszalek', 0], [350, 53, 'neon', 0], [230, -272, 'tram', 0], [230, -272, 'cegla', 1],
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
  [367.8, 189.5, 'zwolnij'], [352.3, 195.4, 'noca'], [352.4, 204.8, 'sloik'], [363.9, 198.1, 'ps_ogryzek'], [365, 192.2, 'ps_wrobel'], [422.7, 210.1, 'odwilz'], [430.7, 193.9, 'zielna'], [431.4, 199.5, 'bn_mrok'],
  [365.4, 178, 'korek'], [414.5, 174.3, 'chmielna'], [428.1, 175.6, 'bn_interspac'], [357.4, 197.1, 'bn_softrock'], [357.6, 205, 'wieden'], [357.8, 209.4, 'sszyby'], [358.5, 218.7, 'bn_minikino'], [358.9, 201, 'taxi'],
  [426.9, 207.7, 'bn_but'], [428, 215.7, 'bn_upway'], [352.6, 209.4, 'spij'], [353.3, 217.6, 'bn_aligator'], [365.2, 220.1, 'bn_queen'], [364.2, 209.7, 'bn_reversed'], [435.4, 202.5, 'sdworzec'], [436.5, 210.5, 'bn_delay'],
  [437.5, 218.6, 'bz_boba'], [443.1, 234.4, 'bz_nieflix'], [437.5, 245, 'bz_ikra'], [415.6, 253.5, 'bz_glodo'], [375.4, 268.9, 'bz_odlot'], [367.3, 262.9, 'bz_bozenka'], [355.2, 242.9, 'spij'], [359.5, 214, 'sdworzec'],
  [430.1, 211.3, 'chmielna'], [348, 166.8, 'edruzyna'], [350.1, 168.3, 'etelewizja'], [350.9, 182.3, 'epies'], [370.7, 189.7, 'einfo'], [417.4, 188.3, 'eogorki'], [400, 181.1, 'ekorek'], [389, 181.5, 'ebasen'],
  [359.6, 178.4, 'efiolet'], [354.7, 187.1, 'eciastko'], [427, 180.5, 'equiz'], [433.1, 182, 'bn_graf'], [434.2, 192.4, 'esofa'], [424.2, 219.1, 'bn_sfora'], [419, 172.5, 'bn_slon'], [426.5, 178.2, 'bn_kfk'],
  [370.2, 179.3, 'bn_epik'], [353.9, 221.6, 'bn_tkloww'], [357.7, 232.2, 'bn_fullprice'], [362.3, 246.7, 'bn_motto'], [365, 250.5, 'bz_starbak'], [368.1, 253.1, 'bz_makdonica'], [381.5, 257.6, 'bz_calf'], [424.4, 235.9, 'bz_dekatlenek'],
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
export const PODOBNE = [['kran', 'rocznik'], ['palac', 'sokol'], ['stereo', 'zielna'], ['mleczny', 'okienko'], ['mleczny', 'menu'], ['taras', 'palac'], ['dworzec', 'sdworzec'], ['szyby', 'sszyby'], ['schody', 'eschody'], ['telewizja', 'etelewizja'], ['korek', 'ekorek'], ['warzywa', 'gazetka'], ['zegar', 'zegarek'], ['zegarek', 'zegary'], ['rotunda', 'zielna'], ['telefon', 'zielna'], ['pyzy', 'pierogi'], ['syreny', 'ebasen'], ['wuzetka', 'eciastko'], ['wieje', 'efiolet'], ['pa_boba', 'bz_boba'], ['pa_nieflix', 'bz_nieflix'], ['pa_ikra', 'bz_ikra'], ['pa_glodo', 'bz_glodo'], ['pa_odlot', 'bz_odlot'], ['pa_bozenka', 'bz_bozenka'], ['ps_wrobel', 'pa_wrobel'], ['ps_ogryzek', 'pa_ogryzek']];

// Wysokość (0 góra, 1 dół), na której zdjęcie branży ma motyw bez napisu; stąd bierze się poziomy wycinek na szyld. Bez wpisu obraz nie trafia na szyldy.
export const STRIP = { kwiaty2: 0.40, chleb2: 0.55, chleb: 0.40, burger: 0.60, zegarek: 0.32, pierscionek: 0.52, krem: 0.30, optyk: 0.36, kawa: 0.62, wlosy: 0.35, buty: 0.35, szewc: 0.55, koszula: 0.35, apteka: 0.42, moda: 0.25, sport: 0.40, wuzetka: 0.42, pyzy: 0.56, fajrant: 0.40, spadl: 0.50, ksiazki: 0.88, winyle: 0.62 };
// Przy docinaniu z boków: 0 zostawia lewą krawędź, 1 prawą (tam jest napis), domyślnie środek.
export const SIDE = { zielna: 0, wieden: 0, chmielna: 1, sloik: 0, spij: 0, noca: 0, sdworzec: 0, sszyby: 1, ps_ogryzek: 0, taxi: 1, ps_wrobel: 0, bn_mrok: 0, bn_interspac: 0, bn_softrock: 0, bn_minikino: 0, bn_but: 0, bn_upway: 0, bn_aligator: 0, bn_queen: 0, bn_reversed: 0, bn_delay: 0, bz_boba: 0, bz_nieflix: 0, bz_ikra: 0, bz_glodo: 0, bz_odlot: 0, bz_bozenka: 0 };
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
