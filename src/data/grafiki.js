// Spis pól atlasu public/img/grafiki-y.webp i grafiki-c.webp (obrazy z AI, opis i polecenia w docs/grafiki.md). Bez three.js, bo czytają go też testy.
// Pole: [x, y, szerokość, wysokość] w pikselach od lewego górnego rogu.
// PLAKATY 2:3 (kultura, turystyka, kampanie miejskie), BRANZE 2:3 (witryny), WIELKIE 1:1 (fasady), SZEROKIE 2,1:1 (tablice), BANERY 2:5 (Pałac),
// wisla i teatr (ściany szczytowe), bociany i laka (murale 1:4).
export const SIZE = 4096;
export const PLAKATY = ['kino', 'jazz', 'lalka', 'beton', 'bieg', 'neony', 'cien', 'mazury', 'ogrod', 'hamlet', 'stacja', 'tatry', 'kran', 'krzeslo', 'smaki', 'ruch', 'koncert', 'sasiedzi', 'opera', 'baltyk', 'rower', 'dlaczego', 'ksiazka', 'nic'];
export const BRANZE = ['moda', 'koszula', 'buty', 'optyk', 'kawa', 'chleb', 'pierscionek', 'apteka', 'krem', 'ksiazki', 'telefon', 'kwiaty', 'sport', 'podroz', 'wlosy', 'lody', 'bistro', 'burger', 'pizza', 'spritz', 'warzywa', 'zegarek', 'mieszkanie', 'rzeczy'];
export const WIELKIE = ['lato', 'skora', 'skacz', 'rozdzial', 'okulary', 'fotel', 'bursztyn', 'tempo', 'rogalik', 'lekko', 'owoce', 'auto'];
export const SZEROKIE = ['filizanki', 'urlop', 'pieczywo', 'telefonistka', 'tramwaj', 'piwonie'];
export const BANERY = ['noc', 'echo', 'wiatr', 'lalki', 'projektor', 'liscie'];
// Zdjęcia branż leżą w równej siatce, bo shader witryny liczy ich położenie z numeru.
export const GRID = { x: 4, y: 4, w: 326, h: 490, dx: 334, dy: 498, cols: 8 };
export const CELLS = {
  kino: [3624, 4, 368, 558], jazz: [4, 2042, 368, 558], lalka: [4, 2608, 368, 558], beton: [4, 3174, 368, 558], bieg: [380, 2042, 368, 558], neony: [380, 2608, 368, 558], cien: [380, 3174, 368, 558], mazury: [756, 1498, 368, 558], ogrod: [1132, 1498, 368, 558], hamlet: [1508, 1498, 368, 558], stacja: [1884, 1498, 368, 558], tatry: [2260, 1498, 368, 558], kran: [2636, 1758, 368, 558], krzeslo: [3012, 1758, 368, 558], smaki: [3388, 1758, 368, 558], ruch: [756, 2324, 368, 558], koncert: [756, 2890, 368, 558], sasiedzi: [756, 3456, 368, 558], opera: [1132, 2064, 368, 558], baltyk: [1508, 2064, 368, 558], rower: [1884, 2064, 368, 558], dlaczego: [2260, 2064, 368, 558], ksiazka: [1132, 2630, 368, 558], nic: [1132, 3196, 368, 558],
  moda: [4, 4, 326, 490], koszula: [338, 4, 326, 490], buty: [672, 4, 326, 490], optyk: [1006, 4, 326, 490], kawa: [1340, 4, 326, 490], chleb: [1674, 4, 326, 490], pierscionek: [2008, 4, 326, 490], apteka: [2342, 4, 326, 490], krem: [4, 502, 326, 490], ksiazki: [338, 502, 326, 490], telefon: [672, 502, 326, 490], kwiaty: [1006, 502, 326, 490], sport: [1340, 502, 326, 490], podroz: [1674, 502, 326, 490], wlosy: [2008, 502, 326, 490], lody: [2342, 502, 326, 490], bistro: [4, 1000, 326, 490], burger: [338, 1000, 326, 490], pizza: [672, 1000, 326, 490], spritz: [1006, 1000, 326, 490], warzywa: [1340, 1000, 326, 490], zegarek: [1674, 1000, 326, 490], mieszkanie: [2008, 1000, 326, 490], rzeczy: [2342, 1000, 326, 490],
  lato: [1508, 3170, 478, 478], skora: [1896, 2630, 478, 478], skacz: [1994, 3116, 478, 478], rozdzial: [2382, 2630, 478, 478], okulary: [1994, 3602, 478, 478], fotel: [2480, 3116, 478, 478], bursztyn: [2480, 3602, 478, 478], tempo: [2868, 2324, 478, 478], rogalik: [3354, 2324, 478, 478], lekko: [2966, 2810, 478, 478], owoce: [3452, 2810, 478, 478], auto: [2966, 3296, 478, 478],
  filizanki: [3160, 906, 582, 276], urlop: [2676, 1190, 582, 276], pieczywo: [3266, 1190, 582, 276], telefonistka: [2676, 1474, 582, 276], tramwaj: [3266, 1474, 582, 276], piwonie: [4, 1758, 582, 276],
  noc: [4, 3740, 142, 348], echo: [154, 3740, 142, 348], wiatr: [304, 3740, 142, 348], lalki: [454, 3740, 142, 348], projektor: [604, 3740, 142, 348], liscie: [594, 1498, 142, 348],
  wisla: [2676, 4, 476, 1004], teatr: [1508, 2630, 380, 532], bociany: [3160, 4, 224, 894], laka: [3392, 4, 224, 894],
};

// Branża lokalu z jego nazwy: [zdjęcie na wystawie, zdjęcie na szybie], numery w BRANZE.
const T = (...n) => n.map((k) => BRANZE.indexOf(k)), KINDS = [
  [/Lodziarnia/, T('lody', 'kawa')], [/Pizzeria|Trattoria|Placka/, T('pizza', 'spritz')], [/Burger|Bułka|Kogut|Kebab|Wrap|Buła|Zapiekanki/, T('burger', 'pizza')],
  [/^(Bar |Klub|Koktajle|Piwiarnia|Winiarnia)/, T('spritz', 'bistro')], [/Piekarnia|Pieca|Pączk/, T('chleb', 'kawa')], [/Cukiernia/, T('lody', 'chleb')], [/^Kaw|Palarnia|Café|Mała Czarna|Cezar|Kubek/, T('kawa', 'chleb')],
  [/Bistro|Kuchnia|Restauracja|Jadłodajnia|Oberża|Ramen|Pierogarnia/, T('bistro', 'spritz')], [/Butik|Moda|Atelier|Garderoba/, T('moda', 'koszula')], [/Krawiec/, T('koszula', 'moda')], [/Obuwie|Buty|Skóra|Szewc/, T('buty', 'koszula')],
  [/Salon Urody|Paznokcie|Drogeria/, T('krem', 'wlosy')], [/Fryzjer|Barber|Włosów|Salon/, T('wlosy', 'krem')], [/Optyk/, T('optyk', 'ksiazki')], [/Jubiler/, T('pierscionek', 'zegarek')], [/Zegarmistrz|Lombard/, T('zegarek', 'pierscionek')],
  [/Apteka|Gabinet (Szałwia|Mięta|Uśmiech|Lipowa|Melisa|Zdrówko|Pod Wagą)/, T('apteka', 'krem')], [/Gabinet|Studio/, T('krem', 'wlosy')], [/Bank|Poczta/, T('mieszkanie', 'podroz')], [/Kantor|Walut|Kiosk|Prasa/, T('podroz', 'ksiazki')],
  [/Księgarnia|Antykwariat|Papiernia|Kartka/, T('ksiazki', 'rzeczy')], [/Telefony|Serwis|Foto|Ksero/, T('telefon', 'podroz')], [/Kwia/, T('kwiaty', 'rzeczy')], [/Delikatesy|Sklepik|Spiżarnia|Warzywniak|Market|Super|Ropucha|Koszyk|Ważka/, T('warzywa', 'chleb')],
  [/Impuls|Latawiec|Kuferek|Strych/, T('sport', 'podroz')],
], OTHER = T('rzeczy', 'kwiaty');
export const tradeOf = (name) => (KINDS.find(([re]) => re.test(name)) ?? [0, OTHER])[1];
// Wysokość (0 góra, 1 dół), na której zdjęcie branży ma motyw bez napisu; stąd bierze się poziomy wycinek na szyld.
export const STRIP = { moda: 0.42, koszula: 0.24, buty: 0.46, optyk: 0.47, kawa: 0.62, chleb: 0.62, pierscionek: 0.45, apteka: 0.60, krem: 0.62, ksiazki: 0.68, telefon: 0.52, kwiaty: 0.42, sport: 0.34, podroz: 0.45, wlosy: 0.36, lody: 0.42, bistro: 0.63, burger: 0.56, pizza: 0.42, spritz: 0.50, warzywa: 0.68, zegarek: 0.45, mieszkanie: 0.45, rzeczy: 0.62 };
// Przy docinaniu z boków: 0 zostawia lewą krawędź, 1 prawą (tam jest napis), domyślnie środek.
export const SIDE = { urlop: 0, pieczywo: 1, telefonistka: 1, tramwaj: 1, piwonie: 1 };
// Obrazy na ekrany o proporcjach ok. 1,7:1, które znoszą docięcie, i środek poziomego wycinka z napisem (0 góra, 1 dół).
export const NARROW = ['pieczywo', 'lekko', 'telefonistka', 'skora', 'tramwaj', 'rozdzial', 'okulary', 'piwonie', 'owoce'];
export const MID = { urlop: 0.34, piwonie: 0.34, lekko: 0.32, skora: 0.32, rozdzial: 0.33, okulary: 0.36, owoce: 0.31 };
// Numer plakatu dla nośnika w punkcie (x, z).
export const posterAt = (x, z) => { const s = Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233) * 43758.5453; return Math.floor((s - Math.floor(s)) * PLAKATY.length); };
