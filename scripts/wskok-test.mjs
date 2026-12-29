// Wejście na deskę z marszu, biegu i postoju: ciągłość z chodem, stopy na ziemi i na blacie, tor rzuconej deski, granice ruchu człowieka. Bez przeglądarki.
//   node scripts/wskok-test.mjs [część nazwy]
import * as THREE from 'three';
import { body, fromBones, over, LIMITS } from './cialo.mjs';
import { Carry } from '../src/skate/carry.js';
import { Rider } from '../src/skate/rider.js';
import { Skater, LEVELS } from '../src/skate/skater.js';
import { przed, daleko, kiedy } from '../src/skate/wskok.js';
import { Mover } from '../src/player/movement.js';
import { Stride } from '../src/player/stride.js';
import { Legs } from '../src/player/legs.js';
import { solve, ROW, J } from '../src/people/rig.js';

const DT = 1 / 60, cm = (v) => (v * 100).toFixed(1), hyp = Math.hypot, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const flat = { move(p, dx, dz) { p.x += dx; p.z += dz; }, floor: () => 0, hits: () => false, slope: () => null, findFree: (x, z) => ({ x, z }) }, NONE = { fwd: 0, back: 0, side: 0, crouch: 0, gest: true };
// Śródstopie: ten punkt stoi w miejscu, także gdy pięta już się odrywa.
const balls = (d, M) => [0, 1].map((k) => { const o = (14 + k) * 12, p = [0.125, 0, k ? J.hipZ : -J.hipZ]; return new THREE.Vector3(...[0, 4, 8].map((r) => d[o + r] * p[0] + d[o + r + 1] * p[1] + d[o + r + 2] * p[2] + d[o + r + 3])).applyMatrix4(M).toArray(); });
const world = (d, M) => { const v = new THREE.Vector3(), o = fromBones(d); for (const k in o) o[k] = v.set(...o[k]).applyMatrix4(M).toArray(); return o; };
// v: jak idzie gracz (0, chód, bieg), late: w której chwili kroku naciska, held: deska w dłoni, lezy: [x, z] deski na ziemi względem gracza.
export function play({ go = 0, fast = false, late = 0, held = true, lezy = null, sw = false, goofy = false, push = false, side = 0, time = 1.8, carryAge = 9, yaw = 0.4 }) {
  const m = new Mover(flat); m.teleport(0, 0, yaw, 0); const st = new Stride(), legs = new Legs(flat), C = new Carry(), F = []; if (held) Object.assign(C, { on: true, t: carryAge, was: null, yaw0: yaw, board0: { p: [0, 0.08, 0], yaw } });
  for (let i = 0, n = Math.round((go ? 2.2 : 0.5) / DT) + late; i < n; i++) { m.update({ fwd: go, side, up: 0, fast }, DT); st.update(m, DT); legs.update(m, st, DT); const y = legs.yaw + Math.PI / 2, sway = Math.sin(Math.PI * st.s) * legs.go, d = new Float32Array(ROW * 4); legs.sway = sway; solve(C.pose(legs.pose(m, st, 0), y, sway), d); const M = new THREE.Matrix4().makeRotationY(y).setPosition(m.x, m.y, m.z), q = held && C.board(y, sway); F.push({ pre: true, j: world(d, M), ball: balls(d, M), b: q && { p: new THREE.Vector3(...q.mid).applyMatrix4(M).toArray(), f: new THREE.Vector3(...q.fwd).transformDirection(M).toArray(), u: new THREE.Vector3(...q.up).transformDirection(M).toArray() }, legs: legs.feet.map((f) => f.mode) }); }
  const run = Math.max(0, -Math.sin(yaw) * m.vx - Math.cos(yaw) * m.vz), at = lezy ? { x: m.x + lezy[0], y: 0, z: m.z + lezy[1] } : przed(flat, { x: m.x, y: 0, z: m.z }, yaw, daleko(Math.max(run, 0.7 * m.speed), kiedy(st, goofy !== sw ? 'R' : 'L', m.speed, 0, held)), (w, x, z, y) => ({ x, y, z })), ev = [];
  const s = new Skater(flat, [], (type) => ev.push(type)), r = new Rider({ add() {} }); s.help = LEVELS.normalny; s.goofy = goofy; s.place(at.x, at.z, yaw, 0); s.switched = goofy !== sw; s.v = lezy ? 0 : Math.min(5.5, run);
  r.mount(s, lezy ? { x: at.x, y: 0, z: at.z, dir: yaw, yaw: 0.5, roll: 0 } : null, { world: flat, me: { x: m.x, y: 0, z: m.z, vx: m.vx, vz: m.vz, yaw }, legs, stride: st, run: Math.min(5.5, run), carry: held && !lezy ? C : null }); const T = r.wskok.TF, TL = r.wskok.TL;
  for (let t = 0; t < time; t += DT) { const w = r.wskok?.wolno ?? 2, W = r.wskok; s.update(w && push ? { ...NONE, fwd: 1 } : NONE, DT); r.update(s, DT); r.root.updateMatrixWorld(true); const e = r.board.matrixWorld.elements; F.push({ t: t + DT, j: world(r.fig.data, r.fig.mesh.matrixWorld), ball: balls(r.fig.data, r.fig.mesh.matrixWorld), b: { p: e.slice(12, 15), f: [-e[8], -e[9], -e[10]], u: [e[4], e[5], e[6]] }, v: s.v, feet: W && [W.frontK, W.up === null ? 0 : 1], legs: W?.legs.feet.map((f) => f.mode), grip: W?.grip, front: s.switched ? 'R' : 'L' }); }
  return { F, T, TL, ev, n: F.findIndex((f) => !f.pre), run };
}
// Jak głęboko noga wchodzi w blat (m).
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function through(f) { const w = cross(f.b.u, f.b.f); let m = 0, kto = ''; for (const s of ['L', 'R']) for (const [a, b, r] of [['kn', 'ft', 0.045], ['hip', 'kn', 0.06]]) for (let i = 0; i <= 10; i++) { const d = sub(f.j[a + s].map((v, j) => v + ((f.j[b + s][j] - v) * i) / 10), f.b.p), side = Math.abs(dot(d, w)); if (Math.abs(dot(d, f.b.f)) < 0.4 && side < 0.1 + r) { const q = Math.min(r - Math.abs(dot(d, f.b.u)), 0.1 + r - side); if (q > m) { m = q; kto = (s === f.front ? 'przednia ' : 'tylna ') + b + i + ' '; } } } through.kto = kto; return m; }
const CASES = { 'z postoju': {}, 'z marszu': { go: 1 }, 'z marszu, od razu odepchnięcie': { go: 1, push: true }, 'z biegu': { go: 1, fast: true }, 'z biegu, od razu odepchnięcie': { go: 1, fast: true, push: true }, 'w marszu bokiem': { go: 0, side: 1 }, 'z postoju, od razu odepchnięcie': { push: true }, 'przywołana w marszu': { go: 1, held: false }, 'leżąca 1 m dalej': { held: false, lezy: [0.3, -1] }, 'leżąca 2 m dalej, z marszu': { go: 1, held: false, lezy: [-0.8, -1.8] } };
const jerk = (P, k, i) => hyp(...sub(sub(P[i][k], P[i - 1][k]), sub(P[i - 1][k], P[i - 2][k]))), known = new Map();
// Ten sam chód z deską w ręce, bez wsiadania: bieg sam przekracza część granic, więc liczy się tylko to, co ponad nim.
function base(o) { if (o.lezy) { const a = base({ go: 1, held: false }), b = base({ go: 1, fast: true, held: false }); return { ...a, ...b, jerk: Object.fromEntries(Object.keys(a.jerk).map((k) => [k, Math.max(a.jerk[k], b.jerk[k])])) }; } /* do dalekiej deski gracz podbiega */ const key = `${o.go} ${o.fast} ${o.side} ${o.held}`; if (!known.has(key)) { const { F, n } = play({ ...o, late: 150, time: 0.1 }), P = F.slice(0, n).map((f) => f.j), w = over(body(P)); w.jerk = {}; for (const k in P[0]) { w.jerk[k] = 0; for (let i = 60; i < n; i++) w.jerk[k] = Math.max(w.jerk[k], jerk(P, k, i)); } known.set(key, w); } return known.get(key); }
export function check(ok, only = '') {
  for (const way of ['', 'goofy', 'switch']) for (const [name, o] of Object.entries(CASES)) { const full = `wejście ${name}${way ? ', ' + way : ''}`; if (!full.includes(only)) continue;
    const lates = o.go ? [0, 4, 8, 12, 16, 20, 24, 28, 32, 36] : [0], bad = {}, worst = { skok: 0, deska: 0, vb: 0, noga: 0, slip: 0, nisko: 9, dlon: 0, stopa: 0 }; let T = [9, 0];
    for (const late of lates) { const { F, T: tf, n, ev } = play({ ...o, late, sw: way === 'switch', goofy: way === 'goofy' }), P = F.map((f) => f.j), walk = base(o); T = [Math.min(T[0], tf), Math.max(T[1], tf)];
      for (const [k, [v, i]] of Object.entries(over(body(P.slice(n - 12))))) if (!(v <= (walk[k]?.[0] ?? 0) * (o.fast ? 1.1 : 1.05)) && !(o.fast && v <= LIMITS[k] * 1.1) /* sam bieg ociera się o granice, więc z biegu jest 10% luzu */ && !(v <= (bad[k]?.[0] ?? 0))) bad[k] = [v, (i - 12) * DT, late];
      for (const k in P[0]) for (let i = n; i < n + 3; i++) worst.skok = Math.max(worst.skok, jerk(P, k, i) - walk.jerk[k]); // przeskok na początku
      for (let i = n; i < F.length; i++) { const f = F[i], g = F[i - 1]; if (g.b && f.b) { const d = hyp(...sub(f.b.p, g.b.p)) / DT; if (o.held !== false) worst.vb = Math.max(worst.vb, Math.abs(d - f.v)); if (i === n && o.held !== false) worst.deska = d * DT; }
        { const q = through(f); if (q > worst.noga) { worst.noga = q; worst.kiedy = through.kto + `${f.t.toFixed(2)}/${(f.t - tf).toFixed(2)} (${late})`; } } for (const s of ['L', 'R']) { worst.nisko = Math.min(worst.nisko, f.j['ft' + s][1]); const j = s === 'L' ? 0 : 1, k = f.feet?.[s === f.front ? 0 : 1]; if (k === 0 && f.legs[j] === 'stand' && g.legs?.[j] === 'stand' ) { const v = hyp(f.ball[j][0] - g.ball[j][0], f.ball[j][2] - g.ball[j][2]) / DT; if (v > worst.slip) { worst.slip = v; worst.gdzie = `${f.t.toFixed(2)} (${late}) ${s}`; } }; }
        if (f.grip && o.held !== false) worst.dlon = Math.max(worst.dlon, hyp(...sub(f.j.wrR, f.b.p.map((v, q) => v + f.b.f[q] * 0.38)))); }
      if (!ev.includes('wskok')) bad.brak = [1, 0, late]; if (!o.push) for (const s of ['L', 'R']) worst.stopa = Math.max(worst.stopa, Math.abs(F.at(-1).j['ft' + s][1] - 0.19)); }
    ok(full, !Object.keys(bad).length && worst.skok < 0.035 && worst.noga < 0.012 && worst.nisko > 0.06 && worst.slip < 0.5 && worst.vb < 10 && worst.dlon < 0.16 && worst.stopa < 0.04, `${Object.entries(bad).map(([k, [v, t, l]]) => `${k} ${v.toFixed(2)} @${t.toFixed(2)} (${l})`).join('  ') || 'w ludzkich granicach'}; na desce po ${T.map((v) => v.toFixed(2)).join('–')} s, przeskok ${cm(worst.skok)}, noga w desce ${cm(worst.noga)}${worst.kiedy ? ` @${worst.kiedy}` : ''}, kostka najniżej ${cm(worst.nisko)}, dłoń od nosa ${cm(worst.dlon)}, stopy od blatu ${cm(worst.stopa)} cm, poślizg ${worst.slip.toFixed(2)} @${worst.gdzie}, deska ${worst.vb.toFixed(1)} m/s`);
  }
}
if (process.argv[1].endsWith('wskok-test.mjs')) { let bad = 0; check((n, v, x = '') => { if (!v) bad++; console.log(v ? 'OK  ' : 'BŁĄD', n, x); }, process.argv[2]); console.log(bad ? `\nBłędy: ${bad}` : '\nWejście na deskę jest płynne.'); process.exit(bad ? 1 : 0); }
