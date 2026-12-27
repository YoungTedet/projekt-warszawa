// Chłopak „na brokuła” jako zwykły uczestnik ruchu: jedna z hulajnóg symulacji (`sim.bikes`). Jedzie drogami rowerowymi jak pozostałe,
// ale przed ludźmi hamuje, a co jakiś czas hamuje za późno: woła, a pieszy odskakuje. Bez three.js, sprawdza to scripts/krazy-test.mjs.
// Prędkością steruje samo `b.pace`, które symulacja i tak czyta w każdym kroku, więc traffic.js zostaje bez zmian.
import { naSwiat } from '../data/scenki.js';
import { pojazd } from '../traffic/rower-upadek.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const KRAZY = { tempo: 5.6, bok: 0.8, luz: 1.25, lagodnie: 1.5, ostro: 2.7, widzi: 13, przerwa: [40, 85], gracz: 6 }; // m/s; połowa pasa; metry przed człowiekiem; hamowanie m/s²; zasięg; sekundy między okrzykami; gracza nie straszy bliżej

export class Krazenie {
  constructor(sim, b) {
    this.sim = sim; this.b = b; b.brokul = true; let q = 5417; this.rand = () => (q = (q * 16807) % 2147483647) / 2147483647; this.cd = 12; this.stan = 'jedzie'; this.t = 0; this.krzyk = false; this.ile = 0; this.schowany = false;
    this.gosc = { id: -1, spot: true, host: this, live: true, gap: 0, x: 1e6, y: 0, z: 1e6, v: 0, ang: 0, r: 0.5, go: false, straszy: null };
  }
  wlacz() { const F = this.sim.walkers.fright; if (!F.goscie.includes(this.gosc)) F.goscie.push(this.gosc); }
  // Najbliższy człowiek w pasie jazdy: odległość wzdłuż toru, liczona z miejscem, w którym będzie, gdy hulajnoga dojedzie.
  przed(ludzie) {
    const b = this.b, c = Math.cos(b.ang), s = Math.sin(b.ang), v = Math.max(1.5, b.v); let u0 = 99, kto = null;
    for (const p of ludzie) {
      const dx = p.x - b.x, dz = p.z - b.z; if (Math.abs(dx) > KRAZY.widzi || Math.abs(dz) > KRAZY.widzi || p.live === false || Math.abs((p.y || 0)) > 1 || p.trip?.state === 'inside') continue;
      const L = p.leap?.stage === 'go' && p.leap.d ? p.leap : null, X = L ? L.x1 - b.x : dx, Z = L ? L.z1 - b.z : dz, u = X * c + Z * s; if (u < -0.3 || u > KRAZY.widzi) continue;
      const w = Z * c - X * s, pv = L ? 0 : p.v || 0, wv = Math.sin((p.ang || 0) - b.ang) * pv, r = KRAZY.bok + (p.gap || 0) / 2, t = Math.min(2, u / v), w1 = w + wv * t; if (Math.min(Math.abs(w), Math.abs(w1)) > r && w * w1 > 0) continue;
      if (u < u0) { u0 = u; kto = p; }
    }
    return [u0, kto];
  }
  // Raz na klatkę, przed ruchem symulacji. `gracz` = { x, y, z }; zwraca true w chwili, gdy ma paść okrzyk.
  krok(dt, ludzie, gracz) {
    const b = this.b, g = this.gosc; this.krzyk = false; if (b.x > 9e5 || b.upadek) { g.x = g.z = 1e6; g.straszy = null; return false; } /* leżącego zgłasza rower-upadek.js */
    this.cd -= dt; this.t += dt; const [u, kto] = this.przed(ludzie), G = Math.hypot(gracz.x - b.x, gracz.z - b.z);
    if (this.stan === 'jedzie' && this.cd < 0 && kto && u > 3.6 && u < 6.5 && b.v > 3.6 && !b.onRoad && !kto.leap && G > KRAZY.gracz) { this.stan = 'strach'; this.t = 0; this.krzyk = true; this.ile++; }
    else if (this.stan === 'strach' && this.t > 2.4) { this.stan = 'jedzie'; const [a, z] = KRAZY.przerwa; this.cd = a + this.rand() * (z - a); }
    const a = this.stan === 'strach' ? KRAZY.ostro : KRAZY.lagodnie; b.pace = Math.min(KRAZY.tempo, Math.sqrt(2 * a * clamp(u - KRAZY.luz, 0, 99)));
    g.x = b.x; g.y = 0; g.z = b.z; g.v = b.v; g.ang = b.ang; g.straszy = this.stan === 'strach' ? 'kukirin' : null; return this.krzyk;
  }
}

// Hulajnoga ze scenki 204 dla rower-upadek.js: jej tor (oś sceny, `off` = położenie w poprzek) udaje odcinek drogi rowerowej.
export function torScenki(S) {
  const J = S.jazda, e = { length: J.do - J.od, off: J.tor, point(s, off = 0, out = {}) { [out.x, out.z] = naSwiat(S, J.od + s, off); out.ang = S.ang; return out; } };
  return pojazd({ id: -204, scooter: true, brokul: true, seed: 0.204, edge: e, y: S.y, v: 0, roll: 0, crank: 0, off: J.tor, s: 0 });
}
// Chłopak znów stoi na hulajnodze: rusza z miejsca, w którym ją podniósł. Przed okrzykiem scenka przepada i tylko odjeżdża, a po okrzyku toczy się dalej.
export function poWywrotce(Z, b) { const P = Z.P; b.luz = false; Object.assign(P, { q: Z.J.od + b.s, p: b.off, v: 0, dp: 0, jedzie: true, koniec: false, stoi: 0, do: null }); Z.tyl = false; Z.cofa = 0; if (Z.faza !== 'okrzyk' && Z.faza !== 'po') Z.faza = 'nic'; }
