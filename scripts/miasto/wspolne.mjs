// Nowe osoby korzystają z obrazów, które miasto już ma: szuka wśród gotowych warstw tej samej tkaniny (ten sam plik szafy, zgodny wzór), a różnicę jasności i odcienia oddaje kolor wierzchołka.
import fs from 'node:fs';
const N = 72, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), plik = (z) => z.split(' • ')[0];
// Średnie z pól obrazu na siatce N × N rozpiętej na prostokącie `r` (UV źródła); `k` = wycinek, który obraz przedstawia. Zwraca kolor liniowy i krycie.
const probki = (d, S, lin, r, k) => { const o = new Float32Array(N * N * 4), kr = k ?? [0, 0, 1, 1]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x0 = ((r[0] + (i / N) * (r[2] - r[0]) - kr[0]) / kr[2]) * S, x1 = ((r[0] + ((i + 1) / N) * (r[2] - r[0]) - kr[0]) / kr[2]) * S, y0 = ((r[1] + (j / N) * (r[3] - r[1]) - kr[1]) / kr[3]) * S, y1 = ((r[1] + ((j + 1) / N) * (r[3] - r[1]) - kr[1]) / kr[3]) * S, g = (j * N + i) * 4; for (let v = 0; v < 6; v++) for (let u = 0; u < 6; u++) { const p = (clamp(Math.floor(y0 + ((v + 0.5) / 6) * (y1 - y0)), 0, S - 1) * S + clamp(Math.floor(x0 + ((u + 0.5) / 6) * (x1 - x0)), 0, S - 1)) * 4; for (let q = 0; q < 3; q++) o[g + q] += lin[d[p + q]] / 36; o[g + 3] += d[p + 3] / 9180; } } return o; };
// L: opisy obrazów z pakuj.mjs (k, zrodlo, r, sr, alfa, kind). Zwraca mapę: klucz obrazu → { nr, wyc, il, srW }.
export function zMiasta(L, { S, lin, TMP, MIASTO, OPIS, blad = 0.09, znak = 0.35 }) {
  const W = JSON.parse(fs.readFileSync(OPIS)).filter((w) => w.rodzaj === 'zwykly'), pam = new Map(), wez = (nr) => { if (!pam.has(nr)) { if (pam.size > 60) pam.clear(); pam.set(nr, fs.readFileSync(`${MIASTO}/warstwy/t${nr}.rgba`)); } return pam.get(nr); }, wynik = new Map();
  for (const e of L) {
    if (e.kind !== 'zwykly') continue; const r = e.r[0] < -0.001 || e.r[1] < -0.001 || e.r[2] > 1.001 || e.r[3] > 1.001 ? [0, 0, 1, 1] : e.r.map((x) => clamp(x, 0, 1)), powt = r[2] - r[0] === 1 && r[3] - r[1] === 1, src = fs.readFileSync(`${TMP}/obrazy/${e.k}.rgba`); let best = null;
    for (const w of W) {
      if (!w.zrodla.some((z) => plik(z.plik) === plik(e.zrodlo))) continue; const k = w.wycinek; if (k && (powt || r[0] < k[0] - 0.002 || r[1] < k[1] - 0.002 || r[2] > k[0] + k[2] + 0.002 || r[3] > k[1] + k[3] + 0.002)) continue;
      const A = probki(src, S, lin, r, null), B = probki(wez(w.nr), S, lin, r, k), a = [0, 0, 0], b = [0, 0, 0]; let n = 0, kry = 0; for (let g = 0; g < N * N; g++) { kry += Math.abs(A[g * 4 + 3] - B[g * 4 + 3]); if (A[g * 4 + 3] < 0.5) continue; n++; for (let q = 0; q < 3; q++) { a[q] += A[g * 4 + q]; b[q] += B[g * 4 + q]; } } if (!n || kry / (N * N) > 0.02) continue;
      const wzm = a.map((x, q) => b[q] / Math.max(1e-4, x)); if (wzm.some((x) => x < 0.94 || x > 12)) continue; const sr = (a[0] + a[1] + a[2]) / n, jas = Math.max(...a) / n; let s = 0, m = 0; for (let g = 0; g < N * N; g++) { if (A[g * 4 + 3] < 0.5) continue; let t = 0; for (let q = 0; q < 3; q++) { const d = Math.abs(B[g * 4 + q] / wzm[q] - A[g * 4 + q]) / (sr * 0.2 + jas * 0.4); s += d * d; t = Math.max(t, d); } if (t > m) m = t; } s = Math.sqrt(s / n / 3);
      if (s < blad && m < znak && (!best || s < best.s)) best = { s, nr: w.nr, wyc: k ?? null, il: wzm.map((x) => Math.min(1, 1 / x)), srW: e.sr.map((x, q) => x * wzm[q]) };
    }
    if (best) wynik.set(e.k, best);
  }
  return wynik;
}
