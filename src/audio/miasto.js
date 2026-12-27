import { Track } from './bank.js';
import { SLOT } from '../people/rzeczy-siatka.js';

// Ruch i ludzie z nagrań (files.js), zawsze podpięte pod prawdziwe obiekty z gry: tramwaje, auta, autobusy, przechodnie i walizki.
// Wywołanie co 0,1 s z Sound.world(). Bez wczytanych nagrań klasy milczą.
const C = 343, rnd = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// ref: odległość, przy której dźwięk słabnie o połowę; reach: gdzie znika.
// Obroty na kolejnych biegach: prędkość, do której auto ciągnie na danym biegu. Zmiana biegu zrzuca obroty, stąd „wrrr–wrrr” przy ruszaniu spod świateł.
const BIEGI = [5, 9.5, 14, 24], obroty = (s, v) => { let g = s.gear ?? 0; while (g < 3 && v > BIEGI[g] * 0.94) g++; while (g > 0 && v < BIEGI[g - 1] * 0.62) g--; s.gear = g; return clamp(0.22 + 0.78 * (v / BIEGI[g])); };
export const HEAR = { tram: { ref: 16, reach: 230, top: 1.15 }, car: { ref: 10, reach: 125, top: 1.9 }, step: { ref: 5, reach: 24, top: 0.5 } };
const fade = (d, { ref, reach }) => (d >= reach ? 0 : (1 - d / reach) / (1 + (d / ref) ** 1.5));

// Jedno źródło w ruchu: panorama, odległość i kilka pętli na wspólnym wyjściu.
class Slot {
  constructor(snd, names) { const x = (this.ctx = snd.ctx); this.pan = x.createStereoPanner(); this.g = x.createGain(); this.g.gain.value = 0; this.g.connect(this.pan).connect(snd.bus.miasto); this.who = null; this.t = Object.fromEntries(names.map((n) => [n, new Track(snd.bank, this.g)])); }
  place(gain, side, tc = 0.12) { const t = this.ctx.currentTime; this.g.gain.setTargetAtTime(gain, t, tc); this.pan.pan.setTargetAtTime(side, t, tc); }
  free() { if (!this.who) return; this.who = null; this.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15); for (const k in this.t) { this.t[k].set(0, 1, 8000, 0.15); this.idle = 0; } }
  rest() { if (this.who || this.idle > 12) return; this.idle = (this.idle ?? 0) + 1; if (this.idle > 12) for (const k in this.t) this.t[k].use(null); } // nieużywane pętle zatrzymują się po sekundzie
}
// Najbliższe obiekty zostają przy swoich miejscach, żeby nikt nie zmieniał głosu w połowie przejazdu.
function assign(slots, near) {
  for (const s of slots) if (s.who && !near.includes(s.who)) s.free();
  for (const o of near) if (!slots.some((s) => s.who === o)) { const s = slots.find((q) => !q.who); if (s) { s.who = o; s.fresh = true; } }
  for (const s of slots) s.rest();
}

export class Vehicles {
  constructor(snd) {
    this.snd = snd; this.bank = snd.bank; this.trams = Array.from({ length: 3 }, () => new Slot(snd, ['near', 'far', 'bend', 'brake'])); this.cars = Array.from({ length: 10 }, () => new Slot(snd, ['roll', 'idle', 'bass'])); this.was = new Map(); this.warn = 0; this.t = 0;
  }
  // Odległość, strona i efekt Dopplera dla obiektu jadącego z prędkością v w kierunku ang.
  hear(x, z, v, ang) { const L = this.snd.me, dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz, L.y) + 0.5, vr = ((Math.cos(ang) * v - L.vx) * dx + (Math.sin(ang) * v - L.vz) * dz) / d; return { d, dop: C / (C + clamp(vr, -40, 40)), pan: this.snd.side(x, z) }; }

  tram(s, t, low) {
    let p = t.poses[0], best = Infinity; const L = this.snd.me; for (const q of t.poses) { const d = Math.hypot(q.x - L.x, q.z - L.z); if (d < best) { best = d; p = q; } }
    const h = this.hear(p.x, p.z, t.v, p.ang), near = clamp(1 - (h.d - 9) / 34), go = clamp(t.v / 9) ** 0.7, bend = Math.abs(wrap(t.poses[0].ang - t.poses.at(-1).ang)), cut = 15000 / (1 + h.d / 45), rate = h.dop * (0.82 + 0.22 * clamp(t.v / 11)), T = s.t;
    s.place(HEAR.tram.top * fade(h.d, HEAR.tram) * low, h.pan * 0.95, s.fresh ? 0.3 : 0.12); s.fresh = false;
    T.near.use(t.type === 'old' ? 'tramwaj:stary' : 'tramwaj:nowy'); T.near.set(go * (0.25 + 0.95 * near), rate, cut); T.far.use('tramwaj:daleko'); T.far.set(go * (1.5 - 1.1 * near), rate, cut);
    T.bend.use('tramwaj:luk'); T.bend.set(bend > 0.14 && t.v > 1 ? clamp((bend - 0.14) * 2) * (0.35 + 0.65 * clamp(t.v / 5)) * 0.95 : 0, h.dop * (0.94 + 0.03 * (t.id % 5)), cut, 0.25);
    T.brake.use('tramwaj:hamulec'); T.brake.set(t.acc < -0.4 && t.v > 0.4 && t.v < 7 ? 0.5 * (1 - t.v / 9) : 0, h.dop * (0.9 + t.v / 45), cut, 0.2);
  }
  // Zdarzenia tramwajów: stukot wózków na zwrotnicy lub krzyżowaniu, dzwonek przy odjeździe i przed kimś na torach.
  events(sim, low, dt) {
    const L = this.snd.me; this.warn -= dt;
    for (const t of sim.trams) {
      const d = Math.hypot(t.x - L.x, t.z - L.z), w = this.was.get(t); if (d > 150 || low < 0.2 || !t.poses?.length) { if (w) this.was.delete(t); continue; }
      const now = { edge: t.edge, v: t.v, knock: w?.knock ?? 0, at: (w?.at ?? 9 + rnd() * 30) - t.v * dt }; this.was.set(t, now); if (!w) continue; now.knock -= dt;
      const cross = t.edge !== w.edge && now.knock <= 0; if (t.v > 1.5 && (cross || now.at < 0)) { // zmiana odcinka = zwrotnica; poza tym złącze szyn co kilkadziesiąt metrów
        now.knock = 1.2; now.at = 28 + rnd() * 30; t.poses.slice(0, 5).forEach((q, i) => this.snd.street.at('stukot', q.x, q.z, { reach: 120, ref: 13, y: 0.3, gain: (cross ? 0.75 : 0.45) * clamp(0.4 + t.v / 12), delay: Math.min(2.5, (i * 6.5) / t.v), rate: 0.95 + 0.1 * rnd() })); }
      if (w.v < 0.02 && t.v > 0.02) this.ring(t, 0.55);
      const u = (L.x - t.x) * Math.cos(t.ang) + (L.z - t.z) * Math.sin(t.ang), a = Math.abs(-(L.x - t.x) * Math.sin(t.ang) + (L.z - t.z) * Math.cos(t.ang)); if (u > 0 && u < 30 && a < 2.4 && L.y < 3 && t.v > 1 && this.warn < 0) { this.warn = 1.5; this.ring(t, 0.95); }
    }
  }
  ring(t, gain) { if (!this.bank.has('dzwonekTramwaju')) return this.snd.bell(t.x, t.z, 2); this.snd.street.at('dzwonekTramwaju', t.x, t.z, { reach: 170, ref: 15, y: 3, gain, rate: 0.96 + 0.02 * (t.id % 5) }); }

  car(s, c, low) {
    const h = this.hear(c.fx, c.fz, c.v, c.ang), bus = c.kind.id === 'bus' || c.kind.big, T = s.t, go = (c.v / 13) ** 1.15, cut = 15000 / (1 + h.d / 30);
    s.place(HEAR.car.top * fade(h.d, HEAR.car) * low * (bus ? 1.35 : 1), h.pan, s.fresh ? 0.25 : 0.1);
    T.roll.use(bus || c.kind.id === 'van' ? 'dostawczy' : `auto:${1 + (c.id % 5)}`); T.roll.set(clamp(go, 0, 1.3), h.dop * (bus ? 0.8 : 0.88) * (0.78 + 0.28 * clamp(c.v / 13)), cut, 0.1);
    // Silnik: gra głośniej pod obciążeniem i idzie za obrotami; elektryczne (co dziewiąte) tylko szumią oponami.
    const quiet = (c.tint ?? 0) % 9 === 0 && !bus, own = !bus && this.bank.loops.has('auto:stoi'), fresh = s.fresh, was = fresh ? c.v : s.v; s.acc = fresh ? 0 : (s.acc ?? 0) + (clamp((c.v - was) / 0.1, -8, 6) - (s.acc ?? 0)) * 0.35;
    const rev = obroty(s, c.v), load = clamp(s.acc / 2.2), tone = ((c.id * 5) % 8) / 50; T.idle.use(quiet ? null : own ? 'auto:stoi' : 'autobus:stoi');
    T.idle.set(bus ? 0.6 + 0.5 * load : (own ? 0.3 : 0.2) * (1 + 1.3 * load + 0.5 * rev), h.dop * (bus ? 0.9 + 0.35 * rev : own ? 0.72 + tone + 0.95 * rev : 1.2 + 0.6 * rev), bus ? cut : (own ? 2600 : 1300) * (1 + 0.8 * load), 0.12);
    // Co trzynaste auto gra na cały regulator: z ulicy słychać sam bas, wyraźniej, gdy stoi z otwartą szybą.
    const loud = !bus && c.id % 13 === 4 && c.kind.id !== 'van'; T.bass.use(loud ? 'basy' : null); if (loud) T.bass.set(0.75, 1, 420 + 380 * clamp(1 - c.v / 4), 0.2);
    const go0 = !fresh && was < 0.2 && c.v >= 0.2; if (bus && go0) this.bank.play('autobus:rusza', { to: s.g, gain: 0.85, far: true });
    if (!bus && !quiet && go0 && this.t - (s.went ?? -99) > 5 && rnd() < 0.85) { s.went = this.t; this.bank.play('auto:rusza', { to: s.g, gain: 0.5, far: true, cut: 8000, rate: 0.92 + ((c.id * 3) % 7) / 45 }); }
    if (!fresh && was >= 1.5 && c.v < 1.5 && (bus || c.id % 3 === 1)) this.bank.play('hamulec', { to: s.g, gain: c.id % 6 === 1 ? 0.55 : 0.3, far: true, cut: c.id % 6 === 1 ? 9000 : 4200, rate: 0.92 + tone }); // co szóste auto ma piszczące hamulce, a co szóste tylko szumiące
    // Koła na włazach i łatach: przednie, a po chwili tylne.
    s.hole = (fresh ? 8 + rnd() * 50 : (s.hole ?? 30)) - c.v * 0.1; if (s.hole < 0) { s.hole = 38 + rnd() * 85; if (c.v > 4) for (const [t, k] of [[0, 1], [(c.kind.length * 0.6) / c.v, 0.8]]) this.bank.play('wlaz', { to: s.g, gain: (bus ? 0.75 : 0.5) * k * clamp(c.v / 12), rate: bus ? 0.78 : 1, delay: t, far: true }); }
    s.v = c.v; s.fresh = false; // dźwięk jedzie razem z autem
  }
  frame(sim, low, dt) {
    const L = this.snd.me, close = (list, x, z, H, v) => (low < 0.02 || L.y > 140 ? [] : list.filter((o) => Math.abs(o[x] - L.x) < H.reach && Math.abs(o[z] - L.z) < H.reach).map((o) => [Math.hypot(o[x] - L.x, o[z] - L.z) - o.v * v, o]).sort((a, b) => a[0] - b[0]));
    this.t += dt; const T = close(sim.trams.filter((t) => t.poses?.length), 'x', 'z', HEAR.tram, 1).slice(0, 3).map((q) => q[1]), A = close(sim.cars.filter((c) => !c.away), 'fx', 'fz', HEAR.car, 1.5).slice(0, 10).map((q) => q[1]);
    assign(this.trams, T); assign(this.cars, A); for (const s of this.trams) if (s.who) this.tram(s, s.who, low); for (const s of this.cars) if (s.who) this.car(s, s.who, low); this.events(sim, low, dt);
  }
}

// Kroki przechodniów: stopa dotyka ziemi, gdy faza chodu przechodzi przez 0 albo 0,5 (crowd.js), więc dźwięk zgadza się z obrazem. Działa na ulicy, w przejściu, w metrze i na Dworcu.
export class Walkers {
  constructor(snd) { this.snd = snd; this.seen = new Map(); this.shoes = new WeakMap(); this.wheels = null; }
  shoe(a) {
    let s = this.shoes.get(a); if (s) return s; const k = a.who?.slots, has = (n) => !!k?.has?.(SLOT[n]), dress = has('dress') || has('skirt') || has('jacket'), r = ((a.row ?? 0) * 0.61803) % 1, kid = a.clip === 'kid';
    s = kid ? 'miekki' : a.who?.woman ?? a.woman ? (a.clip !== 'old' && r < (dress ? 0.75 : 0.25) ? 'obcas' : 'miekki') : r < (dress ? 0.9 : 0.4) ? 'twardy' : 'miekki'; this.shoes.set(a, s); return s;
  }
  frame(actors, places, dt) {
    const L = this.snd.me, R = HEAR.step.reach, near = []; for (const a of actors) { if (!a.live || a.inside || a.once || Math.abs(a.y - L.y) > 3.2 || !(a.speed > 0.3) || !(a.gait < 1.6)) continue; const d = Math.hypot(a.x - L.x, a.z - L.z); if (d < R) near.push([d, a]); }
    near.sort((a, b) => a[0] - b[0]); near.length = Math.min(near.length, 6); const now = new Map(); let bag = null;
    for (const [d, a] of near) {
      const was = this.seen.get(a), f = a.f, w = { f, next: was?.next }; now.set(a, w); if (!bag && (a.clip === 'trolley' || a.clip === 'wWalizka') && d < 20) bag = a; if (!was) continue; const v = (f - was.f) / dt; if (!(v > 0.1 && v < 4)) continue;
      const half = Math.floor(f * 2 + 1e-6) / 2 + 0.5, wait = (half - f) / v; if (wait > dt * 1.15 || w.next === half) continue; w.next = half; // następny krok wypada przed kolejnym wywołaniem
      const shoe = this.shoe(a), soft = a.y > -1 && places?.at(a.x, a.z) === 'trawa', k = clamp(a.speed / 1.4, 0.5, 1.3); this.snd.street.at(`przechodzien:${shoe}`, a.x, a.z, { reach: R, ref: HEAR.step.ref, y: a.y, gain: HEAR.step.top * k * (soft ? 0.35 : shoe === 'obcas' ? 0.9 : 1), cut: soft ? 700 : 0, delay: wait, bus: this.snd.bus.ludzie, rate: 0.93 + 0.14 * ((((a.row ?? 0) * 7) % 10) / 10) });
    }
    this.seen = now; if (bag) this.wheels?.set(bag.x, bag.z, 0.55 * fade(Math.hypot(bag.x - L.x, bag.z - L.z), { ref: 5, reach: 20 }) * clamp(bag.speed / 1.3), 12000); else this.wheels?.set(undefined, undefined, 0);
  }
}
