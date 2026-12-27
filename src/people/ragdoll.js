// Bezwładne ciało (ragdoll): 14 brył połączonych stawami z ograniczeniami, liczonych metodą XPBD (Müller i in., „Detailed Rigid Body Simulation with Extended Position Based Dynamics”, 2020).
// Sprawdzone gotowe silniki: Rapier (Apache 2.0, ok. 2 MB do pobrania) i cannon-es (MIT). Oba potrzebują własnej kopii bryły miasta, a tu ciało pyta wprost CollisionWorld,
// więc schody, rampy, niecki i ściany są te same co dla deski. Bez three.js: działa też w Node (scripts/ragdoll-test.mjs).
// Układ brył jest taki jak w rig.js w pozycji wyjściowej: +x przód, +y góra, +z prawa, człowiek 1,76 m; `s` skaluje całe ciało.
import { J } from './rig.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), SH = J.shoulderZ, HZ = J.hipZ;
// Bryły: środek masy, wymiary do momentu bezwładności, masa w kg.
const B = { pelvis: 0, spine: 1, chest: 2, head: 3, uaL: 4, uaR: 5, faL: 6, faR: 7, thL: 8, thR: 9, shL: 10, shR: 11, ftL: 12, ftR: 13 };
const BODY = [[[0, 0.96, 0], [0.18, 0.18, 0.32], 11], [[0, 1.1, 0], [0.18, 0.18, 0.3], 9], [[0, 1.31, 0], [0.2, 0.28, 0.36], 16], [[0.01, 1.6, 0], [0.2, 0.26, 0.18], 5.5]];
for (const z of [-SH, SH]) BODY.push([[0, 1.27, z], [0.12, 0.3, 0.12], 2.6]); for (const z of [-SH, SH]) BODY.push([[0, 0.97, z], [0.11, 0.38, 0.11], 2.2]);
for (const z of [-HZ, HZ]) BODY.push([[0, 0.7, z], [0.16, 0.43, 0.16], 8.5]); for (const z of [-HZ, HZ]) BODY.push([[0, 0.3, z], [0.13, 0.41, 0.13], 3.8]); for (const z of [-HZ, HZ]) BODY.push([[0.05, 0.04, z], [0.26, 0.12, 0.13], 1.5]);
const N = BODY.length;
// Kość szkieletu → bryła; dłonie idą za przedramieniem.
export const KOSC = [0, 1, 2, 3, 4, 5, 6, 7, 6, 7, 8, 9, 10, 11, 12, 13];
// Stawy: bryła bliższa, dalsza, punkt. `zawias`: zakres kąta wokół osi z (łokieć i stopa w przód dodatnio, kolano w tył ujemnie). `stozek`: oś w układzie bliższej, kierunek dalszej, największy kąt, największy skręt.
// `poza`: odruch obronny (kąt zawiasu albo [skręt, w przód, w bok]), `sila`: jak mocno mięśnie do niego ciągną, w N·m na radian.
const STAWY = [
  { a: 0, b: 1, p: [0, J.spineY, 0], os: [0, 1, 0], dir: [0, 1, 0], max: 0.42, skret: 0.35, poza: [0, 0.18, 0], sila: 220 }, { a: 1, b: 2, p: [0, J.chestY, 0], os: [0, 1, 0], dir: [0, 1, 0], max: 0.42, skret: 0.4, poza: [0, 0.2, 0], sila: 200 },
  { a: 2, b: 3, p: [0, J.neckY, 0], os: [0.1, 1, 0], dir: [0, 1, 0], max: 0.62, skret: 0.9, poza: [0, 0.35, 0], sila: 45 },
  ...[-1, 1].map((s, i) => ({ a: 2, b: 4 + i, p: [0, J.shoulderY, s * SH], os: [0.55, -0.3, s * 0.78], dir: [0, -1, 0], max: 1.75, skret: 1.3, poza: [0, -0.95, s * -0.55], sila: 45 })),
  ...[-1, 1].map((s, i) => ({ a: 4 + i, b: 6 + i, p: [0, J.elbowY, s * SH], zawias: [0.04, 2.45], poza: 1.15, sila: 25 })),
  ...[-1, 1].map((s, i) => ({ a: 0, b: 8 + i, p: [0, J.hipY, s * HZ], os: [0.62, -0.78, s * 0.16], dir: [0, -1, 0], max: 1.12, skret: 0.6, poza: [0, -0.5, s * -0.12], sila: 90 })),
  ...[-1, 1].map((s, i) => ({ a: 8 + i, b: 10 + i, p: [0, J.kneeY, s * HZ], zawias: [-2.4, -0.02], poza: -0.75, sila: 60 })),
  ...[-1, 1].map((s, i) => ({ a: 10 + i, b: 12 + i, p: [0, J.ankleY, s * HZ], zawias: [-0.85, 0.35], poza: -0.25, sila: 15 })),
];
// Punkty ciała, które dotykają ziemi i ścian: bryła, miejsce, promień.
export const PKT = [[0, [-0.02, 0.93, -0.08], 0.105], [0, [-0.02, 0.93, 0.08], 0.105], [1, [0, 1.08, 0], 0.115], [2, [0.02, 1.27, -0.07], 0.115], [2, [0.02, 1.27, 0.07], 0.115], [2, [-0.015, 1.39, -0.1], 0.08], [2, [-0.015, 1.39, 0.1], 0.08], [3, [0.02, 1.62, 0], 0.1], [3, [-0.02, 1.6, 0], 0.1]];
for (const [i, z] of [[0, -SH], [1, SH]]) PKT.push([4 + i, [0, 1.39, z], 0.06], [6 + i, [0, J.elbowY, z], 0.045], [6 + i, [0, 0.89, z], 0.035], [6 + i, [0.01, 0.78, z], 0.03]);
for (const [i, z] of [[0, -HZ], [1, HZ]]) PKT.push([8 + i, [0, 0.72, z], 0.075], [10 + i, [0.01, 0.5, z], 0.058], [10 + i, [-0.01, 0.28, z], 0.05], [12 + i, [-0.045, 0.035, z], 0.035], [12 + i, [0.15, 0.03, z], 0.03]);
PKT.push([0, [-0.02, 0.93, 0], 0.105]); // środek bioder: bez niego róg cienkiego słupka wchodził między dwa boczne punkty
// Części, które nie mogą się przeniknąć: para punktów i najmniejszy odstęp ich środków.
const PARY = [[[6, [0, 0.8, -SH]], [0, [0, 0.95, 0]], 0.2], [[7, [0, 0.8, SH]], [0, [0, 0.95, 0]], 0.2], [[6, [0, 0.8, -SH]], [2, [0, 1.27, 0]], 0.19], [[7, [0, 0.8, SH]], [2, [0, 1.27, 0]], 0.19], [[6, [0, 1.12, -SH]], [1, [0, 1.12, 0]], 0.17], [[7, [0, 1.12, SH]], [1, [0, 1.12, 0]], 0.17],
  [[10, [0, 0.5, -HZ]], [11, [0, 0.5, HZ]], 0.13], [[10, [0, 0.2, -HZ]], [11, [0, 0.2, HZ]], 0.11], [[12, [0.04, 0.04, -HZ]], [13, [0.04, 0.04, HZ]], 0.11], [[6, [0, 0.82, -SH]], [3, [0.01, 1.6, 0]], 0.16], [[7, [0, 0.82, SH]], [3, [0.01, 1.6, 0]], 0.16], [[10, [0, 0.5, -HZ]], [2, [0, 1.27, 0]], 0.24], [[11, [0, 0.5, HZ]], [2, [0, 1.27, 0]], 0.24]];

// Ile grubości ubrania dochodzi na danej bryle (razy `ubranie`): na stopach nic, bo podeszwa jest już w promieniu.
const GRUBO = BODY.map((_, i) => (i > 11 ? 0.5 : i > 9 ? 1.4 : i === 3 ? 1.1 : 1));
// `ubranie` to jedna liczba albo dziewięć, po jednej na część ciała (grubosc.js); CZESC: bryła → część.
export const CZESC = BODY.map((_, i) => (i < 4 ? i : 4 + ((i - 4) >> 1))); const grub = (u, i) => (typeof u === 'number' ? u * GRUBO[i] : u[CZESC[i]]), przyRece = (u, tulow) => (typeof u === 'number' ? u : u[tulow] * 0.8 + u[5] * 0.5);

// ---------- wektory i kwaterniony ----------
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rot = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const inv = (q) => [-q[0], -q[1], -q[2], q[3]], qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qnorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l; return q; }, about = (u, a) => { const s = Math.sin(a / 2); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(a / 2)]; };
export const slerp = (a, b, t) => { let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], k = 1; if (c < 0) { c = -c; k = -1; } if (c > 0.9995) return qnorm([0, 1, 2, 3].map((i) => a[i] + (b[i] * k - a[i]) * t)); const h = Math.acos(c), s = Math.sin(h), p = Math.sin((1 - t) * h) / s, r = (Math.sin(t * h) / s) * k; return [0, 1, 2, 3].map((i) => a[i] * p + b[i] * r); };
// Kwaternion z macierzy 3×4 kości (wiersze) i odwrotnie.
export function quatOf(D, o) {
  const m = (r, c) => D[o + r * 4 + c], t = m(0, 0) + m(1, 1) + m(2, 2); let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4]; } else if (m(0, 0) > m(1, 1) && m(0, 0) > m(2, 2)) { const s = Math.sqrt(1 + m(0, 0) - m(1, 1) - m(2, 2)) * 2; q = [s / 4, (m(0, 1) + m(1, 0)) / s, (m(0, 2) + m(2, 0)) / s, (m(2, 1) - m(1, 2)) / s]; }
  else if (m(1, 1) > m(2, 2)) { const s = Math.sqrt(1 + m(1, 1) - m(0, 0) - m(2, 2)) * 2; q = [(m(0, 1) + m(1, 0)) / s, s / 4, (m(1, 2) + m(2, 1)) / s, (m(0, 2) - m(2, 0)) / s]; } else { const s = Math.sqrt(1 + m(2, 2) - m(0, 0) - m(1, 1)) * 2; q = [(m(0, 2) + m(2, 0)) / s, (m(1, 2) + m(2, 1)) / s, s / 4, (m(1, 0) - m(0, 1)) / s]; } return qnorm(q);
}

const ZIEMIA = 0.5, G = 9.81, POZA = STAWY.map((s) => (typeof s.poza === 'number' ? about([0, 0, 1], s.poza) : qmul(about([0, 1, 0], s.poza[0]), qmul(about([0, 0, 1], -s.poza[1]), about([1, 0, 0], s.poza[2]))))); // ZIEMIA: tarcie ubrania o chodnik

export class Ragdoll {
  // world: CollisionWorld (floor, slope, hits, move). pose: 16 macierzy 3×4 z solve() albo ze siatki w układzie postaci, root = { x, y, z, ang } jak w tłumie (przód = cos ang, sin ang w x, z), s = wzrost / 1,76.
  // ubranie: o ile metrów siatka z ubraniem odstaje od samego ciała (promieni w PKT).
  constructor(world, pose, root, s = 1, v = [0, 0, 0], ubranie = 0) {
    this.ubranie = ubranie; this.W = world; this.s = s; this.t = 0; this.still = 0; this.tone = 1; const R = about([0, 1, 0], -root.ang), at = [root.x, root.y, root.z];
    this.b = BODY.map(([c, d, m], i) => {
      const k = KOSC.indexOf(i), q = qmul(R, quatOf(pose, k * 12)), w = [0, 1, 2].map((r) => pose[k * 12 + r * 4] * c[0] + pose[k * 12 + r * 4 + 1] * c[1] + pose[k * 12 + r * 4 + 2] * c[2] + pose[k * 12 + r * 4 + 3]), x = rot(R, w.map((z) => z * s)).map((z, j) => z + at[j]), I = [d[1] ** 2 + d[2] ** 2, d[0] ** 2 + d[2] ** 2, d[0] ** 2 + d[1] ** 2].map((z) => 1 / ((m * z * s * s * 1.6) / 12)); // 1,6: mięśnie i ubranie, spokojniejszy ruch lekkich części
      return { c, x, q, px: [...x], pq: [...q], v: [...v], w: [0, 0, 0], im: 1 / m, I };
    });
  }
  // Punkt ciała (miejsce w pozycji wyjściowej) w świecie.
  ramie(b, p) { const c = b.c, s = this.s; return rot(b.q, [(p[0] - c[0]) * s, (p[1] - c[1]) * s, (p[2] - c[2]) * s]); }
  punkt(i, p) { const b = this.b[i], r = this.ramie(b, p); return [b.x[0] + r[0], b.x[1] + r[1], b.x[2] + r[2]]; }
  // Pchnięcie bryły w punkcie: zmiana pędu w kg·m/s.
  push(i, p, J3) { const b = this.b[i], r = this.ramie(b, p); for (let k = 0; k < 3; k++) b.v[k] += J3[k] * b.im; const w = this.iw(b, cross(r, J3)); for (let k = 0; k < 3; k++) b.w[k] += w[k]; }
  iw(b, v) { const l = rot(inv(b.q), v); return rot(b.q, [l[0] * b.I[0], l[1] * b.I[1], l[2] * b.I[2]]); }
  // Obrót bryły o mały wektor.
  spin(b, w, k) { const q = b.q, h = k / 2, x = w[0] * h, y = w[1] * h, z = w[2] * h, [a, c, d, e] = q; q[0] = a + x * e + y * d - z * c; q[1] = c + y * e + z * a - x * d; q[2] = d + z * e + x * c - y * a; q[3] = e - x * a - y * c - z * d; qnorm(q); }
  // Poprawka położenia `d` (o ile ma się zbliżyć punkt B do punktu A); A = null: nieruchomy świat. Zwraca siłę (λ) do tarcia.
  pull(A, ra, Q, rb, d, soft = 0) {
    const c = len(d); if (c < 1e-9) return 0; const n = [d[0] / c, d[1] / c, d[2] / c]; let w = soft; let ia, ib; if (A) { ia = this.iw(A, cross(ra, n)); w += A.im + dot(cross(ra, n), ia); } ib = this.iw(Q, cross(rb, n)); w += Q.im + dot(cross(rb, n), ib); const l = c / w;
    for (let k = 0; k < 3; k++) { if (A) A.x[k] -= n[k] * l * A.im; Q.x[k] += n[k] * l * Q.im; } if (A) this.spin(A, ia, -l); this.spin(Q, ib, l); return l;
  }
  // Poprawka obrotu: wektor `d`, o który ma się obrócić B względem A.
  turn(A, Q, d, soft = 0) { const c = len(d); if (c < 1e-7) return; const n = [d[0] / c, d[1] / c, d[2] / c], ia = this.iw(A, n), ib = this.iw(Q, n), l = c / (dot(n, ia) + dot(n, ib) + soft); this.spin(A, ia, -l); this.spin(Q, ib, l); }
  // Kąt od n1 do n2 wokół n ma zostać w [lo, hi].
  limit(A, Q, n, n1, n2, lo, hi, soft = 0) { const f = Math.atan2(dot(cross(n1, n2), n), dot(n1, n2)), g = clamp(f, lo, hi), d = g - f; if (Math.abs(d) > 1e-5) this.turn(A, Q, [n[0] * d, n[1] * d, n[2] * d], soft); }

  step(dt) {
    dt = Math.min(dt, 0.05); if (!(dt > 0)) return; const n = Math.max(1, Math.ceil(dt / 0.0034)), h = dt / n; this.tone = Math.max(0.05, Math.min(1, 1.35 - 1.6 * this.t)); /* najpierw odruch obronny, potem ciało wiotczeje */ for (let i = 0; i < n; i++) this.sub(h); this.t += dt;
    let v = 0; for (let i = 0; i < 4; i++) v = Math.max(v, len(this.b[i].v)); this.v = v; this.still = v < 0.35 ? this.still + dt : 0; // leży, gdy ucichł tułów; ręka może jeszcze opadać
  }
  sub(h) {
    const { b, W, s } = this, tone = this.tone;
    for (const o of b) { o.v[1] -= G * h; for (let k = 0; k < 3; k++) { o.px[k] = o.x[k]; o.x[k] += o.v[k] * h; } o.pq[0] = o.q[0]; o.pq[1] = o.q[1]; o.pq[2] = o.q[2]; o.pq[3] = o.q[3]; this.spin(o, o.w, h); }
    STAWY.forEach((S, i) => { // stawy: najpierw granice i mięśnie, na końcu punkt zaczepienia
      const A = b[S.a], Q = b[S.b];
      if (tone > 0.01) { const r = qmul(qmul(A.q, POZA[i]), inv(Q.q)), z = r[3] < 0 ? -2 : 2; this.turn(A, Q, [r[0] * z, r[1] * z, r[2] * z], 1 / (S.sila * tone * tone * h * h)); }
      if (S.zawias) { const za = rot(A.q, [0, 0, 1]), zb = rot(Q.q, [0, 0, 1]); this.turn(A, Q, cross(zb, za)); this.limit(A, Q, rot(A.q, [0, 0, 1]), rot(A.q, [1, 0, 0]), rot(Q.q, [1, 0, 0]), S.zawias[0], S.zawias[1]); }
      else {
        const u = rot(A.q, S.u ??= unit(S.os)), d = rot(Q.q, S.dir), n = cross(u, d), l = len(n), f = Math.atan2(l, dot(u, d)); if (f > S.max && l > 1e-5) this.turn(A, Q, [(n[0] / l) * (S.max - f), (n[1] / l) * (S.max - f), (n[2] / l) * (S.max - f)]);
        const y1 = rot(A.q, [0, 1, 0]), y2 = rot(Q.q, [0, 1, 0]), m = [y1[0] + y2[0], y1[1] + y2[1], y1[2] + y2[2]], ml = len(m); if (ml > 0.5) { const e = [m[0] / ml, m[1] / ml, m[2] / ml], pr = (v) => { const k = dot(v, e); return unit([v[0] - e[0] * k, v[1] - e[1] * k, v[2] - e[2] * k]); }; this.limit(A, Q, e, pr(rot(A.q, [0, 0, 1])), pr(rot(Q.q, [0, 0, 1])), -S.skret, S.skret); }
      }
      const ra = this.ramie(A, S.p), rb = this.ramie(Q, S.p); this.pull(A, ra, Q, rb, [A.x[0] + ra[0] - Q.x[0] - rb[0], A.x[1] + ra[1] - Q.x[1] - rb[1], A.x[2] + ra[2] - Q.x[2] - rb[2]]);
    });
    for (const [[i, p], [j, q], r] of PARY) { const ra = this.ramie(b[i], p), rb = this.ramie(b[j], q), d = [0, 1, 2].map((k) => b[j].x[k] + rb[k] - b[i].x[k] - ra[k]), l = len(d), R = (i > 3 && i < 8 && j < 3 ? r + przyRece(this.ubranie, j) : r) * s; if (l < R && l > 1e-4) this.pull(b[i], ra, b[j], rb, d.map((v) => (v / l) * (R - l))); }
    // Ziemia i ściany. Zapamiętujemy styk, bo tarcie i brak odbicia liczy się z prędkości.
    const C = (this.styk ??= []); C.length = 0;
    for (const [i, p, r0] of PKT) {
      const o = b[i], r = r0 * s; let a = this.ramie(o, p), x = o.x[0] + a[0], y = o.x[1] + a[1], z = o.x[2] + a[2];
      if (W.hits(x, z, y - r, r, 2 * r, 0, 0.03)) { // bok bryły: cofnięcie do miejsca, w którym punkt jeszcze się mieści
        const bp = rot(o.pq, [(p[0] - o.c[0]) * s, (p[1] - o.c[1]) * s, (p[2] - o.c[2]) * s]), m = { x: o.px[0] + bp[0], z: o.px[2] + bp[2] }; W.move(m, x - m.x, z - m.z, y - r, r, 2 * r, 0.03); const d = [m.x - x, 0, m.z - z], l = len(d); if (l > 1e-5) { const k = Math.min(l, 0.05) / l, q = [d[0] * k, 0, d[2] * k], lam = this.pull(null, null, o, a, q); C.push({ o, p, n: [d[0] / l, 0, d[2] / l], lam }); a = this.ramie(o, p); x = o.x[0] + a[0]; y = o.x[1] + a[1]; z = o.x[2] + a[2]; }
      }
      const f = W.floor(x, z, y - r, 0.12), d = f + r + grub(this.ubranie, i) * s - y; if (d > 0) {
        const g = W.slope(x, z, f); let n3 = [0, 1, 0]; if (g) { const l = Math.hypot(g[0], 1, g[1]); n3 = [-g[0] / l, 1 / l, -g[1] / l]; } const k = Math.min(d * n3[1], 0.03), lam = this.pull(null, null, o, a, n3.map((v) => v * k)); C.push({ o, p, n: n3, lam });
      }
    }
    // Prędkości z przebytej drogi.
    for (const o of b) { const d = qmul(o.q, inv(o.pq)), k = (d[3] < 0 ? -2 : 2) / h; for (let j = 0; j < 3; j++) { o.v[j] = (o.x[j] - o.px[j]) / h; o.w[j] = d[j] * k; } const w = len(o.w); if (w > 28) for (let j = 0; j < 3; j++) o.w[j] *= 28 / w; }
    for (const c of C) {
      const { o, n } = c, r = this.ramie(o, c.p), w = cross(o.w, r), v = [o.v[0] + w[0], o.v[1] + w[1], o.v[2] + w[2]], vn = dot(v, n), t = [v[0] - n[0] * vn, v[1] - n[1] * vn, v[2] - n[2] * vn], vt = len(t), D = [0, 0, 0];
      if (vt > 1e-5) { const k = -Math.min(vt, (ZIEMIA * c.lam * o.im * 3) / h) / vt; for (let j = 0; j < 3; j++) D[j] += t[j] * k; } if (vn > 0) for (let j = 0; j < 3; j++) D[j] -= n[j] * vn; // ciało nie odbija się jak piłka
      const l = len(D); if (l < 1e-6) continue; const u = [D[0] / l, D[1] / l, D[2] / l], iu = this.iw(o, cross(r, u)), P = l / (o.im + dot(cross(r, u), iu)); for (let j = 0; j < 3; j++) { o.v[j] += u[j] * P * o.im; o.w[j] += iu[j] * P; }
    }
    const cisza = Math.exp(-h * (C.length ? 0.7 + 1.6 * clamp(this.t - 0.9, 0, 1.5) : 0.15)); for (const o of b) for (let k = 0; k < 3; k++) { o.w[k] *= cisza; if (C.length) o.v[k] *= 1 - (1 - cisza) * 0.6; } // na ziemi ruch gaśnie, więc ciało po przetoczeniu zostaje na ziemi
    const lep = Math.min(1, (1.5 + 8 * tone) * h); for (const S of STAWY) { const A = b[S.a], Q = b[S.b], d = [0, 1, 2].map((k) => (Q.w[k] - A.w[k]) * lep), l = len(d); if (l < 1e-6) continue; const u = d.map((v) => v / l), ia = this.iw(A, u), ib = this.iw(Q, u), P = l / (dot(u, ia) + dot(u, ib)); for (let k = 0; k < 3; k++) { A.w[k] += ia[k] * P; Q.w[k] -= ib[k] * P; } }
  }

  // Miejsce miednicy, kierunek od bioder do głowy (poziomo) i to, czym ciało leży do góry: przód > 0 = na plecach, < 0 = na brzuchu; `bok` > 0 = na lewym boku (prawa strona u góry).
  lezy() { const p = this.b[0], c = this.b[2], h = this.b[3], f = rot(c.q, [1, 0, 0]), z = rot(c.q, [0, 0, 1]); return { x: p.x[0], y: p.x[1], z: p.x[2], ku: Math.atan2(h.x[2] - p.x[2], h.x[0] - p.x[0]), pion: rot(c.q, [0, 1, 0])[1], przod: f[1], bok: z[1] }; }
  // Stan do mieszania z klipem: obroty 16 kości w świecie i położenie bioder.
  stan() { return { q: KOSC.map((i) => [...this.b[i].q]), hip: this.punkt(0, [0, J.hipY, 0]) }; }
}

// Dwa bezwładne ciała nie leżą jedno w drugim: rozsuwa tułowia, głowy i uda (sama poprawka położenia, bez dodawania pędu). Woła się raz na klatkę.
const GRUBE = [[0, [0, 0.95, 0], 0.17], [2, [0, 1.28, 0], 0.19], [3, [0, 1.6, 0], 0.12], [8, [0, 0.7, -HZ], 0.09], [9, [0, 0.7, HZ], 0.09]];
export function rozsun(A, C) {
  if (Math.abs(A.b[0].x[0] - C.b[0].x[0]) > 2.2 || Math.abs(A.b[0].x[2] - C.b[0].x[2]) > 2.2) return;
  for (const [i, p, r] of GRUBE) for (const [j, q, u] of GRUBE) {
    const a = A.punkt(i, p), c = C.punkt(j, q), d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = len(d), R = r * A.s + u * C.s; if (l >= R || l < 1e-4) continue; const n = d.map((v) => v / l), k = Math.min(0.03, (R - l) * 0.4), P = A.b[i], Q = C.b[j];
    C.pull(null, null, Q, C.ramie(Q, q), n.map((v) => v * k)); A.pull(null, null, P, A.ramie(P, p), n.map((v) => -v * k)); const w = dot(Q.v, n) - dot(P.v, n); if (w < 0) for (let m = 0; m < 3; m++) { Q.v[m] -= n[m] * w * 0.4; P.v[m] += n[m] * w * 0.4; }
  }
}

// Odsuwa ręce od tułowia o grubość ubrania: cała ręka obraca się w barku. S = stan w świecie (zmieniany), s = skala. Nagrania i pozy są dla szczupłej postaci. `ziemia` = wysokość, poniżej której ręka nie zejdzie przy odsuwaniu.
const REKA = [[1.12, 0.18], [0.97, 0.195], [0.82, 0.2]], TULOW = [[0, 0.95], [1, 1.12], [2, 1.27], [2, 1.36]];
export function odsunRece(S, s, ubranie, ziemia = -1e9) {
  const at = [], miejsce = (k) => { const [par, p] = STAW[k]; if (par < 0) return (at[k] = [...S.hip]); const c = STAW[par][1], d = rot(S.q[par], [(p[0] - c[0]) * s, (p[1] - c[1]) * s, (p[2] - c[2]) * s]), o = at[par] ?? miejsce(par); return (at[k] = [o[0] + d[0], o[1] + d[1], o[2] + d[2]]); }, pkt = (k, p) => { const c = STAW[k][1], d = rot(S.q[k], [(p[0] - c[0]) * s, (p[1] - c[1]) * s, (p[2] - c[2]) * s]), o = at[k] ?? miejsce(k); return [o[0] + d[0], o[1] + d[1], o[2] + d[2]]; };
  for (const [bark, z] of [[4, -SH], [5, SH]]) for (let n = 0; n < 3; n++) {
    at[bark + 2] = null; const A = miejsce(bark), w = [0, 0, 0]; let ile = 0;
    for (const [y, r] of REKA) { const P = pkt(bark + 2, [0, y, z]); for (const [t, h] of TULOW) { const T = pkt(t, [0, h, 0]), d = [P[0] - T[0], P[1] - T[1], P[2] - T[2]], l = len(d), R = (r + przyRece(ubranie, t)) * s; if (l >= R || l < 1e-4) continue; const e = [P[0] - A[0], P[1] - A[1], P[2] - A[2]], g = d.map((v) => (v / l) * (R - l)), c = cross(e, g), m = dot(e, e) || 1; for (let k = 0; k < 3; k++) w[k] += c[k] / m; ile++; } }
    if (!ile) break; const a = len(w) / ile * 1.4; if (a < 1e-4) break; const q = about(unit(w), Math.min(a, 0.5)); if (REKA.some(([y]) => { const P = pkt(bark + 2, [0, y, z]), h = A[1] + rot(q, [P[0] - A[0], P[1] - A[1], P[2] - A[2]])[1]; return h < P[1] && h < ziemia + 0.05 * s; })) break; for (const k of [bark, bark + 2, bark + 4]) S.q[k] = qmul(q, S.q[k]);
  }
  return S;
}

// Kość: rodzic i miejsce stawu, żeby z samych obrotów złożyć całe ciało bez rozciągania.
const STAW = [[-1, [0, J.hipY, 0]], [0, [0, J.spineY, 0]], [1, [0, J.chestY, 0]], [2, [0, J.neckY, 0]], ...[-SH, SH].map((z) => [2, [0, J.shoulderY, z]]), ...[-SH, SH].map((z, i) => [4 + i, [0, J.elbowY, z]]), ...[-SH, SH].map((z, i) => [6 + i, [0, J.wristY, z]]), ...[-HZ, HZ].map((z) => [0, [0, J.hipY, z]]), ...[-HZ, HZ].map((z, i) => [10 + i, [0, J.kneeY, z]]), ...[-HZ, HZ].map((z, i) => [12 + i, [0, J.ankleY, z]])];
// Obroty i biodra ze świata (stan) → 16 macierzy 3×4 w układzie postaci stojącej w `root`.
export function zapisz(S, root, s, out, o = 0) {
  const R = about([0, 1, 0], root.ang), hip = rot(R, [S.hip[0] - root.x, S.hip[1] - root.y, S.hip[2] - root.z]).map((v) => v / s), at = [], Q = [];
  STAW.forEach(([par, p], i) => {
    const q = (Q[i] = qmul(R, S.q[i])); if (par < 0) at[i] = hip; else { const c = STAW[par][1], d = rot(Q[par], [p[0] - c[0], p[1] - c[1], p[2] - c[2]]); at[i] = [at[par][0] + d[0], at[par][1] + d[1], at[par][2] + d[2]]; }
    const X = rot(q, [1, 0, 0]), Y = rot(q, [0, 1, 0]), Z = rot(q, [0, 0, 1]), t = rot(q, p), k = o + i * 12; for (let r = 0; r < 3; r++) { out[k + r * 4] = X[r]; out[k + r * 4 + 1] = Y[r]; out[k + r * 4 + 2] = Z[r]; out[k + r * 4 + 3] = at[i][r] - t[r]; }
  }); return out;
}
// 16 macierzy w układzie postaci → stan w świecie.
export function odczytaj(D, root, s) { const R = about([0, 1, 0], -root.ang), p = STAW[0][1], q = []; for (let i = 0; i < 16; i++) q.push(qmul(R, quatOf(D, i * 12))); const h = [0, 1, 2].map((r) => (D[r * 4] * p[0] + D[r * 4 + 1] * p[1] + D[r * 4 + 2] * p[2] + D[r * 4 + 3]) * s), w = rot(R, h); return { q, hip: [w[0] + root.x, w[1] + root.y, w[2] + root.z] }; }
export const miedzy = (A, C, t) => ({ q: A.q.map((q, i) => slerp(q, C.q[i], t)), hip: A.hip.map((v, i) => v + (C.hip[i] - v) * t) });
// Najniższy punkt ciała nad ziemią dla pozy w układzie postaci (y ziemi = 0): ujemny = ciało wchodzi w ziemię. Używa go fabryka klipów wstawania.
export function najnizej(D, ubranie = 0) { let m = 9; for (const [i, p, r] of PKT) { const k = KOSC.indexOf(i) * 12 + 4; m = Math.min(m, D[k] * p[0] + D[k + 1] * p[1] + D[k + 2] * p[2] + D[k + 3] - r - grub(ubranie, i)); } return m; }
