import { Track } from './bank.js';

// Nagrane pętle pociągów: osobny zestaw dla metra i osobny dla Dworca. Gdy nagrań nie ma (jeszcze się wczytują albo brak pliku), ready() zwraca false i gra synteza.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export class Rails {
  constructor(bank, to, names) { this.bank = bank; this.names = names; this.t = Object.fromEntries(Object.keys(names).map((k) => [k, new Track(bank, to)])); this.quiet = 0; }
  ready(k = 'jazda') { return this.bank.has(this.names[k]); }
  // gain: { jazda, stoi, hamulec, hala }; v 0–1: prędkość, od której zależy wysokość i jasność jazdy
  frame(gain, v = 0) {
    const on = Object.values(gain).some((g) => g > 0.002); this.quiet = on ? 0 : this.quiet + 1;
    for (const k in this.t) { const g = gain[k] ?? 0; if (g > 0.002) this.t[k].use(this.names[k]); else if (this.quiet > 20) this.t[k].use(null); this.t[k].set(g, k === 'jazda' ? 0.72 + 0.4 * clamp(v) : 1, k === 'jazda' ? 900 + 9000 * clamp(v) : 12000, 0.15); }
  }
}
