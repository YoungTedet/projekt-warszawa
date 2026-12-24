// Spis pól atlasu public/img/grafiki-y.webp i grafiki-c.webp (obrazy z AI, opis i polecenia w docs/grafiki.md). Bez three.js, bo czytają go też testy.
// Pole: [x, y, szerokość, wysokość] w pikselach od lewego górnego rogu.
// PLAKATY 2:3 (słupy, wiaty, podziemia), BRANZE 2:3 (witryny), WIELKIE 1:1 (fasady), SZEROKIE 2,1:1 (tablice), BANERY 2:5 (Pałac),
// SCIANY: rocznik i kaczka (ściany szczytowe), bociany (mural 1:4).
export const ATLAS = { w: 4096, h: 8192 };
export const ATLAS2 = { w: 4096, h: 2048 };
export const PLAKATY = ['metro', 'kran', 'syreny', 'cegla', 'slon', 'marmury', 'palac', 'neon', 'marszalek', 'tram', 'stereo', 'kino', 'palma', 'syrena', 'bazyliszek', 'sodowa', 'mleczny', 'keret', 'kartki', 'henryk', 'rotunda', 'telewizja', 'dworzec', 'szyby', 'schody', 'taras', 'okienko', 'pa_boba', 'pa_tmeble', 'pa_ogryzek', 'pa_hmm', 'pa_zaraz', 'pa_ikra', 'pa_odlot', 'pa_glodo', 'pa_mbanan', 'pa_calf', 'pa_nieflix', 'pa_wrobel', 'pa_outpost', 'pa_grapefruit', 'pa_dekatlenek', 'pa_starbak', 'pa_makdonica', 'pa_rozmaz', 'pa_bozenka', 'pa_kalafour', 'bn_adi', 'bn_rutyna', 'bn_uniklo', 'bn_manko', 'bn_kapcie', 'bn_zimno'];
export const BRANZE = ['moda', 'koszula', 'buty', 'szewc', 'optyk', 'kawa', 'chleb', 'pierscionek', 'apteka', 'krem', 'ksiazki', 'telefon', 'spadl', 'kwiaty', 'sport', 'rower', 'podroz', 'wlosy', 'lody', 'wuzetka', 'pyzy', 'fajrant', 'zegar', 'burger', 'pizza', 'warzywa', 'zegarek', 'mieszkanie', 'moda2', 'koszula2', 'buty2', 'optyk2', 'kawa2', 'chleb2', 'krem2', 'kwiaty2', 'wlosy2', 'gazetka', 'zegary', 'zloto', 'bank', 'winyle', 'kebab', 'pierogi', 'menu', 'wi_ccc', 'wi_ojo', 'wi_worbox', 'wi_lukier', 'wi_uniklo', 'wi_manko', 'wi_slon', 'wi_rutyna', 'wi_fullprice', 'wi_adi', 'wi_tkloww', 'wi_bobr', 'wi_popasy', 'wi_ropucha', 'wi_pajton', 'wi_kolacz', 'wi_starbak', 'wi_makdonica', 'wi_rozmaz', 'wi_bozenka', 'wi_kalafour', 'wi_mbanan', 'wi_tmeble', 'wi_grapefruit', 'wi_hmm', 'wi_zapiekanka'];
export const SZEROKIE = ['zielna', 'wieden', 'chmielna', 'sloik', 'korek', 'spij', 'noca', 'sdworzec', 'sszyby', 'ps_ogryzek', 'taxi', 'zwolnij', 'ps_wrobel', 'odwilz', 'bn_mrok', 'bn_interspac', 'bn_softrock', 'bn_minikino', 'bn_but', 'bn_upway', 'bn_aligator', 'bn_queen', 'bn_reversed', 'bn_delay'];
export const EKRANY = ['ekorek', 'epies', 'einfo', 'eogorki', 'equiz', 'edruzyna', 'eschody', 'etelewizja', 'esofa', 'ebasen', 'eciastko', 'efiolet', 'bn_graf', 'bn_sfora', 'bn_slon', 'bn_kfk', 'bn_epik', 'bn_tkloww', 'bn_fullprice', 'bn_motto'];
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
  PLAKATY: { x: 4, y: 4, w: 308, h: 460, dx: 316, dy: 468, cols: 11, n: 53 },
  BRANZE: { x: 4, y: 2344, w: 268, h: 400, dx: 276, dy: 408, cols: 9, n: 71 },
  SZEROKIE: { x: 2488, y: 2344, w: 504, h: 242, dx: 512, dy: 250, cols: 3, n: 24 },
  EKRANY: { x: 4, y: 5608, w: 420, h: 280, dx: 428, dy: 288, cols: 5, n: 20 },
  KARTKI: { x: 2144, y: 6024, w: 134, h: 188, dx: 142, dy: 196, cols: 7, n: 14 },
  BANERY: { x: 3138, y: 6024, w: 132, h: 322, dx: 140, dy: 330, cols: 6, n: 6 },
  ZNAKI: { x: 2488, y: 4344, w: 320, h: 80, dx: 328, dy: 88, cols: 4, n: 44 },
  LESSI: { x: 2144, y: 5608, w: 802, h: 200, dx: 810, dy: 208, cols: 2, n: 4 },
  TOWARY: { x: 4, y: 4, w: 500, h: 332, dx: 508, dy: 340, cols: 6, n: 31 },
  SYLWETKI: { x: 3052, y: 4, w: 182, h: 414, dx: 190, dy: 422, cols: 4, n: 12 },
};
export const CELLS = {
  metro: [4, 4, 308, 460], kran: [320, 4, 308, 460], syreny: [636, 4, 308, 460], cegla: [952, 4, 308, 460], slon: [1268, 4, 308, 460], marmury: [1584, 4, 308, 460], palac: [1900, 4, 308, 460], neon: [2216, 4, 308, 460], marszalek: [2532, 4, 308, 460], tram: [2848, 4, 308, 460], stereo: [3164, 4, 308, 460], kino: [4, 472, 308, 460], palma: [320, 472, 308, 460], syrena: [636, 472, 308, 460], bazyliszek: [952, 472, 308, 460], sodowa: [1268, 472, 308, 460], mleczny: [1584, 472, 308, 460], keret: [1900, 472, 308, 460], kartki: [2216, 472, 308, 460], henryk: [2532, 472, 308, 460], rotunda: [2848, 472, 308, 460], telewizja: [3164, 472, 308, 460], dworzec: [4, 940, 308, 460], szyby: [320, 940, 308, 460], schody: [636, 940, 308, 460], taras: [952, 940, 308, 460], okienko: [1268, 940, 308, 460], pa_boba: [1584, 940, 308, 460], pa_tmeble: [1900, 940, 308, 460], pa_ogryzek: [2216, 940, 308, 460], pa_hmm: [2532, 940, 308, 460], pa_zaraz: [2848, 940, 308, 460], pa_ikra: [3164, 940, 308, 460], pa_odlot: [4, 1408, 308, 460], pa_glodo: [320, 1408, 308, 460], pa_mbanan: [636, 1408, 308, 460], pa_calf: [952, 1408, 308, 460], pa_nieflix: [1268, 1408, 308, 460], pa_wrobel: [1584, 1408, 308, 460], pa_outpost: [1900, 1408, 308, 460], pa_grapefruit: [2216, 1408, 308, 460], pa_dekatlenek: [2532, 1408, 308, 460], pa_starbak: [2848, 1408, 308, 460], pa_makdonica: [3164, 1408, 308, 460], pa_rozmaz: [4, 1876, 308, 460], pa_bozenka: [320, 1876, 308, 460], pa_kalafour: [636, 1876, 308, 460], bn_adi: [952, 1876, 308, 460], bn_rutyna: [1268, 1876, 308, 460], bn_uniklo: [1584, 1876, 308, 460], bn_manko: [1900, 1876, 308, 460], bn_kapcie: [2216, 1876, 308, 460], bn_zimno: [2532, 1876, 308, 460],
  moda: [4, 2344, 268, 400], koszula: [280, 2344, 268, 400], buty: [556, 2344, 268, 400], szewc: [832, 2344, 268, 400], optyk: [1108, 2344, 268, 400], kawa: [1384, 2344, 268, 400], chleb: [1660, 2344, 268, 400], pierscionek: [1936, 2344, 268, 400], apteka: [2212, 2344, 268, 400], krem: [4, 2752, 268, 400], ksiazki: [280, 2752, 268, 400], telefon: [556, 2752, 268, 400], spadl: [832, 2752, 268, 400], kwiaty: [1108, 2752, 268, 400], sport: [1384, 2752, 268, 400], rower: [1660, 2752, 268, 400], podroz: [1936, 2752, 268, 400], wlosy: [2212, 2752, 268, 400], lody: [4, 3160, 268, 400], wuzetka: [280, 3160, 268, 400], pyzy: [556, 3160, 268, 400], fajrant: [832, 3160, 268, 400], zegar: [1108, 3160, 268, 400], burger: [1384, 3160, 268, 400], pizza: [1660, 3160, 268, 400], warzywa: [1936, 3160, 268, 400], zegarek: [2212, 3160, 268, 400], mieszkanie: [4, 3568, 268, 400], moda2: [280, 3568, 268, 400], koszula2: [556, 3568, 268, 400], buty2: [832, 3568, 268, 400], optyk2: [1108, 3568, 268, 400], kawa2: [1384, 3568, 268, 400], chleb2: [1660, 3568, 268, 400], krem2: [1936, 3568, 268, 400], kwiaty2: [2212, 3568, 268, 400], wlosy2: [4, 3976, 268, 400], gazetka: [280, 3976, 268, 400], zegary: [556, 3976, 268, 400], zloto: [832, 3976, 268, 400], bank: [1108, 3976, 268, 400], winyle: [1384, 3976, 268, 400], kebab: [1660, 3976, 268, 400], pierogi: [1936, 3976, 268, 400], menu: [2212, 3976, 268, 400], wi_ccc: [4, 4384, 268, 400], wi_ojo: [280, 4384, 268, 400], wi_worbox: [556, 4384, 268, 400], wi_lukier: [832, 4384, 268, 400], wi_uniklo: [1108, 4384, 268, 400], wi_manko: [1384, 4384, 268, 400], wi_slon: [1660, 4384, 268, 400], wi_rutyna: [1936, 4384, 268, 400], wi_fullprice: [2212, 4384, 268, 400], wi_adi: [4, 4792, 268, 400], wi_tkloww: [280, 4792, 268, 400], wi_bobr: [556, 4792, 268, 400], wi_popasy: [832, 4792, 268, 400], wi_ropucha: [1108, 4792, 268, 400], wi_pajton: [1384, 4792, 268, 400], wi_kolacz: [1660, 4792, 268, 400], wi_starbak: [1936, 4792, 268, 400], wi_makdonica: [2212, 4792, 268, 400], wi_rozmaz: [4, 5200, 268, 400], wi_bozenka: [280, 5200, 268, 400], wi_kalafour: [556, 5200, 268, 400], wi_mbanan: [832, 5200, 268, 400], wi_tmeble: [1108, 5200, 268, 400], wi_grapefruit: [1384, 5200, 268, 400], wi_hmm: [1660, 5200, 268, 400], wi_zapiekanka: [1936, 5200, 268, 400],
  zielna: [2488, 2344, 504, 242], wieden: [3000, 2344, 504, 242], chmielna: [3512, 2344, 504, 242], sloik: [2488, 2594, 504, 242], korek: [3000, 2594, 504, 242], spij: [3512, 2594, 504, 242], noca: [2488, 2844, 504, 242], sdworzec: [3000, 2844, 504, 242], sszyby: [3512, 2844, 504, 242], ps_ogryzek: [2488, 3094, 504, 242], taxi: [3000, 3094, 504, 242], zwolnij: [3512, 3094, 504, 242], ps_wrobel: [2488, 3344, 504, 242], odwilz: [3000, 3344, 504, 242], bn_mrok: [3512, 3344, 504, 242], bn_interspac: [2488, 3594, 504, 242], bn_softrock: [3000, 3594, 504, 242], bn_minikino: [3512, 3594, 504, 242], bn_but: [2488, 3844, 504, 242], bn_upway: [3000, 3844, 504, 242], bn_aligator: [3512, 3844, 504, 242], bn_queen: [2488, 4094, 504, 242], bn_reversed: [3000, 4094, 504, 242], bn_delay: [3512, 4094, 504, 242],
  ekorek: [4, 5608, 420, 280], epies: [432, 5608, 420, 280], einfo: [860, 5608, 420, 280], eogorki: [1288, 5608, 420, 280], equiz: [1716, 5608, 420, 280], edruzyna: [4, 5896, 420, 280], eschody: [432, 5896, 420, 280], etelewizja: [860, 5896, 420, 280], esofa: [1288, 5896, 420, 280], ebasen: [1716, 5896, 420, 280], eciastko: [4, 6184, 420, 280], efiolet: [432, 6184, 420, 280], bn_graf: [860, 6184, 420, 280], bn_sfora: [1288, 6184, 420, 280], bn_slon: [1716, 6184, 420, 280], bn_kfk: [4, 6472, 420, 280], bn_epik: [432, 6472, 420, 280], bn_tkloww: [860, 6472, 420, 280], bn_fullprice: [1288, 6472, 420, 280], bn_motto: [1716, 6472, 420, 280],
  z1: [2144, 6024, 134, 188], z2: [2286, 6024, 134, 188], z3: [2428, 6024, 134, 188], z4: [2570, 6024, 134, 188], z5: [2712, 6024, 134, 188], z6: [2854, 6024, 134, 188], z7: [2996, 6024, 134, 188], z8: [2144, 6220, 134, 188], z9: [2286, 6220, 134, 188], z11: [2428, 6220, 134, 188], z13: [2570, 6220, 134, 188], z14: [2712, 6220, 134, 188], z15: [2854, 6220, 134, 188], z16: [2996, 6220, 134, 188],
  sokol: [3138, 6024, 132, 322], piwnicznykot: [3278, 6024, 132, 322], pokoje: [3418, 6024, 132, 322], btaras: [3558, 6024, 132, 322], bzegar: [3698, 6024, 132, 322], lalki: [3838, 6024, 132, 322],
  karton: [3764, 5510, 292, 334], sawa: [820, 6956, 334, 334], plaza: [1846, 7316, 276, 334], pianino: [1846, 6760, 282, 334], wieje: [3480, 1974, 334, 334], wniesiemy: [820, 7792, 334, 334], rodzina: [1162, 7316, 334, 334], tydzien: [1162, 6956, 334, 334], obronione: [1162, 7658, 334, 334], sezon: [1504, 6760, 334, 334], wladek: [1504, 7316, 334, 334], pogoda: [1504, 7658, 334, 334],
  rocznik: [3480, 4, 418, 882], kaczka: [820, 7316, 334, 468], bociany: [3800, 4344, 198, 784],
  dc_ccc: [3480, 894, 400, 532], dc_worbox: [3480, 1434, 400, 532], dc_uniklo: [3138, 6354, 400, 532], dc_manko: [3546, 6354, 400, 532], dc_rutyna: [2144, 6416, 400, 532], dc_fullprice: [2552, 6416, 400, 532], dc_adi: [4, 6956, 400, 532], dc_tkloww: [4, 7496, 400, 532], dc_bobr: [412, 6956, 400, 532], dc_popasy: [412, 7496, 400, 532], dc_tkloww2: [2960, 6894, 468, 414], dc_ropucha2: [3436, 6894, 468, 414], dc_ojo: [3800, 5136, 276, 366],
  zn_ccc: [2488, 4344, 320, 80], zn_ojo: [2816, 4344, 320, 80], zn_worbox: [3144, 4344, 320, 80], zn_lukier: [3472, 4344, 320, 80], zn_uniklo: [2488, 4432, 320, 80], zn_manko: [2816, 4432, 320, 80], zn_slon: [3144, 4432, 320, 80], zn_rutyna: [3472, 4432, 320, 80], zn_fullprice: [2488, 4520, 320, 80], zn_adi: [2816, 4520, 320, 80], zn_tkloww: [3144, 4520, 320, 80], zn_bobr: [3472, 4520, 320, 80], zn_popasy: [2488, 4608, 320, 80], zn_ropucha: [2816, 4608, 320, 80], zn_pajton: [3144, 4608, 320, 80], zn_kolacz: [3472, 4608, 320, 80], zn_starbak: [2488, 4696, 320, 80], zn_makdonica: [2816, 4696, 320, 80], zn_rozmaz: [3144, 4696, 320, 80], zn_bozenka: [3472, 4696, 320, 80], zn_kalafour: [2488, 4784, 320, 80], zn_mbanan: [2816, 4784, 320, 80], zn_tmeble: [3144, 4784, 320, 80], zn_grapefruit: [3472, 4784, 320, 80], zn_hmm: [2488, 4872, 320, 80], zn_zaraz: [2816, 4872, 320, 80], zn_zero: [3144, 4872, 320, 80], zn_zimno: [3472, 4872, 320, 80], zn_delay: [2488, 4960, 320, 80], zn_outmedio: [2816, 4960, 320, 80], zn_costam: [3144, 4960, 320, 80], zn_doza: [3472, 4960, 320, 80], zn_aligator: [2488, 5048, 320, 80], zn_poczta: [2816, 5048, 320, 80], zn_motto: [3144, 5048, 320, 80], zn_minimum: [3472, 5048, 320, 80], zn_upway: [2488, 5136, 320, 80], zn_queen: [2816, 5136, 320, 80], zn_kakao: [3144, 5136, 320, 80], zn_oko: [3472, 5136, 320, 80], zn_blisko: [2488, 5224, 320, 80], zn_kfk: [2816, 5224, 320, 80], zn_but: [3144, 5224, 320, 80], zn_epik: [3472, 5224, 320, 80],
  zn_mrok: [3764, 5852, 320, 80], zn_reversed: [4, 8036, 320, 80], zn_pangraf: [332, 8036, 320, 80], zn_sfora: [4, 6760, 320, 80], zn_interspac: [4, 6848, 320, 80], zn_softrock: [332, 6760, 320, 80],
  le_szyld: [2144, 5608, 802, 200], le_menu: [2954, 5608, 802, 200], le_kwadraty: [2144, 5816, 802, 200], le_pasy: [2954, 5816, 802, 200],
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
  [437.5, 218.6, 'zwolnij'], [443.1, 234.4, 'ps_wrobel'], [437.5, 245, 'korek'], [415.6, 253.5, 'sdworzec'], [375.4, 268.9, 'wieden'], [367.3, 262.9, 'sdworzec'], [355.2, 242.9, 'spij'], [359.5, 214, 'sdworzec'],
  [430.1, 211.3, 'chmielna'], [348, 166.8, 'edruzyna'], [350.1, 168.3, 'etelewizja'], [350.9, 182.3, 'epies'], [370.7, 189.7, 'einfo'], [417.4, 188.3, 'eogorki'], [400, 181.1, 'ekorek'], [389, 181.5, 'ebasen'],
  [359.6, 178.4, 'efiolet'], [354.7, 187.1, 'eciastko'], [427, 180.5, 'equiz'], [433.1, 182, 'bn_graf'], [434.2, 192.4, 'esofa'], [424.2, 219.1, 'bn_sfora'], [419, 172.5, 'bn_slon'], [426.5, 178.2, 'bn_kfk'],
  [370.2, 179.3, 'bn_epik'], [353.9, 221.6, 'bn_tkloww'], [357.7, 232.2, 'bn_fullprice'], [362.3, 246.7, 'bn_motto'], [365, 250.5, 'eciastko'], [368.1, 253.1, 'einfo'], [381.5, 257.6, 'ebasen'], [424.4, 235.9, 'esofa'],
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
export const SIDE = { zielna: 0, wieden: 0, chmielna: 1, sloik: 0, spij: 0, noca: 0, sdworzec: 0, sszyby: 1, ps_ogryzek: 0, taxi: 1, ps_wrobel: 0, bn_mrok: 0, bn_interspac: 0, bn_softrock: 0, bn_minikino: 0, bn_but: 0, bn_upway: 0, bn_aligator: 0, bn_queen: 0, bn_reversed: 0, bn_delay: 0 };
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
