// Ruch uliczny: auta, autobusy, tramwaje, rowery, hulajnogi i piesi. Sama logika; siatki są w render.js.
import { roadGraph, railGraph, walkGraph, cycleGraph, laneOffset, turn } from './network.js';

const GRID = (71 * Math.PI) / 180, CYCLE = 46;
export const KINDS = [
  { id: 'hatch', length: 4.05, width: 1.76, base: 3.3, vmax: 12.5, accel: 2.2 }, { id: 'kombi', length: 4.62, width: 1.8, base: 3.65, vmax: 12.5, accel: 2.2 }, { id: 'sedan', length: 4.68, width: 1.83, base: 3.7, vmax: 12.5, accel: 2.3 },
  { id: 'suv', length: 4.46, width: 1.86, base: 3.55, vmax: 12, accel: 2.0 }, { id: 'van', length: 5.42, width: 2.02, base: 4.35, vmax: 11.5, accel: 1.7 }, { id: 'taxi', length: 4.68, width: 1.83, base: 3.7, vmax: 12.5, accel: 2.3 },
  { id: 'bus', length: 18.35, width: 2.55, base: 8.6, vmax: 11, accel: 1.1, joint: 11.05, axle: 3.85, parts: [10.7, 6.9] }, // przegubowy: przegub i długości członów
];
const KIND = Object.fromEntries(KINDS.map((k) => [k.id, k])), MIX = ['hatch', 'suv', 'kombi', 'sedan', 'taxi', 'hatch', 'suv', 'van', 'kombi', 'hatch', 'sedan', 'suv', 'taxi', 'hatch', 'kombi', 'suv', 'sedan', 'van'];
// Prostokąty zajęte przez pojazd: środek, kąt, długość; autobus ma dwa człony.
export function carBodies(c) {
  const K = c.kind, ca = Math.cos(c.ang), sa = Math.sin(c.ang); if (!K.joint) return [{ x: c.fx - (ca * K.length) / 2, z: c.fz - (sa * K.length) / 2, ang: c.ang, L: K.length, W: K.width }];
  const [a, b] = K.parts, jx = c.fx - ca * K.joint, jz = c.fz - sa * K.joint, t = c.ang2, o = b / 2 + 0.38; return [{ x: c.fx - (ca * a) / 2, z: c.fz - (sa * a) / 2, ang: c.ang, L: a, W: K.width }, { x: jx - Math.cos(t) * o, z: jz - Math.sin(t) * o, ang: t, L: b, W: K.width }];
}
export const TRAM = { sections: 5, pitch: 6.3, width: 2.4 };

// 0 zielone, 1 żółte, 2 czerwone. Dwie fazy: ulice wzdłuż i w poprzek siatki miasta.
export function signalState(ang, t) {
  const cls = Math.abs(Math.cos(ang - GRID)) > 0.707 ? 0 : 1, p = (((t + cls * CYCLE / 2) % CYCLE) + CYCLE) % CYCLE;
  return p < 17 ? 0 : p < 20 ? 1 : 2;
}

export class Traffic {
  constructor(city, { cars = 236, buses = 12, trams = 11, people = 260, bikes = 44, blocked = () => false } = {}) {
    this.rng = 20261; this.time = 0; this.blocked = blocked; this.player = { x: 1e6, z: 1e6, y: 0, v: 0 };
    this.roads = roadGraph(city); this.rails = railGraph(city); this.walks = walkGraph(city).filter((e) => e.length > 1.5); this.lanes = cycleGraph(city, this.roads, blocked);
    this.box = city.bounds; this.locks = new Map();
    this.sources = this.roads.filter((e) => this.nearEdge(e.p[0]) && e.next.length && this.nearEdge(e.p[0]) && e.length > 8);
    this.mains = this.roads.filter((e) => e.main && e.length > 20 && e.next.length);
    this.railSources = this.rails.filter((e) => this.nearEdge(e.p[0]));
    this.cars = []; this.trams = []; this.people = [];
    const long = this.roads.filter((e) => e.length > 14 && e.next.length).flatMap((e) => Array(Math.ceil((e.length * e.lanes) / 60) * (e.main ? 6 : 1)).fill(e)); // więcej aut na długich odcinkach i na czterech głównych ulicach
    for (let i = 0; i < cars + buses; i++) { const c = { id: i, kind: i < buses ? KIND.bus : KIND[MIX[i % MIX.length]], tint: i * 7 + 3 }; this.cars.push(c); for (let k = 0; k < 20 && !this.putCar(c, long[Math.floor(this.rand() * long.length)], 0.15 + this.rand() * 0.6); k++); }
    for (let i = 0; i < trams; i++) { const t = { id: i, hist: [] }; this.trams.push(t); this.putTram(t, this.rails.filter((e) => e.length > 30)[0] ? this.pick(this.rails.filter((e) => e.length > 20)) : this.rails[0], this.rand()); }
    // Chodniki w siatce, żeby szybko znaleźć miejsce niedaleko gracza.
    this.walkGrid = new Map(); for (const e of this.walks) { const m = e.point(e.length / 2), k = `${Math.floor(m.x / 60)},${Math.floor(m.z / 60)}`; if (!this.walkGrid.has(k)) this.walkGrid.set(k, []); this.walkGrid.get(k).push(e); }
    for (let i = 0; i < people; i++) this.people.push({ id: i, x: 1e6, z: 1e6, y: 0, ang: 0, v: 0, phase: this.rand() * 6, pace: 1.05 + this.rand() * 0.6, tall: 0.92 + this.rand() * 0.16, seed: this.rand() });
    this.bikes = []; const free = this.lanes.filter((e) => e.length > 6); for (let i = 0; i < (free.length ? bikes : 0); i++) { const b = { id: i, scooter: i % 3 === 2, seed: this.rand(), pace: i % 3 === 2 ? 4.6 + this.rand() * 0.9 : 3.9 + this.rand() * 2.4, x: 1e6, z: 1e6 }; this.bikes.push(b); this.putBike(b, free); }
  }
  rand() { this.rng = (this.rng * 16807) % 2147483647; return this.rng / 2147483647; }
  pick(l) { return l[Math.floor(this.rand() * l.length)]; }
  nearEdge([x, z]) { const b = this.box, m = 25; return x < b.minX + m || x > b.maxX - m || z < b.minZ + m || z > b.maxZ - m; }

  // ---------- auta ----------
  putCar(c, e, f = 0) {
    if (!e) return false;
    const lane = Math.floor(this.rand() * e.lanes), s = f * e.length;
    if (e.cars.some((o) => o.lane === lane && Math.abs(o.s - s) < 9 + c.kind.length)) return false;
    c.edge?.cars.splice(c.edge.cars.indexOf(c), 1);
    const p = e.point(s, laneOffset(e, lane));
    Object.assign(c, { edge: e, lane, s, v: 6 * this.rand(), off: laneOffset(e, lane), off0: laneOffset(e, lane), blend: 1, next: this.choose(e), fx: p.x, fz: p.z, ang: p.ang, stuck: 0, rx: p.x - Math.cos(p.ang) * c.kind.base, rz: p.z - Math.sin(p.ang) * c.kind.base, wheel: 0, brake: 0, roll: 0, steer: 0, ang2: p.ang });
    e.cars.push(c); return true;
  }
  choose(e) {
    if (!e.next.length) return null;
    let sum = 0; const w = e.next.map((n) => { const a = Math.abs(turn(e.headOut, n.headIn)); const k = a > 2.3 ? 0.01 : Math.exp(-a * 1.3) * (n.main ? 5 : n.core ? 0.6 : 1) * (n.next.length || this.nearEdge(n.p.at(-1)) ? 1 : 0.02); sum += k; return k; });
    let r = this.rand() * sum; for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return e.next[i];
    return e.next[0];
  }
  // Wolna droga przed autem: poprzednik, czerwone światło, skrzyżowanie, przeszkody.
  gap(c) {
    const e = c.edge, K = c.kind; let gap = 60, lead = null;
    for (const o of e.cars) if (o !== c && o.lane === c.lane && o.s > c.s && o.s - o.kind.length - c.s < gap) { gap = o.s - o.kind.length - c.s; lead = o; }
    const rest = e.length - c.s;
    if (c.next && rest < 45) for (const o of c.next.cars) { if (o === c || (c.next.lanes > 1 && o.lane !== Math.min(c.lane, c.next.lanes - 1))) continue; const d = rest + o.s - o.kind.length; if (d < gap) { gap = d; lead = o; } }
    let vLead = lead ? lead.v : 0;
    const stopAt = (d) => { if (d < gap) { gap = d; vLead = 0; } };
    const lights = (list, base) => { for (const st of list) { const d = base + st.s - 1.2 - c.s; if (base + st.s < c.s || d > 50) continue; const q = signalState(st.ang, this.time); if (q === 2 || (q === 1 && d > (c.v * c.v) / 7)) stopAt(Math.max(0, d)); } };
    lights(e.stops, 0); if (c.next && rest < 45) lights(c.next.stops, e.length);
    // Skrzyżowanie bez świateł: naraz wjeżdża ruch tylko z jednego odcinka.
    if (e.degree > 2 && !e.stops.length && c.next && rest < 16) {
      const l = this.locks.get(e.b);
      if (!l || l.edge === e || l.until < this.time) this.locks.set(e.b, { edge: e, until: this.time + 1.6 }); else stopAt(Math.max(0, rest - 3.5));
    }
    // Ruchome przeszkody w pasie przed zderzakiem.
    const ca = Math.cos(c.ang), sa = Math.sin(c.ang);
    const ahead = (x, z, m) => { const dx = x - c.fx, dz = z - c.fz, u = dx * ca + dz * sa, v = Math.abs(-dx * sa + dz * ca); if (u > -0.5 && u < 22 && v < K.width / 2 + m) stopAt(Math.max(0, u - 1.6)); };
    if (this.player.y < 2.5) ahead(this.player.x, this.player.z, 0.6);
    for (const p of this.crossers) ahead(p.x, p.z, 0.7);
    for (const t of this.trams) { if (Math.abs(t.x - c.fx) > 60 || Math.abs(t.z - c.fz) > 60) continue; for (const q of t.poses) ahead(q.x, q.z, 2.0); }
    return [gap, vLead];
  }
  stepCar(c, dt) {
    const K = c.kind, e = c.edge; let v0 = K.vmax * (0.86 + (c.tint % 10) * 0.025);
    const rest = e.length - c.s;
    if (c.next) { const a = Math.abs(turn(e.headOut, c.next.headIn)); if (a > 0.35) { const vt = a > 1.1 ? 4.2 : 7; v0 = Math.min(v0, Math.sqrt(vt * vt + 2 * 2.2 * Math.max(0, rest - 2))); } }
    const bend = Math.abs(turn(c.ang, e.point(Math.min(e.length, c.s + 4)).ang)); if (bend > 0.25) v0 = Math.min(v0, 5.5);
    const [gap, vl] = this.gap(c), want = 2.2 + c.v * 1.25 + (c.v * (c.v - vl)) / (2 * Math.sqrt(K.accel * 2.6)), g = Math.max(0.15, gap - 0.4);
    let a = K.accel * (1 - (c.v / v0) ** 4 - (Math.max(0, want) / g) ** 2); a = Math.max(-7.5, Math.min(K.accel, a));
    if (gap < 0.8) a = -7.5;
    c.v = Math.max(0, c.v + a * dt); c.brake = a < -0.7 || c.v < 0.2 ? 1 : 0; c.s += c.v * dt; c.stuck = c.v < 0.3 ? c.stuck + dt : 0;
    if (c.s >= e.length) {
      const n = c.next;
      if (!n) { this.retire(c); return; }
      e.cars.splice(e.cars.indexOf(c), 1); c.s -= e.length; c.edge = n; n.cars.push(c); c.lane = Math.min(c.lane, n.lanes - 1);
      c.off0 = c.off; c.blend = 0; c.next = this.choose(n);
    }
    const goal = laneOffset(c.edge, c.lane); c.blend = Math.min(1, c.blend + (c.v * dt) / 11); const t = c.blend * c.blend * (3 - 2 * c.blend); c.off = c.off0 + (goal - c.off0) * t;
    // Przód goni punkt na pasie, tylna oś ciągnie się za nim, więc skręty wychodzą płynnie.
    const p = c.edge.point(c.s, c.off), k = 1 - Math.exp(-(c.v * dt) / 1.7); c.fx += (p.x - c.fx) * k; c.fz += (p.z - c.fz) * k;
    const dx = c.fx - c.rx, dz = c.fz - c.rz, L = Math.hypot(dx, dz) || 1; c.rx = c.fx - (dx / L) * K.base; c.rz = c.fz - (dz / L) * K.base; const was = c.ang; c.ang = Math.atan2(dz, dx); c.roll = (c.roll + (c.v * dt) / 0.32) % 6283.1853; if (c.v > 0.2) c.steer += (Math.max(-0.55, Math.min(0.55, Math.atan((turn(was, c.ang) / (c.v * dt)) * K.base * 0.8))) - c.steer) * Math.min(1, dt * 6);
    if (K.joint) { const jx = c.fx - Math.cos(c.ang) * K.joint, jz = c.fz - Math.sin(c.ang) * K.joint, tx = jx - Math.cos(c.ang2) * K.axle, tz = jz - Math.sin(c.ang2) * K.axle, mx = Math.cos(was) * c.v * dt, mz = Math.sin(was) * c.v * dt; c.ang2 += (-Math.sin(c.ang2) * mx + Math.cos(c.ang2) * mz) / K.axle; if (!Number.isFinite(tx + tz)) c.ang2 = c.ang; const bend = turn(c.ang2, c.ang); if (Math.abs(bend) > 0.85) c.ang2 = c.ang - Math.sign(bend) * 0.85; }
    if (c.stuck > 70 && Math.hypot(c.fx - this.player.x, c.fz - this.player.z) > 120) this.retire(c);
  }
  // Auto, które opuściło mapę, wraca przeważnie na jedną z czterech głównych ulic, ale tylko daleko od gracza; inaczej wjeżdża ze skraju mapy.
  retire(c) {
    if (this.rand() < 0.7) for (let i = 0; i < 12; i++) { const e = this.pick(this.mains), q = e.point(e.length * 0.3); if (Math.hypot(q.x - this.player.x, q.z - this.player.z) > 300 && this.putCar(c, e, 0.3)) return; }
    for (let i = 0; i < 12; i++) if (this.putCar(c, this.pick(this.sources), 0.02)) return; c.v = 0; c.s = Math.min(c.s, c.edge.length - 0.01); c.stuck = 60;
  }

  // ---------- tramwaje ----------
  putTram(t, e, f = 0) {
    Object.assign(t, { edge: e, s: f * e.length, v: 5, wait: 0, done: null, hist: [], poses: [] });
    const p = e.point(t.s); for (let i = 0; i < 80; i++) t.hist.push([p.x - Math.cos(p.ang) * (80 - i) * 0.5, p.z - Math.sin(p.ang) * (80 - i) * 0.5]); // ogon: prosto za czołem
    t.x = p.x; t.z = p.z; this.poseTram(t);
  }
  nextRail(e) { return e.next.length ? e.next.reduce((b, n) => (Math.abs(turn(e.headOut, n.headIn)) < Math.abs(turn(e.headOut, b.headIn)) ? n : b)) : null; }
  stepTram(t, dt) {
    let lim = 11, e = t.edge, base = -t.s;
    if (t.wait > 0) { t.wait -= dt; t.v = 0; this.poseTram(t); return; }
    for (let k = 0; k < 4 && e && base < 70; k++) { // przystanki i zakręty na kolejnych odcinkach
      for (const st of e.stops) { const d = base + st.s; if (d < 0 || t.done === st) continue; lim = Math.min(lim, Math.sqrt(2 * 1.0 * d)); if (d < 0.35) { t.wait = 9 + this.rand() * 5; t.done = st; t.v = 0; return; } }
      base += e.length; const n = this.nextRail(e); if (n && Math.abs(turn(e.headOut, n.headIn)) > 0.3) lim = Math.min(lim, Math.sqrt(16 + 2 * Math.max(0, base))); e = n;
    }
    const ca = Math.cos(t.ang), sa = Math.sin(t.ang), block = (x, z, back = 0) => { const dx = x - t.x, dz = z - t.z, u = dx * ca + dz * sa - back, v = Math.abs(-dx * sa + dz * ca); if (u > -1 && u < 40 && v < 2) lim = Math.min(lim, Math.sqrt(2 * 1.6 * Math.max(0, u - 3))); };
    if (this.player.y < 2.5) block(this.player.x, this.player.z);
    for (const o of this.trams) if (o !== t && Math.abs(o.x - t.x) < 90 && Math.abs(o.z - t.z) < 90) for (const q of o.poses) block(q.x, q.z, 4);
    t.v = Math.max(0, Math.min(lim, t.v + 0.9 * dt)); t.s += t.v * dt;
    while (t.s >= t.edge.length) { const n = this.nextRail(t.edge); if (!n) { const src = this.railSources.filter((r) => !this.trams.some((o) => o !== t && Math.hypot(o.x - r.p[0][0], o.z - r.p[0][1]) < 60)); this.putTram(t, this.pick(src.length ? src : this.railSources), 0); return; } t.s -= t.edge.length; t.edge = n; }
    this.poseTram(t);
  }
  poseTram(t) {
    const p = t.edge.point(t.s), h = t.hist, l = h.at(-1); t.x = p.x; t.z = p.z;
    const d = Math.hypot(p.x - l[0], p.z - l[1]); if (d >= 0.5) { h.push([p.x, p.z]); if (h.length > 90) h.shift(); }
    // Człony rozstawione wzdłuż przebytej drogi.
    const at = (dist) => { let a = [p.x, p.z], left = dist; for (let i = h.length - 1; i >= 0; i--) { const b = h[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L >= left && L > 0) return [a[0] + ((b[0] - a[0]) * left) / L, a[1] + ((b[1] - a[1]) * left) / L]; left -= L; a = b; } return a; };
    t.poses = []; let a = at(0);
    for (let i = 0; i < TRAM.sections; i++) { const b = at((i + 1) * TRAM.pitch); t.poses.push({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ang: Math.atan2(a[1] - b[1], a[0] - b[0]) }); a = b; }
    t.ang = t.poses[0].ang;
  }

  // ---------- piesi ----------
  putPerson(p, rMin, rMax) {
    for (let k = 0; k < 10; k++) {
      const a = this.rand() * 6.283, r = rMin + this.rand() * (rMax - rMin), cell = this.walkGrid.get(`${Math.floor((this.player.x + Math.cos(a) * r) / 60)},${Math.floor((this.player.z + Math.sin(a) * r) / 60)}`);
      if (!cell) continue;
      const e = this.pick(cell), s = this.rand() * e.length, off = (this.rand() - 0.5) * Math.max(0.6, e.w - 1), q = e.point(s, off);
      if (e.crossing || Math.hypot(q.x - this.player.x, q.z - this.player.z) < rMin * 0.8 || this.blocked(q.x, q.z)) continue;
      Object.assign(p, { edge: e, s, off, x: q.x, z: q.z, ang: q.ang, v: p.pace, hold: 0, live: true }); return true;
    }
    p.live = false; p.x = 1e6; return false;
  }
  stepPerson(p, dt) {
    if (!p.live || Math.hypot(p.x - this.player.x, p.z - this.player.z) > 190) { if ((p.id + this.tick) % 8 === 0) this.putPerson(p, this.tick < 40 ? 6 : 70, 180); return; }
    const e = p.edge; let v = p.pace;
    // Przed wejściem na przejście rozgląda się za jadącym autem.
    if ((p.id + this.tick) % 6 === 0) p.hold = !e.crossing && p.next?.crossing && e.length - p.s < 1.6 && this.cars.some((c) => c.v > 2 && Math.hypot(c.fx - p.x, c.fz - p.z) < 6 + c.v * 2.2 && (p.x - c.fx) * Math.cos(c.ang) + (p.z - c.fz) * Math.sin(c.ang) > 0) ? 1 : 0;
    if (p.hold) v = 0;
    const dx = p.x - this.player.x, dz = p.z - this.player.z, d = Math.hypot(dx, dz); let sx = 0, sz = 0;
    if (d < 2.2 && this.player.y < 2) { const k = ((2.2 - d) / 2.2) * 2.6; sx = (dx / (d || 1)) * k; sz = (dz / (d || 1)) * k; }
    p.v += (v - p.v) * Math.min(1, dt * 6); p.s += p.v * dt; p.phase += p.v * dt * 4.3;
    if (!p.next) p.next = this.nextWalk(e);
    if (p.s >= e.length) { const n = p.next; if (!n) { p.live = false; return; } p.s -= e.length; p.edge = n; p.next = this.nextWalk(n); p.off = Math.max(-n.w / 2 + 0.4, Math.min(n.w / 2 - 0.4, p.off)); }
    const q = p.edge.point(Math.min(p.s, p.edge.length), p.off), ox = p.x, oz = p.z, k = 1 - Math.exp(-dt * 3.2);
    const nx = p.x + (q.x - p.x) * k + sx * dt, nz = p.z + (q.z - p.z) * k + sz * dt;
    if ((p.id + this.tick) % 5 === 0 && this.blocked(nx + Math.cos(p.ang) * 0.4, nz + Math.sin(p.ang) * 0.4)) { p.off *= -0.5; if (++p.bumps > 6) { p.live = false; p.bumps = 0; } } else p.bumps = Math.max(0, (p.bumps || 0) - 0.02);
    p.x = nx; p.z = nz; const mx = nx - ox, mz = nz - oz; if (Math.hypot(mx, mz) > 0.15 * dt) p.ang += turn(p.ang, Math.atan2(mz, mx)) * Math.min(1, dt * 7);
  }
  nextWalk(e) { const o = e.next.filter((n) => n.length > 1); if (o.length) return this.pick(o); return e.next[0] ?? e.twin ?? null; }

  // ---------- rowery i hulajnogi ----------
  // Nowe miejsce na drodze rowerowej: na starcie gdziekolwiek, potem poza zasięgiem wzroku gracza.
  putBike(b, list = this.lanes) {
    for (let k = 0; k < 14; k++) { const e = this.pick(list), s = this.rand() * e.length, q = e.point(s, e.off), d = Math.hypot(q.x - this.player.x, q.z - this.player.z); if (e.length < 4 || (k < 9 && !e.core && this.rand() < 0.75) || (this.tick && (d < 90 || (d > 420 && k < 8))) || e.cross.some(([a, z]) => s > a - 3 && s < z + 1) || this.bikes.some((o) => o !== b && Math.hypot(o.x - q.x, o.z - q.z) < 4)) continue; Object.assign(b, { edge: e, s, x: q.x, z: q.z, ang: q.ang, v: b.pace * 0.7, off: e.off, roll: 0, crank: this.rand() * 6, stuck: 0, onRoad: false, next: this.nextLane(e) }); return true; }
    return false;
  }
  nextLane(e) { const o = e.next.filter((n) => Math.abs(turn(e.headOut, n.headIn)) < 2.2); return o.length ? o.reduce((a, n) => (this.rand() * Math.exp(-Math.abs(turn(e.headOut, n.headIn)) * 1.5) > this.rand() * Math.exp(-Math.abs(turn(e.headOut, a.headIn)) * 1.5) ? n : a)) : null; }
  stepBike(b, dt) {
    const e = b.edge; if (!e) return; let lim = b.pace; const rest = e.length - b.s, stop = (d) => { lim = Math.min(lim, Math.sqrt(2 * 1.7 * Math.max(0, d))); };
    const look = b.s + 2.5 < e.length ? e.point(b.s + 2.5).ang : (b.next?.headIn ?? e.headOut), bend = Math.abs(turn(b.ang, look)); lim = Math.min(lim, bend > 0.2 ? Math.max(1.8, 5 - bend * 3.5) : 99);
    if (!b.next && rest < 5) lim = Math.min(lim, 1.6 + rest * 0.6);
    // Przed jezdnią: przepuszcza auto albo tramwaj, które dojeżdża do przejazdu.
    const cross = [e.cross.find((c) => c[0] > b.s - 0.2), b.next?.cross[0] && [b.next.cross[0][0] + e.length]].find(Boolean); b.onRoad = e.cross.some((c) => b.s > c[0] - 0.4 && b.s < c[1] + 0.6);
    if (cross && !b.onRoad && cross[0] - b.s < 9) { const d = cross[0] - b.s, q = d < rest ? e.point(cross[0] + 1.5 < e.length ? cross[0] + 1.5 : e.length) : b.next.point(Math.min(b.next.length, d - rest + 1.5)); if (this.cars.some((c) => { const dx = q.x - c.fx, dz = q.z - c.fz; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) return false; const u = dx * Math.cos(c.ang) + dz * Math.sin(c.ang), v = Math.abs(dz * Math.cos(c.ang) - dx * Math.sin(c.ang)); return u > -c.kind.length && u < 5 + c.v * 2.6 && v < 3.5 && (c.v > 0.8 || u < 1.5); })) stop(d - 0.9); }
    const ca = Math.cos(b.ang), sa = Math.sin(b.ang), ahead = (x, z, side, room) => { const dx = x - b.x, dz = z - b.z, u = dx * ca + dz * sa; if (u > 0.3 && u < 12 && Math.abs(dz * ca - dx * sa) < side) stop(u - room); };
    if (this.player.y < 2) ahead(this.player.x, this.player.z, 0.8, 1.7); for (const o of this.bikes) if (o !== b && Math.abs(turn(o.ang ?? 0, b.ang)) < 1.2) ahead(o.x, o.z, 0.5, 2.3);
    for (const t of this.trams) if (Math.abs(t.x - b.x) < 45 && Math.abs(t.z - b.z) < 45) for (const q of t.poses) ahead(q.x, q.z, 3.6, 5);
    b.v = Math.max(0, Math.min(lim, b.v + (b.scooter ? 1.3 : 0.9) * dt)); b.s += b.v * dt; b.stuck = b.v < 0.2 ? b.stuck + dt : 0; b.roll = (b.roll + (b.v * dt) / (b.scooter ? 0.113 : 0.345)) % 6283.1853; if (b.v > 0.4) b.crank = (b.crank + b.v * dt * 1.25) % 6.2831853;
    if (b.s >= e.length) { const d = Math.hypot(b.x - this.player.x, b.z - this.player.z), n = b.next ?? (d < 90 ? e.twin : null); if (!n) { if (!this.putBike(b)) { b.s = e.length - 0.01; b.v = 0; } return; } b.s = Math.min(b.s - e.length, n.length * 0.9); b.edge = n; b.next = this.nextLane(n); }
    if (b.stuck > 45 && Math.hypot(b.x - this.player.x, b.z - this.player.z) > 90) this.putBike(b);
    // Zmiana odcinka i zawracanie: rower dogania punkt na drodze, więc skręca płynnie.
    b.off += (b.edge.off - b.off) * Math.min(1, dt * 3); const q = b.edge.point(b.s, b.off), k = 1 - Math.exp(-dt * 7), nx = b.x + (q.x - b.x) * k, nz = b.z + (q.z - b.z) * k, mx = nx - b.x, mz = nz - b.z; b.x = nx; b.z = nz; const da = Math.hypot(mx, mz) > 0.2 * dt ? turn(b.ang, Math.atan2(mz, mx)) : 0; b.ang += da * Math.min(1, dt * 6); b.steer = (b.steer || 0) + (Math.max(-0.5, Math.min(0.5, da * 1.2)) - (b.steer || 0)) * Math.min(1, dt * 5);
  }

  update(dt, player) {
    if (player) this.player = player;
    this.tick = (this.tick || 0) + 1;
    const n = Math.max(1, Math.ceil(dt / 0.05));
    for (let i = 0; i < n; i++) {
      const h = dt / n; this.time += h; this.crossers = this.people.filter((p) => p.live && p.edge.crossing); for (const b of this.bikes) if (b.onRoad) this.crossers.push(b);
      for (const c of this.cars) this.stepCar(c, h); for (const t of this.trams) this.stepTram(t, h);
    }
    for (const p of this.people) this.stepPerson(p, dt); for (const b of this.bikes) this.stepBike(b, Math.min(dt, 0.1));
  }
  // Pojazd, którego obrys obejmuje okrąg (x, z, r); null, gdy wolno.
  hit(x, z, r) {
    const test = (cx, cz, a, L, W) => { const dx = x - cx, dz = z - cz, u = dx * Math.cos(a) + dz * Math.sin(a), v = -dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(u) < L / 2 + r && Math.abs(v) < W / 2 + r ? { nx: Math.abs(v) / W > Math.abs(u) / L ? -Math.sin(a) * Math.sign(v) : Math.cos(a) * Math.sign(u), nz: Math.abs(v) / W > Math.abs(u) / L ? Math.cos(a) * Math.sign(v) : Math.sin(a) * Math.sign(u), depth: Math.abs(v) / W > Math.abs(u) / L ? W / 2 + r - Math.abs(v) : L / 2 + r - Math.abs(u) } : null; };
    for (const c of this.cars) if (Math.abs(c.fx - x) < 22 && Math.abs(c.fz - z) < 22) for (const b of carBodies(c)) { const h = test(b.x, b.z, b.ang, b.L, b.W); if (h) return h; }
    for (const b of this.bikes) if (Math.abs(b.x - x) < 3 && Math.abs(b.z - z) < 3) { const h = test(b.x, b.z, b.ang, b.scooter ? 1.2 : 1.7, 0.5); if (h) return h; }
    for (const t of this.trams) if (Math.abs(t.x - x) < 45 && Math.abs(t.z - z) < 45) for (const q of t.poses) { const h = test(q.x, q.z, q.ang, TRAM.pitch, TRAM.width); if (h) return h; }
    return null;
  }
}
