// Podróżni na stacjach metra: schodzą na peron, czekają, wsiadają i wysiadają zgodnie z symulacją pociągów. Trasy i wymiary stacji: ROUTES (metro-routes.js, swieto-routes.js). Postacie ze wspólnej puli src/people/crowd.js.
import { People, stride, gaze } from '../people/crowd.js';
import { person } from '../people/wardrobe.js';
import { ROUTES } from './metro-routes.js';
import { underground } from './plan.js';

const HIDE = 18, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const REST = ['idle', 'idle', 'hip', 'phone', 'phone', 'idle'];

export class Passengers {
  constructor(scene, sim, plan = ROUTES) {
    const N = plan.n; this.plan = plan; this.in = [-1, 1].map((k) => plan.enter(k)); this.sim = sim; this.pool = People.of(scene); this.floor = underground().levels; this.k = plan.seed ?? 1; this.awake = false; this.was = [0, 0]; this.me = { x: 0, y: 0, z: 0 };
    const r = () => { this.k = (this.k * 16807) % 2147483647; return this.k / 2147483647; }; this.r = r; for (let i = 0; i < 5; i++) r();
    this.list = Array.from({ length: N }, (_, i) => {
      const x = r(), a = this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, f: x, shift: x * 5, speed: 0, pace: 1.15 + 0.5 * r(), gait: 2, mix: 1, rowA: 1, rowB: 1, px: 0, pz: 0, turn: 0, nod: 0, twist: 0, eye: 0, until: 0, grip: 0 });
      a.rest = REST[i % REST.length]; const who = person(r(), { without: ['tote'], with: a.rest === 'phone' ? ['phone'] : [] }); this.pool.dress(a, who); a.clip = a.rest === 'phone' ? 'walkPhone' : a.pace > 1.5 ? 'brisk' : who.woman ? 'walkW' : 'walkM';
      const p = { a, mode: 'off', t: 0, path: [], i: 0, side: i % 2 ? 1 : -1, spot: null, y: 0, stuck: 0, patrz: 1 };
      if (i >= N - (plan.galeria ?? 0)) this.chodz(p, true); else if (i < plan.first) this.stand(p); else if (plan.hall && i % 3) this.roam(p); else p.t = r() * 70; return p;
    });
    sim.folk = []; this.pool.hooks.push((dt) => this.step(dt));
  }
  taken(q) { return this.list?.some((p) => p.spot === q && p.mode !== 'off'); }
  seat(p) { const L = this.plan.spots[p.side > 0 ? 1 : 0]; for (let i = 0; i < 12; i++) { const q = L[Math.floor(this.r() * L.length)]; if (!this.taken(q)) return (p.spot = q); } const q = L[Math.floor(this.r() * L.length)]; return (p.spot = L.find((o) => !this.taken(o)) ?? [q[0] + 0.55, q[1]]); } // tłok: staje obok kogoś, nigdy w nim
  put(p, s, t, y) { const a = p.a, [x, z] = this.plan.frame.P(s, t); a.x = a.px = x; a.z = a.pz = z; a.y = p.y = y; a.speed = 0; a.gait = 2; }
  stand(p) { const [s, t] = this.seat(p); this.put(p, s, t, this.plan.B); p.mode = 'wait'; p.a.ang = this.look(s, t, p.side); }
  look(s, t, side) { return this.face(s, t, Math.sign(this.plan.T(side, 1) - this.plan.T(side, 2))); } // twarzą do toru
  // Na starcie część osób jest już w drodze: stawiamy je w losowym punkcie trasy na antresoli.
  roam(p) {
    const { plan, r } = this, E = this.in[p.side > 0 ? 1 : 0], o = E[Math.floor(r() * E.length)], L = [], pietra = [].concat(plan.hall);
    for (let i = 1; i < o.p.length; i++) { const k = 0.15 + 0.7 * r(), [a, b] = [o.p[i - 1], o.p[i]], s = a[0] + (b[0] - a[0]) * k, t = a[1] + (b[1] - a[1]) * k; const h = pietra.find((q) => Math.abs(this.floor.floor(...plan.frame.P(s, t), q + 0.3) - q) < 0.05); if (h !== undefined) L.push([s, t, i, h]); }
    const q = L[Math.floor(r() * L.length)]; if (!q) { p.t = r() * 70; return; } this.put(p, q[0], q[1], q[3]); p.path = [...o.p, ...plan.last(o, p.side, this.seat(p))]; p.i = q[2]; p.mode = 'in';
  }
  // Kto ogląda witryny na galerii: nowe kółko, a na starcie od losowego miejsca.
  chodz(p, start) {
    p.mode = 'spacer'; p.path = this.plan.spacer(p.side, this.r); p.i = 0; if (!start) return; const i = 1 + Math.floor(this.r() * (p.path.length - 1)), [a, b] = [p.path[i - 1], p.path[i]], k = this.r(); this.put(p, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, this.plan.gal); p.i = i;
  }
  face(s, t, k) { const { P } = this.plan.frame, [x, z] = P(s, t), [u, v] = P(s, t + k); return Math.atan2(v - z, u - x); }
  hidden(s, t, y) { const C = this.pool.cam, [x, z] = this.plan.frame.P(s, t), dx = x - C.x, dz = z - C.z; return Math.hypot(dx, dz, (y - C.y) * 2) > HIDE || dx * C.fx + dz * C.fz < -1; }
  step(dt) {
    if (!this.awake) { if (this.shown) for (const p of this.list) p.a.live = false; this.shown = false; return; }
    this.awake = false; this.shown = true; const { sim, list, r, plan } = this, { B, T, R } = plan, { P, ST } = plan.frame, folk = (sim.folk.length = 0, sim.folk); dt = Math.min(dt, 0.1);
    const M = this.me;
    sim.trains.forEach((q, i) => { // po otwarciu drzwi część ukrytych postaci wysiada
      const side = q.t > 0 ? 1 : -1; if (q.door > 0.6 && this.was[i] <= 0.6) { let n = (plan.fala ?? 5) + Math.floor(r() * 6); for (const p of list) if (n && p.mode === 'off' && p.side === side) { n--; const d = plan.doors[Math.floor(r() * plan.doors.length)]; this.put(p, d, T(side, 3.7), B); p.mode = 'out'; p.path = plan.exit(side, d); p.i = 0; p.t = -r() * 2.5; } } this.was[i] = q.door;
    });
    for (const p of list) {
      const a = p.a, train = sim.trains[p.side > 0 ? 1 : 0], up = M.y > -5 && p.y < -9;
      if (a.dodge && a.dodge.stage !== 'wait') { // odskakuje przed deską (people/odskok-widok.js): do powrotu na miejsce stoi pod jego opieką
        a.live = !up; if (a.live) { folk.push([...ST(a.x, a.z), p.y]); continue; } a.x = a.px; a.z = a.pz;
      }
      if (up) a.dodge = undefined; if (p.walk) a.clip = p.walk; p.t += p.mode === 'off' ? -dt : dt;
      if (p.mode === 'off') { a.live = false; if (p.t > 0) continue; const L = this.in[p.side > 0 ? 1 : 0], o = L[r() < 0.6 ? 0 : 1 + Math.floor(r() * (L.length - 1))]; if (!this.hidden(...o.p[0], o.y)) { p.t = 3; continue; } this.put(p, ...o.p[0], o.y); p.path = [...o.p, ...plan.last(o, p.side, this.seat(p))]; p.i = 1; p.mode = 'in'; }
      a.live = true; let [s, t] = ST(a.x, a.z), goal = null, pace = a.pace;
      if (p.mode === 'wait') {
        if (train.on && train.v === 0 && train.door > 0.85 && !train.closing && p.t > 0) { p.t = p.wait ??= 1 + r() * 4; p.mode = 'queue'; }
        else { const w = this.look(s, t, p.side); a.ang += wrap(w - a.ang) * Math.min(1, dt * 3); }
      } else if (p.mode === 'spacer') {
        if (p.t < 0) { const w = this.face(s, t, p.patrz); a.ang += wrap(w - a.ang) * Math.min(1, dt * 3); }
        else { goal = p.path[p.i]; if (Math.hypot(goal[0] - s, goal[1] - t) < 0.3) { if (goal[2]) { p.t = -goal[2]; p.patrz = Math.sign(goal[1]); } if (++p.i >= p.path.length) this.chodz(p); goal = p.t < 0 ? null : p.path[p.i]; } }
      } else if (p.mode === 'queue') {
        if ((p.wait -= dt) < 0) { p.wait = undefined; p.door = plan.doors.reduce((b, d) => (Math.abs(d - s) < Math.abs(b - s) ? d : b)); p.mode = 'board'; }
      } else if (p.mode === 'board') {
        const over = R(t) < 5.3, late = train.v > 0 || train.door < 0.7; if (late && !over) { p.mode = 'wait'; p.t = 0; }
        else if (R(t) < 3.9 || (late && over)) { p.mode = 'off'; p.spot = null; p.t = 6 + r() * 70; a.live = false; continue; }
        else { goal = over || Math.abs(s - p.door) < 0.25 ? [p.door, T(p.side, 3.5)] : [plan.island && R(t) > 5.95 ? s : p.door, T(p.side, 5.7)]; pace = Math.max(pace, 1.4); }
      } else if (p.t >= 0) { // idzie trasą
        goal = p.path[p.i]; if (Math.hypot(goal[0] - s, goal[1] - t) < 0.3) { if (++p.i >= p.path.length) { if (p.mode === 'in') { p.mode = 'wait'; p.t = 0; } else if (this.hidden(s, t, p.y)) { p.mode = 'off'; p.t = 4 + r() * 50; a.live = false; continue; } else p.i--; goal = null; } else goal = p.path[p.i]; }
      }
      let ride = false;
      if (goal) {
        ride = p.y > B + 0.02 && plan.lanes.some((l) => { const dx = l.b[0] - l.a[0], dz = l.b[1] - l.a[1], u = ((a.x - l.a[0]) * dx + (a.z - l.a[1]) * dz) / l.L / l.L; return u > 0.01 && u < 0.99 && Math.abs((a.x - l.a[0]) * dz - (a.z - l.a[1]) * dx) / l.L < l.w / 2 + 0.1 && Math.abs(l.y0 + (l.y1 - l.y0) * u - p.y) < 0.8; });
        const [gx, gz] = P(...goal), dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz) || 1e-6, ux = dx / d, uz = dz / d; let v = ride ? 0.55 : pace;
        for (const q of list) if (q !== p && q.a.live && Math.abs(q.y - p.y) < 1) { const x = q.a.x - a.x, z = q.a.z - a.z, f = x * ux + z * uz; if (f > 0 && f < 0.85 && Math.abs(x * uz - z * ux) < 0.38) v = Math.min(v, Math.max(0, (f - 0.45) * 2)); }
        if (Math.abs(M.y - p.y) < 1.2) { const x = M.x - a.x, z = M.z - a.z, f = x * ux + z * uz; if (f > 0 && f < 1.1 && Math.abs(x * uz - z * ux) < 0.55) v = 0; }
        if (v < 0.1 && !ride) { p.stuck += dt; if (p.stuck > 2.5) v = pace * 0.7; if (p.stuck > 4) p.stuck = 0; } else if (p.stuck < 2.5) p.stuck = 0;
        const h = Math.min(d, v * dt); a.x += ux * h; a.z += uz * h; const turn = wrap(Math.atan2(uz, ux) - a.ang); a.swing = turn; a.ang += turn * Math.min(1, dt * 6);
        [s, t] = ST(a.x, a.z); if (R(t) > 5 || p.y > B + 1.5) { const y = this.floor.floor(a.x, a.z, p.y + 0.45); if (y > p.y - 1.2) p.y = y; } a.y = p.y;
      } else a.swing = 0;
      if (ride) { a.px = a.x; a.pz = a.z; } stride(a, dt); folk.push([s, t, p.y]);
      if (this.pool.time > a.until) { a.until = this.pool.time + 1.5 + r() * 4; a.eye = r() < 0.5 ? 0 : (r() - 0.5) * 1.8; } if (M.y > -5 && p.y < -9) a.live = false; gaze(a, a.rest === 'phone' && !goal ? 0 : a.eye, a.rest === 'phone' ? -0.2 : 0, dt);
      p.walk = a.clip; if (a.live && !goal && (p.mode === 'wait' || p.mode === 'queue' || p.mode === 'spacer') && a.gait >= 2 && Math.abs(a.speed) < 0.05) { a.dodge ??= null; a.clip = a.rest; } else a.dodge = undefined; // stojący odskakują, a ruch, do którego wracają, biorą z a.clip
    }
  }
  update(me) { const { reach, frame } = this.plan; if (reach && (Math.abs(frame.ST(me.x, me.z)[0]) > reach + 45 || Math.abs(frame.ST(me.x, me.z)[1]) > reach)) return; this.awake = true; this.me = me; } // `reach`: z daleka podróżni śpią
}
