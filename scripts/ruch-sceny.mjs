// Scenki z przedmiotami, dla których nie ma otwartych nagrań: książka, laptop, sznurowadło, torba, laska, podanie telefonu.
//   node scripts/ruch-sceny.mjs [id…]     liczy klipy do pamięci podręcznej (wiersze `=sceny` w ruch-spis.txt); potem `ruch.mjs wydaj` albo `buduj` jak zwykle
// Nogi, biodra i drobny ruch tułowia stojących pochodzą z nagrania CMU (nIdle1), chód z laską ze 100STYLE; ręce prowadzi przedmiot, więc dłonie trzymają go zawsze w tym samym miejscu.
import { readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { cross, norm, add, sub, app, euler, J } from '../src/people/rig.js'; import { list, check, rest } from './ruch.mjs';

const ROOT = new URL('../', import.meta.url).pathname, CACHE = `${ROOT}robocze/zachowania/klipy/`, TAU = Math.PI * 2, S = Math.sin, C = Math.cos, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, k) => a + (b - a) * k, ramp = (a, b, t) => ease(clamp((t - a) / (b - a))), on = (t, a, b, c, d) => ramp(a, b, t) - ramp(c, d, t);
const mix = (a, b, k) => (typeof a === 'number' ? lerp(a, b, k) : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : Object.fromEntries(Object.keys(a).map((q) => [q, mix(a[q], b[q], k)])));
const ort = (M) => { const X = norm(M[0]), d = X[0] * M[1][0] + X[1] * M[1][1] + X[2] * M[1][2], Y = norm(M[1].map((v, i) => v - X[i] * d)); return [X, Y, cross(X, Y)]; }, fix = (P) => { for (const k of ['armL', 'armR']) P[k].handM = ort(P[k].handM); for (const k of ['footL', 'footR']) P[k].R = ort(P[k].R); return P; };
export const palm = (s, f, n) => { f = norm(f); const Y = f.map((v) => -v), Z0 = s > 0 ? n.map((v) => -v) : n, X = norm(cross(Y, Z0)); return [X, Y, cross(X, Y)]; };
const klip = (id) => JSON.parse(readFileSync(`${CACHE}${id}.json`)).clip, at = (R, u) => { const x = (((u % 1) + 1) % 1) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)); return fix(mix(R[i], R[i + 1], x - i)); };

// ---------- przedmioty: gdzie leżą względem kości (z tego samego opisu korzysta scripts/rzeczy.mjs) ----------
// Książka otwarta: x od czytającego, y do oczu, z w prawo. Dłonie podtrzymują okładki od spodu, kciuki są na stronach.
const chwyt = (s) => ({ to: [-0.075, -0.052, s * 0.175], handM: palm(s, [0.62, 0.12, -s * 0.78], [0.1, 1, -s * 0.12]) });
const bookM = (tilt, yaw = 0, roll = 0) => euler([yaw, -tilt, roll]), wKsiazce = (o, M, q) => ({ to: add(o, app(M, q.to)), handM: q.handM.map((v) => app(M, v)) });
const wKosci = (p, od, M, zero) => { const d = sub(p, od); return [0, 1, 2].map((k) => d[0] * M[k][0] + d[1] * M[k][1] + d[2] * M[k][2] + zero[k]); }; // punkt ustawionego przedmiotu → siatka spoczynkowa kości
export const ksiazkaWDloni = (p) => { const q = chwyt(1); return wKosci(p, q.to, q.handM, [0, J.wristY, J.shoulderZ]); };
// Laptop na udach przy stałej miednicy siedzącego; punkt podany w metrach: x od siedzącego, y w górę, z w prawo.
const SIAD = { hip: [0, 0.533, 0], pelvis: [0, -0.1, 0] }, LAPTOP = { x: 0.2, y: 0.608, tilt: 0.05 };
export const laptopNaUdach = (p) => { const a = LAPTOP.tilt; return wKosci([LAPTOP.x + p[0] * C(a) - p[1] * S(a), LAPTOP.y + p[1] * C(a) + p[0] * S(a), p[2]], SIAD.hip, euler(SIAD.pelvis), [0, J.hipY, 0]); };
// Laska: chwyt w połowie dłoni, trzon w kierunku d, zagięcie w kierunku f. A = kąt między trzonem a wnętrzem dłoni. Te same liczby ma rzeczy-siatka.js.
const A = 0.42; export const LASKA = { len: 0.8, grip: [0, -0.088, -0.03], d: [0, -S(A), -C(A)], f: [0, -C(A), S(A)] };
const naLasce = (tip, grip) => { const d = norm(sub(tip, grip)), e = [1, 0, 0.05], q = e[0] * d[0] + e[1] * d[1] + e[2] * d[2], fw = norm(e.map((v, i) => v - d[i] * q)), M = palm(1, fw.map((v, i) => v * C(A) + d[i] * S(A)), d.map((v, i) => v * C(A) - fw[i] * S(A))); return { to: sub(grip, app(M, LASKA.grip)), pole: [-0.75, -0.55, 0.6], handM: M }; };

// ---------- postawy ----------
function siad(t, { lean = 0.06, feet = 0.42, spread = 0.12, head = [0, 0.1, 0], amp = 1 } = {}) {
  const a = TAU * t; return { ...structuredClone(SIAD), spine: [0.015 * S(a) * amp, 0.05 + lean, 0.012 * S(a) * amp], chest: [0.02 * S(a + 1) * amp, 0.05 + lean * 0.8 + 0.007 * S(3 * a), 0], headAbs: head,
    footL: { p: [feet, 0.085, -spread], R: euler([0.12, 0, 0]), pole: [0.4, 1, -0.1] }, footR: { p: [feet - 0.05, 0.085, spread], R: euler([-0.15, 0, 0]), pole: [0.4, 1, 0.1] },
    armL: { to: [0.3, 0.655, -0.12], pole: [-0.8, -0.5, -0.45], handM: palm(-1, [0.95, -0.25, 0.1], [0.1, -1, 0]) }, armR: { to: [0.28, 0.655, 0.12], pole: [-0.8, -0.5, 0.45], handM: palm(1, [0.95, -0.25, -0.1], [0.1, -1, 0]) } };
}
const spokoj = () => structuredClone(rest()); let IDLE; const stoj = (sec) => { IDLE ??= klip('nIdle1'); return at(IDLE.rows, sec / IDLE.dur); }, zgin = (P, y, p, r = 0) => { P.spine = add(P.spine, [y * 0.4, p * 0.5, r * 0.5]); P.chest = add(P.chest, [y * 0.6, p * 0.5, r * 0.5]); return P; };
const oczy = (t) => 0.05 * S(TAU * 3 * t); // wzrok po wierszach
// `turn`: chwile, gdy lewa dłoń sięga po kartkę, bierze ją, odkłada i wraca.
function czyta(P, o, t, tilt, turn) {
  const a = TAU * t, M = bookM(tilt + 0.02 * S(a), 0.03 * S(a + 2)), O = add(o, [0, 0.006 * S(2 * a), 0.006 * S(a)]), L = wKsiazce(O, M, chwyt(-1)), R = wKsiazce(O, M, chwyt(1));
  const g = on(t, turn[0] - 0.05, turn[0], turn[2] + 0.015, turn[3]), q = ramp(turn[0], turn[2], t), over = { to: add(O, app(M, [-0.03, 0.075 + 0.05 * S(Math.PI * q), lerp(0.03, -0.14, q)])), handM: palm(-1, app(M, [0.7, -0.45, lerp(0.75, 0.1, q)]), app(M, [-0.1, -1, 0.25])) }, l = { to: mix(L.to, over.to, g), handM: ort(mix(L.handM, over.handM, g)) };
  P.armL = { ...l, pole: [-0.35, -1, -0.45] }; P.armR = { ...R, pole: [-0.35, -1, 0.45] }; return P;
}
const pisz = (t, s) => { const a = TAU * t, b = clamp(S(a * 2 + s) * 3 + 1.4); return { to: [0.185 + 0.008 * S(a * 5 + s * 2) * b, 0.683 + 0.006 * S(a * (17 + s) + s) * b, s * (0.085 + 0.012 * S(a * 7 + s) * b)], pole: [-0.7, -0.6, s * 0.75], handM: palm(s, [0.95, -0.2 + 0.07 * S(a * (19 + s * 2)) * b, -s * (0.22 + 0.08 * S(a * 11 + s) * b)], [-0.05, -1, -s * 0.08]) }; };
// Wiązanie: k = pochylenie, h = dłonie przy bucie, pull = zaciąganie pętelek (dwa razy).
const but = (t) => { const q = clamp((t - 0.27) / 0.46); return { h: on(t, 0.10, 0.27, 0.74, 0.90), q, pull: q > 0 && q < 1 ? Math.max(0, S(TAU * 2.5 * q)) ** 2 : 0 }; };
const sznur = (o, { q, pull }, s, pole) => ({ to: add(o, [-0.02 - 0.02 * pull, 0.035 * pull + 0.012 * S(TAU * 9 * q + s), s * (0.062 + 0.055 * pull + 0.01 * S(TAU * 11 * q))]), pole, handM: palm(s, [0.4, -0.87, -s * (0.42 - 0.3 * pull)], [0.25, -0.2, -s]) });
const EKRAN = { to: [0.3, 1.22, 0.06], pole: [-0.35, -1, 0.35], handM: palm(1, [0.55, 0.62, -0.45], [-0.72, 0.6, 0.1]) }; // jak phoneR w clips.js
const PODAJE = { to: [0.468, 1.10, 0], pole: [-0.35, -1, 0.35], handM: palm(1, [1, 0, 0], [0, 1, 0]) }, BIERZE = { to: [0.468, 1.147, 0], pole: [-0.35, -1, 0.45], handM: palm(1, [1, 0, 0], [0, -1, 0]) };

const selfie = (y, z) => ({ to: [0.435, 1.40 + z, 0.10 + y], pole: [0, -1, 0.6], handM: palm(1, [0.16, 0.93, -0.33], [-0.98, 0.12, -0.12]) });
const naStole = (t, s) => { const q = pisz(t, s); return { ...q, to: [q.to[0] + 0.165, q.to[1] + 0.142, q.to[2]], pole: [-0.6, -0.75, s * 0.8] }; };
// Dłoń na puszce: środek puszki c, jej oś w górę o, palce f. Puszka w siatce spoczynkowej (rzeczy.js): oś = kciuk (+x), środek 7 cm od nadgarstka i 4,1 cm od wnętrza dłoni.
const zPuszka = (c, o, f) => { o = norm(o); const q = f[0] * o[0] + f[1] * o[1] + f[2] * o[2], F = norm(f.map((v, i) => v - o[i] * q)), Y = F.map((v) => -v), M = [o, Y, cross(o, Y)]; return { to: sub(c, app(M, [0.02, -0.07, -0.041])), pole: [-0.35, -1, 0.55], handM: M }; };
const siatka = (s, x) => ({ to: [0.02 + x, 0.885, s * 0.262], pole: [-1, 0, s * 0.35], handM: palm(s, [0.02 + x * 0.5, -1, 0], [0, 0, -s]) });
const przepraszam = (s, u) => ({ to: [0.3 + 0.025 * S(TAU * u + s), 1.13 + 0.02 * S(TAU * 2 * u + s), s * 0.12 - 0.06], pole: [-0.5, -1, s * 0.6], handM: palm(s, [0.45, 0.88, -s * 0.12], [0.85, -0.45, -s * 0.25]) });
const podPacha = (u) => ({ to: [0.045 + 0.008 * S(TAU * u), 0.99 + 0.004 * S(TAU * 2 * u), -0.252], pole: [-1, -0.1, -0.45], handM: palm(-1, [0.10, -1, 0.05], [0, 0.05, 1]) });

// dur = 0: pełna liczba okresów nagrania, na którym stoi postać, więc pętla się domyka.
export const SCENY = {
  pRead: { dur: 12, n: 84, f: (t) => czyta(siad(t, { lean: 0.09, head: [oczy(t), 0.50 + 0.03 * S(TAU * t), 0.02] }), [0.335, 0.765, 0], t, 0.62, [0.62, 0.66, 0.70, 0.76]) },
  pRead2: { dur: 14, n: 90, f: (t) => czyta(siad(t, { lean: 0.27, feet: 0.4, spread: 0.17, head: [oczy(t), 0.72 + 0.03 * S(TAU * t), -0.03] }), [0.475, 0.70, 0], t, 0.42, [0.36, 0.40, 0.44, 0.5]) },
  pReadS: { dur: 0, n: 72, f: (t, d) => czyta(Object.assign(zgin(stoj(t * d), 0, 0.03), { headAbs: [oczy(t), 0.46, 0.02] }), [0.33, 1.13, 0], t, 0.75, [0.5, 0.545, 0.59, 0.65]) },
  pType: { dur: 9, n: 90, f: (t) => Object.assign(siad(t, { lean: 0.13, feet: 0.40, head: [0.05 * S(TAU * 2 * t), 0.52 + 0.03 * S(TAU * t), 0] }), { armL: pisz(t, -1), armR: pisz(t, 1) }) },
  pThink: { dur: 10, n: 60, f: (t) => { const a = TAU * t, up = clamp(S(a) * 1.6); return Object.assign(siad(t, { lean: 0.12, feet: 0.40, head: [0.32 * S(a) * up, 0.30 - 0.22 * up, 0.05] }), { armL: { ...pisz(0, -1), handM: palm(-1, [0.95, -0.15, 0.2], [0, -1, 0]) }, armR: { to: [0.232, 1.005 + 0.005 * S(3 * a), 0.075], pole: [-0.2, -1, 0.35], handM: palm(1, [-0.35, 0.85, -0.4], [-0.75, 0.2, -0.6]) } }); } },
  pLaceS: { dur: 7, n: 84, once: true, f: (t) => {
    const Z = siad(t, { feet: 0.36, amp: 0.3 }), b = but(t), k = on(t, 0.05, 0.25, 0.78, 0.96), P = Object.assign(siad(t, { feet: 0.36, amp: 0.3 }), { spine: [-0.06, 0.62, 0.02], chest: [-0.06, 0.52, 0.02], headAbs: [-0.1, 1.15 + 0.04 * S(TAU * 4 * t), 0.05] }), Q = mix(Z, P, k);
    for (const [key, s] of [['armL', -1], ['armR', 1]]) { Q[key] = mix(Z[key], sznur([0.385, 0.215, 0.12], b, s, [-0.5, 0.1, s]), b.h); Q[key].to[0] += 0.4 * b.h * (1 - b.h); } return Q; } },
  // Przysiad: stopy zostają w miejscu, unosi się tylko lewa pięta.
  pLace: { dur: 7.5, n: 90, once: true, f: (t, d) => {
    const Z = stoj(t * d), b = but(t), k = on(t, 0.04, 0.24, 0.78, 0.97), BALL = [0.175, -0.085, 0], P = structuredClone(Z); Object.assign(P, { hip: [-0.13, 0.385, 0], pelvis: [-0.05, 0.36, 0], spine: [-0.05, 0.40, 0.03], chest: [-0.04, 0.34, 0.02], headAbs: [-0.12, 0.95 + 0.04 * S(TAU * 4 * t), 0.04] });
    const Q = mix(Z, P, k), R = euler([0.2, 0.75 * k, 0]), was = add(Z.footL.p, app(Z.footL.R, BALL)), now = app(R, BALL); Q.footL = { p: [was[0] - now[0], -now[1], was[2] - now[2]], R, pole: mix(Z.footL.pole, [1, 0.25, -0.45], k) }; Q.footR = { ...structuredClone(Z.footR), pole: mix(Z.footR.pole, [1, 0.35, 0.32], k) }; Q.hip[0] -= 0.2 * k * (1 - k); Q.pelvis[1] += k * (1 - k);
    for (const [key, s] of [['armL', -1], ['armR', 1]]) { Q[key] = mix(Z[key], sznur([0.10, 0.215, 0.10], b, s, [-0.2, 0, s]), b.h); Q[key].to[0] += 0.56 * b.h * (1 - b.h); } return Q; } },
  // Torba na prawym ramieniu: prawa dłoń szuka w środku, lewa rozchyla brzeg.
  pBag: { dur: 0, n: 84, f: (t, d) => { const a = TAU * t, P = zgin(stoj(t * d), -0.18, 0.09, 0.05), dig = 0.5 + 0.5 * S(3 * a), up = 0.35 * clamp(S(a + 2) * 4 - 2.6); P.headAbs = [-0.72 + 0.5 * up, 0.62 - 0.4 * up + 0.04 * S(4 * a), 0.06];
    P.armR = { to: [-0.045 + 0.045 * S(5 * a), 1.135 - 0.04 * dig + 0.012 * S(9 * a), 0.252 + 0.01 * S(7 * a)], pole: [-0.7, 0.05, 0.75], handM: palm(1, [0.12 + 0.25 * S(5 * a + 1), -1, -0.05], [0.25 * S(4 * a), 0, -1]) }; P.armL = { to: [0.225, 1.085 + 0.006 * S(3 * a), 0.135], pole: [0.7, -1, -0.7], handM: palm(-1, [-0.35, -0.35, 0.9], [-0.9, -0.1, -0.3]) }; return P; } },
  // Torebka na pasku przy lewym biodrze.
  pBagC: { dur: 0, n: 84, f: (t, d) => { const a = TAU * t, P = zgin(stoj(t * d), 0.2, 0.12, -0.04), dig = 0.5 + 0.5 * S(3 * a + 1), up = 0.35 * clamp(S(a) * 4 - 2.6); P.headAbs = [0.62 - 0.4 * up, 0.72 - 0.45 * up + 0.04 * S(4 * a), -0.05];
    P.armR = { to: [0.185 + 0.02 * S(5 * a), 1.105 - 0.03 * dig + 0.01 * S(9 * a), -0.165 + 0.01 * S(7 * a)], pole: [0.7, -0.7, 0.9], handM: palm(1, [-0.45, -0.85, -0.42 + 0.15 * S(5 * a)], [-0.6, 0.1, -0.5]) }; P.armL = { to: [0.075, 1.02, -0.275], pole: [-0.8, -0.1, -0.7], handM: palm(-1, [-0.02, -1, 0.02], [-0.25, 0, 1]) }; return P; } },
  // Podanie telefonu: obie osoby naraz, twarzą do siebie, biodra co 1,15 m; przy t = 0,47 telefon zmienia właściciela (zachowania.js).
  pGive: { dur: 4, n: 60, once: true, f: (t, d) => { const Z = stoj(t * d), P = zgin(stoj(t * d), 0, 0.10 * on(t, 0.05, 0.38, 0.55, 0.85)), out = ramp(0.04, 0.4, t); P.headAbs = mix(mix([0, 0.42, 0.03], [0, 0.12, 0], ramp(0.02, 0.18, t)), Z.headAbs, ramp(0.7, 0.95, t)); P.headAbs[1] += 0.2 * on(t, 0.25, 0.42, 0.55, 0.7); P.armR = mix(mix(EKRAN, PODAJE, out), Z.armR, ramp(0.54, 0.92, t)); return P; } },
  pTake: { dur: 4, n: 60, once: true, f: (t, d) => { const Z = stoj(t * d), P = zgin(stoj(t * d), 0, 0.10 * on(t, 0.12, 0.4, 0.55, 0.85)); P.headAbs = mix(mix(Z.headAbs, [0, 0.30, 0], ramp(0.1, 0.3, t)), [0, 0.42, 0.03], ramp(0.55, 0.85, t)); P.armR = mix(mix(Z.armR, BIERZE, ramp(0.14, 0.42, t)), EKRAN, ramp(0.54, 0.9, t)); return P; } },
  // Nagrywa siebie: telefon pionowo przed twarzą, ekranem do siebie. pSelfT powoli przesuwa kadr i poprawia włosy.
  pSelfS: { dur: 0, n: 72, f: (t, d) => { const a = TAU * t, P = zgin(stoj(t * d), 0.05 * S(a), -0.04, 0.03 * S(a)); P.headAbs = [-0.12 + 0.10 * S(a), -0.07 + 0.03 * S(2 * a), 0.10 * S(a + 1)]; P.armR = selfie(0.03 * S(a), 0.02 * S(2 * a)); return P; } },
  pSelfT: { dur: 0, n: 90, f: (t, d) => { const a = TAU * t, k = on(t, 0.3, 0.38, 0.52, 0.6), P = zgin(stoj(t * d), 0.16 * S(a), -0.03, 0.05 * S(a)), Z = P.armL; P.headAbs = [-0.12 + 0.22 * S(a), -0.05 - 0.05 * k, 0.14 * S(a + 0.6)]; P.armR = selfie(0.10 * S(a), 0.05 * S(2 * a + 1)); const w = { to: [0.03, 1.56 + 0.03 * S(TAU * 6 * t), -0.185], pole: [-0.1, 0.1, -1], handM: palm(-1, [-0.35, 0.8, 0.45], [-0.1, -0.2, 1]) }; P.armL = mix(Z, w, k); P.armL.to[2] -= 0.36 * k * (1 - k); return P; } },
  // Nagrywa strój: z góry na bluzę, potem telefon zjeżdża do butów, a lewa stopa pokazuje bok podeszwy (obrót na pięcie, bez ślizgania).
  pFit: { dur: 0, n: 96, f: (t, d) => {
    const a = TAU * t, k = on(t, 0.30, 0.42, 0.72, 0.84), P = zgin(stoj(t * d), 0, 0.02 + 0.10 * k), gora = { to: [0.42 + 0.01 * S(2 * a), 1.49 + 0.015 * S(3 * a), 0.16], pole: [0, -1, 0.7], handM: palm(1, [-0.32, 0.88, -0.35], [-0.88, -0.42, -0.2]) }, dol = { to: [0.36, 1.06 + 0.012 * S(4 * a), 0.10], pole: [-0.5, -1, 0.6], handM: palm(1, [0.72, 0.42, -0.5], [-0.62, 0.78, 0]) }; P.armR = mix(gora, dol, k); P.headAbs = mix([-0.05, -0.16, 0.05], [-0.05, 0.55, 0], k);
    const s = on(t, 0.42, 0.48, 0.66, 0.72), H = [-0.055, -0.085, 0], e = 0.2 + 0.42 * s * S(TAU * 3 * t), R = euler([lerp(0.2, e, s), -0.28 * s, 0]), was = add(P.footL.p, app(P.footL.R, H)), now = app(R, H); if (s > 0) P.footL = { ...P.footL, p: sub(was, now).map((v, i) => (i === 1 ? -now[1] : v)), R }; return P; } },
  // Przy stoliku: laptop na blacie 74 cm, puszka po prawej. Dłonie trafiają w klawisze i w puszkę (te same liczby ma typy-widok.js).
  pTab: { dur: 9, n: 90, f: (t) => Object.assign(siad(t, { lean: 0.16, feet: 0.30, spread: 0.13, head: [0.05 * S(TAU * 2 * t), 0.34 + 0.03 * S(TAU * t), 0] }), { armL: naStole(t, -1), armR: naStole(t, 1) }) },
  pTabThink: { dur: 10, n: 60, f: (t) => { const a = TAU * t, up = clamp(S(a) * 1.6); return Object.assign(siad(t, { lean: 0.10, feet: 0.30, spread: 0.13, head: [0.45 * S(a) * up, 0.24 - 0.18 * up, 0.05] }), { armL: { ...naStole(0, -1), handM: palm(-1, [0.95, -0.12, 0.2], [0, -1, 0]) }, armR: { to: [0.236, 1.005 + 0.005 * S(3 * a), 0.075], pole: [-0.2, -1, 0.35], handM: palm(1, [-0.35, 0.85, -0.4], [-0.75, 0.2, -0.6]) } }); } },
  pTabSip: { dur: 5, n: 60, once: true, f: (t) => { const k = ramp(0.06, 0.24, t) - ramp(0.80, 0.96, t), up = on(t, 0.28, 0.44, 0.58, 0.74), P = siad(0, { lean: 0.16, feet: 0.30, spread: 0.13, head: [-0.10 * k * (1 - up), 0.34 - 0.30 * up, 0] }); P.armL = naStole(0, -1); const st = zPuszka([0.50, 0.835, 0.215], [0, 1, 0], [0.93, 0, -0.36]), us = zPuszka([0.215, 1.145, 0.03], [-0.62, 0.78, -0.02], [0.55, 0.42, -0.72]); P.armR = mix(naStole(0, 1), mix(st, us, up), k); P.armR.to[1] += 0.10 * 4 * k * (1 - k) * (1 - up); return P; } },
  pSelfW: { base: 'nWalk13', ramie: (P, u) => { P.armR = selfie(0.012 * S(TAU * u), 0.012 * S(TAU * 2 * u)); P.headAbs = [-0.14 + 0.03 * S(TAU * u), -0.05, 0.06]; } },
  // Rozmowa przez telefon ze 100STYLE: w nagraniu dłoń leży na policzku, więc nadgarstek przesuwa się do ucha.
  pCallR: { base: 'sCallR', ramie: (P) => { P.armR.to = add(P.armR.to, [-0.055, 0, 0.014]); } }, pCallRS: { base: 'sCallRS', ramie: (P) => { P.armR.to = add(P.armR.to, [-0.045, 0, 0.022]); } },
  pLapW: { base: 'nNorm', ramie: (P, u) => { P.armL = podPacha(u); } },
  pBagsW: { base: 'nSlow2', ramie: (P, u) => { for (const s of [-1, 1]) P[s < 0 ? 'armL' : 'armR'] = siatka(s, 0.045 * s * S(TAU * u)); } }, // ciężkie torby w obu rękach ledwo się kołyszą
  pBagsS: { dur: 0, n: 48, f: (t, d) => { const P = stoj(t * d); P.armL = siatka(-1, 0.04); P.armR = siatka(1, 0.04); return P; } },
  pSqz: { base: 'nSlow', ramie: (P, u) => { zgin(P, -0.42, 0.06); P.headAbs = [0.12 * S(TAU * u), -0.08, 0]; P.armR = przepraszam(1, u); P.armL = przepraszam(-1, u); } }, // przeciska się bokiem, dłonie przed piersią
  pPeek: { dur: 0, n: 84, f: (t, d) => { const w = S(TAU * t), k = Math.sign(w) * ease(clamp(Math.abs(w) * 1.6)), P = zgin(stoj(t * d), 0, 0.03, 0.17 * k); P.headAbs = [-0.1 * k, 0.05, 0.12 * k]; return P; } }, // wygląda zza kogoś wysokiego raz z lewej, raz z prawej
  pLapS: { dur: 0, n: 48, f: (t, d) => { const P = stoj(t * d); P.armL = podPacha(0); return P; } },
  pCane: { base: 'sCaneR' }, // chód z nagrania; prawa ręka idzie za laską, która podpiera razem z lewą nogą
  pCaneS: { dur: 0, n: 72, f: (t, d) => { const a = TAU * t, P = zgin(stoj(t * d), 0, 0.02); P.armR = naLasce([0.19, 0.012, 0.29], [0.145 + 0.006 * S(a), 0.807 + 0.002 * S(2 * a), 0.272]); P.headAbs = add(P.headAbs, [0, 0.04, 0]); return P; } },
  // Chody z rzeczami: nogi, miednica i tułów z nagrań w naturalnym tempie, ręce prowadzi przedmiot. Położenia dłoni jak w clips.js, bo do nich są ustawione modele.
  wTelefon: { base: 'k07', ramie: (P, u) => { P.armR = { to: [0.1 + 0.006 * S(TAU * 2 * u), 1.455, 0.165], pole: [0.35, -1, 0.75], handM: palm(1, [-0.32, 0.93, -0.1], [-0.15, 0.05, -1]) }; P.headAbs = add(P.headAbs, [0, 0.03, 0.05]); } },
  wEkran: { base: 'k16b', ramie: (P, u) => { P.armR = { ...EKRAN, to: add(EKRAN.to, [0, 0.008 * S(TAU * 2 * u), 0]) }; P.headAbs = [0.3 * P.headAbs[0], 0.4 + 0.02 * S(TAU * u), 0]; } },
  wKubek: { base: 'k16', ramie: (P, u) => { P.armR = { to: [0.27 + 0.008 * S(TAU * 2 * u), 1.09 + 0.006 * S(TAU * 2 * u + 1), 0.12], pole: [-0.5, -1, 0.35], handM: palm(1, [0.96, 0.08, -0.25], [-0.25, 0, -1]) }; } },
  wTorba: { base: 'k38', ramie: (P) => { P.armR = { to: [0.165, 1.2, 0.165], pole: [-0.45, -1, 0.6], handM: palm(1, [-0.35, 0.92, 0.05], [-0.92, -0.35, 0]) }; } },
  wPlecak: { base: 'k38b', ramie: (P) => { for (const [k, s] of [['armL', -1], ['armR', 1]]) P[k] = { to: [0.175, 1.22, s * 0.155], pole: [-0.45, -1, s * 0.6], handM: palm(s, [-0.4, 0.9, s * 0.05], [-0.9, -0.4, 0]) }; } },
  wSiatka: { base: 'k35', ramie: (P, u) => { P.armR = siatka(1, 0.05 * S(TAU * u)); } },
  wSiatki: { base: 'k35', ramie: (P, u) => { for (const s of [-1, 1]) P[s < 0 ? 'armL' : 'armR'] = siatka(s, 0.045 * s * S(TAU * u)); } },
  wWalizka: { base: 'k16', ramie: (P) => { P.armR = { to: [-0.205, 0.845, 0.235], pole: [-1, 0.1, 0.45], handM: palm(1, [-0.42, -0.9, 0], [-0.3, 0.1, -1]) }; } },
  wSmycz: { base: 'k35', ramie: (P) => { P.armR = { to: [0.24, 1.0, 0.26], pole: [-0.7, -1, 0.3], handM: palm(1, [0.9, -0.35, 0.1], [0, -0.2, -1]) }; } },
  wWozek: { base: 'k35', ramie: (P) => { for (const [k, s] of [['armL', -1], ['armR', 1]]) P[k] = { to: [0.4, 1.0, s * 0.17], pole: [-0.5, -1, s * 0.4], handM: palm(s, [0.5, -0.35, -s * 0.7], [0.2, -1, 0]) }; } },
  wReka: { base: 'k16', ramie: (P, u) => { P.armL = { to: [0.02 + 0.05 * S(TAU * u), 0.89, -0.3], pole: [-1, 0, -0.3], handM: palm(-1, [0.05, -1, -0.12], [0, 0.05, 1]) }; } },
  // Gesty nakładane na chód: z opuszczonych rąk do opuszczonych.
  gZegarek: { dur: 2.8, n: 34, once: true, f: (t, d) => { const P = zgin(spokoj(), 0, 0.05 * on(t, 0.05, 0.3, 0.7, 0.95)), g = on(t, 0, 0.32, 0.68, 1), Z = P.armL; P.headAbs = mix(P.headAbs, [0.1, 0.5, 0.03], on(t, 0.12, 0.36, 0.66, 0.88)); P.armL = mix(Z, { to: [0.27, 1.2 + 0.008 * S(9 * t), -0.075], pole: [-0.1, -1, -0.75], handM: palm(-1, [0.22, 0.02, 1], [-0.35, -0.95, 0]) }, g); return P; } },
  gOkulary: { dur: 2.2, n: 28, once: true, f: (t, d) => { const P = spokoj(), g = on(t, 0, 0.36, 0.6, 1), Z = P.armR; P.headAbs = mix(P.headAbs, [-0.03, 0.12, 0], on(t, 0.1, 0.36, 0.6, 0.9)); P.armR = mix(Z, { to: [0.235, 1.475 + 0.012 * ramp(0.4, 0.52, t), 0.1], pole: [0.1, -1, 0.6], handM: palm(1, [-0.5, 0.82, -0.3], [-0.8, -0.5, -0.3]) }, g); return P; } },
  gKaszel: { dur: 2.6, n: 40, once: true, f: (t, d) => { const k = Math.max(0, S(TAU * 2.5 * clamp((t - 0.32) / 0.4))) * on(t, 0.3, 0.34, 0.68, 0.74), P = zgin(spokoj(), 0, 0.1 * on(t, 0.05, 0.3, 0.72, 0.95) + 0.07 * k), g = on(t, 0, 0.3, 0.74, 1), Z = P.armR; P.headAbs = mix(P.headAbs, [-0.22, 0.34 + 0.12 * k, 0], on(t, 0.08, 0.3, 0.74, 0.95)); P.armR = mix(Z, { to: [0.27, 1.475, -0.1], pole: [0.9, 0.15, 0.75], handM: palm(1, [-0.45, 0.2, -0.87], [-0.85, -0.2, 0.4]) }, g); return P; } },
  gSzelki: { dur: 2.6, n: 32, once: true, f: (t, d) => { const h = S(Math.PI * clamp((t - 0.36) / 0.28)), P = zgin(spokoj(), 0, 0.04 * on(t, 0.1, 0.34, 0.66, 0.9) - 0.07 * h), g = on(t, 0, 0.34, 0.68, 1); for (const [k, s] of [['armL', -1], ['armR', 1]]) P[k] = mix(P[k], { to: [0.2, 1.24 + 0.035 * h, s * 0.155], pole: [-0.35, -1, s * 0.55], handM: palm(s, [-0.45, 0.88, s * 0.05], [-0.88, -0.45, 0]) }, g); return P; } },
  gTorba: { dur: 4.6, n: 56, once: true, f: (t, d) => { const Z = spokoj(), Q = SCENY.pBag.f(t * 0.42, IDLE.dur), g = on(t, 0, 0.2, 0.8, 1), E = structuredClone(Z); for (const k of ['armL', 'armR', 'headAbs']) E[k] = mix(Z[k], Q[k], g); E.spine = mix(Z.spine, Q.spine, g); E.chest = mix(Z.chest, Q.chest, g); return E; } },
};
function laska(rows, stride) {
  const n = rows.length - 1, xA = stride * 0.275 + 0.1, mid = xA - stride * 0.31, dz = 0.03; return rows.map((P0, i) => { const P = structuredClone(P0), v = (i / n + 0.5) % 1, k = clamp((v - 0.62) / 0.38), x = v < 0.62 ? xA - stride * v : lerp(xA - stride * 0.62, xA, ease(k)), y = 0.012 + 0.055 * S(Math.PI * k), gx = 0.13 + 0.42 * (x - mid); P.armR = naLasce([x, y, 0.235 + dz], [gx, y + Math.sqrt(LASKA.len ** 2 - (x - gx) ** 2 - dz * dz), 0.235]); return P; });
}
const ramie = (rows, f, C = 1) => rows.map((P0, i) => { const P = structuredClone(P0), h = P.hip[1]; f(P, (i * C) / (rows.length - 1)); for (const k of ['armL', 'armR']) if (P[k].to !== P0[k].to && P[k].to[1] !== P0[k].to[1]) P[k].to = add(P[k].to, [P.hip[0], (h - 0.91) * 0.8, P.hip[2]]); return fix(P); });
export function make(d) {
  const q = SCENY[d.id]; if (q.base) { const c = klip(q.base); if (!c.low) return { ...d, dur: c.dur, gap: c.gap, once: false, fixed: true, rows: ramie(c.rows, q.ramie) }; return { ...d, stride: c.stride, dur: c.dur, gap: c.gap, ...(q.ramie ? { ...(c.cykle > 1 ? { cykle: c.cykle } : {}), rows: ramie(c.rows, q.ramie, c.cykle), low: ramie(c.low, q.ramie, c.cykle) } : { rows: laska(c.rows, c.stride), low: laska(c.low, c.stride * 0.55) }) }; }
  stoj(0); const dur = q.dur || IDLE.dur * Math.max(1, Math.round(9 / IDLE.dur)), rows = Array.from({ length: q.n + 1 }, (_, i) => fix(q.f(i / q.n, dur))); return { ...d, dur, gap: 0, once: !!q.once, fixed: d.kind !== 'siedzi', rows };
}
if (process.argv[1]?.endsWith('/ruch-sceny.mjs')) {
  const VERSION = ['./ruch.mjs', './bvh.mjs', '../src/people/rig.js'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\/\/ BEZ PRZELICZANIA[\s\S]*/, '')).join(), ids = process.argv.slice(2); // ten sam klucz co w ruch.mjs
  for (const d of list().filter((d) => d.file === '=sceny' && (!ids.length || ids.includes(d.id)))) {
    const m = make(d), r = check(m); r.bad = r.bad.filter((b) => !(d.id === 'pLace' && b.startsWith('w kucki'))); const line = `${m.dur.toFixed(1)} s, poślizg ${(r.slip * 100).toFixed(1)} cm/s, ręka ${r.inn.toFixed(2)}, skok ${r.jump.toFixed(1)}, noga ${r.bend.toFixed(2)}${r.bad.length ? ` | ${r.bad.join(', ')}` : ''}`; console.log(r.bad.length ? 'NIE' : 'OK ', d.id, line);
    writeFileSync(`${CACHE}${d.id}.json`, JSON.stringify({ key: createHash('md5').update(VERSION + JSON.stringify(d)).digest('hex'), clip: m, r, line }, (k, v) => (typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v)));
  }
}
