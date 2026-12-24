// Krok gracza: faza liczona z przebytej drogi, a z niej ruch kamery, chwila uderzenia stopy (dźwięk) i nogi widocznego ciała. Bez DOM i three.js.
// Liczby i źródła: docs/ruch-gracza.md.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
// Udział biegu w ruchu: człowiek przechodzi z chodu w bieg przy ok. 2–2,5 m/s.
export const running = (v) => smooth(2.1, 3.1, v);
// Kroki na sekundę i długość kroku w metrach.
export const cadence = (v) => mix(1.5 + 0.5625 * (Math.min(v, 3) - 0.6), 2.65 + 0.15 * (v - 2.5), running(v));
export const stepLength = (v) => Math.max(0.35, v / cadence(v));

// Wychylenia wzroku przy pełnym ruchu kamery, od środka (m). lag: o jaką część kroku po dotknięciu ziemi głowa jest najniżej.
const HEAD = { walk: { up: 0.024, side: 0.016, lag: 0.05 }, run: { up: 0.044, side: 0.02, lag: 0.2 } };
const KNEE = { w: 11.8, z: 0.75, gain: 0.7, deep: 0.42 }; // ugięcie nóg po lądowaniu: sprężyna z tłumieniem

export class Stride {
  constructor() { this.amount = 1; this.reset(); }
  // s: licznik kroków (całkowita = stopa dotyka ziemi, parzyste: prawa), v: wygładzona prędkość, hit: siła kroku w tej klatce (0 = brak)
  reset() { this.s = 0.5; this.v = 0; this.hit = 0; this.bob = 0; this.dip = 0; this.dv = 0; this.eye = 0; this.lean = 0; this.tilt = 0; this.effort = 0; this.breath = 0; this.ox = 0; this.oz = 0; this.wx = 0; this.wz = 0; this.out = { x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 }; }
  // m: Mover po ruchu w tej klatce
  update(m, dt) {
    this.hit = 0; if (!(dt > 0)) return this.out;
    const v = m.flying ? 0 : m.speed, near = (w) => 1 - Math.exp(-dt * w), s = Math.sin(m.yaw), c = Math.cos(m.yaw), r = running(v);
    // Przyspieszenie w osiach patrzenia, do lekkiego pochylenia.
    const ax = m.flying ? 0 : (m.vx - this.ox) / dt, az = m.flying ? 0 : (m.vz - this.oz) / dt; this.ox = m.vx; this.oz = m.vz; const ahead = clamp(-s * ax - c * az, -9, 9), aside = clamp(c * ax - s * az, -9, 9);
    if (m.ground && !m.flying) {
      if (v > 0.12) { const before = Math.floor(this.s); this.s += (v * dt) / stepLength(v); if (Math.floor(this.s) > before) this.hit = mix(0.75, 1.5, r) * clamp(v / 1.4, 0.45, 1); }
      else if (this.v < 0.12) this.s = Math.round(this.s) + 0.5; // postój: następna stopa dotknie ziemi po pół kroku; kołysanie jest już wtedy zerowe
      if (this.s > 4096) this.s -= 4096;
    }
    this.v += (v * (m.ground ? 1 : 0.35) - this.v) * near(v < this.v ? 7 : 5);
    // Lądowanie i progi.
    if (m.land > 0.6) { this.dv -= m.land * KNEE.gain; this.hit = Math.max(this.hit, clamp(m.land / 3, 0.8, 2.2)); }
    for (let n = Math.ceil(dt / 0.01), h = dt / n; n > 0; n--) { this.dv += (-KNEE.w * KNEE.w * this.dip - 2 * KNEE.z * KNEE.w * this.dv) * h; this.dip = clamp(this.dip + this.dv * h, -KNEE.deep, 0.06); if (this.dip <= -KNEE.deep && this.dv < 0) this.dv = 0; }
    this.eye = clamp(this.eye - m.step, -0.5, 0.5) * Math.exp(-dt * 11); this.wx = (this.wx - m.slipX) * Math.exp(-dt * 9); this.wz = (this.wz - m.slipZ) * Math.exp(-dt * 9); // w metrach świata, nie patrzenia
    this.lean += (ahead - this.lean) * near(5); this.tilt += (aside * r - this.tilt) * near(4);
    // Zmęczenie rośnie przez ok. 25 s biegu i mija w podobnym czasie; słychać je i widać dopiero po dłuższym biegu.
    this.effort = clamp(this.effort + (r > 0.5 ? (dt / 25) * clamp(v / 6) : -dt / 22)); this.breath = (this.breath + dt * mix(0.28, 0.62, this.effort)) % 1;

    const R = running(this.v), w = smooth(0.1, 1.6, this.v), up = mix(HEAD.walk.up * clamp(this.v / 1.9), HEAD.run.up, R) * w, side = mix(HEAD.walk.side, HEAD.run.side, R) * w, lag = mix(HEAD.walk.lag, HEAD.run.lag, R), a = this.amount, o = this.out;
    const bob = -Math.cos(TAU * (this.s - lag)) * up, sway = Math.sin(Math.PI * (this.s - 0.02)) * side * -1, puff = -Math.cos(TAU * this.breath) * 0.006 * smooth(0.35, 0.9, this.effort) * (1 - R);
    this.bob = bob; o.x = sway * a; o.y = (bob + this.dip + puff) * a + this.eye;
    // Oczy trzymają cel: przesunięcie głowy równoważy obrót wokół punktu 14 m przed graczem. Horyzont prawie się nie przechyla.
    o.pitch = (-bob / 14 - clamp(this.lean, -6, 6) * 0.0016) * a; o.yaw = (sway / 14) * a; o.roll = clamp(-this.tilt * 0.0018, -0.014, 0.014) * a;
    return o;
  }
}
