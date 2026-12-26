// Ruch palców do klipów: public/ruchy/palce.bin + src/people/palce-spis.js. Czyta go src/people/palce.js.
//   node scripts/palce-dane.mjs
// Klip z nagrania, które ma kości palców, dostaje prawdziwy ruch. Reszta postojów, siedzeń i gestów dostaje palce policzone z ruchu ręki: dłoń otwiera się, gdy unosi się i rusza, a luzuje, gdy opada. Zwykłych chodów nie zapisujemy.
import { readFileSync, writeFileSync } from 'node:fs';
import { list, one } from './ruch.mjs';
import { NAGRANIA } from '../src/people/nagrania-spis.js';
import { ZYCIE } from '../src/people/zycie-spis.js';  import { PACZKA } from '../src/people/paczka-spis.js';
import { readPose, POSE } from '../src/people/nagrania-format.js';
import { solve } from '../src/people/rig.js';
const ROOT = new URL('../', import.meta.url).pathname, plik = (f) => { const b = readFileSync(`${ROOT}public/ruchy/${f}`); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, SP = new Map(list().map((d) => [d.id, d])), buf = new Float32Array(192), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), gl = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
const wiersze = [], spis = {}; let nagrane = 0, zRuchu = 0; const inne = [];
for (const [K, A] of [[NAGRANIA, plik('klipy.bin')], [ZYCIE, plik('zycie.bin')], [PACZKA, plik('paczka.bin')]]) for (const c of K) {
  const d = SP.get(c.id), P = Array.from({ length: c.n + 1 }, (_, i) => readPose(A, (c.row + i) * POSE)); let R = null, zn = 0;
  if (d && /rohr\//.test(d.file)) { const q = one(d).clip, dy = q ? Math.max(...q.rows.map((r, i) => (P[i] ? Math.abs(r.armR.to[1] - P[i].armR.to[1]) + Math.abs(r.armL.to[1] - P[i].armL.to[1]) : 9))) : 9; if (q?.rows[0].pal && q.rows.length === P.length && dy < 0.12) { R = q.rows.map((r) => r.pal); zn = 1; nagrane++; } else inne.push(`${c.id} ${dy.toFixed(2)}`); }
  if (!R && c.kind !== 'chod') {
    const J = P.map((p) => { const j = solve(p, buf); return [j.handL, j.handR].map((v) => [...v]).concat([p.hip[1]]); }), n = P.length, dt = c.dur / c.n, w = (i) => (c.once ? cl(i, 0, n - 1) : (i + c.n) % c.n);
    R = P.map((_, i) => [0, 1].flatMap((s) => { let o = 0, g = 0; for (let k = -2; k <= 2; k++) { const a = J[w(i + k - 1)][s], b = J[w(i + k + 1)][s], h = J[w(i + k)][s][1] - J[w(i + k)][2], v = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / (2 * dt), q = Math.exp(-((k / 1.5) ** 2)); o += q * gl((h + 0.02) / 0.35) * (0.35 + 0.65 * gl(v / 0.9)); g += q; } o /= g; return [0.35 - 0.17 * o, 0.33 - 0.27 * o, 0.35 - 0.24 * o, 0.37 - 0.2 * o, 0.39 - 0.17 * o, 0.35 + 0.2 * o]; })); zRuchu++;
  }
  if (R) { spis[c.id] = [wiersze.length, c.n, zn]; wiersze.push(...R); }
}
const out = new Uint8Array(wiersze.length * 12); wiersze.forEach((r, i) => r.forEach((v, k) => { out[i * 12 + k] = Math.round(cl(v, 0, 1.2) * 200); }));
writeFileSync(`${ROOT}public/ruchy/palce.bin`, out); writeFileSync(`${ROOT}src/people/palce-spis.js`, `// Plik generowany: node scripts/palce-dane.mjs. Klip → [pierwszy wiersz w public/ruchy/palce.bin, liczba odcinków, 1 = palce z nagrania, 0 = policzone z ruchu ręki].\nexport const WIERSZE_PALCE = ${wiersze.length};\nexport const PALCE_KLIPOW = ${JSON.stringify(spis).replace(/\],/g, '],\n  ').replace('{', '{\n  ').replace(/\}$/, ',\n}')};\n`);
console.log(`palce z nagrań: ${nagrane}, z ruchu ręki: ${zRuchu}, wierszy ${wiersze.length}, ${(out.length / 1024).toFixed(0)} kB`); if (inne.length) console.log('nie zgadza się z plikiem gry, więc z ruchu ręki:', inne.join(', '));
