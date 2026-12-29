import { Grajace } from './grajace.js';
import { Track } from './bank.js';
import { contactOf } from '../skate/ruch.js';

// Dźwięki deski (nagrania ze skateparków, a gdzie ich brak, synteza): zdarzenia i stan fizyki (src/skate/skater.js) zamienione na uderzenia i pętle z Bank.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = Math.random, G = 9.4;
// Asfalt, kostka, płyty i chodnik brzmią jednakowo, jednym nagraniem asfaltu i bez stuku fug (życzenie Tadeusza z 25 grudnia 2026).
// Nawierzchnia: roll głośność toczenia, cut górna granica stuku (Hz), rate wysokość stuku, body ile odpowiada podłoże, as = pętla innej nawierzchni.
export const SURF = {
  asfalt: { roll: 0.40, cut: 9000, rate: 1, body: 0.8 }, plyty: { roll: 0.40, cut: 9000, rate: 1.03, body: 0.9, as: 'asfalt' }, chodnik: { roll: 0.40, cut: 9000, rate: 1.03, body: 0.9, as: 'asfalt' }, kostka: { roll: 0.40, cut: 9000, rate: 1.02, body: 0.85, as: 'asfalt' },
  granit: { roll: 0.19, cut: 15000, rate: 1.06, body: 0.95 }, beton: { roll: 0.24, cut: 13000, rate: 1, body: 1 }, drewno: { roll: 0.36, cut: 5200, rate: 0.78, body: 1.6 }, trawa: { roll: 0.3, cut: 750, rate: 0.85, body: 0.7 }, szyna: { roll: 0.40, cut: 14000, rate: 1.05, body: 0.9 },
};
// Fugi: [odstęp w metrach, siła]. Deski pomostu mają je w samej pętli.
export const JOINT = { beton: [3.53, 0.35], granit: [0.6, 0.3], szyna: [0.7, 0.9] };
// Siła toczenia względem jazdy 5 m/s; rośnie aż do najszybszych zjazdów (14 m/s).
export const pace = (v) => (v < 5 ? (v / 5) ** 1.15 : (Math.min(v, 15) / 5) ** 0.8);
export class Board {
  constructor(bank, out) { this.bank = bank; this.out = out; this.roll = new Track(bank, out); this.edge = new Track(bank, out); this.skid = new Track(bank, out); this.studs = new Track(bank, out); this.wind = new Track(bank, out); this.ground = 'plyty'; this.s = null; this.far = 0; this.held = false; this.gra = new Grajace(); }
  get surf() { return SURF[this.ground] ?? SURF.plyty; }
  // hard: dźwięk samej deski lub krawędzi, niezależny od nawierzchni
  play(name, gain, o = {}) { const S = this.surf; return this.bank.play(name, { to: this.out, gain, ...o, rate: (o.rate ?? 1) * (o.hard ? 1 : S.rate), cut: o.hard ? o.cut ?? 0 : Math.min(o.cut ?? 20000, S.cut) }); }

  event(type, d = {}) {
    const s = this.s ?? {}, soft = this.ground === 'trawa', S = this.surf;
    if (type === 'pop') { const p = clamp(d.power ?? 0.5); this.play('pop', (soft ? 0.12 : 0.2) + 0.8 * p, { rate: (s.nollie ? 1.07 : 1) * (0.96 + 0.08 * p), cut: 3500 + 11000 * p }); this.play('thud', 0.16 * p * S.body, { rate: 1.5 }); }
    else if (type === 'flip') this.play('flick', 0.2, { hard: true });
    else if (type === 'touch') this.land(s, d);
    else if (type === 'rzucona') { this.land({}, { k: 0.38 }); this.play('clatter', 0.16, { delay: 0.05 }); } else if (type === 'wskok') { this.play('thud', 0.3 * S.body, { rate: 1.2 }); this.play('catch', 0.2, { hard: true, rate: 0.85 }); } // deska rzucona pod nogi i stopy na blacie
    else if (type === 'catch') this.play('catch', d.perfect ? 0.5 : 0.36, { hard: true, rate: d.perfect ? 1.08 : 0.94 });
    else if (type === 'grind') this.hitEdge(s.grind, d.swap);
    else if (type === 'kerb') { const g = 0.32 + (d.k ?? 0.3); this.play('kerb', g); if (d.scrape) this.play('stone', 0.3, { hard: true }); else if (!d.stop) this.play('kerb', g * 0.8, { delay: 0.41 / Math.max(1.2, s.v ?? 2) }); } // druga oś chwilę później
    else if (type === 'plytki') this.play('kerb', 0.16 + 0.2 * d.k, { rate: 1.25 });
    else if (type === 'push') this.play('push', 0.34, { cut: soft ? 1500 : 7000, long: contactOf(Math.max(0.1, s.v ?? 1)) }); // szurnięcie trwa tyle, ile stopa pcha
    else if (type === 'brush') this.play('brush', 0.3 + 0.3 * clamp((s.v ?? 2) / 6), { hard: true });
    else if (type === 'bail') {
      const v = clamp((s.fall?.v0 ?? s.v ?? 3) / 8);
      if (s.fall?.kind === 'zbieg') { this.play('push', 0.4); this.play('push', 0.3, { delay: 0.24 }); } else { this.play('bail', 0.55 + 0.45 * v, { rate: 1.05 - 0.12 * v }); this.play('push', 0.15 + 0.2 * v, { delay: 0.16, rate: 0.8 }); }
      this.play('clatter', 0.3, { delay: 0.05 });
    } else if (type === 'thud') this.play('bail', 0.35 + 0.5 * d.k, { rate: 0.86 }); // bezwładne ciało uderza o ziemię
    else if (type === 'clatter') this.play('clatter', 0.18 + 0.62 * clamp(d.k ?? 0.4));
    else if (type === 'slide') this.play('scrub', 0.42); else if (type === 'revert') this.play('scrub', 0.34, { rate: 1.15 });
    else if (type === 'manual') this.play('catch', 0.22, { hard: true, rate: 0.8 }); else if (type === 'link') this.play('joint', 0.16); else if (type === 'fakie') this.play('push', 0.08, { rate: 1.3 });
  }
  // Im wyższy lot, tym mocniejszy i niższy stuk, a przy wysokich dochodzi klekot osi.
  land(s, d) {
    const h = (s.peak ?? 0) - (s.y ?? 0), v = h > 0.03 ? Math.sqrt(2 * G * h) : (d.k ?? 0.3) * 7, k = clamp(v / 9), S = this.surf;
    this.play('land', 0.24 + 0.72 * k, { rate: 1.08 - 0.2 * k, cut: 3200 + 12000 * k }); this.play('thud', (0.12 + 0.95 * k ** 1.3) * S.body, { rate: 1.12 - 0.25 * k, cut: 1200 });
    if (k > 0.55) this.play('clatter', 0.4 * (k - 0.55), { delay: 0.02 });
  }
  // Stal dzwoni długo, kamień i beton tylko zgrzytają; sam blat brzmi ciszej i głucho.
  hitEdge(g, swap) {
    const k = clamp(0.45 + (this.s?.v ?? 3) / 12), wood = g?.kind === 'slide', q = swap ? 0.4 : 1;
    if (g?.rail) { this.play('rail', (wood ? 0.3 : 0.55) * k * q, { hard: true, rate: wood ? 0.86 : 1, cut: wood ? 3000 : 0 }); if (wood) this.play('catch', 0.4 * k * q, { hard: true, rate: 0.75 }); }
    else this.play(wood ? 'catch' : 'stone', 0.62 * k * q, { hard: true, rate: wood ? 0.7 : 1 });
    if (!swap) this.play('thud', 0.25 * k, { hard: true, rate: 1.3 });
  }
  // Raz na klatkę; null = nie jedziemy.
  frame(s) {
    this.s = s; const S = this.surf;
    this.gra.frame(s, (name, gain, o) => this.play(name, gain, { hard: true, ...o }));
    if (!s) { for (const t of [this.roll, this.edge, this.skid, this.wind, this.studs]) { t.use(null); t.set(0, 1, 2000); } this.held = false; return; }
    const v = Number.isFinite(s.v) ? Math.abs(s.v) : 0, on = s.state === 'roll' && v > 0.05, k = pace(v), side = on ? Math.abs(s.slide || 0) * clamp(v / 4) : 0;
    if (on) this.roll.use(`toczenie:${S.as ?? this.ground}`);
    // Skręt dociska kółka, na dwóch kółkach jest ciszej.
    this.roll.set(on ? S.roll * k * (s.man ? 0.6 : 1) * (1 + 0.25 * Math.abs(s.lean || 0)) * (1 - 0.45 * side) : 0, Math.max(0.4, v), Math.min(S.cut, 700 + S.cut * (1 - Math.exp(-v / 6.5))), on ? 0.05 : 0.02);
    if (side > 0.02) this.skid.use('poslizg'); this.skid.set(side * 0.5 * (this.ground === 'trawa' ? 0.4 : 1), Math.max(2, v), 2200 + 700 * v);
    const q = on ? s.drga || 0 : 0; if (q > 0.02) this.studs.use('terkot'); this.studs.set(q * 0.95 * clamp(0.25 + v / 7), Math.max(1.2, v), 2600 + 1300 * v, q > 0.02 ? 0.012 : 0.04); // wypustki dla niewidomych (plytki.js)
    // Pęd powietrza w uszach: od 5 m/s, wyraźny przy 9, mocny przy 12–14; w locie zostaje, choć kółka milkną.
    const rush = s.state === 'bail' ? 0 : clamp((v - 4.5) / 9.5); if (rush > 0) this.wind.use('wiatr'); this.wind.set(0.85 * rush ** 1.5, 0.8 + 0.5 * rush, 500 + 420 * v, 0.18);
    const g = s.state === 'grind' ? s.grind : null; if (g) this.edge.use(`${g.kind === 'slide' ? 'blat' : 'osie'}:${g.rail ? 'metal' : 'kamien'}`);
    this.edge.set(g ? (g.rail ? 0.52 : g.e?.kerb ? 0.62 : 0.56) * (g.kind === 'slide' ? 0.75 : 1) * clamp(0.25 + v / 6, 0, 1.15) : 0, 2.2 + 0.55 * v, 2500 + 1100 * v, g ? 0.03 : 0.025);
    const grab = !!s.grabbing; if (grab && !this.held) this.play('grab', 0.4, { hard: true }); else if (!grab && this.held && s.state === 'air') this.play('flick', 0.16, { hard: true, rate: 0.8 }); this.held = grab;
  }
  // Fugi pod kółkami: przednia oś, potem tylna. Szybciej niż 11 fug na sekundę ucho słyszy terkot, więc wtedy gra co druga lub trzecia i bez tylnej osi.
  joints(d) {
    const s = this.s, J = JOINT[this.ground]; if (!J || s?.state !== 'roll' || s.v < 0.4) return; const [one, k] = J, skip = Math.ceil(s.v / one / 11), gap = one * skip; this.far += d; if (this.far < gap) return; this.far %= gap;
    const g = k * clamp(0.12 + s.v / 9) * 0.62, rate = 0.92 + 0.03 * Math.min(8, s.v); this.play('joint', g, { rate }); if (!s.man && skip === 1) this.play('joint', g * (0.7 + 0.2 * rnd()), { rate: rate * 0.93, delay: 0.41 / Math.max(0.6, s.v) });
  }
}
