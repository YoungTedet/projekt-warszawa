// Pochylnia z jasnych płyt, niskie stopnie, granatowa poręcz na wygiętych słupkach, grządka pod krzewami i trójramienna latarnia przy Teatrze Dramatycznym.
// Opis i wymiary: ../palac-teatr.js; krzewy rysuje world/hedge.js z żywopłotów kafla.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { TEATR, rampY } from '../palac-teatr.js';
import { mat } from '../../world/przedmioty.js';

const los = (i, j, k = 0) => { const s = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const szum = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (los(i, j, k) * (1 - u) + los(i + 1, j, k) * u) * (1 - v) + (los(i, j + 1, k) * (1 - u) + los(i + 1, j + 1, k) * u) * v; };
const gladko = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tint = (material, k, [r, g, b]) => new THREE.Color(...mat(material, r * k, g * k, b * k));
const BETON = [0.60, 0.575, 0.515], CZOLO = [0.50, 0.475, 0.42], FUGA = [0.13, 0.12, 0.105], GRANAT = [0.020, 0.034, 0.085], IRON = 0x1c211f;

// Siatka punktów at(s, t) → [a, y, b] z barwą col(s, t); normalna wspólna, zwrot liczony z trójkąta.
function plat(q, at, n, col, ns, nt) {
  const first = q.mb.count, N = [n[0] * q.c - n[2] * q.s, n[1], n[0] * q.s + n[2] * q.c], L = Math.hypot(...N), P = [];
  for (let i = 0; i <= ns; i++) for (let j = 0; j <= nt; j++) { const [a, y, b] = at(i / ns, j / nt), [x, z] = q.world(a, b); P.push([x, y, z]); q.mb.vert(x, y, z, N[0] / L, N[1] / L, N[2] / L, col(i / ns, j / nt)); }
  const z0 = P[ns * (nt + 1)], u = z0.map((v, i) => v - P[0][i]), w = [0, 1, 2].map((i) => P[nt][i] - P[0][i] + P.at(-1)[i] - z0[i]), flip = (u[1] * w[2] - u[2] * w[1]) * N[0] + (u[2] * w[0] - u[0] * w[2]) * N[1] + (u[0] * w[1] - u[1] * w[0]) * N[2] < 0;
  for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) { const a = first + i * (nt + 1) + j, b = a + nt + 1; for (const [x, y, z] of [[a, b, a + 1], [a + 1, b, b + 1]]) if (flip) q.mb.tri(x, z, y); else q.mb.tri(x, y, z); }
}
// Rura po łamanej; col(k, i): k po obwodzie, i wzdłuż.
function rura(q, pts, r, n, col) {
  const first = q.mb.count, V = pts.map(([a, y, b]) => { const [x, z] = q.world(a, b); return new THREE.Vector3(x, y, z); }), side = new THREE.Vector3(-q.s, 0, q.c); // wszystkie rury leżą w płaszczyznach a–y, więc bok jest stały
  V.forEach((p, i) => { const d = V[Math.min(V.length - 1, i + 1)].clone().sub(V[Math.max(0, i - 1)]).normalize(), up = new THREE.Vector3().crossVectors(side, d).normalize(); for (let k = 0; k <= n; k++) { const t = (k / n) * Math.PI * 2, m = side.clone().multiplyScalar(Math.cos(t)).addScaledVector(up, Math.sin(t)); q.mb.vert(p.x + m.x * r, p.y + m.y * r, p.z + m.z * r, m.x, m.y, m.z, col(m.y, i / (V.length - 1))); } });
  for (let i = 0; i < V.length - 1; i++) for (let k = 0; k < n; k++) { const a = first + i * (n + 1) + k, b = a + n + 1; q.mb.tri(a, b, a + 1); q.mb.tri(a + 1, b, b + 1); }
}

export function palacTeatr({ propMaterial, lampMaterial }) {
  const q = new Carver(TEATR), { L, W, h, steps, side, rail, shrubs, lamp } = TEATR, slope = [-h, L, 0];
  // Beton: duże plamy, zacieki i ciemniejsze miejsca przy fugach; środek pochylni wytarty od kół i butów.
  const plama = (a, b, k) => 0.80 + 0.17 * szum(a * 0.8 + k, b * 0.8, 1) + 0.11 * szum(a * 3.1, b * 3.1 + k, 2) - 0.13 * gladko(0.62, 0.85, szum(a * 1.5 + 9, b * 2.3, 3));
  const plyta = (a0, a1, b0, b1, y, n, nr, wear) => {
    const ton = 0.95 + 0.09 * los(nr, 3), g = 0.006, da = a1 - a0 - 2 * g, db = b1 - b0 - 2 * g;
    plat(q, (s, t) => { const a = a0 + g + s * da; return [a, y(a), b0 + g + t * db]; }, n, (s, t) => { const a = a0 + g + s * da, b = b0 + g + t * db, brzeg = Math.min(s * da, (1 - s) * da, t * db, (1 - t) * db); return tint('lany', plama(a, b, nr * 0.7) * ton * (0.84 + 0.16 * gladko(0, 0.14, brzeg)) * (1 + wear(a, b)), BETON); }, Math.max(4, Math.round(da / 0.14)), Math.max(4, Math.round(db / 0.14)));
  };
  const fuga = (a0, a1, b0, b1, y, n) => q.face([[a0, y(a0) - 0.006, b0], [a1, y(a1) - 0.006, b0], [a1, y(a1) - 0.006, b1], [a0, y(a0) - 0.006, b1]], tint('beton', 1, FUGA), n);
  // Lico pionowe od ziemi do lo(s)…hi(s), przy ziemi brudne.
  const lico = (A, B, lo, hi, n, nr) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), H = [0, 0.12, 0.45, 1]; plat(q, (s, t) => { const y0 = lo(s), k = Math.round(t * 3); return [A[0] + (B[0] - A[0]) * s, y0 + (hi(s) - y0) * H[k], A[1] + (B[1] - A[1]) * s]; }, n, (s, t) => { const smuga = 0.16 * gladko(0.5, 0.8, szum(s * l * 6 + nr, 0.5, 4)); return tint('lany', plama(s * l, t, nr) * [0.50, 0.74, 0.95 - smuga, 1 - smuga * 0.6][Math.round(t * 3)], CZOLO); }, Math.max(2, Math.round(l / 0.2)), 3); };
  const zero = () => 0;

  // --- pochylnia: sześć płyt z fugami w poprzek, starty koniec ---
  const n = 6; fuga(0.02, L - 0.01, -W + 0.01, W - 0.01, rampY, slope);
  for (let i = 0; i < n; i++) plyta((L * i) / n, (L * (i + 1)) / n, -W, W, rampY, slope, i, (a, b) => 0.07 * Math.exp(-((b / 0.6) ** 2)) - 0.22 * gladko(L - 0.12, L, a) * gladko(0.2, 0.6, szum(b * 5, 1, 6)));
  lico([0, W], [L, W], zero, (s) => rampY(s * L), [0, 0, 1], 11); lico([L, -W], [L, W], zero, () => h, [1, 0, 0], 12);
  // --- stopnie: podstopnica, dwie płyty na stopniu, bok od ściany i widoczny pasek nad pochylnią ---
  const mid = (side - W) / 2;
  for (let i = 0; i < steps; i++) {
    const a0 = (L * i) / steps, a1 = (L * (i + 1)) / steps, y = (h * (i + 1)) / steps, low = (h * i) / steps;
    lico([a0, side], [a0, -W], () => low, () => y, [-1, 0, 0], 20 + i); lico([a0, side], [a1, side], zero, () => y, [0, 0, -1], 30 + i);
    lico([a0, -W], [a1, -W], (s) => Math.min(y, rampY(a0 + (a1 - a0) * s)), () => y, [0, 0, 1], 40 + i);
    fuga(a0 + 0.01, a1 - 0.005, side + 0.01, -W - 0.01, () => y, [0, 1, 0]); [[side, mid], [mid, -W]].forEach(([b0, b1], j) => plyta(a0, a1, b0, b1, () => y, [0, 1, 0], 50 + i * 2 + j, (a) => 0.06 * gladko(a0 + 0.45, a0 + 0.2, a) - 0.16 * gladko(a0 + 0.05, a0, a)));
  }
  lico([L, side], [L, -W], zero, () => h, [1, 0, 0], 60);

  // --- poręcz: rura z zagiętymi końcami i dziewięć słupków wygiętych w stronę jazdy ---
  const R = 0.024, { b, a0, a1, posts } = rail, top = (a) => rampY(a) + rail.h - R, luk = [0, 0.4, 0.8, 1.2, 1.571];
  const farba = (up, s) => { const t = 0.75 * gladko(0.55, 0.95, up) * gladko(0.3, 0.62, szum(s * 26, 2, 7)); return tint('lakier', 1, GRANAT.map((v, i) => v * (1 - t) + [0.20, 0.21, 0.23][i] * t)); }; // wierzch starty do metalu przez ślizgi
  const koniec = (a, k) => luk.map((t) => [a + k * 0.11 * Math.sin(t), top(a) - 0.11 * (1 - Math.cos(t)), b]);
  rura(q, [...koniec(a0, -1).reverse(), ...Array.from({ length: 27 }, (_, i) => { const a = a0 + ((a1 - a0) * (i + 1)) / 28; return [a, top(a), b]; }), ...koniec(a1, 1)], R, 10, farba);
  for (let i = 0; i < posts; i++) {
    const a = a0 + 0.1 + ((a1 - a0 - 0.4) * i) / (posts - 1), y0 = rampY(a), H = top(a + 0.2) - y0, kolor = () => tint('lakier', 1, GRANAT);
    rura(q, [[a, y0, b], [a, y0 + H * 0.45, b], ...[0.2, 0.45, 0.7, 0.9, 1].map((t) => [a + 0.2 * t * t, y0 + H * (0.45 + 0.55 * (1 - (1 - t) ** 1.5)), b])], 0.017, 8, kolor);
    q.box(a - 0.05, a + 0.05, b - 0.05, b + 0.05, y0 - 0.006, y0 + 0.012, tint('lakier', 1, GRANAT));
  }

  // --- grządka pod krzewami: niskie obrzeże i ziemia ---
  const g0 = shrubs.runs[0][0] - 0.15, g1 = shrubs.runs.at(-1)[1] + 0.15, e0 = W + 0.03, e1 = 2.13, OB = tint('beton', 1, [0.36, 0.345, 0.31]);
  q.box(g0, g1, e1 - 0.06, e1, 0, 0.07, OB); for (const a of [g0, g1 - 0.06]) q.box(a, a + 0.06, e0, e1 - 0.06, 0, 0.07, OB);
  plat(q, (s, t) => [g0 + 0.06 + s * (g1 - g0 - 0.12), 0.035 + 0.02 * szum(s * 22, t * 3, 8), e0 + t * (e1 - 0.06 - e0)], [0, 1, 0], (s, t) => tint('beton', 0.7 + 0.6 * szum(s * 30, t * 5, 9), [0.075, 0.052, 0.034]), 30, 4);

  // --- latarnia: kamienny cokół, żeliwny słup, trzy ramiona z kloszami ---
  const { a: la, b: lb } = lamp, KAMIEN = tint('kamien', 1, [0.62, 0.55, 0.43]), glow = new Carver(TEATR), HEAD = [4, 4, 4];
  q.box(la - 0.3, la + 0.3, lb - 0.3, lb + 0.3, 0, 0.12, KAMIEN); q.box(la - 0.25, la + 0.25, lb - 0.25, lb + 0.25, 0.12, 0.7, KAMIEN); q.box(la - 0.29, la + 0.29, lb - 0.29, lb + 0.29, 0.7, 0.78, KAMIEN);
  q.as = 'zeliwo'; q.lathe(la, lb, [[0.2, 0.78], [0.2, 0.86], [0.13, 0.96], [0.15, 1.08], [0.08, 1.24], [0.055, 1.5], [0.045, 3.1], [0.09, 3.14], [0.09, 3.22], [0.045, 3.28], [0.03, 3.5], [0, 3.6]], 12, IRON);
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * Math.PI * 2 + 0.3, x = Math.cos(t), z = Math.sin(t), P = (r, y) => [la + x * r, y, lb + z * r], arm = [[0.05, 3.0], [0.2, 2.92], [0.36, 2.95], [0.48, 3.08], [0.5, 3.2]];
    for (let k = 1; k < arm.length; k++) q.bar(P(...arm[k - 1]), P(...arm[k]), 0.036, IRON);
    const [u, , v] = P(0.5, 0); q.lathe(u, v, [[0.03, 3.16], [0.1, 3.2], [0.1, 3.24]], 10, IRON); glow.lathe(u, v, [[0.08, 3.23], [0.16, 3.31], [0.19, 3.42], [0.16, 3.53], [0.08, 3.61], [0, 3.63]], 12, HEAD);
  }
  q.as = null;

  const m = q.mesh(propMaterial), l = glow.mesh(lampMaterial, { cast: false }); m.name = 'pochylnia przy teatrze'; l.name = 'latarnia przy teatrze';
  m.userData.lod = { at: 220, near: m.geometry, far: null }; return [m, l];
}
