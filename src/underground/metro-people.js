// Podróżni na stacji Centrum: schodzą na peron, czekają, wsiadają i wysiadają zgodnie z symulacją pociągów. Postacie ze wspólnej puli src/people/crowd.js.
import { People, stride, gaze } from '../people/crowd.js';
import { person } from '../people/wardrobe.js';
import { P, ST } from './metro-frame.js';
import { RUNS } from './metro-plan.js';
import { IN, OUT, SPOTS, DOORS, past } from './metro-routes.js';
import { underground } from './plan.js';

const N = 46, B = -14.5, HIDE = 18, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const LANES = RUNS.filter((r) => r.dir), REST = ['idle', 'idle', 'hip', 'phone', 'phone', 'idle'];

export class Passengers {
  constructor(scene, sim) {
    this.sim = sim; this.pool = People.of(scene); this.floor = underground().levels; this.k = 1; this.awake = false; this.was = [0, 0]; this.me = { x: 0, y: 0, z: 0 };
    const r = () => { this.k = (this.k * 16807) % 2147483647; return this.k / 2147483647; }; this.r = r; for (let i = 0; i < 5; i++) r();
    this.list = Array.from({ length: N }, (_, i) => {
      const x = r(), a = this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, f: x, shift: x * 5, speed: 0, pace: 1.15 + 0.5 * r(), gait: 2, mix: 1, rowA: 1, rowB: 1, px: 0, pz: 0, turn: 0, nod: 0, twist: 0, eye: 0, until: 0, grip: 0 });
      a.rest = REST[i % REST.length]; const who = person(r(), { without: ['tote'], with: a.rest === 'phone' ? ['phone'] : [] }); this.pool.dress(a, who); a.clip = a.rest === 'phone' ? 'walkPhone' : a.pace > 1.5 ? 'brisk' : who.woman ? 'walkW' : 'walkM';
      const p = { a, mode: 'off', t: 0, path: [], i: 0, side: i % 2 ? 1 : -1, spot: null, y: 0, stuck: 0 };
      if (i < 24) this.stand(p); else p.t = r() * 70; return p;
    });
    sim.folk = []; this.pool.hooks.push((dt) => this.step(dt));
  }
  taken(q) { return this.list?.some((p) => p.spot === q && p.mode !== 'off'); }
  seat(p) { const L = SPOTS[p.side > 0 ? 1 : 0]; for (let i = 0; i < 12; i++) { const q = L[Math.floor(this.r() * L.length)]; if (!this.taken(q)) return (p.spot = q); } return (p.spot = L[0]); }
  put(p, s, t, y) { const a = p.a, [x, z] = P(s, t); a.x = a.px = x; a.z = a.pz = z; a.y = p.y = y; a.speed = 0; a.gait = 2; }
  stand(p) { const [s, t] = this.seat(p); this.put(p, s, t, B); p.mode = 'wait'; p.a.ang = this.face(s, t, -p.side); }
  face(s, t, k) { const [x, z] = P(s, t), [u, v] = P(s, t + k); return Math.atan2(v - z, u - x); }
  hidden(s, t, y) { const C = this.pool.cam, [x, z] = P(s, t), dx = x - C.x, dz = z - C.z; return Math.hypot(dx, dz, (y - C.y) * 2) > HIDE || dx * C.fx + dz * C.fz < -1; }
  step(dt) {
    if (!this.awake) { if (this.shown) for (const p of this.list) p.a.live = false; this.shown = false; return; }
    this.awake = false; this.shown = true; const { sim, list, r } = this, folk = (sim.folk.length = 0, sim.folk); dt = Math.min(dt, 0.1);
    const M = this.me;
    sim.trains.forEach((q, i) => { // po otwarciu drzwi część ukrytych postaci wysiada
      const side = q.t > 0 ? 1 : -1; if (q.door > 0.6 && this.was[i] <= 0.6) { let n = 5 + Math.floor(r() * 5); for (const p of list) if (n && p.mode === 'off' && p.side === side) { n--; const d = DOORS[Math.floor(r() * DOORS.length)], o = OUT.filter((e) => e.side === side)[d > 58 ? 0 : 1]; this.put(p, d, side * 3.7, B); p.mode = 'out'; p.path = [[d, side * 5.7], ...past(d, [o.p[0][0], side * 7.4]).slice(0, -1), ...(Math.abs(d - 40) < 2 ? [] : [[d, side * 7.4]]), ...o.p]; p.i = 0; p.t = -r() * 2.5; } } this.was[i] = q.door;
    });
    for (const p of list) {
      const a = p.a, train = sim.trains[p.side > 0 ? 1 : 0], up = M.y > -5 && p.y < -9;
      if (a.dodge && a.dodge.stage !== 'wait') { // odskakuje przed deską (people/odskok-widok.js): do powrotu na miejsce stoi pod jego opieką
        a.live = !up; if (a.live) { folk.push([...ST(a.x, a.z), p.y]); continue; } a.x = a.px; a.z = a.pz;
      }
      if (up) a.dodge = undefined; if (p.walk) a.clip = p.walk; p.t += p.mode === 'off' ? -dt : dt;
      if (p.mode === 'off') { a.live = false; if (p.t > 0) continue; const o = IN.filter((e) => e.side === p.side)[r() < 0.6 ? 0 : 1]; if (!this.hidden(...o.p[0], o.y)) { p.t = 3; continue; } this.put(p, ...o.p[0], o.y); p.path = [...o.p, ...past(o.p.at(-1)[0], this.seat(p))]; p.i = 1; p.mode = 'in'; }
      a.live = true; let [s, t] = ST(a.x, a.z), goal = null, pace = a.pace;
      if (p.mode === 'wait') {
        if (train.on && train.v === 0 && train.door > 0.85 && !train.closing && p.t > 0) { p.t = p.wait ??= 1 + r() * 4; p.mode = 'queue'; }
        else { const w = this.face(s, t, -p.side); a.ang += wrap(w - a.ang) * Math.min(1, dt * 3); }
      } else if (p.mode === 'queue') {
        if ((p.wait -= dt) < 0) { p.wait = undefined; p.door = DOORS.reduce((b, d) => (Math.abs(d - s) < Math.abs(b - s) ? d : b)); p.mode = 'board'; }
      } else if (p.mode === 'board') {
        const over = Math.abs(t) < 5.3, late = train.v > 0 || train.door < 0.7; if (late && !over) { p.mode = 'wait'; p.t = 0; }
        else if (Math.abs(t) < 3.9 || (late && over)) { p.mode = 'off'; p.spot = null; p.t = 6 + r() * 70; a.live = false; continue; }
        else { goal = over || Math.abs(s - p.door) < 0.25 ? [p.door, p.side * 3.5] : [p.door, p.side * 5.7]; pace = Math.max(pace, 1.4); }
      } else if (p.t >= 0) { // idzie trasą
        goal = p.path[p.i]; if (Math.hypot(goal[0] - s, goal[1] - t) < 0.3) { if (++p.i >= p.path.length) { if (p.mode === 'in') { p.mode = 'wait'; p.t = 0; } else if (this.hidden(s, t, p.y)) { p.mode = 'off'; p.t = 4 + r() * 50; a.live = false; continue; } else p.i--; goal = null; } else goal = p.path[p.i]; }
      }
      let ride = false;
      if (goal) {
        ride = p.y > B + 0.02 && LANES.some((l) => { const dx = l.b[0] - l.a[0], dz = l.b[1] - l.a[1], u = ((a.x - l.a[0]) * dx + (a.z - l.a[1]) * dz) / l.L / l.L; return u > 0.01 && u < 0.99 && Math.abs((a.x - l.a[0]) * dz - (a.z - l.a[1]) * dx) / l.L < l.w / 2 + 0.1 && Math.abs(l.y0 + (l.y1 - l.y0) * u - p.y) < 0.8; });
        const [gx, gz] = P(...goal), dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz) || 1e-6, ux = dx / d, uz = dz / d; let v = ride ? 0.55 : pace;
        for (const q of list) if (q !== p && q.a.live && Math.abs(q.y - p.y) < 1) { const x = q.a.x - a.x, z = q.a.z - a.z, f = x * ux + z * uz; if (f > 0 && f < 0.85 && Math.abs(x * uz - z * ux) < 0.38) v = Math.min(v, Math.max(0, (f - 0.45) * 2)); }
        if (Math.abs(M.y - p.y) < 1.2) { const x = M.x - a.x, z = M.z - a.z, f = x * ux + z * uz; if (f > 0 && f < 1.1 && Math.abs(x * uz - z * ux) < 0.55) v = 0; }
        if (v < 0.1 && !ride) { p.stuck += dt; if (p.stuck > 2.5) v = pace * 0.7; if (p.stuck > 4) p.stuck = 0; } else if (p.stuck < 2.5) p.stuck = 0;
        const h = Math.min(d, v * dt); a.x += ux * h; a.z += uz * h; const turn = wrap(Math.atan2(uz, ux) - a.ang); a.swing = turn; a.ang += turn * Math.min(1, dt * 6);
        [s, t] = ST(a.x, a.z); if (Math.abs(t) > 5 || p.y > -13) { const y = this.floor.floor(a.x, a.z, p.y + 0.45); if (y > p.y - 1.2) p.y = y; } a.y = p.y;
      } else a.swing = 0;
      if (ride) { a.px = a.x; a.pz = a.z; } stride(a, dt); folk.push([s, t, p.y]);
      if (this.pool.time > a.until) { a.until = this.pool.time + 1.5 + r() * 4; a.eye = r() < 0.5 ? 0 : (r() - 0.5) * 1.8; } if (M.y > -5 && p.y < -9) a.live = false; gaze(a, a.rest === 'phone' && !goal ? 0 : a.eye, a.rest === 'phone' ? -0.2 : 0, dt);
      p.walk = a.clip; if (a.live && !goal && (p.mode === 'wait' || p.mode === 'queue') && a.gait >= 2 && Math.abs(a.speed) < 0.05) { a.dodge ??= null; a.clip = a.rest; } else a.dodge = undefined; // stojący odskakują, a ruch, do którego wracają, biorą z a.clip
    }
  }
  update(me) { this.awake = true; this.me = me; }
}
