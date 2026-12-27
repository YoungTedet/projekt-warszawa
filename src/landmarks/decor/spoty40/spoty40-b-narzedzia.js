// Narzędzia rysunku partii b: bryły z fazowanymi krawędziami, rury po łamanej, toczenie wokół dowolnej osi, tkaniny i naklejki.
// Wszystkie piszą do `m` (Rys z decor/spoty.js); punkty to [u, y, v] w układzie `m`. Zwykła faza ma normalne sąsiednich ścian, więc krawędź wygląda na zaokrągloną.
import * as THREE from 'three';
import { matColor } from '../../../world/przedmioty.js';

export const los = (i) => { const q = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
export const zakres = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], minus = (a, b) => plus(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Barwa z materiałem: jasność k, słoje wzdłuż wektora `os` (w układzie m), los deski 0…3.
const pamiec = new Map();
export function kol(m, as, hex, k = 1, os = null, lot = 0) {
  let osw = 0; if (os) { const a = Math.abs(os[0] * m.c - os[2] * m.s), b = Math.abs(os[1]), c = Math.abs(os[0] * m.s + os[2] * m.c); osw = b >= a && b >= c ? 2 : a >= c ? 1 : 3; }
  const klucz = `${as}${hex}${k.toFixed(2)}${osw}${lot}`; let C = pamiec.get(klucz); if (C) return C; const t = new THREE.Color(hex), q = matColor(as, Math.min(1.9, t.r * k), t.g * k, t.b * k); if (osw) q.setRGB(q.r - 128 * (osw + 4 * (lot & 3)), q.g, q.b); pamiec.set(klucz, q); return q;
}

// Czworokąt albo trójkąt z własnymi normalnymi w rogach; strona wynika z normalnych. Nic nie schodzi pod ziemię, bo ziemia tego nie zasłoni.
export function plat(m, P, N, c) {
  const W = P.map(([u, y, v]) => { const [x, z] = m.world(u, v); return [x, Math.max(0, y + m.y), z]; }), n = N.map((q) => [q[0] * m.c - q[2] * m.s, q[1], q[0] * m.s + q[2] * m.c]), g = cross(minus(W[1], W[0]), minus(W[2], W[0])), s = n.reduce((a, b) => plus(a, b), [0, 0, 0]), tyl = dot(g, s) < 0;
  const id = W.map((p, i) => m.mb.vert(...p, ...n[i], Array.isArray(c) ? c[i] : c, 0, 0, -1, 0.31)); for (let i = 1; i < id.length - 1; i++) if (tyl) m.mb.tri(id[0], id[i + 1], id[i]); else m.mb.tri(id[0], id[i], id[i + 1]);
}

// Bryła o środku O i osiach E = [e0, e1, e2] (jednostkowych), połówkach h i fazie k. `bez`: pominięte ściany, np. '-1' to dół (oś 1 ujemna). `konce`: inna barwa ścian osi 0.
export function bryla(m, O, E, h, c, { k = 0.008, bez = '', konce = null } = {}) {
  k = Math.min(k, h[0] * 0.6, h[1] * 0.6, h[2] * 0.6); const at = (a, b, d) => [0, 1, 2].map((i) => O[i] + E[0][i] * a + E[1][i] * b + E[2][i] * d), oś = (i, s) => E[i].map((v) => v * s), jest = (i, s) => !bez.includes(`${s < 0 ? '-' : '+'}${i}`), pt = (t) => at(t[0], t[1], t[2]);
  for (let i = 0; i < 3; i++) { const a = (i + 1) % 3, b = (i + 2) % 3; for (const s of [-1, 1]) if (jest(i, s)) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const t = [0, 0, 0]; t[i] = s * h[i]; t[a] = x * (h[a] - k); t[b] = y * (h[b] - k); return pt(t); }), n = oś(i, s); plat(m, q, [n, n, n, n], i === 0 && konce ? konce : c); } }
  if (k < 0.0015) return;
  for (let i = 0; i < 3; i++) { const a = (i + 1) % 3, b = (i + 2) % 3; for (const s of [-1, 1]) for (const r of [-1, 1]) { if (!jest(a, s) || !jest(b, r)) continue; const f = (x, w) => { const t = [0, 0, 0]; t[i] = x * (h[i] - k); t[a] = s * (w ? h[a] - k : h[a]); t[b] = r * (w ? h[b] : h[b] - k); return pt(t); }, na = oś(a, s), nb = oś(b, r); plat(m, [f(-1, 0), f(1, 0), f(1, 1), f(-1, 1)], [na, na, nb, nb], c); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) if (jest(0, x) && jest(1, y) && jest(2, z)) plat(m, [pt([x * h[0], y * (h[1] - k), z * (h[2] - k)]), pt([x * (h[0] - k), y * h[1], z * (h[2] - k)]), pt([x * (h[0] - k), y * (h[1] - k), z * h[2]])], [oś(0, x), oś(1, y), oś(2, z)], c);
}
const OSIE = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// Prostopadłościan z fazą; barwa jako [materiał, kolor, jasność]. Stojący na ziemi nie ma spodu.
export function pudlo(m, u0, u1, v0, v1, y0, y1, [as, hex, j = 1, konce], o = {}) {
  const h = [(u1 - u0) / 2, (y1 - y0) / 2, (v1 - v0) / 2], i = h[0] >= h[1] && h[0] >= h[2] ? 0 : h[2] >= h[1] ? 2 : 1, lot = Math.floor(los(u0 * 7 + v0 * 13 + y0 * 29) * 4), C = kol(m, as, hex, j, OSIE[i], lot);
  bryla(m, [(u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2], OSIE, h, C, { ...o, bez: (o.bez ?? '') + (y0 < 0.004 && !o.spod ? '-1' : ''), konce: konce ? kol(m, as, konce, j) : null });
}
// Belka lub deska od a do b: szerokość w (w poziomie), grubość g; `gora` obraca przekrój.
export function belka(m, a, b, w, g, [as, hex, j = 1, konce], o = {}) {
  const d = minus(b, a), L = Math.hypot(...d), e = norm(d), up = o.gora ?? (Math.abs(e[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]), s = norm(cross(e, up)), t = cross(s, e); // e × s × t: prawoskrętnie nie musi być, strony i tak wynikają z normalnych
  bryla(m, plus(a, d, 0.5), [e, t, s], [L / 2, g / 2, w / 2], kol(m, as, hex, j, e, Math.floor(los(a[0] * 5 + a[1] * 17 + b[2] * 11 + L) * 4)), { k: 0.004, ...o, konce: konce ? kol(m, as, konce, j) : null });
}
const baza = (e) => { const p = norm(cross(e, Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); return [p, cross(e, p)]; };
// Rura po łamanej: gładka, z łagodnym załamaniem; r liczba albo tablica promieni; konce = zaślepki.
export function rurka(m, pts, r, n, c, { konce = true } = {}) {
  const K = pts.length, T = pts.map((p, i) => norm(minus(pts[Math.min(K - 1, i + 1)], pts[Math.max(0, i - 1)]))); let [p, q] = baza(T[0]); const pier = [];
  for (let i = 0; i < K; i++) { if (i) { p = norm(minus(p, T[i].map((v) => v * dot(p, T[i])))); q = cross(T[i], p); } const R = Array.isArray(r) ? r[i] : r; pier.push(zakres(n + 1, (k) => { const t = (k / n) * Math.PI * 2, N = plus(p.map((v) => v * Math.cos(t)), q, Math.sin(t)); return [plus(pts[i], N, R), N]; })); }
  for (let i = 1; i < K; i++) for (let k = 0; k < n; k++) { const A = pier[i - 1][k], B = pier[i - 1][k + 1], C = pier[i][k + 1], D = pier[i][k]; plat(m, [A[0], B[0], C[0], D[0]], [A[1], B[1], C[1], D[1]], c); }
  if (konce) for (const [i, s] of [[0, -1], [K - 1, 1]]) { const N = T[i].map((v) => v * s); plat(m, zakres(n, (k) => pier[i][k][0]), zakres(n, () => N), konce === true ? c : konce); }
}
// Toczenie wokół osi od punktu a w kierunku e: profil [[promień, odległość wzdłuż osi, ostra krawędź?], …]; barwa stała albo funkcja (pierścień, wycinek); `rogi`: funkcja daje barwę wierzchołka, więc przejścia są miękkie.
export function tocz(m, a, e, prof, n, c, { od = 0, luk = Math.PI * 2, rogi = false } = {}) {
  e = norm(e); const [p, q] = baza(e), nn = [], S = prof.length; for (let i = 1; i < S; i++) { const L = Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]) || 1; nn.push([(prof[i][1] - prof[i - 1][1]) / L, (prof[i - 1][0] - prof[i][0]) / L]); }
  const N = (i, s) => { const b = nn[i]; if (prof[i + s][2] || (s === 0 ? i === 0 : i + 1 === S - 1)) return b; const w = nn[s === 0 ? i - 1 : i + 1], l = Math.hypot(b[0] + w[0], b[1] + w[1]) || 1; return [(b[0] + w[0]) / l, (b[1] + w[1]) / l]; }; const K = zakres(n + 1, (k) => { const t = od + (k / n) * luk; return plus(p.map((v) => v * Math.cos(t)), q, Math.sin(t)); });
  for (let i = 0; i < S - 1; i++) { const [r0, t0] = prof[i], [r1, t1] = prof[i + 1], A = N(i, 0), B = N(i, 1); if (r0 < 1e-5 && r1 < 1e-5) continue; for (let k = 0; k < n; k++) { const P = (r, t, j) => plus(plus(a, e, t), K[j], r), Q = (w, j) => plus(e.map((v) => v * w[1]), K[j], w[0]), f = typeof c === 'function', v = (a, b) => c(a, b % n), C = !f ? c : !rogi ? c(i, k) : r0 < 1e-5 ? [v(i, k), v(i + 1, k), v(i + 1, k + 1)] : r1 < 1e-5 ? [v(i, k), v(i, k + 1), v(i + 1, k)] : [v(i, k), v(i, k + 1), v(i + 1, k + 1), v(i + 1, k)]; if (r0 < 1e-5) plat(m, [P(0, t0, k), P(r1, t1, k), P(r1, t1, k + 1)], [Q(A, k), Q(B, k), Q(B, k + 1)], C); else if (r1 < 1e-5) plat(m, [P(r0, t0, k), P(r0, t0, k + 1), P(0, t1, k)], [Q(A, k), Q(A, k + 1), Q(B, k)], C); else plat(m, [P(r0, t0, k), P(r0, t0, k + 1), P(r1, t1, k + 1), P(r1, t1, k)], [Q(A, k), Q(A, k + 1), Q(B, k + 1), Q(B, k)], C); } }
}
// Powierzchnia f(s, t) → [u, y, v], s i t od 0 do 1; `dwa` rysuje też drugą stronę (tkanina, folia); `w` = przybliżony kierunek na zewnątrz.
export function plachta(m, f, ns, nt, c, { dwa = false, w = [0, 1, 0] } = {}) {
  const P = zakres(ns + 1, (i) => zakres(nt + 1, (j) => f(i / ns, j / nt))), N = P.map((r, i) => r.map((_, j) => { let n = norm(cross(minus(P[Math.min(ns, i + 1)][j], P[Math.max(0, i - 1)][j]), minus(P[i][Math.min(nt, j + 1)], P[i][Math.max(0, j - 1)]))); if (dot(n, typeof w === 'function' ? w(i / ns, j / nt) : w) < 0) n = n.map((v) => -v); return n; }));
  for (const s of dwa ? [1, -1] : [1]) for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) { const C = typeof c === 'function' ? c(i / ns, j / nt) : c, q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; plat(m, q.map(([a, b]) => P[a][b]), q.map(([a, b]) => N[a][b].map((v) => v * s)), C); }
}
// Płaska figura z punktów [[x, y], …] (dowolny wielokąt) o grubości g: E = [oś x, oś y, normalna]; O = środek grubości. `faza` zwęża lico.
export function figura(m, O, E, pts, g, c, { faza = 0, bok = c } = {}) {
  const V = pts.map(([x, y]) => new THREE.Vector2(x, y)), T = THREE.ShapeUtils.triangulateShape(V, []), at = (x, y, z) => [0, 1, 2].map((i) => O[i] + E[0][i] * x + E[1][i] * y + E[2][i] * z), L = pts.length, pole = THREE.ShapeUtils.area(V) > 0 ? 1 : -1;
  const nb = pts.map((p, i) => { const q = pts[(i + 1) % L], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [((q[1] - p[1]) / l) * pole, (-(q[0] - p[0]) / l) * pole]; }), w = pts.map((p, i) => { const a = nb[(i + L - 1) % L], b = nb[i], l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [p[0] - ((a[0] + b[0]) / l) * faza, p[1] - ((a[1] + b[1]) / l) * faza]; }), dn = (x, y, z = 0) => [0, 1, 2].map((i) => E[0][i] * x + E[1][i] * y + E[2][i] * z);
  for (const s of [-1, 1]) { const n = E[2].map((v) => v * s); for (const t of T) plat(m, t.map((i) => at(...w[i], (s * g) / 2)), [n, n, n], c); if (faza) for (let i = 0; i < L; i++) { const j = (i + 1) % L, b = dn(...nb[i]); plat(m, [at(...pts[i], s * (g / 2 - faza)), at(...pts[j], s * (g / 2 - faza)), at(...w[j], (s * g) / 2), at(...w[i], (s * g) / 2)], [b, b, n, n], bok); } }
  for (let i = 0; i < L; i++) { const j = (i + 1) % L, b = dn(...nb[i]), z = g / 2 - faza; plat(m, [at(...pts[i], -z), at(...pts[j], -z), at(...pts[j], z), at(...pts[i], z)], [b, b, b, b], bok); }
}
// Łeb śruby albo nitu w punkcie p, zwrócony w stronę n.
export const sruba = (m, p, n, r, c, k = 6) => tocz(m, p, n, [[r, 0], [r, r * 0.55, 1], [r * 0.8, r * 0.75], [0, r * 0.8]], k, c);
// Lina wisząca między punktami (zwis w metrach) jako punkty do rurka().
export const zwis = (a, b, s, n = 8) => zakres(n + 1, (i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, Math.max(0.012, a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t)), a[2] + (b[2] - a[2]) * t]; });
// Kabel leżący na ziemi: łagodna łamana przez podane punkty [u, v].
export const kabel = (m, pts, r, c, n = 5, gest = 4) => { const P = pts.map(([u, v]) => new THREE.Vector3(u, r, v)), K = new THREE.CatmullRomCurve3(P); rurka(m, K.getPoints((pts.length - 1) * gest).map((p) => [p.x, r, p.z]), r, n, c); };

// Naklejki z jednego atlasu: put(m, pole, narożniki LG, PG, PD, LD) i na końcu siatka().
export class Naklejki {
  constructor(uvOf, material) { this.uvOf = uvOf; this.mat = material; this.p = []; this.n = []; this.u = []; this.i = []; }
  put(m, pole, P, out = [0, 1, 0], [s0, t0, s1, t1] = [0, 0, 1, 1]) {
    const n = norm(cross(minus(P[1], P[0]), minus(P[3], P[0]))), z = dot(n, out) < 0 ? -1 : 1, N = n.map((v) => v * z), k = this.p.length / 3, uv = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];
    P.forEach(([u, y, v], i) => { const [x, w] = m.world(u, v); this.p.push(x, y + m.y, w); this.n.push(N[0] * m.c - N[2] * m.s, N[1], N[0] * m.s + N[2] * m.c); this.u.push(...this.uvOf(pole, ...uv[i])); });
    this.i.push(...(z > 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); // nadruk po obu stronach wymaga dwóch wywołań
  }
  // Napis leżący na płaskiej powierzchni: środek, szerokość i wysokość; kat 0 = czyta się go, stojąc od strony +v.
  lezy(m, pole, u, v, y, w, h, kat = 0, uv) { const a = (kat * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), at = (x, z) => [u + x * c - z * s, y, v + x * s + z * c]; this.put(m, pole, [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)], [0, 1, 0], uv); }
  // Pas na walcu o osi a→e: kąt od–do, wysokość wzdłuż osi t0…t1 (np. etykieta na rolce).
  walec(m, pole, a, e, r, t0, t1, od, luk, n = 8) { e = norm(e); const [p, q] = baza(e), at = (k, t) => { const w = od + luk * k; return plus(plus(plus(a, e, t), p, Math.cos(w) * r), q, Math.sin(w) * r); }; for (let k = 0; k < n; k++) { const w = od + (luk * (k + 0.5)) / n; this.put(m, pole, [at(k / n, t1), at((k + 1) / n, t1), at((k + 1) / n, t0), at(k / n, t0)], plus(p.map((v) => v * Math.cos(w)), q, Math.sin(w)), [k / n, 0, (k + 1) / n, 1]); } }
  siatka(nazwa) { if (!this.i.length) return []; const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); g.setIndex(this.i); const M = new THREE.Mesh(g, this.mat()); M.name = `druk ${nazwa}`; return [M]; }
}
export { plus, minus, norm, cross, dot, OSIE };
