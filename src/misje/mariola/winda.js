// Zagadka w maszynowni: szafa sterownicza windy jako plansza z kostkami przewodów. Prąd ma dojść do trzech gniazd naraz (OTWÓRZ, ZAMKNIJ, MUZYCZKA), wtedy winda w kółko otwiera i zamyka drzwi. Do gniazda ALARM prąd dojść nie może. Bez three.js.
import { ziarno } from './sciana.js';
export const KOL = 6, RZ = 5, KIER = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // góra, prawo, dół, lewo; bit k = 1 << k
export const GNIAZDA = [{ y: 0, id: 'otworz', n: 'DRZWI: OTWÓRZ' }, { y: 1, id: 'alarm', n: 'ALARM' }, { y: 2, id: 'zamknij', n: 'DRZWI: ZAMKNIJ' }, { y: 4, id: 'muzyka', n: 'MUZYCZKA' }], WEJSCIE = 2; // wiersz, w którym z lewej wchodzi prąd
export const obroc = (m, n = 1) => { for (let i = 0; i < n; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
export class Szafa {
  constructor(los = ziarno(Date.now() % 1e6)) { for (let i = 0; i < 200; i++) if (this.uloz(los)) break; this.ruchow = 0; this.x = 0; this.y = WEJSCIE; this.licz(); }
  // Rozwiązanie rośnie jako drzewo od wejścia do trzech gniazd, potem kostki się obracają.
  uloz(los) {
    const T = new Uint8Array(KOL * RZ), w = new Set([WEJSCIE * KOL]), od = new Map(); T[WEJSCIE * KOL] |= 8; for (const g of GNIAZDA.filter((q) => q.id !== 'alarm')) {
      const cel = g.y * KOL + KOL - 1, kol = [...w].map((k) => [k, los()]).sort((a, b) => a[1] - b[1]).map((q) => q[0]), sk = new Map(kol.map((k) => [k, -1])); let ok = w.has(cel); while (kol.length && !ok) { const k = kol.splice(Math.floor(los() * Math.min(3, kol.length)), 1)[0], x = k % KOL, y = (k - x) / KOL; for (const d of [0, 1, 2, 3].sort(() => los() - 0.5)) { const X = x + KIER[d][0], Y = y + KIER[d][1], q = Y * KOL + X; if (X < 0 || Y < 0 || X >= KOL || Y >= RZ || sk.has(q)) continue; if (q === 1 * KOL + KOL - 1) continue; sk.set(q, k); od.set(q, d); kol.push(q); if (q === cel) { ok = true; break; } } }
      if (!ok) return false; for (let k = cel; !w.has(k); ) { const p = sk.get(k), d = od.get(k); T[p] |= 1 << d; T[k] |= 1 << ((d + 2) % 4); w.add(k); k = p; } T[cel] |= 2; }
    for (let i = 0; i < T.length; i++) if (!T[i]) T[i] = [3, 5, 7, 3][Math.floor(los() * 4)]; if ([...w].some((k) => T[k] === 15) || w.size < 10 || w.size > 17) return false; this.wzor = T.slice(); this.drzewo = [...w]; this.T = T.map((m) => obroc(m, Math.floor(los() * 4))); this.licz(); return !this.gotowe && !this.alarm;
  }
  licz() { const P = (this.prad = new Uint8Array(KOL * RZ)), s = []; this.gn = {}; if (this.T[WEJSCIE * KOL] & 8) { P[WEJSCIE * KOL] = 1; s.push(WEJSCIE * KOL); } while (s.length) { const k = s.pop(), x = k % KOL, y = (k - x) / KOL; for (let d = 0; d < 4; d++) { if (!(this.T[k] & (1 << d))) continue; const X = x + KIER[d][0], Y = y + KIER[d][1]; if (X === KOL) { const g = GNIAZDA.find((q) => q.y === y); if (g) this.gn[g.id] = true; continue; } if (X < 0 || Y < 0 || Y >= RZ) continue; const q = Y * KOL + X; if (!P[q] && this.T[q] & (1 << ((d + 2) % 4))) { P[q] = P[k] + 1; s.push(q); } } } this.alarm = !!this.gn.alarm; this.ile = ['otworz', 'zamknij', 'muzyka'].filter((g) => this.gn[g]).length; this.gotowe = this.ile === 3 && !this.alarm; }
  idz(dx, dy) { this.x = (this.x + dx + KOL) % KOL; this.y = (this.y + dy + RZ) % RZ; }
  kreci(n = 1, k = this.y * KOL + this.x) { const byl = this.alarm, ile = this.ile; this.T[k] = obroc(this.T[k], n); this.ruchow++; this.licz(); return { alarm: this.alarm && !byl, nowe: this.ile > ile, gotowe: this.gotowe }; }
  // Podpowiedź Janusza: dokręca jedną źle ustawioną kostkę z rozwiązania.
  pomoz() { for (const k of this.drzewo) if (this.T[k] !== this.wzor[k] && [0, 1, 2, 3].some((n) => obroc(this.T[k], n) === this.wzor[k])) { this.T[k] = this.wzor[k]; this.x = k % KOL; this.y = (k - this.x) / KOL; this.licz(); return true; } return false; }
}
