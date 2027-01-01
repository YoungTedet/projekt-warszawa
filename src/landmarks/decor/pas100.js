// Pas dołożony w styczniu 2027: ceglany kościół Dzieciątka Jezus przy Lindleya, rzeźba „Pisklę” na placu Pięciu Rogów, mansarda i szyld kamienicy Wedla. Miejsca i wymiary: ../pas100.js, źródła: docs/referencje-pas-100.md.
// Cegła idzie materiałem przedmiotów (propMaterial, faktura `cegla`), okna i tynk materiałem elewacji, żeby nocą świeciły jak reszta miasta.
import { Carver } from './rzezbiarz.js';
import { Wall } from './sciana.js';
import { matColor } from '../../world/przedmioty.js';
import { LINDLEYA, WIEZA_L, BOKI_L, BOK_L, NAWA_L, TRANSEPT_L, CHOR_L, PRZYPORY, SCHODY_L, JAJO } from '../pas100.js';

const range = (n) => Array.from({ length: n }, (_, i) => i), los = (i) => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
const CEGLA = matColor('cegla', 0x9a4f38), CEGLA2 = matColor('cegla', 0x7d3d2c), BLACHA = matColor('blacha', 0x3c4344), MIEDZ = matColor('blacha', 0x6fa493), KREM = 0xd9d6b4, RAMA = 0x3a4148, SZYBA = 0x46555f, DRZWI = 0x221d1b;
// Ostrołuk: szerokość w, podstawa y0, wysokość, od której zaczyna się łuk ys; łuki mają promień równy szerokości.
const luk = (t, w, ys, n = 7) => { const o = []; for (const i of range(n + 1)) { const a = (Math.PI / 3) * (i / n); o.push([t - w / 2 + Math.cos(a) * w, ys + Math.sin(a) * w]); } for (const i of range(n)) { const a = (Math.PI / 3) * (1 - (i + 1) / n); o.push([t + w / 2 - Math.cos(a) * w, ys + Math.sin(a) * w]); } return o; };
const ostro = (t, w, y0, ys) => [[t - w / 2, y0], [t + w / 2, y0], ...luk(t, w, ys)];
function obwodka(W, t, w, y0, ys, g, d, c) { // ceglana rama wokół ostrołuku
  const a = luk(t, w, ys), b = luk(t, w + 2 * g, ys); for (const i of range(a.length - 1)) { W.poly([a[i], b[i], b[i + 1], a[i + 1]], d, c); W.C.face([W.at(...b[i], 0), W.at(...b[i + 1], 0), W.at(...b[i + 1], d), W.at(...b[i], d)], c, [W.tu * (b[i][0] - t), 1, W.tv * (b[i][0] - t)]); }
  W.block(t - w / 2 - g, t - w / 2, y0, ys, 0, d, c); W.block(t + w / 2, t + w / 2 + g, y0, ys, 0, d, c);
}
function oknoGotyk(W, t, w, y0, ys, d = 0.06) { const { a, f, S } = W.cell(), H = ys - y0 + w * 0.87, p = ostro(t, w, y0, ys); W.poly(p, d, SZYBA, p.map(([x, y]) => [a + 0.06 + ((x - t) / w + 0.5) * 0.88, f + 0.21 + ((y - y0) / H) * 0.75, 0, S])); for (const k of [-0.25, 0, 0.25]) W.quad(t + k * w - 0.02, t + k * w + 0.02, y0, ys + w * (k ? 0.55 : 0.8), d + 0.02, RAMA); for (let y = y0; y < ys + 0.1; y += 0.62) W.quad(t - w / 2, t + w / 2, y - 0.02, y + 0.02, d + 0.02, RAMA); }
const sciany = (C, a, b, v0, v1) => ({ przod: new Wall(C, [a, v0], [b, v0], 1), tyl: new Wall(C, [b, v1], [a, v1], 1), lewa: new Wall(C, [b, v0], [b, v1], 1), prawa: new Wall(C, [a, v1], [a, v0], 1) });

// B = siatka cegły, O = siatka okien i tynku, w tych samych osiach.
function kosciol(B, O) {
  const W = WIEZA_L, N = NAWA_L, T = TRANSEPT_L, H = CHOR_L, mur = (a, b, v0, v1, y1, y0 = 0) => { const F = sciany(B, a, b, v0, v1); for (const w of Object.values(F)) { w.quad(0, w.L, y0, y1, 0.03, CEGLA); } return [F, sciany(O, a, b, v0, v1)]; };
  const gzyms = (w, y, d = 0.22) => { w.block(-d, w.L + d, y - 0.34, y - 0.16, 0, d * 0.6, CEGLA2); w.block(-d, w.L + d, y - 0.16, y, 0, d, CEGLA2); };
  const [F, G] = mur(W.u0, W.u1, W.v0, W.v1, W.okap), L = F.przod.L, m = L / 2;
  for (const w of Object.values(F)) { gzyms(w, W.dzwony); gzyms(w, W.okap, 0.3); }
  // Fasada: portal z uskokami, daszek, wysoka kremowa blenda z dwoma oknami.
  { const w = F.przod, o = G.przod; for (const [i, q] of [0.62, 0.46, 0.30].entries()) obwodka(w, m, 2 + i * 0.28, SCHODY_L.h * 3, 3.1, 0.16, 0.30 - i * 0.08, i % 2 ? CEGLA2 : CEGLA); const p = ostro(m, 2, 0.45, 3.1); o.poly(p, 0.05, DRZWI); o.poly(luk(m, 1.8, 3.16), 0.08, SZYBA);
    for (const s of [-1, 1]) for (const i of range(2)) for (const j of range(5)) { const t = m + s * (0.28 + i * 0.44); o.block(t - 0.15, t + 0.15, 0.75 + j * 0.46, 1.05 + j * 0.46, 0.05, 0.11, 0x2f2825); } o.quad(m - 0.01, m + 0.01, 0.45, 3.1, 0.09, 0x0c0b0b); o.block(m - 1, m + 1, 3.06, 3.16, 0.05, 0.14, DRZWI);
    w.block(0.3, L - 0.3, 6.3, 6.42, 0, 1.0, BLACHA); w.C.face([w.at(0.3, 6.42, 1.0), w.at(L - 0.3, 6.42, 1.0), w.at(L - 0.3, 6.95, 0), w.at(0.3, 6.95, 0)], BLACHA, [w.nu, 1, w.nv]);
    o.poly(ostro(m, 2.5, 6.95, 17.6), 0.05, KREM); obwodka(w, m, 2.5, 6.95, 17.6, 0.28, 0.16, CEGLA2); oknoGotyk(o, m, 1.3, 7, 9.6, 0.09); obwodka(w, m, 1.3, 7, 9.6, 0.24, 0.12, CEGLA); oknoGotyk(o, m, 1.1, 14, 16.8, 0.09);
    o.block(m + 1.9, m + 2.5, 1.9, 2.3, 0.02, 0.07, 0x1d1e20); }
  // Dzwonnica: po trzy ostrołukowe otwory z żaluzjami i szczyty sterczynowe z miedzią.
  for (const k of Object.keys(F)) { const w = F[k], o = G[k], c = w.L / 2; for (const [i, dy] of [[-1, 0], [0, 0.5], [1, 0]]) { const t = c + i * 1.75; o.poly(ostro(t, 1, W.dzwony + 0.5, W.dzwony + 1.9 + dy), 0.05, 0x17191b); obwodka(w, t, 1, W.dzwony + 0.5, W.dzwony + 1.9 + dy, 0.18, 0.12, CEGLA2); for (const y of range(7)) o.quad(t - 0.46, t + 0.46, W.dzwony + 0.62 + y * 0.28, W.dzwony + 0.70 + y * 0.28, 0.09, 0x3a3d40); } }
  for (const k of ['przod', 'tyl']) { const w = F[k], o = G[k], L = w.L, c = L / 2, n = 5; for (const i of range(n)) { const t0 = (L * i) / n, t1 = (L * (i + 1)) / n, h = W.okap + 1.1 + (2 - Math.abs(i - 2)) * 1.25; w.block(t0, t1, W.okap, h, -0.6, 0.06, CEGLA); o.poly(ostro((t0 + t1) / 2, 0.5, W.okap + 0.35, h - 0.9), 0.1, KREM); w.block(t0 - 0.05, t1 + 0.05, h, h + 0.14, -0.66, 0.14, MIEDZ); B.taper(...(([u, , v]) => [u, v])(w.at((t0 + t1) / 2, 0, -0.27)), 0.34, 0.04, h + 0.14, h + 0.75, MIEDZ); } }
  { const a = W.u0, b = W.u1, c = (a + b) / 2, y = W.okap, s = 4.1; for (const [u, k] of [[a, -1], [b, 1]]) B.face([[u, y, W.v0 + 0.5], [u, y, W.v1 - 0.5], [c, y + s, W.v1 - 0.5], [c, y + s, W.v0 + 0.5]], MIEDZ, [k, 1, 0]); B.bar([c, y + s, (W.v0 + W.v1) / 2], [c, y + s + 2.6, (W.v0 + W.v1) / 2], 0.1, BLACHA); B.bar([c - 0.6, y + s + 1.8, (W.v0 + W.v1) / 2], [c + 0.6, y + s + 1.8, (W.v0 + W.v1) / 2], 0.1, BLACHA); B.lathe(c, (W.v0 + W.v1) / 2, [[0.05, y + s - 0.2], [0.26, y + s + 0.1], [0.05, y + s + 0.35]], 8, MIEDZ); }
  // Boczne wieżyczki: blenda z oknem od ulicy i z boku, schodkowy szczyt.
  BOKI_L.forEach(([a, b], n) => { const [F, G] = mur(a, b, BOK_L.v0, BOK_L.v1, BOK_L.h), bok = n ? 'lewa' : 'prawa'; for (const k of ['przod', bok]) { const w = F[k], o = G[k], c = w.L / 2; gzyms(w, BOK_L.h, 0.24); if (k === 'przod') { oknoGotyk(o, c, 0.8, 12.4, 14); obwodka(w, c, 0.8, 12.4, 14, 0.18, 0.1, CEGLA2); oknoGotyk(o, c, 0.42, 2.3, 3.7); } else { o.poly(ostro(c, 1.5, 5.6, 13.4), 0.05, KREM); obwodka(w, c, 1.5, 5.6, 13.4, 0.24, 0.14, CEGLA2); oknoGotyk(o, c, 0.8, 5.8, 8.2, 0.09); } }
    const w = F[bok], L = w.L; for (const i of range(3)) { const t0 = (L * i) / 3, t1 = (L * (i + 1)) / 3, h = BOK_L.h + (i === 1 ? 2.4 : 1.2); w.block(t0, t1, BOK_L.h, h, -0.5, 0.05, CEGLA); w.block(t0 - 0.05, t1 + 0.05, h, h + 0.12, -0.55, 0.12, MIEDZ); G[bok].poly(ostro((t0 + t1) / 2, 0.42, BOK_L.h + 0.3, h - 0.6), 0.09, KREM); }
    { const u = n ? a : b, e = n ? b : a; B.face([[e, BOK_L.h, BOK_L.v0], [e, BOK_L.h, BOK_L.v1], [u, BOK_L.h + 1.9, BOK_L.v1], [u, BOK_L.h + 1.9, BOK_L.v0]], BLACHA, [n ? 1 : -1, 1, 0]); } });
  // Nawa, transept z okrągłym oknem, prezbiterium.
  const bok = (a, b, v0, v1, y) => mur(a, b, v0, v1, y);
  { const [F, G] = bok(N.u0, N.u1, N.v0, N.v1, N.okap); for (const k of ['lewa', 'prawa']) { const w = F[k], o = G[k]; gzyms(w, N.okap, 0.28); for (const i of range(Math.floor(w.L / 0.42))) w.block(0.1 + i * 0.42, 0.3 + i * 0.42, N.okap - 0.62, N.okap - 0.36, 0, 0.14, CEGLA2); for (const v of [7.4, 17, 21.5, 25.3]) { const t = k === 'lewa' ? v - N.v0 : N.v1 - v; o.poly(ostro(t, 1.6, 3.4, 8.2), 0.05, KREM); obwodka(w, t, 1.6, 3.4, 8.2, 0.24, 0.14, CEGLA2); oknoGotyk(o, t, 1, 3.6, 7.4, 0.09); } } }
  const szczyt = (w, o, y, h, okno) => { const L = w.L; w.poly([[0, y], [L, y], [L / 2, h]], 0.03, CEGLA); for (const s of [0, L]) w.poly([[s, y - 0.1], [s, y + 0.28], [L / 2, h + 0.3], [L / 2, h - 0.08]], 0.16, CEGLA2); if (okno) { const r = 1.15, k = range(20).map((i) => [L / 2 + Math.cos((i * Math.PI) / 10) * r, y - 1.2 + Math.sin((i * Math.PI) / 10) * r]), { a, f, S } = o.cell(); o.poly(k, 0.07, SZYBA, k.map(([x, q]) => [a + 0.5 + (x - L / 2) * 0.3, f + 0.5 + (q - y + 1.2) * 0.3, 0, S])); w.ring(L / 2, y - 1.2, r, r + 0.3, 0, 0.16, CEGLA2, 12); w.ring(L / 2, y - 1.2, r, r + 0.3, 0, 0.16, CEGLA2, 12, -1); for (const q of [-0.4, 0, 0.4]) { o.quad(L / 2 + q - 0.02, L / 2 + q + 0.02, y - 2.2, y - 0.2, 0.09, RAMA); o.quad(L / 2 - 1, L / 2 + 1, y - 1.2 + q - 0.02, y - 1.2 + q + 0.02, 0.09, RAMA); } } };
  { const [F, G] = bok(T.u0, T.u1, T.v0, T.v1, T.okap); for (const k of ['lewa', 'prawa']) { szczyt(F[k], G[k], T.okap, T.szczyt, true); F[k].block(0, F[k].L, 3.6, 3.8, 0, 0.14, CEGLA2); } B.lathe(T.u1, (T.v0 + T.v1) / 2, [[0.16, T.szczyt], [0.1, T.szczyt + 0.5], [0.24, T.szczyt + 0.75], [0, T.szczyt + 1]], 8, BLACHA); B.lathe(T.u0, (T.v0 + T.v1) / 2, [[0.16, T.szczyt], [0.1, T.szczyt + 0.5], [0.24, T.szczyt + 0.75], [0, T.szczyt + 1]], 8, BLACHA); }
  { const [F, G] = bok(H.u0, H.u1, N.v1, H.v1, H.okap); szczyt(F.tyl, G.tyl, H.okap, H.szczyt); for (const k of ['lewa', 'prawa', 'tyl']) { const w = F[k], o = G[k]; gzyms(w, H.okap, 0.22); for (const q of k === 'tyl' ? [0.5] : [0.3, 0.72]) { const t = w.L * q; obwodka(w, t, 1.1, 3.6, 7.2, 0.22, 0.12, CEGLA2); oknoGotyk(o, t, 1.1, 3.6, 7.2); } } }
  { const [F] = bok(N.u1, 8.4, 15.3, 27.2, 5.2); for (const w of Object.values(F)) gzyms(w, 5.2, 0.16); }
  // Szczyt nawy za wieżą i schodkowe przypory z blaszanymi daszkami.
  for (const k of ['przod', 'tyl']) { const w = sciany(B, N.u0, N.u1, N.v0, N.v1)[k]; w.poly([[0, N.okap], [w.L, N.okap], [w.L / 2, N.szczyt]], 0.03, CEGLA); }
  for (const [u, v, w, g, h] of PRZYPORY) { for (const q of Object.values(sciany(B, u - w / 2, u + w / 2, v - g / 2, v + g / 2))) q.quad(0, q.L, 0, h, 0.03, CEGLA); B.box(u - w / 2 - 0.08, u + w / 2 + 0.08, v - g / 2 - 0.08, v + g / 2 + 0.08, h, h + 0.1, BLACHA); B.box(u - w / 2 - 0.06, u + w / 2 + 0.06, v - g / 2 - 0.06, v + g / 2 + 0.06, h * 0.58, h * 0.58 + 0.09, BLACHA); B.box(u - w / 2 - 0.1, u + w / 2 + 0.1, v - g / 2 - 0.1, v + g / 2 + 0.1, 0, 0.9, CEGLA2); }
  // Latarnie na wysięgnikach i gablota z ogłoszeniami.
  for (const s of [-1, 1]) { const u = -0.6 + s * 2.5, v = W.v0 - 0.2; B.bar([u, 4.6, v], [u, 5.1, v - 1.2], 0.05, BLACHA); B.bar([u, 5.1, v - 1.2], [u, 4.55, v - 1.2], 0.02, BLACHA); B.box(u - 0.16, u + 0.16, v - 1.36, v - 1.04, 4.05, 4.5, BLACHA); B.taper(u, v - 1.2, 0.22, 0.04, 4.5, 4.7, BLACHA); }
}

// Jajo: turkusowa skorupa z brunatnymi cętkami; kolor siedzi w wierzchołkach gęstej siatki.
function jajo(C) {
  const { x, z, kat, dl, r } = JAJO, n = 72, m = 96, mb = C.mb, c = Math.cos(kat), s = Math.sin(kat), id = [];
  const szum = (p, q) => { const i = [0, 1, 2].map((k) => Math.floor(p[k] * q)), f = [0, 1, 2].map((k) => { const t = p[k] * q - i[k]; return t * t * (3 - 2 * t); }); let o = 0; for (let k = 0; k < 8; k++) { const a = k & 1, b = (k >> 1) & 1, d = k >> 2; o += los((i[0] + a) * 7.1 + (i[1] + b) * 31.7 + (i[2] + d) * 113.3) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (d ? f[2] : 1 - f[2]); } return o; };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const a = (i / n) * Math.PI, b = (j / m) * 2 * Math.PI, u = Math.cos(a), R = Math.sin(a) * (1 - 0.16 * u), p = [u * dl, R * r * Math.sin(b), R * r * Math.cos(b)], g = [u / dl, (R * Math.sin(b)) / r, (R * Math.cos(b)) / r], L = Math.hypot(...g) || 1;
    const k = szum(p.map((v) => v + 9), 4.2) * 0.62 + szum(p.map((v) => v + 31), 9.5) * 0.38, e = 0.62 + 0.05 * u, t = Math.min(1, Math.max(0, (k - e) / 0.035)), d = 0.9 + 0.25 * szum(p.map((v) => v + 50), 2.2), K = [[0.040, 0.300, 0.390], [0.060, 0.034, 0.030]];
    id.push(mb.vert(x + p[0] * c - p[2] * s, r * 0.985 + p[1], z + p[0] * s + p[2] * c, (g[0] * c - g[2] * s) / L, g[1] / L, (g[0] * s + g[2] * c) / L, matColor('lakier', ...K[0].map((v, q) => (v * d) * (1 - t) + K[1][q] * t)), 0, 0, -1, 0.31));
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = id[i * (m + 1) + j], b = id[(i + 1) * (m + 1) + j]; mb.tri(a, a + 1, b); mb.tri(a + 1, b + 1, b); }
}

export default function pas100({ facadeMaterial, propMaterial }) {
  const siatka = (C, nazwa, at, mat) => { const m = C.mesh(mat); m.name = `pas 100 m: ${nazwa}`; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; return m; };
  const B = new Carver(LINDLEYA), O = new Carver(LINDLEYA), J = new Carver(); kosciol(B, O); jajo(J);
  return [siatka(B, 'kościół przy Lindleya, cegła', 900, propMaterial), siatka(O, 'kościół przy Lindleya, okna', 500, facadeMaterial), siatka(J, 'Pisklę', 260, propMaterial)];
}
