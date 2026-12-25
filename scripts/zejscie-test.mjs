// Zejście z deski do ręki: płynność, stopy przy ziemi, dłoń na desce, przerwanie ruchem, warunki. Bez przeglądarki.
import { WAYS, run } from './cialo-proby.mjs';
import { body, fromBones, over } from './cialo.mjs';
import { Carry, canCarry, TIME } from '../src/skate/carry.js';
import { solve, ROW } from '../src/people/rig.js';
import { Mover } from '../src/player/movement.js';
import { Stride } from '../src/player/stride.js';
import { Legs } from '../src/player/legs.js';

const DT = 1 / 60, cm = (v) => (v * 100).toFixed(1);
const flat = { move(p, dx, dz) { p.x += dx; p.z += dz; }, floor: () => 0, hits: () => false, slope: () => null, findFree: (x, z) => ({ x, z }) };
// Jazda → zejście → stanie albo chód. go: wejście gracza od chwili `at` po zejściu; look: obrót kamery względem jazdy.
export function dismount({ v = 0, way = '', at = 9, look = 0, time = 2, fast = false, bare = false, each = null, stay = 0.8 }) { // bare: ten sam chód bez deski, do porównania nóg w biegu
  const { s, r, F } = run({ v, time: stay, ...WAYS[way], each: each && ((s, r, t) => each({ s, r, t })) }), C = new Carry(), can = canCarry(s); r.handOver(C, s);
  const m = new Mover(flat); m.teleport(s.x, s.z, s.dir + look, 0); m.vx = -Math.sin(s.dir) * v; m.vz = -Math.cos(s.dir) * v; const st = new Stride(), legs = new Legs(flat); legs.reset?.(); const out = [], pre = F.slice(-8).map((f) => ({ data: f.data, pre: true }));
  for (let t = 0; t < time; t += DT) {
    const go = { fwd: t >= at ? 1 : 0, side: 0, up: 0, fast }; C.step(DT, !!go.fwd); m.update(go, DT); st.update(m, DT); legs.update(m, st, DT); const yaw = legs.yaw + Math.PI / 2, sway = Math.sin(Math.PI * st.s) * legs.go, W = legs.pose(m, st, 0), P = bare ? W : C.pose(W, yaw, sway), d = new Float32Array(ROW * 4); solve(P, d); each?.({ s, r, t: 0.8 + t, me: m, yaw, sway, C, d, dt: DT }); out.push({ t, data: d, yaw, q: C.board(yaw, sway), x: m.x, z: m.z, grip: C.grip });
  }
  return { out, pre, C, can, s, r };
}
// Jak głęboko udo, goleń lub kostka wchodzi w blat (m).
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function through(f) { const P = fromBones(f.data), w = cross(f.q.up, f.q.fwd); let m = 0; for (const s of ['L', 'R']) for (const [a, b, r] of [['kn', 'ft', 0.05], ['hip', 'kn', 0.07]]) for (let i = 0; i <= 10; i++) { const d = sub(P[a + s].map((v, j) => v + ((P[b + s][j] - v) * i) / 10), f.q.mid), side = Math.abs(dot(d, w)); if (Math.abs(dot(d, f.q.fwd)) < 0.4 && side < 0.1 + r) m = Math.max(m, Math.min(r - Math.abs(dot(d, f.q.up)), 0.1 + r - side)); } return m; }
export function check(ok) {
  for (const way of ['', 'goofy', 'switch']) for (const [n, o] of Object.entries({ 'z miejsca': {}, 'z wolnej jazdy': { v: 1.5 }, 'z jazdy 3 m/s': { v: 3 }, 'przerwane chodem': { at: 0.12 }, 'przerwane biegiem': { v: 2, at: 0.05, fast: true }, 'kamera w prawo': { look: -1.2 }, 'kamera w lewo': { look: 1.2 }, 'kamera w tył': { look: 3 }, 'z pozy z deską': { stay: 19 }, 'z pozy, przerwane chodem': { stay: 19, at: 0.12 }, 'w trakcie podnoszenia': { stay: 16.9 }, 'z pozy, kamera w bok': { stay: 19, look: 1.2 } })) {
    const { out, pre, can } = dismount({ ...o, way }), P = [...pre, ...out].map((f) => fromBones(f.data)), B = body(P), run6 = o.fast ? over(body(dismount({ ...o, way, bare: true }).out.map((f) => fromBones(f.data)))) : {}, w = Object.entries(over(B)).filter(([k, [v, i]]) => !(o.stay && i < pre.length + 6 && ['unos', 'głowa'].includes(k)) /* ręce celowo nad głową */ && !(/^[va][KS]$/.test(k) && v <= (run6[k]?.[0] ?? 0) * 1.05)), low = Math.min(...out.map((f) => Math.min(...['L', 'R'].map((k) => fromBones(f.data)['ft' + k][1])))), miss = Math.max(...out.filter((f) => f.t > TIME).map((f) => Math.hypot(...fromBones(f.data).wrR.map((v, i) => v - f.q.nose[i])))), ground = Math.min(...out.map((f) => Math.min(f.q.nose[1], 2 * f.q.mid[1] - f.q.nose[1])));
    const cut = Math.max(...out.map(through)); let slip = 0; for (let i = 1; i < out.length; i++) for (const k of ['nose', 'mid']) slip = Math.max(slip, Math.hypot(...out[i].q[k].map((v, j) => v - out[i - 1].q[k][j])) / DT);
    let head = 9; for (const f of out) { const Q = fromBones(f.data), w = cross(f.q.up, f.q.fwd), c = Q.neck.map((v, i) => v + (Q.top[i] - v) * 0.6), d = sub(c, f.q.mid), [l, h, b] = [f.q.fwd, f.q.up, w].map((a) => Math.abs(dot(a, d))); head = Math.min(head, Math.hypot(Math.max(0, l - 0.4), Math.max(0, h - 0.02), Math.max(0, b - 0.1))); } // środek głowy do blatu
    ok(`zejście ${n}${way ? ', ' + way : ''}`, can && !w.length && low > 0.06 && miss < 0.13 && ground > 0.02 && slip < 6 && cut < 0.01 && head > 0.1, `${w.map(([k, [v, i]]) => `${k} ${v.toFixed(2)} @${((i - pre.length) * DT).toFixed(2)}`).join('  ') || 'w ludzkich granicach'}; noga w desce ${cm(cut)}, środek głowy od blatu ${cm(head)}, kostka najniżej ${cm(low)}, dłoń od nosa ${cm(miss)}, deska nad ziemią ${cm(ground)} cm, najszybciej ${slip.toFixed(1)} m/s`);
  }
}
if (process.argv[1].endsWith('zejscie-test.mjs')) { let bad = 0; check((n, v, x = '') => { if (!v) bad++; console.log(v ? 'OK  ' : 'BŁĄD', n, x); }); console.log(bad ? `\nBłędy: ${bad}` : '\nZejście z deski jest płynne.'); process.exit(bad ? 1 : 0); }
