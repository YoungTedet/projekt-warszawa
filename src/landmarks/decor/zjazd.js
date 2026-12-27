// Ściany zjazdu pod obeliskiem z jasnych płyt (położenie i wysokości: ../zjazd.js, ../../geo/wzgorze.js). Karta podnosi wierzchołki o wysokość gruntu, więc y liczymy od gruntu pod każdym z nich.
import * as THREE from 'three';
import { teren } from '../../obszar.js';
import { ZEWN, WEWN, NISKA, MUR, GORA, PLAC, gladka } from '../../geo/wzgorze.js';
import { NISKI, KONCE, szczytNiskiej } from '../zjazd.js';
import { mat } from '../../world/przedmioty.js';

const RZEDY = [0, 0.62, 1.24, 1.86, 2.41], FUGA = 0.006, KAPA = 0.09;
const los = (i) => { const q = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
class Siatka {
  constructor() { this.p = []; this.n = []; this.c = []; }
  // Czworokąt z wierzchołków [x, wysokość bezwzględna, z] w kolejności dookoła, patrzący w stronę `out`.
  quad(v, out, c) { const a = v.map(([x, y, z]) => [x, Math.max(0, y - teren.y(x, z)), z]), e = [0, 1, 2].map((k) => v[1][k] - v[0][k]), f = [0, 1, 2].map((k) => v[3][k] - v[0][k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], tyl = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0; for (const i of tyl ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { this.p.push(...a[i]); this.n.push(...out); this.c.push(...c); } }
  mesh(m) { const g = new THREE.BufferGeometry(); for (const [k, d] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
}
const PLYTA = (i) => { const k = 0.50 * (0.9 + 0.2 * los(i)); return mat('lany', k, k * 0.985, k * 0.95); }, SPOINA = mat('lany', 0.17, 0.165, 0.155), WIERZCH = (i) => { const k = 0.60 * (0.94 + 0.12 * los(i + 900)); return mat('granit', k, k * 0.985, k * 0.955); };
function sciana(S, L, ziarno) {
  const p = gladka(L, 1.24), gora = PLAC + GORA, h = MUR / 2, at = (i, t, d) => { const a = p[i], b = p[Math.min(p.length - 1, i + 1)], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, nx = a[2] + (b[2] - a[2]) * t, nz = a[3] + (b[3] - a[3]) * t; return [x + nx * d, z + nz * d, nx, nz]; };
  for (let i = 0; i < p.length - 1; i++) for (const k of [-1, 1]) {
    const [, , nx, nz] = at(i, 0.5, 0), out = [nx * k, 0, nz * k], q = (t, y, d) => { const [x, z] = at(i, t, d * k); return [x, y, z]; };
    S.quad([q(0, 0, h - 0.012), q(1, 0, h - 0.012), q(1, gora - KAPA, h - 0.012), q(0, gora - KAPA, h - 0.012)], out, SPOINA); // spoiny: ciemna ściana za płytami
    RZEDY.slice(1).forEach((y1, r) => { const y0 = RZEDY[r], n = ziarno + i * 9 + r * 31 + k; for (const [a, b, m] of r % 2 ? [[0, 0.5, 0], [0.5, 1, 1]] : [[0, 1, 0]]) { const u0 = a === 0 && r % 2 ? 0 : a + FUGA / 1.24, u1 = b === 1 && r % 2 ? 1 : b - FUGA / 1.24; S.quad([q(u0, y0 + FUGA, h), q(u1, y0 + FUGA, h), q(u1, y1 - FUGA, h), q(u0, y1 - FUGA, h)], out, PLYTA(r % 2 ? ziarno + (i + m) * 9 + r * 31 + k : n)); } });
    const c = WIERZCH(ziarno + (i >> 1)), H = h + 0.035; S.quad([q(0, gora - KAPA, H), q(1, gora - KAPA, H), q(1, gora - 0.012, H), q(0, gora - 0.012, H)], out, c); S.quad([q(0, gora - 0.012, H), q(1, gora - 0.012, H), q(1, gora, H - 0.012), q(0, gora, H - 0.012)], [out[0] * 0.7, 0.7, out[2] * 0.7], c); S.quad([q(0, gora, 0), q(1, gora, 0), q(1, gora, H - 0.012), q(0, gora, H - 0.012)], [0, 1, 0], c);
  }
}
function slup(S, [x, z], r, ziarno) { const n = 20, gora = PLAC + GORA + 0.02, at = (k, R, y) => { const t = (k / n) * Math.PI * 2; return [x + Math.cos(t) * R, y, z + Math.sin(t) * R]; };
  for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * Math.PI * 2, o = [Math.cos(t), 0, Math.sin(t)]; S.quad([at(k, r - 0.012, 0), at(k + 1, r - 0.012, 0), at(k + 1, r - 0.012, gora - KAPA), at(k, r - 0.012, gora - KAPA)], o, SPOINA); RZEDY.slice(1).forEach((y1, i) => S.quad([at(k, r, RZEDY[i] + FUGA), at(k + 1, r, RZEDY[i] + FUGA), at(k + 1, r, y1 - FUGA), at(k, r, y1 - FUGA)], o, PLYTA(ziarno + (k >> 2) + i * 7)));
    const c = WIERZCH(ziarno); S.quad([at(k, r + 0.04, gora - KAPA), at(k + 1, r + 0.04, gora - KAPA), at(k + 1, r + 0.04, gora), at(k, r + 0.04, gora)], o, c); S.quad([at(k, 0, gora), at(k + 1, 0, gora), at(k + 1, r + 0.04, gora), at(k, r + 0.04, gora)], [0, 1, 0], c); } }
function murek(S) { const p = gladka(NISKA, 1.24), h = NISKI.w / 2; for (let i = 0; i < p.length - 1; i++) { const A = p[i], B = p[i + 1], ta = szczytNiskiej(A[0], A[1]), tb = szczytNiskiej(B[0], B[1]), at = ([x, z, nx, nz], y, d) => [x + nx * d, y, z + nz * d], c = WIERZCH(700 + i); for (const k of [-1, 1]) S.quad([at(A, 0, h * k), at(B, 0, h * k), at(B, tb, h * k), at(A, ta, h * k)], [A[2] * k, 0, A[3] * k], PLYTA(500 + i)); S.quad([at(A, ta, -h), at(B, tb, -h), at(B, tb, h), at(A, ta, h)], [0, 1, 0], c); if (i === p.length - 2) S.quad([at(B, 0, -h), at(B, 0, h), at(B, tb, h), at(B, tb, -h)], [(B[0] - A[0]) / 1.24, 0, (B[1] - A[1]) / 1.24], PLYTA(540)); } }
export function zjazd({ propMaterial }) {
  if (!teren.siatka?.miejscowy) return []; const S = new Siatka(); sciana(S, ZEWN, 0); sciana(S, WEWN, 300); KONCE.forEach(([o, r], i) => slup(S, o, r, 600 + i * 40)); slup(S, ZEWN[0], 0.5, 760); murek(S);
  const m = S.mesh(propMaterial); m.name = 'ściany zjazdu'; return [m];
}
