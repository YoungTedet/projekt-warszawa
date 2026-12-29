// Pozy do misji z wyścigiem: jazda (ugięcie, wychylenie, buch jedną ręką), gleba, palenie e-papierosa na stojąco. Podstawa to ruchy `scoot` i `idle` z clips.js.
import { DEFS, palm } from '../../people/clips.js';
const { sin, cos, PI } = Math, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const Z_OCZU = { to: [0.2, 1.34, 0.12], pole: [-0.2, -1, 0.7], handM: palm(1, [-0.3, 0.7, -0.6], [-0.9, 0.2, 0.2]) }; // buch widziany z oczu Oskara: dłoń przed twarzą, e-papieros w palcach
const DO_UST = { to: [0.19, 1.5, 0.075], pole: [-0.2, -1, 0.7], handM: palm(1, [0.35, 0.75, -0.55], [-0.75, 0.1, -0.6]) };
const OSK = 0.385; // m: oś skrętu na wysokości dłoni
const reka = (A, B, k) => (k <= 0 ? A : { ...(k > 0.45 ? B : A), to: mix3(A.to, B.to, ease(k)) });
// zOczu: Oskar widziany z własnych oczu odchyla się do tyłu, na prostych rękach, dzięki czemu w kadrze mieści się kierownica z licznikiem.
// s: { v m/s, pochyl, slizg kąt, buch 0–1, hop 0–1, drga, zwyciestwo 0–1 }
export function jedzie(t, s) {
  const P = DEFS.scoot.pose((t / 3) % 1), n = clamp(s.v / 13), dol = 0.05 * n + 0.16 * (s.hop ?? 0) + 0.05 * Math.abs(s.slizg ?? 0), bok = (s.pochyl ?? 0) * 0.22, tyl = s.zOczu ? 1 : 0, tr = 0.004 * n * sin(t * 47), z = s.zwyciestwo ?? 0;
  const o = { ...P, hip: [P.hip[0] - 0.08 * n * (1 - tyl) - 0.19 * tyl, P.hip[1] - dol + tr, bok * 0.35], pelvis: [P.pelvis[0] + (s.slizg ?? 0) * 0.4, P.pelvis[1] + 0.2 * n * (1 - tyl) - 0.2 * tyl, -bok], spine: [P.spine[0], P.spine[1] + 0.12 * n * (1 - tyl) - 0.05 * tyl, -bok * 0.5], chest: [P.chest[0] - (s.slizg ?? 0) * 0.3, P.chest[1] + 0.05 * n * (1 - tyl), 0], headAbs: [0.25 * (s.pochyl ?? 0) - (s.slizg ?? 0) * 0.5 + (s.oglada ?? 0), 0.05 * n - 0.35 * (s.buch ?? 0) * (s.wydech ?? 0), 0] };
  const d = s.skret ?? 0, zaKier = (A) => { const x = A.to[0] - OSK, w = A.to[2]; return { ...A, to: [OSK + x * cos(d) - w * sin(d), A.to[1], x * sin(d) + w * cos(d)] }; }; const chwyt = (A, q) => (tyl ? { to: [0.282, 1.202, q * 0.236], pole: [-0.35, -0.7, q * 0.8], handM: palm(q, [1, 0.12, -q * 0.05], [0.12, -1, 0]) } : A); o.armL = zaKier(chwyt(P.armL, -1)); P.armR = zaKier(chwyt(P.armR, 1)); /* dłonie idą za kierownicą */
  o.armR = reka(P.armR, tyl ? Z_OCZU : DO_UST, s.buch ?? 0); if (z > 0) o.armR = reka(P.armR, { to: [0.05, 2.0 + 0.05 * sin(t * 9), 0.26], pole: [-0.3, -0.3, 1], handM: palm(1, [0.1, 1, 0.1], [1, 0, 0]) }, z); return o;
}
// k: 0 = jeszcze jedzie, 1 = leży. Kolana podciągnięte, ręce przed sobą; obrót całego ciała na bok daje scena.
export function lezy(t, k) { const P = DEFS.idle.pose(0.2), e = ease(clamp(k)); return { ...P, hip: [P.hip[0], lerp(1.0, 0.95, e), 0], pelvis: [0, 0.25 * e, 0], spine: [0, 0.3 * e, 0], chest: [0, 0.25 * e, 0], footL: { p: [0.28 * e, 0.075 + 0.28 * e, -0.1], yaw: 0, pole: [1, 0.2, -0.1] }, footR: { p: [-0.2 * e, 0.075 + 0.12 * e, 0.12], yaw: 0, pole: [1, 0.2, 0.1] }, armL: { to: [lerp(0.2, 0.42, e), lerp(1.0, 1.42, e), -0.25], pole: [-0.5, -0.6, -0.8], handM: palm(-1, [0.8, 0.3, 0], [0.3, -0.8, 0.3]) }, armR: { to: [lerp(0.2, 0.38, e), lerp(1.0, 1.2, e), 0.3], pole: [-0.5, -0.6, 0.8], handM: palm(1, [0.8, 0.2, 0], [0.3, -0.8, -0.3]) } }; }
const CYKL = 9; // s: jeden buch co tyle
export const buchO = (t) => { const u = (((t % CYKL) + CYKL) % CYKL), k = clamp(u / 0.6) * clamp((2.3 - u) / 0.6); return { k, dym: u > 2.6 && u < 3.5 }; };
export const pali = (t) => { const P = DEFS.idle.pose((t / 9) % 1), { k, dym } = buchO(t), S = { to: [0.26, 1.13, 0.2], pole: [-0.5, -1, 0.6], handM: palm(1, [0.75, 0.35, -0.55], [-0.5, 0, -0.85]) }; return { ...P, armR: reka(S, DO_UST, k), chest: [P.chest?.[0] ?? 0, (P.chest?.[1] ?? 0) - 0.05 * k, 0], headAbs: [0.12 * sin(t * 0.7), dym ? -0.22 : 0.02, 0] }; };
export const stoiZHulajka = (t) => { const P = DEFS.scootStop.pose((t / 9) % 1), { k, dym } = buchO(t); return { ...P, armR: reka(P.armR, DO_UST, k), headAbs: [0.4 * sin(t * 0.5), dym ? -0.2 : 0.04, 0] }; };
export const TAU = PI * 2; export { cos };
