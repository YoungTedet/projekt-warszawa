// Spis pól atlasu public/img/grafiki-y.webp i grafiki-c.webp (obrazy z AI, opis i polecenia w docs/grafiki.md). Bez three.js, bo czytają go też testy.
// Pole: [x, y, szerokość, wysokość] w pikselach od lewego górnego rogu.
// PLAKATY 2:3 (kultura, turystyka, kampanie miejskie), BRANZE 2:3 (witryny), WIELKIE 1:1 (fasady), SZEROKIE 2,1:1 (tablice), BANERY 2:5 (Pałac),
// wisla i teatr (ściany szczytowe), bociany i laka (murale 1:4).
export const ATLAS = { w: 4096, h: 6144 };
export const PLAKATY = ['pietro', 'jazz', 'lalka', 'beton', 'bieg', 'neony', 'cien', 'gala', 'wesele', 'hamlet', 'stacja', 'meble', 'szklanka', 'krzeslo', 'nocny', 'patrza', 'koncert', 'sasiedzi', 'piwnica', 'parawan', 'krew', 'dlaczego', 'skarpa', 'dzialka', 'lipowa', 'karp', 'repertuar', 'sasiad', 'kot', 'szum', 'nocjazda', 'katar'];
export const BRANZE = ['moda', 'koszula', 'buty', 'optyk', 'kawa', 'chleb', 'pierscionek', 'apteka', 'krem', 'ksiazki', 'telefon', 'kwiaty', 'sport', 'podroz', 'wlosy', 'lody', 'bistro', 'burger', 'pizza', 'spritz', 'warzywa', 'zegarek', 'mieszkanie', 'rzeczy', 'moda2', 'koszula2', 'buty2', 'optyk2', 'kawa2', 'chleb2', 'krem2', 'kwiaty2', 'wlosy2', 'lody2', 'pizza2', 'warzywa2', 'zegary', 'zloto', 'bank', 'winyle', 'kebab', 'pierogi', 'menu'];
export const SZEROKIE = ['filizanki', 'urlop', 'pieczywo', 'telefonistka', 'tramwaj', 'piwonie', 'opony', 'taxi', 'zwolnij', 'szynka', 'zakole', 'odwilz'];
export const EKRANY = ['epies', 'einfo', 'edzialka', 'equiz', 'edruzyna', 'eplaza', 'enoc'];
export const KARTKI = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'z9', 'z11', 'z13', 'z14', 'z15', 'z16'];
export const BANERY = ['noc', 'echo', 'wiatr', 'lalki', 'projektor', 'liscie'];
export const WIELKIE = ['pogoda', 'wniesiemy', 'rodzina', 'tydzien', 'obronione', 'oko', 'sezon', 'wladek', 'rogalik', 'bursztyn'];
export const SCIANY = ['wisla', 'teatr', 'bociany', 'laka'];
// Równe siatki pól: shader liczy położenie zdjęcia z numeru.
export const GRID = {
  PLAKATY: { x: 4, y: 4, w: 374, h: 560, dx: 382, dy: 568, cols: 8, n: 32 },
  BRANZE: { x: 4, y: 2276, w: 324, h: 488, dx: 332, dy: 496, cols: 8, n: 43 },
  SZEROKIE: { x: 2660, y: 2276, w: 610, h: 292, dx: 618, dy: 300, cols: 2, n: 12 },
  EKRANY: { x: 4, y: 5252, w: 512, h: 342, dx: 520, dy: 350, cols: 4, n: 7 },
  KARTKI: { x: 2660, y: 4076, w: 162, h: 228, dx: 170, dy: 236, cols: 8, n: 14 },
  BANERY: { x: 3060, y: 4, w: 152, h: 372, dx: 160, dy: 380, cols: 6, n: 6 },
};
export const CELLS = {
  pietro: [4, 4, 374, 560], jazz: [386, 4, 374, 560], lalka: [768, 4, 374, 560], beton: [1150, 4, 374, 560], bieg: [1532, 4, 374, 560], neony: [1914, 4, 374, 560], cien: [2296, 4, 374, 560], gala: [2678, 4, 374, 560], wesele: [4, 572, 374, 560], hamlet: [386, 572, 374, 560], stacja: [768, 572, 374, 560], meble: [1150, 572, 374, 560], szklanka: [1532, 572, 374, 560], krzeslo: [1914, 572, 374, 560], nocny: [2296, 572, 374, 560], patrza: [2678, 572, 374, 560], koncert: [4, 1140, 374, 560], sasiedzi: [386, 1140, 374, 560], piwnica: [768, 1140, 374, 560], parawan: [1150, 1140, 374, 560], krew: [1532, 1140, 374, 560], dlaczego: [1914, 1140, 374, 560], skarpa: [2296, 1140, 374, 560], dzialka: [2678, 1140, 374, 560], lipowa: [4, 1708, 374, 560], karp: [386, 1708, 374, 560], repertuar: [768, 1708, 374, 560], sasiad: [1150, 1708, 374, 560], kot: [1532, 1708, 374, 560], szum: [1914, 1708, 374, 560], nocjazda: [2296, 1708, 374, 560], katar: [2678, 1708, 374, 560],
  moda: [4, 2276, 324, 488], koszula: [336, 2276, 324, 488], buty: [668, 2276, 324, 488], optyk: [1000, 2276, 324, 488], kawa: [1332, 2276, 324, 488], chleb: [1664, 2276, 324, 488], pierscionek: [1996, 2276, 324, 488], apteka: [2328, 2276, 324, 488], krem: [4, 2772, 324, 488], ksiazki: [336, 2772, 324, 488], telefon: [668, 2772, 324, 488], kwiaty: [1000, 2772, 324, 488], sport: [1332, 2772, 324, 488], podroz: [1664, 2772, 324, 488], wlosy: [1996, 2772, 324, 488], lody: [2328, 2772, 324, 488], bistro: [4, 3268, 324, 488], burger: [336, 3268, 324, 488], pizza: [668, 3268, 324, 488], spritz: [1000, 3268, 324, 488], warzywa: [1332, 3268, 324, 488], zegarek: [1664, 3268, 324, 488], mieszkanie: [1996, 3268, 324, 488], rzeczy: [2328, 3268, 324, 488], moda2: [4, 3764, 324, 488], koszula2: [336, 3764, 324, 488], buty2: [668, 3764, 324, 488], optyk2: [1000, 3764, 324, 488], kawa2: [1332, 3764, 324, 488], chleb2: [1664, 3764, 324, 488], krem2: [1996, 3764, 324, 488], kwiaty2: [2328, 3764, 324, 488], wlosy2: [4, 4260, 324, 488], lody2: [336, 4260, 324, 488], pizza2: [668, 4260, 324, 488], warzywa2: [1000, 4260, 324, 488], zegary: [1332, 4260, 324, 488], zloto: [1664, 4260, 324, 488], bank: [1996, 4260, 324, 488], winyle: [2328, 4260, 324, 488], kebab: [4, 4756, 324, 488], pierogi: [336, 4756, 324, 488], menu: [668, 4756, 324, 488],
  filizanki: [2660, 2276, 610, 292], urlop: [3278, 2276, 610, 292], pieczywo: [2660, 2576, 610, 292], telefonistka: [3278, 2576, 610, 292], tramwaj: [2660, 2876, 610, 292], piwonie: [3278, 2876, 610, 292], opony: [2660, 3176, 610, 292], taxi: [3278, 3176, 610, 292], zwolnij: [2660, 3476, 610, 292], szynka: [3278, 3476, 610, 292], zakole: [2660, 3776, 610, 292], odwilz: [3278, 3776, 610, 292],
  epies: [4, 5252, 512, 342], einfo: [524, 5252, 512, 342], edzialka: [1044, 5252, 512, 342], equiz: [1564, 5252, 512, 342], edruzyna: [4, 5602, 512, 342], eplaza: [524, 5602, 512, 342], enoc: [1044, 5602, 512, 342],
  z1: [2660, 4076, 162, 228], z2: [2830, 4076, 162, 228], z3: [3000, 4076, 162, 228], z4: [3170, 4076, 162, 228], z5: [3340, 4076, 162, 228], z6: [3510, 4076, 162, 228], z7: [3680, 4076, 162, 228], z8: [3850, 4076, 162, 228], z9: [2660, 4312, 162, 228], z11: [2830, 4312, 162, 228], z13: [3000, 4312, 162, 228], z14: [3170, 4312, 162, 228], z15: [3340, 4312, 162, 228], z16: [3510, 4312, 162, 228],
  noc: [3060, 4, 152, 372], echo: [3220, 4, 152, 372], wiatr: [3380, 4, 152, 372], lalki: [3540, 4, 152, 372], projektor: [3700, 4, 152, 372], liscie: [3860, 4, 152, 372],
  pogoda: [2084, 5628, 488, 488], wniesiemy: [2580, 5628, 488, 488], rodzina: [3076, 5628, 488, 488], tydzien: [3572, 5510, 488, 488], obronione: [3060, 384, 488, 488], oko: [3556, 384, 488, 488], sezon: [3060, 880, 488, 488], wladek: [3556, 880, 488, 488], rogalik: [3060, 1376, 488, 488], bursztyn: [3556, 1376, 488, 488],
  wisla: [2660, 4548, 508, 1072], teatr: [3672, 4548, 406, 568], bociany: [3176, 4548, 240, 954], laka: [3424, 4548, 240, 954],
};

// Branża lokalu z jego nazwy: obrazy, spośród których witryna dostaje dwa różne (najlepiej 3–5 kandydatów).
const KINDS = [
  [/Lodziarnia/, ['lody', 'lody2', 'kawa2']], [/Pizzeria|Trattoria|Placka/, ['pizza', 'pizza2', 'menu']], [/Burger|Bułka|Kogut|Kebab|Wrap|Buła|Zapiekanki/, ['burger', 'kebab', 'pizza2']],
  [/^(Bar |Klub|Koktajle|Piwiarnia|Winiarnia)/, ['spritz', 'menu', 'bistro']], [/Piekarnia|Pieca|Pączk/, ['chleb', 'chleb2', 'kawa2']], [/Cukiernia/, ['lody', 'lody2', 'kawa2']], [/^Kaw|Palarnia|Café|Mała Czarna|Cezar|Kubek/, ['kawa', 'kawa2', 'chleb2']],
  [/Bistro|Kuchnia|Restauracja|Jadłodajnia|Oberża|Ramen|Pierogarnia/, ['bistro', 'menu', 'pierogi', 'spritz']], [/Butik|Moda|Atelier|Garderoba/, ['moda', 'moda2', 'koszula2']], [/Krawiec/, ['koszula', 'koszula2', 'moda']], [/Obuwie|Buty|Skóra|Szewc/, ['buty', 'buty2', 'koszula']],
  [/Salon Urody|Paznokcie|Drogeria/, ['krem', 'krem2', 'wlosy2']], [/Fryzjer|Barber|Włosów|Salon/, ['wlosy', 'wlosy2', 'krem2']], [/Optyk/, ['optyk', 'optyk2', 'zegarek']], [/Jubiler/, ['pierscionek', 'zloto', 'zegarek']], [/Zegarmistrz|Lombard/, ['zegarek', 'zegary', 'zloto']],
  [/Apteka|Gabinet (Szałwia|Mięta|Uśmiech|Lipowa|Melisa|Zdrówko|Pod Wagą)/, ['apteka', 'krem', 'rzeczy']], [/Gabinet|Studio/, ['krem', 'krem2', 'wlosy2']], [/Bank|Poczta/, ['bank', 'mieszkanie', 'podroz']], [/Kantor|Walut|Kiosk|Prasa/, ['podroz', 'winyle', 'bank']],
  [/Księgarnia|Antykwariat|Papiernia|Kartka/, ['ksiazki', 'winyle', 'rzeczy']], [/Telefony|Serwis|Foto|Ksero/, ['telefon', 'rzeczy', 'podroz']], [/Kwia/, ['kwiaty', 'kwiaty2', 'rzeczy']], [/Delikatesy|Sklepik|Spiżarnia|Warzywniak|Market|Super|Ropucha|Koszyk|Ważka/, ['warzywa', 'warzywa2', 'chleb2']],
  [/Impuls|Latawiec|Kuferek|Strych/, ['sport', 'podroz', 'koszula2']],
];
const OTHER = ['rzeczy', 'kwiaty2', 'winyle'];
export const tradeOf = (name) => (KINDS.find(([re]) => re.test(name)) ?? [0, OTHER])[1];
// Kartki na drzwiach pasujące tylko do niektórych lokali; pozostałe z KARTKI trafiają wszędzie.
const KARTKI_TYLKO = { z1: /Kuchnia|Restauracja|Bistro|Bar |Pizzeria|Trattoria|Burger|Pierogarnia|Ramen/, z4: /Butik|Moda|Obuwie|Buty/, z15: /Kaw|Bistro|Piekarnia|Café|Bułka|Kubek/, z14: /Księgarnia|Antykwariat|Papiernia|Sklepik|Kuferek|Strych/ };

// Nośniki z reklamą na stałe: [x, z, nazwa, numer]. Bierze ją nośnik oddalony najwyżej o 4 m. Numer: słup 0–3 duże, 4–8 małe; wiata i tablica 0–1; lokal 0 plansza, 1 wnętrze i szyld.
export const PINS = [];
// Pojedyncze wielkie nośniki. DOMY: plansze na Domach Centrum od północy na południe; czego brakuje, dobiera się samo z WIELKIE.
export const MIEJSCA = { szczyt: 'wisla', mural: 'bociany', czerwona: 'teatr', dach: 'urlop', hala1: 'tramwaj', hala2: 'filizanki', tarasy1: 'telefonistka', tarasy2: 'urlop', tarasy3: 'piwonie', tarasy4: 'moda' };
export const DOMY = [];
// Pary o podobnym układzie albo z tym samym zdjęciem: nie zawisną obok siebie.
export const PODOBNE = [];

// Wysokość (0 góra, 1 dół), na której zdjęcie branży ma motyw bez napisu; stąd bierze się poziomy wycinek na szyld. Bez wpisu obraz nie trafia na szyldy.
export const STRIP = { kwiaty2: 0.40, pizza2: 0.45, chleb2: 0.55, chleb: 0.40, burger: 0.60, rzeczy: 0.62, zegarek: 0.32, pierscionek: 0.52, lody2: 0.45, bistro: 0.63, spritz: 0.55, ksiazki: 0.68, krem: 0.30, optyk: 0.36, kawa: 0.62, wlosy: 0.35, buty: 0.35, koszula: 0.35, apteka: 0.42, moda: 0.25, telefon: 0.35, sport: 0.40 };
// Przy docinaniu z boków: 0 zostawia lewą krawędź, 1 prawą (tam jest napis), domyślnie środek.
export const SIDE = { urlop: 0, pieczywo: 1, telefonistka: 1, tramwaj: 1, piwonie: 1 };
// Obrazy na ekrany o proporcjach ok. 1,7:1, które znoszą docięcie, i środek poziomego wycinka z napisem (0 góra, 1 dół).
export const NARROW = ['pieczywo', 'lekko', 'telefonistka', 'skora', 'tramwaj', 'rozdzial', 'okulary', 'piwonie', 'owoce'].filter((n) => CELLS[n]);
export const MID = { urlop: 0.34, piwonie: 0.34, lekko: 0.32, skora: 0.32, rozdzial: 0.33, okulary: 0.36, owoce: 0.31 };

// Przydział bez powtórek: pamięta, co gdzie wisi, i daje obraz, którego najbliższa kopia jest najdalej.
const hung = new Map(), given = new Map(), twins = new Map(), put = (n, x, z) => { if (!hung.has(n)) hung.set(n, []); hung.get(n).push(x, z); };
const link = (a, b) => { if (!twins.has(a)) twins.set(a, []); twins.get(a).push(b); }; for (const [a, b] of PODOBNE) { link(a, b); link(b, a); }
for (const [x, z, n] of PINS) put(n, x, z);
const rnd = (x, z, k) => { const s = Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const far = (n, x, z) => { const l = hung.get(n) ?? []; let d = 1e9; for (let i = 0; i < l.length; i += 2) d = Math.min(d, Math.hypot(l[i] - x, l[i + 1] - z)); return d; };
export const pinAt = (x, z, nr = 0) => PINS.find((p) => (p[3] ?? 0) === nr && Math.hypot(p[0] - x, p[1] - z) < 4)?.[2];
export function hang(pool, x, z, nr = 0) {
  const key = `${pool[0]}|${pool.length}|${x.toFixed(1)}|${z.toFixed(1)}|${nr}`; if (given.has(key)) return given.get(key);
  let best = pinAt(x, z, nr), top = -1; if (!best || !CELLS[best]) { pool.forEach((n, i) => { let d = Math.min(far(n, x, z), 160); for (const t of twins.get(n) ?? []) d = Math.min(d, far(t, x, z) * 2); d += rnd(x, z, nr * 53 + i) * 24; if (d > top) { top = d; best = n; } }); put(best, x, z); }
  given.set(key, best); return best;
}
// Dwa obrazy do witryny (numery w BRANZE) i kartka na drzwi (numer w KARTKI, 63 = zwykła biała).
export function shopAds(name, x, z) {
  const own = tradeOf(name).filter((n) => BRANZE.includes(n)), a = hang(own, x, z, 0), rest = own.filter((n) => n !== a), b = rest.length ? hang(rest, x, z, 1) : a, notes = KARTKI.filter((n) => !KARTKI_TYLKO[n] || KARTKI_TYLKO[n].test(name));
  return [BRANZE.includes(a) ? BRANZE.indexOf(a) : BRANZE.indexOf(own[0]), BRANZE.includes(b) ? BRANZE.indexOf(b) : BRANZE.indexOf(own[0]), notes.length ? KARTKI.indexOf(hang(notes, x, z, 2)) : 63];
}
