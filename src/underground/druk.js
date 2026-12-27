// Wszystko, co w przejściu jest drukiem: witryny, szyldy, tablice kierunkowe, reklamy. Jedna tekstura rysowana kodem; nazwy lokali i marki są zmyślone.
import * as THREE from 'three';
import { ZNAK } from '../data/domy-centrum.js';
import { fotoFit, fotoPatch, fotoOn, fotoAt, NO_FOTO, LOOK } from '../world/grafiki.js';

const PX = 2048, PY = 3772, SW = 408, SH = 344, BH = 62;
export const SHOPS = [
  ['PRZELEWY GLOBUS', '#111317', '#ffe14a'], ['Delay', '#17202e', '#ffb52e'], ['KANTOR TALAR', '#0d3b2a', '#ffffff'], ['grapefruit', '#0b0b0b', '#ff6b3d'], ['KEBAB ZŁOTY RUSZT', '#7a1010', '#ffd98a'],
  ['Zimno Odradzam', '#dceef5', '#175a7a'], ['KWIATY MALWA', '#7b2a5a', '#ffffff'], ['OKULARY ZERKO', '#0f3c63', '#ffffff'], ['TANIA KSIĄŻKA', '#23303a', '#f4e7c8'], ['ZEGARKI · BATERIE', '#2b2b30', '#ffffff'],
  ['TOREBKI GALANT', '#3b2430', '#f2c9b8'], ['Ropucha', '#1f7a3a', '#ffffff'], ['KSERO · WYDRUKI', '#184a8c', '#ffffff'], ['BIELIZNA OLA', '#a63d62', '#ffffff'], ['PIEROGARNIA U ZOSI', '#8c2f1d', '#fff0c9'],
  ['LOMBARD SKARBIEC', '#101010', '#f0b429'], ['UPOMINKI SYRENKA', '#0c4a6e', '#ffe08a'], ['Rozmaz', '#f5f3f0', '#c1121f'], ['DO WYNAJĘCIA', '#6d6f70', '#e9e9e6'], ['ODZIEŻ MODNA PANI', '#22262b', '#ffffff'],
];
// Szyldy lokali: 20 pierwszych to nazwy z SHOPS, [nazwa, tło, napis, zdjęcie na szybie]. Towar za szybą wynika z nazwy: towarOf() w grafiki-dane.js. Sieci mają znak z atlasu grafik (ZNAK).
const WIECEJ = [
  ['Outmedio', '#d9261c', '#ffffff', null], ['KLUCZE · FLEKI · NOŻE', '#2a2c2e', '#ffd23f', 'szewc'], ['Epik', '#111111', '#ffffff', 'wi_epik'], ['RAJSTOPY IRENA', '#5a2147', '#f7dfe9', null], ['Pączki Blisko', '#e9dcc0', '#7a3b1f', 'wuzetka'],
  ['ETUI I KABLE', '#143c5a', '#ffffff', 'telefon'], ['Apteka Doza', '#1c6a62', '#f2fbf6', 'wi_doza'], ['CZAPKI I SZALE', '#3a3f2a', '#f3ecd2', 'hi_syrena'], ['Motto', '#ffd21f', '#1d3f8a', null], ['SKUP ZŁOTA', '#3a2708', '#ffd76a', 'pierscionek'],
  ['T-Meble', '#d4006e', '#ffffff', 'wi_tmeble'], ['HOT DOG 2 MINUTY', '#c8461c', '#fff3d0', 'burger'], ['Bank OKO', '#1c2f5c', '#ffffff', 'bank'], ['KWIATY DO PÓŁNOCY', '#27452f', '#ffe3ee', 'hi_saski'], ['PARASOLE', '#22334d', '#d9ecff', null],
  ['Upway', '#0f6b3a', '#ffd21f', 'wi_upway'], ['KOSMETYKI WERA', '#e9d3cf', '#7a2340', 'krem'], ['DRUGI OBIEG KSIĄŻKI', '#4a2f1d', '#f1e3c4', 'hi_zaluski'], ['Cośtam', '#6d1a2a', '#fff3df', 'wi_costam'], ['NAPRAWA TELEFONÓW', '#f2f2ee', '#16324a', 'spadl'],
  ['TYTOŃ · DOŁADOWANIA', '#33261c', '#f0d9a8', null], ['SOK Z POMARAŃCZY', '#ef8a1f', '#ffffff', null], ['BIŻUTERIA BŁYSK', '#1b1a24', '#e7d9ff', 'hi_slonce'], ['PLECAKI · WALIZKI', '#6b3a1c', '#fff0d8', 'podroz'], ['OKULARY OD RĘKI', '#d7e6ee', '#17415e', 'optyk2'],
];
// Zdjęcie branży na szybie każdego lokalu, w kolejności SHOPS (null = bez plakatu).
export const SHOP_FOTO = ['podroz', 'hi_kawa', 'zloto', 'wi_grapefruit', 'kebab', 'chleb', 'kwiaty', 'optyk', 'hi_zaluski', 'zegarek', 'moda', 'hi_hala', 'spadl', 'hi_syrena', 'pierogi', 'pierscionek', null, 'wi_rozmaz', null, 'koszula'];
const TABLICA = { 'PRZELEWY GLOBUS': 0, 'KANTOR TALAR': 1 }; // tablica na szybie: pole CELL.board
export const LOKALE = [...SHOPS.map(([n], i) => ({ name: n, foto: SHOP_FOTO[i], znak: ZNAK[n], tablica: TABLICA[n] })), ...WIECEJ.map(([n, , , foto]) => ({ name: n, foto, znak: ZNAK[n] }))];
export const SIGNS = [ // [strzałka z lewej, treść, strzałka z prawej]; pola [T] tramwaj, [A] autobus, [M] metro, [K] kolej, [W] winda
  ['', '[M] Metro Centrum   [K] Warszawa Śródmieście', '↑'], ['', '[T] Ochota   [T] Muranów   Rotunda', '↑'], ['←', '[T] Muranów   [W]', ''], ['', '[T] Mokotów   [A] Novotel', '→'], ['←', 'Rotunda   Pasaż Wiecha', ''], ['', 'al. Jerozolimskie   Nowy Świat', '→'],
  ['', '[A] Marszałkowska   Hoża', '↑'], ['←', '[T] Ochota   [W]', ''], ['', 'Hotel Metropol   al. Jerozolimskie', '→'], ['←', '[M] Metro Centrum', ''], ['', '[T] Praga   [W]', '↑'], ['', '[M] Metro Centrum', '↑'], ['', 'plac Centralny   Muzeum Sztuki', '↑'], ['', 'Marszałkowska   Złota', '↑'], ['', '[T] Ochota   Hotel Metropol', '↑'], ['', '[A] Novotel   Marszałkowska', '↑'],
];
const ADS = [['KEFIR ŁĄKA', 'prosto z chłodni', '#2f7fc4', '#ffffff', '#5fb35a'], ['SKOK NA WAKACJE', 'loty od jutra', '#ff7a2f', '#fff4d6', '#ffd23f'], ['TEATR POD MOSTEM', 'premiera w czerwcu', '#22133a', '#ffd6f0', '#c2437f'], ['RADIO PERON', 'gramy pod ziemią', '#0f6b5c', '#ffffff', '#f2c14e'], ['LODY SZRON', 'trzy gałki, dwie łyżki', '#f28cab', '#5b1230', '#fff1f5'], ['ZOO NOCĄ', 'soboty do 23', '#1c3b2b', '#f6e27a', '#6da34d']];

const shopCell = (i) => [(i % 5) * (SW + 1.6), Math.floor(i / 5) * (SH + 2), SW, SH], Y1 = 4 * (SH + 2);
const signCell = (i) => [(i % 2) * 1024, Y1 + Math.floor(i / 2) * (BH + 2), 1020, BH], Y2 = Y1 + Math.ceil(SIGNS.length / 2) * (BH + 2);
const wideCell = (i) => [(i % 3) * 682, Y2 + Math.floor(i / 3) * 172, 678, 168], Y3 = Y2 + 344, tallCell = (i) => [i * 250, Y3, 246, 340];
const bandCell = (i) => { if (i < 20) { const [x, y, w] = shopCell(i); return [x, y, w, 63]; } i -= 20; return [(i % 5) * (SW + 1.6), 2640 + Math.floor(i / 5) * 64, SW, 62]; };
export const CELL = { board: (i) => [2 + i * 246, 2968, 242, 276], band: bandCell, sign: signCell, wide: wideCell, half: (i) => { const [x, y, w, h] = wideCell(i); return [x + w * 0.19, y, w * 0.62, h]; }, tall: tallCell, plan: [1502, Y3, 270, 340], bankomat: [2, 3248, 240, 520], ekran: [246, 3248, 300, 220], instrukcja: [246, 3472, 300, 90], wc: (i) => [550 + i * 236, 3248, 232, 452], szyldWc: [1026, 3248, 620, 110], cennik: [1026, 3362, 150, 200], lift: [1900, Y3 + 64, 146, 200], white: [1902, Y3 + 270, 40, 40] };

// Front bankomatu bez ekranu i klawiatury, które mają własną bryłę w przejscie-drobne.js. Bank zmyślony, z listy w data/sieci.js.
function bankomatDruk(fill, font, text, g) {
  { const [X, Y, w, h] = CELL.bankomat; fill('#e9b514', X, Y, w, h); const c = g.createLinearGradient(X, 0, X + w, 0); c.addColorStop(0, 'rgba(70,45,0,.28)'); c.addColorStop(0.12, 'rgba(255,240,170,.18)'); c.addColorStop(0.8, 'rgba(0,0,0,0)'); c.addColorStop(1, 'rgba(70,45,0,.25)'); g.fillStyle = c; g.fillRect(X, Y, w, h);
    fill('#22452f', X, Y, w, 66); font(31, 800); text('BANKOMAT', X + w / 2, Y + 24, '#f0dc8a', w - 24); font(16, 700); text('Aligator Bank', X + w / 2, Y + 51, '#ffffff', w - 24); fill('#2b2412', X + 14, Y + 78, w - 28, 176); // ciemna wnęka ekranu i czytnika
    fill('#c9980a', X, Y + 330, w, 2); fill('#fbd65c', X, Y + 332, w, 1); g.strokeStyle = '#a87e06'; g.lineWidth = 2; g.strokeRect(X + 14, Y + 344, w - 28, 142); font(13, 700); text('Zasłoń dłonią klawiaturę', X + w / 2, Y + 364, '#3a2c05', w - 40); font(11, 500); text('Wypłata i wpłata przez całą dobę', X + w / 2, Y + 384, '#3a2c05', w - 40); text('Zgubiona karta? Zadzwoń na infolinię', X + w / 2, Y + 400, '#3a2c05', w - 40);
    g.strokeStyle = 'rgba(60,40,0,.35)'; g.lineWidth = 1; for (let i = 0; i < 26; i++) { const x = X + 16 + ((i * 73) % (w - 40)), y = Y + 262 + ((i * 97) % 240); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 + ((i * 31) % 16), y + ((i * 13) % 5) - 2); g.stroke(); } const b = g.createLinearGradient(0, Y + h - 70, 0, Y + h); b.addColorStop(0, 'rgba(40,30,20,0)'); b.addColorStop(1, 'rgba(40,30,20,.6)'); g.fillStyle = b; g.fillRect(X, Y + h - 70, w, 70); }
  { const [X, Y, w, h] = CELL.ekran; fill('#16402a', X, Y, w, h); fill('#0f2e1e', X, Y, w, 40); font(20, 800); text('Aligator Bank', X + 14, Y + 21, '#f0dc8a', 200, 'left'); font(15, 600); text('14:32', X + w - 14, Y + 21, '#dfeee4', 80, 'right'); font(24, 700); text('Dzień dobry!', X + w / 2, Y + 66, '#ffffff', w - 30); font(16, 500); text('Włóż kartę lub zbliż ją do czytnika', X + w / 2, Y + 92, '#cfe6d7', w - 30);
    [['Wypłata', 'Wpłata'], ['50 zł', '200 zł'], ['Stan konta', 'English']].forEach((q, i) => q.forEach((t, k) => { const x = X + (k ? w - 126 : 8), y = Y + 114 + i * 35; fill('#2f7a4d', x, y, 118, 28); font(15, 700); text(t, x + 59, y + 15, '#ffffff', 106); })); }
  { const [X, Y, w, h] = CELL.instrukcja; fill('#f4f2ea', X, Y, w, h); fill('#c8372d', X, Y, 8, h); font(17, 800); text('Uważaj na nakładki', X + 20, Y + 20, '#1a1a1a', w - 30, 'left'); font(14, 500); ['Coś odstaje od czytnika kart?', 'Nie wkładaj karty i powiadom ochronę.'].forEach((t, i) => text(t, X + 20, Y + 46 + i * 20, '#333333', w - 30, 'left')); }
}
// Skrzydła drzwi toalet (0 damska i dla osób na wózkach, 1 męska), podświetlany szyld i cennik.
function toaletyDruk(fill, font, text, g) {
  const glowa = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, ksztalt = (l) => { g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const osoba = (x, y, k, pani, c) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = c; glowa(0, -40, 9); if (pani) { ksztalt([[-9, -27], [9, -27], [22, 14], [-22, 14]]); g.fillRect(-9, 14, 7, 28); g.fillRect(2, 14, 7, 28); } else { g.fillRect(-14, -28, 28, 38); g.fillRect(-14, 10, 12, 34); g.fillRect(2, 10, 12, 34); } g.restore(); };
  const wozek = (x, y, k, c) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = g.strokeStyle = c; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; glowa(-4, -40, 8); g.beginPath(); g.moveTo(-4, -28); g.lineTo(-2, -2); g.lineTo(18, -2); g.lineTo(28, 24); g.moveTo(-3, -16); g.lineTo(14, -16); g.stroke(); g.beginPath(); g.arc(-2, 14, 20, -1.9, 1.5, true); g.stroke(); g.restore(); };
  for (const i of [0, 1]) { const [X, Y, w, h] = CELL.wc(i); fill('#d9dcda', X, Y, w, h); const c = g.createLinearGradient(X, 0, X + w, 0); c.addColorStop(0, 'rgba(0,0,0,.16)'); c.addColorStop(0.1, 'rgba(255,255,255,.12)'); c.addColorStop(1, 'rgba(0,0,0,.1)'); g.fillStyle = c; g.fillRect(X, Y, w, h);
    fill('#1c3f94', X + 36, Y + 70, w - 72, 118); if (i) osoba(X + w / 2, Y + 128, 1.02, false, '#ffffff'); else { osoba(X + w / 2 - 34, Y + 128, 1.02, true, '#ffffff'); wozek(X + w / 2 + 32, Y + 130, 0.95, '#ffffff'); } font(17, 700); text(i ? 'Męska' : 'Damska', X + w / 2, Y + 208, '#1a2a55', w - 40);
    g.strokeStyle = 'rgba(60,60,60,.3)'; g.lineWidth = 1; for (let k = 0; k < 24; k++) { const x = X + 12 + ((k * 61 + i * 17) % (w - 40)), y = Y + 226 + ((k * 89) % 150); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + ((k * 23) % 20), y + ((k * 11) % 7) - 3); g.stroke(); }
    for (let k = 0; k < 7; k++) { fill('#8f9492', X + 50, Y + 392 - k * 8, w - 100, 4); fill('#5d6260', X + 50, Y + 396 - k * 8, w - 100, 2); } }
  { const [X, Y, w, h] = CELL.szyldWc; fill('#1c3f94', X, Y, w, h); fill('#ffffff', X, Y + h - 6, w, 2); osoba(X + 56, Y + 56, 0.86, true, '#ffffff'); osoba(X + 108, Y + 56, 0.86, false, '#ffffff'); wozek(X + 162, Y + 57, 0.8, '#ffffff'); font(54, 800); text('Toalety', X + 214, Y + 56, '#ffffff', 220, 'left'); font(26, 500); text('6:00–23:00', X + w - 22, Y + 57, '#cfdcff', 160, 'right'); }
  { const [X, Y, w, h] = CELL.cennik; fill('#f4f3ee', X, Y, w, h); fill('#1c3f94', X, Y, w, 34); font(18, 800); text('CENNIK', X + w / 2, Y + 18, '#ffffff', w - 16); font(15, 600); [['Toaleta', '4 zł'], ['Umywalka', '2 zł'], ['Przewijak', '0 zł']].forEach(([a, b], i) => { text(a, X + 10, Y + 58 + i * 28, '#222222', 90, 'left'); text(b, X + w - 10, Y + 58 + i * 28, '#222222', 50, 'right'); fill('#c9c8c0', X + 10, Y + 71 + i * 28, w - 20, 1); }); font(12, 500); text('Monety, karta, telefon', X + w / 2, Y + 152, '#444444', w - 14); text('Czynne codziennie', X + w / 2, Y + 174, '#444444', w - 14); }
}

export function atlas() {
  const cv = document.createElement('canvas'); cv.width = PX; cv.height = PY; const g = cv.getContext('2d'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
  const font = (px, w = 700) => { g.font = `${w} ${px}px "Helvetica Neue", Arial, sans-serif`; }, fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const text = (s, x, y, c, max = 1e4, al = 'center') => { g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
  g.fillStyle = '#777'; g.fillRect(0, 0, PX, PY);
  const HUE = ['#c8372d', '#e0b12c', '#2f6db0', '#3b8f4a', '#efe9dc', '#8a4a9c', '#e57a2c', '#2b2f36', '#d9d2c2', '#b9476e'];
  const dot = (c, x, y, a, b = a) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const goods = { // tablice kursów w kantorze i przy przelewach: x, y, w, h
    kantor: (x, y, w, h) => { fill('#0c1410', x, y, w, h); font(17); [['USD', '3,58', '3,71'], ['EUR', '4,19', '4,31'], ['GBP', '4,84', '5,02'], ['CHF', '4,47', '4,63'], ['CZK', '0,16', '0,18'], ['UAH', '0,08', '0,09']].forEach((r, i) => r.forEach((t, j) => text(t, x + w * (0.2 + j * 0.3), y + 22 + i * (h / 7), j ? '#ff5a3c' : '#ffe08a'))); },
    przelewy: (x, y, w, h) => { fill('#ffe11f', x, y, w, h); font(21, 800); text('Przelewy', x + w / 2, y + 28, '#111', w - 8); text('za granicę', x + w / 2, y + 52, '#111', w - 8); for (let i = 0; i < 8; i++) { dot(pick(HUE), x + 18, y + 84 + i * 19, 6); fill('#333', x + 32, y + 81 + i * 19, 30 + rnd() * 50, 5); } },
  };
  SHOPS.forEach(([name, bg, fg], i) => { const [X, Y, w, h] = bandCell(i); fill(bg, X, Y, w, h); font(40, 800); if (!ZNAK[name]) text(name, X + w / 2, Y + 33, fg, w - 26); fill('rgba(255,255,255,.18)', X, Y, w, 3); });
  WIECEJ.forEach(([name, bg, fg], i) => { const [X, Y, w, h] = bandCell(20 + i); fill(bg, X, Y, w, h); font(40, [800, 600, 900][i % 3]); if (!ZNAK[name]) text(name, X + w / 2, Y + h / 2 + 2, fg, w - 26); fill('rgba(255,255,255,.18)', X, Y, w, 3); });
  goods.przelewy(...CELL.board(0)); goods.kantor(...CELL.board(1));
  const ICON = { T: ['#b3202a', 'tram'], A: ['#6a2a7c', 'bus'], M: ['#d22630', 'M'], K: ['#1d3f8f', 'kolej'], W: ['#1d4f9c', '⇅'] };
  SIGNS.forEach(([l, s, r], i) => {
    const [X, Y, w, h] = signCell(i); fill('#fbf3dc', X, Y, w, h); fill('#c9ccce', X, Y + h - 3, w, 3); font(46, 800); if (l) text(l, X + 36, Y + h / 2, '#20368a'); if (r) text(r, X + w - 36, Y + h / 2, '#20368a');
    const parts = s.split(/(\[\w\])/).filter(Boolean); font(34, 600); const W = parts.map((p) => (/^\[/.test(p) ? 50 : g.measureText(p).width)), sum = W.reduce((a, b) => a + b, 0), k = Math.min(1, (w - 150) / sum); let x = X + w / 2 - (sum * k) / 2;
    parts.forEach((p, j) => { const q = W[j] * k, m = /^\[(\w)\]/.exec(p); if (m) { const [c, t] = ICON[m[1]]; fill(c, x + 3, Y + 11, 42, 40); font(t.length > 2 ? 16 : 30, 800); text(t, x + 24, Y + 32, '#fff'); font(34, 600); } else text(p, x, Y + h / 2 + 2, '#2a3450', q, 'left'); x += q; });
  });
  const art = ([a, b, bg, fg, hi], X, Y, w, h, wide) => {
    g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); const gr = g.createLinearGradient(X, Y, X + w, Y + h); gr.addColorStop(0, bg); gr.addColorStop(1, hi); g.fillStyle = gr; g.fillRect(X, Y, w, h); g.globalAlpha = 0.16; for (let k = 0; k < 7; k++) dot(k % 2 ? hi : fg, X + w * rnd(), Y + h * rnd(), (wide ? h : w) * (0.1 + 0.28 * rnd())); g.globalAlpha = 1; font(wide ? 64 : 40, 900);
    if (wide) { text(a, X + w * 0.5, Y + h * 0.42, fg, w * 0.86); font(28, 600); text(b, X + w * 0.5, Y + h * 0.78, fg, w * 0.8); } else { a.split(' ').forEach((s, i) => text(s, X + w / 2, Y + 60 + i * 44, fg, w - 24)); dot(hi, X + w / 2, Y + h * 0.66, w * 0.24, h * 0.17); g.lineWidth = 6; g.strokeStyle = fg; g.stroke(); font(19, 600); text(b, X + w / 2, Y + h - 24, fg, w - 16); }
    g.restore();
  };
  ADS.forEach((a, i) => { art(a, ...wideCell(i), true); art(a, ...tallCell(i), false); });
  { // plan okolicy: uproszczony schemat ramion przejścia
    const [X, Y, w, h] = CELL.plan; fill('#f6f5ef', X, Y, w, h); fill('#20368a', X, Y, w, 40); font(19); text('PLAN PRZEJŚCIA', X + w / 2, Y + 21, '#fff', w - 20); g.strokeStyle = '#d0922e'; g.lineWidth = 15; g.lineJoin = 'round'; g.beginPath(); [[0.12, 0.28], [0.3, 0.34], [0.78, 0.34], [0.84, 0.66], [0.62, 0.74], [0.38, 0.8], [0.26, 0.64], [0.28, 0.36]].forEach(([a, b], i) => (i ? g.lineTo(X + a * w, Y + b * h) : g.moveTo(X + a * w, Y + b * h))); g.stroke();
    for (const [a, b] of [[0.3, 0.25], [0.7, 0.24], [0.84, 0.25], [0.93, 0.6], [0.9, 0.78], [0.66, 0.86], [0.36, 0.92], [0.22, 0.87], [0.13, 0.67]]) fill('#1f7a3a', X + a * w - 6, Y + b * h - 6, 12, 12); dot('#d22630', X + 0.12 * w, Y + 0.28 * h, 13); font(17, 800); text('M', X + 0.12 * w, Y + 0.28 * h + 1, '#fff'); }
  bankomatDruk(fill, font, text, g); toaletyDruk(fill, font, text, g);
  { const [X, Y, w, h] = CELL.lift; fill('#a9afb3', X, Y, w, h); fill('#6e757a', X + w / 2 - 1, Y, 2, h); for (let k = 0; k < 2; k++) fill('#39424a', X + 12 + (k * w) / 2, Y + 22, w / 2 - 24, h * 0.62); }
  fill('#fff', CELL.white[0] - 2, CELL.white[1] - 2, 44, 44);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Siatka z atlasu: prostokąty na ścianach (patrząc na ścianę, a jest po lewej) i świecące tablice.
export class Print {
  constructor() { this.p = []; this.n = []; this.t = []; this.g = []; this.f = []; this.i = []; }
  // foto = pole zdjęcia z fotoUv(); po wczytaniu atlasu grafik zastępuje rysunek z kodu.
  quad(P, n, [cx, cy, cw, ch], glow, f0 = 0, f1 = 1, foto = null) {
    const k = this.p.length / 3, e = 1.5, u = (f) => (cx + e + (cw - 2 * e) * f) / PX, v0 = 1 - (cy + ch - e) / PY, v1 = 1 - (cy + e) / PY, U = [[u(f0), v0], [u(f1), v0], [u(f1), v1], [u(f0), v1]];
    P.forEach((q, i) => { this.p.push(...q); this.n.push(...n); this.t.push(...U[i]); this.g.push(glow); this.f.push(...(foto ? fotoAt(foto, i % 3 ? f1 : f0, i > 1 ? 1 : 0) : NO_FOTO)); }); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  wall([ax, az], [bx, bz], y0, y1, cell, glow = 0, out = 0.02, f0, f1, foto) {
    const L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) return; const n = [-(bz - az) / L, 0, (bx - ax) / L], o = (x, y, z) => [x + n[0] * out, y, z + n[2] * out];
    this.quad([o(ax, y0, az), o(bx, y0, bz), o(bx, y1, bz), o(ax, y1, az)], n, cell, glow, f0, f1, foto && fotoOn(fotoFit(foto, L / (y1 - y0)), glow > 0.75 ? (L > 2 ? LOOK.EKRAN : LOOK.GABLOTA_DOL) : LOOK.FOLIA, ax, az));
  }
  mesh() {
    const g = new THREE.BufferGeometry(), A = (l, n) => new THREE.Float32BufferAttribute(l, n); g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.n, 3)); g.setAttribute('uv', A(this.t, 2)); g.setAttribute('glow', A(this.g, 1)); g.setAttribute('aFoto', A(this.f, 4)); g.setIndex(this.i); g.computeBoundingSphere();
    return new THREE.Mesh(g, (Print.material ??= material()));
  }
}
function material() {
  const m = new THREE.MeshLambertMaterial({ map: atlas() }); m.customProgramCacheKey = () => 'podziemia-druk';
  m.onBeforeCompile = (sh) => {
    fotoPatch(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vGlow;');
  };
  return m;
}
