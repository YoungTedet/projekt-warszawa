// Pozy BTN-a na ścianie: stan z wspinaczka.js → poza dla rig.js (gotowa kinematyka odwrotna z src/people). Układ postaci: x do ściany, y w górę, z w prawo.
import { palm } from '../../people/clips.js';
import { KONCZYNY, REKA, STRONA } from './wspinaczka.js';
const { sin, cos, min, max, abs, hypot } = Math, clamp = (v, a, b) => min(b, max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
export const ODSTEP = 0.37, BIODRA = 0.9; // m: biodra od ściany; wysokość bioder w układzie postaci
// S: Wspinaczka, k: skala postaci, t: sekundy, m: pamięć wygładzania { LR: [u, v, d], … }.
export function naScianie(S, k, t, m, dt = 0.016) {
  const H = S.hip, spada = S.stan === 'spada', P = {}, wys = S.k.LN.v < H[1] ? H[1] - max(S.k.LN.v, S.k.PN.v) : 0.6, odst = ODSTEP + clamp((0.62 - wys) * 0.16, 0, 0.07);
  for (const n of KONCZYNY) { const q = S.k[n], o = (m[n] ??= [q.u, q.v, 0.05]), polka = q.h?.polka && REKA(n), d = spada ? 0.35 : q.wolna ? (S.akt === n && S.rusza ? 0.13 : 0.2) : polka ? 0.1 : 0.065, z = 1 - Math.exp(-dt * (q.wolna ? 14 : 24)); o[0] += (q.u - o[0]) * z; o[1] += (q.v - o[1]) * z; o[2] += (d - o[2]) * z; P[n] = [(odst - o[2]) / k, (o[1] - H[1]) / k + BIODRA, (o[0] - H[0]) / k]; }
  const macha = spada ? 1 : 0, od = 0.5 + 0.5 * max(S.zm.LR, S.zm.PR), oddech = sin(t * (1.6 + od * 3.4)) * (0.008 + od * 0.014), hu = (P.LR[2] + P.PR[2]) / 2, przech = clamp(hu * 0.55, -0.32, 0.32), skret = clamp((P.PR[1] - P.LR[1]) * 0.28, -0.24, 0.24);
  const reka = (n) => { const s = STRONA(n), p = P[n], q = S.k[n], dr = q.wolna ? 0 : S.drzy(n) * 0.011, b = [sin(t * 41 + s) * dr, sin(t * 47 + s * 2) * dr, cos(t * 37) * dr], nisko = clamp((BIODRA + 0.42 - p[1]) / 0.5, 0, 1), polka = q.h?.polka && p[1] < BIODRA + 0.44;
    if (S.trzep === n) { const w = sin(t * 15) * 0.05; return { to: [-0.05 + w, BIODRA + 0.02 + w * 0.6, s * 0.34], pole: [-0.8, -0.4, s * 0.5], handM: palm(s, [0.1, -1, s * 0.2 + w * 4], [0.2, 0, -s]) }; }
    if (spada) return { to: [0.25 + 0.12 * sin(t * 13 + s), BIODRA + 0.62 + 0.16 * sin(t * 17 + s * 2), s * (0.42 + 0.1 * cos(t * 11))], pole: [-0.6, -0.5, s], handM: palm(s, [0.4, 0.9, s * 0.2], [1, -0.3, 0]) };
    if (polka) return { to: [p[0] - 0.02, p[1] + 0.07, p[2]], pole: [-0.9, 0.3, s * 0.6], handM: palm(s, [1, 0.05, -s * 0.25], [0, -1, 0]) }; // podparcie na półce
    const f = [0.32, 1 - nisko * 0.5, s * nisko * 0.75]; return { to: [p[0] - 0.045 + b[0], p[1] - 0.075 + nisko * 0.03 + b[1], p[2] - s * nisko * 0.06 + b[2]], pole: [-0.55, -0.7 + nisko * 0.3, s * (0.62 + nisko * 0.5)], handM: palm(s, f, [1, -0.3, 0]) }; };
  const noga = (n) => { const s = STRONA(n), p = P[n], q = S.k[n], zgiete = clamp((0.62 - (BIODRA - p[1])) / 0.45, 0, 1), sl = q.ost ? sin(t * 30) * 0.008 : 0; if (spada) return { p: [0.1 + 0.16 * sin(t * 12 + s * 2), BIODRA - 0.62 + 0.1 * cos(t * 14 + s), s * 0.2], yaw: -s * 0.2, pitch: 0.5, pole: [1, 0.2, s * 0.4] };
    return { p: [p[0] - 0.125, p[1] + 0.085 + sl, p[2] - s * 0.01], yaw: -s * lerp(0.3, 0.75, zgiete), pitch: q.wolna ? 0.25 : -0.06, pole: [lerp(0.75, 0.2, zgiete), 0.15 + zgiete * 0.2, s * lerp(0.45, 1, zgiete)] }; };
  return { hip: [macha * 0, BIODRA, 0], pelvis: [skret * 0.25, 0.06 + zg(wys) * 0.12, przech * 0.35], spine: [skret * 0.35, 0.05 + oddech, przech * 0.35], chest: [skret * 0.4, 0.03 + oddech, przech * 0.3], head: [0, -0.25, 0], armL: reka('LR'), armR: reka('PR'), footL: noga('LN'), footR: noga('PN') };
}
const zg = (w) => clamp((0.7 - w) / 0.4, 0, 1);
export const odScianyDo = (S) => { const w = S.k.LN.v < S.hip[1] ? S.hip[1] - max(S.k.LN.v, S.k.PN.v) : 0.6; return ODSTEP + clamp((0.62 - w) * 0.16, 0, 0.07); };
// Siedzi na półce plecami do ściany i pije yerbę.
export const odpoczywa = (t, pije = 0) => ({ hip: [0.02, 0.1, 0], pelvis: [0, -0.1, 0], spine: [0, 0.1 + 0.01 * sin(t * 2), 0], chest: [0, 0.08 + 0.012 * sin(t * 2), 0], head: [0, 0, 0], footL: { p: [0.42, -0.33 + 0.03 * sin(t * 1.7), -0.12], yaw: 0.1, pitch: 0.35, pole: [1, 0.6, -0.1] }, footR: { p: [0.4, -0.35 + 0.03 * sin(t * 1.7 + 1.4), 0.12], yaw: -0.1, pitch: 0.35, pole: [1, 0.6, 0.1] }, armL: { to: [0.1, 0.12, -0.3], pole: [-0.8, 0.1, -0.6], handM: palm(-1, [0.6, -0.4, -0.5], [0, -1, 0]) }, armR: { to: [lerp(0.3, 0.2, pije), lerp(0.36, 0.72, pije), lerp(0.16, 0.05, pije)], pole: [-0.3, -0.9, 0.7], handM: palm(1, [0.6, 0.2, -0.75], [-0.5, 0, -0.85]) } });
