// Zejście z deski i niesienie jej w dłoni. Nogi od pierwszej klatki prowadzi zwykły chód (player/legs.js), więc sterowanie na nic nie czeka;
// tu dochodzi tylko przejście z ostatniej pozy na desce i deska wybita z ogona prosto do prawej dłoni. Bez three.js, więc sprawdza to tester.
import { solve, ROW, J, add, sub, mul, dot, cross, norm, app, ry } from '../people/rig.js';
import { onStairs } from './stand.js';
import { footing } from './parked.js';

const FREE = [0.2, 0.25], DOWN = 0.6, FRONT = [1.5, 0.1, 0.35], OUT = [0.18, 0.18]; // s: deska znad głowy do boku; w którą stronę wychyla się jej wolny koniec po drodze
export const TIME = 0.62, FAST = 3.5; // s: całe zejście; m/s: szybciej deska odjeżdża sama, a gracz z niej zbiega
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), mm = (A, B) => B.map((c) => app(A, c)), T = (M) => [0, 1, 2].map((i) => [M[0][i], M[1][i], M[2][i]]);
const HALF = 0.4, HOLD = [0.03, 0.9, 0.29]; // połowa deski; miejsce nosa deski w dłoni względem postaci (przód, góra, prawo)

// Tor deski do ręki (s, m): najpierw wychodzi spod nóg w prawo, potem nos idzie w górę, więc goleń ma wolne miejsce.
export const WAY = { out: [0, 0.236], arc: 0.09, up: [0.118, 0.322], side: [0.133, 0.152], yaw: 0.33, lift: 0.294 };
// Można zejść z deską w dłoni: płasko, z miejscem na stopy, bez schodów obok. W innym razie zostaje szybkie przejście.
export function canCarry(s) {
  if (s.state !== 'roll' || s.man || s.rev || Math.abs(s.v) > FAST || !footing(s.world, s.x, s.z, s.y)) return false;
  for (const r of [0.5, 1]) for (let k = 0; k < 8; k++) { const x = s.x + Math.cos(k * 0.785) * r, z = s.z + Math.sin(k * 0.785) * r, f = s.world.floor(x, z, s.y, 0.3); if (onStairs(s.world, x, z, f) || (r < 1 && !(Math.abs(f - s.y) < 0.2))) return false; }
  return true;
}
// Kąty głowy względem klatki, odczytane z kości.
export const headOn = (d) => angles(mm(T(rot(d, 2)), rot(d, 3)));
// Macierz kości z tablicy → kolumny obrotu; punkt kości w układzie postaci.
const rot = (d, k) => [0, 1, 2].map((c) => [d[k * 12 + c], d[k * 12 + 4 + c], d[k * 12 + 8 + c]]), at = (d, k, p) => [0, 4, 8].map((r) => d[k * 12 + r] * p[0] + d[k * 12 + r + 1] * p[1] + d[k * 12 + r + 2] * p[2] + d[k * 12 + r + 3]);
export const angles = (M) => [Math.atan2(-M[0][2], M[0][0]), -Math.asin(clamp(M[0][1], -1, 1)), Math.atan2(-M[2][1], M[1][1])]; // odwrotność euler() z rig.js
const bend = (a, m, b) => { const d = norm(sub(b, a)), v = sub(m, a), q = sub(v, mul(d, dot(v, d))); return Math.hypot(...q) > 0.01 ? norm(q) : null; }; // w którą stronę zgięty jest łokieć albo kolano
export function read(d) {
  const o = { hip: at(d, 0, [0, J.hipY, 0]), pelvis: angles(rot(d, 0)), spine: angles(mm(T(rot(d, 0)), rot(d, 1))), chest: angles(mm(T(rot(d, 1)), rot(d, 2))), head: angles(rot(d, 3)) };
  for (const [n, s, k] of [['L', -1, 0], ['R', 1, 1]]) { const z = s * J.shoulderZ, w = at(d, 8 + k, [0, J.wristY, z]), f = at(d, 14 + k, [0, J.ankleY, s * J.hipZ]);
    o[`h${n}`] = w; o[`H${n}`] = rot(d, 8 + k); o[`e${n}`] = bend(at(d, 4 + k, [0, J.shoulderY, z]), at(d, 6 + k, [0, J.elbowY, z]), w); o[`f${n}`] = f; o[`F${n}`] = rot(d, 14 + k); o[`k${n}`] = bend(at(d, 10 + k, [0, J.hipY, s * J.hipZ]), at(d, 12 + k, [0, J.kneeY, s * J.hipZ]), f); }
  return o;
}
export const v3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), turn = (a, b, k) => a.map((v, i) => v + wrap(b[i] - v) * k);
export const m3 = (A, B, k) => { const X = norm(v3(A[0], B[0], k)), y = v3(A[1], B[1], k), Y = norm(sub(y, mul(X, dot(X, y)))); return [X, Y, cross(X, Y)]; };

export class Carry {
  constructor() { this.on = false; this.buf = new Float32Array(ROW * 4); this.hand = null; }
  // data: kości jeźdźca, yaw: obrót jego postaci w świecie, board: { p, yaw } deski względem miejsca jazdy. Zwrot w drugą stronę nie zmienia deski, bo jest symetryczna.
  // way: kierunek jazdy; z niego wiadomo, która stopa stoi z tyłu, na ogonie.
  start(data, yaw, board, way = yaw, high = null) { const was = read(data), a = yaw - way, far = (p) => p[0] * Math.cos(a) + p[2] * Math.sin(a); Object.assign(this, { on: true, t: 0, was, yaw0: yaw, board0: board, back: far(was.fL) < far(was.fR) ? 'L' : 'R', quick: false, high: high && this.held(high, was, yaw, board.p) }); }
  // Zejście z pozy z deską nad głową: prawa dłoń od początku trzyma swój koniec deski. high: { fwd, up } deski w świecie.
  held(high, was, yaw, p) {
    const R = ry(-yaw), q = (v) => app(R, v), m = q(p); let d = q(high.fwd); const end = (k) => add(m, mul(d, k * HALF)), near = (k) => Math.hypot(...sub(was.hR, end(k))); if (near(-1) < near(1)) d = mul(d, -1); const nose = end(1); return { d, u: q(high.up), nose, off: sub(was.hR, nose) };
  }
  stop() { this.on = false; this.was = null; this.high = null; }
  get done() { return this.on && this.t >= TIME; }
  get grip() { return !this.on ? 0 : this.high ? 1 : ease((this.t - 0.1) / 0.36); }
  // Gracz rusza: przejście kończy się szybciej, ale bez przeskoku.
  step(dt, moving) { if (!this.on) return; if (moving) this.quick = true; this.t += dt * (this.quick && !this.high && this.t < TIME ? 1.15 : 1); }
  // Deska w układzie postaci (x przód, y góra, z prawo): ogon zostaje przy ziemi, nos idzie w górę do dłoni, potem deska wisi przy nodze.
  board(yaw, sway = 0) {
    if (this.high) { // znad głowy łukiem przed ciałem do prawego boku; blat obraca się po drodze do nogi
      const H = this.high, u = clamp(this.t / DOWN), e = ease(u), R = ry(wrap(this.yaw0 - yaw) * (1 - e)), d1 = [Math.sin(0.1), Math.cos(0.1), 0], a = mul(H.d, -1), b = mul(d1, -1), m = FRONT, d = mul(norm(a.map((v, i) => (1 - e) ** 2 * v + 2 * e * (1 - e) * m[i] + e * e * b[i])), -1), side = Math.sin(Math.PI * e);
      const nose1 = [HOLD[0] + 0.16 * sway, HOLD[1], HOLD[2]], nose = v3(H.nose, nose1, e); nose[0] += OUT[0] * side; nose[2] += OUT[1] * side;
      const K = norm([1, 1, 1]), roll = (d, n) => { const r = norm(sub(K, mul(d, dot(K, d)))); return Math.atan2(dot(cross(r, n), d), dot(r, n)); }, r0 = roll(H.d, H.u), r1 = roll(d1, [0, 0, -1]), ang = r0 + wrap(r1 - r0) * e, ref = norm(sub(K, mul(d, dot(K, d)))), n = add(mul(ref, Math.cos(ang)), mul(cross(d, ref), Math.sin(ang)));
      return { mid: app(R, sub(nose, mul(d, HALF))), nose: app(R, nose), fwd: app(R, d), up: app(R, n) }; // tor w układzie ciała, które samo obraca się do kierunku marszu
    }
    const t = this.t, B = this.board0, c = Math.cos(yaw - 0), s = Math.sin(yaw), px = B.p[0] * c - B.p[2] * s, pz = B.p[0] * s + B.p[2] * c; let a = wrap(B.yaw - yaw); a -= Math.PI * Math.round(a / Math.PI);
    const e = ease(t / 0.4), up = ease((t - WAY.up[0]) / WAY.up[1]) * (Math.PI / 2 - 0.1), side = ease((t - WAY.side[0]) / WAY.side[1]), yw = a * (1 - ease(t / WAY.yaw)), lift = ease((t - WAY.lift) / 0.24), out = ease((t - WAY.out[0]) / WAY.out[1]), arc = WAY.arc * Math.sin(Math.PI * clamp((t - WAY.out[0]) / 0.42)) ** 2, nose = [HOLD[0] + 0.16 * sway, HOLD[1], HOLD[2]];
    const d = [Math.cos(up) * Math.cos(yw), Math.sin(up), -Math.cos(up) * Math.sin(yw)], f = [Math.cos(a), 0, -Math.sin(a)], tail0 = [px - f[0] * HALF, B.p[1], pz - f[2] * HALF], tail1 = sub(nose, mul(d, 2 * HALF)), tail = [lerp(tail0[0], tail1[0], e), lerp(tail0[1], Math.max(tail1[1], 0.06), lift), lerp(tail0[2], tail1[2], out) + arc];
    const n0 = norm(sub([0, 1, 0], mul(d, d[1]))), z = [0, 0, -1], n1 = norm(sub(z, mul(d, dot(z, d)))), ang = Math.atan2(dot(cross(n0, n1), d), dot(n0, n1)) * side, n = add(mul(n0, Math.cos(ang)), mul(cross(d, n0), Math.sin(ang))); // blat od strony nogi, kółka na zewnątrz
    return { mid: add(tail, mul(d, HALF)), nose: add(tail, mul(d, 2 * HALF)), fwd: d, up: n };
  }
  // P: poza chodu z legs.js w układzie postaci o kierunku yaw (rad, obrót siatki). Zwraca pozę z deską.
  pose(P, yaw, sway = 0) {
    if (!this.on) return P; solve(P, this.buf); const W = read(this.buf), t = this.t, S = this.was, q = this.board(yaw, sway), g = this.grip, out = { ...P };
    const catchIt = ease((t - 0.36) / 0.12), wait = [HOLD[0] + 0.16 * sway + 0.04, HOLD[1] + 0.09, HOLD[2] + 0.01], grab = v3(wait, add(add(q.nose, mul(q.fwd, -0.02)), [-0.02, 0.085, 0.015]), catchIt), // dłoń czeka przy biodrze i łapie nos, gdy deska wstanie
      Hg = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], arm = (n, to, H, e, k = 1) => ({ fwd: (P[`arm${n}`].fwd ?? 0) * k, up: (P[`arm${n}`].up ?? 0) * k, to, pole: add(e ?? [-0.8, -0.3, 0], [0, 0, n === 'L' ? -0.02 : 0.02]), handM: H });
    if (t < TIME && S) {
      const all = wrap(this.yaw0 - yaw), k = ease(t / (this.high ? 0.56 : 0.34 + 0.2 * Math.abs(all) / Math.PI)), D = all * (1 - k), R = ry(D), r = (v) => app(R, v), /* całe ciało obraca się do kierunku marszu, więc nogi się nie krzyżują */ M = (m) => m.map(r), foot = (n) => { const late = n === this.back ? 0.12 : 0, u = clamp((t - late) / 0.4), e = ease(u), w = W[`f${n}`], p = v3(r(S[`f${n}`]), w, e); p[1] += 0.07 * Math.sin(Math.PI * u); return { p, R: m3(M(S[`F${n}`]), W[`F${n}`], e), pole: norm(v3(S[`k${n}`] ? r(S[`k${n}`]) : [1, 0, 0], W[`k${n}`] ?? [1, 0, 0], e)) }; }; // tylna stopa jeszcze dociska ogon
      out.hip = v3(r(S.hip), W.hip, k); out.hip[1] -= 0.05 * Math.sin(Math.PI * clamp(t / 0.3)); out.pelvis = turn([S.pelvis[0] + all, S.pelvis[1], S.pelvis[2]], W.pelvis, k); out.spine = turn(S.spine, W.spine, k); out.chest = turn(S.chest, W.chest, k); out.headAbs = turn([S.head[0] + all, S.head[1], S.head[2]], W.head, k); out.headAbs[1] += 0.4 * Math.sin(Math.PI * clamp(t / 0.45)); // zerka na deskę
      out.footL = foot('L'); out.footR = foot('R');
      for (const n of ['L', 'R']) out[`arm${n}`] = arm(n, v3(r(S[`h${n}`]), W[`h${n}`], k), m3(M(S[`H${n}`]), W[`H${n}`], k), norm(v3(S[`e${n}`] ? r(S[`e${n}`]) : [-1, 0, 0], W[`e${n}`] ?? [-1, 0, 0], k)), k);
      if (this.high) { const o = Math.sin(Math.PI * k); out.armL.to[0] += FREE[0] * o; out.armL.to[2] -= FREE[1] * o; } // wolna ręka opada łukiem na zewnątrz, nie przy barku
    }
    if (this.high) { const e = ease(t / DOWN), off = v3(app(ry(wrap(this.yaw0 - yaw) * (1 - e)), this.high.off), add(mul(q.fwd, -0.02), [-0.02, 0.085, 0.015]), e), A = out.armR.to ? out.armR : arm('R', W.hR, W.HR, W.eR); out.armR = { ...A, to: add(q.nose, off), pole: norm(v3(A.pole, [-0.8, -0.2, 0.5], e)), handM: m3(A.handM, Hg, e) }; return out; }
    const A = out.armR.to ? out.armR : arm('R', W.hR, W.HR, W.eR), pole = norm(v3(A.pole, [-0.8, -0.2, 0.5], g)); out.armR = { to: v3(A.to, grab, g), pole, handM: m3(A.handM, Hg, g) }; // prawa dłoń łapie nos deski
    return out;
  }
}
