// Ucieczka z wózkiem na pranie: Oskar pcha, BTN siedzi pod ręcznikami. Wózek jest ciężki, w zakrętach wyrzuca go na zewnątrz i przechyla, a BTN balansuje ciałem na znak. Bez three.js.
import { ziarno } from './sciana.js';
const { min, max, abs, sin, cos, hypot, sign, floor } = Math, clamp = (v, a = -1, b = 1) => min(b, max(a, v));
export const SZ = 1.55, DL = 300, KROK = 0.5; // m: połowa szerokości korytarza, długość trasy
export const V = { max: 7.4, sprint: 9.4, start: 3, przysp: 2.6, skret: 5.2, trze: 4.2, wyrzut: 0.62, prostuje: 1.9, przechyl: 0.2, balans: 2.5, wywrotka: 1, gonia: 6.85, zapas: 13, sily: 5 };
export const RZECZY = { walizka: 0.42, kosz: 0.36, sprzataczka: 0.4, wozek: 0.55, znak: 0.3, gosc: 0.38 };
// Trasa: kąt korytarza zmienia się łagodnie, od kilku zakrętów po zygzaki; co kilkanaście metrów coś stoi.
export function trasa(los = ziarno(7), { gesciej = 0 } = {}) {
  const Z = [], n = DL / KROK; for (let s = 26; s < DL - 24; ) { const dl = 11 + los() * 9, k = (los() < 0.5 ? -1 : 1) * (0.5 + los() * 0.6); Z.push({ od: s, do: s + dl, k: k / dl }); s += dl + 9 + los() * 12; } const P = []; let x = 0, z = 0, a = 0; for (let i = 0; i <= n; i++) { const s = i * KROK, q = Z.find((q) => s >= q.od && s < q.do), k = q ? q.k * 1.5 * sin((Math.PI * (s - q.od)) / (q.do - q.od)) : 0; P.push({ s, x, z, a, k }); a += k * KROK; x += sin(a) * KROK; z -= cos(a) * KROK; }
  const R = [], typy = Object.keys(RZECZY); let bok = 1; for (let s = 22; s < DL - 14; s += 12.5 - gesciej * 1.3 + los() * 6) { const typ = typy[floor(los() * typy.length)]; if (los() < 0.7) bok = -bok; R.push({ s, x: bok * (0.35 + los() * 0.75), typ, r: RZECZY[typ] }); if (los() < 0.22) R.push({ s: s + 0.4, x: -bok * 1.2, typ: 'znak', r: RZECZY.znak }); } return { P, R, Z };
}
export const naTrasie = (T, s) => { const f = clamp(s / KROK, 0, T.P.length - 1.001), i = floor(f), k = f - i, a = T.P[i], b = T.P[i + 1]; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, a: a.a + (b.a - a.a) * k, k: a.k + (b.k - a.k) * k }; };
export class Wozek {
  constructor({ T = trasa(), zapas = V.zapas, szybciej = 0 } = {}) { this.T = T; this.s = 0; this.x = 0; this.vx = 0; this.v = V.start; this.p = 0; this.vp = 0; this.balans = 0; this.sila = 1; this.gon = -zapas; this.vg = V.gonia + szybciej * 0.22; this.t = 0; this.zderzen = 0; this.koniec = null; for (const r of T.R) r.trafiony = 0; }
  // we: { skret −1…1, sprint, balans −1 | 0 | 1 }
  krok(dt, we = {}) {
    const Z = []; if (this.koniec) return Z; this.t += dt; const q = naTrasie(this.T, this.s); if (this.lezy > 0) { this.lezy -= dt; this.v = 0; this.p *= 1 - min(1, dt * 4); } else {
      const spr = we.sprint && this.sila > 0.02; this.sila = clamp(this.sila + (spr ? -dt / V.sily : dt / 9), 0, 1); const cel = spr ? V.sprint : V.max; this.v += clamp(cel - this.v, -6 * dt, V.przysp * dt); this.vx += ((we.skret ?? 0) * V.skret - q.k * this.v * this.v * V.wyrzut * 0.42 - this.vx * V.trze * 0.55) * dt * 2.1; this.x += this.vx * dt; this.balans += clamp((we.balans ?? 0) - this.balans, -dt * 5, dt * 5);
      const sila = -q.k * this.v * this.v * V.przechyl + this.vx * 0.05 + this.balans * V.balans * 0.34 - (this.vx - (this.bylo ?? this.vx)) * 0.02; this.bylo = this.vx; this.vp += (sila * 3.2 - this.p * V.prostuje * 1.4 - this.vp * 2.2) * dt; this.p += this.vp * dt; this.s += this.v * dt;
      if (abs(this.x) > SZ - 0.42) { const mocno = abs(this.vx) > 1.6; this.x = sign(this.x) * (SZ - 0.42); if (mocno) { this.v *= 0.72; this.zderzen++; Z.push({ co: 'sciana' }); } this.vx *= -0.3; }
      for (const r of this.T.R) if (!r.trafiony && abs(r.s - this.s) < 0.55 && abs(r.x - this.x) < r.r + 0.32) { r.trafiony = this.t; r.vx = sign(r.x - this.x || 1); this.v *= r.typ === 'znak' || r.typ === 'gosc' ? 0.7 : 0.42; this.vp += sign(this.x - r.x || 1) * 0.5; this.zderzen++; Z.push({ co: 'trach', r }); }
      if (abs(this.p) > V.wywrotka) { this.lezy = 1.7; this.p = sign(this.p) * 0.98; this.vp = 0; this.vx = 0; this.zderzen++; Z.push({ co: 'wywrotka' }); } }
    this.gon = min(this.s - 0.4, this.gon + min(this.vg, this.vg * (0.6 + this.t * 0.2)) * dt); if (this.s - this.gon > 24) this.gon = this.s - 24; if (this.s - this.gon < 1.1) { this.koniec = 'zlapani'; Z.push({ co: 'zlapani' }); } if (this.s > DL - 8) { this.koniec = 'uciekli'; Z.push({ co: 'uciekli' }); } return Z;
  }
}
