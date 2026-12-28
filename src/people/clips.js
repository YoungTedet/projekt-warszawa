// Ruchy postaci zapisane jako klatki macierzy kości. Chód jest liczony z toru stopy, więc stopa w podporze stoi w miejscu.
import { ROWERY } from './rowery-dane.js';
import { solve, cross, norm, BONES, ROW, J } from './rig.js';
import { PATELNIA_RUCHY } from './patelnia-ruchy.js';
import { KARCIARZE_RUCHY } from './karciarze-ruchy.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t), ramp = (a, b, t) => ease(clamp((t - a) / (b - a))), lerp = (a, b, t) => a + (b - a) * t;
const L = -1, R = 1;
// Ustawienie dłoni: f = kierunek palców, n = dokąd patrzy wnętrze dłoni.
const palm = (s, f, n) => { f = norm(f); const Y = [-f[0], -f[1], -f[2]], Z0 = s > 0 ? [-n[0], -n[1], -n[2]] : n, X = norm(cross(Y, Z0)); return [X, Y, cross(X, Y)]; };

// ---------- chód ----------
const HEEL = [-0.055, -0.085], BALL = [0.125, -0.085], OFF = 0.62;
const rot = ([x, y], p) => [x * C(p) + y * S(p), -x * S(p) + y * C(p)]; // pitch dodatni: palce w dół
function step(u, stride, xA, lift, toe) {
  const flat = xA - stride * u;
  if (u < 0.09) { const p = -toe * (1 - ease(u / 0.09)), h = rot([-HEEL[0], -HEEL[1]], p); return [flat + HEEL[0] + h[0], h[1], p]; }
  if (u < OFF) { const p = 0.98 * clamp((u - 0.34) / (OFF - 0.34)) ** 1.9, b = rot([-BALL[0], -BALL[1]], p); return [flat + BALL[0] + b[0], b[1], p]; }
  const t = (u - OFF) / (1 - OFF), a = step(OFF - 1e-6, stride, xA, lift, toe), b = step(0, stride, xA, lift, toe), v = -stride * (1 - OFF) * 0.8, t2 = t * t, t3 = t2 * t;
  return [(2 * t3 - 3 * t2 + 1) * a[0] + (t3 - 2 * t2 + t) * v + (-2 * t3 + 3 * t2) * b[0] + (t3 - t2) * v, lerp(a[1], b[1], ease(t)) + lift * S(PI * t ** 0.72), lerp(a[2] + 0.25 * S(PI * clamp(t * 2.4)), b[2], ramp(0.12, 0.8, t))];
}
// Gest obiema rękami z klatek [faza, { r: dłoń po prawej (lewa w lustrze), f, n: kierunek palców i wnętrza, sp, ch, hd: pochylenia, tw: skręt }], w pętli.
const wsciekly = (keys) => (t) => {
  let i = keys.length - 1; while (keys[i][0] > t) i--; const A = keys[i], B = keys[(i + 1) % keys.length], k = ease(clamp((t - A[0]) / ((B[0] || 1) - A[0]))), v = (q) => lerp(A[1][q] ?? 0, B[1][q] ?? 0, k), w = (q) => A[1][q].map((x, j) => lerp(x, B[1][q][j], k)), r = w('r'), f = w('f'), n = w('n'), P = stand(0, { shift: 0, width: 0.13 });
  return { ...P, hip: [P.hip[0] + 0.02 + 0.12 * v('sp'), P.hip[1] - 0.012, P.hip[2]], spine: [v('tw'), v('sp'), 0], chest: [v('tw'), v('ch'), 0], head: [-v('tw'), v('hd'), 0], ...Object.fromEntries([['armL', L], ['armR', R]].map(([a, s]) => [a, { to: [r[0], r[1] - (s < 0 ? 0.03 : 0), s * r[2]], pole: [-0.25, -0.8, s], handM: palm(s, [f[0], f[1], s * f[2]], [n[0], n[1], s * n[2]]) }])) };
};
// Każdy chód ma też wersję krótkim krokiem (`low`), między którymi widok miesza zależnie od prędkości.
export const SHORT = 0.55;
function walk(o) { return { ...gait(o), low: gait({ ...o, stride: (o.stride ?? 1.42) * SHORT, swing: (o.swing ?? 0.34) * 0.5, lift: (o.lift ?? 0.075) * 0.7, toe: (o.toe ?? 0.32) * 0.45, lean: (o.lean ?? 0.05) * 0.4, width: (o.width ?? 0.055) + 0.02, sway: (o.sway ?? 1) * 0.8 }).pose }; }
function gait({ stride = 1.42, swing = 0.34, sway = 1, width = 0.055, lean = 0.05, lift = 0.075, toe = 0.32, elbow = 0.28, bounce = 1, head = [0, 0.03, 0], stoop = 0, over = () => ({}) }) {
  const xA = 0.275 * stride, dbl = Math.sqrt(0.828 ** 2 - (xA - 0.015) ** 2) + 0.098 - stoop * 0.03, top = Math.max(dbl + 0.012, 0.9 - stoop * 0.045);
  return { stride, n: 32, pose(u) {
    const uR = u, uL = (u + 0.5) % 1, c = C(TAU * uR), s = S(TAU * uR), foot = (q, k) => { const [x, y, p] = step(q, stride, xA, lift, toe); return { p: [x, y, k * width], pitch: p, yaw: k * -0.1 }; };
    const y = (dbl + top) / 2 - ((top - dbl) / 2) * bounce * C(2 * TAU * (u - 0.055)), arm = (k) => { const w = -k * C(TAU * (u - 0.015)), late = -k * C(TAU * (u - 0.085)); return { swing: 0.02 + swing * 1.06 * w - (w < 0 ? 0 : 0.02), out: 0.1 + 0.035 * clamp(-w), twist: 0.15 + 0.12 * late, elbow: elbow + swing * 0.75 * (late + 0.35), hand: [0.1 - swing * (late - w), 0.15], fwd: 0.012 * w, up: -0.004 * C(2 * TAU * u) }; }; // przedramię i dłoń spóźniają się za ramieniem
    const P = { // miednica opada po stronie nogi w powietrzu, klatka skręca się przeciwnie
      hip: [0.012 * S(2 * TAU * u), y, S(TAU * (u - 0.02)) * 0.026 * sway], pelvis: [0.13 * c, lean * 0.4 + 0.018 * C(2 * TAU * (u - 0.06)), -0.072 * sway * S(TAU * (u + 0.03))], spine: [-0.10 * c, lean * 0.3 + stoop * 0.16, 0.062 * sway * s], chest: [-0.15 * c, lean * 0.3 + stoop * 0.2 - 0.014 * C(2 * TAU * (u - 0.1)), 0.034 * sway * s],
      headAbs: [head[0] + 0.02 * c, head[1] + stoop * 0.12 + 0.012 * C(2 * TAU * u), head[2]], footR: foot(uR, R), footL: foot(uL, L), armR: arm(1), armL: arm(-1) };
    return Object.assign(P, over(P, u, c, s));
  } };
}
// Podstawowe układy rąk.
const phoneR = (y = 1.2, x = 0.3) => ({ to: [x, y, 0.06], pole: [-0.35, -1, 0.35], handM: palm(R, [0.55, 0.62, -0.45], [-0.72, 0.6, 0.1]) });
const pocket = (s) => ({ to: [0.03, 0.925, s * 0.205], pole: [-1, -0.1, s * 0.75], handM: palm(s, [0.42, -1, -s * 0.1], [0, 0.05, -s]) });
const strapR = { to: [0.135, 1.3, 0.125], pole: [-0.3, -1, 0.5], handM: palm(R, [0.1, 0.75, -0.6], [-0.8, 0.1, -0.5]) };
const strap = (s, u) => ({ to: [0.15, 1.165 + 0.005 * C(2 * TAU * u), s * 0.165], pole: [-0.35, -1, s * 0.5], handM: palm(s, [0.02, 1, -s * 0.16], [-0.85, 0, -s * 0.4]) }); // dłoń na szelce plecaka
const behind = () => ({ armR: { to: [-0.135, 0.955, 0.04], pole: [-0.6, -0.2, 1], handM: palm(R, [0, -0.35, -1], [1, 0, 0]) }, armL: { to: [-0.17, 0.935, -0.03], pole: [-0.6, -0.2, -1], handM: palm(L, [0, -0.35, 1], [1, 0, 0]) } }); // dłonie splecione z tyłu
const ear = { to: [0.095, 1.455, 0.147], pole: [0.15, -1, 0.35], handM: palm(R, [-0.38, 0.92, -0.05], [0.1, 0, -1]) };
const cupR = (y, x = 0.3) => ({ to: [x, y, 0.1], pole: [-0.5, -1, 0.35], handM: palm(R, [0.75, 0.1, -0.55], [-0.5, 0, -0.85]) });

const TOW = { to: [-0.205, 0.845, 0.235], pole: [-1, 0.1, 0.45], handM: palm(R, [-0.42, -0.9, 0], [-0.3, 0.1, -1]) };

// ---------- postoje ----------
// t w obrębie pętli 0…1; ruchy to sumy całkowitych harmonicznych, żeby pętla się domykała.
// Wysokość bioder, przy której noga podporowa jest prawie prosta (zgięcie kolana 8°): 1 cm niżej kolana wychodzą wyraźnie do przodu i stojący wygląda, jakby kucał.
const ZASIEG = Math.sqrt((J.hipY - J.kneeY) ** 2 + (J.kneeY - J.ankleY) ** 2 + 2 * (J.hipY - J.kneeY) * (J.kneeY - J.ankleY) * C(8 * PI / 180));
const biodra = (x, z, roll, stopy) => Math.min(...stopy.map(([fx, fz], i) => { const s = i ? 1 : -1, d = (x - fx) ** 2 + (z + s * J.hipZ * C(roll) - fz) ** 2; return J.ankleY + Math.sqrt(ZASIEG ** 2 - d) - s * J.hipZ * S(roll); }));
function stand(t, { shift = 1, weight = 0, width = 0.105, phase = 0 } = {}) {
  // Ciężar spoczywa chwilę na jednej nodze, po czym przechodzi na drugą; stopy się przy tym nie ruszają, zgina się tylko odciążone kolano.
  const a = TAU * t + phase, q = clamp(1.7 * S(a) + 0.25 * S(3 * a + 0.8), -1, 1), w = clamp(weight + shift * 0.95 * (1.5 * q - 0.5 * q ** 3), -1, 1), b = S(4 * a), look = 0.7 * S(a + 1) + 0.45 * S(2 * a + 0.4) + 0.3 * S(5 * a);
  const hx = -0.014 + 0.006 * S(2 * a), hz = 0.054 * w;
  return { hip: [hx, biodra(hx, hz, -0.105 * w, [[0.035, -width], [-0.02, width]]), hz], pelvis: [0.06 * S(a + 0.6) + 0.05 * w, 0.02, -0.105 * w], spine: [-0.03 * w, 0.012, 0.105 * w], chest: [0.05 * S(2 * a) - 0.02 * w, 0.012 * b, 0.035 * w], head: [0.26 * look, 0.045 + 0.05 * S(2 * a + 0.5), 0.05 * S(a) - 0.03 * w],
    footL: { p: [0.035, 0.085, -width], yaw: 0.2, pole: [1, 0, -0.18 + 0.14 * clamp(w)] }, footR: { p: [-0.02, 0.085, width], yaw: -0.24, pole: [1, 0, 0.2 - 0.14 * clamp(-w)] },
    armL: { swing: 0.02 + 0.03 * S(a) + 0.02 * w, out: 0.09 + 0.045 * clamp(-w), elbow: 0.24 + 0.05 * S(2 * a), twist: 0.22, hand: [0.12, 0.2], up: 0.005 * b }, armR: { swing: 0.02 * S(a + 2) - 0.02 * w, out: 0.09 + 0.045 * clamp(w), elbow: 0.2 + 0.05 * S(2 * a + 2), twist: 0.22, hand: [0.12, 0.2], up: 0.005 * b } };
}
// Siedzenie: biodro nad siedziskiem o wysokości `seat`.
function sit(t, { seat = 0.45, lean = 0.06, spread = 0.12, feet = 0.42, phase = 0 } = {}) {
  const a = TAU * t + phase, b = S(5 * a);
  return { hip: [0, seat + 0.083, 0.008 * S(a)], pelvis: [0.02 * S(a), -0.1, 0], spine: [0.02 * S(a), 0.05 + lean, 0.02 * S(a)], chest: [0.05 * S(a + 1), 0.05 + 0.008 * b, 0], head: [0.3 * S(a + 0.4) + 0.12 * S(3 * a), 0.03 + 0.05 * S(2 * a), 0],
    footL: { p: [feet, 0.085, -spread], yaw: 0.12, pole: [0.4, 1, -0.12] }, footR: { p: [feet - 0.05, 0.085, spread], yaw: -0.15, pole: [0.4, 1, 0.12] },
    armL: { to: [0.3, seat + 0.2, -0.12], pole: [-0.8, -0.5, -0.45], handM: palm(L, [0.95, -0.25, 0.1], [0.1, -1, 0]) }, armR: { to: [0.28, seat + 0.2, 0.12], pole: [-0.8, -0.5, 0.45], handM: palm(R, [0.95, -0.25, -0.1], [0.1, -1, 0]) } };
}
// Widz na leżaku w kinie letnim: 19 póz parami, między którymi people/kino-widok.js miesza powoli, więc zamiast klatek ruchu starcza jeden wiersz na pozę.
// 0–1 dłonie na brzuchu, 2–3 na udach, 4–5 ręka pod głową, 6–7 ręce skrzyżowane, 8–9 kubek (10 łyk), 11–12 noga na nogę, 13–14 mówi do sąsiada z lewej, 15–16 słucha sąsiada z prawej, 17 śmiech, 18 pokazuje na ekran.
export const LEZAK_POZY = 19;
function lezak(i) {
  const m = i % 2, brzuch = (s, x = 0.13, y = 0.665, z = 0.05) => ({ to: [x, y, s * z], pole: [-0.5, -0.35, s], handM: palm(s, [0.45, 0.05, -s * 0.9], [-0.85, -0.5, 0]) }), udo = (s, x = 0.36, y = 0.66) => ({ to: [x, y, s * 0.13], pole: [-0.7, -0.4, s * 0.8], handM: palm(s, [0.95, 0.1, -s * 0.15], [0.1, -1, 0]) }), stopa = (x, z, yaw = 0, y = 0.085, pitch = 0) => ({ p: [x, y, z], yaw, pitch, pole: [0.25, 1, z * 0.7] });
  const P = { hip: [0.1, 0.415, 0], pelvis: [0, -0.6, 0], spine: [0, 0.03, 0], chest: [0, 0.05, 0], headAbs: [m ? -0.09 : 0.05, m ? -0.13 : -0.17, m ? 0.05 : -0.02], footL: stopa(0.8, -0.13, 0.12), footR: stopa(0.74, 0.13, -0.14), armL: brzuch(L), armR: brzuch(R, 0.15, 0.7, 0.03) };
  const kubek = (x, y, z) => ({ to: [x, y, z], pole: [-0.4, -1, 0.5], handM: palm(R, [0.75, 0.1, -0.6], [-0.55, 0, -0.8]) });
  if (i === 2 || i === 3) return { ...P, footL: stopa(0.86, 0.02, 0.25), footR: stopa(0.9, -0.03, -0.3, 0.15, -0.25), armL: udo(L, 0.34 + 0.05 * m), armR: udo(R, 0.38 - 0.04 * m) };
  if (i === 4 || i === 5) return { ...P, chest: [0.05 * m, 0.02, 0.05], armR: { to: [-0.3, 1.0, 0.14 + 0.02 * m], pole: [-0.2, 0.5, 1], handM: palm(R, [0.1, 0.35, -1], [1, 0.3, 0]) }, armL: udo(L, 0.3) };
  if (i === 6 || i === 7) return { ...P, spine: [0, 0.06, 0], armL: { to: [0.1, 0.79 + 0.01 * m, 0.1], pole: [0, -0.7, -1], handM: palm(L, [-0.1, 0.25, 1], [-1, 0, 0]) }, armR: { to: [0.13, 0.755 + 0.01 * m, -0.11], pole: [0, -0.7, 1], handM: palm(R, [-0.1, 0.2, -1], [-1, 0, 0]) } };
  if (i === 8 || i === 9) return { ...P, armR: kubek(0.2, 0.72 + 0.015 * m, 0.13), armL: udo(L, 0.32) };
  if (i === 10) return { ...P, spine: [0, 0.12, 0], headAbs: [0.02, -0.02, 0], armR: kubek(0.03, 1.02, 0.07), armL: udo(L, 0.32) };
  if (i === 11 || i === 12) return { ...P, footL: stopa(0.72, -0.08, 0.05), footR: { p: [0.72, 0.5 + 0.03 * m, -0.1], yaw: 0.1, pitch: 0.35, pole: [0.1, 1, 0.35] }, armL: brzuch(L, 0.2, 0.68, 0.04), armR: udo(R, 0.33, 0.7) };
  if (i === 13 || i === 14) return { ...P, spine: [0.16, 0.12, 0], chest: [0.22, 0.1, 0], headAbs: [0.95 - 0.12 * m, 0.02 + 0.05 * m, 0.04], armR: { to: [0.27 + 0.04 * m, 0.8 + 0.07 * m, -0.02 - 0.08 * m], pole: [-0.4, -0.8, 0.7], handM: palm(R, [0.6, 0.5, -0.6], [-0.2, 0.7, -0.6]) } };
  if (i === 15 || i === 16) return { ...P, spine: [-0.14, 0.08, 0], chest: [-0.2, 0.06, 0], headAbs: [-0.92 + 0.1 * m, 0.03 + 0.08 * m, -0.04] };
  if (i === 17) return { ...P, spine: [0, 0.14, 0], chest: [0, 0.12, 0], headAbs: [0.06, -0.38, 0.06], armL: brzuch(L, 0.17, 0.7, 0.09), armR: udo(R, 0.33) };
  if (i === 18) return { ...P, spine: [0, 0.1, 0], headAbs: [0.02, -0.2, 0], armR: { to: [0.36, 1.06, 0.1], pole: [-0.2, -1, 0.5], handM: palm(R, [1, 0.5, 0], [0, -0.6, -1]) }, armL: udo(L, 0.32) };
  return P;
}
// Rower: siodło 0,98 m, oś korby (0; 0,29), ramię 0,17, kierownica (0,42; 0,99). Lewy pedał przy fazie 0 jest z przodu.
function bike(t) {
  const a = TAU * t, foot = (s) => { const k = s < 0 ? 1 : -1, px = 0.17 * C(a) * k, py = 0.29 - 0.17 * S(a) * k, pitch = 0.16 + 0.16 * S(a - 0.5) * k, b = rot(BALL, pitch); return { p: [px - b[0], py + 0.015 - b[1], s * 0.105], pitch, yaw: 0, pole: [1, 0.25, s * 0.06] }; }, w = 0.012 * S(a);
  return { hip: [-0.17, 1.055, w], pelvis: [0, 0.3, 0.03 * S(a)], spine: [0, 0.18, -0.02 * S(a)], chest: [0, 0.14, 0], headAbs: [0, 0.07, 0], footL: foot(-1), footR: foot(1), ...grips(0.356, 1.053, 0.235) };
}
// Rower z obsady (rowery-dane.js) w miarach szkieletu, czyli podzielony przez wzrost właściciela. Tułów pochyla się tyle, żeby ręka sięgnęła kierownicy lekko ugięta.
const ramieDo = (hx, hy, x, y, lean) => Math.hypot(x - hx - 0.49 * S(lean), y - hy - 0.49 * C(lean));
export function wlasny(R) {
  const m = (v) => v / R.skala, hx = m(R.siodlo[0]) + 0.02, hy = m(R.siodlo[1]) + 0.08, x = m(R.chwyt[0]) - 0.064, y = m(R.chwyt[1]) + 0.063, z = m(R.chwyt[2]) - 0.02, oy = m(R.korba[1]), r = m(R.ramie), pz = Math.min(0.125, m(R.pedal)); let lean = 0.1; while (lean < 1.05 && ramieDo(hx, hy, x, y, lean) > 0.505) lean += 0.01; const q = lean * 1.24;
  return (t) => {
    const a = TAU * t, foot = (s) => { const k = s < 0 ? 1 : -1, px = r * C(a) * k, py = oy - r * S(a) * k, pitch = 0.16 + 0.16 * S(a - 0.5) * k, b = rot(BALL, pitch); return { p: [px - b[0], py + 0.015 - b[1], s * pz], pitch, yaw: 0, pole: [1, 0.25, s * 0.06] }; };
    return { hip: [hx, hy, 0.012 * S(a)], pelvis: [0, 0.48 * q, 0.03 * S(a)], spine: [0, 0.3 * q, -0.02 * S(a)], chest: [0, 0.22 * q, 0], headAbs: [0, 0.07, 0], footL: foot(-1), footR: foot(1), ...grips(x, y, z) };
  };
}
const postoj = (f) => (t) => { const P = f(0), a = TAU * t; return { ...P, hip: [0.02, 0.895, 0.055 + 0.006 * S(a)], pelvis: [0, P.pelvis[1] * 0.6, 0.09], spine: [0, P.spine[1], -0.05], chest: [0, P.chest[1], -0.04], headAbs: [0.5 * S(a) + 0.15 * S(3 * a), 0.06, 0], footR: { p: [-0.02, 0.085, 0.27], yaw: -0.25, pole: [1, 0, 0.25] } }; };
const grips = (x, y, z) => Object.fromEntries([['armL', L], ['armR', R]].map(([k, s]) => [k, { to: [x, y, s * z], pole: [-0.35, -0.75, s * 0.75], handM: palm(s, [0.9, -0.42, 0], [-0.4, -0.9, 0]) }]));
function scooter(t) { const a = TAU * t; return { hip: [-0.09, 1.045 + 0.004 * S(3 * a), 0], pelvis: [0.12, 0.05, 0], spine: [-0.05, 0.05, 0], chest: [-0.05, 0.05, 0], headAbs: [0.06 * S(a), 0.03, 0], footL: { p: [0.08, 0.275, -0.02], yaw: 0.12, pole: [1, 0, -0.12] }, footR: { p: [-0.25, 0.275, 0.03], yaw: -0.5, pole: [1, 0, 0.35] }, ...grips(0.311, 1.213, 0.205) }; }
// Fotel auta: biodra na 0,54 m, plecy odchylone. Kierownica: środek (0,39; 0,925) od bioder, promień 0,18.
function carSeat(t) { const a = TAU * t; return { hip: [0, 0.54, 0], pelvis: [0, -0.24, 0], spine: [0, 0.03, 0], chest: [0.04 * S(a), 0.05, 0], head: [0.45 * S(a) * clamp(S(2 * a + 1)) + 0.1 * S(3 * a), 0.12, 0], footL: { p: [0.6, 0.12, -0.12], yaw: 0.1, pole: [0.4, 1, -0.12] }, footR: { p: [0.58, 0.12, 0.12], yaw: -0.1, pole: [0.4, 1, 0.12] }, armL: { to: [0.27, 0.7, -0.1], pole: [-0.7, -0.5, -0.5], handM: palm(L, [0.95, -0.2, 0.15], [0.1, -1, 0]) }, armR: { to: [0.26, 0.7, 0.1], pole: [-0.7, -0.5, 0.5], handM: palm(R, [0.95, -0.2, -0.15], [0.1, -1, 0]) } }; }
const wheelArm = (s, k) => { const f = s * 1.15 + k * 1.1, u = 0.18 * C(f), z = 0.18 * S(f); return { to: [0.39 + 0.42 * u - 0.075, 0.925 + 0.9 * u - 0.01, z], pole: [-0.25, -1, s * 0.6], handM: palm(s, [0.85, 0.45, -s * 0.2], [0.35, -0.2, -s * 0.9]) }; };
const gesture = (t, k, y, s = 1, ph = 0) => { const a = TAU * t, on = clamp(0.5 + 0.8 * S(a * 2 + ph)); return { to: [0.24 + 0.12 * on + 0.03 * S(a * 7), y + 0.14 * on + 0.04 * S(a * 9 + 1), s * (0.17 + 0.1 * on + 0.04 * S(a * 6))], pole: [-0.5, -1, s * 0.5], handM: palm(s, [0.8, 0.25 + 0.3 * S(a * 8), -s * (0.35 - 0.4 * on)], [-0.1, 0.55 * on, -s]) }; };
const hold = (t, a, b) => ramp(a, a + 0.05, t) - ramp(b, b + 0.05, t); // 1 pomiędzy a i b
const mixArm = (A, B, k) => (k < 0.5 ? { ...A, to: A.to.map((v, i) => lerp(v, B.to[i], k)) } : { ...B, to: A.to.map((v, i) => lerp(v, B.to[i], k)) });

// Siadanie (0 = stoi tyłem do ławki, 1 = siedzi): stopy się nie ruszają, tułów pochyla się w przód, biodra cofają o SEAT.
export const SEAT = 0.4;
function sitDown(t) {
  const A = stand(0, { shift: 0.2 }), B = sit(0), k = ease(t), low = ease(clamp(t * 1.15 - 0.15)), bow = S(PI * clamp(t * 1.05)) ** 1.2, v3 = (a, b, q) => [0, 1, 2].map((i) => lerp(a?.[i] ?? 0, b?.[i] ?? 0, q)), foot = (a, b) => ({ p: v3(a.p, [b.p[0] - SEAT, b.p[1], b.p[2]], ramp(0, 0.35, t)), yaw: lerp(a.yaw, b.yaw, k), pole: v3(a.pole, b.pole, k) });
  const hand = (s) => { const b = s < 0 ? B.armL : B.armR, r = ramp(0.05, 0.6, t); return { to: v3([0.05, 0.86, s * 0.23], [b.to[0] - SEAT, b.to[1], b.to[2]], r).map((v, i) => v + (i === 0 ? 0.12 : i === 1 ? 0.06 : 0) * bow), pole: v3([-1, -0.2, s * 0.4], b.pole, r), handM: palm(s, v3([0.25, -1, 0], [0.95, -0.25, -s * 0.1], r), v3([0, 0, -s], [0.1, -1, 0], r)) }; };
  return { hip: [lerp(A.hip[0], -SEAT, ramp(0, 0.85, t)), lerp(A.hip[1], B.hip[1], low), lerp(A.hip[2], B.hip[2], k)], pelvis: v3(A.pelvis, B.pelvis, k).map((v, i) => v + (i === 1 ? 0.42 * bow : 0)), spine: v3(A.spine, B.spine, k).map((v, i) => v + (i === 1 ? 0.16 * bow : 0)), chest: v3(A.chest, B.chest, k).map((v, i) => v + (i === 1 ? 0.1 * bow : 0)), head: v3(A.head, B.head, k).map((v, i) => v - (i === 1 ? 0.3 * bow : 0)), footL: foot(A.footL, B.footL), footR: foot(A.footR, B.footR), armL: hand(L), armR: hand(R) };
}

// ---------- odskok przed deską ----------
// Każdy odskok ma dwie wersje: o LEAP metrów (`pose`) i w miejscu (`low`). Mieszanka obu daje dowolną krótszą drogę, a stopa, która stoi, stoi naprawdę.
// s(t) = jaka część drogi za biodrami; od a do b obie stopy są w powietrzu i wtedy wolno obrócić ciało. Kierunki: F przód, R prawo, B tył, L lewo.
export const LEAP = 0.9;
const push = (t, a, b) => ease(clamp((t - a) / (b - a))), bump = (t, a, b, c, d) => ramp(a, b, t) - ramp(c, d, t);
export const LEAPS = {
  step: { dur: 0.62, lead: [0.05, 0.46], trail: [0.42, 0.88], lift: 0.06, s: (t) => push(t, 0.04, 0.80), a: 1, b: 1 },
  hop: { dur: 0.95, lead: [0.13, 0.42], trail: [0.17, 0.47], lift: 0.13, jump: 0.07, s: (t) => push(t, 0.05, 0.52), a: 0.17, b: 0.42 },
  stum: { dur: 1.3, lead: [0.09, 0.31], trail: [0.12, 0.35], lift: 0.12, jump: 0.05, s: (t) => push(t, 0.03, 0.40), a: 0.12, b: 0.31 },
};
for (const k of ['tow', 'led', 'cart']) LEAPS[k] = LEAPS.step;
// Odmiany: droga stóp jak w `step` albo `hop`, a ciało i ręce z MOVES. Odmiana bez drogi (STAY) dzieje się w miejscu.
for (const [k, base, dur] of [['spin', 'hop', 1.0], ['cover', 'hop', 1.05], ['shield', 'hop', 0.95], ['dash', 'hop', 0.8], ['drop', 'hop', 1.0], ['trip', 'hop', 1.35], ['tiptoe', 'step', 0.8], ['heart', 'step', 1.15], ['pull', 'step', 0.7], ['pulled', 'step', 0.7], ['wall', 'step', 0.85]]) LEAPS[k] = { ...LEAPS[base], dur, rows: 20, move: k };
export const STAY = { flinch: 1.0, squat: 1.3, jump: 0.85, vault: 0.8, suck: 1.1 };
// Ręka ustawiona względem klatki piersiowej (punkt w układzie stojącej postaci, z na zewnątrz), wchodzi z wagą q z opuszczonej.
const reach = (P, s, q, [x, y, z], pole = [-0.5, -0.8, 0.7], hand = [0.15, 0.2]) => { P[s > 0 ? 'armR' : 'armL'] = { to: [lerp(0.04, x, q), lerp(0.885, y, q), s * lerp(0.235, z, q)], pole: [lerp(-1, pole[0], q), lerp(-0.2, pole[1], q), s * lerp(0.4, pole[2], q)], local: true, hand }; };
const both = (P, q, to, pole, hand) => { reach(P, R, q, to, pole, hand); reach(P, L, q, to, pole, hand); };
const bend = (P, d, spine, chest, head) => { P.hip[1] -= d; P.spine[1] += spine; P.chest[1] += chest; P.head[1] += head; };
const heels = (P, p, lift = 0) => { for (const n of ['footL', 'footR']) { const f = P[n], b = rot([-BALL[0], -BALL[1]], p); P[n] = { ...f, p: [f.p[0] + BALL[0] + b[0], Math.max(f.p[1] - 0.085, 0) + b[1] + lift, f.p[2]], pitch: p }; } };
const MOVES = {
  spin(P, t) { const q = bump(t, 0.02, 0.2, 0.5, 0.95); reach(P, R, q, [0.16, 1.36, 0.60], [-0.6, -0.5, 0.6]); reach(P, L, q, [0.02, 1.22, 0.56], [-0.8, -0.4, 0.5]); P.chest[0] += 0.35 * bump(t, 0, 0.15, 0.3, 0.6); P.head[0] += 0.3 * bump(t, 0.05, 0.3, 0.6, 1); },
  cover(P, t) { const q = bump(t, 0, 0.16, 0.66, 1); bend(P, 0.10 * q, 0.22 * q, 0.2 * q, 0.35 * q); both(P, q, [0.05, 1.66, 0.085], [0.75, -0.1, 0.75], [0.5, 0.4]); },
  shield(P, t) { const q = bump(t, 0, 0.18, 0.6, 1); P.spine[1] -= 0.12 * q; P.chest[1] -= 0.06 * q; for (const [n, k] of [['armR', R], ['armL', L]]) P[n] = { to: [P.hip[0] + lerp(0.05, 0.47, q), P.hip[1] + lerp(-0.04, k > 0 ? 0.42 : 0.34, q), P.hip[2] + k * lerp(0.235, 0.19, q)], pole: [-0.3, -0.7, k * 0.8], handM: palm(k, [0.3 * (1 - q) + 0.02, lerp(-1, 1, ease(q)) || 0.01, k * 0.12], [q, 0, -k * (1 - q) - 0.01]) }; },
  dash(P, t) { const q = bump(t, 0, 0.15, 0.6, 1), w = S(TAU * (t * 1.6 + 0.1)); P.spine[1] += 0.14 * q; P.chest[1] += 0.08 * q; P.chest[0] += 0.22 * q * w; for (const [n, k] of [['armR', R], ['armL', L]]) P[n] = { swing: k * w * 0.95 * q, out: 0.1 + 0.1 * q, elbow: 0.24 + 1.3 * q, twist: 0.2, hand: [0.4 * q, 0.2] }; },
  drop(P, t) { const q = bump(t, 0, 0.12, 0.45, 0.95); reach(P, R, q, [0.36, 1.3, 0.42], [-0.5, -0.7, 0.7], [-0.2, 0.2]); reach(P, L, bump(t, 0.1, 0.35, 0.7, 1), [0.17, 1.42, 0.02], [-0.1, -1, 0.6], [0.4, 0.3]); P.head[1] += 0.18 * bump(t, 0.4, 0.6, 0.8, 1); },
  trip(P, t) { const q = bump(t, 0.28, 0.48, 0.6, 0.96), w = S(TAU * 2.4 * t) * bump(t, 0.1, 0.3, 0.6, 0.95); P.pelvis[1] += 0.42 * q; bend(P, 0.13 * q, 0.35 * q, 0.2 * q, -0.45 * q); reach(P, R, bump(t, 0.05, 0.25, 0.75, 1), [0.36, 1.42 + 0.16 * w, 0.40], [-0.5, -0.6, 0.7]); reach(P, L, bump(t, 0.05, 0.25, 0.75, 1), [0.32, 1.38 - 0.16 * w, 0.44], [-0.5, -0.6, 0.7]); },
  tiptoe(P, t) { const q = bump(t, 0, 0.2, 0.75, 1); heels(P, 0.62 * q); P.hip[1] += 0.045 * q; P.spine[1] -= 0.05 * q; both(P, q, [0.13, 1.44, 0.33], [-0.4, -1, 0.5], [-0.5, 0.2]); },
  heart(P, t) { const q = bump(t, 0, 0.3, 0.85, 1.4); bend(P, 0.05 * q, 0.16 * q, 0.1 * q, 0.02); reach(P, R, q, [0.155, 1.265, -0.045], [-0.2, -0.7, 0.9], [0.1, 0.3]); reach(P, L, bump(t, 0, 0.25, 0.6, 1), [0.2, 1.1, 0.42], [-0.7, -0.6, 0.5]); },
  pull(P, t) { const q = bump(t, 0, 0.2, 0.7, 1); P.spine[2] -= 0.12 * q; P.chest[0] -= 0.25 * q; P.head[0] -= 0.4 * q; reach(P, R, q, [0.12, 1.12, 0.44], [-0.6, -0.8, 0.4]); reach(P, L, q, [0.2, 1.24, 0.34], [-0.6, -0.6, 0.6]); },
  pulled(P, t) { const q = bump(t, 0.06, 0.3, 0.7, 1); P.spine[2] -= 0.2 * q; P.chest[0] += 0.3 * q; P.head[2] += 0.18 * q; reach(P, L, q, [0.16, 1.2, 0.46], [-0.5, -0.9, 0.3]); reach(P, R, q, [0.05, 1.15, 0.5], [-0.8, -0.4, 0.5]); },
  wall(P, t, ax, az) { const q = bump(t, 0.25, 0.6, 0.94, 1.5); if (az) { const s = az > 0 ? R : L; P.spine[2] += 0.1 * q * s; reach(P, s, q, [0.08, 1.36, 0.50], [-0.7, -0.6, 0.3], [-1.1, 0]); reach(P, -s, 0.6 * q, [0.16, 1.2, 0.12]); } else if (ax > 0) { P.spine[1] += 0.12 * q; both(P, q, [0.5, 1.4, 0.18], [-0.2, -0.8, 0.8], [-1.1, 0]); } else both(P, q, [-0.17, 1.02, 0.33], [-0.8, 0, 0.7], [0.4, 0]); },
};
// W miejscu: przysiad z rękami na głowie, podskok, przeskok nad samą deską, wciągnięty brzuch na palcach.
function squat(t) { const q = bump(t, 0, 0.2, 0.68, 1), P = stand(0, { shift: 0, width: lerp(0.105, 0.14, q) }); P.hip = [P.hip[0] - 0.13 * q, P.hip[1] - 0.36 * q, 0]; P.pelvis = [0, 0.36 * q, 0]; P.spine = [0, 0.02 + 0.3 * q, 0]; P.chest = [0, 0.16 * q, 0]; P.head = [0, 0.04 + 0.2 * q, 0]; both(P, q, [0.05, 1.66, 0.085], [0.75, -0.1, 0.75], [0.5, 0.4]); return P; }
const jumping = (h, tuck, up) => (t) => { const P = stand(0, { shift: 0 }), u = clamp((t - 0.24) / 0.42), a = 4 * u * (1 - u), dip = bump(t, 0, 0.14, 0.16, 0.27) + bump(t, 0.62, 0.74, 0.76, 1), k = ease(clamp(a * 1.5)); P.hip = [P.hip[0] - 0.03 * dip, P.hip[1] - 0.12 * dip + h * a, 0]; for (const n of ['footL', 'footR']) P[n] = { ...P[n], p: [P[n].p[0] + 0.06 * k, P[n].p[1] + h * a + tuck * k, P[n].p[2]], pitch: 0.4 * a }; P.pelvis = [0, 0.12 * dip + 0.15 * k * (tuck > 0.15), 0]; P.spine = [0, 0.02 + 0.12 * dip + 0.1 * k, 0]; P.head = [0, 0.05 + 0.2 * k * (tuck > 0.15), 0]; both(P, bump(t, 0.12, 0.36, 0.55, 0.95), up, [-0.4, -0.7, 0.7]); return P; };
function suck(t) { const q = bump(t, 0, 0.2, 0.72, 1), P = stand(0, { shift: 0, width: lerp(0.105, 0.06, q) }); heels(P, 0.55 * q); P.hip = [P.hip[0] - 0.035 * q, P.hip[1] + 0.04 * q, 0]; P.pelvis = [0, -0.1 * q, 0]; P.spine = [0, 0.02 + 0.1 * q, 0]; P.chest = [0, -0.1 * q, 0]; P.head = [0, 0.05 + 0.24 * q, 0]; both(P, q, [0.1, 1.64, 0.27], [-0.1, -0.6, 1], [-0.2, 0.2]); return P; }
function leap(kind, ax, az) {
  const K = LEAPS[kind], first = az > 0 || ax > 0 ? 'footR' : 'footL', make = (D) => (t) => {
    const P = stand(0, { shift: 0 }), hop = K.jump ? 1 : 0, s = K.s(t), sway = kind === 'stum' ? S(TAU * 1.5 * clamp((t - 0.32) / 0.68)) * (1 - ramp(0.4, 1, t)) : 0, over = 0.05 * hop * bump(t, 0.4, 0.55, 0.62, 0.95) + 0.05 * sway;
    for (const n of ['footR', 'footL']) { const [a, b] = n === first ? K.lead : K.trail, u = clamp((t - a) / (b - a)), k = ease(u), f = P[n]; P[n] = { ...f, p: [f.p[0] + ax * D * k, f.p[1] + K.lift * S(PI * u) ** 0.8, f.p[2] + az * D * k], pitch: 0.35 * hop * S(PI * u) }; }
    const hx = P.hip[0] + ax * (D * s + over), hz = P.hip[2] + az * (D * s + over); let y = P.hip[1] + (K.jump ?? 0) * S(PI * clamp((t - 0.12) / 0.36)) - hop * (0.05 * bump(t, 0, 0.09, 0.1, 0.2) + 0.09 * bump(t, 0.4, 0.52, 0.56, 0.9)) - 0.02 * (1 - hop) * bump(t, 0, 0.3, 0.5, 1);
    for (const [n, k] of [['footR', R], ['footL', L]]) { const f = P[n].p, h = Math.hypot(f[0] - hx, f[2] - hz - k * 0.088); y = Math.min(y, f[1] + Math.sqrt(Math.max(0.2, 0.822 ** 2 - h * h))); }
    const lean = -0.10 * bump(t, 0, 0.12, 0.16, 0.42) + (hop ? 0.20 : 0.05) * bump(t, 0.3, 0.5, 0.55, 0.95) + 0.2 * sway, up = hop ? bump(t, 0.04, 0.26, kind === 'stum' ? 0.75 : 0.5, 0.98) : 0;
    P.hip = [hx, y, hz]; P.pelvis = [0, 0.05 * hop + 0.4 * lean * ax, 0.4 * lean * az]; P.spine = [0.15 * sway, 0.04 + 0.4 * lean * ax + 0.08 * hop * bump(t, 0, 0.1, 0.15, 0.3), 0.5 * lean * az]; P.chest = [0.2 * sway, 0.3 * lean * ax, 0.35 * lean * az]; P.head = [0, 0.04 + 0.08 * hop * bump(t, 0, 0.1, 0.4, 0.8), -0.5 * lean * az];
    if (kind === 'cart') Object.assign(P, Object.fromEntries([['armL', L], ['armR', R]].map(([k, z]) => [k, { to: [hx + 0.4, 1.0, hz + z * 0.17], pole: [-0.5, -1, z * 0.4], handM: palm(z, [0.5, -0.35, -z * 0.7], [0.2, -1, 0]) }])));
    else for (const [n, k] of [['armR', R], ['armL', L]]) {
      const w = clamp(up * (kind === 'stum' ? 0.72 + 0.5 * k * sway : k * (az || 1) > 0 ? 1 : 0.8)), q = hop ? w : 0.25 * bump(t, 0.05, 0.4, 0.5, 1);
      P[n] = { to: [hx + lerp(0.05, 0.20, q), y + lerp(-0.045, 0.70, q), hz + k * lerp(0.235, 0.40, S(PI * Math.min(q, 0.75) * 0.66))], pole: [lerp(-1, -0.35, q), lerp(-0.2, -0.8, q), k * lerp(0.4, 1, q)], handM: palm(k, [0.25 * (1 - q) + 0.12, lerp(-1, 1, ease(clamp(q * 1.6 - 0.2))) || 0.01, k * 0.35], [q, 0, -k * (1 - 0.8 * q)]) };
    }
    if (kind === 'tow') P.armR = { ...TOW, to: [hx + TOW.to[0], TOW.to[1], hz + TOW.to[2]] }; if (kind === 'led') P.armR = { to: [hx + 0.24, 1.0, hz + 0.26], pole: [-0.7, -1, 0.3], handM: palm(R, [0.9, -0.35, 0.1], [0, -0.2, -1]) };
    MOVES[K.move]?.(P, t, ax, az);
    return P;
  };
  return { dur: K.dur, n: hopRows(kind), pose: make(LEAP), low: make(0), once: true };
}
const hopRows = (k) => (LEAPS[k].rows ? LEAPS[k].rows : LEAPS[k].jump ? 33 : 24);
const guard = (P, q, x, y) => { for (const [n, k] of [['armR', R], ['armL', L]]) P[n] = { to: [lerp(x - 0.12, x + 0.10, q), lerp(y - 0.5, y, q), k * lerp(0.235, 0.10, q)], pole: [-0.4, -1, k * 0.6], handM: palm(k, [0.2 * (1 - q) + 0.1, lerp(-1, 1, ease(q)) || 0.01, -k * 0.15 * q], [q, 0, -k * (1 - q) - 0.01]) }; return P; };
// Skulenie w miejscu (stojąc) i odchylenie z podkurczeniem nóg (siedząc).
function flinch(t) { const q = bump(t, 0, 0.2, 0.55, 1), P = stand(0, { shift: 0 }); P.hip = [P.hip[0] - 0.05 * q, P.hip[1] - 0.10 * q, P.hip[2]]; P.pelvis = [0, 0.1 * q, 0]; P.spine = [0.18 * q, 0.02 + 0.22 * q, 0]; P.chest = [0.15 * q, 0.16 * q, 0]; P.head = [0.1 * q, 0.04 + 0.22 * q, 0]; return guard(P, q, 0.24, 1.40); }
function sitFlinch(t) { const q = bump(t, 0, 0.18, 0.55, 1), P = sit(0); P.pelvis = [0, -0.1 - 0.12 * q, 0]; P.spine = [0, P.spine[1] - 0.06 * q, 0]; P.head = [0, 0.05 + 0.1 * q, 0]; for (const n of ['footL', 'footR']) P[n] = { ...P[n], p: [P[n].p[0] - 0.12 * q, 0.085 + (n === 'footL' ? 0.17 : 0.13) * q, P[n].p[2]] }; const A = P.armL, B = P.armR; if (q > 0.02) for (const [n, k, Z] of [['armL', L, A], ['armR', R, B]]) P[n] = { to: Z.to.map((v, i) => lerp(v, [0.3, 1.0, k * 0.13][i], q)), pole: [-0.5, -0.8, k * 0.6], handM: palm(k, [lerp(0.95, 0.15, q), lerp(-0.25, 1, q), 0], [lerp(0.1, 1, q), lerp(-1, 0.1, q), 0]) }; return P; }
const DIRS = { F: [1, 0], R: [0, 1], B: [-1, 0], L: [0, -1] };

const loop = (dur, n, pose) => ({ dur, n, pose });
export const DEFS = {
  // chód
  walkM: walk({}), walkW: walk({ stride: 1.3, sway: 1.55, width: 0.03, swing: 0.3, elbow: 0.22, lean: 0.03 }), brisk: walk({ stride: 1.56, swing: 0.44, lean: 0.09, elbow: 0.5 }),
  stroll: walk({ stride: 1.16, swing: 0.2, lean: 0.015, width: 0.07, elbow: 0.18 }), old: walk({ stride: 0.94, swing: 0.16, stoop: 1, width: 0.08, lift: 0.045, toe: 0.16, elbow: 0.4, head: [0, 0.12, 0] }),
  kid: walk({ stride: 1.3, swing: 0.5, sway: 0.7, lift: 0.1, elbow: 0.5, bounce: 1.2 }),
  // style chodu (chody.js)
  rush: walk({ stride: 1.64, swing: 0.5, lean: 0.13, elbow: 0.85, toe: 0.38, lift: 0.085, width: 0.045, head: [0, 0.0, 0] }),
  tired: walk({ stride: 1.12, swing: 0.13, sway: 1.35, stoop: 0.55, lift: 0.05, toe: 0.2, elbow: 0.12, width: 0.07, bounce: 0.8, head: [0, 0.2, 0.02] }),
  loose: walk({ stride: 1.38, swing: 0.44, sway: 1.5, width: 0.08, elbow: 0.1, bounce: 1.35, lean: 0.0, head: [0, -0.03, 0], over: (P, u, c, s) => ({ headAbs: [0.02 * c, -0.02 + 0.03 * C(2 * TAU * u), 0.035 * s] }) }),
  wide: walk({ stride: 1.34, swing: 0.28, sway: 0.7, width: 0.1, elbow: 0.42, lean: 0.02, over: (P) => ({ armR: { ...P.armR, out: 0.27, twist: 0.32 }, armL: { ...P.armL, out: 0.27, twist: 0.32 } }) }),
  prim: walk({ stride: 1.08, swing: 0.12, sway: 0.6, width: 0.035, elbow: 0.2, lean: 0.0, lift: 0.055, toe: 0.24, bounce: 0.7, head: [0, -0.03, 0] }),
  heels: walk({ stride: 1.1, swing: 0.27, sway: 2.0, width: 0.008, elbow: 0.3, lean: -0.01, lift: 0.06, toe: 0.2, bounce: 0.8, head: [0, -0.03, 0] }),
  pocketOne: walk({ stride: 1.3, swing: 0.3, sway: 1.1, elbow: 0.2, over: () => ({ armL: pocket(L) }) }),
  straps: walk({ stride: 1.28, swing: 0.2, lean: 0.075, over: (P, u) => ({ armR: strap(R, u), armL: strap(L, u) }) }),
  tourist: walk({ stride: 1.14, swing: 0.2, lean: 0.0, width: 0.065, elbow: 0.2, head: [0, -0.10, 0], over: (P, u) => ({ armR: strap(R, u) }) }),
  oldBack: walk({ stride: 0.96, swing: 0.1, stoop: 0.8, width: 0.075, lift: 0.045, toe: 0.16, head: [0, 0.06, 0], over: () => behind() }),
  stiff: walk({ stride: 0.86, swing: 0.13, sway: 1.7, stoop: 0.35, width: 0.095, lift: 0.035, toe: 0.1, elbow: 0.3, bounce: 0.6, head: [0, 0.05, 0] }),
  walkPhone: walk({ stride: 1.18, swing: 0.24, head: [0.04, 0.46, 0], over: (P, u) => ({ armR: phoneR(1.17 + 0.006 * C(2 * TAU * u)) }) }),
  walkCall: walk({ stride: 1.25, swing: 0.28, head: [0.1, 0.03, 0.08], over: () => ({ armR: ear }) }),
  walkPocket: walk({ stride: 1.3, swing: 0.2, sway: 1.2, over: () => ({ armL: pocket(L), armR: pocket(R) }) }),
  walkBag: walk({ stride: 1.32, swing: 0.3, sway: 1.45, width: 0.035, over: () => ({ armR: { ...strapR, local: true, handM: null, hand: [0.2, 0.6] } }) }),
  walkCup: walk({ stride: 1.24, swing: 0.24, over: (P, u) => ({ armR: cupR(1.13 + 0.006 * C(2 * TAU * u)) }) }),
  push: walk({ stride: 1.2, lean: 0.12, sway: 0.8, over: (P) => Object.fromEntries([['armL', L], ['armR', R]].map(([k, s]) => [k, { to: [0.4, 1.0, s * 0.17], pole: [-0.5, -1, s * 0.4], handM: palm(s, [0.5, -0.35, -s * 0.7], [0.2, -1, 0]) }])) }),
  leash: walk({ stride: 1.24, swing: 0.24, over: () => ({ armR: { to: [0.24, 1.0, 0.26], pole: [-0.7, -1, 0.3], handM: palm(R, [0.9, -0.35, 0.1], [0, -0.2, -1]) } }) }),
  pushStand: loop(9, 40, (t) => ({ ...stand(t, { weight: 0.35, shift: 0.3 }), ...Object.fromEntries([['armL', L], ['armR', R]].map(([k, z]) => [k, { to: [0.4, 1.0, z * 0.17], pole: [-0.5, -1, z * 0.4], handM: palm(z, [0.5, -0.35, -z * 0.7], [0.2, -1, 0]) }])) })), // stoi z wózkiem, dłonie na rączce
  leashStand: loop(10, 48, (t) => { const P = stand(t, { weight: 0.4, shift: 0.5 }); return { ...P, armR: { to: [0.24, 1.0, 0.26], pole: [-0.7, -1, 0.3], handM: palm(R, [0.9, -0.35, 0.1], [0, -0.2, -1]) } }; }), // stoi ze smyczą w ręce; dłoń tam, gdzie HAND w dogs.js
  hands: walk({ stride: 1.24, swing: 0.2, sway: 1.1, over: (P, u, c) => ({ armR: { swing: 0.06 - 0.12 * c, out: 0.24, elbow: 0.16, twist: -0.1, hand: [0.05, 0] } }) }), // para za ręce: prawa ręka do partnera
  walkTalk: walk({ stride: 1.28, swing: 0.24, over: (P, u, c, s) => ({ headAbs: [0.3, 0.04 + 0.03 * s, 0.03], armR: { to: [0.27 + 0.03 * s, 1.1 + 0.05 * c, 0.19 + 0.05 * s], pole: [-0.5, -1, 0.5], handM: palm(R, [0.8, 0.3, -0.3 - 0.2 * c], [-0.1, 0.75, -0.7]) } }) }), // opowiada i gestykuluje
  walkSack: walk({ stride: 1.3, swing: 0.3, over: (P, u, c) => ({ armL: { swing: 0.02 - 0.1 * c, out: 0.13, elbow: 0.1, twist: 0.1, hand: [0.02, 0.1] } }) }),
  trolley: walk({ stride: 1.3, swing: 0.3, sway: 0.35, over: () => ({ armR: TOW }) }), // walizka w rzeczy-siatka.js jest ustawiona pod tę dłoń
  handsL: walk({ stride: 1.24, swing: 0.2, sway: 1.1, over: (P, u, c) => ({ armL: { swing: 0.06 - 0.12 * c, out: 0.24, elbow: 0.16, twist: -0.1, hand: [0.05, 0] } }) }),
  // postoje
  idle: loop(9, 48, (t) => stand(t)),
  wait: loop(11, 48, (t) => ({ ...stand(t, { weight: 0.5, shift: 0.4 }), head: [0.75 * S(TAU * t) * ramp(0, 0.2, t), 0.04, 0], armL: pocket(L) })),
  crossed: loop(10, 48, (t) => { const P = stand(t, { weight: -0.5, shift: 0.45 }); return { ...P, armL: { to: [0.185, 1.165, 0.075], pole: [-0.35, -1, -0.75], local: true, handM: palm(L, [-0.45, 0.12, 1], [-1, 0, -0.35]) }, armR: { to: [0.215, 1.185, -0.05], pole: [-0.35, -1, 0.75], local: true, handM: palm(R, [-0.45, 0.35, -1], [-1, 0, 0.35]) } }; }),
  window: loop(12, 48, (t) => { const P = stand(t, { weight: 0.35, shift: 0.6 }); return { ...P, head: [0.35 * S(TAU * t) + 0.1 * S(TAU * 3 * t), 0.16 + 0.08 * S(TAU * 2 * t), 0.03], armL: { to: [-0.15, 0.93, 0.03], pole: [-0.8, -0.2, -1], hand: [0.1, 0.5] }, armR: { to: [-0.165, 0.905, -0.02], pole: [-0.8, -0.2, 1], hand: [0.1, 0.5] } }; }), // ogląda witrynę z rękami z tyłu
  hip: loop(10, 48, (t) => { const P = stand(t, { weight: -0.7, shift: 0.3 }); return { ...P, armL: { to: [0.0, 1.0, -0.19], pole: [-0.35, -0.1, -1], handM: palm(L, [0.7, -0.45, 0.5], [0, 0.1, 1]) } }; }),
  tow: loop(10, 40, (t) => ({ ...stand(t, { weight: -0.3, shift: 0.3 }), armR: TOW })),
  phone: loop(8, 40, (t) => { const P = stand(t, { weight: 0.7, shift: 0.25 }); return { ...P, head: [0.05 * S(TAU * t), 0.42 + 0.04 * S(TAU * 2 * t), 0.03], spine: [0, 0.05, 0.04], armR: phoneR(1.22, 0.29), armL: hold(t, 0.5, 0.8) > 0.5 ? P.armL : P.armL }; }),
  call: loop(9, 48, (t) => ({ ...stand(t, { shift: 1 }), armR: ear, head: [0.2 * S(TAU * t), 0.02, 0.06], armL: gesture(t, 0, 1.0, L, 1) })),
  photo: loop(7, 40, (t) => { const P = stand(t, { shift: 0.3 }), y = 1.5 + 0.02 * S(TAU * t); return { ...P, spine: [0, -0.06, 0], chest: [0, -0.05, 0], head: [0, -0.03, 0], armR: { to: [0.4, y, 0.075], pole: [-0.1, -1, 0.55], handM: palm(R, [0.25, 0.9, -0.35], [-1, 0.2, -0.1]) }, armL: { to: [0.39, y - 0.01, -0.075], pole: [-0.1, -1, -0.55], handM: palm(L, [0.3, 0.85, 0.42], [-1, 0.2, 0.15]) } }; }),
  talk: loop(7, 64, (t) => { const P = stand(t, { shift: 0.8 }); return { ...P, head: [0.14 * S(TAU * t), 0.03 + 0.06 * S(TAU * 6 * t) * clamp(S(TAU * 2 * t)), 0.05 * S(TAU * 2 * t)], armR: gesture(t, 0, 1.03, R), armL: gesture(t, 0, 1.0, L, 2.4) }; }),
  shout: loop(5, 66, (t) => { const P = stand(t, { shift: 0.5, width: 0.125 }), a = TAU * t, q = clamp(S(a * 5)) ** 1.6, w = 0.5 + 0.5 * S(a), r = clamp(S(a * 5 + PI)) ** 1.6 * (1 - w); return { ...P, hip: [P.hip[0] + 0.02 + 0.02 * q, P.hip[1] - 0.012, P.hip[2]], spine: [0.07 * S(a), 0.08 + 0.05 * q, 0.03 * S(a)], chest: [0.12 * S(a), 0.05 + 0.04 * q, 0], head: [-0.1 * S(a), -0.06 - 0.09 * q, 0.05 * S(a * 2)], armR: { to: [0.38 + 0.13 * q, 1.2 + 0.24 * w + 0.05 * q, 0.2], pole: [-0.3, -1, 0.75], handM: palm(R, [0.95, 0.55 - 0.65 * q, -0.05], [0.1, -0.2, -1]) }, armL: { to: [0.22 + 0.12 * r, 1.0 + 0.17 * r, -0.24 - 0.05 * r], pole: [-0.6, -0.7, -0.8], handM: palm(L, [0.85, 0.1 + 0.4 * r, -0.2], [0, 0.9 * r, 1]) } }; }), // krzyczy: wygraża ręką i wychyla się do przodu
  shame: loop(8, 64, (t) => { const P = stand(t, { shift: 0.7, weight: 0.3 }), a = TAU * t, r = S(a * 9) * clamp(S(a * 2)); return { ...P, spine: [0.05 * S(a), 0.09, 0.03], chest: [0.04 * S(a), 0.11, 0], head: [-0.12 + 0.12 * S(a), 0.22 + 0.05 * S(a * 2), 0.09], armR: { to: [0.165, 1.435 + 0.01 * r, 0.075 + 0.006 * r], pole: [-0.2, -1, 0.5], handM: palm(R, [-0.1, 0.95, -0.3], [-1, 0, -0.2]) }, armL: pocket(L) }; }), // zawstydzony: zasłania dłonią usta i patrzy w ziemię
  laugh: loop(4, 60, (t) => { const P = stand(t, { shift: 0.4 }), a = TAU * t, k = 0.5 - 0.5 * C(a), h = S(a * 14) * k; return { ...P, spine: [0, 0.05 + 0.20 * S(a) * k + 0.016 * h, 0], chest: [0.05 * S(a), 0.05 + 0.13 * S(a) * k + 0.024 * h, 0], head: [0.1 * S(a), -0.04 - 0.22 * S(a - 0.5) * k + 0.03 * h, 0.05 * S(a)], armL: { to: [0.185, 1.09 + 0.006 * h, -0.02], pole: [-0.3, -0.5, -1], handM: palm(L, [0.25, 0.1, 0.95], [-1, 0, 0.1]) }, armR: { ...P.armR, elbow: 0.45 + 0.1 * k + 0.02 * h, swing: 0.08 } }; }), // śmieje się, ręka na brzuchu
  listen: loop(9, 48, (t) => { const P = stand(t, { weight: 0.75, shift: 0.2 }), n = clamp(S(TAU * t)) * S(TAU * 8 * t); return { ...P, head: [0.06 * S(TAU * t), 0.05 + 0.06 * n, 0.08], armR: { to: [0.0, 1.03, 0.2], pole: [-0.4, -0.1, 1], handM: palm(R, [0.75, -0.35, -0.55], [0, 0.1, -1]) } }; }),
  drink: loop(12, 64, (t) => { const P = stand(t, { shift: 0.6 }), k = hold(t, 0.35, 0.5); return { ...P, head: [0.2 * S(TAU * t) * (1 - k), 0.05 - 0.14 * k, 0], armR: { to: [lerp(0.27, 0.185, k), lerp(1.12, 1.45, k), lerp(0.13, 0.05, k)], pole: [-0.2, -1, 0.45], handM: palm(R, [0.75, 0.15 + 0.3 * k, -0.6], [-0.55, 0, -0.8]) } }; }),
  eat: loop(9, 72, (t) => { const P = stand(t, { shift: 0.6 }), k = hold(t, 0.08, 0.2) + hold(t, 0.52, 0.64), chew = 1 - k; return { ...P, head: [0.16 * S(TAU * t) * chew, 0.10 - 0.02 * k + 0.012 * S(TAU * 11 * t) * chew, 0], armR: { to: [lerp(0.27, 0.20, k), lerp(1.17, 1.385, k), lerp(0.10, 0.045, k)], pole: [-0.2, -1, 0.45], handM: palm(R, [0.75, 0.15 + 0.2 * k, -0.6], [-0.55, 0, -0.8]) } }; }), // kęs, potem żucie
  bag: loop(10, 48, (t) => ({ ...stand(t, { weight: -0.6, shift: 0.3 }), armR: { ...strapR, local: true, handM: null, hand: [0.2, 0.6] } })),
  guitar: loop(2.4, 32, (t) => { const P = stand(t, { shift: 0.8 }), k = S(TAU * 4 * t); return { ...P, spine: [-0.12, 0.05, 0], head: [-0.3 + 0.1 * S(TAU * t), 0.22 + 0.07 * S(TAU * 2 * t), 0.06], armR: { to: [0.2, 1.06 + 0.05 * k, 0.05], pole: [-0.2, -0.3, 1], handM: palm(R, [0.25, -0.55, -0.8], [-1, 0, -0.2]) }, armL: { to: [0.22 + 0.01 * S(TAU * t), 1.19, -0.43 + 0.05 * S(TAU * t)], pole: [-0.1, -1, -0.45], handM: palm(L, [0.45, 0.85, 0.15], [-0.75, 0.3, 0.6]) } }; }),
  clap: loop(1.1, 24, (t) => { const P = stand(t, { shift: 0.3 }), g = 0.02 + 0.09 * (0.5 + 0.5 * C(TAU * 2 * t)); return { ...P, head: [0, 0.02, 0], ...Object.fromEntries([['armL', L], ['armR', R]].map(([k, s]) => [k, { to: [0.27, 1.17, s * (g + 0.02)], pole: [-0.4, -1, s * 0.7], handM: palm(s, [0.75, 0.65, -s * 0.12], [0, 0, -s]) }])) }; }),
  board: loop(9, 48, (t) => { const P = stand(t, { weight: 0.55, shift: 0.3 }); return { ...P, footL: { p: [0.17, 0.185, -0.12], yaw: 0.1, pitch: 0, pole: [1, 0.2, -0.2] }, armL: pocket(L) }; }), // stopa na desce
  barista: loop(8, 48, (t) => { const P = stand(t, { shift: 1 }); return { ...P, head: [0.3 * S(TAU * t), 0.15, 0], armR: { to: [0.38, 1.05 + 0.03 * S(TAU * 5 * t), 0.14 + 0.1 * S(TAU * 2 * t)], pole: [-0.4, -1, 0.4], handM: palm(R, [0.9, -0.2, -0.3], [0, -0.7, -0.7]) }, armL: { to: [0.38, 1.05, -0.16 + 0.1 * S(TAU * t)], pole: [-0.4, -1, -0.4], handM: palm(L, [0.9, -0.2, 0.3], [0, -0.7, 0.7]) } }; }),
  // rower (klatka = położenie korby), hulajnoga i postój z nogą na ziemi; wymiary z models.js
  ride: loop(1, 16, (t) => bike(t)),
  ...Object.fromEntries(ROWERY.flatMap((R) => { const f = wlasny(R); return [[`ride${R.id}`, loop(1, 16, f)], [`stop${R.id}`, loop(9, 6, postoj(f))]]; })), // rowery właścicieli
  rideStop: loop(9, 24, (t) => { const P = bike(0), a = TAU * t; return { ...P, hip: [0.02, 0.895, 0.055 + 0.006 * S(a)], pelvis: [0, 0.14, 0.09], spine: [0, 0.16, -0.05], chest: [0, 0.14, -0.04], headAbs: [0.5 * S(a) + 0.15 * S(3 * a), 0.06, 0], footR: { p: [-0.02, 0.085, 0.27], yaw: -0.25, pole: [1, 0, 0.25] } }; }),
  scoot: loop(3, 24, (t) => scooter(t)),
  scootStop: loop(9, 24, (t) => { const a = TAU * t, P = scooter(t); return { ...P, hip: [-0.06, 0.915, 0.07], pelvis: [0, 0.04, 0.05], headAbs: [0.5 * S(a) + 0.15 * S(3 * a), 0.05, 0], footR: { p: [-0.12, 0.085, 0.23], yaw: -0.25, pole: [1, 0, 0.25] } }; }),
  // w pojeździe: kierowca (klatka = skręt kierownicy, 0,5 to na wprost), pasażerowie auta, stojący w autobusie i tramwaju
  drive: loop(1, 24, (t) => { const P = carSeat(0), k = (t - 0.5) / 0.45; return { ...P, head: [-0.16 * k, 0.12, 0], armL: wheelArm(L, k), armR: wheelArm(R, k), footL: { p: [0.6, 0.12, -0.13], yaw: 0.05, pitch: -0.5, pole: [0.4, 1, -0.1] }, footR: { p: [0.66, 0.14, 0.07], yaw: -0.05, pitch: -0.6, pole: [0.4, 1, 0.1] } }; }),
  carSit: loop(13, 40, (t) => carSeat(t)),
  carPhone: loop(9, 32, (t) => ({ ...carSeat(t), head: [0.05 * S(TAU * t), 0.5, 0], armR: { to: [0.3, 0.84, 0.05], pole: [-0.3, -1, 0.5], handM: palm(R, [0.55, 0.62, -0.45], [-0.72, 0.6, 0.1]) } })),
  pole: loop(10, 28, (t) => { const P = stand(t, { weight: 0.3, shift: 0.5, width: 0.13 }); return { ...P, armR: { to: [0.27, 1.32, 0.13], pole: [-0.2, -1, 0.6], handM: palm(R, [0.35, 0.35, -0.85], [0.6, 0, 0.3]) } }; }),
  strap: loop(11, 28, (t) => { const P = stand(t, { weight: -0.3, shift: 0.6, width: 0.13 }); return { ...P, armR: { to: [0.13, 1.83, 0.2], pole: [0.5, -0.4, 0.8], handM: palm(R, [0.15, 1, 0], [1, 0, 0]) } }; }),
  // przed deską i po niej
  ...Object.fromEntries(Object.keys(LEAPS).flatMap((k) => Object.entries(DIRS).map(([d, [x, z]]) => [k + d, leap(k, x, z)]))),
  squat: { ...loop(STAY.squat, 28, squat), once: true }, suck: { ...loop(STAY.suck, 22, suck), once: true }, jump: { ...loop(STAY.jump, 26, jumping(0.17, 0.06, [0.1, 1.5, 0.42])), once: true }, vault: { ...loop(STAY.vault, 26, jumping(0.3, 0.2, [0.12, 1.4, 0.56])), once: true },
  flinch: { ...loop(1.0, 28, flinch), once: true }, sitFlinch: { ...loop(1.2, 32, sitFlinch), once: true },
  fist: loop(1.6, 40, (t) => { const P = stand(0, { shift: 0 }), q = S(TAU * 3 * t); return { ...P, spine: [-0.08, 0.06, 0], head: [0, -0.02, 0.03 * q], armR: { to: [0.27 + 0.03 * q, 1.52 + 0.05 * q, 0.24], pole: [-0.2, -1, 0.5], handM: palm(R, [0.3 + 0.15 * q, 1, 0], [0.2, 0, -1]) } }; }), // wygraża za deską
  // potrącony po wstaniu: rozkłada ręce, łapie się za głowę i macha w dół; druga: dźga palcem w stronę gracza. Początki nazw dają układ palców z palce.js.
  mowaReceZly: loop(4.2, 58, wsciekly([
    [0, { r: [0.24, 1.04, 0.27], f: [1, 0.3, 0.2], n: [0, 0.8, -0.6], sp: 0.05, ch: 0.03 }], [0.1, { r: [0.3, 1.38, 0.5], f: [0.5, 0.5, 0.8], n: [0.3, 1, -0.2], sp: 0, ch: -0.05, hd: -0.08 }], [0.2, { r: [0.4, 1.14, 0.4], f: [0.9, 0.2, 0.5], n: [0, 1, -0.2], sp: 0.08, ch: 0.08, hd: 0.02 }],
    [0.3, { r: [0.32, 1.43, 0.5], f: [0.5, 0.6, 0.8], n: [0.3, 1, -0.2], sp: 0, ch: -0.04, hd: -0.1, tw: 0.12 }], [0.42, { r: [0.11, 1.6, 0.12], f: [-0.5, 0.75, -0.4], n: [-0.6, -0.2, -0.8], sp: 0.03, ch: 0.02, hd: 0.08 }], [0.54, { r: [0.1, 1.62, 0.115], f: [-0.5, 0.75, -0.4], n: [-0.6, -0.2, -0.8], sp: 0.06, ch: 0.05, hd: 0.14 }],
    [0.66, { r: [0.46, 0.98, 0.32], f: [0.9, -0.4, 0.2], n: [0.2, 0.7, -0.7], sp: 0.12, ch: 0.12, hd: -0.12 }], [0.78, { r: [0.42, 1.2, 0.36], f: [0.9, 0.3, 0.3], n: [0, 1, -0.3], sp: 0.08, ch: 0.06, hd: -0.06, tw: -0.1 }], [0.88, { r: [0.44, 1.02, 0.3], f: [0.9, -0.2, 0.2], n: [0, 0.8, -0.6], sp: 0.1, ch: 0.09, hd: -0.08 }]])),
  mowaPalecZly: loop(3.4, 50, (t) => { const P = stand(0, { shift: 0, width: 0.13 }), j = clamp(S(TAU * 5 * t)) ** 1.5, w = 0.5 + 0.5 * S(TAU * t); return { ...P, hip: [P.hip[0] + 0.03 + 0.015 * j, P.hip[1] - 0.012, P.hip[2]], spine: [0.1, 0.07 + 0.03 * j, 0], chest: [0.12 + 0.06 * w, 0.06 + 0.04 * j, 0], head: [-0.16, -0.1 - 0.05 * j, 0.03 * S(TAU * 2 * t)], armR: { to: [0.52 + 0.12 * j, 1.26 + 0.1 * w + 0.03 * j, 0.16 + 0.05 * w], pole: [-0.3, -1, 0.7], handM: palm(R, [1, 0.12 - 0.1 * j, -0.08], [0, -0.55, -0.85]) }, armL: { to: [0.16 + 0.1 * w, 1.0 + 0.05 * w, -0.33], pole: [-0.6, -0.7, -0.8], handM: palm(L, [0.9, 0.2, -0.3], [0, 0.9, 0.4]) } }; }),
  // reakcje po odskoku
  temple: loop(1.8, 30, (t) => { const P = stand(0, { shift: 0 }), a = TAU * 3 * t; return { ...P, head: [0, 0.0, 0.1], armR: { to: [0.115 + 0.008 * C(a), 1.6 + 0.012 * S(a), 0.13], pole: [0.1, -1, 0.8], local: true, handM: palm(R, [-0.15, 0.55, -0.85], [-0.2, -0.8, -0.5]) } }; }), // palec w skroń
  shoo: loop(1.5, 36, (t) => { const P = stand(0, { shift: 0 }), q = 0.5 - 0.5 * C(TAU * 2 * t); return { ...P, spine: [0.05, -0.02, 0], head: [0.14, -0.05, 0.05], armR: { to: [0.2 + 0.2 * q, 1.46 - 0.22 * q, 0.3 + 0.08 * q], pole: [-0.3, -1, 0.6], handM: palm(R, [0.6, 0.8 - 1.4 * q, 0.1], [0.75, -0.3 - 0.3 * q, -0.5]) } }; }), // machnięcie ręką
  shrug: loop(1.9, 36, (t) => { const P = stand(0, { shift: 0 }), q = 0.75 + 0.25 * S(TAU * 2 * t); return { ...P, spine: [0, -0.03, 0], head: [0.1 * S(TAU * t), -0.04, 0.05], ...Object.fromEntries([['armL', L], ['armR', R]].map(([k, s]) => [k, { to: [0.27, 1.13 + 0.05 * q, s * (0.3 + 0.13 * q)], pole: [-0.6, -1, s * 0.25], up: 0.02 * q, handM: palm(s, [0.7, 0.15, s * 0.6], [0.15, 1, -s * 0.1]) }])) }; }), // rozłożone ręce
  phew: loop(3, 32, (t) => { const P = stand(0, { shift: 0 }), b = S(TAU * 2 * t); return { ...P, spine: [0, 0.07 + 0.04 * b, 0], chest: [0, 0.05 - 0.03 * b, 0], head: [0.05 * S(TAU * t), 0.12, 0], armR: { to: [0.155, 1.26, -0.045], pole: [-0.2, -0.7, 0.9], local: true, hand: [0.1, 0.3] } }; }), // ręka na sercu, głębokie oddechy
  gape: loop(2.6, 36, (t) => { const P = stand(0, { shift: 0 }); return { ...P, spine: [0, -0.02, 0], head: [0.1 * S(TAU * t), -0.03, 0], ...Object.fromEntries([['armL', L], ['armR', R]].map(([k, s]) => [k, { to: [0.06, 1.65, s * 0.1], pole: [0.2, -0.1, s], local: true, hand: [0.5, 0.4] }])) }; }), // złapał się za głowę
  pick: { ...loop(1.7, 34, (t) => { const q = bump(t, 0, 0.38, 0.55, 1), P = stand(0, { shift: 0, width: lerp(0.105, 0.13, q) }); P.hip = [P.hip[0] - 0.16 * q, P.hip[1] - 0.36 * q, 0]; P.pelvis = [0, 0.6 * q, 0]; P.spine = [0, 0.02 + 0.35 * q, 0]; P.head = [0, 0.05 - 0.1 * q, 0]; reach(P, L, q, [0.2, 1.0, 0.14]); P.armR = { to: [lerp(0.04, 0.38, q), lerp(0.88, 0.1, q), 0.2], pole: [-0.6, -0.3, 0.6], hand: [0.3, 0.2] }; return P; }), once: true }, // podnosi telefon
  // siedzenie na krześle, ławce i murku (siedzisko 45 cm)
  sit: loop(11, 48, (t) => sit(t)),
  sitDown: { ...loop(1.5, 28, sitDown), once: true },
  sitTalk: loop(7, 64, (t) => ({ ...sit(t, { lean: 0.1 }), armR: gesture(t, 0, 0.72, R), head: [0.12 * S(TAU * t), 0.04 * S(TAU * 6 * t), 0.04 * S(TAU * 2 * t)] })),
  sitPhone: loop(9, 40, (t) => ({ ...sit(t, { lean: 0.17, spread: 0.14 }), head: [0.04 * S(TAU * t), 0.45, 0], armR: { to: [0.33, 0.82, 0.05], pole: [-0.3, -1, 0.5], handM: palm(R, [0.55, 0.62, -0.45], [-0.72, 0.6, 0.1]) }, armL: { to: [0.32, 0.68, -0.1], pole: [-0.6, -0.8, -0.5], handM: palm(L, [0.9, -0.2, 0.35], [0, -1, 0]) } })),
  sitLegs: loop(12, 32, (t) => { const P = sit(t, { lean: 0 }); return { ...P, pelvis: [0, -0.2, 0], footR: { p: [0.62, 0.36 + 0.015 * S(TAU * 3 * t), -0.03], yaw: 0.0, pitch: 0.5, pole: [0.2, 1, 0.1] }, footL: { p: [0.44, 0.085, -0.07], yaw: 0.05, pole: [0.4, 1, -0.1] }, armL: { to: [0.3, 0.68, 0.02], pole: [-0.6, -0.7, -0.6], handM: palm(L, [0.8, -0.1, 0.5], [0, -1, 0]) } }; }),
  sitBack: loop(12, 32, (t) => ({ ...sit(t, { lean: -0.06, feet: 0.5, spread: 0.17 }), pelvis: [0, -0.24, 0], armR: { to: [-0.24, 0.8, 0.5], pole: [-0.5, -0.6, 0.6], hand: [0.2, 0.3] } })), // ręka na oparciu
  sitDrink: loop(12, 64, (t) => { const k = hold(t, 0.4, 0.55), P = sit(t, { lean: 0.08 }); return { ...P, head: [0.25 * S(TAU * t) * (1 - k), 0.05 - 0.12 * k, 0], armR: { to: [lerp(0.36, 0.2, k), lerp(0.84, 1.07, k), lerp(0.14, 0.05, k)], pole: [-0.2, -1, 0.5], handM: palm(R, [0.75, 0.15, -0.6], [-0.55, 0, -0.8]) } }; }),
  // na trawie
  lotus: loop(10, 32, (t) => ({ ...sit(t, { seat: 0.03 }), pelvis: [0, -0.06, 0], spine: [0.02 * S(TAU * t), 0.16, 0], footL: { p: [0.27, 0.075, 0.1], yaw: -1.2, pitch: 0.35, pole: [0.5, 0.35, -1] }, footR: { p: [0.36, 0.075, -0.08], yaw: 1.2, pitch: 0.35, pole: [0.5, 0.35, 1] }, armL: { to: [0.3, 0.3, -0.24], pole: [-0.6, -0.4, -0.8], handM: palm(L, [0.9, -0.3, 0.2], [0, -1, 0]) }, armR: gesture(t, 0, 0.32, R) })),
  lean: loop(13, 32, (t) => ({ ...sit(t, { seat: 0.02 }), pelvis: [0, -0.52, 0], spine: [0, 0.02, 0], head: [0.35 * S(TAU * t), 0.35, 0], footL: { p: [0.8, 0.075, -0.1], yaw: 0.3, pitch: -1.15, pole: [0.1, 1, -0.2] }, footR: { p: [0.5, 0.085, 0.13], yaw: -0.1, pole: [0.2, 1, 0.12] }, armL: { to: [-0.46, 0.06, -0.28], pole: [-1, 0, -0.5], handM: palm(L, [-0.8, -0.1, -0.4], [0, -1, 0]) }, armR: { to: [-0.46, 0.06, 0.28], pole: [-1, 0, 0.5], handM: palm(R, [-0.8, -0.1, 0.4], [0, -1, 0]) } })),
  hug: loop(10, 32, (t) => ({ ...sit(t, { seat: 0.03 }), pelvis: [0, 0.1, 0], spine: [0, 0.2, 0], footL: { p: [0.42, 0.085, -0.11], yaw: 0.1, pole: [0.1, 1, -0.1] }, footR: { p: [0.4, 0.085, 0.11], yaw: -0.1, pole: [0.1, 1, 0.1] }, armL: { to: [0.42, 0.36, 0.0], pole: [-0.3, 0, -1], hand: [0.1, 0.4] }, armR: { to: [0.44, 0.33, 0.02], pole: [-0.3, 0, 1], hand: [0.1, 0.4] } })),
  lieBack: loop(8, 32, (t) => ({ hip: [0, 0.115, 0], pelvis: [0, -PI / 2, 0], spine: [0, 0.03, 0], chest: [0, 0.03 + 0.012 * S(TAU * 2 * t), 0], head: [0.25, 0.32, 0], footL: { p: [0.82, 0.075, -0.12], pitch: -1.3, yaw: 0.3, pole: [0, 1, -0.3] }, footR: { p: [0.5, 0.085, 0.12], pitch: 0, yaw: -0.05, pole: [0.1, 1, 0.15] },
    armL: { to: [-0.72, 0.1, -0.1], pole: [-0.5, 0.05, -1], handM: palm(L, [-0.3, 0, 1], [0, 1, 0]) }, armR: { to: [-0.22, 0.27, 0.06], pole: [0.2, 0.1, 1], handM: palm(R, [0.3, -0.1, -0.9], [0, -1, 0]) } })),
  lieRead: loop(10, 40, (t) => ({ hip: [0, 0.115, 0], pelvis: [0, PI / 2 - 0.08, 0], spine: [0, -0.3, 0], chest: [0, -0.42, 0], headAbs: [0.08 * S(TAU * t), 0.52, 0], footL: { p: [-0.8, 0.09, -0.1], pitch: 1.4, yaw: 0, pole: [0, -1, -0.1] }, footR: { p: [-0.52, 0.4 + 0.06 * S(TAU * 2 * t), 0.1], pitch: 2.5, yaw: 0, pole: [0, -1, 0.1] },
    armL: { to: [0.78, 0.13, -0.1], pole: [0.3, -1, -0.4], handM: palm(L, [0.7, 0.3, 0.6], [-0.5, 0.8, 0]) }, armR: { to: [0.78, 0.15, 0.08], pole: [0.3, -1, 0.4], handM: palm(R, [0.7, 0.5, -0.45], [-0.7, 0.7, 0]) } })),
  lieSide: loop(10, 40, (t) => ({ hip: [0, 0.16, 0], pelvis: [0, 0, 1.38], spine: [0, 0.05, -0.25], chest: [0, 0.05, -0.4], head: [0, 0.12, -0.35], footL: { p: [0.1, 0.17, -0.8], yaw: 0, pitch: 0.7, pole: [1, 0.2, 0] }, footR: { p: [-0.05, 0.07, -0.8], yaw: 0, pitch: 0.7, pole: [1, 0, 0] }, // podparty na łokciu
    armR: { to: [0.2, 0.42, 0.62], pole: [0.1, -1, 0.3], hand: [0.4, 0.3] }, armL: { to: [0.32, 0.1, 0.22], pole: [0.5, 0.6, -0.6], handM: palm(L, [0.8, -0.1, 0.4], [0, -1, 0]) } })),
  lezak: { ...loop(1, LEZAK_POZY - 1, (t) => lezak(Math.round(t * (LEZAK_POZY - 1)))), once: true },
  ...PATELNIA_RUCHY({ loop, stand, sit, palm, gesture }),
  ...KARCIARZE_RUCHY({ loop, sit, palm }),
};

// Wszystkie klatki w jednej tablicy; każda pętla ma na końcu powtórzony pierwszy wiersz, żeby filtr liniowy domykał cykl.
export { palm, sit, gesture }; // klocki póz dla postaci sterowanych z kodu (src/misje/postac.js)
export function bakeClips() {
  const names = Object.keys(DEFS), H = names.reduce((s, k) => s + (DEFS[k].n + 1) * (DEFS[k].low ? 2 : 1), 0), data = new Float32Array(ROW * 4 * H), CLIPS = {}; let row = 0;
  for (const k of names) {
    const d = DEFS[k]; CLIPS[k] = { row, n: d.n, stride: d.stride ?? 0, dur: d.dur ?? 0, low: d.low ? d.n + 1 : 0 };
    for (const pose of d.low ? [d.pose, d.low] : [d.pose]) { for (let i = 0; i <= d.n; i++) solve(pose((d.once ? i : i % d.n) / d.n), data, (row + i) * ROW * 4); row += d.n + 1; }
  }
  return { data, width: ROW, height: H, CLIPS, BONES };
}
