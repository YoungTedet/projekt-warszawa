// Podróżni na Dworcu Centralnym jako symulacja w osiach dworca (u, v, y): schodzą z hali, czekają na peronach, wsiadają, wysiadają i wychodzą na miasto. Bez three.js, działa w testach; rysuje dworzec-ludzie.js.
import { PIT, HALF, GAL, ESC, PLATFORMS, BENCHES, Y, toWorld } from './dworzec-plan.js';
import { doorsOf, BODY, SIDE } from './dworzec-ruch.js';
import { DOORS } from '../landmarks/dworzec-hala.js';

export const COUNT = 110, SITTERS = 10, RIDE = 0.55; // idący i czekający, siedzący na ławkach, prędkość schodów ruchomych
const P = Y.platform, G = Y.gallery, FLOOR = Y.rail + BODY.floor, LANE = 1.75, ROUND = 3.4, NEAR = 46, FAR = 9, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Miejsca czekania na peronie: [u, v, tor], w pasie między ławkami a żółtą linią, z przerwą przy schodach.
export const SPOTS = Object.fromEntries(PLATFORMS.map((p) => [p.no, [[p.n, -1], [p.s, 1]].flatMap(([tor, s]) => { const out = []; for (let i = 0, u = -116; u < 44; i++, u += 2.1) if (u < -27 || u > -4) out.push([u, p.c + s * (2.85 + ((i * 7) % 5) * 0.32), tor]); return out; })]));
// Punkt trasy: [u, v, y, sposób dojścia]: 'r' = stoi na schodach ruchomych, 's' = idzie po stopniach.
export function wayIn(no, door, stairs, o = 0) { // o: odsunięcie od środka przejścia, żeby ludzie nie szli gęsiego
  const p = PLATFORMS[no - 1], d = DOORS[door], v = PIT.v - (stairs ? 2.6 : PIT.side), side = [[d.u + o, d.s * 35, 0], [d.u + o, d.s * (13 + o), 0], [-8 + o * 0.7, d.s * 9, 0]];
  return [...side, [-8.6, v, 0], [PIT.u0, v, 0], ...(stairs ? [[HALF.u0, v, HALF.y, 's'], [HALF.u1, v, HALF.y], [PIT.u1, v, G, 's']] : [[PIT.u1, v, G, 'r']]), [-26.2, v, G], [-27.6 + o * 0.8, v + Math.sign(p.c - v) * 2, G], [-27.6 + o * 0.8, p.c + ESC.d, G], [ESC.top - 0.9, p.c + ESC.d, G], [ESC.top, p.c + ESC.d, G], [ESC.foot, p.c + ESC.d, P, 'r'], [ESC.foot + 1.5, p.c + ESC.d, P]];
}
export function wayOut(no, door, stairs, o = 0) {
  const p = PLATFORMS[no - 1], d = DOORS[door], v = PIT.v + (stairs ? 2.6 : PIT.side);
  return [[ESC.foot + 1.5, p.c - ESC.d, P], [ESC.foot, p.c - ESC.d, P], [ESC.top, p.c - ESC.d, G, 'r'], [ESC.top - 0.9, p.c - ESC.d, G], [-31.2 + o, p.c - ESC.d, G], [-31.2 + o, v + Math.sign(p.c - v) * 2, G], [-26.2, v, G], [PIT.u1, v, G], ...(stairs ? [[HALF.u1, v, HALF.y, 's'], [HALF.u0, v, HALF.y], [PIT.u0, v, 0, 's']] : [[PIT.u0, v, 0, 'r']]), [-8.6, v, 0], [-8 + o * 0.7, d.s * 9, 0], [d.u + o, d.s * (13 + o), 0], [d.u + o, d.s * 35, 0]];
}
// Po peronie: od stóp schodów do miejsca u, v albo z powrotem. Na zachód trzeba obejść zabudowę schodów.
export function along(no, u, v, back) {
  const c = PLATFORMS[no - 1].c, s = Math.sign(v - c), l = c + s * LANE, r = c + s * ROUND, path = u > -27 && u <= ESC.foot + 3 ? [[ESC.foot + 2.4, r, P], [u, r, P], [u, v, P]] : u > ESC.foot + 3 ? [[ESC.foot + 3, l, P], [u, l, P], [u, v, P]] : [[ESC.foot + 2.4, r, P], [-23, r, P], [-26, l, P], [u, l, P], [u, v, P]]; return back ? path.reverse() : path;
}

export class Travellers {
  constructor(sim) {
    this.sim = sim; this.k = 1; this.me = { u: 0, v: 0, y: 0 }; this.cam = { u: 0, v: 0, y: 1.7, fu: 1, fv: 0 }; this.near = 2; this.gate = 0; this.doors = Array(9).fill(0); this.i = 0; for (let i = 0; i < 5; i++) this.r();
    this.list = Array.from({ length: COUNT }, (_, i) => ({ id: i, bag: ['trolley', 'trolley', 'backpack', 'phone', 'tote', 'trolley', 'backpack', ''][i % 8], pace: 1.12 + 0.45 * this.r(), lane: (this.r() - 0.5) * 2.2, mode: 'off', t: this.r() * 20, home: 0, tor: 0, spot: null, path: [], i: 0, u: 0, v: 0, y: 0, dir: 0, ride: false, still: true, stuck: 0, wait: 0, skip: -1, look: 0, turn: 0, jump: true, from: null, live: false }));
    this.seats = []; this.fill(true);
  }
  r() { this.k = (this.k * 16807) % 2147483647; return this.k / 2147483647; }
  // Czy gracz nie zobaczy, że ktoś się tam pojawia albo znika: inny poziom, za plecami albo bardzo daleko.
  hidden(u, v, y) { const C = this.cam, du = u - C.u, dv = v - C.v, d = Math.hypot(du, dv); return Math.abs(y + 1.6 - C.y) > 3 || d > 100 || (d > 4 && du * C.fu + dv * C.fv < -1); }
  put(p, u, v, y) { p.u = u; p.v = v; p.y = y; p.stuck = 0; p.ride = false; p.jump = true; }
  off(p, t) { p.mode = 'off'; p.live = false; p.spot = null; p.home = 0; p.t = t; }
  seat(p, no) { const L = SPOTS[no]; for (let i = 0; i < 16; i++) { const q = L[Math.floor(this.r() * L.length)]; if (i < 10 && no === this.near && Math.abs(q[0] - this.me.u) > 30 && this.r() < 0.75) continue; if (!this.list.some((o) => o.spot === q)) { p.spot = q; p.tor = q[2]; p.home = no; return q; } } return null; }
  need(no) { return no === this.near ? NEAR : FAR; }
  crew(no) { let n = 0; for (const p of this.list) if (p.home === no && (p.mode === 'wait' || p.mode === 'in')) n++; return n; }
  stand(p, no) { const q = this.seat(p, no); if (!q) return false; if (!this.hidden(q[0], q[1], P)) { p.spot = null; p.home = 0; return false; } this.put(p, q[0], q[1], P); p.dir = Math.PI / 2 * Math.sign(q[1] - PLATFORMS[no - 1].c); p.mode = 'wait'; p.t = 0; p.skip = -1; p.live = true; return true; }
  enter(p, no) { const door = Math.floor(this.r() * 4), w = wayIn(no, door, !p.bag.startsWith('tr') && this.r() < 0.45, p.lane); if (this.gate > 0 || !this.hidden(...w[0]) || !this.seat(p, no)) return false; this.put(p, ...w[0]); p.path = [...w, ...along(no, p.spot[0], p.spot[1])]; p.i = 1; p.skip = -1; this.gate = 0.8 + this.r() * 3; p.mode = 'in'; p.live = true; return true; }
  // Obsada: najwięcej osób na peronie najbliższym graczowi.
  fill(all) {
    for (const p of this.list) if (p.mode === 'off' && (all || p.t < 0)) { let no = this.near; if (this.crew(no) >= this.need(no)) no = [1, 2, 3, 4].find((n) => this.crew(n) < this.need(n)); if (!no) { p.t = 2; continue; } if (!all && this.r() < (this.me.y > -6 ? 0.8 : 0.35) && this.gate <= 0 ? !this.enter(p, no) : !this.stand(p, no)) p.t = 1.5; if (!all) return; }
  }
  update(dt, me, cam) {
    this.me = me; this.gate -= dt; if (cam) this.cam = cam; const { list, sim } = this; let best = Infinity; for (const p of PLATFORMS) { const d = Math.abs(p.c - me.v); if (d < best - (p.no === this.near ? 0 : 3)) { best = d; this.next = p.no; } } this.near = this.next;
    for (const q of sim.trains) { if (q.door > 0.6 && this.doors[q.tor] <= 0.6) this.alight(q); this.doors[q.tor] = q.door; }
    const w = list[(this.i = (this.i + 1) % COUNT)]; if (!w.hold && w.mode === 'wait' && w.home !== this.near && this.crew(w.home) > this.need(w.home) && this.hidden(w.u, w.v, w.y)) this.off(w, 0.5); this.fill(false);
    for (const p of list) { if (p.hold) continue; /* odskakuje przed deską (dworzec-ludzie.js) */ if (p.mode === 'off') { p.t -= dt; continue; } p.t += dt; const goal = this.think(p, dt); if (p.mode !== 'off') this.walk(p, goal, dt); }
  }
  alight(q) {
    const no = PLATFORMS.find((p) => p.n === q.tor || p.s === q.tor).no, D = doorsOf(q).filter((d) => d[0] > -122 && d[0] < 46); if (!D.length) return; let n = no === this.near ? 9 + Math.floor(this.r() * 5) : 3; const late = {};
    for (const p of this.list) { if (!n) break; if (p.mode !== 'off') continue; n--; const j = Math.floor(this.r() * D.length), [u, sill, v] = D[j], s = -SIDE[q.tor]; this.put(p, u + (this.r() < 0.5 ? 1.6 : -1.6), v, FLOOR); p.home = no; p.tor = q.tor; p.mode = 'out'; p.live = true; p.t = -(late[j] = (late[j] ?? 0.4) + 1.3); p.path = [[p.u, v, FLOOR], [u, v, FLOOR], [u, sill - s * 0.05, FLOOR], [u, sill - s * 0.75, P], ...along(no, u, sill - s * 1.6, true), ...wayOut(no, Math.floor(this.r() * 4), !p.bag.startsWith('tr') && this.r() < 0.4, p.lane)]; p.i = 1; }
  }
  think(p, dt) {
    const q = this.sim.trains[p.tor - 1];
    if (p.mode === 'wait') { if (q.phase === 'stoi' && q.door > 0.85 && !q.closing && p.skip !== q.n) { if (this.r() < 0.4) { p.skip = q.n; return null; } p.wait = 5 + this.r() * 14; p.mode = 'queue'; } else p.look = Math.sign(p.v - PLATFORMS[p.home - 1].c) * Math.PI / 2; return null; }
    if (p.mode === 'queue') { if ((p.wait -= dt) > 0) return null; const D = doorsOf(q); if (!D.length || q.door < 0.85 || q.closing) { p.mode = 'wait'; return null; } const d = D.reduce((a, b) => (Math.abs(b[0] - p.u) < Math.abs(a[0] - p.u) ? b : a)), s = -SIDE[p.tor]; p.path = [[d[0], d[1] - s * 0.8, P], [d[0], d[1], FLOOR], [d[0], d[2], FLOOR], [d[0] + (this.r() < 0.5 ? 2 : -2), d[2], FLOOR]]; p.i = 0; p.mode = 'board'; }
    if (p.mode === 'board') { if (p.i <= 1 && (q.door < 0.8 || q.phase !== 'stoi')) { if (p.i === 1 && p.y > P + 0.02) return p.path[1]; p.path = [[p.spot[0], p.spot[1], P]]; p.i = 0; p.mode = 'in'; } else if (p.i > 1 && q.phase !== 'stoi') { this.off(p, 3); return null; } }
    if (p.t < 0) return null; const g = p.path[p.i]; if (Math.hypot(g[0] - p.u, g[1] - p.v) > 0.12 + (g[3] || p.path[p.i + 1]?.[3] || p.mode === 'board' || p.i < 4 && p.mode === 'out' ? 0 : 0.2)) return g;
    p.from = null; p.y = g[2]; if (++p.i < p.path.length) return p.path[p.i];
    if (p.mode === 'board') this.off(p, 2 + this.r() * 12); else if (p.mode === 'in') { p.mode = 'wait'; p.t = 0; p.i = 0; } else if (this.hidden(p.u, p.v, p.y) || p.t > 400) this.off(p, 2 + this.r() * 12); else p.i--; return null;
  }
  walk(p, goal, dt) {
    p.still = !goal || p.t < 0; p.ride = false; if (!goal) { if (p.mode === 'wait' && p.look !== undefined) p.dir += wrap(p.look - p.dir) * Math.min(1, dt * 3); return; }
    if (p.from?.goal !== goal) p.from = { goal, u: p.u, v: p.v, y: p.y, L: Math.hypot(goal[0] - p.u, goal[1] - p.v) || 1e-6 };
    const du = goal[0] - p.u, dv = goal[1] - p.v, d = Math.hypot(du, dv) || 1e-6, x = du / d, z = dv / d, how = goal[3], pace = how === 's' ? p.pace * 0.55 : p.pace; let v = how === 'r' ? RIDE : pace; p.ride = how === 'r';
    for (const o of this.list) { const a = o.u - p.u; if (a > 1 || a < -1 || o === p || !o.live) continue; const b = o.v - p.v; if (b > 1 || b < -1 || Math.abs(o.y - p.y) > 1) continue; const f = a * x + b * z; if (f > 0 && f < 1 && Math.abs(a * z - b * x) < 0.4) v = Math.min(v, Math.max(0, (f - 0.5) * 2)); }
    if (Math.abs(this.me.y - p.y) < 1.2) { const a = this.me.u - p.u, b = this.me.v - p.v, f = a * x + b * z; if (f > 0 && f < 1.1 && Math.abs(a * z - b * x) < 0.55) v = 0; }
    if (p.ride) v = Math.max(v, RIDE * 0.999); else if (v < 0.1) { p.stuck += dt; if (p.stuck > 2) v = pace * 0.7; if (p.stuck > 3.6) p.stuck = 0; } else if (p.stuck < 2) p.stuck = 0;
    const h = Math.min(d, v * dt); p.u += x * h; p.v += z * h; p.y = goal[2] + (p.from.y - goal[2]) * Math.min(1, Math.hypot(goal[0] - p.u, goal[1] - p.v) / p.from.L); p.turn = wrap(Math.atan2(z, x) - p.dir); p.dir += p.turn * Math.min(1, dt * 6);
  }
}
// Siedzący: miejsca na ławkach najbliższego peronu, twarzą do torów. [u, v, kierunek]
export const BENCH_SEATS = Object.fromEntries(PLATFORMS.map((p) => [p.no, BENCHES.filter(([u, v]) => Math.abs(v - p.c) < 4 && u > -120 && u < 60).flatMap(([u, v]) => [-1, 1].flatMap((s) => [-0.95, 0.1, 0.9].map((d) => [u + d, v + s * 0.24, (s * Math.PI) / 2])))]));
export { GAL, toWorld };
