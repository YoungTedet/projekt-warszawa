// Krawędzie, które grają pod ślizgiem: klawisze fortepianu i belka z dzwonem. Spot podaje je trzecim polem linii: [a, b, 'klawisze' | 'dzwon'] (dzwon wisi na końcu b).
import { SPOTY, osie, obrot } from '../landmarks/spoty.js';

const GAMA = [0, 2, 4, 7, 9], KLAWISZ = 0.11; // pentatonika: dowolny kierunek i tempo brzmią jak melodia; co ile metrów kolejny dźwięk
export const ton = (i) => 2 ** ((12 * Math.floor(i / 5) + GAMA[((i % 5) + 5) % 5] - 12) / 12);
export function grajace(spoty = SPOTY) {
  const out = [];
  for (const s of spoty) { const { w } = osie(s); for (const p of s.parts) if (p.t === 'wlasny') { const f = obrot(p.u, p.v, p.rot); for (const [a, b, gra] of p.linie) if (gra) out.push({ gra, a: w(...f(a[0], a[1])), b: w(...f(b[0], b[1])) }); } }
  return out;
}
export class Grajace {
  constructor(linie = grajace()) { this.linie = linie; this.klawisz = null; this.dzwonil = false; }
  // Raz na klatkę; play(nazwa, siła, opcje) gra jeden dźwięk.
  frame(s, play) {
    if (s?.state !== 'grind') { this.klawisz = null; this.dzwonil = false; return; }
    for (const { gra, a, b } of this.linie) {
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), t = ((s.x - a[0]) * dx + (s.z - a[1]) * dz) / L; if (!(t >= -0.3 && t <= L + 0.3 && Math.abs((s.x - a[0]) * dz - (s.z - a[1]) * dx) / L <= 0.5)) continue; // tak zapisany warunek odrzuca też NaN
      if (gra === 'dzwon') { if (!this.dzwonil && t > L - 0.45) { this.dzwonil = true; play('dzwon', 0.9); } continue; }
      const i = Math.floor(t / KLAWISZ); if (i === this.klawisz) continue;
      const skok = this.klawisz === null ? 1 : Math.min(3, Math.abs(i - this.klawisz)), znak = Math.sign(i - (this.klawisz ?? i - 1)); this.klawisz = i; // w szybkim ślizgu na klatkę przypada kilka klawiszy
      for (let k = skok - 1; k >= 0; k--) play('klawisz', 0.34 / Math.sqrt(skok), { rate: ton(Math.floor((i - k * znak) / 2)), delay: (skok - 1 - k) * 0.012 });
    }
  }
}
