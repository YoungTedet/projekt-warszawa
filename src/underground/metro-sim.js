// Ruch na stacji Centrum: rozkład i jazda pociągów, bramki, windy, odliczanie na tablicach. Bez three.js i bez DOM, działa w testach.
import { CENTRUM_FRAME } from './metro-frame.js';
import { FLAPS, LIFTS, S0, S1 } from './metro-plan.js';

export const HEADWAY = 150, DWELL = 27; // s; odstęp jak na tablicach ze zdjęć w godzinach dnia (ok. 2,5 min)
const CRUISE = 14, BRAKE = 1.1, START = 1.0, FROM = 230, CAR = 19.6, CARS = 6;
export const TRAIN = { car: CAR, cars: CARS, length: CAR * CARS, floor: 1.1, track: 3.38, stop: (S0 + S1) / 2 };
const T_BRAKE = CRUISE / BRAKE, D_BRAKE = CRUISE * CRUISE / (2 * BRAKE), T_ARRIVE = T_BRAKE + (FROM - D_BRAKE) / CRUISE;
const T_ACC = CRUISE / START, D_ACC = CRUISE * CRUISE / (2 * START), T_LEAVE = T_ACC + (FROM - D_ACC) / CRUISE;
export const ARRIVE = T_ARRIVE;

// Położenie składu względem miejsca zatrzymania (m, ujemne przed stacją), prędkość i otwarcie drzwi (0–1) dla czasu od pojawienia się w tunelu.
export function motion(tau) {
  if (tau < 0) return null;
  if (tau < T_ARRIVE) { const q = T_ARRIVE - tau; return q > T_BRAKE ? { x: -(D_BRAKE + (q - T_BRAKE) * CRUISE), v: CRUISE, a: 0, door: 0 } : { x: -0.5 * BRAKE * q * q, v: BRAKE * q, a: -1, door: 0 }; }
  const d = tau - T_ARRIVE; if (d < DWELL) return { x: 0, v: 0, a: 0, door: Math.max(0, Math.min(1, (d - 1.2) / 1.6, (DWELL - 2.2 - d) / 1.8)), closing: d > DWELL - 6 && d < DWELL - 2.2 };
  const q = d - DWELL; if (q > T_LEAVE) return null;
  return q < T_ACC ? { x: 0.5 * START * q * q, v: START * q, a: 1, door: 0 } : { x: D_ACC + (q - T_ACC) * CRUISE, v: CRUISE, a: 0, door: 0 };
}
// Typy składów na M1 z grubsza według liczby pociągów: Varsovia, Metropolis, Inspiro i ostatnie sztuki serii 81.
export const TYPES = ['varsovia', 'metropolis', 'inspiro', 'seria81'];
const SHARE = [0.45, 0.78, 0.96, 1];
const hash = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// dir 1 = na południe (Kabaty, tor przy peronie zachodnim), −1 = na północ (Młociny, peron wschodni).
export const TRACKS = [{ dir: 1, t: -TRAIN.track, to: 'KABATY', shift: 128 }, { dir: -1, t: TRAIN.track, to: 'MŁOCINY', shift: 60 }];

// Układ stacji dla symulacji: rama, tory, miejsce zatrzymania (s środka składu), bramki, windy, typy składów z progami losowania
// oraz wysokości `deep` (poniżej czuć podmuch pociągu) i `low` (poniżej jest już peron: podmuch pełny).
export const CENTRUM = { name: 'Metro Centrum', frame: CENTRUM_FRAME, tracks: TRACKS, stop: TRAIN.stop, flaps: FLAPS, lifts: LIFTS, types: TYPES, share: SHARE, deep: -9, low: -13, y: -14.5, area: [-60, 145, 26] };

export const current = { sim: null, more: [] }; // stacje w scenie: Centrum i obie linie Świętokrzyskiej (`more`); czyta je dźwięk (src/audio.js)

export class MetroSim {
  constructor(st = CENTRUM) {
    this.st = st; this.clock = 0; this.events = []; this.wind = 0;
    this.trains = st.tracks.map((k) => ({ ...k, on: false, s: 0, v: 0, a: 0, door: 0, type: st.types[0], number: 0 }));
    this.lifts = st.lifts.map((l) => ({ l, y: l.stops[0].y, i: 0, step: 1, door: 1, wait: 0, moving: false, used: false }));
    for (const q of this.lifts) this.place(q);
    this.settle();
  }
  tau(k) { return (this.clock + k.shift) % HEADWAY; }
  // Sekundy do kolejnych przyjazdów na dany tor; 0 = pociąg stoi.
  next(i, n = 2) { const k = this.st.tracks[i], u = this.tau(k), first = u < T_ARRIVE ? T_ARRIVE - u : u < T_ARRIVE + DWELL ? 0 : HEADWAY - u + T_ARRIVE; return Array.from({ length: n }, (_, j) => first === 0 && j ? HEADWAY - u + T_ARRIVE + (j - 1) * HEADWAY : first + j * HEADWAY); }
  settle() {
    const { tracks, types, share, stop } = this.st; tracks.forEach((k, i) => {
      const u = this.tau(k), m = motion(u), q = this.trains[i], was = q.door, wasV = q.v, on = !!m; q.number = Math.floor((this.clock + k.shift) / HEADWAY) * 2 + i;
      q.type = types[share.findIndex((v) => hash(q.number) < v)]; q.on = on; if (!on) { q.v = 0; q.door = 0; return; }
      q.s = stop + k.dir * m.x; q.v = m.v; q.a = m.a; q.door = m.door;
      if (was === 0 && m.door > 0) this.events.push({ kind: 'drzwi', i }); if (m.closing && !q.closing) this.events.push({ kind: 'sygnał', i });
      if (wasV > 0 && m.v === 0) this.events.push({ kind: 'stop', i }); q.closing = !!m.closing;
    });
  }
  // me: { x, y, z } – gracz; can be null w testach. Zwracane zdarzenia zbiera dźwięk.
  update(dt, me) {
    this.clock += dt; if (this.events.length > 40) this.events.length = 0; this.settle(); // zdarzenia odbiera dźwięk
    const [s, t] = me ? this.st.frame.ST(me.x, me.z) : [1e6, 0], y = me?.y ?? 0;
    this.gates(dt, s, t, y); for (const q of this.lifts) this.lift(q, dt, s, t, y);
    // Podmuch: czoło jadącego składu w pobliżu gracza stojącego na peronie albo antresoli.
    let w = 0; if (y < this.st.deep) for (const q of this.trains) if (q.on && q.v > 1) { const d = Math.max(0, Math.abs(q.s - s) - TRAIN.length / 2); w = Math.max(w, (q.v / CRUISE) * Math.exp(-d / 35) * (y < this.st.low ? 1 : 0.5) * (Math.sign(q.t) === Math.sign(t) ? 1 : 0.6)); }
    this.wind += (w - this.wind) * (1 - Math.exp(-dt * 2));
  }
  gates(dt, s, t, y) {
    const folk = this.folk ?? []; // podróżni [s, t, y] też otwierają bramki
    for (const f of this.st.flaps) {
      const a = f.axis === 's' ? s - f.s : t - f.t, c = f.axis === 's' ? t - f.t : s - f.s, near = Math.abs(y - f.y) < 1 && Math.abs(a) < 1.7 && Math.abs(c) < f.w / 2 + 0.24 || folk.some((q) => Math.abs(q[2] - f.y) < 1 && Math.abs(f.axis === 's' ? q[0] - f.s : q[1] - f.t) < 1.2 && Math.abs(f.axis === 's' ? q[1] - f.t : q[0] - f.s) < f.w / 2), was = f.open;
      f.open = Math.max(0, Math.min(1, f.open + (near ? 6 : -2.5) * dt)); if (near && was === 0) this.events.push({ kind: 'bramka', s: f.s, t: f.t, y: f.y });
      f.solid.off = f.open > 0.25;
    }
  }
  // Winda: podjeżdża do czekającego, po wejściu gracza jedzie na następny przystanek; trzy przystanki obsługuje na przemian w górę i w dół.
  lift(q, dt, s, t, y) {
    const { l } = q, [s0, s1] = l.s, [t0, t1] = l.t, inside = s > s0 + 0.3 && s < s1 - 0.3 && t > t0 && t < t1 && Math.abs(y - q.y) < 0.6, clear = !(s > s0 - 0.5 && s < s1 + 0.5 && t > t0 - 0.3 && t < t1 + 0.3 && Math.abs(y - q.y) < 1.5) || inside;
    if (q.moving) {
      const to = l.stops[q.to].y;
      if (q.door > 0) { q.door = clear ? Math.max(0, q.door - dt * 0.9) : Math.min(1, q.door + dt); } else { const d = to - q.y, m = Math.sign(d) * Math.min(Math.abs(d), 1.5 * dt); q.y += m; if (Math.abs(to - q.y) < 1e-4) { q.y = to; q.i = q.to; q.moving = false; q.wait = 0; this.events.push({ kind: 'winda', s: l.mid[0], t: l.mid[1], y: q.y }); } }
    } else {
      q.door = Math.min(1, q.door + dt * 0.9); q.wait = inside ? q.wait + dt : 0; if (!inside) q.used = false;
      if (inside && q.wait > (q.used ? 7 : 1.6)) { if (!l.stops[q.i + q.step]) q.step = -q.step; q.to = q.i + q.step; q.moving = q.used = true; }
      else if (!inside) { // wezwanie z innego poziomu
        const k = l.stops.findIndex((p, i) => i !== q.i && Math.abs(y - p.y) < 0.6 && Math.hypot(s - p.s, t - l.mid[1]) < 2.4); if (k >= 0) { q.to = k; q.moving = true; }
      }
    }
    this.place(q);
  }
  place(q) { q.l.floor.y = q.y; if (q.l.floor.box) q.l.floor.lo = q.l.floor.hi = q.y; q.l.stops.forEach((p, i) => { p.open = i === q.i && !(q.moving && q.door === 0) ? q.door : 0; p.solid.off = p.open > 0.6; }); }
}
