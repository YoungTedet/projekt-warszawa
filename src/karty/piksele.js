// Pikselowe części ekranu partii (partia.js): mała karta, jej tył, ikonki pór i tło z panoramą Warszawy. Jeden piksel rysunku to --p pikseli ekranu.
import { KARTY } from './dane.js';
import { IDY, KROTKO } from './rysuj.js';
export const ARKUSZ = `${import.meta.env?.BASE_URL ?? '/'}img/karty/piksele.png`; // scripts/karty-piksele.py
const KOL = 8;
// Wielkość piksela rysunku na ekranie: cała liczba pikseli, więc krawędzie są ostre. Na Retinie i w małym oknie także połówki.
export function ustawPiksel(el) { const x = Math.min(innerHeight / 450, innerWidth / 620), s = (globalThis.devicePixelRatio || 1) >= 2 || x < 2 ? 2 : 1, p = Math.max(1, Math.floor(x * s + 0.2) / s); el.style.setProperty('--p', `${p}px`); el.style.setProperty('--arkusz', `url("${ARKUSZ}")`); return p; }
// Rysunek z liter: jedna litera to jeden piksel, spacja jest przezroczysta.
export const rysunek = (wiersze, barwy) => { const w = Math.max(...wiersze.map((l) => l.length)), d = {}; wiersze.forEach((l, y) => [...l].forEach((z, x) => { if (barwy[z]) d[z] = `${d[z] ?? ''}M${x} ${y}h1v1h-1z`; })); return `<svg class="px-rys" viewBox="0 0 ${w} ${wiersze.length}" style="--w:${w};--h:${wiersze.length}" shape-rendering="crispEdges" aria-hidden="true">${Object.entries(d).map(([z, s]) => `<path fill="${barwy[z]}" d="${s}"/>`).join('')}</svg>`; };
export const PORA = [
  rysunek(['    o    ', ' o     o ', '   ooo   ', '  ozzzo  ', 'o ozzzo o', '  ozzzo  ', '   ooo   ', ' o     o ', '    o    '], { o: '#e8781c', z: '#fee761' }),
  rysunek(['         ', '    o    ', ' o     o ', '   ooo   ', '  ozzzo  ', ' ozzzzzo ', 'ooooooooo', '  ccccc  ', '   ccc   '], { o: '#c8402c', z: '#feae34', c: '#e07a4a' }),
  rysunek(['   ooo   ', '  ozzo   ', ' ozzo    ', ' ozzo   o', ' ozzzo oo', ' ozzzzzzo', '  ozzzzo ', '   oooo  ', '         '], { o: '#4a4fa8', z: '#f4f0c0' }),
];
export const mala = (id, { sila = KARTY[id].s } = {}) => { const k = KARTY[id], i = IDY.indexOf(id), n = KROTKO[id] || k.n; return `<div class="px-karta w-k${k.t} px-r${k.r}"><i class="px-obraz" style="--x:${i % KOL};--y:${Math.floor(i / KOL)}"></i><b class="px-nazwa">${n}</b><em class="px-sila${sila > k.s ? ' px-plus' : sila < k.s ? ' px-minus' : ''}">${sila}</em></div>`; };
const WZOR = (() => { const l = []; for (let y = 0; y < 50; y++) { let s = ''; for (let x = 0; x < 36; x++) { const a = x - 17.5, b = y - 24.5, r = Math.hypot(a, b), wieza = Math.abs(a) < (y < 17 ? 1 : y < 21 ? 2 : y < 26 ? 4 : y < 33 ? 7 : 0) && y > 13 && y < 33; s += r < 13.2 ? (r > 11.8 ? 'n' : wieza ? 'n' : 'z') : (x + y) % 6 < 3 ? 'a' : 'b'; } l.push(s); } return l; })();
export const TYL = `<div class="px-karta px-tyl">${rysunek(WZOR, { a: '#c8283a', b: '#a81c34', n: '#262b44', z: '#fee761' })}</div>`;

// ---------- tło ----------
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], PALETY = [
  { niebo: ['#4aa8e8', '#7cc8f4', '#b4e4fc', '#e4f6fc'], chmura: '#ffffff', dal: '#a4c4dc', blok: '#7a9cbc', okno: '#a8c8e0', trawa: ['#58b04c', '#3e8948', '#8ad060'], bruk: ['#e4d0a0', '#d4bc88', '#c0a470'] },
  { niebo: ['#e86850', '#f48c58', '#fcb468', '#fce098'], chmura: '#fcd0a0', dal: '#d07868', blok: '#8c4858', okno: '#fcd878', trawa: ['#a08838', '#786830', '#c8a848'], bruk: ['#dca068', '#c88854', '#ac6c44'] },
  { niebo: ['#101430', '#1a2048', '#262e60', '#363e7c'], chmura: '#303870', dal: '#22284e', blok: '#0c1024', okno: '#fcd860', trawa: ['#1c4444', '#143434', '#2c5c50'], bruk: ['#343c68', '#2a3158', '#20264a'] },
];
// Maluje na płótnie w × h pikseli rysunku; niebo i miasto do wysokości `ziemia`, niżej trawnik i bruk placu.
export function tlo(plotno, w, h, nrPory, ziemia = 62) {
  plotno.width = w; plotno.height = h; const g = plotno.getContext('2d'), P = PALETY[nrPory], R = (k, x, y, a, b) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); }; let z = 7; const los = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < ziemia; y++) { const t = (y / ziemia) * (P.niebo.length - 1), i = Math.min(P.niebo.length - 2, Math.floor(t)), f = t - i; for (let x = 0; x < w; x++) { g.fillStyle = P.niebo[i + (f * 16 > BAYER[(y % 4) * 4 + (x % 4)] + 0.5 ? 1 : 0)]; g.fillRect(x, y, 1, 1); } }
  if (nrPory === 2) for (let i = 0; i < w / 9; i++) R(los() > 0.7 ? '#fcf8d8' : '#8088c0', los() * w, los() * ziemia * 0.6, 1, 1);
  for (let i = 0; i < w / 150; i++) { const x = los() * w, y = 5 + los() * 16; for (const [a, b, c] of [[4, 0, 14], [0, 3, 26], [-6, 6, 38]]) R(P.chmura, x + a, y + b, c, 3); }
  const okna = (x, y, a, b, krok = 4) => { for (let i = 2; i < a - 1; i += krok) for (let j = 3; j < b - 2; j += krok) if (los() > (nrPory === 2 ? 0.45 : 0.3)) R(P.okno, x + i, y + j, krok > 3 ? 2 : 1, 1); };
  for (let x = -4; x < w;) { const a = 10 + los() * 22, b = 8 + los() * 18; R(P.dal, x, ziemia - b, a, b); x += a + (los() > 0.7 ? 5 : 0); }
  const dom = (x, a, b, k) => { R(P.blok, x, ziemia - b, a, b); okna(x, ziemia - b, a, b, k); };
  for (let x = 0; x < w;) { const a = 16 + los() * 26, b = 6 + los() * 13; dom(x, a, b); x += a + 3 + los() * 16; }
  const srodek = Math.round(w * 0.5); // Pałac i wieżowce wokół niego
  const palac = (x) => { const y = (n) => ziemia - n; dom(x - 34, 68, 14, 3); dom(x - 20, 40, 21, 3); for (const s of [-34, 28]) R(P.blok, x + s, y(20), 6, 6); for (const s of [-18, 14]) { R(P.blok, x + s, y(27), 4, 7); } dom(x - 9, 18, 40, 3); R(P.blok, x - 7, y(44), 14, 5); R(P.okno, x - 2, y(43), 4, 3); R(P.blok, x - 4, y(49), 8, 6); R(P.blok, x - 2, y(53), 4, 5); R(P.blok, x - 0.5, y(61), 1, 9); };
  const varso = (x) => { dom(x, 15, 46, 3); R(P.blok, x + 2, ziemia - 50, 11, 5); R(P.blok, x + 11, ziemia - 60, 1, 11); }, zagiel = (x) => { for (let i = 0; i < 44; i++) { const s = Math.round(Math.sin((i / 44) * 2.6) * 6); R(P.blok, x + 8 - s, ziemia - i, 9 + s, 1); if (i % 3 === 1 && i > 3) for (let j = 1; j < 8 + s; j += 3) if (los() > 0.4) R(P.okno, x + 9 - s + j, ziemia - i, 1, 1); } };
  palac(srodek); varso(srodek - 82); zagiel(srodek - 118); dom(srodek + 52, 13, 34, 3); dom(srodek + 74, 17, 27, 3); dom(srodek - 56, 12, 29, 3);
  R(P.trawa[1], 0, ziemia, w, 12); for (let i = 0; i < w / 2.2; i++) { const x = los() * w, y = ziemia + los() * 10; R(P.trawa[los() > 0.5 ? 0 : 2], x, y, 1, 2); R(P.trawa[0], x + 1, y + 1, 1, 1); } R(P.trawa[1], 0, ziemia - 1, w, 1); for (let x = 0; x < w; x += 3) R(P.trawa[0], x, ziemia - 1 - (los() > 0.5), 1, 1);
  R(P.bruk[0], 0, ziemia + 12, w, h); R(P.bruk[2], 0, ziemia + 12, w, 1); for (let j = 0, y = ziemia + 13; y < h; j++) { const kr = 8 + j * 1.5; for (let i = -1; i < w / 24; i++) if (los() > 0.72) R(P.bruk[1], i * 24 + (j % 2) * 12, y, 23, kr); for (let x = (j % 2) * 12; x < w; x += 24) R(P.bruk[1], x - 1, y, 1, kr); y += kr; R(P.bruk[1], 0, y - 1, w, 1); }
}
