// Druk stacji metra: tablice, kierunki, witryny lokali, reklamy i plan linii w jednym atlasie oraz tablice odjazdów rysowane na bieżąco.
// Nazwa stacji, linia i ulice są prawdziwe; nazwy lokali i reklamy zmyślone, bez cudzych logotypów.
import * as THREE from 'three';
import { CENTRUM_FRAME } from './metro-frame.js';
import { FotoBuilder, fotoFit, fotoOn, LOOK } from '../world/grafiki.js';
import { PLAKATY, SZEROKIE, hang } from '../data/grafiki.js';

const W = 2048, H = 3712, NAVY = '#1b3a73', PAPER = '#ecebe4', INK = '#16264d';
const F = (px, w = 500) => `${w} ${px}px "Helvetica Neue", Arial, sans-serif`;
const STOPS = ['Kabaty', 'Natolin', 'Imielin', 'Stokłosy', 'Ursynów', 'Służew', 'Wilanowska', 'Wierzbno', 'Racławicka', 'Pole Mokotowskie', 'Politechnika', 'Centrum', 'Świętokrzyska', 'Ratusz Arsenał', 'Dworzec Gdański', 'Plac Wilsona', 'Marymont', 'Słodowiec', 'Stare Bielany', 'Wawrzyszew', 'Młociny'];
const SHOPS = [['KSERO PASAŻ', '#e9c51f', '#1a1a1a', 'papier'], ['TELEFONY · SERWIS', '#d8362f', '#ffffff', 'szkło'], ['KSIĘGARNIA POD PERONEM', '#7c1f2d', '#fff3da', 'książki'], ['PUNKT INFORMACJI', '#c8202b', '#ffffff', 'biuro'], ['KWIATY STOKROTKA', '#2f7d4a', '#ffffff', 'kwiaty'], ['KRAWCOWA OD RĘKI', '#3a3f55', '#ffffff', 'ubrania'], ['OPTYK SOCZEWKA', '#1f6d8c', '#ffffff', 'szkło'], ['ODZIEŻ MODNA NITKA', '#17171a', '#f3efe6', 'ubrania']];
const ADS = 6; // pola reklam: w druku jest tylko czarna tafla, zdjęcie z atlasu gry kładzie na niej Prints

let atlas;
export function print() {
  if (atlas) return atlas;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), at = {}; let x = 0, y = 0, row = 0;
  g.fillStyle = '#888'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
  const queue = [], put = (...q) => queue.push(q); // układane na końcu od najwyższych, żeby nie marnować wierszy
  const place = (key, w, h, draw) => { if (x + w + 4 > W) { x = 0; y += row + 4; row = 0; } g.save(); g.translate(x + 2, y + 2); g.beginPath(); g.rect(-1, -1, w + 2, h + 2); g.clip(); draw(w, h); g.restore(); at[key] = [(x + 3) / W, 1 - (y + 1 + h) / H, (x + 1 + w) / W, 1 - (y + 3) / H, w / h]; x += w + 4; row = Math.max(row, h); };
  const fill = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); }, text = (s, a, b, c, f, al = 'left', max) => { g.font = f; g.fillStyle = c; g.textAlign = al; g.fillText(s, a, b, max); };
  const arrow = (a, b, r, dir, c) => { g.strokeStyle = c; g.lineWidth = r * 0.24; g.beginPath(); g.moveTo(a - dir * r, b); g.lineTo(a + dir * r, b); g.moveTo(a + dir * r * 0.25, b - r * 0.7); g.lineTo(a + dir * r, b); g.lineTo(a + dir * r * 0.25, b + r * 0.7); g.stroke(); };
  // Długa tablica na licu galerii: nazwa stacji, niżej sąsiednie i kierunek jazdy. d = 1: jazda w prawo.
  for (const [key, a, b, d] of [['nazwa-s', 'Świętokrzyska', 'Politechnika', 1], ['nazwa-n', 'Politechnika', 'Świętokrzyska', 1]]) put(key, 760, 128, (w, h) => { fill(NAVY, 0, 0, w, 88); fill('#e9e9e6', 0, 88, w, 40); text('Centrum', w / 2, 46, '#fff', F(62), 'center'); arrow(w - 50, 46, 26, d, '#fff'); text(a, 20, 109, INK, F(26)); text(b, w - 60, 109, INK, F(26), 'right'); arrow(w - 30, 109, 12, d, INK); });
  put('centrum', 300, 72, (w, h) => { fill(NAVY, 0, 0, w, h); text('Centrum', w / 2, h / 2 + 2, '#fff', F(46), 'center'); });
  put('tor1', 160, 72, (w, h) => { fill(NAVY, 0, 0, w, h); text('tor 1', w / 2, h / 2 + 2, '#fff', F(44), 'center'); }); put('tor2', 160, 72, (w, h) => { fill(NAVY, 0, 0, w, h); text('tor 2', w / 2, h / 2 + 2, '#fff', F(44), 'center'); });
  for (const d of [1, -1]) put(`wyjście${d}`, 420, 96, (w, h) => { fill(PAPER, 0, 0, w, h); text('wyjście', d > 0 ? 24 : w - 24, h / 2, INK, F(66), d > 0 ? 'left' : 'right'); arrow(d > 0 ? w - 60 : 60, h / 2 + 4, 34, d, INK); });
  const way = (key, lines, d) => put(key, 620, 136, (w, h) => { fill(PAPER, 0, 0, w, h); lines.forEach((s, i) => text(s, d > 0 ? w - 110 : 110, (h * (i + 0.5)) / lines.length + 2, INK, F(lines.length > 1 ? 44 : 54), d > 0 ? 'right' : 'left', 490)); arrow(d > 0 ? w - 54 : 54, h / 2, 34, d, INK); });
  way('jerozolimskie1', ['Al. Jerozolimskie', 'ul. Marszałkowska'], 1); way('jerozolimskie-1', ['Al. Jerozolimskie', 'ul. Marszałkowska'], -1); way('defilad1', ['Plac Defilad', 'Muzeum'], 1); way('defilad-1', ['Plac Defilad', 'Muzeum'], -1); way('mlociny1', ['kierunek Młociny'], 1); way('mlociny-1', ['kierunek Młociny'], -1); way('kabaty1', ['kierunek Kabaty'], 1); way('kabaty-1', ['kierunek Kabaty'], -1);
  // Świętokrzyska: numery wyjść i kierunki do linii.
  for (let i = 1; i <= 9; i++) put(`sw-wyjście${i}`, 420, 96, (w, h) => { fill(PAPER, 0, 0, w, h); text('wyjście', 24, h / 2, INK, F(62)); fill('#e0b41c', w - 100, 0, 100, h); text(String(i), w - 50, h / 2 + 4, '#1a1a1a', F(78, 700), 'center'); });
  const line = (key, w0, lines) => put(key, w0, 100, (w, h) => { fill(NAVY, 0, 0, w, h); let a = 14; for (const [s, c] of lines) { if (c) { fill(c, a, 14, 104, 72); text(s, a + 52, h / 2 + 3, '#fff', F(54, 800), 'center'); a += 124; } else { text(s, a, h / 2 + 3, '#fff', F(50)); a += g.measureText(s).width + 20; } } });
  line('sw-m1', 560, [['M1', '#2b59a8'], ['do pociągów']]); line('sw-m2', 560, [['M2', '#c9202c'], ['do pociągów']]); line('sw-doM1', 700, [['M1', '#2b59a8'], ['przejście, wyjścia 7–9']]); line('sw-doM2', 700, [['M2', '#c9202c'], ['przejście, wyjścia 1–6']]);
  // Peron M1 Świętokrzyskiej.
  put('sw-pas', 700, 40, (w, h) => { fill('#dcdcd6', 0, 0, w, h); text('Świętokrzyska', w / 2, h / 2 + 1, '#3a4a8a', F(30), 'center'); });
  put('sw-nazwa', 440, 92, (w, h) => { fill('#e4e4df', 0, 0, w, h); fill('#2b59a8', 0, 0, 14, h); text('Świętokrzyska', 34, h / 2 + 3, INK, F(54)); });
  put('sw-m2słup', 170, 100, (w, h) => { fill('#b8182a', 0, 0, w, h); text('M2', w / 2, 38, '#fff', F(58, 800), 'center'); text('zejście schodami', w / 2, 84, '#fff', F(18), 'center'); });
  put('sw-strzałka', 90, 300, (w, h) => { fill('#a7a39c', 0, 0, w, h); fill('#b8182a', 0, 200, w, 66); text('M2', w / 2, 236, '#fff', F(46, 800), 'center'); g.fillStyle = '#b8182a'; for (const y of [14, 78, 142]) { g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + 24, y + 40); g.lineTo(w / 2 - 24, y + 40); g.fill(); } });
  put('sw-antresola', 620, 100, (w, h) => { fill(NAVY, 0, 0, w, h); fill('#e0b41c', 0, 0, 14, h); text('wyjścia 1–9', 36, h / 2 + 3, '#fff', F(50)); fill('#c9202c', w - 280, 14, 104, 72); text('M2', w - 228, h / 2 + 3, '#fff', F(54, 800), 'center'); });
  put('sw-nazwa2', 520, 56, (w, h) => { fill('#f4f3ee', 0, 0, w, h); fill('#c9202c', 0, 0, w, 8); text('Świętokrzyska', w / 2, h / 2 + 6, INK, F(38), 'center'); });
  for (const n of ['1–4', '5–9']) put(`sw-wyjścia${n}`, 640, 96, (w, h) => { fill(PAPER, 0, 0, w, h); text('wyjścia', 24, h / 2, INK, F(62)); fill('#e0b41c', 270, 0, 150, h); text(n, 345, h / 2 + 4, '#1a1a1a', F(66, 700), 'center'); arrow(w - 70, h / 2, 34, 1, INK); });
  line('sw-doM1ł', 640, [['M1', '#2b59a8'], ['przejście na peron']]);
  // Pas liter na ścianie peronu M2: własna kompozycja z kół, łuków i pasów w czterech barwach, bez wzorowania liter na istniejących muralach.
  put('sw-litery', 1950, 170, (w, h) => {
    const Z = ['#d3202a', '#16171a', '#f4f1e8', '#f2c21a'], L = [...'ŚWIĘTOKRZYSKA'], n = L.length, a = w / n;
    L.forEach((l, i) => {
      const x0 = i * a, bg = Z[(i * 3 + 1) % 4], fg = Z[(i * 3 + 3) % 4], third = Z[(i * 3 + 2) % 4]; g.save(); g.beginPath(); g.rect(x0, 0, a + 1, h); g.clip(); fill(bg, x0, 0, a + 1, h); g.fillStyle = third;
      if (i % 4 === 0) { g.beginPath(); g.arc(x0 + a, h, a * 0.95, 0, 7); g.fill(); } else if (i % 4 === 1) for (let k = 0; k < 4; k++) g.fillRect(x0, 12 + k * 42, a, 16); else if (i % 4 === 2) { g.beginPath(); g.arc(x0 + a / 2, 0, a * 0.62, 0, 7); g.fill(); } else for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(x0 + 15 + q * 30, 17 + r * 34, 3 + r * 1.9, 0, 7); g.fill(); }
      text(l, x0 + a / 2, h / 2 + 8, fg, F(168, 900), 'center', a * 0.92); g.restore();
    });
  });
  put('winda', 150, 190, (w, h) => { fill('#f2cf1d', 0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 8; g.strokeRect(42, 22, 66, 92); g.beginPath(); g.moveTo(75, 34); g.lineTo(90, 58); g.lineTo(60, 58); g.fillStyle = '#1a1a1a'; g.fill(); g.beginPath(); g.moveTo(75, 102); g.lineTo(90, 78); g.lineTo(60, 78); g.fill(); text('winda', w / 2, 152, '#1a1a1a', F(42), 'center'); });
  // Tabliczki na drzwiach służbowych i nadruk kasety przywołania windy (przyciski i zamek dokłada stacje-drobne.js).
  [['wentylatornia', 'w środku mieszka wiatr'], ['rozdzielnia', 'nie dotykać, nawet z ciekawości'], ['magazyn mioteł', 'klucz ma dyżurny stacji']].forEach(([a, b], i) => put(`służbowe${i}`, 400, 120, (w, h) => { fill('#f4f3ee', 0, 0, w, h); fill('#c9202c', 0, 0, 74, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(37, 60, 24, 0, 7); g.fill(); fill('#c9202c', 21, 54, 32, 12); text(a, 90, 34, INK, F(34, 700), 'left', w - 102); text(b, 90, 67, '#444', F(20), 'left', w - 102); text('wstęp tylko dla obsługi', 90, 96, '#c9202c', F(20, 600), 'left', w - 102); }));
  put('kaseta', 156, 324, (w, h) => { fill('#c6c9ca', 0, 0, w, h); for (let i = 0; i < 90; i++) fill(i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.05)', 0, (i * 53) % h, w, 1.5); fill(NAVY, 12, 24, w - 24, 38); text('winda', w / 2, 44, '#fff', F(28, 600), 'center'); text('zamek serwisowy', w / 2, 300, '#444', F(13), 'center'); for (const [a, b] of [[0, 0], [0, 1], [12, 0], [24, 1], [24, 2], [36, 0], [48, 0], [48, 1], [60, 2]]) { g.fillStyle = '#7c8083'; g.beginPath(); g.arc(48 + a, 231 + b * 8, 2.6, 0, 7); g.fill(); } g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { const a = 40 + ((i * 37) % 80), b = 110 + ((i * 61) % 130); g.beginPath(); g.moveTo(a, b); g.lineTo(a + 12 - (i % 5) * 5, b + 7); g.stroke(); } });
  put('m', 190, 190, (w, h) => { fill('#c9202c', 0, 0, w, h); text('M', w / 2, h / 2 + 8, '#fff', F(170, 800), 'center'); });
  put('wc', 120, 190, (w, h) => { fill('#e8692a', 0, 0, w, h); arrow(60, 60, 34, -1, '#1a1a1a'); text('WC', w / 2, 140, '#1a1a1a', F(54), 'center'); });
  for (const s of ['Pasaż wschodni', 'Pasaż zachodni']) put(s, 300, 380, (w, h) => { fill(NAVY, 0, 0, w, h); text(s, w / 2, 32, '#fff', F(34), 'center'); SHOPS.forEach(([n, c], i) => { const a = 14 + (i % 2) * 140, b = 66 + Math.floor(i / 2) * 76; fill('#f3f3ef', a, b, 132, 64); fill(c, a + 8, b + 10, 34, 44); text(`${201 + i}`, a + 118, b + 32, '#333', F(20), 'right'); g.fillStyle = '#777'; for (let q = 0; q < 3; q++) g.fillRect(a + 50, b + 18 + q * 11, 34 - q * 7, 5); }); });
  put('linia', 1500, 210, (w, h) => { // plan linii M1
    fill('#f4f3ee', 0, 0, w, h); fill('#c9202c', 0, 0, 90, h); text('M1', 45, h / 2, '#fff', F(52, 700), 'center'); fill('#2b59a8', 120, 150, w - 160, 12);
    STOPS.forEach((s, i) => { const a = 130 + (i * (w - 190)) / (STOPS.length - 1), me = s === 'Centrum'; g.beginPath(); g.arc(a, 156, me ? 16 : 11, 0, 7); g.fillStyle = me ? '#c9202c' : '#fff'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#2b59a8'; g.stroke(); g.save(); g.translate(a + 2, 132); g.rotate(-0.62); text(s, 0, 0, INK, F(me ? 28 : 22, me ? 700 : 500)); g.restore(); });
  });
  put('rozkład', 260, 340, (w, h) => { fill('#f4f3ee', 0, 0, w, h); fill(NAVY, 0, 0, w, 48); text('Rozkład jazdy', 14, 26, '#fff', F(28, 600)); for (let i = 0; i < 20; i++) { text(String(5 + i > 23 ? i - 19 : 5 + i), 14, 66 + i * 13.5, '#c9202c', F(12, 700)); fill(i % 2 ? '#d9d8d1' : '#c9c8c1', 40, 61 + i * 13.5, 200 - ((i * 37) % 60), 8); } });
  put('evac', 200, 130, (w, h) => { fill('#1d8a4c', 0, 0, w, h); text('wyjście', w / 2, 44, '#fff', F(38), 'center'); text('ewakuacyjne', w / 2, 90, '#fff', F(28), 'center'); });
  put('bilety', 390, 630, (w, h) => { // front automatu; ramkę ekranu, czytnik i kieszeń dokłada automat() w metro-build.js
    const sr = g.createLinearGradient(0, 0, w, 0); sr.addColorStop(0, '#a4a8aa'); sr.addColorStop(0.5, '#c6cacb'); sr.addColorStop(1, '#9da1a3'); g.fillStyle = sr; g.fillRect(0, 0, w, h); fill('#c9202c', 0, 0, w, 72); text('Bilety', 24, 39, '#fff', F(50, 700)); text('tickets', w - 24, 41, '#ffd9d9', F(26), 'right');
    fill('#101a2c', 40, 90, 310, 240); fill('#2b59a8', 40, 90, 310, 40); text('Wybierz bilet', 54, 111, '#fff', F(22, 600)); text('12:47', 338, 111, '#cfe0ff', F(20), 'right');
    [['jednorazowy', '20 lub 75 minut', '#2f8f5b'], ['dobowy', 'cały dzień', '#d98a1a'], ['3 dni', 'na dłuższy spacer', '#b8324a'], ['doładuj kartę', 'przyłóż do czytnika', '#5a4fa8']].forEach(([a, b, c], i) => { const u = 50 + (i % 2) * 150, v = 140 + (i >> 1) * 74; fill(c, u, v, 140, 66); text(a, u + 10, v + 24, '#fff', F(19, 700), 'left', 122); text(b, u + 10, v + 48, '#f2f2f2', F(13), 'left', 122); });
    text('PL', 64, 308, '#fff', F(18, 700)); text('EN', 104, 308, '#8fa3c4', F(18)); text('UA', 144, 308, '#8fa3c4', F(18)); text('dotknij ekranu', 338, 308, '#8fd0ff', F(16), 'right');
    fill('#2a2a2d', 44, 352, 92, 60); fill('#8d9294', 84, 362, 6, 34); text('monety', 90, 426, '#26282b', F(14), 'center'); fill('#2a2a2d', 150, 352, 86, 60); fill('#57d08a', 158, 360, 70, 5); fill('#08090a', 160, 380, 66, 9); text('banknoty', 193, 426, '#26282b', F(14), 'center'); text('karta', 298, 426, '#26282b', F(14), 'center');
    fill('#17181a', 60, 500, 270, 70); fill('#2c2f32', 60, 500, 270, 8); text('bilet i reszta', w / 2, 484, '#26282b', F(18, 600), 'center'); text('automat nie wydaje porad', w / 2, 592, '#5b6063', F(12), 'center');
    for (let i = 0; i < 46; i++) { const q = (n) => { const v = Math.sin(i * 12.99 + n * 78.23) * 43758.5; return v - Math.floor(v); }; g.save(); g.translate(q(1) * w, 340 + q(2) * 280); g.rotate((q(3) - 0.5) * 1.8); fill(q(4) > 0.5 ? 'rgba(240,244,245,0.35)' : 'rgba(30,32,34,0.25)', 0, 0, 8 + q(5) * 46, 1.2); g.restore(); }
  });
  let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, tone = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  SHOPS.forEach(([name, bg, fg, kind], i) => {
    put(`szyld${i}`, 640, 84, (w, h) => { fill(bg, 0, 0, w, h); text(name, w / 2, h / 2 + 2, fg, F(46, 700), 'center', w - 30); });
    put(`lokal${i}`, 500, 260, (w, h) => { // wnętrze za szybą: ściana, regały z towarem, lada
      const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#fff6e2'); v.addColorStop(1, '#a89c86'); g.fillStyle = v; g.fillRect(0, 0, w, h); for (let a = 0; a < 4; a++) fill('#fffdf4', 30 + a * 124, 6, 70, 9);
      for (let r = 0; r < 4; r++) { fill('#7d705c', 8, 62 + r * 44, w - 16, 5); let a = 12; while (a < w - 26) { const b = 8 + rnd() * (kind === 'ubrania' ? 16 : 22), c = 16 + rnd() * 20, hue = kind === 'kwiaty' ? [340, 45, 120, 280][Math.floor(rnd() * 4)] : rnd() * 360; if (rnd() > 0.12) fill(tone(hue, kind === 'papier' || kind === 'biuro' ? 12 : 45, 34 + rnd() * 36), a, 62 + r * 44 - c, b, c); a += b + 3; } }
      fill('#5e4c3a', w * 0.55, h - 70, w * 0.4, 70); fill('#cfc3ac', w * 0.54, h - 76, w * 0.42, 9); fill('rgba(30,34,40,.75)', w * 0.7, h - 118, 26, 44); g.beginPath(); g.arc(w * 0.7 + 13, h - 128, 11, 0, 7); g.fillStyle = '#6b4a38'; g.fill();
    });
  });
  for (let i = 0; i < ADS; i++) { put(`reklama${i}`, 50, 28, (w, h) => fill('#0b0b0d', 0, 0, w, h)); put(`ekran${i}`, 30, 52, (w, h) => fill('#0b0b0d', 0, 0, w, h)); }
  put('pasaż', 620, 200, (w, h) => { fill('#f3f1ea', 0, 0, w, h); text('PASAŻ HANDLOWY', w / 2, 46, '#c01f2a', F(56, 800), 'center', w - 30); SHOPS.slice(0, 6).forEach(([n, c], i) => { fill(c, 30 + i * 96, 96, 80, 80); g.fillStyle = '#fff'; g.beginPath(); g.arc(70 + i * 96, 136, 20, 0, 7); g.fill(); }); });
  put('moda', 700, 330, (w, h) => { fill('#0b0b0d', 0, 0, w, h); text('ULICA MODY', w / 2, 92, '#e9e6df', '500 74px Georgia, serif', 'center'); for (let i = 0; i < 5; i++) { const a = 90 + i * 130, c = ['#b3202c', '#d9d4c8', '#b3202c', '#5d6a86', '#b3202c'][i]; g.fillStyle = '#c99c7f'; g.beginPath(); g.arc(a, 168, 11, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(a - 9, 180); g.lineTo(a + 9, 180); g.lineTo(a + 32, 268); g.lineTo(a - 32, 268); g.fill(); g.fillStyle = '#c99c7f'; g.fillRect(a - 9, 268, 5, 40); g.fillRect(a + 4, 268, 5, 40); } });
  queue.sort((a, b) => b[2] - a[2]).forEach((q) => place(...q)); if (y + row > H) console.warn('metro-print: atlas za mały', y + row);
  for (let i = 0; i < ADS; i++) at[`reklama${i}`].ad = at[`ekran${i}`].ad = true;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (atlas = { t, at, ads: ADS, shops: SHOPS.length });
}

// Tablice odjazdów: dwa pola jedno pod drugim, po jednym na kierunek.
export class Boards {
  constructor() { this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 400; this.t = new THREE.CanvasTexture(this.cv); this.t.userData.zmienna = true; this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4; this.last = ''; }
  update(sim, tracks) {
    const fmt = (v) => (v < 1 ? '' : v < 180 ? `${Math.floor(v / 60)}:${String(Math.floor((v % 60) / 10) * 10).padStart(2, '0')}` : `${Math.round(v / 60)} min`), rows = tracks.map((k, i) => sim.next(i).map(fmt)), now = new Date(), hm = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`, key = rows.join() + hm;
    if (key === this.last) return; this.last = key; const g = this.cv.getContext('2d'); g.textBaseline = 'middle';
    tracks.forEach((k, i) => {
      const y = i * 200; g.fillStyle = '#07101f'; g.fillRect(0, y, 512, 200); g.fillStyle = '#12305e'; g.fillRect(0, y + 148, 512, 52);
      rows[i].forEach((v, j) => { const c = j ? '#f4e9b8' : '#ffd84a'; g.fillStyle = c; g.font = F(50, 600); g.textAlign = 'left'; g.fillText(v || 'stoi', 16, y + 42 + j * 66); g.fillText(k.to, 236, y + 42 + j * 66); g.fillStyle = c; g.fillRect(182, y + 26 + j * 66, 34, 26); g.fillStyle = '#07101f'; g.fillRect(187, y + 31 + j * 66, 24, 9); });
      g.fillStyle = '#fff'; g.font = F(30); g.textAlign = 'left'; g.fillText(`M1  tor ${k.dir > 0 ? 2 : 1}`, 16, y + 175); g.textAlign = 'right'; g.fillText(hm, 496, y + 175);
    });
    this.t.needsUpdate = true;
  }
}

// Zbiór prostokątów z atlasu; glow = własne światło (reklamy na ekranach, kasetony).
export class Prints {
  constructor(frame = CENTRUM_FRAME) { this.f = frame; this.p = []; this.n = []; this.uv = []; this.g = []; this.i = []; this.foto = null; }
  // Zdjęcie w pełnym kadrze; poziome bywa szersze niż pole, więc u góry i u dołu zostaje czarny pas gabloty.
  ad(c, n, w, h) {
    const wide = w > h, H = wide ? Math.min(h, w / 2.09) : h, name = hang(wide ? SZEROKIE : PLAKATY, c[0], c[2] + 1e4, 60), rx = n[1], rz = -n[0], o = (a, d) => [c[0] + n[0] * 0.012 + (rx * a * w) / 2, c[1] + (d * H) / 2, c[2] + n[1] * 0.012 + (rz * a * w) / 2];
    (this.foto ??= new FotoBuilder()).quad([o(-1, -1), o(1, -1), o(1, 1), o(-1, 1)], [n[0], 0, n[1]], fotoOn(fotoFit(name, w / H), LOOK.GABLOTA_DOL, c[0], c[2]), 2.5);
  }
  // Środek c = [x, y, z], normalna n = [nx, nz], szerokość i wysokość w metrach.
  put(uv, c, n, w, h, glow = 0) {
    if (uv.ad) this.ad(c, n, w, h);
    const b = this.p.length / 3, rx = n[1], rz = -n[0], hw = w / 2, hh = h / 2;
    for (const [a, d, u, v] of [[-1, -1, uv[0], uv[1]], [1, -1, uv[2], uv[1]], [1, 1, uv[2], uv[3]], [-1, 1, uv[0], uv[3]]]) { this.p.push(c[0] + rx * a * hw, c[1] + d * hh, c[2] + rz * a * hw); this.n.push(n[0], 0, n[1]); this.uv.push(u, v); this.g.push(glow); }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // Tablica w układzie stacji: side 's1'/'s0' = czytana od południa/północy, 't1'/'t0' = od wschodu/zachodu.
  sign(uv, s, t, y, side, h, glow = 0, w = h * (uv[4] ?? 1)) { const { P, along, across } = this.f, [x, z] = P(s, t), v = side[0] === 's' ? along(s) : across(s), k = side[1] === '1' ? 1 : -1; this.put(uv, [x, y, z], [v[0] * k, v[1] * k], w, h, glow); }
  mesh(map, name) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.g, 1)); g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.MeshLambertMaterial({ map }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;'); };
    m.customProgramCacheKey = () => 'metro druk'; const o = new THREE.Mesh(g, m); o.name = name; if (this.foto) { const f = this.foto.mesh('metro reklamy'); delete f.userData.lod; o.add(f); } return o;
  }
}
