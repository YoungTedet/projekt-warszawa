// Wszystko, co w przejściu jest drukiem: witryny, szyldy, tablice kierunkowe, reklamy. Jedna tekstura rysowana kodem; nazwy lokali i marki są zmyślone.
import * as THREE from 'three';
import { ZNAK } from '../data/domy-centrum.js';
import { fotoFit, fotoPatch, fotoOn, fotoAt, NO_FOTO, LOOK } from '../world/grafiki.js';

const PX = 2048, PY = 2964, SW = 408, SH = 344, BH = 62;
export const SHOPS = [
  ['PRZELEWY GLOBUS', '#111317', '#ffe14a', 'przelewy'], ['Delay', '#17202e', '#ffb52e', 'prasa'], ['KANTOR TALAR', '#0d3b2a', '#ffffff', 'kantor'], ['grapefruit', '#0b0b0b', '#ff6b3d', 'gsm'], ['KEBAB ZŁOTY RUSZT', '#7a1010', '#ffd98a', 'bar'],
  ['Zimno Odradzam', '#dceef5', '#175a7a', 'pieczywo'], ['KWIATY MALWA', '#7b2a5a', '#ffffff', 'kwiaty'], ['OKULARY ZERKO', '#0f3c63', '#ffffff', 'optyk'], ['TANIA KSIĄŻKA', '#23303a', '#f4e7c8', 'ksiazki'], ['ZEGARKI · BATERIE', '#2b2b30', '#ffffff', 'zegarki'],
  ['TOREBKI GALANT', '#3b2430', '#f2c9b8', 'torebki'], ['Ropucha', '#1f7a3a', '#ffffff', 'spozywczy'], ['KSERO · WYDRUKI', '#184a8c', '#ffffff', 'ksero'], ['BIELIZNA OLA', '#a63d62', '#ffffff', 'odziez'], ['PIEROGARNIA U ZOSI', '#8c2f1d', '#fff0c9', 'bar'],
  ['LOMBARD SKARBIEC', '#101010', '#f0b429', 'kantor'], ['UPOMINKI SYRENKA', '#0c4a6e', '#ffe08a', 'pamiatki'], ['Rozmaz', '#f5f3f0', '#c1121f', 'kosmetyki'], ['DO WYNAJĘCIA', '#6d6f70', '#e9e9e6', 'zamkniete'], ['ODZIEŻ MODNA PANI', '#22262b', '#ffffff', 'odziez'],
];
// Szyldy lokali: 20 pierwszych to nazwy z SHOPS, dalsze dostają wnętrze z tej samej listy. [nazwa, tło, napis, numer wnętrza, zdjęcie na szybie]. Sieci mają znak z atlasu grafik (ZNAK).
const WIECEJ = [
  ['Outmedio', '#d9261c', '#ffffff', 1, 'gazetka'], ['KLUCZE · FLEKI · NOŻE', '#2a2c2e', '#ffd23f', 9, 'szewc'], ['Epik', '#111111', '#ffffff', 8, 'winyle'], ['RAJSTOPY IRENA', '#5a2147', '#f7dfe9', 13, null], ['Pączki Blisko', '#e9dcc0', '#7a3b1f', 5, 'wuzetka'],
  ['ETUI I KABLE', '#143c5a', '#ffffff', 3, 'telefon'], ['Apteka Doza', '#1c6a62', '#f2fbf6', 17, 'apteka'], ['CZAPKI I SZALE', '#3a3f2a', '#f3ecd2', 19, 'moda2'], ['Motto', '#ffd21f', '#1d3f8a', 1, null], ['SKUP ZŁOTA', '#3a2708', '#ffd76a', 2, 'pierscionek'],
  ['T-Meble', '#d4006e', '#ffffff', 3, 'wi_tmeble'], ['HOT DOG 2 MINUTY', '#c8461c', '#fff3d0', 14, 'fajrant'], ['Bank OKO', '#1c2f5c', '#ffffff', 2, 'bank'], ['KWIATY DO PÓŁNOCY', '#27452f', '#ffe3ee', 6, 'kwiaty2'], ['PARASOLE', '#22334d', '#d9ecff', 10, 'koszula2'],
  ['Upway', '#0f6b3a', '#ffd21f', 4, 'burger'], ['KOSMETYKI WERA', '#e9d3cf', '#7a2340', 17, 'krem'], ['DRUGI OBIEG KSIĄŻKI', '#4a2f1d', '#f1e3c4', 8, 'ksiazki'], ['Cośtam', '#6d1a2a', '#fff3df', 5, 'kawa'], ['NAPRAWA TELEFONÓW', '#f2f2ee', '#16324a', 3, 'spadl'],
  ['TYTOŃ · DOŁADOWANIA', '#33261c', '#f0d9a8', 1, null], ['SOK Z POMARAŃCZY', '#ef8a1f', '#ffffff', 11, 'warzywa'], ['BIŻUTERIA BŁYSK', '#1b1a24', '#e7d9ff', 9, 'zegary'], ['PLECAKI · WALIZKI', '#6b3a1c', '#fff0d8', 10, 'podroz'], ['OKULARY OD RĘKI', '#d7e6ee', '#17415e', 7, 'optyk2'],
];
// Zdjęcie branży na szybie każdego lokalu, w kolejności SHOPS (null = bez plakatu).
export const SHOP_FOTO = ['podroz', 'kawa2', 'zloto', 'wi_grapefruit', 'kebab', 'chleb', 'kwiaty', 'optyk', 'ksiazki', 'zegarek', 'moda', 'gazetka', 'spadl', 'moda2', 'pierogi', 'pierscionek', 'winyle', 'wi_rozmaz', null, 'koszula'];
export const LOKALE = [...SHOPS.map(([n, , , ], i) => ({ in: i, foto: SHOP_FOTO[i], znak: ZNAK[n] })), ...WIECEJ.map(([n, , , i, foto]) => ({ in: i, foto, znak: ZNAK[n] }))];
export const SIGNS = [ // [strzałka z lewej, treść, strzałka z prawej]; pola [T] tramwaj, [A] autobus, [M] metro, [K] kolej, [W] winda
  ['', '[M] Metro Centrum   [K] Warszawa Śródmieście', '↑'], ['', '[T] Ochota   [T] Muranów   Rotunda', '↑'], ['←', '[T] Muranów   [W]', ''], ['', '[T] Mokotów   [A] Novotel', '→'], ['←', 'Rotunda   Pasaż Wiecha', ''], ['', 'al. Jerozolimskie   Nowy Świat', '→'],
  ['', '[A] Marszałkowska   Hoża', '↑'], ['←', '[T] Ochota   [W]', ''], ['', 'Hotel Metropol   al. Jerozolimskie', '→'], ['←', '[M] Metro Centrum', ''], ['', '[T] Praga   [W]', '↑'], ['', '[M] Metro Centrum', '↑'], ['', 'plac Centralny   Muzeum Sztuki', '↑'], ['', 'Marszałkowska   Złota', '↑'], ['', '[T] Ochota   Hotel Metropol', '↑'], ['', '[A] Novotel   Marszałkowska', '↑'],
];
const ADS = [['KEFIR ŁĄKA', 'prosto z chłodni', '#2f7fc4', '#ffffff', '#5fb35a'], ['SKOK NA WAKACJE', 'loty od jutra', '#ff7a2f', '#fff4d6', '#ffd23f'], ['TEATR POD MOSTEM', 'premiera w czerwcu', '#22133a', '#ffd6f0', '#c2437f'], ['RADIO PERON', 'gramy pod ziemią', '#0f6b5c', '#ffffff', '#f2c14e'], ['LODY SZRON', 'trzy gałki, dwie łyżki', '#f28cab', '#5b1230', '#fff1f5'], ['ZOO NOCĄ', 'soboty do 23', '#1c3b2b', '#f6e27a', '#6da34d']];

const shopCell = (i) => [(i % 5) * (SW + 1.6), Math.floor(i / 5) * (SH + 2), SW, SH], Y1 = 4 * (SH + 2);
const signCell = (i) => [(i % 2) * 1024, Y1 + Math.floor(i / 2) * (BH + 2), 1020, BH], Y2 = Y1 + Math.ceil(SIGNS.length / 2) * (BH + 2);
const wideCell = (i) => [(i % 3) * 682, Y2 + Math.floor(i / 3) * 172, 678, 168], Y3 = Y2 + 344, tallCell = (i) => [i * 250, Y3, 246, 340];
const bandCell = (i) => { if (i < 20) { const [x, y, w] = shopCell(i); return [x, y, w, 63]; } i -= 20; return [(i % 5) * (SW + 1.6), 2640 + Math.floor(i / 5) * 64, SW, 62]; };
export const CELL = { shop: shopCell, band: bandCell, sign: signCell, wide: wideCell, half: (i) => { const [x, y, w, h] = wideCell(i); return [x + w * 0.19, y, w * 0.62, h]; }, tall: tallCell, plan: [1502, Y3, 270, 340], machine: [1776, Y3, 120, 270], exit: [1900, Y3, 146, 60], lift: [1900, Y3 + 64, 146, 200], white: [1902, Y3 + 270, 40, 40] };

export function atlas() {
  const cv = document.createElement('canvas'); cv.width = PX; cv.height = PY; const g = cv.getContext('2d'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
  const font = (px, w = 700) => { g.font = `${w} ${px}px "Helvetica Neue", Arial, sans-serif`; }, fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const text = (s, x, y, c, max = 1e4, al = 'center') => { g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
  g.fillStyle = '#777'; g.fillRect(0, 0, PX, PY);
  const HUE = ['#c8372d', '#e0b12c', '#2f6db0', '#3b8f4a', '#efe9dc', '#8a4a9c', '#e57a2c', '#2b2f36', '#d9d2c2', '#b9476e'];
  // Półka z towarem: rząd drobnych opakowań o losowej barwie.
  const shelf = (x, y, w, h, bw = 7, tall = 0.8) => { fill('#2a2622', x, y, w, h); for (let u = 2; u < w - bw; u += bw + 1) { const k = tall * (0.7 + 0.3 * rnd()), c = pick(HUE); fill(c, x + u, y + h - 3 - (h - 5) * k, bw, (h - 5) * k); fill('rgba(255,255,255,.35)', x + u + 1, y + h - 3 - (h - 5) * k * 0.65, bw - 2, 3); } fill('#6f675c', x, y + h - 3, w, 3); };
  const shelves = (n, bw, tall) => (x, y, w, h) => { for (let k = 0; k < n; k++) shelf(x, y + (h * k) / n, w, h / n, bw, tall); }, dot = (c, x, y, a, b = a) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const goods = { // wnętrze za szybą: x, y, w, h
    prasa: shelves(6, 13, 0.92), ksiazki: shelves(7, 4, 0.9), spozywczy: shelves(6, 8, 0.75), kosmetyki: shelves(7, 6, 0.6), pamiatki: shelves(6, 15, 0.7),
    gsm: (x, y, w, h) => { fill('#e9eceb', x, y, w, h); for (let i = 0; i < 40; i++) fill(pick(['#111', '#24324a', '#5c1f2b', '#e6e6e6', '#294d36']), x + 6 + (i % 5) * (w / 5), y + 6 + Math.floor(i / 5) * (h / 8), w / 5 - 12, h / 8 - 8); },
    zegarki: (x, y, w, h) => { fill('#d8d4ca', x, y, w, h); for (let i = 0; i < 48; i++) { const u = x + 12 + (i % 6) * (w / 6), v = y + 14 + Math.floor(i / 6) * (h / 8); dot(pick(['#222', '#b48b3a', '#8a8f94', '#6b2626']), u, v, 7); dot('#f4f2ec', u, v, 4.5); } },
    kwiaty: (x, y, w, h) => { fill('#24331f', x, y, w, h); for (let i = 0; i < 260; i++) dot(pick(['#d94c7a', '#f3d34a', '#fff', '#b23a3a', '#7f55b0', '#4f7a3a', '#6b9a48', '#e98a3c']), x + rnd() * w, y + h * (0.25 + 0.7 * rnd()), 3 + rnd() * 6); },
    pieczywo: (x, y, w, h) => { fill('#f0dfc0', x, y, w, h); for (let k = 1; k < 6; k++) { fill('#7a5230', x, y + (h * k) / 5 - 5, w, 5); for (let u = 8; u < w - 10; u += 17) dot(pick(['#b87434', '#c98a48', '#9b5c28', '#ddb070']), x + u, y + (h * k) / 5 - 13, 8, 6); } },
    bar: (x, y, w, h) => { fill('#3a2116', x, y, w, h); fill('#ffcf7d', x, y + 8, w, 5); fill('#201511', x, y + h * 0.62, w, h * 0.38); fill('#c9c4ba', x, y + h * 0.58, w, 8); for (let k = 0; k < 3; k++) { const u = x + 8 + k * (w / 3); fill('#1a1a1a', u, y + 22, w / 3 - 14, h * 0.26); for (let j = 0; j < 6; j++) fill(j % 2 ? '#ddd' : '#ffca4a', u + 6, y + 30 + j * 9, Math.max(2, (w / 3 - 30) * (0.5 + 0.5 * rnd())), 4); } dot('#8a4a22', x + w * 0.3, y + h * 0.48, 13, 30); },
    optyk: (x, y, w, h) => { fill('#e8eef2', x, y, w, h); for (let k = 0; k < 8; k++) { fill('#b9c7d1', x, y + (h * (k + 1)) / 8, w, 2); for (let u = 12; u < w - 10; u += 26) { g.strokeStyle = pick(['#222', '#7a3b1f', '#335', '#a33']); g.lineWidth = 2; for (const o of [0, 13]) { g.beginPath(); g.ellipse(x + u + o, y + (h * k) / 8 + 18, 6, 5, 0, 0, 7); g.stroke(); } } } },
    torebki: (x, y, w, h) => { fill('#e4d9cf', x, y, w, h); for (let i = 0; i < 20; i++) { const u = x + 6 + (i % 4) * (w / 4), v = y + 14 + Math.floor(i / 4) * (h / 5), c = pick(['#5b2d1e', '#1d1d20', '#a33a3a', '#c79a5b', '#38506b']); fill(c, u, v + 10, w / 4 - 12, h / 5 - 24); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(u + w / 8 - 6, v + 11, w / 16, Math.PI, 0); g.stroke(); } },
    odziez: (x, y, w, h) => { fill('#d9d5cd', x, y, w, h); for (const o of [0.06, 0.52]) { fill('#777', x, y + h * o, w, 3); for (let u = 3; u < w - 6; u += 9) fill(pick(HUE), x + u, y + h * o + 5, 7, h * (0.26 + 0.12 * rnd())); } },
    ksero: (x, y, w, h) => { fill('#dfe5ea', x, y, w, h); fill('#8b9299', x + w * 0.1, y + h * 0.45, w * 0.35, h * 0.55); fill('#3f464c', x + w * 0.1, y + h * 0.45, w * 0.35, 9); fill('#fff', x + w * 0.55, y + h * 0.15, w * 0.35, h * 0.3); },
    kantor: (x, y, w, h) => { fill('#0c1410', x, y, w, h); font(17); [['USD', '3,58', '3,71'], ['EUR', '4,19', '4,31'], ['GBP', '4,84', '5,02'], ['CHF', '4,47', '4,63'], ['CZK', '0,16', '0,18'], ['UAH', '0,08', '0,09']].forEach((r, i) => r.forEach((t, j) => text(t, x + w * (0.2 + j * 0.3), y + 22 + i * (h / 7), j ? '#ff5a3c' : '#ffe08a'))); },
    przelewy: (x, y, w, h) => { fill('#ffe11f', x, y, w, h); font(21, 800); text('Przelewy', x + w / 2, y + 28, '#111', w - 8); text('za granicę', x + w / 2, y + 52, '#111', w - 8); for (let i = 0; i < 8; i++) { dot(pick(HUE), x + 18, y + 84 + i * 19, 6); fill('#333', x + 32, y + 81 + i * 19, 30 + rnd() * 50, 5); } },
    zamkniete: (x, y, w, h) => { for (let k = 0; k < h; k += 7) { fill('#9a9c9c', x, y + k, w, 5); fill('#717474', x, y + k + 5, w, 2); } },
  };
  SHOPS.forEach(([name, bg, fg, kind], i) => {
    const [X, Y, w, h] = shopCell(i), band = 62; g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); fill(i % 3 === 1 ? '#3a3f45' : i % 7 === 4 ? '#7f8a90' : '#e6e6e2', X, Y, w, h);
    fill(bg, X, Y, w, band); font(40, 800); if (!ZNAK[name]) text(name, X + w / 2, Y + band / 2 + 2, fg, w - 26); fill('rgba(255,255,255,.18)', X, Y, w, 3);
    const top = Y + band + 9, H = h - band - 9 - 12, n = 3 + (i % 2), door = i % n; for (let k = 0; k < n; k++) {
      const u = X + 7 + (k * (w - 14)) / n, W = (w - 14) / n - 7, d = k === door; g.save(); g.beginPath(); g.rect(u, top, W, H); g.clip(); goods[kind](u, top, W, H);
      if (d && kind !== 'zamkniete') { fill('rgba(18,16,14,.55)', u, top, W, H); fill('#cfd3d5', u, top, 6, H); fill('#cfd3d5', u + W - 6, top, 6, H); fill('#f5f5f2', u + W - 18, top + H * 0.45, 5, 44); fill('#cfd3d5', u, top + H - 26, W, 26); if (i % 2) { fill('#1a7f37', u + W * 0.25, top + 22, W * 0.5, 22); font(13); text('OTWARTE', u + W / 2, top + 33, '#fff', W * 0.46); } }
      else if (kind !== 'zamkniete' && rnd() < 0.4) { const c = pick(HUE), hh = H * (0.3 + 0.35 * rnd()); fill(c, u, top + H - hh, W, hh); font(24, 800); text(pick(['PROMOCJA', '−50%', 'TANIEJ', 'NOWOŚĆ', '24 H']), u + W / 2, top + H - hh / 2, c === '#efe9dc' || c === '#d9d2c2' ? '#222' : '#fff', W - 12); }
      const gl = g.createLinearGradient(u, top, u + W, top + H); gl.addColorStop(0, 'rgba(255,255,255,.20)'); gl.addColorStop(0.35, 'rgba(255,255,255,.02)'); gl.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = gl; g.fillRect(u, top, W, H); g.restore();
    }
    g.restore();
  });
  WIECEJ.forEach(([name, bg, fg], i) => { const [X, Y, w, h] = bandCell(20 + i); fill(bg, X, Y, w, h); font(40, [800, 600, 900][i % 3]); if (!ZNAK[name]) text(name, X + w / 2, Y + h / 2 + 2, fg, w - 26); fill('rgba(255,255,255,.18)', X, Y, w, 3); });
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
  { const [X, Y, w, h] = CELL.machine; fill('#f0b90f', X, Y, w, h); fill('#1a1c20', X + 14, Y + 40, w - 28, 80); fill('#5aa0d8', X + 19, Y + 45, w - 38, 70); font(17, 800); text('BANKOMAT', X + w / 2, Y + 20, '#111'); fill('#222', X + 20, Y + 136, 34, 26); fill('#222', X + 66, Y + 136, 34, 46); fill('#3b3b3b', X + 20, Y + 206, w - 40, 34); }
  { const [X, Y, w, h] = CELL.exit; fill('#1c3f94', X, Y, w, h); font(24, 800); text('Toalety WC', X + w / 2, Y + h / 2, '#fff', w - 14); }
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
