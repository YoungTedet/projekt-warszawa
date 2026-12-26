import { Track } from './bank.js';
import { FAST } from '../traffic/szybkie.js';

// Ryk szybkiego auta (traffic/szybkie.js): trzy pętle silnika na różnych obrotach płynnie przechodzą jedna w drugą, do tego strzały z wydechu.
// Pętle składa scripts/silniki.py z nagrań na wolnej licencji. Liczone w każdej klatce, bo przy 100 km/h Doppler zmienia się szybko.
const C = 343, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = Math.random;
export const ROAR = { ref: 55, reach: 460, top: 2.1 }; // słychać go ze 150 m i dalej
const REVS = { gruchot: [1500, 3200, 5400], bawaria: [1800, 4000, 6500], ferrati: [2200, 5000, 8200] }, LEVEL = { gruchot: 1.0, bawaria: 0.95, ferrati: 1.0 }; // obroty, na których zbudowano pętle
export const loopSeconds = (rpm) => (Math.round((3 * rpm) / 120) * 120) / rpm; // ta sama liczba pełnych cykli co w silniki.py
export const ROAR_FILES = { ...Object.fromEntries(Object.entries(REVS).flatMap(([id, l]) => l.map((rpm, i) => [`silnik:${id}:${i}`, { list: [`silnik-${id}-${i + 1}.mp3`], dl: loopSeconds(rpm) }]))), 'szybkie:strzal': { list: ['strzal-1.mp3', 'strzal-2.mp3', 'strzal-3.mp3'] } };
export const loud = (d) => (d >= ROAR.reach ? 0 : (1 - d / ROAR.reach) / (1 + (d / ROAR.ref) ** 1.25));

export class Ryk {
  constructor(snd) {
    this.snd = snd; const x = (this.ctx = snd.ctx); this.g = x.createGain(); this.g.gain.value = 0; this.pan = x.createStereoPanner(); this.air = x.createBiquadFilter(); this.air.type = 'lowpass'; this.air.frequency.value = 12000; this.air.Q.value = 0.3; this.g.connect(this.air).connect(this.pan).connect(snd.bus.miasto); // air: powietrze i mury zabierają górę pasma
    this.t = [0, 1, 2].map(() => new Track(snd.bank, this.g)); this.seq = 0; this.shade = 0; this.who = null; this.rest = 0;
  }
  frame(sim, low, dt, hidden) {
    const S = sim?.sport, c = S?.on, x = this.ctx, now = x.currentTime; if (S && !this.asked && (c || S.wait < 40)) { this.asked = true; this.snd.bank.load(ROAR_FILES, this.get); } // pliki pobierają się dopiero przed pierwszym przejazdem
    if (!c || c.away) { if (this.who) { this.who = null; this.rest = 2; this.g.gain.setTargetAtTime(0, now, 0.4); } else if (this.rest > 0 && (this.rest -= dt) <= 0) for (const t of this.t) t.use(null); return; }
    const id = c.kind.id, L = this.snd.me, h = c.kind.length / 2, X = c.fx - Math.cos(c.ang) * h, Z = c.fz - Math.sin(c.ang) * h, dx = X - L.x, dz = Z - L.z, d = Math.hypot(dx, dz, L.y - (c.y || 0)) + 0.5, M = S.engine;
    if (this.who !== c) { this.who = c; this.seq = M.seq; this.near = d; } const vr = ((Math.cos(c.ang) * c.v - L.vx) * dx + (Math.sin(c.ang) * c.v - L.vz) * dz) / d, dop = C / (C + clamp(vr, -60, 60)), side = this.snd.side(X, Z);
    if ((this.look = (this.look ?? 0) - dt) < 0) { this.look = 0.15; this.dark = d > 20 && hidden ? (hidden(X, Z) ? 1 : 0) : 0; } this.shade += (this.dark - this.shade) * Math.min(1, dt * 3.5); // za rogiem ciszej i głucho, z miękkim przejściem
    const load = 0.42 + 0.58 * M.gas, rev = M.rpm / FAST[id].red, vol = ROAR.top * LEVEL[id] * loud(d) * low * (1 - 0.45 * this.shade) * load * (0.5 + 0.6 * clamp(rev)); this.g.gain.setTargetAtTime(vol, now, 0.04); this.pan.pan.setTargetAtTime(side, now, 0.06); this.air.frequency.setTargetAtTime((14000 / (1 + d / 90)) * (1 - 0.82 * this.shade) + 350, now, 0.08);
    const R = REVS[id], r = M.rpm, w = [0, 0, 0]; if (r <= R[0]) w[0] = 1; else if (r >= R[2]) w[2] = 1; else { const i = r < R[1] ? 0 : 1, q = Math.log(r / R[i]) / Math.log(R[i + 1] / R[i]); w[i] = Math.cos((q * Math.PI) / 2); w[i + 1] = Math.sin((q * Math.PI) / 2); }
    this.t.forEach((t, i) => { t.use(`silnik:${id}:${i}`); t.set(w[i], (r / R[i]) * dop, 900 + 9500 * (0.25 + 0.75 * M.gas) * (0.4 + 0.6 * rev), 0.035); });
    if (M.seq !== this.seq) { this.seq = M.seq; this.snd.bank.play('szybkie:strzal', { to: this.pan, gain: vol / load * 1.5 * M.pop * (id === 'gruchot' ? 1.3 : 1), rate: 0.85 + 0.4 * rnd(), cut: 6500 / (1 + d / 70) * (1 - 0.7 * this.shade) + 300, delay: Math.min(0.4, d / C) }); }
  }
}
