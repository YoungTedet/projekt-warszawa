// Spis pól atlasu public/img/grafiki-y.webp i grafiki-c.webp (obrazy z AI, opis i polecenia w docs/grafiki.md). Bez three.js, bo czytają go też testy.
// Pole: [x, y, szerokość, wysokość] w pikselach od lewego górnego rogu.
// PLAKATY 2:3 (słupy, wiaty, podziemia), BRANZE 2:3 (witryny), WIELKIE 1:1 (fasady), SZEROKIE 2,1:1 (tablice), BANERY 2:5 (Pałac),
// SCIANY: rocznik i kaczka (ściany szczytowe), bociany (mural 1:4).
export const ATLAS = { w: 4096, h: 6144 };
export const PLAKATY = ['metro', 'kran', 'syreny', 'cegla', 'slon', 'marmury', 'palac', 'neon', 'marszalek', 'tram', 'stereo', 'kino', 'palma', 'syrena', 'bazyliszek', 'sodowa', 'mleczny', 'keret', 'kartki', 'henryk', 'rotunda', 'telewizja', 'dworzec', 'szyby', 'schody', 'taras', 'okienko', 'pietro', 'wesele', 'meble', 'gala', 'nocny', 'patrza', 'piwnica', 'krew', 'dzialka', 'karp', 'repertuar', 'szum', 'katar'];
export const BRANZE = ['moda', 'koszula', 'buty', 'szewc', 'optyk', 'kawa', 'chleb', 'pierscionek', 'apteka', 'krem', 'ksiazki', 'telefon', 'spadl', 'kwiaty', 'sport', 'rower', 'podroz', 'wlosy', 'lody', 'wuzetka', 'pyzy', 'fajrant', 'zegar', 'burger', 'pizza', 'warzywa', 'zegarek', 'mieszkanie', 'moda2', 'koszula2', 'buty2', 'optyk2', 'kawa2', 'chleb2', 'krem2', 'kwiaty2', 'wlosy2', 'gazetka', 'zegary', 'zloto', 'bank', 'winyle', 'kebab', 'pierogi', 'menu'];
export const SZEROKIE = ['zielna', 'wieden', 'chmielna', 'sloik', 'korek', 'spij', 'noca', 'sdworzec', 'sszyby', 'opony', 'taxi', 'zwolnij', 'szynka', 'odwilz'];
export const EKRANY = ['ekorek', 'epies', 'einfo', 'eogorki', 'equiz', 'edruzyna', 'eschody', 'etelewizja', 'esofa'];
export const KARTKI = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'z9', 'z11', 'z13', 'z14', 'z15', 'z16'];
export const BANERY = ['sokol', 'piwnicznykot', 'pokoje', 'btaras', 'bzegar', 'lalki'];
export const WIELKIE = ['karton', 'sawa', 'plaza', 'pianino', 'wieje', 'wniesiemy', 'rodzina', 'tydzien', 'obronione', 'sezon', 'wladek', 'pogoda'];
export const SCIANY = ['rocznik', 'kaczka', 'bociany'];
// Równe siatki pól: shader liczy położenie zdjęcia z numeru.
export const GRID = {
  PLAKATY: { x: 4, y: 4, w: 358, h: 538, dx: 366, dy: 546, cols: 8, n: 40 },
  BRANZE: { x: 4, y: 2734, w: 312, h: 468, dx: 320, dy: 476, cols: 9, n: 45 },
  SZEROKIE: { x: 2884, y: 2734, w: 588, h: 282, dx: 596, dy: 290, cols: 2, n: 14 },
  EKRANY: { x: 4, y: 5114, w: 492, h: 328, dx: 500, dy: 336, cols: 3, n: 9 },
  KARTKI: { x: 2932, y: 4, w: 156, h: 218, dx: 164, dy: 226, cols: 7, n: 14 },
  BANERY: { x: 3380, y: 4764, w: 154, h: 376, dx: 162, dy: 384, cols: 3, n: 6 },
};
export const CELLS = {
  metro: [4, 4, 358, 538], kran: [370, 4, 358, 538], syreny: [736, 4, 358, 538], cegla: [1102, 4, 358, 538], slon: [1468, 4, 358, 538], marmury: [1834, 4, 358, 538], palac: [2200, 4, 358, 538], neon: [2566, 4, 358, 538], marszalek: [4, 550, 358, 538], tram: [370, 550, 358, 538], stereo: [736, 550, 358, 538], kino: [1102, 550, 358, 538], palma: [1468, 550, 358, 538], syrena: [1834, 550, 358, 538], bazyliszek: [2200, 550, 358, 538], sodowa: [2566, 550, 358, 538], mleczny: [4, 1096, 358, 538], keret: [370, 1096, 358, 538], kartki: [736, 1096, 358, 538], henryk: [1102, 1096, 358, 538], rotunda: [1468, 1096, 358, 538], telewizja: [1834, 1096, 358, 538], dworzec: [2200, 1096, 358, 538], szyby: [2566, 1096, 358, 538], schody: [4, 1642, 358, 538], taras: [370, 1642, 358, 538], okienko: [736, 1642, 358, 538], pietro: [1102, 1642, 358, 538], wesele: [1468, 1642, 358, 538], meble: [1834, 1642, 358, 538], gala: [2200, 1642, 358, 538], nocny: [2566, 1642, 358, 538], patrza: [4, 2188, 358, 538], piwnica: [370, 2188, 358, 538], krew: [736, 2188, 358, 538], dzialka: [1102, 2188, 358, 538], karp: [1468, 2188, 358, 538], repertuar: [1834, 2188, 358, 538], szum: [2200, 2188, 358, 538], katar: [2566, 2188, 358, 538],
  moda: [4, 2734, 312, 468], koszula: [324, 2734, 312, 468], buty: [644, 2734, 312, 468], szewc: [964, 2734, 312, 468], optyk: [1284, 2734, 312, 468], kawa: [1604, 2734, 312, 468], chleb: [1924, 2734, 312, 468], pierscionek: [2244, 2734, 312, 468], apteka: [2564, 2734, 312, 468], krem: [4, 3210, 312, 468], ksiazki: [324, 3210, 312, 468], telefon: [644, 3210, 312, 468], spadl: [964, 3210, 312, 468], kwiaty: [1284, 3210, 312, 468], sport: [1604, 3210, 312, 468], rower: [1924, 3210, 312, 468], podroz: [2244, 3210, 312, 468], wlosy: [2564, 3210, 312, 468], lody: [4, 3686, 312, 468], wuzetka: [324, 3686, 312, 468], pyzy: [644, 3686, 312, 468], fajrant: [964, 3686, 312, 468], zegar: [1284, 3686, 312, 468], burger: [1604, 3686, 312, 468], pizza: [1924, 3686, 312, 468], warzywa: [2244, 3686, 312, 468], zegarek: [2564, 3686, 312, 468], mieszkanie: [4, 4162, 312, 468], moda2: [324, 4162, 312, 468], koszula2: [644, 4162, 312, 468], buty2: [964, 4162, 312, 468], optyk2: [1284, 4162, 312, 468], kawa2: [1604, 4162, 312, 468], chleb2: [1924, 4162, 312, 468], krem2: [2244, 4162, 312, 468], kwiaty2: [2564, 4162, 312, 468], wlosy2: [4, 4638, 312, 468], gazetka: [324, 4638, 312, 468], zegary: [644, 4638, 312, 468], zloto: [964, 4638, 312, 468], bank: [1284, 4638, 312, 468], winyle: [1604, 4638, 312, 468], kebab: [1924, 4638, 312, 468], pierogi: [2244, 4638, 312, 468], menu: [2564, 4638, 312, 468],
  zielna: [2884, 2734, 588, 282], wieden: [3480, 2734, 588, 282], chmielna: [2884, 3024, 588, 282], sloik: [3480, 3024, 588, 282], korek: [2884, 3314, 588, 282], spij: [3480, 3314, 588, 282], noca: [2884, 3604, 588, 282], sdworzec: [3480, 3604, 588, 282], sszyby: [2884, 3894, 588, 282], opony: [3480, 3894, 588, 282], taxi: [2884, 4184, 588, 282], zwolnij: [3480, 4184, 588, 282], szynka: [2884, 4474, 588, 282], odwilz: [3480, 4474, 588, 282],
  ekorek: [4, 5114, 492, 328], epies: [504, 5114, 492, 328], einfo: [1004, 5114, 492, 328], eogorki: [4, 5450, 492, 328], equiz: [504, 5450, 492, 328], edruzyna: [1004, 5450, 492, 328], eschody: [4, 5786, 492, 328], etelewizja: [504, 5786, 492, 328], esofa: [1004, 5786, 492, 328],
  z1: [2932, 4, 156, 218], z2: [3096, 4, 156, 218], z3: [3260, 4, 156, 218], z4: [3424, 4, 156, 218], z5: [3588, 4, 156, 218], z6: [3752, 4, 156, 218], z7: [3916, 4, 156, 218], z8: [2932, 230, 156, 218], z9: [3096, 230, 156, 218], z11: [3260, 230, 156, 218], z13: [3424, 230, 156, 218], z14: [3588, 230, 156, 218], z15: [3752, 230, 156, 218], z16: [3916, 230, 156, 218],
  sokol: [3380, 4764, 154, 376], piwnicznykot: [3542, 4764, 154, 376], pokoje: [3704, 4764, 154, 376], btaras: [3380, 5148, 154, 376], bzegar: [3542, 5148, 154, 376], lalki: [3704, 5148, 154, 376],
  karton: [3428, 1448, 426, 488], sawa: [1742, 5114, 488, 488], plaza: [3352, 1944, 404, 488], pianino: [2932, 1944, 412, 488], wieje: [1742, 5610, 488, 488], wniesiemy: [2238, 5114, 488, 488], rodzina: [2238, 5610, 488, 488], tydzien: [2932, 456, 488, 488], obronione: [3428, 456, 488, 488], sezon: [2932, 952, 488, 488], wladek: [3428, 952, 488, 488], pogoda: [2932, 1448, 488, 488],
  rocznik: [2884, 4764, 488, 1030], kaczka: [3380, 5532, 390, 546], bociany: [1504, 5114, 230, 916],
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
const OTHER = ['ksiazki', 'kwiaty2', 'winyle', 'rower'];
export const tradeOf = (name) => (KINDS.find(([re]) => re.test(name)) ?? [0, OTHER])[1];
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
export const DOL = [];
// Pojedyncze wielkie nośniki. DOMY: plansze na Domach Centrum od północy na południe; czego brakuje, dobiera się samo z WIELKIE.
export const MIEJSCA = { szczyt: 'rocznik', mural: 'bociany', czerwona: 'kaczka', dach: 'chmielna', hala1: 'wieden', hala2: 'sdworzec', tarasy1: 'sszyby', tarasy2: 'sloik', tarasy3: 'korek', tarasy4: 'fajrant' };
export const DOMY = ['sawa', 'karton', 'wniesiemy', 'wieje', 'rodzina', 'pianino', 'obronione', 'plaza', 'pogoda', 'tydzien', 'wladek', 'sezon'];
// Pary o podobnym układzie albo z tym samym zdjęciem: nie zawisną obok siebie.
export const PODOBNE = [['kran', 'rocznik'], ['palac', 'sokol'], ['stereo', 'zielna'], ['mleczny', 'okienko'], ['mleczny', 'menu'], ['taras', 'palac'], ['dworzec', 'sdworzec'], ['szyby', 'sszyby'], ['schody', 'eschody'], ['telewizja', 'etelewizja'], ['korek', 'ekorek'], ['warzywa', 'gazetka'], ['zegar', 'zegarek'], ['zegarek', 'zegary'], ['rotunda', 'zielna'], ['telefon', 'zielna'], ['pyzy', 'pierogi']];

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
