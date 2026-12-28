// node scripts/modele/spoty-pomiar.mjs <spoty|spoty40|zamek> [klucze…] → wymiary, trójkąty i najwyższe punkty wzdłuż modelu (do tabeli krawędzi w docs/spoty-modele.md)
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const [, , plik, ...kto] = process.argv, g = gunzipSync(readFileSync(new URL(`../../public/modele/${plik}.dat`, import.meta.url))), b = g.buffer.slice(g.byteOffset, g.byteOffset + g.byteLength), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
for (const [k, m] of Object.entries(H)) {
  if (kto.length && !kto.includes(k)) continue; const h = m.lod[0], p = new Int16Array(b, o + h.p, h.v * 3), x = new Uint16Array(b, o + h.x, h.i), [a, , c] = m.min, [d, , f] = m.max;
  console.log(`${k}: x ${a}…${d}, z ${c}…${f}, y ${m.min[1]}…${m.max[1]}; trójkąty ${m.lod.map((l) => l.i / 3).join(', ')}`);
  // przekrój: najwyższa powierzchnia w siatce 10 × 7 nad podstawą (metry), promień z góry przez trójkąty
  const P = (i) => [p[x[i] * 3] * m.q, p[x[i] * 3 + 1] * m.q, p[x[i] * 3 + 2] * m.q], top = (X, Z) => { let y = NaN; for (let i = 0; i < h.i; i += 3) { const [A, B, C] = [P(i), P(i + 1), P(i + 2)], D = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (Math.abs(D) < 1e-9) continue; const u = ((B[2] - C[2]) * (X - C[0]) + (C[0] - B[0]) * (Z - C[2])) / D, v = ((C[2] - A[2]) * (X - C[0]) + (A[0] - C[0]) * (Z - C[2])) / D, w = 1 - u - v; if (u >= 0 && v >= 0 && w >= 0) { const q = u * A[1] + v * B[1] + w * C[1]; if (!(q <= y)) y = q; } } return y; };
  console.log(`      x→ ${Array.from({ length: 11 }, (_, i) => (a + ((d - a) * (i + 0.5)) / 11).toFixed(2).padStart(6)).join('')}`); for (let j = 0; j < 7; j++) { const Z = c + ((f - c) * (j + 0.5)) / 7; console.log(`z ${Z.toFixed(2).padStart(6)} ${Array.from({ length: 11 }, (_, i) => { const y = top(a + ((d - a) * (i + 0.5)) / 11, Z); return (Number.isFinite(y) ? y.toFixed(2) : '·').padStart(6); }).join('')}`); }
}
