// Przystanki: przechodnie przychodzą i czekają, najpierw wysiadają pasażerowie, potem wchodzą czekający. Bez three.js.
// Drzwi, otwarcie i liczbę pasażerów daje src/traffic/doors.js; `v.busy` mówi pojazdowi, ile osób jest jeszcze w drzwiach albo w drodze do nich.
import { doorsOf, doorsOpen, freePlaces, getOn, getOff, bodiesOf, PLACES, DOORS } from '../traffic/doors.js';
import { hash } from './roles.js';

const G = 0.5, U0 = -30, U1 = 12, V0 = 0, V1 = 20, NU = (U1 - U0) / G, NV = (V1 - V0) / G, ACTIVE = 135; // siatka wokół przystanku: u wzdłuż ulicy (0 = czoło pojazdu), v w głąb chodnika
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

class Stop {
  constructor(W, e, st, tram, id) {
    this.W = W; this.id = id; this.st = st; this.tram = tram; this.wait = []; this.next = 0; const side = st.side ?? 1, q = e.point(st.s, 0), base = e.point(Math.max(0, st.s - 6), 0); this.ang = base.ang; this.x = q.x; this.z = q.z; this.ux = Math.cos(base.ang); this.uz = Math.sin(base.ang); this.vx = -this.uz * side; this.vz = this.ux * side; [this.cx, this.cz] = this.at(-9, 5);
  }
  at(u, v) { return [this.x + this.ux * u + this.vx * v, this.z + this.uz * u + this.vz * v]; }
  uv(x, z) { const a = x - this.x, b = z - this.z; return [a * this.ux + b * this.uz, a * this.vx + b * this.vz]; }
  // Wolne pola, miejsca do czekania i połączenia ze ścieżkami; liczone raz, gdy gracz jest blisko, po `n` rzędów na klatkę, żeby nic nie przycięło.
  prepare(n) {
    const W = this.W, sim = W.sim, F = (this.draft ??= new Uint8Array(NU * NV)), from = this.row ?? 0; this.row = Math.min(NV, from + n);
    for (let j = from; j < this.row; j++) for (let i = 0; i < NU; i++) { const [x, z] = this.at(U0 + (i + 0.5) * G, V0 + (j + 0.5) * G), h = W.ground.height(x, z); if (!W.wet(x, z, 0.15) && !sim.blocked(x, z, h) && !W.posted(x, z, 0)) F[j * NU + i] = 1; }
    if (this.row < NV) return; if (!this.half) { this.half = true; return; } this.free = F; this.spots = []; this.links = [];
    // Pierwszy wolny rząd to krawędź przystanku; czeka się od 0,6 do 4 m od niej, rzadziej z przodu i z tyłu.
    const spots = []; for (let u = -17; u < 0; u += 1.05) { let v = V0 + G / 2; while (v < 14 && !this.ok(u, v)) v += G; if (v >= 14) continue; for (let k = 0; k < 4; k++) { const a = hash(this.id * 0.137 + u, k), U = u + (a - 0.5) * 0.5, D = v + 0.55 + k * 1.05 + (hash(this.id + u, k + 9) - 0.5) * 0.4; const [x, z] = this.at(U, D); if (this.ok(U, D) && this.ok(U + 0.4, D) && this.ok(U - 0.4, D) && !W.wet(x, z, 0.45)) spots.push({ x, z, w: Math.abs(U + 8) * 0.14 + k * 0.35 + a * 1.6 }); } }
    this.spots = spots.sort((a, b) => a.w - b.w).slice(0, 16).map((s) => ({ ...s, who: null }));
    const start = this.spots[0]; if (!start) return; this.flood = this.search(start.x, start.z);
    for (const e of W.edges) { if (e.crossing || e.low || e.gate) continue; const m = e.p[0]; if (Math.hypot(m[0] - this.cx, m[1] - this.cz) > e.length + 26) continue; W.want(e); if (e.shut) continue; for (let s = 0.6; s < e.length - 0.4; s += 1.5) { const off = W.lane(e, s, 0); if (off === null) continue; const q = e.point(s, off), k = this.cell(q.x, q.z); if (k >= 0 && this.flood[k] < 1e8) this.links.push({ e, s, off, x: q.x, z: q.z, d: this.flood[k] }); } }
    this.links.sort((a, b) => a.d - b.d); this.links = this.links.slice(0, 40);
  }
  cell(x, z) { const [u, v] = this.uv(x, z), i = Math.floor((u - U0) / G), j = Math.floor((v - V0) / G); return i < 0 || j < 0 || i >= NU || j >= NV ? -1 : j * NU + i; }
  ok(u, v) { const i = Math.floor((u - U0) / G), j = Math.floor((v - V0) / G); return i >= 0 && j >= 0 && i < NU && j < NV && this.free[j * NU + i] === 1; }
  // Odległości od punktu po wolnych polach (kolejka z kosztem 2 i 3 dla ruchu prosto i na ukos).
  search(x, z) {
    const D = new Float32Array(NU * NV).fill(1e9), k0 = this.cell(x, z); if (k0 < 0) return D; D[k0] = 0; const B = [[k0], [], [], []];
    for (let d = 0, idle = 0; idle < 4 && d < 900; d++) { const l = B[d & 3]; if (!l.length) { idle++; continue; } idle = 0; B[d & 3] = []; for (const k of l) { if (D[k] !== d) continue; const i = k % NU, j = (k - i) / NU; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= NU || J >= NV) continue; const m = J * NU + I, c = d + (a && b ? 3 : 2); if (!this.free[m] || c >= D[m] || (a && b && !(this.free[j * NU + I] && this.free[J * NU + i]))) continue; D[m] = c; B[c & 3].push(m); } } }
    return D;
  }
  clear(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25) || 1; for (let i = 0; i <= n; i++) { const [u, v] = this.uv(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n); if (!this.ok(u, v)) return false; } return true; }
  // Droga z a do b: ciąg punktów z pominięciem tych, które widać na wprost; null, gdy przejścia nie ma.
  route(ax, az, bx, bz) {
    if (this.clear(ax, az, bx, bz)) return [[bx, bz]]; const D = this.search(bx, bz); let k = this.cell(ax, az); if (k < 0) return null;
    const step = (k, r, cut) => { const i = k % NU, j = (k - i) / NU; let best = -1; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= NU || J >= NV || (!a && !b)) continue; const m = J * NU + I; if (D[m] < 1e8 && (best < 0 || D[m] < D[best]) && !(cut && a && b && !(this.free[j * NU + I] && this.free[J * NU + i]))) best = m; } return best; };
    if (D[k] > 1e8 && (k = step(k, 2, false)) < 0) return null; const mid = (k) => this.at(U0 + ((k % NU) + 0.5) * G, V0 + (Math.floor(k / NU) + 0.5) * G), P = [[ax, az], mid(k)];
    for (let n = 0; n < 400 && D[k] > 0; n++) { const m = step(k, 1, true); if (m < 0 || D[m] >= D[k]) break; k = m; P.push(mid(k)); }
    P.push([bx, bz]); const out = []; for (let i = 0; i < P.length - 1; ) { let j = Math.min(P.length - 1, i + 16); while (j > i + 1 && !this.clear(P[i][0], P[i][1], P[j][0], P[j][1])) j--; out.push(P[j]); i = j; } return out;
  }
}

// Wnętrze pojazdu. Pasażerów rysuje crew.js: z listy miejsc członu widać pierwszych v.pax[unit]. Widok podstawia `board.crew(v, unit)` = ta lista,
// więc wysiadający wstaje ze swojego miejsca, a wsiadający idzie na wolne, w ubraniu, które widać było na przystanku. Bez widoku (test w Node) ludzie znikają zaraz za progiem.
const frameOf = (v, unit) => { const B = bodiesOf(v), q = B[unit], flip = !v.kind && !v.set.axles && unit === B.length - 1; return { x: q.x, z: q.z, ang: q.ang + (flip ? Math.PI : 0) }; };
const local = (q, x, z) => { const c = Math.cos(q.ang), s = Math.sin(q.ang), a = x - q.x, b = z - q.z; return [a * c + b * s, b * c - a * s]; };
const swap = (l, a, b) => { [l[a], l[b]] = [l[b], l[a]]; };
const spotOf = (i) => [i.x, i.clip.startsWith('sit') ? i.z * 0.5 : i.z];

const SHUN = new Set(['dog', 'stroller']); // z psem i z wózkiem nie wsiadają: w środku nie ma na nich miejsca
export class Boarding {
  constructor(W) {
    this.W = W; this.stops = []; let id = 1; const S = W.sim; this.of = new Map();
    for (const e of S.roads) for (const h of e.halts ?? []) { const s = new Stop(W, e, h, false, id++); this.stops.push(s); this.of.set(h, s); }
    for (const e of S.rails) for (const h of e.stops) if (h.halt) { const s = new Stop(W, e, h, true, id++); this.stops.push(s); this.of.set(h, s); }
    this.crew = null; this.active = []; this.calls = new Map(); this.stat = { on: 0, off: 0, gaveUp: 0 };
  }
  // Ile osób ma czekać: zależy od przystanku i zmienia się powoli w czasie.
  crowd(s) { const t = this.W.sim.time, m = this.W.busyAt(s.cx, s.cz); return Math.round(clamp((s.tram ? 2.4 : 1.8) + m * 1.7 + 1.8 * Math.sin(t / 70 + s.id * 2.4), 1, Math.min(10, s.spots.length))); }
  drop(p) { const d = p.trip?.door, i = d ? d.line.indexOf(p) : -1; if (i >= 0) d.line.splice(i, 1); if (p.trip) p.trip.door = null; }
  quit(p) { const T = p.trip; if (!T) return; for (const i of T.items ?? []) i.hold = false; if (T.spot) T.spot.who = null; const i = T.stop.wait.indexOf(p); if (i >= 0) T.stop.wait.splice(i, 1); this.drop(p); p.trip = null; p.goal = null; p.mode = 'walk'; p.free = false; p.arrived = false; }
  send(p, x, z, ang, what) { const via = p.trip.stop.route(p.x, p.z, x, z); if (!via) return false; via.pop(); p.mode = 'stop'; p.arrived = false; p.lost = 0; p.goal = { x, z, ang, what, via }; return true; }
  come(s, p, placed) {
    if (SHUN.has(p.role)) return false;
    const free = s.spots.filter((q) => !q.who); if (!free.length) return false; const spot = free[Math.floor(this.W.sim.rand() * Math.min(5, free.length))]; p.trip = { stop: s, spot, state: placed ? 'wait' : 'come' };
    const ang = Math.atan2(-s.vz, -s.vx) + (hash(p.seed, s.id) - 0.5) * 1.3; if (placed) Object.assign(p, { x: spot.x, z: spot.z, y: this.W.ground.height(spot.x, spot.z), ang, v: 0, mode: 'stop', goal: { x: spot.x, z: spot.z, ang, what: 'wait' }, arrived: true }); else if (!this.send(p, spot.x, spot.z, ang, 'wait')) { p.trip = null; return false; }
    this.W.leave(p); p.hold = 0; spot.who = p; s.wait.push(p); return true;
  }
  // Powrót na ścieżkę: najbliższe z połączeń, trochę losowo.
  away(p) {
    const T = p.trip, L = T.stop.links; for (let k = 0; k < 4 && L.length; k++) { const l = L[Math.floor(this.W.sim.rand() ** 1.6 * L.length)]; if (!this.send(p, l.x, l.z, undefined, 'leave')) continue; if (T.spot) { T.spot.who = null; T.spot = null; } const i = T.stop.wait.indexOf(p); if (i >= 0) T.stop.wait.splice(i, 1); T.state = 'leave'; T.link = l; return true; }
    return false;
  }
  // Wolna postać dla wysiadającego: z rezerwy (`spare` w walkers.js), niewidoczna albo daleka i poza wzrokiem.
  spare(alone = false) { const W = this.W, P = W.sim.player; let far = null; for (const p of W.people) { if (p.trip || p.role === 'dog' || p.role === 'stroller' || (alone && p.gap)) continue; if (!p.live) return p; if (!far && Math.hypot(p.x - P.x, p.z - P.z) > 100 && !W.sim.seen(p.x, p.z)) far = p; } return far; }
  update() {
    const W = this.W, S = W.sim, P = S.player; if (W.tick % 30 === 1 || W.fresh === 30) this.active = this.stops.filter((s) => Math.hypot(s.cx - P.x, s.cz - P.z) < ACTIVE).sort((a, b) => Math.hypot(a.cx - P.x, a.cz - P.z) - Math.hypot(b.cx - P.x, b.cz - P.z)); let made = 0;
    for (const s of this.active) {
      if (!s.free) { if (made++) continue; s.prepare(W.fresh > 0 ? 12 : 3); if (!s.free) continue; } if (!s.links.length) continue;
      const need = this.crowd(s) - s.wait.length; if (need <= 0) continue;
      if (W.fresh > 0 || (Math.hypot(s.cx - P.x, s.cz - P.z) > 60 && !S.seen(s.cx, s.cz) && W.tick % 20 === s.id % 20)) { const p = W.fresh > 0 ? W.people.find((q) => !q.trip && !SHUN.has(q.role) && (!q.live || Math.hypot(q.x - P.x, q.z - P.z) > 90)) : this.spare(); if (p && this.come(s, p, true)) Object.assign(p, { live: true, edge: s.links[0].e, next: null, s: s.links[0].s, off: 0, lost: 0, slow: 1 }); continue; }
      if (S.time < s.next) continue; s.next = S.time + 1.2 + 3 * S.rand(); let best = null, bd = 30; for (const p of W.people) { if (!p.live || p.trip || p.mode !== 'walk' || p.hold || p.edge.crossing || p.edge.low || p.talks || SHUN.has(p.role) || (p.been === s && S.time - p.when < 90)) continue; const k = s.cell(p.x, p.z); if (k < 0 || s.flood[k] > 1e8) continue; const d = s.flood[k] * G * 0.5 + 6 * S.rand(); if (d < bd) { bd = d; best = p; } } if (best) this.come(s, best, false);
    }
    for (const c of S.cars) if (c.kind.big) c.dwell > 0 && !c.away && c.done ? this.serve(c, this.of.get(c.done), dtOf(W)) : this.end(c);
    for (const t of S.trams) t.wait > 0 && t.done ? this.serve(t, this.of.get(t.done), dtOf(W)) : this.end(t);
  }
  end(v) { const c = this.calls.get(v); if (!c) return; this.calls.delete(v); v.busy = 0; for (const d of c.doors) { for (const p of [...d.line]) if (p.trip?.state !== 'in') this.back(p); for (const p of d.out) this.stay(p); } }
  back(p) { const T = p.trip; if (!T) return; this.drop(p); p.free = false; this.stat.gaveUp++; const s = T.stop; if (T.spot && this.send(p, T.spot.x, T.spot.z, Math.atan2(-s.vz, -s.vx), 'wait')) { T.state = 'come'; return; } if (!this.away(p)) this.quit(p); }
  // Jeden postój: `off` osób na drzwi do wypuszczenia, potem kolejka z boku drzwi, jedna osoba naraz w progu.
  serve(v, s, dt) {
    const W = this.W, R = () => W.sim.rand(); if (!s?.free || !s.links.length || Math.hypot(s.cx - W.sim.player.x, s.cz - W.sim.player.z) > ACTIVE + 20) return; let c = this.calls.get(v);
    if (!c || c.stop !== s) {
      if (c) this.end(v); const D = doorsOf(v); if (!D.length) return; c = { stop: s, doors: D.map((d) => { const ox = d.x + Math.cos(d.ang) * 0.6, oz = d.z + Math.sin(d.ang) * 0.6, [u, w] = s.uv(ox, oz); return { ...d, off: 0, line: [], out: [], gap: 0.4 * R(), ox, oz, good: s.ok(u, w) || s.ok(u, w + 0.5) }; }) }; c.good = c.doors.filter((d) => d.good); if (!c.good.length) return; this.calls.set(v, c);
      const n = Math.min(v.pax.reduce((a, b) => a + b, 0), Math.round((s.tram ? 2 : 1.5) + R() * (s.tram ? 5 : 4))); for (let i = 0; i < n; i++) { const d = c.good[Math.floor(R() * c.good.length)]; if (!this.rise(v, s, d)) d.off++; }
    }
    const open = doorsOpen(v); let busy = 0;
    // Czekający ruszają do drzwi, gdy te się otwierają; stają z boku i przepuszczają wysiadających.
    // Kto dojdzie w trakcie postoju, też jeszcze zdąży, dopóki pojazd nie czeka już ponad miarę.
    if (v.door > 0.15 && (!c.called || (open && (v.over ?? 0) < 5 && W.sim.time > c.again))) {
      const first = !c.called; c.called = true; c.again = W.sim.time + 1; let room = freePlaces(v) - 2 - c.doors.reduce((n, d) => n + d.line.length, 0); for (const p of [...s.wait]) {
        const n = p.gap ? 2 : 1, st = p.trip.state; if (p.talks) continue; if (st !== 'wait' && !(st === 'come' && Math.hypot(p.x - s.cx, p.z - s.cz) < 12)) continue; if (room < n || p.trip.skip === v || (first && R() > 0.9)) { p.trip.skip = v; continue; } // nie każdy czeka na tę linię
        let d = null, q = 24;
        for (const o of c.good) { const w = Math.hypot(o.ox - p.x, o.oz - p.z) + o.line.length * 2.2 + o.off * 0.8; if (w < q) { q = w; d = o; } } if (!d) continue; room -= n; p.trip.door = d; p.trip.unit = d.unit; d.line.push(p); p.trip.state = 'door'; this.place(p, d, d.line.length - 1);
      }
    }
    for (const d of c.good) {
      d.gap -= dt; busy += d.line.length + d.out.length; if (!open) continue; busy += d.off;
      if (d.out.length) { const p = d.out[0]; if (d.gap <= 0 && p.trip.ready) { d.gap = 0.85 + 0.4 * R(); d.out.shift(); this.step(p, v, s, d, p.x, p.z); } continue; }
      if (d.off > 0) { if (d.gap <= 0) { d.gap = 0.95 + 0.5 * R(); this.letOut(v, s, d); } continue; }
      const p = d.line.find((q) => q.trip.state === 'door'); if (!p || d.gap > 0 || d.line.some((q) => q.trip.state === 'in' && Math.hypot(q.x - d.ox, q.z - d.oz) < 0.5) || Math.hypot(p.x - d.ox, p.z - d.oz) > 2.2) continue;
      d.gap = 1.05 + (p.gap ? 0.7 : 0) + 0.35 * R(); const a = Math.cos(d.ang), b = Math.sin(d.ang); Object.assign(p.trip, { state: 'in', v, sill: d }); Object.assign(p, { free: true, arrived: false, lost: 0, goal: { x: d.x - a * 0.75, z: d.z - b * 0.75, y: d.y, ang: d.ang + Math.PI, what: 'in', via: [[d.x + a * 0.35, d.z + b * 0.35]] } }); d.line.filter((q) => q.trip.state === 'door').forEach((q, i) => this.place(q, d, i));
    }
    v.busy = busy; if (!open && c.called && v.door < 0.5 && v.door > 0 && (v.kind ? v.dwell : v.wait) < 2) for (const d of c.doors) for (const p of [...d.line]) if (p.trip.state === 'door') this.back(p);
  }
  // Miejsce w kolejce: na przemian po obu stronach drzwi, środek zostaje dla wysiadających.
  place(p, d, i) {
    const c = Math.cos(d.ang), s = Math.sin(d.ang), side = (i + (hash(d.x, 1) < 0.5 ? 1 : 0)) % 2 ? 1 : -1, n = Math.floor(i / 2); for (const [a, b] of [[0.95 + p.gap / 2, 0.75], [1.1, 1.3], [-1.0, 1.0], [0.4, 1.7]]) { const u = 0.35 + b + n * 0.6, w = side * (a + Math.sign(a) * n * 0.42), x = d.x + c * u - s * w, z = d.z + s * u + c * w, [U, V] = p.trip.stop.uv(x, z); if (p.trip.stop.ok(U, V) && this.send(p, x, z, d.ang + Math.PI + side * 0.45, 'door')) return; }
    if (!this.send(p, d.ox, d.oz, d.ang + Math.PI, 'door')) p.arrived = true;
  }
  letOut(v, s, d) {
    d.off--; const p = this.spare(); if (!p || !getOff(v, d.unit)) return; if (p.gap) getOff(v, d.unit); this.W.leave(p); p.wide = Math.min(p.gap, 0.4); this.step(p, v, s, d, d.x - Math.cos(d.ang) * 0.55, d.z - Math.sin(d.ang) * 0.55); p.ang = d.ang; p.v = 0.5;
  }
  // Na progu: podłoga pojazdu od strony wnętrza, chodnik albo peron od zewnątrz.
  floor(p, x, z) { const d = p.trip.sill, c = Math.cos(d.ang), s = Math.sin(d.ang), u = (x - d.x) * c + (z - d.z) * s; return u < 0.12 ? d.y : u < 0.7 ? this.W.ground.height(d.x + c * 0.7, d.z + s * 0.7) : this.W.ground.height(x, z); }
  // Krok za próg: od tej chwili prowadzi go zwykły ruch pieszego.
  step(p, v, s, d, x, z) {
    const c = Math.cos(d.ang), q = Math.sin(d.ang), L = s.links[0];
    Object.assign(p, { live: true, x, z, y: d.y, hold: 0, slow: 1, free: true, mode: 'stop', arrived: false, lost: 0, edge: L.e, next: null, s: L.s, off: 0, been: s, when: this.W.sim.time, trip: { stop: s, state: 'out', v, sill: d }, goal: { x: d.x + c * 1.15, z: d.z + q * 1.15, what: 'out', via: [] } }); this.stat.off++;
  }
  // Pasażer najbliżej drzwi wstaje, gdy pojazd staje, i czeka za progiem, aż się otworzą.
  rise(v, s, d) {
    const l = this.crew?.(v, d.unit), n = v.pax[d.unit]; if (!l || n < 1) return false; const cab = l[0]?.driver ? 1 : 0, q = frameOf(v, d.unit), [dx, dz] = local(q, d.x - Math.cos(d.ang) * 0.5, d.z - Math.sin(d.ang) * 0.5); let j = -1, best = 6;
    for (let i = cab; i < cab + n && i < l.length; i++) { const a = l[i], w = Math.abs(a.x - dx) + (a.clip.startsWith('sit') ? 0.8 : 0); if (!a.hold && !a.leaves && w < best) { best = w; j = i; } } if (j < 0) return false;
    const p = this.spare(true); if (!p) return false; this.W.leave(p); const item = l[j]; item.guest = p.dress ?? null; item.leaves = true;
    Object.assign(p, { live: false, v: 0, edge: s.links[0].e, next: null, s: s.links[0].s, off: 0, free: true, hold: 0, slow: 1, mode: 'stop', goal: null, trip: { stop: s, state: 'inside', v, unit: d.unit, item, at: spotOf(item), via: [[item.x, 0], [dx, 0], [dx, dz + (d.out.length ? -Math.sign(dz) * 0.35 * Math.min(2, d.out.length) : 0)]], wait: 0.15 + d.out.length * 0.75 + 0.3 * this.W.sim.rand(), door: null } }); if (Math.abs(item.x - dx) < 0.5) p.trip.via = [[dx, dz]]; d.out.push(p); return true;
  }
  // Pojazd rusza, zanim ktoś zdążył wysiąść: zostaje w środku na swoim miejscu.
  stay(p) { const T = p.trip; if (!T) return; T.item.leaves = false; if (T.up) getOn(T.v, T.unit); this.quit(p); p.live = false; p.x = 1e6; }
  // Wsiadający szuka najbliższego wolnego miejsca w swoim członie (para dwóch); false = nie ma dokąd iść.
  settle(p) {
    const T = p.trip, v = T.v, l = this.crew?.(v, T.unit), need = p.gap ? 2 : 1; if (!l || !p.dress || v.pax[T.unit] + need > PLACES_OF(v)[T.unit]) return false; const cab = l[0]?.driver ? 1 : 0, q = frameOf(v, T.unit), [x, z] = local(q, p.x, p.z), items = [];
    for (let k = 0; k < need; k++) { const n = cab + v.pax[T.unit]; let j = -1, best = 1e9; for (let i = n; i < l.length; i++) { const w = Math.abs(Math.abs(l[i].x - x) - 1.6) + 0.6 * this.W.sim.rand(); if (w < best) { best = w; j = i; } } if (j < 0) break; swap(l, j, n); getOn(v, T.unit); l[n].hold = true; l[n].leaves = false; items.push(l[n]); }
    if (!items.length) return false; items.forEach((i, k) => { i.guest = k ? p.dress2 ?? null : p.dress; }); this.drop(p); this.stat.on++; const [tx, tz] = spotOf(items[0]); p.arrived = false; Object.assign(T, { state: 'inside', turn: p.ang - q.ang, items, at: [x, z], via: [[x, 0], [tx, 0], [tx, tz]], wait: 0, ready: false }); return true;
  }
  // Chód po podłodze pojazdu, liczony w jego układzie, więc działa też wtedy, gdy pojazd już jedzie. Wołane przez walkers.js zamiast zwykłego kroku.
  ride(p, dt) {
    const T = p.trip, v = T.v, q = frameOf(v, T.unit), up = (v.y || 0) + (T.lift ??= doorY(v)); if (!q || !(q.x < 9e5)) { this.quit(p); p.live = false; p.x = 1e6; return; } if (T.wait > 0) { T.wait -= dt; return; }
    if (T.item && !T.up) { const l = this.crew(v, T.unit), n = (l[0]?.driver ? 1 : 0) + v.pax[T.unit], j = l.indexOf(T.item); if (j < n) { swap(l, j, n - 1); getOff(v, T.unit); } T.up = true; T.item.leaves = false; p.live = true; T.turn = (T.item.ang ?? 0); }
    const g = T.via[0]; let v0 = 0; if (g) { const a = g[0] - T.at[0], b = g[1] - T.at[1], d = Math.hypot(a, b); if (d < 0.12) T.via.shift(); else { const want = Math.atan2(b, a), da = Math.atan2(Math.sin(want - (T.turn ?? want)), Math.cos(want - (T.turn ?? want))); T.turn = (T.turn ?? want) + clamp(da, -4 * dt, 4 * dt); v0 = Math.min(0.95, 0.3 + d * 1.4) * clamp(Math.cos(da), 0, 1); T.at[0] += (a / d) * v0 * dt; T.at[1] += (b / d) * v0 * dt; } }
    else if (T.items) { for (const i of T.items) { i.hold = false; i.since = null; } const n = T.items; T.items = null; for (const i of n) i.fresh = true; this.quit(p); p.live = false; p.x = 1e6; return; } else T.ready = true;
    const c = Math.cos(q.ang), s = Math.sin(q.ang); Object.assign(p, { x: q.x + T.at[0] * c - T.at[1] * s, z: q.z + T.at[0] * s + T.at[1] * c, y: up, v: v0, turn: 0, ang: q.ang + (T.turn ?? 0) });
  }
  // Wołane przez walkers.js, gdy osoba dojdzie do celu albo zbyt długo do niego nie dochodzi (`late`).
  arrive(p, late) {
    const T = p.trip, W = this.W;
    if (T.state === 'come') { if (!late) T.state = 'wait'; else if (!this.away(p)) this.quit(p); }
    else if (T.state === 'out') { p.free = false; if (!this.away(p)) this.quit(p); }
    else if (T.state === 'in') { if (!late && this.settle(p)) return; getOn(T.v, T.unit); if (p.gap) getOn(T.v, T.unit); this.stat.on++; this.quit(p); p.live = false; p.x = 1e6; }
    else if (T.state === 'leave') { const l = T.link, back = l.e.twin && W.sim.rand() < 0.5; this.quit(p); Object.assign(p, { edge: back ? l.e.twin : l.e, s: back ? l.e.length - l.s : l.s, off: back ? -l.off : l.off, next: null, been: T.stop, when: W.sim.time, rest: 20 + W.sim.rand() * 30 }); W.want(p.edge); }
    else if (T.state === 'door' && late) this.back(p);
  }
}
const dtOf = (W) => W.dt, typeOf = (v) => (v.kind ? v.kind.id : v.set.axles ? 'old' : 'low'), PLACES_OF = (v) => PLACES[typeOf(v)], doorY = (v) => DOORS[typeOf(v)].y;
