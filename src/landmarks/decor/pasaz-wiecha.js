// Rysunek Pasażu Wiecha z ../pasaz-wiecha.js: pnącza na kratach, mur z plakatami, maszty, ogródki, budki, stoły, żarówki, rzeźby i płyty z gwiazdami.
// Krzesła, stoliki i klimatyzatory to gotowe modele CC0 (docs/modele.md), pnącza rosną z tych samych liści co żywopłoty (world/hedge.js). Kształt masztów i posadzki według filmu z 2025 r. (docs/referencje-filmy-2.md).
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { MeshBuilder } from '../../world/geometry.js';
import { mat, matColor, shade } from '../../world/przedmioty.js';
import { paint, softBox, turned } from '../../world/parts.js';
import { buildHedges, buildClimbers } from '../../world/hedge.js';
import { para, sztuki } from '../../world/drobiazgi.js';
import { Zestaw, klocek, deska, krazek, walec, rura, M, X, Y, Z, minus } from './druk-miasta.js';
import { os, szum } from '../palac-plac.js';
import { MASTS } from '../srodmiescie.js';
import { PLANSZE_WARS, PASAZ, SCIANY, GRZADKA, SLUPY, SLUP, MUR, KAWIARNIA, FOTO, STOLIKI, BIALE, PARTER, BECZKI, BECZKA, SKRZYNIE, KWIETNIKI, SKRZYNIA, BUDKI, BUDKA_H, ALTANY, ALTANA_H, STOLY, STOL, DONICE, TOTEMY, TOTEM, RZEZBY, WYSPA, GOFRY, GAJ, PLYTY, SLUPKI, GIRLANDY } from '../pasaz-wiecha.js';
import { floodSpots } from '../../world/light.js';
import { pole, drukPasazu } from './pasaz-druk.js';

const { PI } = Math, KAT = PASAZ.angle, GLOW = [3, 2.8, 2.3], los = (n) => { const s = Math.sin(n * 12.9898 + 1.7) * 43758.5453; return s - Math.floor(s); };
const BIALY = mat('plastik', 0xe4e6e5), CZARNY = mat('lakier', 0x1d2022), BETON = mat('lany', 0xa3a199), DESKI = mat('drewno', 0xa9824f), SKLEJKA = mat('sklejka', 0xc79f68), ZIELEN = mat('lakier', 0x2c5a43), CIEMNA = mat('olejne', 0x1f3a2f), ZOLTY = mat('lakier', 0xe9b91c), CZERWONY = mat('lakier', 0xb3261e), ZIEMIA = mat('beton', 0x3a2e24);
// Pasaż dzielimy na odcinki, żeby zasięg szczegółów liczył się od najbliższego, a nie od środka 300 metrów.
const ODCINKI = [[-40, 70, 'Relax'], [70, 172.5, 'ogródki'], [172.5, 226, 'Zgoda'], [226, 312, 'Zodiak']], w = (u, v) => PASAZ.w(u, v);
const naOdcinku = ([a, b], u) => u >= a && u < b;

// Deska pochylona w płaszczyźnie v–y: od [v, y] do [v, y], szerokość wzdłuż pasażu, grubość w pionie.
function belka(C, u, [va, ya], [vb, yb], b, t, c) {
  const L = Math.hypot(vb - va, yb - ya), nv = -(yb - ya) / L * t / 2, ny = (vb - va) / L * t / 2, P = (s, q, k) => [u + s * b / 2, (k ? yb : ya) + q * ny, (k ? vb : va) + q * nv];
  C.face([P(-1, 1, 0), P(1, 1, 0), P(1, 1, 1), P(-1, 1, 1)], c, [0, ny, nv]); C.face([P(-1, -1, 0), P(1, -1, 0), P(1, -1, 1), P(-1, -1, 1)], c, [0, -ny, -nv]);
  for (const s of [-1, 1]) C.face([P(s, -1, 0), P(s, 1, 0), P(s, 1, 1), P(s, -1, 1)], c, [s, 0, 0]); for (const k of [0, 1]) C.face([P(-1, -1, k), P(1, -1, k), P(1, 1, k), P(-1, 1, k)], c, [0, k ? yb - ya : ya - yb, k ? vb - va : va - vb]);
}
// Maszt: prostokątny słup, od 9 m dwa cienkie ramiona i na nich dwie równoległe płaskie belki w szerokie V, w poprzek pasażu; lampy na pniu.
function maszt(C, G, u, v) {
  const s = new Carver({ x: w(u, v)[0], z: w(u, v)[1], angle: KAT }); s.mb = C.mb; const g = new Carver({ x: w(u, v)[0], z: w(u, v)[1], angle: KAT }); g.mb = G.mb;
  s.box(-0.34, 0.34, -0.36, 0.36, 0, 0.02, M.ocynk); s.taper(0, 0, 0.13, 0.115, 0.02, 9, BIALY, 0.2, 0.17); s.box(-0.135, -0.128, -0.07, 0.07, 0.55, 0.95, shade(BIALY, 0.9));
  for (const k of [-1, 1]) {
    s.bar([k * 0.05, 8.85, 0], [k * 0.62, 11.42, 0], 0.13, BIALY); for (const q of [-1, 1]) belka(s, k * 0.62, [0, 11.42], [q * 2.55, 12.28], 0.3, 0.1, BIALY);
    s.box(-0.05, 0.05, k * 0.17, k * 0.33, 5.68, 5.73, BIALY); s.box(-0.11, 0.11, k * 0.3, k * 0.58, 5.66, 5.8, BIALY); g.box(-0.085, 0.085, k * 0.32, k * 0.56, 5.645, 5.66, GLOW, { bottom: true });
  }
}
// Sznur żarówek po łamanej [u, y, v]; zwis rośnie z rozpiętością.
function girlanda(C, G, punkty, krok = 0.85) {
  for (let i = 1; i < punkty.length; i++) {
    const a = punkty[i - 1], b = punkty[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(L / krok)), zwis = Math.min(0.75, L * 0.055), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * zwis * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let k = 0; k < n; k++) { C.bar(at(k / n), at((k + 1) / n), 0.011, M.czarny); const [u, y, v] = at((k + 0.5) / n); C.box(u - 0.016, u + 0.016, v - 0.016, v + 0.016, y - 0.06, y, M.czarny); G.lathe(u, v, [[0, y - 0.15], [0.036, y - 0.115], [0.016, y - 0.06]], 5, GLOW); }
  }
}
// Czarna krata pod pnączami: ciemny ekran, rama i pręty; bez pnączy pręty są gęstsze.
function krata(C, { u0, u1, y0, y1, g }) {
  const v = DOMY_LICO, sciana = mat('blacha', 0x1d2021), P = mat('lakier', 0x24282a), co = g ? 0.62 : 0.31; C.box(u0, u1, v, v + 0.35, y0 + (y0 ? 0 : 0.02), y1, sciana, { bottom: !!y0 });
  const nu = Math.round((u1 - u0) / co), ny = Math.round((y1 - y0) / (co * 1.55)); for (let i = 0; i <= nu; i++) { const u = u0 + ((u1 - u0) * i) / nu, t = i % 6 ? 0.012 : 0.032; C.box(u - t, u + t, v - 0.055, v - 0.02, y0, y1, P); } for (let j = 0; j <= ny; j++) { const y = y0 + ((y1 - y0) * j) / ny, t = j % 4 ? 0.012 : 0.03; C.box(u0, u1, v - 0.05, v - 0.025, Math.max(y0, y - t), Math.min(y1, y + t), P); }
  if (!g) return; const { v0, v1, h } = GRZADKA; C.box(u0, u1, v0, v0 + 0.1, 0, h, mat('granit', 0x8b8d8c)); for (const [a, b] of [[u0, u0 + 0.1], [u1 - 0.1, u1]]) C.box(a, b, v0 + 0.1, v1, 0, h, mat('granit', 0x8b8d8c)); C.box(u0 + 0.1, u1 - 0.1, v0 + 0.1, v1, 0, h - 0.03, ZIEMIA); for (const t of [0.27, 0.73]) { C.lathe(u0 + (u1 - u0) * t, 3.45, [[0.13, 0], [0.13, 0.012], [0.095, 0.014], [0.09, 0.008], [0, 0.008]], 16, M.stal); }
}
const DOMY_LICO = 4.33;

// ---------- rzeczy na odcinkach ----------
const KLIMA = () => [paint(softBox(0.8, 0.9, 0.34).translate(0, 0.47, 0.18), ...mat('lakier', 0xc9cbc6)), paint(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 14).rotateX(PI / 2).translate(-0.1, 0.5, 0.356), ...mat('plastik', 0x202325))];
const zlacz = (l) => { const p = [], n = [], c = []; for (const g0 of l.flat(Infinity)) { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); c.push(...g.attributes.color.array); } const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; };
const KRZESLO = (c) => () => { const L = mat('drewno', c), S = mat('stal', 0x55595c); return zlacz([...[-0.13, 0, 0.13].map((z) => deska(0.42, 0.018, 0.1, 0, 0.45, z, L)), ...[0.62, 0.74, 0.83].map((y) => deska(0.42, 0.07, 0.016, 0, y, -0.24, L)), ...[-1, 1].flatMap((s) => [rura([[s * 0.2, 0, 0.24], [s * 0.2, 0.45, -0.12], [s * 0.2, 0.85, -0.25]], 0.011, S), rura([[s * 0.18, 0, -0.26], [s * 0.18, 0.44, 0.16]], 0.011, S)])]); };
const STOLIK = (c) => () => zlacz([...[-0.22, -0.075, 0.075, 0.22].map((z) => deska(0.66, 0.022, 0.13, 0, 0.715, z, mat('drewno', c))), ...[-1, 1].flatMap((s) => [rura([[s * 0.26, 0, 0.26], [s * 0.2, 0.7, -0.22]], 0.012, mat('stal', 0x4c5053)), rura([[s * 0.26, 0, -0.26], [s * 0.2, 0.7, 0.22]], 0.012, mat('stal', 0x4c5053))])]);
const zdjecie = (d, [u, y, v], s, h, k, r = X, kat = 0, blask = 0) => d.add([u, y, v], [r[0] * Math.cos(kat), Math.sin(kat), r[2] * Math.cos(kat)], [-r[0] * Math.sin(kat), Math.cos(kat), -r[2] * Math.sin(kat)], s, h, pole(k), blask);

// Liść egzotycznej rośliny: wygięty pas widoczny z obu stron.
export function lisc(G, x, y, z, a, dl, szer, uniesienie, c) {
  const n = 5, p = [], N = [], C = [], pt = (t, s) => { const r = dl * t, h = uniesienie * Math.sin(t * 2.2) * dl - 0.42 * dl * t * t * t, b = szer * Math.sin(Math.min(1, 0.12 + t) * PI * 0.94) * s; return [x + Math.cos(a) * r - Math.sin(a) * b, y + h - Math.abs(s) * 0.05 * dl, z + Math.sin(a) * r + Math.cos(a) * b]; };
  const tri = (A, B, D) => { const e = B.map((q, i) => q - A[i]), f = D.map((q, i) => q - A[i]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...m) || 1; for (const [l, s] of [[[A, B, D], 1], [[A, D, B], -1]]) for (const q of l) { p.push(...q); N.push(...(m[1] * s > 0 ? m.map((k) => (k * s) / L) : m.map((k) => (k * s) / L))); C.push(...c); } };
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a0 = pt(i / n, 0), a1 = pt((i + 1) / n, 0), b0 = pt(i / n, s), b1 = pt((i + 1) / n, s); tri(a0, b0, a1); tri(b0, b1, a1); }
  const g = new THREE.BufferGeometry(); for (const [k, l] of [['position', p], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3)); G.push(g);
}
const donica = (k, i) => (G) => {
  const c = mat('plastik', [0x4a3527, 0x3b2c23, 0x5b4331][i % 3]); G.push(walec([[0.17 * k, 0], [0.19 * k, 0.02], [0.26 * k, 0.44 * k], [0.28 * k, 0.45 * k], [0.28 * k, 0.5 * k], [0.24 * k, 0.5 * k], [0.24 * k, 0.45 * k], [0, 0.45 * k]], 0, 0, c, 18));
  for (let j = 0; j < 15; j++) { const t = j / 15, z = 0.75 + 0.5 * los(i * 17 + j); lisc(G, 0, (0.47 + 0.45 * t) * k, 0, j * 2.4 + i, (0.95 - 0.3 * t) * k * z, 0.10 * k, 0.55 + 0.75 * t, mat('plastik', ...[[0.075, 0.17, 0.045], [0.10, 0.215, 0.055], [0.06, 0.145, 0.06]][j % 3])); }
};
// Kamienny tors: obły blok na płaskim cokole, z wcięciem w pasie i surowym czubem.
function rzezba(C, { u, v, h, z, a }) {
  const p = os(...w(u, v), KAT + a), b = new Carver({ x: p.x, z: p.z, angle: p.angle }), q = C.mb, N = 16, J = 20, y0 = 0.12, P = []; b.mb = q; b.box(-0.55, 0.55, -0.45, 0.45, 0, y0, mat('granit', 0x6d6f70));
  for (let j = 0; j <= J; j++) { const t = j / J, r = (0.27 + 0.13 * Math.sin(t * 6.1 + z) * (1 - t * 0.4) + 0.05 * Math.sin(t * 13 + z * 2)) * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) * 0.9 + 0.1 : 1); for (let i = 0; i < N; i++) { const k = (i / N) * 2 * PI, y = y0 + t * (h - y0), m = r * (1 + 0.16 * Math.sin(k * 2 + t * 3 + z) + 0.16 * (szum(Math.cos(k) * 1.6 + z, y * 1.9, Math.sin(k) * 1.6) - 0.5)), cx = 0.09 * Math.sin(t * 3.4 + z); P.push([...p.w(cx + Math.cos(k) * m * 1.2, Math.sin(k) * m * 0.82), y]); } }
  const at = (j, i) => P[Math.max(0, Math.min(J, j)) * N + ((i + N) % N)], first = q.count;
  for (let j = 0; j <= J; j++) for (let i = 0; i < N; i++) { const [x, zz, y] = at(j, i), A = at(j, i + 1), B = at(j, i - 1), D = at(j + 1, i), E = at(j - 1, i), e = [A[0] - B[0], A[2] - B[2], A[1] - B[1]], f = [D[0] - E[0], D[2] - E[2], D[1] - E[1]], n = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]], L = Math.hypot(...n) || 1, c = 0.72 + 0.4 * szum(x * 7, y * 7, zz * 7); q.vert(x, y, zz, n[0] / L, n[1] / L, n[2] / L, matColor('granit', 0.52 * c, 0.485 * c, 0.43 * c), 0, 0, -1, 0.31); }
  for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N, l = first + j * N; q.tri(l + i, l + N + i, l + k); q.tri(l + k, l + N + i, l + N + k); }
}
function budka({ u0, u1, v0, v1, k }, G, d) { // w osiach pasażu; okienko patrzy na środek pasażu
  const p = v0 > 0 ? -1 : 1, F = p < 0 ? v0 : v1, B = p < 0 ? v1 : v0, m = (u0 + u1) / 2, vm = (v0 + v1) / 2, s = u1 - u0, g = Math.abs(v1 - v0), H = BUDKA_H, front = p < 0 ? minus(X) : X, at = (o) => F + p * o;
  for (const u of [u0 + 0.035, u1 - 0.035]) for (const v of [v0 + 0.035, v1 - 0.035]) G.push(deska(0.07, H, 0.07, u, H / 2, v, CZARNY)); for (const y of [0.06, 1.0, H - 0.035]) for (const v of [v0 + 0.035, v1 - 0.035]) if (!(y === 1.0 && v === (p < 0 ? v0 + 0.035 : v1 - 0.035))) G.push(deska(s - 0.14, 0.06, 0.05, m, y, v, CZARNY)); for (const u of [u0 + 0.035, u1 - 0.035]) for (const y of [0.06, H - 0.035]) G.push(deska(0.05, 0.06, g - 0.14, u, y, vm, CZARNY));
  G.push(deska(s - 0.1, H - 0.08, 0.02, m, H / 2, B + p * 0.05, SKLEJKA), deska(s - 0.1, 0.9, 0.02, m, 0.52, F - p * 0.045, SKLEJKA), deska(s - 0.1, 0.03, g - 0.1, m, 0.045, vm, DESKI)); for (const u of [u0 + 0.03, u1 - 0.03]) G.push(deska(0.02, H - 0.08, g - 0.1, u, H / 2, vm, SKLEJKA));
  for (let i = 0; i < 9; i++) G.push(deska((s + 0.3) / 9 - 0.012, 0.018, g + 0.35, u0 - 0.15 + ((s + 0.3) * (i + 0.5)) / 9, H + 0.03 + 0.012 * (i % 2), vm, mat('plastik', 0xc3cfd0))); // dach z poliwęglanu
  G.push(klocek(s - 0.06, 0.045, 0.42, m, 1.0, at(0.08), DESKI), klocek(s - 0.12, 0.03, 0.72, m, 2.18, at(0.32), SKLEJKA, 0.004)); for (const u of [u0 + 0.1, u1 - 0.1]) G.push(rura([[u, 1.86, at(0)], [u, 2.16, at(0.6)]], 0.009, M.stal)); // lada i podniesiona klapa
  zdjecie(d, [m, H - 0.16, at(0.012)], s - 0.1, 0.3, `budka${k}`, front, 0, 0.25); zdjecie(d, [p < 0 ? u1 - 0.5 : u0 + 0.5, 0.6, at(-0.03)], 0.42, 0.63, 'cennik', front);
  G.push(deska(s - 0.4, 0.025, 0.28, m, 1.55, B + p * 0.2, DESKI), deska(s - 0.4, 0.025, 0.28, m, 1.95, B + p * 0.2, DESKI)); // półki z towarem
  for (let i = 0; i < 16; i++) { const u = u0 + 0.32 + ((s - 0.64) * (i % 8 + 0.5)) / 8, y = i < 8 ? 1.565 : 1.965, c = [0xb3372e, 0xe2b04a, 0x2f6f4f, 0xf2ead9, 0x7b4a8f, 0x33607d][Math.floor(los(i + k * 31) * 6)], h = 0.14 + 0.13 * los(i * 3 + k); G.push(k === 3 || i % 3 ? walec([[0.05, y], [0.07, y + h * 0.4], [0.045, y + h], [0, y + h]], u, B + p * 0.2, mat('gres', c), 9) : deska(0.15, h, 0.13, u, y + h / 2, B + p * 0.2, mat('papier', c))); }
  if (k < 3) G.push(klocek(0.9, 0.86, 0.5, u0 + 0.75, 0.47, vm + p * -0.05, SKLEJKA), klocek(0.55, 0.32, 0.42, u0 + 0.7, 1.06, vm, M.jasna), krazek(0.13, 0.02, u0 + 0.7, 1.22, vm, M.ciemny, 'y'));
}
function altana({ u0, u1, v0, v1, k }, G) {
  const H = ALTANA_H, tyl = k ? v1 : v0, p = k ? -1 : 1, L = mat('drewno', 0xb48a55), D = mat('drewno', 0x8c6a42), n = Math.round((u1 - u0) / 0.145), m = (u0 + u1) / 2, vm = (v0 + v1) / 2;
  for (let i = 0; i < n; i++) G.push(deska((u1 - u0) / n - 0.006, 0.03, v1 - v0, u0 + ((u1 - u0) * (i + 0.5)) / n, 0.125, vm, shade(L, 0.82 + 0.3 * los(i + k * 9)))); G.push(deska(u1 - u0, 0.11, v1 - v0 - 0.04, m, 0.055, vm, D));
  for (const u of [u0 + 0.06, u1 - 0.06]) for (const v of [v0 + 0.06, v1 - 0.06]) G.push(klocek(0.12, H - 0.14, 0.12, u, 0.14 + (H - 0.14) / 2, v, D, 0.006)); for (const v of [v0 + 0.06, v1 - 0.06]) G.push(klocek(u1 - u0, 0.14, 0.1, m, H + 0.05, v, D, 0.006)); for (const u of [u0 + 0.06, u1 - 0.06]) G.push(klocek(0.1, 0.14, v1 - v0, u, H + 0.02, vm, D, 0.006));
  for (let y = 0.3; y < H - 0.1; y += 0.17) G.push(deska(u1 - u0 - 0.24, 0.09, 0.022, m, y, tyl + p * 0.04, shade(L, 0.85 + 0.25 * los(y * 7 + k)))); for (let u = u0 + 0.3; u < u1 - 0.2; u += 0.34) G.push(deska(0.045, 0.1, v1 - v0 - 0.1, u, H + 0.13, vm, L));
  { const u = k ? u0 + 1.1 : u0 + 1.5, v = vm + (k ? 0.5 : -0.3); G.push(klocek(0.9, 0.4, 0.6, u, 0.35, v, SKLEJKA, 0.008)); for (const q of [-0.25, 0.25]) G.push(klocek(0.4, 0.07, 0.5, u + q, 0.585, v, mat('plotno', q < 0 ? 0x2f5f6b : 0xb9552f), 0.03)); }
  if (k) for (const [u, v, a] of [[u0 + 2.5, vm + 0.15, 0], [u0 + 3.6, vm + 0.25, 0]]) { for (const s of [-1, 1]) G.push(rura([[u + s * 0.29, 0.14, v - 0.55], [u + s * 0.29, 0.98, v + 0.42]], 0.018, D), rura([[u + s * 0.25, 0.14, v + 0.5], [u + s * 0.25, 0.52, v - 0.42]], 0.018, D)); const c = mat('plotno', a ? 0xd9a441 : u > u0 + 3 ? 0xd9a441 : 0xa63c34); for (let i = 0; i < 6; i++) { const f = (t) => [0.42 + 0.56 * t - 0.16 * Math.sin(t * PI), v - 0.42 + 0.86 * t], A = f(i / 6), B = f((i + 1) / 6), g = new THREE.BoxGeometry(0.5, 0.012, Math.hypot(B[0] - A[0], B[1] - A[1]) + 0.01).rotateX(-Math.atan2(B[0] - A[0], B[1] - A[1])).translate(u, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2); G.push(paint(g, ...c)); } }
}
function stol(G, x, i) {
  const { L, a, h, lawa, b, hl } = STOL, n = 5; for (let j = 0; j < n; j++) G.push(klocek(2 * L, 0.04, (2 * a) / n - 0.006, x, h - 0.02, -a + (2 * a * (j + 0.5)) / n, shade(DESKI, 0.8 + 0.3 * los(j + i * 7)), 0.006)); for (const s of [-1, 1]) { for (const q of [-1, 1]) G.push(klocek(2 * L, 0.04, b * 0.95, x, hl - 0.02, s * lawa + q * b * 0.5, shade(DESKI, 0.8 + 0.3 * los(q + s * 3 + i * 11)), 0.006)); }
  for (const s of [-1, 1]) { const u = x + s * (L - 0.25); G.push(deska(0.05, h - 0.04, 0.05, u, (h - 0.04) / 2, -a + 0.08, CZARNY), deska(0.05, h - 0.04, 0.05, u, (h - 0.04) / 2, a - 0.08, CZARNY), deska(0.05, 0.05, 2 * a - 0.1, u, h - 0.065, 0, CZARNY), deska(0.05, 0.05, 2 * lawa, u, 0.2, 0, CZARNY)); for (const q of [-1, 1]) G.push(deska(0.05, hl - 0.04, 0.05, u, (hl - 0.04) / 2, q * lawa, CZARNY), deska(0.05, 0.04, 2 * b, u, hl - 0.06, q * lawa, CZARNY)); }
}
const totem = (i) => (G, d) => { const { a, b, h } = TOTEM, S = mat('lakier', 0x6b7073); G.push(klocek(2 * a, h - 0.12, 2 * b, 0, 0.12 + (h - 0.12) / 2, 0, S, 0.02), deska(2 * a - 0.2, 0.12, 2 * b - 0.1, 0, 0.06, 0, M.czarny)); for (const s of [-1, 1]) for (let j = 0; j < 6; j++) G.push(deska(0.02, h - 0.24, 0.025, s * (a + 0.006), h / 2 + 0.05, -b + 0.05 + (j * (2 * b - 0.1)) / 5, M.czarny)); d.add([0, 1.24, b + 0.006], X, Y, 1.02, 1.62, pole(`totem${i % 2}`), 1.1); d.add([0, 1.24, -b - 0.006], minus(X), Y, 1.02, 1.62, i === 1 ? pole('mapa') : pole(`totem${(i + 1) % 2}`), 1.1); };
// Żółta ławka-wyspa: sześciokątne siedzisko na skośnych nogach i wyższy blat.
const wyspa = (G) => {
  const { a, b, h, hb } = WYSPA, R = [[-a, 0], [-a * 0.55, -b], [a * 0.5, -b], [a, 0.1], [a * 0.45, b], [-a * 0.6, b]], S = 9;
  for (let i = 0; i < S; i++) { const z = -b + ((i + 0.5) * 2 * b) / S; const x = (s) => { let e = 0; for (let j = 0; j < 6; j++) { const [p, q] = [R[j], R[(j + 1) % 6]]; if ((p[1] - z) * (q[1] - z) <= 0 && p[1] !== q[1]) { const t = p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]); if (t * s > e) e = t * s; } } return e; }, l = x(-1), r = x(1); G.push(klocek(l + r, 0.045, (2 * b) / S - 0.012, (r - l) / 2, h - 0.022, z, shade(ZOLTY, 0.92 + 0.14 * los(i)), 0.008)); }
  for (let j = 0; j < 6; j++) { const [p, q] = [R[j], R[(j + 1) % 6]]; G.push(rura([[p[0] * 0.94, h - 0.06, p[1] * 0.94], [q[0] * 0.94, h - 0.06, q[1] * 0.94]], 0.022, CZARNY), rura([[p[0] * 0.9, h - 0.06, p[1] * 0.9], [p[0] * 0.74, 0, p[1] * 0.74]], 0.018, CZARNY)); }
  G.push(klocek(1.4, 0.04, 0.6, 0, hb - 0.02, 0, M.czarny, 0.01)); for (const s of [-1, 1]) for (const q of [-1, 1]) G.push(rura([[s * 0.62, hb - 0.04, q * 0.24], [s * 0.45, h, q * 0.14]], 0.016, CZARNY));
};
function kiosk(G, d) { // kiosk z goframi: wielkie pola żółte, białe i czarne
  const { u0, u1, v0, v1, h } = GOFRY, s = u1 - u0, g = v1 - v0, m = (u0 + u1) / 2, vm = (v0 + v1) / 2, K = [ZOLTY, mat('lakier', 0xeceae2), CZARNY]; G.push(deska(s - 0.06, h - 0.02, g - 0.06, m, h / 2, vm, CZARNY));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const y = 0.28 + ((h - 0.32) * (j + 0.5)) / 3, a = (g / 4) - 0.02, b = (h - 0.32) / 3 - 0.02, v = v0 + (g * (i + 0.5)) / 4; for (const u of [u0, u1]) if (!(u === u1 && j === 1 && (i === 1 || i === 2))) G.push(deska(0.03, b, a, u, y, v, K[(i * 2 + j) % 3])); if (i < 3) for (const e of [v0, v1]) G.push(deska(s / 3 - 0.02, b, 0.03, u0 + (s * (i + 0.5)) / 3, y, e, K[(i + j * 2 + 1) % 3])); }
  G.push(deska(0.02, 0.78, g / 2 - 0.1, u1 - 0.02, 1.52, vm, M.szklo), klocek(0.34, 0.04, g / 2, u1 + 0.12, 1.08, vm, M.jasna)); const w = [0, 0, -1]; zdjecie(d, [u1 + 0.02, 2.32, vm], 1.5, 0.42, 'budka0', w, 0, 0.6); zdjecie(d, [u1 - 0.005, 1.5, vm + 0.6], 0.4, 0.6, 'cennik', w, 0, 0.3);
}
const naBeczce = (d, r, y, s, h, k, a0 = 0) => { const [a, b, sz, wy] = pole(k), n = 4; for (let i = 0; i < n; i++) { const t = a0 + (((i + 0.5) / n - 0.5) * s) / r, c = Math.cos(t), q = Math.sin(t); d.add([q * (r + 0.004), y, c * (r + 0.004)], [c, 0, -q], Y, s / n + 0.004, h, [a + (sz * i) / n, b, sz / n, wy]); } };
const beczka = (b, i) => (G, d) => { const { r, h } = BECZKA; G.push(walec([[r * 0.9, 0], [r * 0.92, 0.02], [r * 0.96, 0.25], [r * 1.02, 0.27], [r * 1.02, 0.3], [r * 0.97, 0.32], [r * 0.97, 0.56], [r * 1.02, 0.58], [r * 1.02, 0.61], [r * 0.96, 0.63], [r * 0.93, h - 0.02], [r * 0.95, h], [r * 0.87, h], [r * 0.86, h - 0.07], [0, h - 0.07]], 0, 0, ZIELEN, 22), walec([[0, h - 0.06], [r * 0.85, h - 0.06]].reverse(), 0, 0, ZIEMIA, 12)); naBeczce(d, r * 0.97, 0.44, 0.5, 0.2, 'beczka', 0); naBeczce(d, r * 0.97, 0.44, 0.5, 0.2, 'beczka', PI); if (b.slup) G.push(rura([[0.12, h - 0.1, -0.1], [0.12, 2.9, -0.1]], 0.017, CZARNY)); if (i % 2) G.push(...kwiaty(0, h + 0.3, 0, 0.26, 0.2, i)); };
// Kwiaty: drobne czerwone i białe główki nad liśćmi.
function kwiaty(x, y, z, r, h, k, ile = 11) { return Array.from({ length: ile }, (_, i) => { const a = i * 2.4 + k, q = Math.sqrt(los(i * 3 + k)) * r, s = 0.028 + 0.02 * los(i + k * 5); return paint(new THREE.IcosahedronGeometry(s, 0).translate(x + Math.cos(a) * q, y + h * (0.6 + 0.4 * los(i * 7 + k)), z + Math.sin(a) * q), ...mat('plotno', [0xc22a2a, 0xe9e4e0, 0xd2416a][(i + k) % 3])); }); }
const skrzynia = (i) => (G) => { const { a, b, h } = SKRZYNIA; for (const s of [-1, 1]) { for (let j = 0; j < 4; j++) { const y = 0.05 + ((h - 0.06) * (j + 0.5)) / 4; G.push(deska(2 * a, (h - 0.06) / 4 - 0.008, 0.025, 0, y, s * (b - 0.012), shade(CIEMNA, 0.85 + 0.3 * los(j + i * 5 + s)))); G.push(deska(0.025, (h - 0.06) / 4 - 0.008, 2 * b - 0.05, s * (a - 0.012), y, 0, shade(CIEMNA, 0.85 + 0.3 * los(j + i * 3)))); } G.push(deska(0.05, h, 0.05, s * (a - 0.03), h / 2, b - 0.03, CIEMNA), deska(0.05, h, 0.05, s * (a - 0.03), h / 2, -b + 0.03, CIEMNA)); } G.push(deska(2 * a - 0.05, 0.02, 2 * b - 0.05, 0, h - 0.06, 0, ZIEMIA)); for (const q of [-0.45, 0.05, 0.5]) G.push(...kwiaty(q, h + 0.1, 0, 0.2, 0.22, i * 3 + Math.round(q * 10), 8)); };
const slup = (G) => { const { a, h } = SLUP; G.push(klocek(2 * a, h, 2 * a, 0, h / 2, 0, BETON, 0.02), deska(2 * a + 0.16, 0.04, 2 * a + 0.16, 0, 0.02, 0, mat('lany', 0x7d7b75))); for (let y = 2.6; y < h - 0.6; y += 0.38) G.push(rura([[a, y, -0.1], [a + 0.13, y, -0.1], [a + 0.13, y, 0.1], [a, y, 0.1]], 0.009, M.ocynk, 0.03)); G.push(deska(0.9, 0.06, 0.06, 0, h - 0.25, a + 0.05, M.ocynk), deska(0.9, 0.06, 0.06, 0, h - 0.25, -a - 0.05, M.ocynk), klocek(0.24, 0.36, 0.14, 0, 1.45, a + 0.07, M.ocynk)); };
function fotoZaklad(G, d) { // żebrowana szara blacha i witryna oklejona żółtymi i czerwonymi hasłami
  const { u0, u1, v, d: gr, h } = FOTO, B = mat('blacha', 0x8e9395), f = v + gr, s0 = 6.6, s1 = 15.6; G.push(deska(u1 - u0, h, gr - 0.03, (u0 + u1) / 2, h / 2, v + (gr - 0.03) / 2, shade(B, 0.8)), deska(u1 - u0 + 0.1, 0.1, gr + 0.06, (u0 + u1) / 2, h + 0.05, v + gr / 2, shade(B, 0.7)));
  for (let u = u0 + 0.09; u < u1; u += 0.18) { const nad = u > s0 - 0.1 && u < s1 + 0.1, y0 = nad ? 3.35 : 0.12; G.push(deska(0.09, h - y0, 0.03, u, (h + y0) / 2, f - 0.015, B)); }
  G.push(deska(s1 - s0, 2.55, 0.02, (s0 + s1) / 2, 1.4, f - 0.025, M.szklo)); for (let u = s0; u <= s1 + 0.01; u += (s1 - s0) / 6) G.push(deska(0.07, 2.6, 0.06, u, 1.4, f - 0.01, M.ciemny)); for (const y of [0.1, 2.7]) G.push(deska(s1 - s0 + 0.07, 0.08, 0.06, (s0 + s1) / 2, y, f - 0.01, M.ciemny)); G.push(klocek(s1 - s0 + 0.2, 0.62, 0.12, (s0 + s1) / 2, 3.05, f + 0.03, CZERWONY, 0.01));
  const q = (u, y, a, b, k, bl = 0) => zdjecie(d, [u, y, f - 0.012], a, b, k, X, 0, bl); zdjecie(d, [(s0 + s1) / 2 - 2, 3.05, f + 0.094], 3.1, 0.58, 'odbitka', X, 0, 0.7); zdjecie(d, [(s0 + s1) / 2 + 2.3, 3.05, f + 0.094], 3.4, 0.42, 'wydruki', X, 0, 0.5);
  q(7.35, 1.75, 1.3, 0.82, 'zdjecia', 0.15); q(8.85, 1.1, 1.3, 0.82, 'ksero', 0.15); q(8.85, 2.15, 1.3, 0.82, 'zdjecia', 0.15); q(12.0, 1.6, 0.3, 0.16, 'pchac'); q(12.0, 1.35, 0.4, 0.2, 'godziny'); q(13.35, 1.75, 1.3, 0.82, 'ksero', 0.15); q(14.85, 1.2, 1.3, 0.82, 'zdjecia', 0.15); G.push(rura([[11.3, 0.95, f + 0.03], [11.3, 1.75, f + 0.03]], 0.014, M.stal));
  zdjecie(d, [4.4, 1.9, f + 0.003], 1.9, 0.9, 'tag1', X, 0.05); q(16.6, 1.3, 1.2, 0.84, 'karteczki');
}
function mur(G, d, lampy) { // brudny beton: zacieki, plakaty, drzwi techniczne, napisy sprayem, blachy na dachu
  const { u0, u1, v, h } = MUR, B = mat('lany', 0xaeaba2), s = u1 - u0; G.push(deska(s + 0.06, 0.09, 0.42, (u0 + u1) / 2, h + 0.03, v - 0.13, mat('blacha', 0x6b6f70)), deska(s, 0.3, 0.05, (u0 + u1) / 2, 0.15, v + 0.02, shade(B, 0.72))); for (let i = 0; i <= 5; i++) G.push(klocek(0.26, h, 0.1, u0 + 0.13 + ((s - 0.26) * i) / 5, h / 2, v + 0.03, B, 0.012));
  for (let i = 0; i < 5; i++) d.add([u0 + (s * (i + 0.5)) / 5, h / 2, v + 0.006], i % 2 ? X : X, Y, s / 5, h, pole('brud'));
  for (const u of [30.9, 41.4]) { G.push(deska(2.1, 2.5, 0.05, u, 1.25, v + 0.025, shade(CZARNY, 0.7))); for (const q of [-0.5, 0.5]) { G.push(klocek(0.96, 2.36, 0.05, u + q, 1.2, v + 0.055, CZARNY, 0.006)); for (let j = 0; j < 9; j++) { const g = new THREE.BoxGeometry(0.66, 0.05, 0.012).rotateX(0.6).translate(u + q, 0.42 + j * 0.075, v + 0.088); G.push(paint(g, ...shade(CZARNY, 1.5))); } G.push(klocek(0.03, 0.16, 0.05, u + q * 0.16, 1.1, v + 0.1, M.stal)); } zdjecie(d, [u + 0.5, 1.75, v + 0.083], 0.32, 0.48, 'drzwi'); }
  // Plakaty klejone jeden na drugi.
  const PL = [[27.35, 1.62, 0], [28.1, 1.6, 1], [28.85, 1.63, 7], [33.0, 1.55, 2], [33.74, 1.58, 5], [34.5, 1.55, 3], [35.22, 1.6, 0], [35.95, 1.57, 6], [33.35, 2.62, 1], [34.1, 2.6, 7], [35.6, 2.63, 2], [37.4, 1.6, 4], [38.1, 1.66, 3], [43.4, 1.6, 6], [44.12, 1.62, 1], [44.9, 1.58, 5], [45.62, 1.62, 0], [46.35, 1.6, 7], [43.8, 2.64, 3], [45.3, 2.62, 2], [28.4, 2.66, 5]];
  PL.forEach(([u, y, k], i) => zdjecie(d, [u, y, v + 0.012], 0.7, 0.99, `plakat${k}`, X, (los(i * 5) - 0.5) * 0.05)); zdjecie(d, [39.2, 1.3, v + 0.014], 1.05, 0.73, 'karteczki', X, 0.02); for (const [u, y, a, b, k] of [[29.6, 0.75, 1.5, 0.72, 'tag0'], [36.8, 2.75, 1.7, 0.56, 'tag1'], [40.2, 2.9, 1.3, 0.62, 'tag0'], [42.9, 0.62, 1.4, 0.46, 'tag1'], [47, 2.7, 1, 0.48, 'tag0']]) zdjecie(d, [u, y, v + 0.016], a, b, k, X, 0.04); zdjecie(d, [41.35, 1.05, v + 0.12], 1.3, 0.5, 'tag1', X, -0.06); zdjecie(d, [46.2, 3.62, v + 0.05], 2.4, 0.64, 'festiwal', X, 0, 0.5);
  G.push(klocek(0.5, 0.72, 0.18, 32.3, 1.55, v + 0.09, M.ocynk), rura([[32.3, 1.9, v + 0.06], [32.3, 3.75, v + 0.06], [46.8, 3.75, v + 0.06]], 0.018, M.ocynk)); // skrzynka i rurka z kablem
  for (const u of [30.9, 36.5, 41.4]) { G.push(klocek(0.34, 0.12, 0.22, u, 3.25, v + 0.12, CZARNY)); lampy.box(u - 0.13, u + 0.13, v + 0.04, v + 0.2, 3.17, 3.19, GLOW, { bottom: true }); }
  for (const [u, q] of [[29.5, 1.3], [38.3, 1.8], [45, 1.2]]) G.push(klocek(1.1, 0.9, 0.9, u, h + 0.5, v - q, mat('blacha', 0x9da2a3)), walec([[0.22, h + 0.9], [0.22, h + 1.5], [0.34, h + 1.55], [0.3, h + 1.72], [0, h + 1.76]], u, v - q, mat('ocynk', 0x8d9294), 14)); G.push(deska(14, 0.42, 0.5, 37, h + 0.35, v - 2.6, mat('ocynk', 0x9aa0a2)));
}
function kawiarniaRelax(G, d, k) { // czerwona markiza, tablica i czarne skrzynki po napoju z deską do siedzenia
  const { u0, u1, v, h } = KAWIARNIA, m = (u0 + u1) / 2; k.face([[u0 + 0.2, h - 0.12, v], [u1 - 0.2, h - 0.12, v], [u1 - 0.2, 2.42, v + 1.45], [u0 + 0.2, 2.42, v + 1.45]], mat('plotno', 0xb5352b), [0, 1, 0.4]); k.face([[u0 + 0.2, h - 0.13, v], [u1 - 0.2, h - 0.13, v], [u1 - 0.2, 2.41, v + 1.45], [u0 + 0.2, 2.41, v + 1.45]], mat('plotno', 0x8a2a23), [0, -1, -0.4]); k.face([[u0 + 0.2, 2.42, v + 1.45], [u1 - 0.2, 2.42, v + 1.45], [u1 - 0.2, 2.2, v + 1.46], [u0 + 0.2, 2.2, v + 1.46]], mat('plotno', 0xb5352b), [0, 0, 1]); k.face([[u0 + 0.2, 2.42, v + 1.44], [u1 - 0.2, 2.42, v + 1.44], [u1 - 0.2, 2.2, v + 1.45], [u0 + 0.2, 2.2, v + 1.45]], mat('plotno', 0x8a2a23), [0, 0, -1]);
  G.push(klocek(3.7, 0.8, 0.08, m, h + 0.42, v + 0.02, M.czarny)); zdjecie(d, [m, h + 0.42, v + 0.066], 2.72, 0.74, 'kawa', X, 0, 0.8);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2 + (i === 4 ? 1 : 0); j++) { const u = 20.6 + i * 0.8, y = 0.14 + j * 0.29; G.push(klocek(0.4, 0.28, 0.3, u, y, -5.32, M.czarny, 0.01)); zdjecie(d, [u, y, -5.168], 0.32, 0.14, 'cola', X); } G.push(klocek(3.1, 0.045, 0.34, 21.8, 0.61, -5.32, DESKI, 0.006));
  zdjecie(d, [25.2, 1.6, v + 0.05], 0.62, 0.96, 'menu', X, 0, 0.2);
}
function lokale(G, d) { // szyldy i słoiki na szybach restauracji w długim bloku
  const { v, pietro: [a, b, h] } = PARTER, f = v + 0.06; G.push(klocek(4.9, 1.24, 0.08, 111.4, 3.45, f + 0.02, M.czarny)); zdjecie(d, [111.4, 3.45, f + 0.066], 4.7, 1.1, 'sloj', X, 0, 1.3);
  for (let i = 0; i < 9; i++) { const u = 101.6 + i * 2.45; if (Math.abs(u - 111.4) > 1.4) zdjecie(d, [u, 1.45, f], 2, 1, `sloiki${i % 2}`, X, 0, 0.25); zdjecie(d, [u, 5.3, f - 0.04], 2, 1, `sloiki${(i + 1) % 2}`, X, 0, 0.25); }
  G.push(deska(b - a + 0.3, 0.14, 0.5, (a + b) / 2, h + 0.05, v - 0.1, CZARNY)); G.push(klocek(4.3, 0.9, 0.08, 138.2, 3.42, f + 0.02, CZERWONY)); zdjecie(d, [138.2, 3.42, f + 0.066], 3.9, 0.84, 'bistro', X, 0, 0.8); G.push(klocek(4, 0.9, 0.08, 158, 3.42, f + 0.02, M.czarny)); zdjecie(d, [158, 3.42, f + 0.066], 3.7, 0.84, 'sushi', X, 0, 0.8);
  for (const [u, k] of [[125.4, 'menu'], [145.4, 'menu'], [154, 'cennik']]) zdjecie(d, [u, 1.5, f], 0.6, 0.93, k, X, 0, 0.2);
}

export function pasazWiecha({ propMaterial, lampMaterial }) {
  if (!SCIANY.length || typeof document === 'undefined') return []; const out = [], os0 = { x: PASAZ.x, z: PASAZ.z, angle: KAT };
  const siatka = (c, name, at, material = propMaterial, cast = true) => { if (!c.mb.count) return; const m = c.mesh(material, { cast }); m.name = name; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; out.push(m); }, nowy = () => { const c = new Carver(os0); c.mb = new MeshBuilder(true); return c; };
  for (const o of ODCINKI) {
    const [, , nazwa] = o, na = (l, f = (q) => q[0]) => l.filter((q) => naOdcinku(o, f(q))), maszty = nowy(), swiatla = nowy(), sznury = nowy(), kraty = nowy(), male = new Zestaw(), duze = new Zestaw(), bryly = nowy(), donice = [];
    const przy = (z, u, v, kat, fn) => z.dodaj(...w(u, v), KAT + kat, fn), wOsi = (z, fn) => z.dodaj(PASAZ.x, PASAZ.z, KAT, fn);
    for (const [x, z] of MASTS) { const [u, v] = PASAZ.l(x, z); if (naOdcinku(o, u)) maszt(maszty, swiatla, u, v); } for (const s of na(SCIANY, (q) => q.u0)) krata(kraty, s);
    for (const [u, v] of na(SLUPY)) { przy(duze, u, v, 0, slup); for (const k of [-1, 1]) swiatla.box(u - 0.42, u + 0.42, v + k * 0.33 - 0.07, v + k * 0.33 + 0.07, SLUP.h - 0.5, SLUP.h - 0.47, GLOW, { bottom: true }); wOsi(duze, (G) => { for (const k of [-1, 1]) for (const q of [-0.26, 0.26]) G.push(klocek(0.34, 0.3, 0.14, u + q, SLUP.h - 0.36, v + k * 0.35, M.czarny)); }); }
    na(BUDKI, (q) => q.u0).forEach((q) => { wOsi(male, (G, d) => budka(q, G, d)); swiatla.box((q.u0 + q.u1) / 2 - 0.35, (q.u0 + q.u1) / 2 + 0.35, (q.v0 + q.v1) / 2 - 0.06, (q.v0 + q.v1) / 2 + 0.06, 2.42, 2.45, GLOW, { bottom: true }); }); na(ALTANY, (q) => q.u0).forEach((q) => wOsi(duze, (G) => altana(q, G)));
    na(STOLY).forEach(([u, v], i) => przy(male, u, v, 0, (G) => stol(G, 0, i))); na(DONICE).forEach(([u, v, k], i) => przy(male, u, v, 0, donica(k, i))); na(TOTEMY).forEach(([u, v, i]) => przy(duze, u, v, 90, totem(i))); if (naOdcinku(o, WYSPA.u)) przy(male, WYSPA.u, WYSPA.v, WYSPA.kat, wyspa); if (naOdcinku(o, GOFRY.u0)) wOsi(duze, kiosk);
    na(BECZKI, (q) => q.u).forEach((b, i) => { przy(male, b.u, b.v, 0, beczka(b, i)); const [x, z] = w(b.u, b.v); donice.push({ x, z, r: 0.27, h: 0.34, y: BECZKA.h - 0.08 }); }); [...na(SKRZYNIE), ...na(KWIETNIKI)].forEach(([u, v], i) => { przy(male, u, v, 0, skrzynia(i)); for (const q of [-0.48, 0, 0.48]) { const [x, z] = w(u + q, v); donice.push({ x, z, r: 0.24, h: 0.24 + 0.1 * los(i + q), y: SKRZYNIA.h - 0.06 }); } });
    PLYTY.forEach(([u, v], i) => { if (naOdcinku(o, u)) wOsi(male, (G, d) => d.add([u, 0.008, v], X, minus(Z), 1.2, 0.9, pole(`gwiazda${i}`))); });
    if (o[0] < 0) { wOsi(duze, (G, d) => { fotoZaklad(G, d); mur(G, d, swiatla); kawiarniaRelax(G, d, bryly); G.push(klocek(3.7, 0.86, 0.08, 55.9, 3.58, MUR.v + 0.04, CZERWONY)); zdjecie(d, [55.9, 3.58, MUR.v + 0.086], 3.5, 0.75, 'bistro', X, 0, 0.8); }); for (const [u, v] of BIALE) for (const s of [-1, 1]) { const [x, z] = w(u + s * 1.5, v - 1.05); donice.push({ x, z, r: 0.2, h: 0.4, y: 0.42 }); przy(male, u + s * 1.5, v - 1.05, 0, (G) => G.push(walec([[0.15, 0], [0.2, 0.42], [0.22, 0.45], [0.17, 0.45], [0.17, 0.4], [0, 0.4]], 0, 0, M.ciemny, 14))); } }
    if (o[0] === 70) wOsi(duze, lokale);
    PLANSZE_WARS.filter((p) => naOdcinku(o, p[0])).forEach(([u, y, s, h, k]) => wOsi(duze, (G, d) => zdjecie(d, [u, y, 4.3], s, h, k, minus(X), 0, 0.35)));
    for (const [u, v, h] of na(SLUPKI)) sznury.box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, 0, h, CZARNY); for (const g of GIRLANDY) if (naOdcinku(o, g[0][0])) girlanda(sznury, swiatla, g);
    if (o[0] === 226) { const { u0, u1, v0, v1, h, slupy } = GAJ; for (const [u, v] of slupy) { sznury.box(u - 0.05, u + 0.05, v - 0.05, v + 0.05, 0, h, CZARNY); sznury.box(u - 0.18, u + 0.18, v - 0.18, v + 0.18, 0, 0.03, M.ocynk); } for (let i = 0; i <= 5; i++) { const v = v0 + ((v1 - v0) * i) / 5; girlanda(sznury, swiatla, [[u0, h - 0.1, v], [(u0 + u1) / 2, h - 0.25, v + 0.4], [u1, h - 0.1, v]], 1.15); } for (const u of [u0, (u0 + u1) / 2, u1]) for (let i = 0; i < 5; i++) sznury.bar([u, h - (u > u0 && u < u1 ? 0.25 : 0.1), v0 + ((v1 - v0) * i) / 5], [u, h - (u > u0 && u < u1 ? 0.25 : 0.1), v0 + ((v1 - v0) * (i + 1)) / 5], 0.012, M.czarny); }
    na(RZEZBY, (q) => q.u).forEach((r) => rzezba(bryly, r));
    siatka(maszty, `Pasaż Wiecha: maszty (${nazwa})`, 420); siatka(kraty, `Pasaż Wiecha: kraty (${nazwa})`, 320); siatka(sznury, `Pasaż Wiecha: sznury (${nazwa})`, 110); siatka(bryly, `Pasaż Wiecha: rzeźby (${nazwa})`, 160); siatka(swiatla, `Pasaż Wiecha: światła (${nazwa})`, 300, lampMaterial, false);
    for (const [z, n, at, atD] of [[male, 'meble', 90, 80], [duze, 'zabudowa', 220, 180]]) for (const m of z.siatki(`Pasaż Wiecha: ${n} (${nazwa})`, at, atD)) { if (/druk$/.test(m.name)) m.material = drukPasazu(); out.push(m); }
    const rosliny = buildHedges([], donice); if (rosliny) { rosliny.name = `Pasaż Wiecha: donice (${nazwa})`; rosliny.userData.lod.at = 90; out.push(rosliny); }
    const pnacza = buildClimbers(na(SCIANY, (q) => q.u0).filter((s) => s.g).map((s, i) => ({ w: (u, d) => w(u, DOMY_LICO - 0.05 - d), n: [Math.sin(PASAZ.a), -Math.cos(PASAZ.a)], u0: s.u0, u1: s.u1, y1: s.y1, g: s.g, k: Math.round(s.u0) + i }))); if (pnacza) { pnacza.name = `Pasaż Wiecha: pnącza (${nazwa})`; out.push(pnacza); }
  }
  for (const s of SCIANY) if (s.g) for (const t of [0.27, 0.73]) { const u = s.u0 + (s.u1 - s.u0) * t, [x, z] = w(u, 2.9); floodSpots.push(x, 3.4, z, 13, 34); } // reflektory w posadzce pod pnączami
  // Składane krzesła i stoliki, klimatyzatory na dachu dobudówki: gotowe modele z plików, z bliska podmieniane same.
  const ZEST = 'outdoor_table_chair_set_01', kol = (h) => new THREE.Color(h), krz = [[], []], sto = [[], []];
  [STOLIKI, BIALE].forEach((l, g) => l.forEach(([u, v, a]) => { const [x, z] = w(u, v), t = ((KAT + a) * PI) / 180; sto[g].push({ x, y: 0, z, a: t }); for (const s of [-1, 1]) krz[g].push({ x: x + Math.cos(t) * s * 0.66, y: 0, z: z + Math.sin(t) * s * 0.66, a: t + (s * PI) / 2 + (los(u + s) - 0.5) * 0.3 }); }));
  for (const [g, c, col] of [[0, 0xc0362c, '#e0463a'], [1, 0xe6e4dc, '#f4f2ea']]) { krz[g].forEach((q) => { q.col = kol(col); }); out.push(sztuki(`Pasaż Wiecha: krzesła ${g}`, para(`krzesło pasażu ${g}`, KRZESLO(0xffffff)), krz[g], { at: 80, hdAt: 24, cast: true, plik: { nazwa: ZEST, czesc: 'krzeslo' } }), sztuki(`Pasaż Wiecha: stoliki ${g}`, para(`stolik pasażu ${g}`, STOLIK(g ? 0xe6e4dc : 0xb98d55)), sto[g], { at: 80, hdAt: 24, cast: true, plik: { nazwa: ZEST, czesc: 'stol' } })); }
  out.push(sztuki('Pasaż Wiecha: klimatyzatory', para('klimatyzator dachowy', () => zlacz(KLIMA())), [28, 32.2, 33.3, 35.6, 41.6, 42.7, 43.8, 47].map((u) => { const [x, z] = w(u, MUR.v - 0.75); return { x, y: MUR.h + 0.02, z, a: PASAZ.a }; }), { at: 120, hdAt: 26, cast: true, plik: { nazwa: 'exterior_aircon_unit' } }));
  return out;
}
