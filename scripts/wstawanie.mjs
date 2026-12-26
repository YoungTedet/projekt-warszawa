// Wstawanie z ziemi: nagrania CMU (robocze/ruch/cmu/*.bvh, docs/ruch-zrodla.md) → public/ruchy/wstawanie.bin + src/people/wstawanie-spis.js.  node scripts/wstawanie.mjs
// Klatki są zapisane względem miejsca, w którym osoba na końcu stoi: początek układu między stopami, przód = tam, gdzie patrzy po wstaniu.
import { writeFileSync } from 'node:fs';
import { load } from './ruch.mjs';
import { packPose, readPose, przesunPoze, POSE } from '../src/people/nagrania-format.js';
import { solve } from '../src/people/rig.js';
import { najnizej } from '../src/people/ragdoll.js';
// id, nagranie, od, do (s), tempo, jak leży na początku, stary = powolne, dla starszych
const SPIS = [['plecy1', '140_09', 0.7, 4.8, 1.45], ['plecy2', '140_08', 1.1, 5.6, 1.5], ['plecyStary', '113_08', 10.3, 14.1, 1.05, true], ['brzuch1', '139_16', 1.3, 4.6, 1.3], ['brzuch2', '140_01', 1.6, 5.1, 1.4], ['bok1', '139_18', 0.9, 6.5, 1.75], ['bokStary', '114_02', 4.3, 11.6, 1.6, true]];
const K = 5000, out = [], spis = []; let row = 0;
for (const [id, plik, od, dokad, tempo, stary] of SPIS) {
  const F = load(plik).slice(Math.round(od * 30), Math.round(dokad * 30) + 1), A = F.map((P) => { if (!P.headAbs) throw new Error(`${plik}: brak headAbs`); const a = new Int16Array(POSE); packPose(P, a, 0); return a; }), D = new Float32Array(192), end = A.at(-1);
  const kat = -end[3] / K, q = przesunPoze(end, 0, 0, 0, kat, new Int16Array(POSE)), B = A.map((a) => przesunPoze(a, 0, -(q[15] + q[24]) / 2 / K, -(q[17] + q[26]) / 2 / K, kat, new Int16Array(POSE)));
  const low = B.map((b) => { solve(readPose(b, 0), D); return -najnizej(D); }), lift = low.map((_, i) => { let s = 0, w = 0; for (let j = -4; j <= 4; j++) { const g = Math.exp(-((j / 2.5) ** 2)); s += g * low[Math.max(0, Math.min(low.length - 1, i + j))]; w += g; } return s / w; }); // ciało leży na ziemi, a nie w niej
  B.forEach((b, i) => { for (const k of [1, 16, 25, 34, 43]) b[k] += Math.round(lift[i] * K); });
  solve(readPose(B[0], 0), D); const hip = readPose(B[0], 0).hip, glowa = [0, 2].map((r) => D[36 + r * 4 + 1] * 1.6 + D[36 + r * 4 + 3]), ku = Math.atan2(glowa[1] - hip[2], glowa[0] - hip[0]);
  spis.push({ id, row, n: B.length - 1, tempo, stary: stary ? 1 : 0, ku: +ku.toFixed(3), x: +hip[0].toFixed(3), z: +hip[2].toFixed(3), przod: +D[24 + 4].toFixed(2), bok: +D[24 + 6].toFixed(2) }); row += B.length; for (const b of B) out.push(b);
  console.log(JSON.stringify(spis.at(-1)), 'podniesienie', Math.min(...lift).toFixed(3), Math.max(...lift).toFixed(3), 'koniec: biodra', (B.at(-1)[1] / K).toFixed(2), 'czas', (B.length / 30 / tempo).toFixed(2));
}
const L = new Int16Array(row * POSE); out.forEach((b, i) => L.set(b, i * POSE)); writeFileSync(new URL('../public/ruchy/wstawanie.bin', import.meta.url), new Uint8Array(L.buffer));
writeFileSync(new URL('../src/people/wstawanie-spis.js', import.meta.url), `// Plik generowany przez scripts/wstawanie.mjs. \`ku\`, \`x\`, \`z\`: kierunek głowy i miejsce bioder na początku, względem miejsca, w którym osoba na końcu stoi; \`przod\` i \`bok\`: którą stroną leży do góry.\nexport const WIERSZE_WSTAWANIA = ${row}, WSTAWANIE = [\n${spis.map((s) => `  ${JSON.stringify(s).replace(/"(\w+)":/g, '$1: ').replace(/,(?=\w)/g, ', ').replace(/"/g, "'").replace('{', '{ ').replace('}', ' }')},`).join('\n')}\n];\n`);
