// Psy: rasy, kształt i ruch łap. Czysta matematyka, bez three.js (liczy też w Node, dogs-test.mjs).
// Układ psa: +x przód, +y góra, +z prawa strona, ziemia na y = 0. Wszystkie rasy mają tę samą siatkę o innych wierzchołkach, więc rysuje je jedna siatka instancji.
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
export const wrap = (a) => Math.atan2(S(a), C(a));

// h – wysokość w kłębie, l – od piersi do zadu, d i w – głębokość i pół szerokości klatki, n i na – długość i kąt szyi, s – promień czaszki, m – długość pyska, ear – [długość, 0 zwisa … 1 stoi, szerokość], tail – [długość, kąt, zawinięcie, grubość], leg – promień łapy, fur – puszystość.
// coat: kolory do wyboru, każdy to [grzbiet, brzuch i łapy, pysk, uszy]; `spots` – łaty.
export const BREEDS = [
  { id: 'labrador', h: 0.56, l: 0.66, d: 0.285, w: 0.118, n: 0.19, na: 0.74, s: 0.084, m: 0.1, mw: 0.7, ear: [0.105, 0, 0.044], tail: [0.36, 0.1, -0.5, 0.03], leg: 0.032, fur: 0.15, coats: [['#b99c72', '#d3c3a6', '#bda37c', '#9a7c55'], ['#211d1b', '#262120', '#241f1d', '#171413'], ['#5a3520', '#66402a', '#603a25', '#472817'], ['#d9c39a', '#e8dcc2', '#dfcda9', '#c3a270']] },
  { id: 'owczarek', h: 0.61, l: 0.74, d: 0.3, w: 0.115, n: 0.2, na: 0.8, s: 0.083, m: 0.12, mw: 0.6, ear: [0.115, 1, 0.042], tail: [0.44, -0.95, 0.35, 0.05], leg: 0.031, fur: 0.5, coats: [['#2a2320', '#97795a', '#2c2521', '#3a2c22'], ['#3b3129', '#b08a5c', '#33291f', '#3d2f24']] },
  { id: 'kundel', h: 0.45, l: 0.51, d: 0.215, w: 0.09, n: 0.15, na: 0.85, s: 0.07, m: 0.078, mw: 0.64, ear: [0.08, 0.35, 0.036], tail: [0.29, 0.95, 0.9, 0.026], leg: 0.025, fur: 0.45, coats: [['#7d6148', '#ded6ca', '#957a60', '#5c4634'], ['#2b2624', '#e9e4da', '#393230', '#231e1c'], ['#a08a70', '#d9cfbf', '#8d7a63', '#6f5f4c']] },
  { id: 'jamnik', h: 0.235, l: 0.5, d: 0.145, w: 0.07, n: 0.12, na: 0.75, s: 0.054, m: 0.076, mw: 0.58, ear: [0.088, 0, 0.034], tail: [0.24, 0.15, 0.25, 0.016], leg: 0.023, fur: 0.05, coats: [['#653f2a', '#744d35', '#69442e', '#4c2e1e'], ['#1e1917', '#80593b', '#231c19', '#161211']] },
  { id: 'terier', h: 0.32, l: 0.35, d: 0.16, w: 0.07, n: 0.105, na: 1.0, s: 0.057, m: 0.062, mw: 0.62, ear: [0.05, 0.5, 0.03], tail: [0.13, 1.15, 0.2, 0.015], leg: 0.019, fur: 0.2, spots: 1, coats: [['#efe9de', '#f1ece3', '#e9e2d5', '#7d583c'], ['#efeae1', '#f2ede4', '#e8e0d2', '#2d2623']] },
  { id: 'buldożek', flat: 1, h: 0.3, l: 0.35, d: 0.17, w: 0.095, n: 0.085, na: 0.8, s: 0.08, m: 0.032, mw: 0.78, ear: [0.07, 1, 0.034], tail: [0.035, 0.2, 0, 0.018], leg: 0.026, fur: 0.02, coats: [['#a68e72', '#c4b098', '#4d4038', '#5d4835'], ['#2b2827', '#38322f', '#242020', '#1f1b1a']] },
  { id: 'shiba', h: 0.38, l: 0.41, d: 0.2, w: 0.092, n: 0.115, na: 0.92, s: 0.072, m: 0.058, mw: 0.62, ear: [0.056, 1, 0.034], tail: [0.27, 1.5, 4.0, 0.037], leg: 0.023, fur: 0.5, coats: [['#a5764f', '#e8dfd0', '#d9c8b0', '#936442'], ['#2c2623', '#e3d2b9', '#c9a883', '#2a2320']] },
  { id: 'maltańczyk', h: 0.23, l: 0.29, d: 0.13, w: 0.075, n: 0.075, na: 0.95, s: 0.06, m: 0.036, mw: 0.7, ear: [0.075, 0, 0.034], tail: [0.15, 1.3, 2.4, 0.026], leg: 0.022, fur: 1, coats: [['#eee8dc', '#f3efe6', '#ece2d2', '#dccdb6'], ['#5b5b61', '#a08058', '#a9865d', '#8d6c47']] },
];
export const BONE = { hips: 0, chest: 1, neck: 2, head: 3, tail: 4, tip: 5, leg: 6 }, BONES = 18, ROW = BONES * 3; // łapy: LF, RF, LH, RH po trzy kości
const LEGS = [[-1, 1], [1, 1], [-1, 0], [1, 0]]; // [strona, przednia]

// Stawy w pozycji stojącej.
function skeleton(B) {
  const { h, l, d, w } = B, xf = 0.32 * l, xr = -0.35 * l, top = h - 0.42 * d, J = { sh: [xf, top], hip: [xr, h - 0.36 * d], mid: [0, h - 0.4 * d] };
  J.neck = [xf + 0.1 * l, h - 0.24 * d]; J.head = [J.neck[0] + B.n * C(B.na), J.neck[1] + B.n * S(B.na)]; J.tail = [-0.49 * l, h - 0.18 * d]; J.tip = [J.tail[0] - C(B.tail[1]) * B.tail[0] * 0.45, J.tail[1] + S(B.tail[1]) * B.tail[0] * 0.45];
  const pf = 0.075 * h, F = [[xf + 0.01 * h, top], [xf - 0.07 * h, 0.49 * h], [xf - 0.03 * h, 0.2 * h], [xf + 0.01 * h, 0]], H = [[xr, h - 0.36 * d], [xr + 0.1 * h, 0.49 * h], [xr - 0.13 * h, 0.25 * h], [xr - 0.07 * h, 0]];
  J.legs = LEGS.map(([s, f]) => ({ s, f, z: s * w * (f ? 0.62 : 0.66), P: f ? F : H, bend: f ? -1 : 1 })); J.pf = pf; return J;
}

// ---------- siatka ----------
// Rura z przekrojów [x, y, z, pół wysokości, pół szerokości, kość a, kość b, waga b, część]. Części: 0 tułów, 1 łapa, 2 pysk i głowa, 3 ucho, 4 ogon, 5 nos i oczy, 6 obroża.
const SEG = 12;
function tube(out, rings, seg = SEG, ref = null) {
  const base = out.pos.length / 3, n = rings.length, P = [];
  for (let i = 0; i < n; i++) {
    const a = rings[Math.max(0, i - 1)], b = rings[Math.min(n - 1, i + 1)], r = rings[i]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...d) || 1; d = d.map((v) => v / L);
    let side = ref ? [ref[1] * d[2] - ref[2] * d[1], ref[2] * d[0] - ref[0] * d[2], ref[0] * d[1] - ref[1] * d[0]] : [0, 0, 1]; { const q = Math.hypot(...side) || 1, k = side[0] * d[0] + side[1] * d[1] + side[2] * d[2]; side = side.map((v, j) => v / q - k * d[j]); }
    const up = [side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]];
    for (let j = 0; j < seg; j++) { const t = (j / seg) * TAU, c = C(t), s = S(t), e = r[9] ?? 0, k = 1 - e * Math.max(0, -c) * 0.35; P.push([0, 1, 2].map((q) => r[q] + up[q] * r[3] * c + side[q] * r[4] * s * k)); out.pos.push(...P.at(-1)); out.bone.push(r[5], r[6], r[7]); out.part.push(r[8], (r[8] === 0 || r[8] === 2 ? c : i / (n - 1)), i / (n - 1)); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { // normalna z różnic po obwodzie i wzdłuż
    const at = (a, b) => P[clamp(a, 0, n - 1) * seg + ((b + seg) % seg)], u = at(i + 1, j).map((v, q) => v - at(i - 1, j)[q]), v = at(i, j + 1).map((w, q) => w - at(i, j - 1)[q]); let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const c = rings[i], o = at(i, j), L = Math.hypot(...N);
    if (L < 1e-9) N = i < n / 2 ? rings[0].slice(0, 3).map((q, k) => q - rings[1][k]) : rings[n - 1].slice(0, 3).map((q, k) => q - rings[n - 2][k]); else if (N[0] * (o[0] - c[0]) + N[1] * (o[1] - c[1]) + N[2] * (o[2] - c[2]) < 0) N = N.map((q) => -q); const M = Math.hypot(...N) || 1; out.nor.push(...N.map((q) => q / M));
    if (i < n - 1) { const a = base + i * seg + j, b = base + i * seg + ((j + 1) % seg), e = a + seg, f = b + seg; out.idx.push(a, b, e, b, f, e); }
  }
}
export function dogMesh(B) {
  const J = skeleton(B), { h, l, d, w, s, m, leg } = B, out = { pos: [], nor: [], bone: [], part: [], idx: [] }, y = h - d / 2, f = 1 + 0.1 * B.fur, X = (u) => u * l;
  // Tułów: zad, brzuch podkasany, głęboka klatka, przejście w szyję.
  const T = [[-0.505, 0.06, 0.012, 0.012, 0], [-0.49, 0.05, 0.17, 0.36, 0], [-0.44, 0.06, 0.29, 0.66, 0], [-0.34, 0.08, 0.38, 0.86, 0], [-0.2, 0.11, 0.37, 0.82, 0.15], [-0.05, 0.08, 0.4, 0.88, 0.5], [0.1, 0.02, 0.47, 1, 0.85], [0.24, -0.02, 0.51, 1.02, 1], [0.35, -0.01, 0.48, 0.92, 1], [0.43, 0.03, 0.36, 0.66, 1], [0.48, 0.05, 0.2, 0.36, 1], [0.495, 0.06, 0.012, 0.012, 1]];
  tube(out, T.map(([u, dy, a, b, k]) => [X(u), y + dy * d, 0, a * d * f, b * w * f, 0, 1, k, 0, 0.4]));
  // Szyja i głowa: od karku po nos; głowa lekko pochylona.
  const n0 = J.neck, n1 = J.head, up = s * 0.42, hx = n1[0] + s * 0.5, hy = n1[1] + up, p = -0.16, at = (u, v) => [hx + u * C(p) - v * S(p), hy + u * S(p) + v * C(p)], nr = Math.max(s * 0.78, d * 0.27), nx = (t, dx = 0) => [lerp(n0[0], n1[0], t) + dx, lerp(n0[1], n1[1], t)];
  tube(out, [[-0.35, 1.28, 0, 0.1], [0, 1.25, 0.25, 0.6], [0.35, 1.1, 0.7, 1], [0.7, 0.98, 1, 0.85], [1, 0.94, 1, 0.45], [1.25, 0.8, 1, 0]].map(([t, k, , wn]) => { const [a, b] = nx(t); return [a, b, 0, nr * k * f, nr * k * 0.86 * f, t < 0.4 ? 1 : 3, 2, t < 0.4 ? clamp(0.35 + t) : wn, 0, 0]; }));
  const mr = s * B.mw, H = [[-1.02, 0.02, 0.05, 0.05], [-0.9, 0.02, 0.5, 0.52], [-0.55, 0.04, 0.86, 0.9], [-0.05, 0.05, 0.98, 1], [0.35, -0.01, 0.9, 0.93], [0.62, -0.1, 0.77, 0.8], [0.76, -0.19, 0.66, 0.7]].map(([u, v, a, b]) => { const q = at(u * s, v * s), F = B.flat ?? 0; return [q[0], q[1], 0, a * s * f * (1 - 0.18 * F), b * s * f * (1 + 0.1 * F), 3, 3, 0, 2, 0]; }); // flat: szeroka, płaska czaszka i fafle buldożka
  for (const [u, v, a, b] of [[0.14, -0.27, 1, 1], [0.55, -0.31, 0.92, 0.92], [0.85, -0.32, 0.82, 0.84], [0.98, -0.32, 0.5, 0.52], [1.02, -0.32, 0.04, 0.04]]) { const q = at(0.72 * s + u * m, (v + (m < 0.05 ? 0.12 : 0)) * s); const F = B.flat ?? 0; H.push([q[0], q[1], 0, a * mr * (0.8 - 0.12 * F), b * mr * (0.82 + 0.2 * F), 3, 3, 0, 2, 0]); } tube(out, H);
  const nose = at(0.72 * s + m * (B.flat ? 0.9 : 1), (B.flat ? 0.12 : -0.1) * s), blob = (x, y, z, a, b, part, bone = 3) => tube(out, [[-1, 0.05], [-0.6, 0.8], [0, 1], [0.6, 0.8], [1, 0.05]].map(([u, k]) => [x + u * a, y, z, b * k, b * k * 1.15, bone, bone, 0, part, 0]), 8);
  blob(nose[0], nose[1] - 0.002, 0, s * 0.16, s * 0.17, 5); for (const q of [-1, 1]) { const e = at(s * 0.66, s * 0.26); blob(e[0], e[1], q * s * 0.65, s * 0.13, s * 0.14, 5); }
  // Uszy: płaska rura od czaszki; wiszące idą w bok i w dół, stojące w górę.
  for (const q of [-1, 1]) { const [L, st, wd] = B.ear, r0 = at(-s * 0.3, s * lerp(0.62, 0.78, st)), dir = [lerp(0.2, -0.05, st), lerp(-0.96, 1, st), q * lerp(0.2, 0.3, st)], pts = [[0, 0.55], [0.3, 1], [0.65, 0.8], [0.9, lerp(0.55, 0.25, st)], [1, 0.05]]; const bump = lerp(0.26, 0, st);
    tube(out, pts.map(([t, k]) => [r0[0] + dir[0] * L * t, r0[1] + dir[1] * L * t + bump * L * S(PI * Math.min(1, t * 1.4)) * 0.5, q * s * lerp(0.78, 0.5, st) + dir[2] * L * t + q * bump * L * S(PI * t) * 0.6, wd * k * (st > 0.6 ? 1 : 1.05), wd * k * 0.26, 3, 3, 0, 3, 0]), 8, st > 0.6 ? [0.35, 0, q * 0.9] : [0.3, 0, q]); }
  // Ogon, zgięty według rasy.
  { const [L, a0, curl, r] = B.tail, R = []; let x = J.tail[0] + 0.02 * l, yy = J.tail[1], a = PI - a0; for (let i = 0; i <= 8; i++) { const t = i / 8; R.push([x, yy, 0, r * (i ? lerp(1, 0.35, t) * (1 + B.fur * 1.1 * S(PI * t)) : 1.1) * (i === 8 ? 0.1 : 1), r * (i ? lerp(1, 0.35, t) * (1 + B.fur * 0.9 * S(PI * t)) : 1.1) * (i === 8 ? 0.1 : 1), i ? 4 : 0, i ? 5 : 4, i ? clamp((t - 0.3) * 3) : 0.5, 4, 0]); x += (C(a) * L) / 8; yy += (S(a) * L) / 8; a -= curl / 8; } tube(out, R, 8); }
  // Łapy: udo i łopatka szersze i wtopione w tułów, niżej stawy, na końcu stopa z palcami.
  J.legs.forEach((g, i) => { const b = 6 + i * 3, [A, K, W, F] = g.P, z = g.z, k = f, R = [], pt = (p0, p1, t, ra, rb, b0, b1, wt, zz = z) => R.push([lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t), zz, ra * k, rb * k, b0, b1, wt, 1, 0]);
    const big = g.f ? d * 0.24 : d * 0.33, zi = z * 0.92; pt(A, K, -0.12, big * 0.3, w * 0.2, b, b, 0, zi); pt(A, K, 0.1, big, w * 0.36, b, b, 0, zi); pt(A, K, 0.45, big * (g.f ? 0.85 : 0.95), w * 0.4, b, b, 0, zi); pt(A, K, 0.8, lerp(big, leg, g.f ? 0.6 : 0.4), lerp(w * 0.4, leg, 0.4), b, b + 1, 0.2); pt(K, W, 0.08, leg * (g.f ? 1.35 : 2.0), leg * 1.35, b, b + 1, 0.65); pt(K, W, 0.5, leg * (g.f ? 1.05 : 1.15), leg, b, b + 1, 1);
    pt(K, W, 0.95, leg * 0.98, leg * 0.86, b + 1, b + 2, 0.45); pt(W, F, 0.4, leg * 0.85, leg * 0.82, b + 1, b + 2, 0.7); const fy = leg * 0.8; R.push([F[0] - leg * 0.3, fy * 1.75, z, leg * 0.95, leg * 0.92, b + 2, b + 2, 0, 1, 0], [F[0] + leg * 0.55, fy * 1.1, z, leg * 0.98, leg * 1.16, b + 2, b + 2, 0, 1, 0], [F[0] + leg * 1.5, fy * 0.75, z, leg * 0.62, leg * 1.05, b + 2, b + 2, 0, 1, 0], [F[0] + leg * 1.95, fy * 0.5, z, leg * 0.1, leg * 0.2, b + 2, b + 2, 0, 1, 0]); tube(out, R, 8); });
  // Obroża.
  { const c = 0.42, [a, b] = nx(c), t = [C(B.na), S(B.na)], r = nr * 1.13 * f; tube(out, [-1, -0.99, 0.99, 1].map((q, i) => [a + t[0] * q * 0.011 * (h / 0.5 + 0.4), b + t[1] * q * 0.011 * (h / 0.5 + 0.4), 0, r * (i % 3 ? 1.03 : 0.93), r * 0.87 * (i % 3 ? 1.03 : 0.93), 2, 3, 0, 6, 0])); J.collar = [a - S(B.na) * r, b + C(B.na) * r]; }
  // Długa sierść: nierówny obrys, powtarzalny dla rasy.
  for (let i = 0, n = out.pos.length / 3; i < n; i++) { const p = out.part[i * 3], t = out.part[i * 3 + 2]; if (p > 4 || p === 3 || t < 0.05 || t > 0.95) continue; const v = S(i * 127.1 + 3.7) * 43758.5, a = (v - Math.floor(v) - 0.35) * B.fur * (p === 1 ? 0.2 * leg : 0.05 * d + 0.004); for (let k = 0; k < 3; k++) out.pos[i * 3 + k] += out.nor[i * 3 + k] * a; }
  return { ...out, J };
}
const rgb = (c) => [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
// Umaszczenie jednego wierzchołka (liniowo, jak w three.js); ostatnia liczba: 1 sierść, 0 skóra, 2 obroża.
export function coat(B, k, M, i) {
  const c = B.coats[k].map(rgb), part = M.part[i * 3], v = M.part[i * 3 + 1], t = M.part[i * 3 + 2], x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], mix = (a, b, q) => a.map((p, j) => lerp(p, b[j], q)), q = S(x * 23 + k * 5) + S(z * 31 + y * 17 + 1.3) + S(x * 11 - y * 19 + k);
  if (part === 6) return [0.8, 0.8, 0.8, 2]; if (part === 5) return [0.012, 0.009, 0.009, 0];
  let o = part === 3 ? c[3] : part === 2 ? mix(c[0], c[2], ease(clamp(B.flat ? (t - 0.58) * 3.4 : (t - 0.35) * 2.6))) : part === 1 ? mix(c[0], c[1], ease(clamp(t * 2.1 - 0.35))) : part === 4 ? mix(c[0], c[1], B.id === 'shiba' ? 0.7 * t : 0.25 * t) : mix(c[0], c[1], ease(clamp(-v * 1.5 - 0.15)));
  if (part === 2 && v < -0.3 && B.id !== 'buldożek') o = mix(o, c[1], 0.6 * clamp((-v - 0.3) * 2)); if (B.spots && (part === 0 || part === 2)) o = mix(o, c[3], clamp((q - 0.35) * 5) * (part === 2 ? (z > 0 ? 1 : 0.2) * (1 - ease(clamp((t - 0.4) * 5))) : 1)); return [...o, 1];
}
export const COATS = BREEDS.flatMap((B, b) => B.coats.map((_, k) => [b, k]));

// ---------- ruch ----------
// Macierze 3×4 zapisane wierszami.
const place = (o, k, R, to, from) => { for (let r = 0; r < 3; r++) { const a = R[r * 3], b = R[r * 3 + 1], c = R[r * 3 + 2], i = o + k * 12 + r * 4; OUT[i] = a; OUT[i + 1] = b; OUT[i + 2] = c; OUT[i + 3] = to[r] - a * from[0] - b * from[1] - c * from[2]; } };
let OUT = null;
// Obrót: najpierw przechył w osi x, potem pochylenie (w górę dodatnio), potem skręt (w prawo dodatnio, jak kąt na mapie).
const turnOf = (yaw, pitch, roll = 0) => { const a = C(yaw), b = S(yaw), c = C(pitch), d = S(pitch), e = C(roll), f = S(roll); return [a * c, -a * d * e - b * f, a * d * f - b * e, d, c * e, -c * f, b * c, -b * d * e + a * f, b * d * f + a * e]; };
const app = (R, x, y, z) => [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z];
const comp = (A, B) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]); return o; };
const along = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

const SKEL = BREEDS.map((B) => { const M = dogMesh(B), J = M.J; J.reach = [0, 1].map((f) => { const P = J.legs[f ? 0 : 2].P; return [Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1])]; }); for (const g of J.legs) { g.b1 = along(g.P[0], g.P[1]); g.b2 = along(g.P[1], g.P[2]); } J.nose = [J.head[0] + B.s * 1.2 + B.m, J.head[1]]; return J; });
export const sizeOf = (b) => { const B = BREEDS[b], J = SKEL[b]; return { nose: J.nose[0], tail: 0.5 * B.l + 0.04, half: B.w + 0.02, h: B.h }; };
// Przesunięcia faz łap LF, RF, LH, RH: stęp, kłus, galop.
const GAITS = [[0.25, 0.75, 0, 0.5], [0.5, 1, 0, 0.5], [0.55, 0.68, 0, 0.13]], DUTY = [0.64, 0.46, 0.3];
// Jeden pies na ekranie. Stopa w podporze stoi w jednym punkcie świata; w powietrzu leci tam, gdzie za chwilę będzie potrzebna.
export class DogRig {
  constructor(breed, seed) { this.b = breed; this.seed = seed; this.u = seed * 7 % 1; this.t = seed * 40; this.sit = this.lie = this.sniff = this.lift = this.yaw = this.nod = this.go = 0; this.wag = 0.3; this.pitch = 0; this.feet = LEGS.map(() => ({ x: 0, z: 0, y: 0, a: [0, 0], fly: 0, air: false })); this.ready = false; this.collar = [0, 0, 0]; this.slip = 0; this.wv = 0; }
  // d: { x, y, z, ang, v, turn, act, look, tug, joy }; floor(x, z) = wysokość podłoża. Zapis do `out` od `o` (ROW · 4 liczb).
  step(dt, d, floor, out, o) {
    OUT = out; const B = BREEDS[this.b], J = SKEL[this.b], h = B.h, k = (r) => Math.min(1, dt * r), to = (n, v, r) => (this[n] += (v - this[n]) * k(r)), ca = C(d.ang), sa = S(d.ang), v = Math.max(0, d.v), act = v > 0.12 ? (d.act === 'sniff' ? 'sniff' : 'go') : d.act; this.t += dt;
    to('sit', act === 'sit' ? 1 : 0, 3.2); to('lie', act === 'lie' ? 1 : 0, 2.6); to('sniff', act === 'sniff' ? 1 : 0, 4); to('lift', act === 'mark' ? 1 : 0, 4); to('yaw', clamp(wrap(d.look ?? 0), -1.1, 1.1) * (1 - 0.6 * this.sniff), 5); to('go', clamp(v / (0.7 * Math.sqrt(h / 0.5))), 7);
    // Chód zależy od prędkości względem długości łap: stęp, kłus, galop.
    const L = h * 0.75, q = v / Math.sqrt(9.8 * L), trot = ease(clamp((q - 0.5) / 0.2)), run = ease(clamp((q - 1.35) / 0.4)), duty = lerp(lerp(DUTY[0], DUTY[1], trot), DUTY[2], run), stride = L * lerp(0.75 + 1.5 * q, 2.1 + 1.15 * q, run) * lerp(0.6, 1, clamp(q * 5));
    this.nod = 0.5 * (d.hau ?? 0) ** 0.7; // szczeknięcie: głowa podrzucona do góry
    const still = v < 0.05, away = Math.max(...this.feet.map((p) => p.off ?? 0)), pace = still ? (Math.abs(d.turn) > 0.25 || away > 0.13 * h ? 1.5 : this.feet.some((p) => p.air) ? 1.3 : 0) : Math.max(v / stride, Math.min(1.2, Math.abs(d.turn) * 0.4), away > Math.max(0.42 * h, stride * duty * 0.6) ? 2.4 : 0); this.u = (this.u + pace * dt) % 1;
    const sit = ease(this.sit), lie = ease(this.lie), low = Math.max(sit, lie), y1 = floor(d.x + ca * J.sh[0], d.z + sa * J.sh[0]), y0 = floor(d.x + ca * J.hip[0], d.z + sa * J.hip[0]), slope = Math.atan2(clamp(y1 - y0, -0.5 * B.l, 0.5 * B.l), J.sh[0] - J.hip[0]); this.pitch += (slope - this.pitch) * k(7);
    // Tułów: bark zostaje nad przednimi łapami, zad siada na ziemi, przy leżeniu opada całość.
    const beat = TAU * this.u, bob = this.go * h * (0.012 + 0.02 * trot + 0.03 * run) * C(2 * beat + 0.6), LB = Math.hypot(J.sh[0] - J.hip[0], J.sh[1] - J.hip[1]), shy = lerp(J.sh[1] - 0.05 * h * sit - 0.08 * h * this.sniff, 0.46 * B.d + 0.02, lie) + bob, hy = lerp(lerp(J.hip[1], 0.5 * B.d, sit), 0.42 * B.d + 0.01, lie) + this.go * h * (0.012 + 0.03 * run) * C(2 * beat - 0.6 - 1.6 * run) - 0.01 * h * this.lift, by = (y0 + y1) / 2 - d.y;
    const pit = Math.asin(clamp((shy - hy) / LB, -0.95, 0.95)) + this.pitch, bind = along(J.hip, J.sh), sway = 0.05 * this.go * S(beat), rol = 0.05 * this.go * S(beat) * (1 - run) + 0.16 * this.lift, SH = [J.sh[0] + 0.012 * h * S(2 * beat) * this.go, shy + by + (this.pitch * (J.sh[0] - J.hip[0])) / 2, 0], Rh = turnOf(sway - clamp(d.turn * 0.07, -0.25, 0.25), pit - bind, rol), Rc = turnOf(-sway * 0.6 + clamp(d.turn * 0.07, -0.25, 0.25), (pit - bind) * (1 - 0.3 * sit) - 0.1 * this.sniff + 0.1 * run * S(beat), -rol * 0.5);
    const HP = (() => { const w = app(Rh, J.hip[0] - J.sh[0], J.hip[1] - J.sh[1], 0); return [SH[0] + w[0], SH[1] + w[1], w[2]]; })(), bs = [J.sh[0], J.sh[1], 0]; place(o, 0, Rh, HP, [J.hip[0], J.hip[1], 0]); place(o, 1, Rc, SH, bs);
    // Szyja i głowa: przy węszeniu nos przy ziemi, w marszu głowa lekko kiwa, a poza tym patrzy, gdzie trzeba.
    const N = (() => { const w = app(Rc, J.neck[0] - J.sh[0], J.neck[1] - J.sh[1], 0); return [SH[0] + w[0], SH[1] + w[1], w[2]]; })(), nl = B.n, sn = ease(this.sniff), nodd = this.go * (0.05 * S(2 * beat) + 0.05 * run), rest = B.na - 0.28 * this.go * (0.4 + trot * 0.4) + 0.12 * sit + 0.02 * S(this.t * 1.7), hang = -Math.asin(clamp((N[1] - by - 0.62 * B.s - 0.02 - 0.5 * B.m) / (nl + 0.75 * B.s + 0.5 * B.m), -0.2, 1)) - 0.06 * S(this.t * 3.1), np = lerp(rest, hang, sn) + nodd, y = this.yaw + 0.05 * S(this.t * 0.9 + this.seed) + sn * 0.3 * S(this.t * 1.9), Rn = turnOf(y * 0.55, np - B.na), hp = lerp(0.05 * S(this.t * 0.7 + 2) + this.nod - nodd * 0.7, np * 0.35 - 0.3 + 0.05 * S(this.t * 9), sn), Rd = turnOf(y, hp, 0.12 * this.yaw * S(this.t * 0.6) * (1 - this.go));
    const HD = (() => { const w = app(Rn, J.head[0] - J.neck[0], J.head[1] - J.neck[1], 0); return [N[0] + w[0], N[1] + w[1], N[2] + w[2]]; })(); place(o, 2, Rn, N, [J.neck[0], J.neck[1], 0]); place(o, 3, Rd, HD, [J.head[0], J.head[1], 0]);
    { const w = app(Rn, J.collar[0] - J.neck[0], J.collar[1] - J.neck[1], 0), x = N[0] + w[0], z = N[2] + w[2]; this.collar[0] = d.x + x * ca - z * sa; this.collar[1] = d.y + N[1] + w[1]; this.collar[2] = d.z + x * sa + z * ca; }
    // Ogon: merda tym mocniej, im weselszy; w galopie wyciąga się poziomo.
    to('wag', act === 'lie' ? 0.05 : clamp((d.joy ?? 0.4) + (act === 'sniff' ? 0.2 : 0), 0, 1), 2); this.wv += dt * (7 + 9 * this.wag); const wag = this.wag * 0.75 * S(this.wv), up = 0.25 * this.go * (B.tail[1] < 0 ? 1 : 0.2) + 0.35 * this.lift - 0.35 * run, TB = (() => { const w = app(Rh, J.tail[0] - J.hip[0], J.tail[1] - J.hip[1], 0); return [HP[0] + w[0], HP[1] + w[1], HP[2] + w[2]]; })(), tb = lerp(pit - bind, B.tail[1] * (B.tail[2] > 2 ? 0.25 : 0.9), low) - up, R4 = turnOf(wag, tb), R5 = turnOf(wag * 1.2 + this.wag * 0.6 * S(this.wv - 0.9), tb - up * 0.3), TP = (() => { const w = app(R4, J.tip[0] - J.tail[0], J.tip[1] - J.tail[1], 0); return [TB[0] + w[0], TB[1] + w[1], TB[2] + w[2]]; })();
    place(o, 4, R4, TB, [J.tail[0], J.tail[1], 0]); place(o, 5, R5, TP, [J.tip[0], J.tip[1], 0]);
    // Łapy.
    this.slip = 0;
    for (let i = 0; i < 4; i++) {
      const g = J.legs[i], F = this.feet[i], bnd = g.P[3][0], ph = (this.u + lerp(lerp(GAITS[0][i], GAITS[1][i], trot), GAITS[2][i], run)) % 1, inn = 1 - 0.35 * trot, home = [lerp(lerp(bnd, g.f ? bnd - 0.02 * h : HP[0] + 0.2 * h, sit), g.f ? bnd + 0.3 * h : HP[0] + 0.24 * h, lie) + (g.f ? 0 : -0.04 * h * this.go), g.z * (g.f ? 1 + 0.15 * low : 1 + 0.55 * low) * inn], px = home[0], pz = home[1], wx = d.x + px * ca - pz * sa, wz = d.z + px * sa + pz * ca;
      if (!this.ready) { const e = still ? 0 : (0.5 - ph / duty) * stride * duty; F.x = wx + e * ca; F.z = wz + e * sa; F.y = floor(F.x, F.z); F.air = false; }
      const was = F.air; let lift = 0; const step = pace > 0 && ph >= duty;
      F.off = Math.hypot(F.x - wx, F.z - wz);
      if (step) { if (!was) { F.air = true; F.x0 = F.x; F.z0 = F.z; F.y0 = F.y; F.t0 = ph; } const t = clamp((ph - F.t0) / Math.max(0.02, 1 - F.t0)), e = ease(t), a = still ? 0 : stride * duty * 0.5 + v * ((1 - ph) / Math.max(0.2, pace)), ta = d.ang + d.turn * ((1 - ph) / Math.max(0.2, pace)) * 0.7, tx = d.x + px * C(ta) - pz * S(ta) + a * ca, tz = d.z + px * S(ta) + pz * C(ta) + a * sa, ty = floor(tx, tz); F.x = lerp(F.x0, tx, e); F.z = lerp(F.z0, tz, e); F.y = lerp(F.y0, ty, e); lift = S(PI * t) * h * lerp(0.07, 0.13, clamp(q)) * lerp(0.55, 1, clamp(q * 4)); F.fly = t; }
      else { if (was) { F.air = false; F.y = floor(F.x, F.z); } const far = Math.max(0.55 * h, stride * duty * 0.62 + 0.12 * h); if (F.off > far) { const s = 1 - far / F.off; this.slip += F.off - far; F.x += (wx - F.x) * s; F.z += (wz - F.z) * s; F.y = floor(F.x, F.z); } F.fly = 0; }
      // Do układu psa; podniesiona tylna łapa przy słupku.
      let dx = F.x - d.x, dz = F.z - d.z, fx = dx * ca + dz * sa, fz = dz * ca - dx * sa, fy = F.y - d.y + lift; const up = i === 2 && g.f === 0 ? this.lift : 0; if (up) { fx = lerp(fx, HP[0] - 0.12 * h, up); fz = lerp(fz, g.z - 0.3 * h, up); fy = lerp(fy, 0.42 * h, up); }
      const Rr = g.f ? Rc : Rh, O = g.f ? SH : HP, oj = g.f ? J.sh : J.hip, wA = app(Rr, g.P[0][0] - oj[0], g.P[0][1] - oj[1], g.z), A = [O[0] + wA[0], O[1] + wA[1], O[2] + wA[2]];
      // Śródstopie: pod koniec podporu i w locie pochyla się do przodu nad palcami; przy siedzeniu leży na ziemi za stopą.
      const W = g.P[2], D = g.P[3], len = Math.hypot(W[0] - D[0], W[1]), bm = Math.atan2(W[1], W[0] - D[0]), roll = step ? (g.f ? 0.9 : 0.55) * S(PI * F.fly) * clamp(q * 3) : pace && !still ? (g.f ? 0.25 : 0.4) * clamp((ph / duty - 0.6) * 2.5) : 0, m = lerp(bm - roll, PI - 0.12, g.f ? lie : low), side = clamp((A[2] - fz) / Math.max(0.05, A[1] - fy), -0.9, 0.9), wx2 = fx + C(m) * len, wy = Math.max(fy + S(m) * len, fy + 0.012), wz2 = fz + side * (wy - fy) * 0.6;
      // Dwa człony w płaszczyźnie łapy.
      const [l1, l2] = J.reach[g.f], ex = wx2 - A[0], ey = -Math.hypot(wy - A[1], wz2 - A[2]), dd = clamp(Math.hypot(ex, ey), Math.abs(l1 - l2) + 0.004, l1 + l2 - 0.001), base = Math.atan2(ey, ex), al = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1)), t1 = base + g.bend * al, kx = C(t1) * l1, ky = S(t1) * l1, t2 = Math.atan2(S(base) * dd - ky, C(base) * dd - kx), rl = Math.atan2(wz2 - A[2], A[1] - wy), R1 = tiltX(rl, t1 - g.b1), R2 = tiltX(rl, t2 - g.b2), K = [A[0] + kx, A[1] + ky * C(rl), A[2] - ky * S(rl)], R3 = turnOf(0, -roll);
      place(o, 6 + i * 3, R1, A, [g.P[0][0], g.P[0][1], g.z]); place(o, 7 + i * 3, R2, K, [g.P[1][0], g.P[1][1], g.z]); place(o, 8 + i * 3, R3, [fx, fy, fz], [D[0], 0, g.z]);
    }
    this.ready = true;
  }
}
// Pochylenie w płaszczyźnie łapy, potem odchylenie tej płaszczyzny na bok.
const tiltX = (r, a) => { const c = C(a), s = S(a), e = C(r), f = S(r); return [c, -s, 0, s * e, c * e, f, -s * f, -c * f, e]; };
