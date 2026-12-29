// Oliwier: jedzie po osi trasy (trasa.js) z prędkością wyliczoną z zakrętów, omija wydarzenia, puszcza chmury i pilnuje, żeby wyścig trwał do końca: gdy odjedzie, lekko zwalnia, gdy zostanie, goni. Bez three.js.
import { punkt, META, wrap } from './trasa.js';
import { BUCH } from './jazda.js';
const { sqrt, abs, min, max, exp, sin, cos, sign } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const R = { V: 12.05, sport: 12.45, sportOd: META - 210, przysp: 4.4, ham: 8, boczne: 8.1, luz: 7, blisko: 0.3, wolniej: 0.02, szybciej: 0.0072 }; // luz: ile metrów przewagi zostawia bez zwalniania
export const TRAWA = [[61, 67], [80, 97], [1178, 1193]]; // m: tu oś trasy ścina trawnik, więc zwalnia i on, tak jak gracz (sprawdza test)
export class Rywal {
  // pomoc 0–1: po przegranych jedzie trochę wolniej; styl: 'spokojnie' | 'ostro' (od słów Oskara)
  constructor({ pomoc = 0, styl = 'spokojnie', omija = [], buchy = [] } = {}) { this.pomoc = pomoc; this.styl = styl; this.omija = omija; this.plan = [...buchy]; this.staw(0, 1.1); }
  staw(s, off) { const q = punkt(s, off); Object.assign(this, { s, off, v: 0, x: q.x, z: q.z, ang: q.ang, tor: q.ang, pochyl: 0, slepy: 0, buchT: 0, potkn: 0, sport: false, chwial: false, y: 0, droga: 0, kier: 0 }); return this; }
  krok(dt, gracz, zdarza = () => {}) {
    const przewaga = this.s - gracz.s, top0 = (this.s > R.sportOd ? R.sport - 1.7 * this.pomoc : R.V) * (this.styl === 'ostro' ? 1.015 : 1) * (1 - 0.055 * this.pomoc); if (this.s > R.sportOd && !this.sport) { this.sport = true; zdarza('sport'); }
    if (!this.chwial && this.s > META - 95 && this.s < META && przewaga > 5) { this.chwial = true; this.potkn = 1.5 + 0.6 * this.pomoc; zdarza('chwieje'); } // w trybie sport kierownica lata i jemu: ostatnia szansa dla goniącego
    const luz = this.sport ? 1.5 : R.luz, guma = przewaga > luz ? max(0.5, 1 - (przewaga - luz) * R.wolniej * (this.sport ? 1.5 : 1) * (1 + this.pomoc)) : przewaga < -4 ? min(1.13, 1 + (-przewaga - 4) * R.szybciej * (1 - this.pomoc)) : 1;
    let cel = top0 * guma; for (let d = 0; d < 34; d += 2) { const k = abs(punkt(this.s + d).k), w = sqrt(R.boczne / max(0.004, k)); cel = min(cel, sqrt(w * w + 2 * R.ham * 0.7 * d)); }
    if (TRAWA.some(([a, b]) => this.s > a && this.s < b)) cel = min(cel, 7.6 - 0.8 * this.pomoc); this.slepy = max(0, this.slepy - dt); if (this.slepy > 0) cel *= BUCH.zwalnia; this.potkn = max(0, this.potkn - dt); if (this.potkn > 0) cel *= 0.3; if (this.s > META) cel = max(0, min(cel, (META + 8 - this.s) * 1.6));
    this.v += clamp(cel - this.v, -R.ham * dt, R.przysp * dt); this.s += this.v * dt; this.droga += this.v * dt;
    if (this.plan.length && this.s > this.plan[0]) { this.plan.shift(); this.buchT = BUCH.trwa; } if (this.buchT > 0 && (this.buchT -= dt) <= 0) zdarza('chmura');
    // Pas: w zakręcie do środka, przy wydarzeniu tam, gdzie każe opis, na prostej trochę zajeżdża drogę.
    const q0 = punkt(this.s + this.v * 0.5), O = this.omija.find((o) => this.s > o.s - 26 && this.s < o.s + 3); let na = O ? O.off : clamp(q0.k * 26, -1.5, 1.5) + (this.styl === 'ostro' && przewaga > 1.5 && przewaga < 9 ? clamp(gracz.off - this.off, -0.9, 0.9) * 0.6 : 0.4 * sin(this.s * 0.03)); na = clamp(na, -max(0, q0.l - R.blisko), max(0, q0.r - R.blisko));
    const obok = abs(przewaga) < 1.9; if (obok && !O && abs(na - gracz.off) < 0.95) { const k = sign(this.off - gracz.off || 1); na = clamp(gracz.off + k * 1.05, -max(0, q0.l - R.blisko), max(0, q0.r - R.blisko)); }
    const o0 = this.off; this.off += clamp((na - this.off) * 2.4, -2.6, 2.6) * dt * clamp(this.v / 5); const bok = (this.off - o0) / max(dt, 1e-4), q = punkt(this.s, this.off), slizg = abs(q.k) > 0.06 && this.v > 6 ? clamp(q.k * 4.5, -0.5, 0.5) : 0; this.x = q.x; this.z = q.z; this.tor = wrap(q.ang + Math.atan2(bok, max(3, this.v))); this.ang = wrap(this.ang + wrap(this.tor + slizg - this.ang) * (1 - exp(-dt * 8))); this.slizga = abs(slizg) > 0.2;
    const w = this.v * this.v * q.k * 0.075 + bok * 0.09; this.pochyl += (clamp(w, -0.55, 0.55) - this.pochyl) * (1 - exp(-dt * 6)); this.kier = clamp(q.k * 5, -1, 1);
  }
  wChmurze() { if (this.slepy <= 0) { this.slepy = BUCH.naIle; return true; } return false; }
}
