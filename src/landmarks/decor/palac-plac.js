// Wyposażenie placu przed Pałacem od wschodu: murki, ławy, głazy i okrągła ławka w jednej siatce. Miejsca, wymiary i kształt kamieni: ../palac-plac.js.
// Brud, wosk i mech siedzą w kolorze wierzchołków, a fakturę granitu, betonu i drewna dokłada propMaterial.
import { Carver } from './rzezbiarz.js';
import { MeshBuilder } from '../../world/geometry.js';
import { matColor } from '../../world/przedmioty.js';
import { markGround } from '../../world/grass.js';
import { MUREK as M, KRAG, LAWA_GLAZ, GRANIT, LAWA, GLAZ, KLOCEK, PLYTY, placSolids, kamien, szum } from '../palac-plac.js';

export const mieszaj = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), krok = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const ZIEMIA = [0.085, 0.072, 0.055], WOSK = [0.045, 0.043, 0.042], MECH = [0.10, 0.13, 0.05], POROST = [0.42, 0.41, 0.30];
const JASNY = [0.50, 0.485, 0.45], BETON = [0.45, 0.435, 0.40], SZARY = [0.29, 0.285, 0.275], GLAZOWY = [0.27, 0.25, 0.225];

// Ściana z siatki wierzchołków, żeby barwa mogła się zmieniać: p(s, t) → [u, y, v], barwa(u, y, v) → [r, g, b], n = normalna [u, y, v].
export function pole(q, o, p, n, nx, ny, as, barwa) {
  const [cx, cz] = [o.w(n[0], n[2]), o.w(0, 0)].reduce((a, b) => [a[0] - b[0], a[1] - b[1]]), first = q.count;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [u, y, v] = p(i / nx, j / ny), [x, z] = o.w(u, v); q.vert(x, y, z, cx, n[1], cz, matColor(as, ...barwa(u, y, v)), 0, 0, -1, 0.31); }
  const g = (k) => [q.p[(first + k) * 3], q.p[(first + k) * 3 + 1], q.p[(first + k) * 3 + 2]], a = g(0), b = g(1), c = g(nx + 1), e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]);
  const odwrot = (e[1] * f[2] - e[2] * f[1]) * cx + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * cz < 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = first + j * (nx + 1) + i, l = k + nx + 1; if (odwrot) { q.tri(k, l, k + 1); q.tri(k + 1, l, l + 1); } else { q.tri(k, k + 1, l); q.tri(k + 1, l + 1, l); } }
}
// Blok z fazowaną górną krawędzią (r). Bok ciemnieje ku ziemi, a kanty z woskiem i rysami tam, gdzie wskazuje `slizg` (lista boków: 'v0', 'v1').
export function blok(q, o, [u0, u1, v0, v1, y0, y1], as, kolor, { r = 0.012, slizg = [], oczko = 0.32, spod = false, ton = 1, u = [u0, u1] } = {}) {
  const [x, z] = o.w((u0 + u1) / 2, (v0 + v1) / 2), los = szum(x * 3.1, y1 * 7, z * 3.1) * 0.16 + 0.92, nu = Math.max(1, Math.round((u1 - u0) / oczko)), nv = Math.max(1, Math.round((v1 - v0) / oczko));
  const baza = (a, y, b) => { const [X, Z] = o.w(a, b), plam = szum(X * 1.3, y * 1.5, Z * 1.3) * 0.6 + szum(X * 5, y * 5, Z * 5) * 0.4; return mieszaj(kolor.map((c) => c * los * ton * (0.86 + 0.28 * plam)), ZIEMIA, 0.55 * krok(0.16 + 0.14 * plam, 0, y)); };
  const starte = (a, b) => { let w = 0; for (const s of slizg) { const d = Math.abs(b - (s === 'v0' ? v0 : v1)), k = Math.min(a - u[0], u[1] - a); w = Math.max(w, krok(0.10, 0.0, d) * (0.45 + 0.4 * szum(a * 1.7, 3, b)) * krok(0, 0.5, k + 0.2)); } return w; };
  const bok = (a, y, b) => mieszaj(baza(a, y, b), WOSK, starte(a, b) * krok(y1 - 0.09, y1, y) * 0.8), gora = (a, y, b) => mieszaj(baza(a, y + 0.4, b), WOSK, starte(a, b) * 0.75), t = y1 - r, pion = Math.max(2, Math.round((t - y0) / 0.12));
  for (const [v, s] of [[v0, -1], [v1, 1]]) { pole(q, o, (i, j) => [u0 + (u1 - u0) * i, y0 + (t - y0) * j, v], [0, 0, s], nu, pion, as, bok); pole(q, o, (i, j) => [u0 + r * j + (u1 - u0 - 2 * r * j) * i, t + r * j, v - s * r * j], [0, 0.707, s * 0.707], nu, 1, as, bok); }
  for (const [a, s] of [[u0, -1], [u1, 1]]) { pole(q, o, (i, j) => [a, y0 + (t - y0) * j, v0 + (v1 - v0) * i], [s, 0, 0], nv, pion, as, bok); pole(q, o, (i, j) => [a - s * r * j, t + r * j, v0 + r * j + (v1 - v0 - 2 * r * j) * i], [s * 0.707, 0.707, 0], nv, 1, as, bok); }
  // Wierzch: pierwszy i ostatni pas są wąskie, żeby ślad wosku trzymał się krawędzi.
  const V = [0, 0.09, ...Array.from({ length: Math.max(0, nv - 1) }, (_, i) => 0.09 + ((v1 - v0 - 2 * r - 0.18) * (i + 1)) / nv), v1 - v0 - 2 * r - 0.09, v1 - v0 - 2 * r].filter((k, i, l) => k >= 0 && (!i || k > l[i - 1])).map((k) => v0 + r + k);
  for (let i = 1; i < V.length; i++) pole(q, o, (a, j) => [u0 + r + (u1 - u0 - 2 * r) * a, y1, V[i - 1] + (V[i] - V[i - 1]) * j], [0, 1, 0], nu, 1, as, gora);
  if (spod) pole(q, o, (i, j) => [u0 + (u1 - u0) * i, y0, v0 + (v1 - v0) * j], [0, -1, 0], nu, 1, as, (a, y, b) => kolor.map((c) => c * 0.6));
}
// Kamień z wierszy punktów: boki surowe z gładkimi normalnymi, wierzch głazu-ławy osobno, bo jest cięty na płasko i wyślizgany.
export function glaz(q, o, dv, opis, ziarno, plaski, kolor, mech) {
  const W = kamien(opis, ziarno, plaski), N = W[0].length, J = W.length, P = W.map((w) => w.map(([u, y, v]) => { const [x, z] = o.w(u, v + dv); return [x, y, z]; })), nn = P.map((w) => w.map(() => [0, 0, 0]));
  const plus = (a, b, c) => { const A = P[a[0]][a[1]], B = P[b[0]][b[1]], C = P[c[0]][c[1]], e = B.map((v, i) => v - A[i]), f = C.map((v, i) => v - A[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const [j, i] of [a, b, c]) for (let m = 0; m < 3; m++) nn[j][i][m] += n[m]; };
  for (let j = 0; j < J - 1; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N; plus([j, i], [j + 1, i], [j, k]); plus([j, k], [j + 1, i], [j + 1, k]); }
  if (!plaski) { const s = [0, 1, 0]; nn[J - 1].forEach((n, i) => { nn[J - 1][i] = s; }); }
  const first = q.count; for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) { const [x, y, z] = P[j][i], n = nn[j][i], L = Math.hypot(...n) || 1, up = n[1] / L, a = szum(x * 2.3, y * 2.3, z * 2.3), b = szum(x * 9, y * 9, z * 9), wkl = szum(x * 21, y * 21, z * 21); // ziarno i plamy
    let c = kolor.map((v) => v * (0.68 + 0.42 * a + 0.2 * b) * (0.88 + 0.24 * wkl)); c = mieszaj(c, POROST, 0.55 * krok(0.66, 0.78, szum(x * 6 + 4, y * 6, z * 6)) * krok(0.1, 0.4, y)); c = mieszaj(c, MECH, mech * krok(0.5, 0.7, a) * krok(-0.3, 0.5, up) * krok(0.9, 0.2, y)); c = mieszaj(c, ZIEMIA, 0.8 * krok(0.10 + 0.16 * a, 0, y)); if (plaski) c = mieszaj(c, WOSK, 0.5 * krok(opis.h - 0.05, opis.h, y) * a);
    q.vert(x, y, z, n[0] / L, up, n[2] / L, matColor('granit', ...c), 0, 0, -1, 0.31); }
  for (let j = 0; j < J - 1; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N, a = first + j * N + i, b = first + j * N + k; q.tri(a, a + N, b); q.tri(b, a + N, b + N); }
  if (plaski) { const K = 6, R = W[J - 1], start = q.count; for (let r = K; r >= 0; r--) for (let i = 0; i < N; i++) { const f = r === K ? 1 : r === K - 1 ? 0.94 : r / (K - 1) * 0.94, [x, z] = o.w(R[i][0] * f, R[i][2] * f + dv), a = szum(x * 2.6, 5, z * 2.6), b = szum(x * 12, 2, z * 12); q.vert(x, opis.h, z, 0, 1, 0, matColor('granit', ...mieszaj(kolor.map((v) => v * (1.22 + 0.24 * a + 0.16 * b)), WOSK, (r >= K ? 0.55 : 0.12) * (0.4 + 0.6 * a))), 0, 0, -1, 0.31); }
    for (let r = 0; r < K; r++) for (let i = 0; i < N; i++) { const k = (i + 1) % N, a = start + r * N + i, b = start + r * N + k; q.tri(a, a + N, b); q.tri(b, a + N, b + N); } }
}

export function palacPlac({ propMaterial }) {
  const q = new MeshBuilder(true), rzezb = (o) => { const c = new Carver(o); c.mb = q; return c; }, cover = [];
  { // długi murek: cokół cofnięty pod blat, blat z płyt po ok. 2 m ze szczeliną
    const n = Math.round((M.u1 - M.u0) / M.plyta), L = (M.u1 - M.u0) / n, y = M.h - M.blat, w = M.wciecie, s = 0.004; blok(q, M, [M.u0 + w, M.u1 - w, M.v0 + w, M.v1 - w, 0, y], 'beton', BETON.map((c) => c * 0.62), { r: 0.002, oczko: 0.4 });
    for (let i = 0; i < n; i++) blok(q, M, [M.u0 + i * L + (i ? s : 0), M.u0 + (i + 1) * L - (i < n - 1 ? s : 0), M.v0, M.v1, y, M.h], 'granit', JASNY, { slizg: ['v0', 'v1'], spod: true, u: [M.u0, M.u1] });
  }
  { // okrągła ławka: klinowe deski na stalowej ramie i ośmiu nogach, w środku ziemia pod drzewem
    const [x, z] = KRAG.drzewo, c = rzezb({ x, z }), { r0, r1, h } = KRAG, n = 40, S = matColor('lakier', 0x34383a), D = [0x8a5a37, 0x7c4e2f, 0x966340, 0x84553a];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 0.93) / n) * Math.PI * 2, p = (r, t, y) => [Math.cos(t) * r, y, Math.sin(t) * r], m = (a + b) / 2, K = matColor('drewno', D[(i * 7) % 4]), A = [p(r0, a, h), p(r1, a, h), p(r1, b, h), p(r0, b, h)], B = A.map(([u, , v]) => [u, h - 0.045, v]);
      c.face(A, K, [0, 1, 0]); c.face(B, K, [0, -1, 0]); c.face([A[1], A[2], B[2], B[1]], K, [Math.cos(m), 0, Math.sin(m)]); c.face([A[0], A[3], B[3], B[0]], K, [-Math.cos(m), 0, -Math.sin(m)]); c.face([A[0], A[1], B[1], B[0]], K, [Math.sin(a), 0, -Math.cos(a)]); c.face([A[3], A[2], B[2], B[3]], K, [-Math.sin(b), 0, Math.cos(b)]); }
    for (const r of [r0 + 0.1, r1 - 0.1]) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2; c.bar([Math.cos(a) * r, h - 0.07, Math.sin(a) * r], [Math.cos(b) * r, h - 0.07, Math.sin(b) * r], 0.045, S); }
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2, C = Math.cos(a), Z = Math.sin(a); for (const r of [r0 + 0.1, r1 - 0.1]) c.bar([C * r, 0, Z * r], [C * r, h - 0.07, Z * r], 0.045, S); c.bar([C * (r0 + 0.1), h - 0.07, Z * (r0 + 0.1)], [C * (r1 - 0.1), h - 0.07, Z * (r1 - 0.1)], 0.045, S); }
  }
  glaz(q, LAWA_GLAZ, LAWA_GLAZ.v, LAWA_GLAZ, 11, true, GLAZOWY, 0.35);
  for (const [D, { u0, u1, v0, v1 }] of PLYTY) { // nieregularne płyty na trawie
    let u = u0; for (let i = 0; u < u1 - 0.1; i++) { const len = Math.min(u1 - u, 0.95 + 0.5 * szum(i * 3.7, 1, 2)), e = u1 - u - len < 0.5 ? u1 : u + len, m = v0 + (v1 - v0) * (0.36 + 0.28 * szum(i * 5.1, 8, 3)); for (const [a, b] of [[v0, m], [m, v1]]) blok(q, D, [u + 0.012, e - 0.012, a + 0.012, b - 0.012, 0, 0.012], 'granit', SZARY, { r: 0.004, oczko: 0.5, ton: 1.15 }); u = e; }
    pole(q, D, (i, j) => [u0 + (u1 - u0) * i, 0.003, v0 + (v1 - v0) * j], [0, 1, 0], 10, 2, 'beton', () => ZIEMIA); cover.push([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => D.w(a, b)));
  }
  { // granitowy murek z bloków i barierka z pięciu rur za nim
    const G = GRANIT, n = 5, L = (G.u1 - G.u0) / n, c = rzezb(G), R = matColor('ocynk', 0x9ba0a2), { v, h } = G.rura;
    for (let i = 0; i < n; i++) blok(q, G, [G.u0 + i * L + (i ? 0.003 : 0), G.u0 + (i + 1) * L - (i < n - 1 ? 0.003 : 0), G.v0, G.v1, 0, G.h], 'granit', SZARY, { slizg: ['v0', 'v1'], oczko: 0.27, u: [G.u0, G.u1] });
    for (let i = 0; i < G.rura.n; i++) { const y = h - 0.025 - (i * (h - 0.2)) / G.rura.n, w = i ? 0.032 : 0.05; c.bar([G.u0, y, v], [G.u1, y, v], w, R); } for (let i = 0; i <= n; i++) { const u = G.u0 + 0.03 + ((G.u1 - G.u0 - 0.06) * i) / n; c.bar([u, 0, v], [u, h - 0.03, v], 0.05, R); c.box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, 0, 0.012, R); }
  }
  { // ława ze skośną krawędzią: dwa odlane kawałki, długi bok od strony v dodatniego ścięty na `skos`
    const { L, W, h, skos: k } = LAWA, kol = BETON; for (const [a, b] of [[-L, -0.004], [0.004, L]]) {
      blok(q, LAWA, [a, b, -W, W - k, 0, h], 'beton', kol, { slizg: ['v0'], u: [-L, L] }); const br = (u, y, v) => { const [x, z] = LAWA.w(u, v), p = szum(x * 1.6, y * 2, z * 1.6); return mieszaj(mieszaj(kol.map((c) => c * (0.84 + 0.3 * p)), ZIEMIA, 0.55 * krok(0.2 * (0.6 + p), 0, y)), WOSK, 0.6 * krok(h - k - 0.03, h - 0.02, y) * (0.5 + 0.5 * szum(u * 1.9, 4, 1))); };
      pole(q, LAWA, (i, j) => [a + (b - a) * i, (h - k) * j, W], [0, 0, 1], 8, 4, 'beton', br); pole(q, LAWA, (i, j) => [a + (b - a) * i, h - k + k * j, W - k * j - 0.012 * j], [0, 0.707, 0.707], 8, 2, 'beton', br);
      for (const [u, s] of [[a, -1], [b, 1]]) { pole(q, LAWA, (i, j) => [u, (h - k) * j, W - k + k * i], [s, 0, 0], 1, 4, 'beton', br); pole(q, LAWA, (i, j) => [u, h - k + k * j, W - k + k * i * (1 - j)], [s, 0, 0], 1, 1, 'beton', br); }
    }
  }
  glaz(q, GLAZ, 0, GLAZ, 29, false, GLAZOWY, 0.6);
  { // betonowy klocek: walec z fazą, śladami szalunku i ciemnym pasem przy ziemi
    const { x, z, r, h } = KLOCEK, P = [[r, 0, 1, 0], [r, 0.07, 1, 0], [r, 0.2, 1, 0], [r, 0.45, 1, 0], [r, 0.7, 1, 0], [r, h - 0.025, 1, 0.1], [r - 0.025, h, 0.4, 0.9], [r - 0.08, h, 0, 1], [r * 0.55, h, 0, 1], [0, h, 0, 1]], n = 48, first = q.count;
    for (const [R, y, a, b] of P) for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, X = x + Math.cos(t) * R, Z = z + Math.sin(t) * R, p = szum(X * 2.2, y * 1.2, Z * 2.2), zaciek = krok(0.6, 0.8, szum(Math.cos(t) * 5 + 9, y * 0.7, Math.sin(t) * 5)); let c = BETON.map((k) => k * (0.72 + 0.34 * p) * (i % 6 || R < r ? 1 : 0.86) * (1 - 0.3 * zaciek)); c = mieszaj(c, ZIEMIA, 0.7 * krok(0.24, 0, y)); q.vert(X, y, Z, Math.cos(t) * a, b, Math.sin(t) * a, matColor('beton', ...c), 0, 0, -1, 0.31); }
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; q.tri(a, b, a + 1); q.tri(a + 1, b, b + 1); }
  }
  for (const s of placSolids()) cover.push(s.rings[0]); markGround({ grass: [], lines: [], beds: [], cover: cover.map((r) => [r]) }); // źdźbła nie przebijają kamienia
  const nosnik = new Carver(); nosnik.mb = q; const m = nosnik.mesh(propMaterial); m.name = 'plac przed Pałacem'; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at: 170, near: m.geometry, far: null }; return [m];
}
