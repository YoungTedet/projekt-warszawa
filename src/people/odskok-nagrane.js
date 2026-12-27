// Nagrane odskoki (CMU, odskok-spis.js): który ruch pasuje do ucieczki w danym kierunku i ile z niego zagrać. Sama logika, bez three.js; używa jej odskok.js.
// Droga nagrania prowadzi osobę po ziemi, więc stopy się nie ślizgają. Odległość dopasowuje skala drogi (0,78–1,22), a tempo to, ile czasu zostało do przyjazdu deski.
import { ODSKOKI } from './odskok-spis.js';
import { jest } from './nagrania.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k) => k * k * (3 - 2 * k);
// Rodzaj ruchu: spokojny krok, gdy jest czas; szybki unik, gdy deska jest tuż. `waga` = jak chętnie bierzemy ten ruch.
const RODZAJ = { oKrokA: ['krok', 1], oKrokB: ['krok', 1], oKrokC: ['krok', 1], oKrokD: ['krok', 1], oKrokE: ['krok', 1], oUnikDol: ['unik', 1], oUnikGora: ['unik', 1], oKrotki: ['unik', 0.8], oTyl: ['tyl', 0.35], oCofa: ['tyl', 1], oOmija: ['tyl', 0.9], oZaskok: ['przod', 1], oZaskokB: ['przod', 0.9], oPotkniecie: ['przod', 0.5] };
const ROZPED = 0.32; // nagranie rusza szybciej, a kończy wolniej: φ(u) = u + ROZPED · u · (1 − u)
export const faza = (u) => u + ROZPED * u * (1 - u);
const ruch = (c, z) => {
  const T = c.tor, fps = c.n / c.dur, od = Math.max(0, Math.round((c.wybicie - 0.1) * fps)), kon = Math.min(c.n, Math.round((c.ladowanie ?? c.dur * 0.94) * fps)), n = kon - od, t0 = T[od * 3 + 2] / 100, C = Math.cos(t0), S = Math.sin(t0), D = new Float32Array((n + 1) * 3);
  for (let i = 0; i <= n; i++) { const j = 3 * (od + i), p = (T[j] - T[od * 3]) / 100, b = (T[j + 1] - T[od * 3 + 1]) / 100; D[3 * i] = p * C - b * S; D[3 * i + 1] = z * (p * S + b * C); D[3 * i + 2] = z * (T[j + 2] / 100 - t0); }
  const x = D[3 * n], y = D[3 * n + 1]; let bok = 0; const len = Math.hypot(x, y); for (let i = 0; i <= n; i++) bok = Math.max(bok, Math.abs(D[3 * i] * y - D[3 * i + 1] * x) / len); // największe odejście drogi od prostej
  return { id: z < 0 ? `${c.id}~` : c.id, co: RODZAJ[c.id][0], waga: RODZAJ[c.id][1], od, n, D, len, kat: Math.atan2(y, x), koniec: D[3 * n + 2], czas: n / fps, bok };
};
export const RUCHY = ODSKOKI.filter((c) => RODZAJ[c.id]).flatMap((c) => [ruch(c, 1), ruch(c, -1)]);
const drogaDo = (R, u) => { const k = Math.min(R.n - 1e-4, faza(clamp(u, 0, 1)) * R.n), i = Math.floor(k), f = k - i, D = R.D, o = 3 * i; return [D[o] + (D[o + 3] - D[o]) * f, D[o + 1] + (D[o + 4] - D[o + 1]) * f, D[o + 2] + (D[o + 5] - D[o + 2]) * f, k]; };

// Najlepsze nagranie dla osoby `p`: `out` = kierunek od toru deski, `want` = ile metrów trzeba się odsunąć, `czas` = sekundy do przyjazdu, `wolno(x, z)` = czy da się tam stanąć. Zwraca opis ruchu albo null.
export function dobierz(p, { out, want, czas, los, wolno, stary = false, obrot = 0.75 }) {
  const tall = p.tall ?? 1, spokoj = czas > 1.05; let best = null, top = -1e9;
  for (let i = 0; i < RUCHY.length; i++) {
    const R = RUCHY[i]; if (!jest(R.id) || (stary && (R.co === 'przod' || R.len > 1))) continue;
    const kaprys = ((Math.sin((i + 1) * 12.9898 + los * 78.233) * 43758.5453) % 1 + 1) % 1, gust = R.waga + (spokoj ? (R.co === 'krok' || R.id.startsWith('oCofa') ? 0.35 : 0) : R.co === 'unik' || R.co === 'przod' ? 0.3 : 0) + 0.9 * kaprys;
    for (const a of ODCHYLKI) {
      const dir = out + a, baza = wrap(dir - R.kat - p.ang), k = Math.cos(a); if (Math.abs(baza) > obrot) continue; // tyle najwyżej doskakuje obrotem na początku ruchu
      const skala = clamp(want / k / R.len, 0.78, 1.22), d = R.len * skala * tall, got = d * k; if (got < want * 0.8) continue;
      // Tempo: tak spokojnie, jak pozwala czas; deska nie może dojechać, zanim osoba zejdzie z toru.
      let tempo = 0; for (const q of stary ? [1.15, 1.4] : TEMPA) { const T = R.czas / q; let u = 0.1; while (u < 1) { const [x, y] = drogaDo(R, u); if ((x * Math.cos(R.kat - a) + y * Math.sin(R.kat - a)) * skala * tall >= want * 0.92) break; u += 0.1; } if (u * T <= czas - 0.05) { tempo = q; break; } } if (!tempo) continue;
      const sc = gust - Math.abs(baza) * 1.1 - Math.abs(a) * 0.5 - Math.max(0, got - want - 0.25) * 0.8 - Math.max(0, want - got) * 3 - (tempo - 1.3) * 0.3; if (sc <= top) continue;
      const x = p.x + Math.cos(dir) * d, z = p.z + Math.sin(dir) * d; if (!wolno(x, z, R.bok * skala)) continue; top = sc; best = { R, dir, d, x, z, tempo, skala: skala * tall, baza };
    }
  }
  return best;
}
const ODCHYLKI = [0, 0.4, -0.4, 0.8, -0.8], TEMPA = [1.35, 1.65, 2, 2.4];
// Położenie i kierunek w chwili u (0…1); wynik w `out` jako x, z, ang i ułamkowa klatka nagrania `k`.
export function gdzie(L, u, out) {
  const N = L.nag, [p, b, kat, k] = drogaDo(N.R, u), A = L.ang0 + N.baza, C = Math.cos(A), S = Math.sin(A); out.x = L.x0 + (C * p - S * b) * N.skala; out.z = L.z0 + (S * p + C * b) * N.skala; out.ang = L.ang0 + N.baza * ease(clamp(u / 0.3, 0, 1)) - kat; out.k = N.R.od + k; return out;
}
