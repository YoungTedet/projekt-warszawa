// Kroki i ciało gracza: stopy na nawierzchni, skok, zeskok, szelest ubrania i oddech. Przepisy: recipes.js. Chwile kroków podaje src/player/stride.js.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = Math.random;
const SOLE = { chodnik: 'plyty', plyty: 'plyty', beton: 'plyty', kostka: 'kostka', asfalt: 'asfalt', granit: 'granit', schody: 'granit', drewno: 'drewno', trawa: 'trawa', szyna: 'metal' };
const LEVEL = { trawa: 0.75, asfalt: 0.9, drewno: 1.1 }; // przepisy mają równy szczyt, a miękkie podłoże jest cichsze
export class Body {
  constructor(bank, bus) { this.bank = bank; this.bus = bus; this.side = 1; this.phase = 0; this.up = false; }
  // k: siła kroku (chód ok. 0,75, bieg 1,5, lądowanie do 2,2)
  step(ground, k = 1) {
    const n = SOLE[ground] ?? 'plyty', fast = k > 1.15; this.side = -this.side;
    this.bank.play(`${fast ? 'bieg' : 'krok'}:${n}`, { to: this.bus, gain: 0.34 * clamp(k, 0.3, 1.7) * (fast ? 0.72 : 1) * (LEVEL[n] ?? 1), rate: 1 + 0.025 * this.side }); // lewa i prawa noga różnią się wysokością
    if (rnd() < (fast ? 0.9 : 0.45)) this.bank.play('ubranie', { to: this.bus, gain: fast ? 0.05 : 0.022, delay: 0.05 + rnd() * 0.06, rate: fast ? 1.15 : 0.95 });
  }
  jump() { this.bank.play('odbicie', { to: this.bus, gain: 0.3 }); this.bank.play('ubranie', { to: this.bus, gain: 0.08, delay: 0.05 }); }
  // v: prędkość spadania w m/s
  land(ground, v) { if (v < 1.2) return false; const k = clamp((v - 1.2) / 7), n = SOLE[ground] ?? 'plyty'; this.bank.play('zeskok', { to: this.bus, gain: 0.3 + 0.75 * k, rate: 1.08 - 0.16 * k, cut: n === 'trawa' ? 900 : 0 }); this.bank.play(`bieg:${n}`, { to: this.bus, gain: 0.25 + 0.3 * k }); if (v > 3) this.bank.play('ubranie', { to: this.bus, gain: 0.08 + 0.1 * k, delay: 0.03 }); return true; }
  // Faza oddechu 0–1: na początku wdech, w połowie wydech. Słychać go od zmęczenia ok. 0,35.
  breathe(effort, phase) {
    const p = phase - Math.floor(phase), was = this.phase, k = clamp((effort - 0.35) / 0.65); this.phase = p; if (!k || p === was) return;
    const o = { to: this.bus, rate: 0.85 + 0.35 * k }; if (p < was && was - p > 0.5) this.bank.play('wdech', { ...o, gain: 0.03 + 0.09 * k }); else if (was < 0.5 && p >= 0.5) this.bank.play('wydech', { ...o, gain: 0.04 + 0.13 * k });
  }
  // e: { step, land, jumped, effort, breath }
  frame(e, ground) { if (e.jumped && !this.up) this.jump(); this.up = !!e.jumped; const down = this.land(ground, e.land ?? 0); if (e.step && !down) this.step(ground, e.step); this.breathe(e.effort ?? 0, e.breath ?? 0); }
}
