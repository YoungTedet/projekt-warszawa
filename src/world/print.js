import * as THREE from 'three';
import { worldUniforms } from './shared.js';
import { fotoPatch, fotoAt, NO_FOTO } from './grafiki.js';

// Wszystko, co na ulicy jest zadrukowane: znaki drogowe, tablice z nazwami ulic, plakaty, rozkłady jazdy. Jeden atlas rysowany w kodzie.
// Własny krój kreskowy w duchu warszawskiego systemu informacji: linia bazowa y = 0, litera x ma wysokość 5, wersalik 7,2.
const a = 'M0-2.5A1.7 2.5 0 1 1 3.4-2.5A1.7 2.5 0 1 1 0-2.5', o = 'M0-2.5A1.75 2.5 0 1 1 3.5-2.5A1.75 2.5 0 1 1 0-2.5', c = 'M3.1-4.3A1.75 2.5 0 1 0 3.1-.7', e = 'M0-2.6H3.4A1.7 2.5 0 1 0 2.9-.8', n = 'M0-5V0M0-3.2A1.6 1.8 0 0 1 3.2-3.2V0', z = 'M0-4.7H3L0-.3H3.1', s = 'M2.8-4.1A1.5 1.3 0 0 0 .2-3.7C.2-2.2 3-2.9 3-1.3A1.5 1.35 0 0 1 0-.9', O = 'M0-3.6A2.2 3.6 0 1 1 4.4-3.6A2.2 3.6 0 1 1 0-3.6', S = 'M3.4-6A1.75 1.8 0 0 0 .2-5.2C.2-3.1 3.7-4.2 3.7-1.8A1.8 1.85 0 0 1 0-1.3', P = 'M0 0V-7H1.8A1.8 1.9 0 0 1 1.8-3.2H0', Z = 'M0-6.9H3.8L0-.3H3.9', acute = 'M1.5-6.1L2.4-7.4', Acute = 'M1.8-8.2L2.7-9.3';
const GLYPH = {
  a: [3.4, `${a}M3.4-5V0`], ą: [3.4, `${a}M3.4-5V0C2.6.7 2.7 1.8 3.8 1.7`], b: [3.4, `${a}M0-7.3V0`], c: [3.1, c], ć: [3.1, c + acute], d: [3.4, `${a}M3.4-7.3V0`], e: [3.4, e], ę: [3.4, `${e}C1.8.4 1.9 1.7 3 1.6`], f: [2.3, 'M.9 0V-6A1.2 1.2 0 0 1 2.4-7.1M0-4.8H2.2'],
  g: [3.4, `${a}M3.4-5V.5A1.7 1.6 0 0 1 .2 1.2`], h: [3.2, 'M0-7.3V0M0-3.2A1.6 1.8 0 0 1 3.2-3.2V0'], i: [0, 'M0-5V0M0-7.1V-6.5'], j: [0.5, 'M.5-5V.8A1.2 1.2 0 0 1-.7 2M.5-7.1V-6.5'], k: [3.2, 'M0-7.3V0M3-5L.2-2.2M1-3L3.2 0'], l: [0, 'M0-7.3V0'], ł: [0.4, 'M.2-7.3V0M-.8-3.1L1.2-4.5'],
  m: [5.4, 'M0-5V0M0-3.3A1.35 1.7 0 0 1 2.7-3.3V0M2.7-3.3A1.35 1.7 0 0 1 5.4-3.3V0'], n: [3.2, n], ń: [3.2, n + acute], o: [3.5, o], ó: [3.5, o + acute], p: [3.4, `${a}M0-5V2.1`], r: [2, 'M0-5V0M0-3A1.7 1.9 0 0 1 2-4.8'], s: [3, s], ś: [3, s + acute], t: [2.3, 'M.9-6.6V-1.2A1.1 1.1 0 0 0 2.3-.2M0-4.8H2.2'],
  u: [3.2, 'M0-5V-1.8A1.6 1.8 0 0 0 3.2-1.8M3.2-5V0'], v: [3.4, 'M0-5L1.7 0L3.4-5'], w: [5.2, 'M0-5L1.3 0L2.6-5L3.9 0L5.2-5'], x: [3, 'M0-5L3 0M3-5L0 0'], y: [3.4, 'M0-5L1.7-.2M3.4-5L1.4 1.2L.2 2'], z: [3.1, z], ź: [3.1, z + acute], ż: [3.1, `${z}M1.6-7V-6.4`],
  A: [4.6, 'M0 0L2.3-7L4.6 0M.8-2.4H3.8'], B: [3.7, 'M0 0V-7H1.8A1.7 1.65 0 0 1 1.8-3.7H0M1.8-3.7A1.85 1.85 0 0 1 1.8 0H0'], C: [4, 'M3.9-5.6A2.15 3.6 0 1 0 3.9-1.5'], D: [4.1, 'M0 0V-7H1.4A2.7 3.5 0 0 1 1.4 0Z'], E: [3.3, 'M3.2-7H0V0H3.3M0-3.7H2.8'], F: [3, 'M3.2-7H0V0M0-3.6H2.7'], G: [4.1, 'M3.9-5.7A2.15 3.6 0 1 0 4.1-2V-3.3H2.4'], H: [4, 'M0-7.2V0M4-7.2V0M0-3.7H4'], I: [0, 'M0-7.2V0'], J: [2.2, 'M2.2-7.2V-1.8A1.3 1.8 0 0 1-.3-1.2'],
  K: [3.9, 'M0-7.2V0M3.7-7.2L0-3M1.2-4.2L3.9 0'], L: [3.1, 'M0-7.2V-.3H3.2'], Ł: [3.1, 'M0-7.2V-.3H3.2M-1-2.9L1.6-4.6'], M: [4.8, 'M0 0V-7L2.4-2L4.8-7V0'], N: [4, 'M0 0V-7L4 0V-7.2'], O: [4.4, O], Ó: [4.4, `${O}M2-8.2L2.9-9.3`], P: [3.6, P], R: [3.8, `${P}M1.9-3.2L3.8 0`], S: [3.7, S], Ś: [3.7, S + Acute], T: [4, 'M0-6.9H4M2-7V0'], U: [4, 'M0-7.2V-2A2 2 0 0 0 4-2V-7.2'], W: [6.4, 'M0-7.2L1.6 0L3.2-6.6L4.8 0L6.4-7.2'], Y: [4, 'M0-7.2L2-3.4L4-7.2M2-3.4V0'], Z: [3.9, Z], Ż: [3.9, `${Z}M1.9-8.9V-8.3`],
  0: [3.6, 'M0-3.6A1.8 3.6 0 1 1 3.6-3.6A1.8 3.6 0 1 1 0-3.6'], 1: [1.6, 'M0-5.6L1.6-7V0'], 2: [3.5, 'M.1-5.4A1.7 1.7 0 0 1 3.4-5C3.4-3.3 0-1.5 0-.3H3.6'], 3: [3.4, 'M.2-6A1.6 1.7 0 1 1 1.5-3.8A1.8 1.9 0 1 1 0-1.3'], 4: [3.8, 'M2.7 0V-7L0-2H3.8'], 5: [3.4, 'M3.2-6.9H.5L.3-4A1.8 2.2 0 1 1 .1-.9'], 6: [3.5, 'M3-6.9C1-6 0-4 0-2.2A1.75 2.1 0 1 0 3.5-2.2A1.75 2.1 0 1 0 0-2.2'], 7: [3.5, 'M0-6.9H3.5L1.2 0'], 8: [3.4, 'M.2-5.4A1.5 1.6 0 1 1 3.2-5.4A1.5 1.6 0 1 1 .2-5.4M0-1.9A1.7 1.9 0 1 1 3.4-1.9A1.7 1.9 0 1 1 0-1.9'], 9: [3.5, 'M.5-.2C2.5-1 3.5-3 3.5-4.9A1.75 2.1 0 1 0 0-4.9A1.75 2.1 0 1 0 3.5-4.9'],
  ' ': [1.6, ''], '-': [2, 'M0-2.8H2'], '.': [0, 'M0-.5V0'], ':': [0, 'M0-.5V0M0-4.2V-3.7'], ',': [0.2, 'M.2-.5L-.2 .8'],
};
const GAP = 1.35, width = (t) => [...t].reduce((w, ch) => w + (GLYPH[ch] ?? GLYPH.o)[0] + GAP, -GAP);
// Napis o wysokości wersalika `cap`; zwęża się, gdy przekracza `max`. align: 0 lewo, 0.5 środek.
export function write(x, text, X, Y, cap, { color = '#fff', weight = 1, align = 0.5, max = 1e9 } = {}) {
  const k = cap / 7.2, W = width(text) * k, q = Math.min(1, max / W); x.save(); x.translate(X - W * q * align, Y); x.scale(k * q, k); x.strokeStyle = color; x.lineWidth = weight; x.lineJoin = 'miter'; x.miterLimit = 3;
  for (const ch of text) { const g = GLYPH[ch] ?? GLYPH.o; x.stroke(new Path2D(g[1])); x.translate(g[0] + GAP, 0); }
  x.restore();
}

// Znaki według polskiego rozporządzenia: wzory proste, rysowane z figur. Pole 256 × 256, środek w (0, 0).
const RED = '#c1121c', BLUE = '#0a4d9e', YELLOW = '#f6c515', INK = '#111';
const disc = (x, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }, square = (x, h, f, r = 14) => { x.fillStyle = f; x.beginPath(); x.roundRect(-h, -h, 2 * h, 2 * h, r); x.fill(); };
const poly = (x, p, f) => { x.fillStyle = f; x.beginPath(); p.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); x.fill(); };
const man = (x, k = 1) => { x.lineCap = 'round'; x.strokeStyle = x.fillStyle = INK; x.beginPath(); x.arc(6 * k, -58 * k, 11 * k, 0, 7); x.fill(); for (const [w, p] of [[17, 'M4-38L-2-4'], [9, 'M4-38L-22-20L-28 2M4-38L22-18L34-10'], [12, 'M-2-4L16 18L14 46M-2-4L-14 22L-34 42']]) { x.save(); x.scale(k, k); x.lineWidth = w; x.stroke(new Path2D(p)); x.restore(); } };
const bus = (x) => { x.fillStyle = INK; x.beginPath(); x.roundRect(-46, -40, 92, 66, 10); x.fill(); x.fillStyle = '#fff'; for (const u of [-39, -18, 3, 24]) x.fillRect(u, -31, 16, 22); x.fillStyle = INK; for (const u of [-24, 24]) { x.beginPath(); x.arc(u, 28, 11, 0, 7); x.fill(); } };
const triangle = (x, down) => { const s0 = down ? 1 : -1; const T = (r, f) => poly(x, [[0, s0 * r], [-r * 0.866, -s0 * r / 2], [r * 0.866, -s0 * r / 2]], f); x.save(); x.translate(0, -s0 * 26); T(142, RED); T(98, YELLOW); x.restore(); };
const SIGN_ART = [
  (x) => { square(x, 120, BLUE); poly(x, [[0, -84], [-92, 74], [92, 74]], '#fff'); x.save(); x.translate(0, 20); man(x, 0.82); x.restore(); x.fillStyle = INK; for (const u of [-58, -30, 30, 54]) poly(x, [[u - 8, 70], [u + 6, 70], [u + 4 - u * 0.12, 54], [u - 6 - u * 0.12, 54]], INK); },
  (x) => triangle(x, true),
  (x) => { const p = (r) => Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * Math.PI / 4) * r, Math.sin((i + 0.5) * Math.PI / 4) * r]); poly(x, p(126), '#fff'); poly(x, p(118), RED); write(x, 'STOP', 0, 32, 62, { weight: 1.5, max: 178 }); },
  (x) => { x.save(); x.rotate(Math.PI / 4); square(x, 86, '#fff', 8); x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(-83, -83, 166, 166); square(x, 60, YELLOW, 3); x.restore(); },
  (x) => { square(x, 120, BLUE); poly(x, [[0, -86], [-50, -26], [-20, -26], [-20, 84], [20, 84], [20, -26], [50, -26]], '#fff'); },
  (x) => { disc(x, 122, '#fff'); disc(x, 118, RED); x.fillStyle = '#fff'; x.fillRect(-88, -20, 176, 40); },
  (x) => { disc(x, 122, RED); disc(x, 92, BLUE); x.save(); x.rotate(Math.PI / 4); x.fillStyle = RED; x.fillRect(-100, -14, 200, 28); x.rotate(Math.PI / 2); x.fillRect(-100, -14, 200, 28); x.restore(); },
  (x) => { square(x, 120, BLUE); write(x, 'P', 4, 78, 156, { weight: 1.7 }); },
  (x) => { disc(x, 122, RED); disc(x, 88, '#fff'); write(x, '30', 0, 42, 84, { color: INK, weight: 1.35 }); },
  (x) => { disc(x, 122, '#fff'); disc(x, 118, BLUE); x.strokeStyle = '#fff'; x.lineWidth = 9; for (const u of [-46, 46]) { x.beginPath(); x.arc(u, 24, 34, 0, 7); x.stroke(); } x.lineJoin = 'round'; x.stroke(new Path2D('M-46 24L-22-26H28L46 24M-22-26L2 24L28-26M2 24H-46M28-26L22-46H40M-30-38H-12')); },
  (x) => { square(x, 120, '#fff'); x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(-114, -114, 228, 228); x.save(); x.translate(0, -44); x.scale(0.52, 0.52); square(x, 106, BLUE); write(x, 'P', 4, 72, 144, { weight: 1.7 }); x.restore(); write(x, 'STREFA', 0, 52, 30, { color: INK, max: 200, weight: 1.2 }); write(x, 'płatna', 0, 96, 30, { color: INK, max: 200, weight: 1.2 }); },
  (x) => { square(x, 120, BLUE); square(x, 84, '#fff', 4); x.save(); x.translate(-8, -16); man(x, 0.72); x.restore(); x.fillStyle = INK; for (let i = 0; i < 5; i++) x.fillRect(-72 + i * 29, 22 + i * 10, 29, 12 + (4 - i) * 0); },
  (x) => { square(x, 120, BLUE); square(x, 84, '#fff', 4); x.save(); x.translate(0, 4); x.scale(1.3, 1.3); bus(x); x.restore(); }, // przystanek
  (x) => { square(x, 126, '#f4d21f', 10); write(x, 'M', 0, 72, 144, { color: '#c8102e', weight: 1.35 }); }, // metro
  (x) => { poly(x, [[0, -112], [-118, 92], [118, 92]], INK); poly(x, [[0, -88], [-98, 80], [98, 80]], YELLOW); poly(x, [[14, -44], [-26, 24], [-2, 24], [-14, 66], [28, 6], [4, 6], [20, -44]], INK); }, // napięcie
  (x) => square(x, 128, '#8c9093', 0),
];
export const ART = { STOP: 12, METRO: 13, VOLTAGE: 14, BACK: 15 };

// Zmyślone plakaty, 256 × 384.
const sky = (x, list) => { const g = x.createLinearGradient(0, 0, 0, 384); list.forEach((q, i) => g.addColorStop(i / (list.length - 1), q)); x.fillStyle = g; x.fillRect(0, 0, 256, 384); };
const POSTERS = [
  (x) => { sky(x, ['#22315f', '#c4586a', '#f3b25e']); x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(128, 236, 58, 0, 7); x.fill(); x.fillStyle = '#1a1c30'; for (let i = 0; i < 9; i++) x.fillRect(i * 30 - 4, 262 - ((i * 53) % 47), 28, 130); write(x, 'LETNIE KINO', 128, 62, 34, { max: 220, weight: 1.3 }); write(x, 'na dachu', 128, 100, 26, { max: 170 }); write(x, 'czerwiec - sierpień', 128, 366, 14, { max: 210 }); },
  (x) => { x.fillStyle = '#efe6d2'; x.fillRect(0, 0, 256, 384); ['#c9452c', '#e2a63a', '#2f6b5e', '#25406b'].forEach((q, i) => { x.fillStyle = q; x.beginPath(); x.arc(70 + (i % 2) * 116, 120 + (i >> 1) * 96, 54 - i * 5, 0, 7); x.fill(); }); write(x, 'JAZZ', 128, 332, 56, { color: '#1b1b1d', weight: 1.5, max: 210 }); write(x, 'nad Wisłą', 128, 364, 20, { color: '#1b1b1d' }); },
  (x) => { sky(x, ['#bfe0ef', '#eaf5ee']); x.fillStyle = '#2f6b2c'; x.fillRect(0, 288, 256, 96); poly(x, [[92, 200], [164, 200], [128, 296]], '#c98b4a'); for (const [u, v, q] of [[104, 176, '#f4d3dc'], [152, 176, '#f7efd8'], [128, 136, '#a9cf8e']]) { x.fillStyle = q; x.beginPath(); x.arc(u, v, 34, 0, 7); x.fill(); } write(x, 'Lody', 128, 70, 46, { color: '#2f6b2c', weight: 1.4 }); write(x, 'od Ropuchy', 128, 340, 28, { max: 210 }); },
  (x) => { x.fillStyle = '#16323b'; x.fillRect(0, 0, 256, 384); x.strokeStyle = '#7fd0c4'; x.lineWidth = 7; for (let i = 0; i < 9; i++) { x.beginPath(); for (let u = -10; u < 270; u += 6) x.lineTo(u, 150 + i * 17 + Math.sin(u * 0.03 + i * 0.7) * (24 - i * 2)); x.stroke(); } write(x, 'Bieg Syreny', 128, 70, 36, { max: 216, weight: 1.2 }); write(x, '10 km', 128, 112, 28, { color: '#f2c14a' }); write(x, 'bulwary, 27 czerwca', 128, 358, 15, { max: 210 }); },
  (x) => { x.fillStyle = '#b3262d'; x.fillRect(0, 0, 256, 384); x.fillStyle = '#f4ede0'; x.fillRect(24, 24, 208, 236); x.fillStyle = '#1c1c1e'; x.beginPath(); x.ellipse(128, 128, 50, 66, 0, 0, 7); x.fill(); x.fillStyle = '#f4ede0'; for (const u of [108, 148]) { x.beginPath(); x.arc(u, 118, 9, 0, 7); x.fill(); } x.fillRect(100, 150, 56, 6); x.fillStyle = '#1c1c1e'; x.fillRect(70, 200, 116, 60); write(x, 'Teatr Pod Schodami', 128, 306, 24, { max: 214 }); write(x, 'premiera sezonu', 128, 344, 18, { max: 190 }); },
];
const TIMETABLE = (x) => {
  x.fillStyle = '#f7f6f1'; x.fillRect(0, 0, 256, 384); x.fillStyle = '#c8281e'; x.fillRect(0, 0, 256, 40); write(x, 'Rozkład jazdy', 12, 29, 19, { align: 0 });
  for (const [i, l] of [[0, '15'], [1, '35'], [2, '128']].entries()) { const X = 10 + i * 82; x.fillStyle = '#f2b705'; x.fillRect(X, 50, 72, 26); write(x, l[1], X + 36, 71, 17, { color: '#111', weight: 1.3 }); for (let h = 5; h < 23; h++) { const y = 92 + (h - 5) * 15; x.fillStyle = h % 2 ? '#e9e6dc' : '#f7f6f1'; x.fillRect(X, y - 10, 72, 14); write(x, String(h), X + 4, y, 7, { color: '#111', align: 0, weight: 1.3 }); x.fillStyle = '#555'; for (let m = 0; m < 4 + ((h * 7 + i) % 3); m++) x.fillRect(X + 18 + m * 9, y - 6, 6, 5); } }
  x.fillStyle = '#d5d2c6'; x.fillRect(10, 366, 236, 6);
};
// Widok w dół schodów, oglądany z wejścia: stopnie zwężają się ku jasnej podziemnej sali.
const STAIRS = (x) => {
  x.fillStyle = '#25272a'; x.fillRect(0, 0, 512, 384); const vx = 256, vy = 330;
  poly(x, [[0, 0], [512, 0], [330, 236], [182, 236]], '#3a3c3e'); poly(x, [[0, 0], [182, 236], [182, 300], [0, 384]], '#6d6a63'); poly(x, [[512, 0], [330, 236], [330, 300], [512, 384]], '#5e5b55');
  x.fillStyle = '#d9d3bd'; x.fillRect(182, 236, 148, 64); x.fillStyle = '#8a857a'; x.fillRect(182, 280, 148, 20);
  const rows = 13; for (let i = 0; i < rows; i++) { const t0 = i / rows, y0 = 384 - (384 - 296) * t0 ** 0.8, y1 = 384 - (384 - 296) * ((i + 1) / rows) ** 0.8, k = (y) => (y - 300) / 84, w0 = 74 + 182 * Math.max(0, k(y0)), w1 = 74 + 182 * Math.max(0, k(y1)), b = 128 - i * 5; poly(x, [[vx - w0, y0], [vx + w0, y0], [vx + w1, y1], [vx - w1, y1]], `rgb(${b},${b - 3},${b - 9})`); x.fillStyle = i ? '#3a3834' : '#d2a01e'; x.fillRect(vx - w1, y1, 2 * w1, Math.max(1, (y0 - y1) * 0.28)); }
  x.fillStyle = '#fff6d8'; poly(x, [[226, 236], [286, 236], [330, 40], [182, 40]], 'rgba(255,246,216,0.30)');
  x.strokeStyle = '#b9bcbd'; x.lineWidth = 7; x.beginPath(); x.moveTo(-4, 210); x.lineTo(186, 262); x.moveTo(516, 210); x.lineTo(326, 262); x.stroke();
};

const W = 2048; let atlas = null;
function layout(streets) { // pola w pikselach
  const rows = Math.ceil(streets.length / 4), y1 = 512, y2 = y1 + 384, y3 = y2 + rows * 104, H = Math.ceil((y3 + 384) / 4) * 4, uv = (X, Y, w, h, m = 1) => [(X + m) / W, 1 - (Y + h - m) / H, (X + w - m) / W, 1 - (Y + m) / H];
  return { H, y1, y2, y3, board: uv(0, y3, 512, 192, 2), totem: uv(512, y3, 192, 384, 2), sign: SIGN_ART.map((_, i) => uv((i % 8) * 256, (i >> 3) * 256, 256, 256, 2)), poster: [...POSTERS, 0].map((_, i) => uv(i * 256, y1, 256, 384, 3)), stairs: uv(1536, y1, 512, 384, 3), plate: streets.map((_, i) => uv((i % 4) * 512, y2 + (i >> 2) * 104, 512, 100, 2)) };
}
export const TIMETABLE_CELL = POSTERS.length; // ostatnie pole plakatowe to rozkład
export function printAtlas(streets = []) {
  if (atlas) return atlas;
  const L = layout(streets), cv = document.createElement('canvas'); cv.width = W; cv.height = L.H; const x = cv.getContext('2d'); x.textBaseline = 'alphabetic';
  SIGN_ART.forEach((f, i) => { x.save(); x.translate((i % 8) * 256 + 128, (i >> 3) * 256 + 128); x.lineCap = 'butt'; f(x); x.restore(); });
  [...POSTERS, TIMETABLE].forEach((f, i) => { x.save(); x.beginPath(); x.rect(i * 256, L.y1, 256, 384); x.clip(); x.translate(i * 256, L.y1); x.lineCap = 'butt'; f(x); x.restore(); });
  x.save(); x.beginPath(); x.rect(1536, L.y1, 512, 384); x.clip(); x.translate(1536, L.y1); STAIRS(x); x.restore();
  streets.forEach((name, i) => { // granatowa tablica, biała nazwa, czerwony pasek z dzielnicą
    x.save(); x.translate((i % 4) * 512, L.y2 + (i >> 2) * 104); x.fillStyle = '#10295c'; x.fillRect(0, 0, 512, 100); x.fillStyle = '#b5172b'; x.fillRect(0, 78, 512, 22);
    write(x, name, 20, 60, 41, { align: 0, max: 472, weight: 1.12 }); write(x, 'Śródmieście', 20, 95, 11.5, { align: 0, weight: 1.1 }); x.restore();
  });
  x.save(); x.translate(0, L.y3); x.lineCap = 'butt'; x.fillStyle = '#0b0c0d'; x.fillRect(0, 0, 512, 192); // tablica odjazdów: kierunki przykładowe
  [['15', 'Ochota', '2 min'], ['18', 'Praga', '4 min'], ['35', 'Wola', '9 min']].forEach(([l, to, t], i) => { const Y = 52 + i * 58, k = { color: '#ffb02e', weight: 1.25 }; write(x, l, 18, Y, 32, { ...k, align: 0 }); write(x, to, 100, Y, 32, { ...k, align: 0, max: 230 }); write(x, t, 494, Y, 32, { ...k, align: 1 }); }); x.restore();
  x.save(); x.translate(512, L.y3); x.lineCap = 'butt'; x.fillStyle = '#0f6a63'; x.fillRect(0, 0, 192, 384); x.fillStyle = '#f2efe6'; x.fillRect(0, 262, 192, 122); x.strokeStyle = '#f2efe6'; x.lineWidth = 9; for (const u of [58, 134]) { x.beginPath(); x.arc(u, 132, 32, 0, 7); x.stroke(); } x.lineJoin = 'round'; x.lineWidth = 7; x.stroke(new Path2D('M58 132L82 84H122L134 132M82 84L102 132L122 84M102 132H58M122 84L117 64H134M72 72H92'));
  write(x, 'Kółko', 96, 226, 40, { max: 164, weight: 1.35 }); write(x, 'rower miejski', 96, 304, 18, { color: '#0f6a63', max: 164, weight: 1.2 }); write(x, 'wypożycz i jedź', 96, 340, 14, { color: '#444', max: 164 }); x.restore(); // nazwa zmyślona
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const material = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5 });
  material.onBeforeCompile = (sh) => { fotoPatch(sh); // plakaty w gablotach świecą po zmroku
    sh.uniforms.uLamps = worldUniforms.uLamps;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vGlow * (0.12 + 0.95 * uLamps);\n#include <opaque_fragment>');
  };
  return (atlas = { ...L, material });
}

// Zbiera zadrukowane prostokąty jednego kafla. n = kierunek, w który patrzy tablica (kąt w płaszczyźnie x, z).
export class PrintBuilder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.g = []; this.f = []; }
  // foto = pole z fotoUv(): zdjęcie, które po wczytaniu atlasu zastąpi obraz z kodu
  quad(x, y, z, ang, w, h, [u0, v0, u1, v1], glow = 0, foto = null) {
    const nx = Math.cos(ang), nz = Math.sin(ang), rx = (nz * w) / 2, rz = (-nx * w) / 2, P = [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { const [s0, t, u, v] = P[i]; this.p.push(x + rx * s0, y + (t * h) / 2, z + rz * s0); this.n.push(nx, 0, nz); this.uv.push(u, v); this.g.push(glow); this.f.push(...(foto ? fotoAt(foto, s0 < 0 ? 0 : 1, t < 0 ? 0 : 1) : NO_FOTO)); }
  }
  // Jeden plakat na walcu: a0–a1 to kąty lewej i prawej krawędzi, dy podnosi prawą stronę (krzywo naklejony).
  bill(x, z, r, y0, y1, a0, a1, [u0, v0, u1, v1], glow, foto, dy = 0) {
    const seg = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.24)), at = (s, t) => { const a = a0 + (a1 - a0) * s, c = Math.cos(a), n = Math.sin(a); this.p.push(x + c * r, (t ? y1 : y0) + dy * s, z + n * r); this.n.push(c, 0, n); this.uv.push(u0 + (u1 - u0) * s, t ? v1 : v0); this.g.push(glow); this.f.push(...(foto ? fotoAt(foto, s, t) : NO_FOTO)); };
    for (let i = 0; i < seg; i++) for (const [j, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) at((i + j) / seg, t);
  }
  // Plakaty oklejone wokół słupa ogłoszeniowego.
  // fill = jaką część swojego odcinka obwodu zajmuje plakat, turn = obrót całego rzędu
  wrap(x, z, r, y0, y1, cells, glow, { fotos = null, fill = 0.96, turn = 0 } = {}) {
    const seg = 7, N = cells.length;
    cells.forEach(([u0, v0, u1, v1], k) => { for (let i = 0; i < seg; i++) {
      const F = fotos?.[k], A = (t) => turn - ((k + (1 - fill) / 2 + fill * t) / N) * 6.28319, q = [i / seg, (i + 1) / seg].map((t) => ({ c: Math.cos(A(t)), s: Math.sin(A(t)), u: u0 + (u1 - u0) * t, t }));
      for (const [j, top] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const e1 = q[j]; this.p.push(x + e1.c * r, top ? y1 : y0, z + e1.s * r); this.n.push(e1.c, 0, e1.s); this.uv.push(e1.u, top ? v1 : v0); this.g.push(glow); this.f.push(...(F ? fotoAt(F, e1.t, top) : NO_FOTO)); }
    } });
  }
  build() {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry(), set = (k, d, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(d, m)); set('position', this.p, 3); set('normal', this.n, 3); set('uv', this.uv, 2); set('aGlow', this.g, 1); set('aFoto', this.f, 4); g.computeBoundingSphere();
    return g;
  }
}
