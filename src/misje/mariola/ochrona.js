// Zagadywanie Zenona: jego uwaga spada sama, a rośnie od dobrze dobranego tematu. Im mniej słucha, tym częściej się ogląda. BTN biegnie tylko wtedy, gdy Oskar daje znak, i kryje się za filarami. Bez three.js i bez tekstów.
const { min, max, abs } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const KRYJOWKI = [15, 11.4, 7.6, 3.8, 0, -4, -8]; // m w bok od drzwi: filary i rzeczy przed wejściem
export const U = { start: 0.62, spada: 0.034, trafia: 0.34, obok: 0.1, zle: -0.28, nudzi: -0.1, bieg: 2.35, oddech: 4.5, obrot: 0.42, uprzedza: 0.65, patrzy: [1.5, 2.6], coIle: [2, 7.6], blisko: 0.55 };
export class Zagadywanie {
  constructor({ los = Math.random, trudniej = 0 } = {}) { this.los = los; this.trudniej = trudniej; this.uwaga = U.start - trudniej * 0.08; this.r = KRYJOWKI[0]; this.i = 0; this.stan = 'slucha'; this.t = 0; this.do = 5; this.wpadki = 0; this.biegnie = false; this.koniec = null; this.glowa = 0; }
  get ukryty() { return !this.biegnie && abs(this.r - KRYJOWKI[this.i]) < U.blisko; }
  // jak: 'trafia' | 'obok' | 'zle' | 'cisza'
  odpowiedz(jak) { this.uwaga = clamp(this.uwaga + { trafia: U.trafia, obok: U.obok, zle: U.zle, cisza: U.nudzi }[jak]); if (jak === 'zle' && this.stan === 'slucha') this.do = min(this.do, 0.5); if (jak === 'trafia' && this.stan === 'slucha') this.do = max(this.do, 3.4); }
  // Machnięcie ręką: raz na jakiś czas można natychmiast ściągnąć jego wzrok z powrotem.
  patrzPan() { if (this.machnal > 0) return false; this.machnal = 14; if (this.stan === 'zaraz') { this.stan = 'slucha'; this.do = 2.6; } this.uwaga = clamp(this.uwaga + 0.06); return true; }
  krok(dt, znak) {
    const Z = []; if (this.koniec) return Z; this.t += dt; this.machnal = max(0, (this.machnal ?? 0) - dt); this.uwaga = clamp(this.uwaga - U.spada * (1 + this.trudniej * 0.2) * dt); const cel = KRYJOWKI[min(KRYJOWKI.length - 1, this.i + 1)];
    // Zenon: słucha → „zaraz…” (uprzedza) → ogląda się → wraca
    if (this.stan === 'slucha') { if ((this.do -= dt) < 0) { this.stan = 'zaraz'; this.t = 0; Z.push({ co: 'zaraz' }); } } else if (this.stan === 'zaraz') { if (this.t > U.uprzedza) { this.stan = 'patrzy'; this.t = 0; this.ile = U.patrzy[0] + (U.patrzy[1] - U.patrzy[0]) * this.los() * (1.3 - this.uwaga); Z.push({ co: 'patrzy' }); } } else if (this.t > this.ile) { this.stan = 'slucha'; this.do = U.coIle[0] + (U.coIle[1] - U.coIle[0]) * this.uwaga * (0.65 + 0.5 * this.los()); Z.push({ co: 'wraca' }); }
    this.glowa = clamp(this.glowa + (this.stan === 'patrzy' ? dt : -dt) / U.obrot);
    // BTN: rusza na znak, bez znaku wraca do ostatniej kryjówki, chyba że bliżej ma do następnej
    const byl = this.biegnie; this.czeka = max(0, (this.czeka ?? 0) - dt); if (znak && !this.czeka && this.i < KRYJOWKI.length - 1) { this.biegnie = true; this.r += Math.sign(cel - this.r) * min(abs(cel - this.r), U.bieg * dt); if (abs(cel - this.r) < 0.02) { this.i++; this.r = KRYJOWKI[this.i]; this.czeka = U.oddech; this.biegnie = false; Z.push({ co: 'kryje', i: this.i }); if (this.i === KRYJOWKI.length - 1) { this.koniec = 'przeszedl'; Z.push({ co: 'przeszedl' }); } } } else { const dom = abs(this.r - KRYJOWKI[this.i]) <= abs(cel - this.r) ? this.i : this.i + 1, c = KRYJOWKI[dom], d = abs(c - this.r); if (d > 0.02) { this.biegnie = true; this.r += Math.sign(c - this.r) * min(d, U.bieg * dt); } else { this.biegnie = false; if (dom !== this.i) { this.i = dom; Z.push({ co: 'kryje', i: dom }); if (dom === KRYJOWKI.length - 1) { this.koniec = 'przeszedl'; Z.push({ co: 'przeszedl' }); } } } }
    if (this.biegnie && !byl) Z.push({ co: 'rusza' });
    const odkryty = min(...KRYJOWKI.map((k) => abs(k - this.r))) > U.blisko; if (this.glowa > 0.75 && odkryty && !this.koniec) { this.wpadki++; Z.push({ co: 'wpadka', n: this.wpadki }); if (this.wpadki >= 3) this.koniec = 'zlapany'; this.r = KRYJOWKI[this.i]; this.biegnie = false; this.stan = 'slucha'; this.do = 4; this.uwaga = max(this.uwaga, 0.35); }
    return Z;
  }
}
