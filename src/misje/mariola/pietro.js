// Dwunaste piętro: korytarz, dwanaścioro drzwi, ochroniarz na obchodzie i jedno okno, pod którym wisi BTN. Bez three.js.
import { ziarno } from './sciana.js';
const { min, max, abs, hypot, floor, cos, sin } = Math, clamp = (v, a, b) => min(b, max(a, v));
export const DL = 33, SZ = 1.15, WNEKI = [[-6.55, 1], [-15.65, -1], [-26.95, 1]], GL_WNEKI = 1.15, POL_WNEKI = 0.75; // m: korytarz od z = 0 (schody) do z = −DL; wnęki [z, strona]
export const CECHY = { swiatlo: ['pali się światło', 'jest ciemno'], klamka: ['nie przeszkadzać', 'proszę posprzątać', 'nic'], prog: ['buty', 'taca', 'gazeta', 'walizka'] };
export const DRZWI = Array.from({ length: 12 }, (_, i) => ({ nr: 1201 + i, z: -2.9 - floor(i / 2) * 5.1 - (i % 2 ? 1.1 : 0), s: i % 2 ? 1 : -1 })); // s: −1 lewa strona, +1 prawa
export const CZAS = 170;
export class Pietro {
  constructor({ los = ziarno(Date.now() % 1e6), czujny = 0, czas = CZAS, uniform = false } = {}) {
    this.uniform = uniform; this.prosi = 9; // w uniformie boya: kto inny pilnuje piętra (kierownik) i goście czegoś chcą
    this.los = los; this.czujny = czujny; this.czas = czas; const l = (a) => a[floor(los() * a.length)]; for (let n = 0; n < 500; n++) { this.D = DRZWI.map((d) => ({ ...d, swiatlo: floor(los() * 2), klamka: floor(los() * 3), prog: floor(los() * 4) })); const c = (this.cel = floor(los() * 12)), q = this.D[c], tak = (d, k) => d[k] === q[k]; if (this.D.filter((d) => tak(d, 'swiatlo') && tak(d, 'klamka') && tak(d, 'prog')).length === 1 && this.D.filter((d) => tak(d, 'swiatlo') && tak(d, 'klamka')).length >= 2 && this.D.filter((d) => tak(d, 'prog')).length >= 2) break; }
    this.S = { z: -DL + 4, kier: 1, stoi: 0, v: 1.25 + czujny * 0.22, stan: 'obchod' }; this.podejrz = 0; this.probowal = new Set(); this.wpadki = 0; void l;
  }
  // Gracz: wypycha z ścian korytarza, wnęki są otwarte.
  wypchnij(x, z, r = 0.24) { z = clamp(z, -DL + r + 0.1, -r - 0.1); const w = WNEKI.find(([a]) => abs(z - a) < POL_WNEKI - r * 0.4), g = (s) => (w && w[1] === s ? SZ + GL_WNEKI : SZ) - r; x = clamp(x, -g(-1), g(1)); if (abs(x) > SZ - r && w) z = clamp(z, w[0] - POL_WNEKI + r, w[0] + POL_WNEKI - r); return [x, z]; }
  weWnece(x, z) { return abs(x) > SZ + 0.12 && WNEKI.some(([a, s]) => abs(z - a) < POL_WNEKI && Math.sign(x) === s); }
  widzi(x, z) { const S = this.S, dz = (z - S.z) * S.kier; return dz > -0.6 && dz < 11 + this.czujny * 2.5 && !this.weWnece(x, z); }
  // Przy których drzwiach stoi gracz: numer albo −1.
  przy(x, z, yaw) { let best = -1, d = 1.25; this.D.forEach((q, i) => { const e = hypot(q.s * SZ - x, q.z - z), k = (-sin(yaw) * (q.s * SZ - x) - cos(yaw) * (q.z - z)) / (e || 1); if (e < d && k > 0.35) { d = e; best = i; } }); return best; }
  // g: { x, z, v prędkość, puka }. W zasięgu wzroku ochroniarza można iść spokojnie środkiem, ale nie biegać, nie stać pod drzwiami i nie podchodzić za blisko, gdy cię zna.
  krok(dt, g) {
    const Z = [], S = this.S; this.czas -= dt; if (this.czas <= 0 && !this.koniec) { this.koniec = 'czas'; Z.push({ co: 'czas' }); }
    if (S.stoi > 0) { S.stoi -= dt; } else { let cel = null; if (S.stan === 'sprawdza') { cel = S.cel; if (abs(cel - S.z) < 0.4) { S.stan = 'obchod'; S.stoi = 1.6; } else S.kier = Math.sign(cel - S.z); } S.z += S.kier * S.v * (S.stan === 'sprawdza' ? 1.7 : 1) * dt; if (S.z > -1.2 && S.kier > 0) { S.z = -1.2; S.kier = -1; S.stoi = 2.4; } if (S.z < -DL + 1.4 && S.kier < 0) { S.z = -DL + 1.4; S.kier = 1; S.stoi = 2.4; } }
    const widzi = this.widzi(g.x, g.z), blisko = hypot(g.x, g.z - S.z), przyDrzwiach = this.przy(g.x, g.z, g.yaw ?? 0) >= 0 && g.v < 0.4, dziwne = this.uniform ? (przyDrzwiach ? 0 : blisko < 7 ? 0.5 : blisko < 10 ? 0.12 : 0) /* kierownik zna swoich ludzi; z daleka albo przy pracy pod drzwiami boy go nie dziwi */ : (g.v > 2.9 ? 0.55 : 0) + (przyDrzwiach ? 0.3 : 0) + (this.czujny && blisko < 5 ? 0.22 * this.czujny : 0); const byl = this.podejrz; this.podejrz = clamp(this.podejrz + (widzi ? (dziwne || -0.02) : -0.1) * dt, 0, 1); this.widziany = widzi && dziwne > 0;
    if (byl < 0.5 && this.podejrz >= 0.5) Z.push({ co: 'hej' }); if (this.podejrz >= 1) { this.podejrz = 0.25; this.wpadki++; this.czas -= 12; S.stoi = 4; S.kier = Math.sign(g.z - S.z) || 1; Z.push({ co: 'lapie', n: this.wpadki }); if (this.wpadki >= 3) this.koniec = 'wyrzucony'; } if (this.uniform && (this.prosi -= dt) < 0) { const i = this.D.findIndex((q, n) => n !== this.cel && !this.probowal.has(n) && abs(q.z - g.z) < 1.4 && !this.prosili?.has(n)); if (i >= 0) { (this.prosili ??= new Set()).add(i); this.prosi = 13; Z.push({ co: 'prosi', i }); } } return Z;
  }
  halas(z) { const S = this.S; if (S.stan === 'obchod' && abs(S.z - z) < 14) { S.stan = 'sprawdza'; S.cel = clamp(z, -DL + 1.5, -1.3); S.stoi = Math.min(S.stoi, 0.5); return true; } return false; }
  otworz(i) { if (i === this.cel) { this.koniec = 'okno'; return 'okno'; } if (this.probowal.has(i)) return 'juz'; this.probowal.add(i); this.czas -= 8; return 'gosc'; }
}
