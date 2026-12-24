// Piesi: dokąd idą, jak się omijają, gdzie się zatrzymują. Sama logika, bez three.js (używa jej też scripts/traffic-test.mjs).
// Pieszy idzie za punktem wysuniętym na ścieżce, skręca z ograniczoną prędkością i porusza się tylko do przodu, więc stopy się nie ślizgają.
import { turn } from '../traffic/network.js';
import { pitY } from '../landmarks/patelnia.js';
import { GATES } from '../data/bramy.js';
import { roleOf, hash } from './roles.js';
import { Ground, YARD } from './podloze.js';
import { Boarding } from './boarding.js';

const LEAD = 1.3, STEP = 0.75, BINS = 13, BIN = 0.3, HALF = 6, CELL = 4, REACH = 190; // wysunięcie, siatka wolnego miejsca: co 0,75 m wzdłuż i 0,3 m w poprzek
// Miejsca, przy których jest tłoczniej: x, z, zasięg, waga.
const BUSY = [[-95, 285, 70, 1.7], [330, 215, 85, 2.1], [165, -350, 60, 1.6], [-480, -170, 60, 1.2], [-110, 235, 60, 1.4], [425, -10, 95, 1.7], [240, 60, 110, 0.7], [262, -70, 60, 0.9], [60, -240, 120, 0.4]];
const key = (x, z) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Walkers {
  constructor(sim, city, n) {
    this.sim = sim; this.edges = sim.walks; this.ground = Ground.of(city); this.posts = new Map(); this.grid = new Map(); this.queue = []; this.tick = 0; this.near = []; this.used = [];
    for (const t of Object.values(city.tiles)) { for (let i = 0; i + 1 < t.trees.length; i += 2) this.post(t.trees[i] / 100, t.trees[i + 1] / 100, 0.42); for (const l of [t.lamps, t.parkLamps]) for (let i = 0; l && i + 2 < l.length; i += 3) this.post(l[i] / 100, l[i + 1] / 100, 0.34); }
    // Witryny lokali: x, z i kierunek na zewnątrz ściany.
    this.shops = new Map(); for (const t of Object.values(city.tiles)) for (const b of t.buildings) for (let i = 0; b.sh && i < b.sh.length; i += 4) { const s = { x: b.sh[i] / 100, z: b.sh[i + 1] / 100, a: b.sh[i + 2] / 1000 - Math.PI / 2 }, k = `${Math.floor(s.x / 20)},${Math.floor(s.z / 20)}`; if (!this.shops.has(k)) this.shops.set(k, []); this.shops.get(k).push(s); }
    this.cells = new Map(); for (const e of this.edges) {
      const m = e.point(e.length / 2), shops = this.shopsNear(m.x, m.z).filter((s) => Math.hypot(s.x - m.x, s.z - m.z) < 22).length; e.busy = 0.3 + (e.main ? 0.95 : 0) + Math.min(1.1, shops * 0.28); for (const [x, z, r, k] of BUSY) e.busy += k * Math.exp(-((m.x - x) ** 2 + (m.z - z) ** 2) / (r * r)); for (const G of GATES) { const [a, b, c, d] = G.line, L = Math.hypot(c - a, d - b), u = ((m.x - a) * (c - a) + (m.z - b) * (d - b)) / L; if (u > 1 && u < L + 32 && Math.hypot(m.x - c, m.z - d) < 34) e.busy = u < L ? 1.1 : 0.6; } // brama i podwórko: pojedyncze osoby
      if (e.crossing || e.length < 1.5) continue; const c = `${Math.floor(m.x / 60)},${Math.floor(m.z / 60)}`; if (!this.cells.has(c)) this.cells.set(c, { x: (Math.floor(m.x / 60) + 0.5) * 60, z: (Math.floor(m.z / 60) + 0.5) * 60, list: [], sum: 0 }); const C = this.cells.get(c); C.list.push(e); C.sum += e.length * e.busy;
    }
    this.people = Array.from({ length: n }, (_, id) => { const seed = sim.rand(), R = roleOf(seed); return { id, seed, ...R, pad: R.gap || R.role === 'dog' ? BIN : 0, tall: 1, x: 1e6, z: 1e6, y: 0, ang: 0, v: 0, turn: 0, hold: 0, slow: 1, lost: 0, rest: 9, off: 0, wide: R.gap, file: 0, live: false, mode: 'walk', lat: hash(seed, 24) * 2 - 1 }; });
    { let n = 0; for (const p of this.people) if (n < 14 && !['dog', 'stroller'].includes(p.role)) { p.spare = true; n++; } } // rezerwa: chodzą po mieście dopiero po wyjściu z autobusu albo tramwaju
    this.dt = 0; this.board = new Boarding(this); // przystanki, wsiadanie i wysiadanie
    sim.share ??= {}; sim.share.people ??= 1; // opcje graficzne: jaka część pieszych chodzi (0,3…1)
  }
  post(x, z, r) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key(x + i * CELL, z + j * CELL); if (!this.posts.has(k)) this.posts.set(k, []); this.posts.get(k).push([x, z, r]); } }
  shopsNear(x, z) { const o = []; for (const i of [-20, 0, 20]) for (const j of [-20, 0, 20]) o.push(...(this.shops.get(`${Math.floor((x + i) / 20)},${Math.floor((z + j) / 20)}`) ?? [])); return o; }

  // ---------- wolne miejsce na odcinku ----------
  // Dla każdego przekroju co 0,75 m maska 13 pasów po 30 cm. Liczona po trochu, gdy ktoś ma na odcinek wejść; `shut` = ściana w poprzek.
  want(e) { if (!e.dry) this.kerb(e); if (!e.room && !e.asked) { e.asked = true; this.queue.push(e); } }
  // Pasy, które leżą na jezdni albo torach, odpadają od razu. `e.kerb` = jezdnia jest w zasięgu, więc każdy krok trzeba sprawdzać; przekrój bez chodnika (ścieżka z OSM w obrysie ulicy) zamyka odcinek.
  kerb(e) {
    const n = Math.floor(e.length / STEP) + 1, q = {}; e.dry = new Uint16Array(n); if (e.crossing || e.low) { e.dry.fill(8191); return; }
    for (let i = 0; i < n; i++) { let m = 0; for (let b = 0; b < BINS; b++) { const o = (b - HALF) * BIN; let ok = true; for (let k = -1; k < 2 && ok; k++) { e.point(clamp((i + k / 3) * STEP, 0, e.length), o, q); ok = !this.wet(q.x, q.z, 0.2); } if (ok) m |= 1 << b; } e.dry[i] = m; if (m !== 8191) e.kerb = true; if (!m && i && i < n - 1) e.shut = true; }
    if (e.kerb && e.twin) e.twin.kerb = true; if (e.shut && e.twin) e.twin.shut = true;
  }
  // Jezdnia lub torowisko poza przejściem. Drogi wewnętrzne bez chodnika są dozwolone, bo tam piesi i auta dzielą przestrzeń.
  wet(x, z, m = 0.05) { const k = this.ground.at(x, z, m); return k !== 0 && k !== YARD; }
  // To samo dla całej osoby; para to koło, bo przy obrocie jedno z dwojga wychodzi na bok.
  // Para idzie obok siebie, dopóki oboje mają chodnik; w wąskim miejscu schodzą się gęsiego (`wide` = odstęp w tej chwili).
  soaked(p, x, z) { if (this.wet(x, z, 0.12)) return true; if (!p.gap) return false; const h = p.wide / 2, c = Math.cos(p.ang) * h, q = Math.sin(p.ang) * h; if (!this.wet(x - q, z + c, 0.2) && !this.wet(x + q, z - c, 0.2)) return false; p.file = 1.5; return p.wide > 0.26; }
  survey(budget = 26) {
    while (budget > 0 && this.queue.length) {
      const e = this.queue[0], n = Math.floor(e.length / STEP) + 1; e.rows ??= []; const q = {};
      for (; e.rows.length < n && budget > 0; budget--) {
        const s = Math.min(e.length, e.rows.length * STEP); let wall = 0, mask = 0; for (let b = 0; b < BINS; b++) {
          const o = (b - HALF) * BIN; if (Math.abs(o) > Math.max(0.6, e.w / 2) + (e.kerb ? 0.9 : 0.2) || !(e.dry[e.rows.length] >> b & 1)) continue; e.point(s, o, q); if (this.sim.blocked(q.x, q.z, e.low ? pitY(q.x, q.z, true) : 0)) continue; wall |= 1 << b;
          const P = this.posts.get(key(q.x, q.z)); if (P && P.some((p) => Math.hypot(p[0] - q.x, p[1] - q.z) < p[2])) continue; mask |= 1 << b;
        }
        if (!wall && s > 0.6 && s < e.length - 0.6) e.shut = true; e.rows.push(mask || wall || -1);
      }
      if (e.rows.length < n) return; this.queue.shift(); e.room = e.rows; e.rows = null; if (e.shut && e.twin) e.twin.shut = true;
    }
  }
  open(e, s, off) { const M = e.room ?? e.dry; if (!M) return true; const m = M[clamp(Math.round(s / STEP), 0, M.length - 1)], b = Math.round(off / BIN) + HALF; return b < 0 || b >= BINS ? false : (m >> b & 1) === 1; }
  wide(e) { return Math.max(0.15, e.w / 2 - 0.4); }

  // ---------- pojawianie się ----------
  // Miejsce losowane wagą długości i ruchliwości, więc gęstość zależy od okolicy, a krótkie odcinki nie zbierają tłumu.
  put(p, rMin, rMax) {
    const sim = this.sim, P = sim.player, l = this.around; if (!l.length || p.id >= this.quota) { p.live = false; p.x = 1e6; return false; }
    for (let k = 0; k < 6; k++) {
      let r = sim.rand() * this.total, c = l[0]; for (c of l) if ((r -= c.w) <= 0) break; r = sim.rand() * c.c.sum; let e = c.c.list[0]; for (e of c.c.list) if ((r -= e.length * e.busy) <= 0) break;
      this.want(e); if (e.shut) continue; const s = sim.rand() * e.length, off = this.lane(e, s, p.lat * this.wide(e), e.kerb ? p.pad : 0); if (off === null) continue; const q = e.point(s, off), d = Math.hypot(q.x - P.x, q.z - P.z); if (e.kerb && this.wet(q.x, q.z, 0.2 + p.gap / 2)) continue;
      if (e.shut || d < rMin * 0.8 || d > rMax || sim.blocked(q.x, q.z, e.low ? pitY(q.x, q.z, true) : 0) || this.people.some((o) => o.live && o !== p && Math.abs(o.x - q.x) < 1.2 && Math.abs(o.z - q.z) < 1.2) || (rMin > 10 && d < 160 && (--this.looks < 0 || sim.seen(q.x, q.z)))) continue;
      this.board.quit(p); this.leave(p); Object.assign(p, { edge: e, next: null, s, off, base: off, x: q.x, z: q.z, ang: q.ang, v: p.pace, hold: 0, slow: 1, mode: 'walk', live: true, lost: 0, wide: p.gap, file: 0, rest: 4 + sim.rand() * 20 }); this.want(e); return true;
    }
    p.live = false; p.x = 1e6; return false;
  }
  // Najbliższy wolny pas do zadanego położenia; null, gdy w tym przekroju nie ma gdzie stanąć.
  lane(e, s, off, pad = 0) { for (let k = 0; k <= 2 * HALF; k++) for (const g of k ? [1, -1] : [1]) { const o = off + g * k * BIN; if (Math.abs(o) <= HALF * BIN + 0.01 && this.open(e, s, o) && (!pad || (this.open(e, s, o - pad) && this.open(e, s, o + pad)))) return o; } return null; }
  posted(x, z, m = 0) { const l = this.posts.get(key(x, z)); if (l) for (const q of l) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + m) return true; return false; }
  // Ruchliwość okolicy, z tych samych miejsc co waga odcinków.
  busyAt(x, z) { let w = 0.3; for (const [X, Z, r, k] of BUSY) w += k * Math.exp(-((x - X) ** 2 + (z - Z) ** 2) / (r * r)); return w; }
  leave(p) { if (p.slot) { p.slot.q[p.slot.i] = null; p.slot = null; } }
  // Następny odcinek: raczej prosto i tam, gdzie jest ruch; ślepe i zagrodzone tylko z konieczności.
  choose(e) {
    let sum = 0; const l = []; for (const n of e.next) { this.want(n); if (n.shut) continue; const w = Math.exp(-Math.abs(turn(e.headOut, n.headIn)) * 1.1) * n.busy ** 0.7 * (n.next.length ? 1 : 0.25) * (n.length < 1 ? 0.4 : 1); sum += w; l.push([n, w]); }
    let r = this.sim.rand() * sum; for (const [n, w] of l) if ((r -= w) <= 0) return n; return l[0]?.[0] ?? e.twin ?? null;
  }

  // ---------- plan: kilka razy na sekundę ----------
  plan(p) {
    if (p.trip) return this.yield(p); const sim = this.sim, e = p.edge, rest = e.length - p.s; if (!p.next) p.next = this.choose(e);
    // Przejście: czeka na swoim miejscu przy krawężniku i rusza chwilę po zmianie świateł, każdy w swoim tempie.
    if (!e.crossing && p.next?.crossing && rest < 3.2 && p.mode === 'walk') {
      const go = sim.mayCross(p, p.next); if (p.hold) { if (go) { p.hold -= 6 / 60; if (p.hold <= 0) { p.hold = 0; this.leave(p); p.passed = p.next; } } else p.hold = 0.15 + hash(p.seed, this.tick) * 1.1; }
      else if (!go && p.passed !== p.next) { p.hold = 0.5; this.queueUp(p); }
    } else if (p.hold) { p.hold = 0; this.leave(p); }
    if (!p.next?.crossing && !e.crossing) p.passed = null;
    if (p.hold || p.mode !== 'walk') { p.slow = 1; return; }
    // Witryna albo krótki postój z boku ścieżki.
    if ((p.rest -= 6 / 60) < 0 && !e.crossing && rest > 3 && p.s > 1 && !e.low) { p.rest = 14 + sim.rand() * 40; this.pause(p); if (p.mode !== 'walk') return; }
    // Boczne położenie: własny pas, a przy przeszkodzie najtańszy z kilku sąsiednich.
    const lim = this.wide(e), mid = clamp(p.lat * lim, -lim, lim), base = e.kerb ? this.lane(e, p.s + STEP, mid, p.pad) ?? this.lane(e, p.s + STEP, mid) ?? mid : mid, now = this.side(p), ca = Math.cos(p.ang), sa = Math.sin(p.ang), N = []; let slow = 1, best = base, cost = 1e9;
    // Sąsiad: położenie w bok, prędkość w bok, czas do minięcia, suma promieni, prędkość wzdłuż i część tempa, poniżej której nie zwalnia (z dwojga naprzeciw siebie jedno idzie śmielej).
    for (const o of this.close(p.x, p.z)) { if (o === p) continue; const dx = o.x - p.x, dz = o.z - p.z, u = dx * ca + dz * sa - (p.front || 0), v = dz * ca - dx * sa, vo = o.v || 0, c = Math.cos((o.ang ?? 0) - p.ang), s = Math.sin((o.ang ?? 0) - p.ang); if (u < -0.4 || u > 6.5 || Math.abs(v) > 3) continue; const cs = p.pace - vo * c, t = Math.max(0, u - 0.35) / Math.max(0.05, cs); if ((cs < 0.06 && u > 0.9) || t > 4.5) continue; N.push([v, vo * s, t, p.r + (o.r ?? 0.3) + 0.14, vo * c, c > 0.5 && vo > 0.3 ? 0 : p.id < (o.id ?? -1) ? 0.75 : 0.4]); }
    for (let i = -4; i <= 4; i++) {
      const o = i === 0 ? base : clamp(now + i * 0.32, Math.min(base, -lim) - 0.1, Math.max(base, lim) + 0.1); let c = Math.abs(o - base) * 0.3 + Math.abs(o - p.off) * 0.45 - 0.05 * (o - now), hit = 1;
      for (let k = 1; k <= 4; k++) if (!this.open(e, p.s + k * STEP, o) || (e.kerb && p.pad && !(this.open(e, p.s + k * STEP, o - p.pad) && this.open(e, p.s + k * STEP, o + p.pad)))) c += 9 / k;
      for (const [v, dv, t, R, along, min] of N) { const g = Math.abs(v + dv * t - (o - now) * Math.min(1, t / 0.7)); if (g < R) { c += (1 - g / R) * (4.6 - t) * 1.3 + 0.3; if (t < 1.1) hit = Math.min(hit, clamp((Math.max(0, along) + (t - 0.25) * 0.9) / p.pace, min, 1)); } }
      if (c < cost) { cost = c; best = o; slow = hit; }
    }
    p.off = best; p.slow = slow; p.tight = !this.open(e, p.s + 1, best - 0.45) || !this.open(e, p.s + 1, best + 0.45);
  }
  // Na przystanku: zwalnia za kimś, kto idzie albo stoi tuż przed nim, i obchodzi go bokiem.
  yield(p) { p.slow = 1; p.dodge = 0; if (p.arrived || p.free) return; const c = Math.cos(p.ang), s = Math.sin(p.ang); for (const o of this.close(p.x, p.z)) { if (o === p) continue; const dx = o.x - p.x, dz = o.z - p.z, u = dx * c + dz * s, v = dz * c - dx * s, R = p.r + (o.r ?? 0.3); if (u < 0.1 || u > 1.7 || Math.abs(v) > R) continue; p.dodge = v > 0 ? -0.6 : 0.6; if (u < R + 0.25) p.slow = 0.45; } }
  side(p) { const q = p.edge.point(clamp(p.s, 0, p.edge.length), 0, this.q0 ??= {}); return (p.z - q.z) * Math.cos(q.ang) - (p.x - q.x) * Math.sin(q.ang); }
  // Ludzie z sąsiednich pól siatki i gracz; tablica jest jedna, wspólna dla kolejnych wywołań.
  close(x, z) { const G = this.grid, out = this.near; let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = G.get(key(x + i * CELL, z + j * CELL)); if (l) for (let k = 0; k < l.length; k++) out[n++] = l[k]; } const P = this.me; if (P && Math.abs(P.x - x) < 8 && Math.abs(P.z - z) < 8) out[n++] = P; out.length = n; return out; }
  // Miejsca przed pasami: rzędy po pięć osób, wypełniane od środka.
  queueUp(p) {
    const w = p.next, Q = (w.wait ??= []), a = w.headIn, [x, z] = w.p[0], c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < 20; i++) { if (Q[i] || Q[i] === false) continue; const row = Math.floor(i / 5), col = [0, -1, 1, -2, 2][i % 5], u = -(1.0 + row * 0.85 + 0.22 * hash(i, 7)), v = col * 0.72 + (hash(i, 8) - 0.5) * 0.22 + (row % 2) * 0.3, X = x + u * c - v * s, Z = z + u * s + v * c; if (this.sim.blocked(X, Z, 0) || this.wet(X, Z, 0.3) || (this.posts.get(key(X, Z)) ?? []).some((q) => Math.hypot(q[0] - X, q[1] - Z) < q[2])) { Q[i] = false; continue; } Q[i] = p; p.slot = { q: Q, i, x: X, z: Z, a }; return; }
  }
  pause(p) {
    const sim = this.sim, e = p.edge; if (Math.hypot(p.x - sim.player.x, p.z - sim.player.z) > 90) return; const free = (x, z) => !sim.blocked(x, z, 0) && !this.wet(x, z, 0.3 + p.gap / 2) && !(this.posts.get(key(x, z)) ?? []).some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 0.1) && !this.close(x, z).some((o) => o !== p && Math.hypot(o.x - x, o.z - z) < p.r + (o.r ?? 0.3) + 0.15);
    const clear = (x, z) => { const n = Math.ceil(Math.hypot(x - p.x, z - p.z) / 0.5); for (let i = 1; i <= n; i++) if (sim.blocked(p.x + ((x - p.x) * i) / n, p.z + ((z - p.z) * i) / n, 0) || this.wet(p.x + ((x - p.x) * i) / n, p.z + ((z - p.z) * i) / n, 0.1 + p.gap / 2)) return false; return true; };
    const at = (x, z, ang, what, t) => Object.assign(p, { mode: 'go', goal: { x, z, ang, what, t }, lost: 0 });
    if (p.role !== 'dog' && p.role !== 'stroller') for (const s of this.shopsNear(p.x, p.z)) { // tylko witryna przed nim, najwyżej 6 m w bok
      const d = p.r > 0.4 ? 1.25 : 0.95 + 0.4 * hash(p.seed, 31), x = s.x + Math.cos(s.a) * d, z = s.z + Math.sin(s.a) * d, dx = x - p.x, dz = z - p.z, u = dx * Math.cos(p.ang) + dz * Math.sin(p.ang); if (u < 0.5 || u > 7 || Math.hypot(dx, dz) > 8 || !free(x, z) || !clear(x, z)) continue; at(x, z, s.a + Math.PI, 'window', 5 + sim.rand() * 12); return; }
    if (p.role === 'solo' && this.seats) for (const s of this.seats) { // wolna ławka przed nim
      if (s.who?.goal?.seat === s || Math.abs(s.x - p.x) > 7 || Math.abs(s.z - p.z) > 7) continue; const x = s.x + Math.cos(s.a) * 0.4, z = s.z + Math.sin(s.a) * 0.4, dx = x - p.x, dz = z - p.z; if (dx * Math.cos(p.ang) + dz * Math.sin(p.ang) < 0.4 || sim.rand() > (p.old ? 0.9 : 0.5) || !free(x, z) || !clear(x, z)) continue; at(x, z, s.a, 'sit', 18 + sim.rand() * 45); p.goal.seat = s; s.who = p; return; }
    if (sim.rand() < (p.role === 'pair' ? 0.3 : 0.16)) { const lim = this.wide(e) + 0.35, o = (this.side(p) >= 0 ? 1 : -1) * lim, q = e.point(Math.min(e.length, p.s + 1.6), o); if (free(q.x, q.z) && clear(q.x, q.z)) at(q.x, q.z, q.ang + (o > 0 ? -1 : 1) * (0.5 + sim.rand() * 0.9), 'chat', 7 + sim.rand() * 16); }
  }

  // ---------- krok ----------
  move(p, dt) {
    const sim = this.sim, P = sim.player; if (!p.live || Math.hypot(p.x - P.x, p.z - P.z) > REACH) { if (p.trip) { this.board.quit(p); p.live = false; } if (p.spare) { p.live = false; return; } if (this.fresh > 0 || (p.id + (this.tick >> 1)) % 4 === 0) this.put(p, this.fresh > 0 ? 6 : 45, REACH - 12); return; }
    // Daleki i niewidoczny czasem przenosi się bliżej, bo inaczej tłum z czasem rozchodzi się na boki.
    if (p.id >= this.quota && !p.trip && (p.id + this.tick) % 40 === 0 && !sim.seen(p.x, p.z)) { this.leave(p); p.live = false; p.x = 1e6; return; }
    if (!p.trip && (p.id * 7 + this.tick) % 600 === 0 && Math.hypot(p.x - P.x, p.z - P.z) > 105 && !sim.seen(p.x, p.z)) { const o = { ...p }; if (!this.put(p, 45, 95)) Object.assign(p, o); return; }
    if (this.tick % 6 === p.id % 6) this.plan(p);
    if (p.gap) { if (p.tight && p.v > 0.3) p.file = Math.max(p.file, 0.3); p.file -= dt; p.wide += clamp((p.file > 0 ? 0.2 : p.gap) - p.wide, -1.1 * dt, 0.5 * dt); }
    let e = p.edge, tx, tz, v = p.pace * p.slow * (e.crossing && e.lit && this.hurry(e) ? 1.4 : 1), face = null; const goal = p.mode !== 'walk' ? p.goal : p.hold ? p.slot : null;
    if (goal) { // dojście w konkretne miejsce i postój
      const via = goal.via?.[0]; tx = via ? via[0] : goal.x; tz = via ? via[1] : goal.z; const d = Math.hypot(tx - p.x, tz - p.z), near = p.trip && p.trip.state !== 'come' ? 0.3 : 0.14;
      if (via) { v = p.pace * 0.92 * p.slow; if (d < 0.45) goal.via.shift(); } else {
        v = d < near || (p.arrived && d < 0.5) ? 0 : Math.min(p.pace * 0.9 * p.slow, 0.25 + d * 1.1); if (p.free && v) v = Math.max(v, 0.75);
        if (!v) { const first = !p.arrived; p.arrived = true; face = goal.ang ?? goal.a ?? null; if (first && p.trip) { this.board.arrive(p); if (!p.live || p.mode === 'walk' || p.goal !== goal) return; } }
      }
      if (p.trip && v) { if (d > 0.6 && p.dodge) { const a = Math.atan2(tz - p.z, tx - p.x) + p.dodge; tx = p.x + Math.cos(a) * d; tz = p.z + Math.sin(a) * d; } if ((p.lost += dt * (p.v < 0.15 ? 3 : 0.25)) > 10) { p.lost = 0; this.board.arrive(p, true); if (!p.live || p.mode === 'walk' || p.goal !== goal) return; } }
      if (p.mode === 'go' && ((v && (p.lost += dt) > 9) || (!v && (goal.t -= dt) < 0))) { if (goal.what === 'sit' && p.arrived && !v) { goal.what = 'rise'; goal.t = 2; return; } p.mode = 'walk'; p.goal = null; p.lost = 0; }
    } else {
      p.arrived = false; if (p.hold) v = 0; if (!p.next) p.next = this.choose(e);
      const n = p.next, over = p.s + LEAD - e.length, back = n && Math.abs(turn(e.headOut, n.headIn)) > 2.3, q = over > 0 && n && !back ? /* zawracając, najpierw dochodzi do końca */ n.point(Math.min(over, n.length), clamp(p.off, -this.wide(n), this.wide(n)), this.q1 ??= {}) : e.point(Math.min(p.s + LEAD, e.length), p.off, this.q1 ??= {}); tx = q.x; tz = q.z; if (!n && over > 0 && over > LEAD - 0.2) { p.live = false; return; }
    }
    // Skręt najwyżej 160° na sekundę; w ostrym zakręcie zwalnia, zamiast sunąć bokiem.
    const da = face !== null ? turn(p.ang, face) : v > 0.01 ? turn(p.ang, Math.atan2(tz - p.z, tx - p.x)) : 0, spin = clamp(da * 4.5, -2.8, 2.8); p.ang += spin * dt; p.turn = spin; if (v) v *= clamp(Math.cos(da) * 1.15, 0.12, 1); const a = v > p.v ? 1.6 : 2.8; p.v = clamp(v, p.v - a * dt, p.v + a * dt);
    let x = p.x + Math.cos(p.ang) * p.v * dt, z = p.z + Math.sin(p.ang) * p.v * dt;
    // Nikt w nikim nie stoi: łagodne rozsunięcie, gdy obrysy na siebie zachodzą. Para to odcinek w poprzek kierunku marszu, reszta to koła.
    if (!p.free && !(p.arrived && goal?.seat) && this.tick % 2 && Math.abs(p.x - P.x) < 70 && Math.abs(p.z - P.z) < 70) { const L = this.close(p.x, p.z), px = -Math.sin(p.ang), pz = Math.cos(p.ang); for (let i = 0; i < L.length; i++) { const o = L[i]; let dx = p.x - o.x, dz = p.z - o.z; if (o === p || dx * dx + dz * dz > 2.6) continue; if (o.gap) { const c = Math.cos(o.ang), q = -Math.sin(o.ang), a = clamp(dx * q + dz * c, -o.gap / 2, o.gap / 2); dx -= a * q; dz -= a * c; } if (p.gap) { const a = clamp(-(dx * px + dz * pz), -p.gap / 2, p.gap / 2); dx += a * px; dz += a * pz; } const d = Math.hypot(dx, dz), R = 0.27 + (o.r ?? 0.3) - (o.gap || 0) / 2; if (d < R && d > 1e-3) { const k = Math.min(1.1, (R - d) * 5) * dt * 2; x += (dx / d) * k; z += (dz / d) * k; } } }
    // Nikt nie schodzi z krawężnika poza pasami: krok na jezdnię zamienia się w krok wzdłuż niej.
    // Utknął w zwężeniu: zawraca, jak ktoś, kto pomylił drogę.
    if (p.mode === 'walk' && !p.trip) { if (p.v > 0.6) p.lost = Math.max(0, p.lost - dt); if (p.lost > 5) { p.lost = 0; if (e.twin && !p.hold) { p.edge = e.twin; p.s = e.length - p.s; p.off = -p.off; p.base = -(p.base ?? 0); p.next = null; return; } } }
    if (e.kerb && this.tick % 8 === p.id % 8 && !p.free && !this.wet(p.x, p.z, 0.2)) (p.dry ??= [0, 0]).splice(0, 2, p.x, p.z);
    if (!p.free && (e.kerb || p.trip || p.next?.kerb) && !e.low && this.soaked(p, x, z)) {
      const c = Math.cos(p.ang), s = Math.sin(p.ang), k = p.v * dt; let ok = false;
      for (const a of [0.35, -0.35, 0.8, -0.8, 1.3, -1.3]) { const X = p.x + (c * Math.cos(a) - s * Math.sin(a)) * k, Z = p.z + (s * Math.cos(a) + c * Math.sin(a)) * k; if (!this.soaked(p, X, Z)) { x = X; z = Z; p.ang += clamp(a, -2.6 * dt, 2.6 * dt); ok = true; break; } }
      if (!ok) { if (p.trip) { x = p.x; z = p.z; p.v *= 0.8; } else if (this.wet(p.x, p.z, 0.12) && p.dry && Math.hypot(p.dry[0] - p.x, p.dry[1] - p.z) < 4) { const d = Math.hypot(p.dry[0] - p.x, p.dry[1] - p.z) || 1, k = Math.min(1, (1.2 * dt) / d); x = p.x + (p.dry[0] - p.x) * k; z = p.z + (p.dry[1] - p.z) * k; p.lost += dt * 2; } else if (this.soaked(p, p.x, p.z)) { let S = p.s, o = null; for (let k = 0; k < 7 && o === null; k++) { S = clamp(p.s + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * STEP, 0, e.length); o = this.lane(e, S, p.off); } const q = e.point(S, o ?? 0, this.q3 ??= {}), d = Math.hypot(q.x - p.x, q.z - p.z) || 1; p.lost += dt * 2; x = p.x + ((q.x - p.x) / d) * Math.min(d, 1.2 * dt); z = p.z + ((q.z - p.z) / d) * Math.min(d, 1.2 * dt); } else { x = p.x; z = p.z; p.v *= 0.8; p.lost += dt; } }
    }
    // Na narożniku obrót pary wynosi jedną osobę nad jezdnię: szybciej schodzi się do środka.
    if (p.gap && !p.free && !e.low && p.wide > 0.21) { const h = p.wide / 2 + 0.05, c = Math.cos(p.ang) * h, q = Math.sin(p.ang) * h; if (this.wet(x - q, z + c, 0.06) || this.wet(x + q, z - c, 0.06)) { p.file = 1.5; p.wide = Math.max(0.2, p.wide - 3.5 * dt); } }
    // Peron i podłoga pojazdu: wysokość zmienia się płynnie, jak na krawężniku albo stopniu.
    const floor = e.low && !p.trip ? pitY(x, z, true) : p.free && p.goal?.y ? p.goal.y : this.ground.height(x, z), y = e.low && !p.trip ? floor : p.y + clamp(floor - p.y, -1.3 * dt, 1.3 * dt); if (!p.free && sim.blocked(x, z, floor) && !sim.blocked(p.x, p.z, p.y)) { x = p.x; z = p.z; p.lost += dt * 2; } p.x = x; p.z = z; p.y = y; if (goal) { if (p.mode === 'walk' && !p.hold) return; }
    // Postęp na ścieżce z rzutu położenia; na zakręcie przechodzi dalej, gdy jest już za węzłem.
    const q = e.point(clamp(p.s, 0, e.length), p.off, this.q2 ??= {}), along = (x - q.x) * Math.cos(q.ang) + (z - q.z) * Math.sin(q.ang); if (!goal || p.mode === 'go') p.s = clamp(p.s + clamp(along, -0.1, 0.25) + p.v * dt * 0.1, 0, e.length + 0.01);
    if (goal || !p.next || p.trip) return; const n = p.next, sharp = Math.abs(turn(e.headOut, n.headIn)) > 2.3, dn = (x - n.p[0][0]) * Math.cos(n.headIn) + (z - n.p[0][1]) * Math.sin(n.headIn);
    if (p.s >= e.length - (sharp ? 0.35 : 0.02) || (!sharp && e.length - p.s < 1.6 && dn > 0.1)) { p.edge = n; p.s = clamp(dn, 0, Math.min(n.length, 1.5)); p.next = null; p.off = clamp(p.off, -this.wide(n), this.wide(n)); e = n; if (sharp) p.off = -p.off; this.want(n); if (n.room && n.shut) p.lost += 1; }
    // Kto utknął, zawraca; znika dopiero wtedy, gdy nikt nie patrzy.
    p.lost = p.v < 0.12 && !p.hold ? p.lost + dt : Math.max(0, p.lost - dt * 0.5); if (p.lost > 5) { p.lost = 0; if (e.twin && !e.crossing) { p.edge = e.twin; p.s = Math.max(0, e.length - p.s); p.off = -p.off; p.next = null; } if ((p.stuck = (p.stuck || 0) + 1) > 3 && !sim.seen(p.x, p.z)) { p.stuck = 0; p.live = false; p.x = 1e6; } }
  }
  hurry(e) { return this.sim.greenFor(e) < 3; }
  update(dt, player) {
    this.tick++; this.looks = 10; const P = player ?? this.sim.player, sim = this.sim; this.survey();
    // Prędkość gracza z jego ruchu, żeby ustępowali mu z wyprzedzeniem.
    const m = (this.me ??= { x: P.x, z: P.z, X: P.x, Z: P.z, v: 0, ang: 0, r: 0.34 }), dx = P.x - m.X, dz = P.z - m.Z, sp = dt > 0 ? Math.hypot(dx, dz) / dt : 0; if (sp > 0.1 && sp < 14) m.ang = Math.atan2(dz, dx); m.v += ((sp < 14 ? sp : 0) - m.v) * 0.3; if (this.tick === 1 || sp * dt > 60) { this.fresh = 30; this.around = null; } else this.fresh--; // start albo skok w inne miejsce: od razu zapełnia okolicę
    m.X = P.x; m.Z = P.z; m.x = P.y > 2 ? 1e6 : P.x; m.z = P.z; // w locie nikt gracza nie omija
    if (!this.around || this.tick % 30 === 0) { this.around = []; this.total = 0; for (const c of this.cells.values()) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d > REACH) continue; const w = c.sum / (1 + (d / 60) ** 2); this.around.push({ c, w }); this.total += w; } this.quota = Math.round(Math.min(this.people.length, this.total * 0.075) * sim.share.people); }
    for (const l of this.used) l.length = 0; this.used.length = 0; this.dt = dt; this.board.update(); if (this.grid.size > 6000) this.grid.clear(); for (const p of this.people) if (p.live) { const k = key(p.x, p.z); let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); if (!l.length) this.used.push(l); l.push(p); }
    for (const p of this.people) { const far = Math.abs(p.x - P.x) + Math.abs(p.z - P.z) > 110; if (!far) this.move(p, dt); else if ((p.id + this.tick) % 2 === 0) this.move(p, Math.min(0.1, dt * 2)); } // dalecy co drugą klatkę
  }
}
