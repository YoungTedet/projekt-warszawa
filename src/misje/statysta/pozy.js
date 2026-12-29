// Pozy misji „Statysta” dla rig.js: gołąb, reżyser z tubą, Jagoda z klapsem i operator przy kamerze. Układ postaci: x przód, y góra, z prawo.
import { DEFS, gesture, palm } from '../../people/clips.js';
import { J } from '../../people/rig.js';
const { sin, cos, abs, PI } = Math, TAU = 2 * PI, mix = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
// Gołąb: kuca, łokcie z tyłu jak skrzydła, głowa kiwa się z krokiem. faza: 0–1 krok, idzie: 0–1, dziob: 0–1 jak nisko.
export function golab(t, { faza = 0, idzie = 0, dziob = 0 } = {}) {
  const a = faza * TAU, kiw = sin(a * 2) * idzie, oddech = 0.012 * sin(t * 2.1), k = ease(dziob), noga = (s) => { const f = a + (s > 0 ? PI : 0); return { p: [-0.02 + 0.13 * cos(f) * idzie, 0.085 + 0.07 * Math.max(0, sin(f)) * idzie, s * 0.115], yaw: -s * 0.28, pitch: 0.12 * Math.max(0, -cos(f)) * idzie, pole: [0.9, 0.1, s * 0.35] }; }, trzep = 0.05 * sin(t * 13) * (k > 0.4 ? 1 : 0);
  const skrzydlo = (s) => ({ to: [mix(-0.42, -0.4, k) + 0.03 * kiw, mix(0.78, 0.82, k) + trzep + 0.02 * abs(kiw), s * 0.27], pole: [-0.1, 1, s * 1.3], handM: palm(s, [-0.95, 0.1, s * 0.25], [0, 1, 0]) });
  return { hip: [mix(-0.2, -0.24, k), mix(0.56, 0.47, k) + 0.012 * abs(kiw) + oddech * 0.4, 0.012 * sin(a) * idzie], pelvis: [0, mix(0.62, 0.92, k), 0.05 * sin(a) * idzie], spine: [0, mix(0.2, 0.5, k) + 0.07 * kiw, 0], chest: [0, mix(0.06, 0.34, k) + 0.05 * kiw, 0], headAbs: [0.22 * sin(t * 0.9) * (1 - idzie) * (1 - k), mix(0.02 - 0.12 * kiw, 1.15, k), 0.1 * sin(t * 1.7) * (1 - k)], footL: noga(-1), footR: noga(1), armL: skrzydlo(-1), armR: skrzydlo(1) };
}
// Tuba w prawej dłoni reżysera. Model: lejek patrzy w −x, mikrofon jest z tyłu, uchwyt pistoletowy schodzi skosem na dół. W_DLONI kładzie środek uchwytu w zgiętych palcach (układ kości dłoni w spoczynku: −y palce, x kciuk, −z wnętrze dłoni), więc tuba idzie za prawdziwą dłonią, a nie obok niej.
const UCHWYT = [0.049, 0.077, 0], SKOS = [0.38, 0.925], W_PALCACH = [0.022, J.wristY - 0.088, J.shoulderZ - 0.036], MIKROFON = [0.2, 0.17];
export const W_DLONI = (() => { const [a, b] = SKOS, M = [[a, b, 0], [b, -a, 0], [0, 0, -1]], p = W_PALCACH.map((v, i) => v - M[i][0] * UCHWYT[0] - M[i][1] * UCHWYT[1]); return { M, p }; })(); // wiersze: osie dłoni wyrażone w osiach tuby
export const PALCE = [0.55, 0.62, 0.86, 0.9, 0.92, 0.12]; // zgięcie palców na uchwycie od kciuka do małego, wskazujący na spuście, na końcu rozstawienie
// Reżyser: opuszcza tubę lejkiem w dół przy udzie (krzyczy: 0) albo mówi do mikrofonu (1), lewa ręka gestykuluje. `kto` podaje, gdzie są usta i dokąd patrzy głowa.
export function rezyser(t, { krzyczy = 0, mowi = 0 } = {}, kto = null) {
  const P = DEFS.idle.pose((t / 9) % 1), e = ease(krzyczy), g = gesture(t / 7, 0, 1.02, -1, 2.4), [a, b] = SKOS, gl = kto?.patrzy ? Math.max(-0.5, Math.min(0.5, kto.glowa[0])) : 0, c = cos(gl), s = -sin(gl), sz = kto ? kto.szyja() : [0.02, 1.5, 0];
  const obok = (x, y, z = 0) => [x * c - z * s, y, x * s + z * c]; /* przód tam, gdzie patrzy głowa */ const usta = [sz[0] + 0.125 * c, sz[1] + 0.05, sz[2] + 0.125 * s], f1 = obok(b, a), n1 = obok(0, 0, -1), H = palm(1, f1, n1), d = [W_PALCACH[0], W_PALCACH[1] - J.wristY, W_PALCACH[2] - J.shoulderZ], sr = obok(0.03 + MIKROFON[0] - UCHWYT[0], UCHWYT[1] - MIKROFON[1]);
  const to1 = [0, 1, 2].map((i) => usta[i] + sr[i] - (H[0][i] * d[0] + H[1][i] * d[1] + H[2][i] * d[2])), to0 = [0.06, 0.9 + 0.004 * sin(t * 1.3), 0.3], f0 = [0.42, -0.9, 0.06], n0 = [0.05, 0.05, -1], m = (u, v) => u.map((q, i) => mix(q, v[i], e)), to = m(to0, to1); to[0] += 0.1 * sin(PI * e); to[2] += 0.05 * sin(PI * e);
  return { ...P, spine: [0.04 * sin(t * 1.3) * (mowi + krzyczy), -0.02 - 0.05 * e, 0], armR: { to, pole: [-0.5, mix(-0.5, -0.8, e), mix(0.6, 0.9, e)], handM: palm(1, m(f0, f1), m(n0, n1)) }, ...(mowi > 0.05 || krzyczy > 0.05 ? { armL: { ...g, to: g.to.map((v, i) => mix([0.03, 0.88, -0.24][i], v + (i === 1 ? 0.1 * e : 0), Math.max(ease(mowi), e))) } } : {}) };
}
// Jagoda trzyma klaps przed sobą obiema rękami; klap: 0–1 podniesiona listwa.
export const KLAPS = [0.36, 1.2, 0];
export const klapser = (t) => { const P = DEFS.idle.pose((t / 9) % 1), y = KLAPS[1] + 0.006 * sin(t * 1.4), r = (s) => ({ to: [KLAPS[0] - 0.05, y - 0.05, s * 0.17], pole: [-0.5, -1, s * 0.8], handM: palm(s, [0.75, 0.55, -s * 0.35], [0.1, 0, -s]) }); return { ...P, armL: r(-1), armR: r(1) }; };
// Operator pochyla się do kamery na statywie, prawa ręka na korbce, lewa na obiektywie.
export const operator = (t) => { const P = DEFS.idle.pose((t / 9) % 1), d = 0.008 * sin(t * 1.1); return { ...P, spine: [0, 0.1, 0], chest: [0, 0.1 + d, 0], armR: { to: [0.33, 1.3 + d, 0.17], pole: [-0.4, -1, 0.7], handM: palm(1, [0.9, 0.2, -0.3], [0, -0.3, -1]) }, armL: { to: [0.44, 1.42 + d, -0.15], pole: [-0.3, -1, -0.7], handM: palm(-1, [0.8, 0.4, 0.35], [0, -0.2, 1]) } }; };
