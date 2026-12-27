// Ściany zjazdu pod obeliskiem z jasnych płyt i portal tunelu (położenie i wysokości: ../zjazd.js, ../../geo/wzgorze.js). Karta podnosi wierzchołki o wysokość gruntu, więc y liczymy od gruntu pod każdym z nich.
import * as THREE from 'three';
import { teren } from '../../obszar.js';
import { ZEWN, WEWN, NISKA, MUR, GORA, PLAC, DOL, BRAMA, gladka } from '../../geo/wzgorze.js';
import { NISKI, KONCE, NADPROZE, GLEB, PORTAL, szczytNiskiej } from '../zjazd.js';
import { mat } from '../../world/przedmioty.js';

const FUGA = 0.005, KAPA = 0.09, RZEDY = Array.from({ length: 11 }, (_, i) => PLAC + GORA - KAPA - 10 + i); // okładzina: pionowe płyty 0,5 × 1 m w ciągłych rzędach, liczone od góry ściany
const los = (i) => { const q = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
class Siatka {
  constructor() { this.p = []; this.n = []; this.c = []; this.pod = false; } // pod: wolno rysować poniżej gruntu (wnętrze tunelu leży pod placem)
  // Czworokąt z wierzchołków [x, wysokość bezwzględna, z] w kolejności dookoła, patrzący w stronę `out`.
  quad(v, out, c) { const a = v.map(([x, y, z]) => [x, Math.max(this.pod ? -99 : 0, y - teren.y(x, z)), z]), e = [0, 1, 2].map((k) => v[1][k] - v[0][k]), f = [0, 1, 2].map((k) => v[3][k] - v[0][k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], tyl = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0; for (const i of tyl ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { this.p.push(...a[i]); this.n.push(...out); this.c.push(...c); } }
  mesh(m) { const g = new THREE.BufferGeometry(); for (const [k, d] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
}
const PLYTA = (i) => { const k = 0.47 * (0.9 + 0.2 * los(i)); return mat('granit', k, k * 0.985, k * 0.955); }, SPOINA = mat('lany', 0.17, 0.165, 0.155), WIERZCH = (i) => { const k = 0.60 * (0.94 + 0.12 * los(i + 900)); return mat('granit', k, k * 0.985, k * 0.955); };
function sciana(S, L, ziarno, lampki = 0) {
  const p = gladka(L, 1), gora = PLAC + GORA, h = MUR / 2, at = (i, t, d) => { const a = p[i], b = p[Math.min(p.length - 1, i + 1)], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, nx = a[2] + (b[2] - a[2]) * t, nz = a[3] + (b[3] - a[3]) * t; return [x + nx * d, z + nz * d, nx, nz]; };
  for (let i = 0; i < p.length - 1; i++) for (const k of [-1, 1]) {
    const [, , nx, nz] = at(i, 0.5, 0), out = [nx * k, 0, nz * k], q = (t, y, d) => { const [x, z] = at(i, t, d * k); return [x, y, z]; }, dno = Math.min(teren.y(...at(i, 0, h * k)), teren.y(...at(i, 1, h * k))) - 0.02;
    S.quad([q(0, dno, h - 0.012), q(1, dno, h - 0.012), q(1, gora - KAPA, h - 0.012), q(0, gora - KAPA, h - 0.012)], out, SPOINA); // spoiny: ciemna ściana za płytami
    for (let r = 1; r < RZEDY.length; r++) if (RZEDY[r] > dno) for (const m of [0, 1]) { const u0 = m / 2 + FUGA, u1 = (m + 1) / 2 - FUGA; S.quad([q(u0, RZEDY[r - 1] + FUGA, h), q(u1, RZEDY[r - 1] + FUGA, h), q(u1, RZEDY[r] - FUGA, h), q(u0, RZEDY[r] - FUGA, h)], out, PLYTA(ziarno + i * 23 + m * 7 + r * 31 + k)); }
    if (k === lampki && i % 3 === 1) S.quad([q(0.43, PLAC + 0.16, h + 0.004), q(0.57, PLAC + 0.16, h + 0.004), q(0.57, PLAC + 0.3, h + 0.004), q(0.43, PLAC + 0.3, h + 0.004)], out, mat('lakier', 0.03, 0.03, 0.032)); // oprawy tuż nad placem
    const c = WIERZCH(ziarno + (i >> 1)), H = h + 0.035; S.quad([q(0, gora - KAPA, h - 0.012), q(1, gora - KAPA, h - 0.012), q(1, gora - KAPA, H), q(0, gora - KAPA, H)], [0, -1, 0], c); S.quad([q(0, gora - KAPA, H), q(1, gora - KAPA, H), q(1, gora - 0.012, H), q(0, gora - 0.012, H)], out, c); S.quad([q(0, gora - 0.012, H), q(1, gora - 0.012, H), q(1, gora, H - 0.012), q(0, gora, H - 0.012)], [out[0] * 0.7, 0.7, out[2] * 0.7], c); S.quad([q(0, gora, 0), q(1, gora, 0), q(1, gora, H - 0.012), q(0, gora, H - 0.012)], [0, 1, 0], c);
  }
}
function slup(S, [x, z], r, ziarno) { const n = 20, gora = PLAC + GORA + 0.02, at = (k, R, y) => { const t = (k / n) * Math.PI * 2; return [x + Math.cos(t) * R, y, z + Math.sin(t) * R]; };
  for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * Math.PI * 2, o = [Math.cos(t), 0, Math.sin(t)]; S.quad([at(k, r - 0.012, 0), at(k + 1, r - 0.012, 0), at(k + 1, r - 0.012, gora - KAPA), at(k, r - 0.012, gora - KAPA)], o, SPOINA); RZEDY.slice(1).forEach((y1, i) => S.quad([at(k, r, RZEDY[i] + FUGA), at(k + 1, r, RZEDY[i] + FUGA), at(k + 1, r, y1 - FUGA), at(k, r, y1 - FUGA)], o, PLYTA(ziarno + (k >> 2) + i * 7)));
    const c = WIERZCH(ziarno); S.quad([at(k, r + 0.04, gora - KAPA), at(k + 1, r + 0.04, gora - KAPA), at(k + 1, r + 0.04, gora), at(k, r + 0.04, gora)], o, c); S.quad([at(k, 0, gora), at(k + 1, 0, gora), at(k + 1, r + 0.04, gora), at(k, r + 0.04, gora)], [0, 1, 0], c); } }
function murek(S) { const p = gladka(NISKA, 1.24), h = NISKI.w / 2; for (let i = 0; i < p.length - 1; i++) { const A = p[i], B = p[i + 1], ta = szczytNiskiej(A[0], A[1]), tb = szczytNiskiej(B[0], B[1]), at = ([x, z, nx, nz], y, d) => [x + nx * d, y, z + nz * d], c = WIERZCH(700 + i); for (const k of [-1, 1]) S.quad([at(A, 0, h * k), at(B, 0, h * k), at(B, tb, h * k), at(A, ta, h * k)], [A[2] * k, 0, A[3] * k], PLYTA(500 + i)); S.quad([at(A, ta, -h), at(B, tb, -h), at(B, tb, h), at(A, ta, h)], [0, 1, 0], c); if (i === p.length - 2) S.quad([at(B, 0, -h), at(B, 0, h), at(B, tb, h), at(B, tb, -h)], [(B[0] - A[0]) / 1.24, 0, (B[1] - A[1]) / 1.24], PLYTA(540)); } }
// Portal tunelu (według zdjęcia z budowy, docs/referencje-filmy.md): prosty otwór na całą szerokość między ścianami, nad nim pas tych samych płyt, za nim niższy próg stropu i belki. Krata zamykająca wjazd jest przyjęta: OSM podaje tylko, że wjazd jest prywatny.
function portal(S) {
  const { w: W, a: A, n: N } = BRAMA, G = PLAC + GORA, L = 2 * W, at = (a, y, n) => [BRAMA.x + A[0] * a + N[0] * n, y, BRAMA.z + A[1] * a + N[1] * n], dir = (a, y, n) => [A[0] * a + N[0] * n, y, A[1] * a + N[1] * n];
  const front = (a0, a1, y0, y1, n, c, s = 1) => S.quad([at(a0, y0, n), at(a1, y0, n), at(a1, y1, n), at(a0, y1, n)], dir(0, 0, s), c), gora = (a0, a1, n0, n1, y, c, s = 1) => S.quad([at(a0, y, n0), at(a1, y, n0), at(a1, y, n1), at(a0, y, n1)], [0, s, 0], c), bok = (a, n0, n1, y0, y1, c, s) => S.quad([at(a, y0, n0), at(a, y0, n1), at(a, y1, n1), at(a, y1, n0)], dir(s, 0, 0), c);
  const beton = (i, k = 1) => { const q = 0.36 * k * (0.93 + 0.14 * los(i)); return mat('beton', q, q * 0.985, q * 0.95); }, C = mat('granit', 0.2, 0.196, 0.188);
  const dol = PORTAL.pas, prog = DOL + NADPROZE, F = GLEB, ile = Math.round(L / 0.5);
  front(-W, W, dol, G - KAPA, F - 0.012, SPOINA); for (let i = 0; i < ile; i++) { const a0 = -W + (L * i) / ile + FUGA, a1 = -W + (L * (i + 1)) / ile - FUGA; for (let r = 0, y1 = G - KAPA; y1 > dol + 0.02; r++, y1 -= 1) front(a0, a1, Math.max(dol, y1 - 1) + FUGA, y1 - FUGA, F, PLYTA(1000 + i * 5 + r * 37)); }
  gora(-W, W, F - 0.9, F, dol, C, -1); front(-W, W, prog, dol, F - 0.9, beton(1, 0.7)); // spód pasa i niższy próg za nim
  // Wierzch: dwie czapki, a między nimi wąskie, zagłębione pole ze żwirem.
  const czapka = (n0, n1, z) => { for (let i = 0; i < 6; i++) { const a0 = -W + (L * i) / 6, a1 = -W + (L * (i + 1)) / 6, c = WIERZCH(z + i); gora(a0, a1, n0, n1, G, c); front(a0, a1, G - KAPA, G, n1, c); front(a0, a1, G - KAPA, G, n0, c, -1); } }; czapka(F - 0.6, F + 0.035, 800); czapka(-0.44, 0.06, 820); gora(-W, W, 0.05, F - 0.59, G - 0.06, mat('granit', 0.33, 0.32, 0.3));
  for (let i = 0; i < ile; i++) front(-W + (L * i) / ile + FUGA, -W + (L * (i + 1)) / ile - FUGA, PLAC, G - KAPA, -0.4, PLYTA(1300 + i * 3), -1); // murek od strony placu
  // Tunel: ściany, belki co 1,65 m, podłoga dalej w dół, chodniki i ciemny koniec.
  const D = PORTAL.tunel, ciem = (n) => Math.max(0.10, 1 - Math.max(0, F - n) / 13) * 0.85, y = (n) => DOL + Math.min(0, n) * 0.055, kr = 1.65;
  for (let i = 0, n1 = F - 0.9; n1 > -D; i++, n1 -= kr) { const n0 = Math.max(-D, n1 - kr), k = ciem((n0 + n1) / 2), c = beton(i, k), Y = prog, m = n1 - 0.6;
    for (const s of [-1, 1]) bok(s * (W - 0.42), n0, n1, y(n0), Y + 1.6, c, -s); gora(-W, W, m, n1, Y, beton(i + 40, k * 0.8), -1); front(-W, W, Y, Y + 1.6, m, beton(i + 60, k * 0.55), -1); front(-W, W, Y, Y + 1.6, n1, beton(i + 60, k * 0.9)); gora(-W, W, n0, m, Y + 1.6, beton(i + 80, k * 0.45), -1);
    if (n0 < 0.1) { const as = 0.115 * k, ch = 0.3 * k, a = mat('beton', as, as, as * 1.02), b = mat('granit', ch, ch * 0.98, ch * 0.94), p = (u, v, d = 0) => at(u, y(v) + d, v), n2 = Math.min(0.3, n1); S.quad([p(-4.2, n0), p(4.2, n0), p(4.2, n2), p(-4.2, n2)], [0, 1, 0], a); for (const s of [-1, 1]) { S.quad([p(s * 4.2, n0, 0.13), p(s * W, n0, 0.13), p(s * W, n2, 0.13), p(s * 4.2, n2, 0.13)], [0, 1, 0], b); S.quad([p(s * 4.2, n0), p(s * 4.2, n2), p(s * 4.2, n2, 0.13), p(s * 4.2, n0, 0.13)], dir(-s, 0, 0), b); } }
    if (i % 2 === 1) for (const s of [-1, 1]) { gora(s * 2.4 - 0.7, s * 2.4 + 0.7, m + 0.24, m + 0.36, Y - 0.05, [2.6, 2.4, 2.0], -1); front(s * 2.4 - 0.7, s * 2.4 + 0.7, Y - 0.05, Y, m + 0.36, mat('lakier', 0.3, 0.3, 0.3)); }
  }
  front(-W, W, y(-D), prog + 1.6, -D, mat('beton', 0.02, 0.02, 0.021));
  // Krata na całą szerokość: rama, pręty i dwa skrzydła.
  const R = W - 0.42, k = 0.36, g = mat('lakier', 0.045, 0.05, 0.055), pret = (a0, a1, y0, y1, n0, n1) => { front(a0, a1, y0, y1, n1, g); front(a0, a1, y0, y1, n0, g, -1); bok(a0, n0, n1, y0, y1, g, -1); bok(a1, n0, n1, y0, y1, g, 1); gora(a0, a1, n0, n1, y1, g); };
  for (const v of [0.1, 2.35, 4.62]) pret(-R, R, DOL + v, DOL + v + 0.09, k, k + 0.07); const m = Math.round((2 * R) / 0.19); for (let i = 0; i <= m; i++) { const a = -R + (2 * R * i) / m, gr = i % Math.round(m / 4) ? 0.012 : 0.05; pret(a - gr, a + gr, DOL + 0.06, DOL + 4.75, k + 0.035 - gr, k + 0.035 + gr); }
}
const PLACOWA = 1; // po której stronie osi ściany wewnętrznej leży plac
export function zjazd({ propMaterial }) {
  if (!teren.siatka?.miejscowy) return []; const S = new Siatka(); sciana(S, ZEWN, 0); sciana(S, WEWN, 300, PLACOWA); KONCE.forEach(([o, r], i) => slup(S, o, r, 600 + i * 40)); slup(S, ZEWN[0], 0.5, 760); murek(S); S.pod = true; portal(S);
  const m = S.mesh(propMaterial); m.name = 'ściany zjazdu'; return [m];
}
