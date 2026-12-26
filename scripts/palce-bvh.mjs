// Palce z nagrań, które mają ich kości (paczki Andersona Rohra: Finger1 = kciuk … Finger5 = mały).
// Na dłoń 12 liczb w radianach, liczonych bezwzględnie: zgięcie u nasady ×5, zgięcie w połowie ×5, rozstawienie palców, kciuk do wnętrza dłoni.
import { sub, add, app } from '../src/people/rig.js';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mul = (a, k) => a.map((v) => v * k), norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const kat = (u, v, os) => Math.atan2(dot(cross(u, v), os), dot(u, v));
// Kąty bezwzględne jednej dłoni; `t` = numery stawów z `stawy()`.
// Stawów `Tip` nie używamy (w plikach mają przypadkowe położenie): kierunek ostatniego członu daje obrót stawu `Distal`.
function dlon(W, t, znak, rest) {
  const p = (j) => W[j].p, x = norm(sub(p(t[3][0]), p(t.dlon))), y0 = sub(p(t[2][0]), p(t[5][0])), y = norm(add(y0, mul(x, -dot(y0, x)))), n = mul(cross(x, y), znak), os = cross(x, n), out = [];
  const seg = [1, 2, 3, 4, 5].map((f) => { const q = t[f], l = q.length - 1; return [...q.slice(0, -1).map((j, i) => norm(sub(p(q[i + 1]), p(j)))), norm(app(W[q[l]].R, sub(rest[q[l]], rest[q[l - 1]])))]; }), bok = (d) => Math.atan2(dot(d, y), Math.hypot(dot(d, x), dot(d, n)));
  for (const s of seg) out.push(Math.atan2(dot(s[0], n), Math.max(0.05, dot(s[0], x)))); for (const s of seg) out.push(kat(s[0], s[1], os) + (s[2] ? 0.6 * kat(s[1], s[2], os) : 0)); out.push(bok(seg[1][0]) - bok(seg[4][0]), -bok(seg[0][0])); return out;
}
function stawy(b, bok) { const nr = (n) => b.joints.findIndex((j) => j.name === `${bok}${n}`), t = { dlon: nr('Hand') }; for (let f = 1; f <= 5; f++) { t[f] = (f === 1 ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Medial', 'Distal']).map((k) => nr(`Finger${f}${k}`)); if (t[f].includes(-1)) return null; } return t; }
// Mediana klatek z opuszczoną ręką, suma obu zgięć (kciuk: samo pierwsze), lewa i prawa: `node scripts/palce-bvh.mjs luz`. Od niej liczymy odchylenia, bo kalibracja rękawic różni się między dłońmi.
const LUZ = [[0.94, 1.06, 1.59, 1.45, 1.2, 0.3], [0.84, 1.19, 1.5, 1.17, 1.06, 0.32]], c01 = (v) => Math.max(0, Math.min(1.2, v));
// 12 liczb → 6 na dłoń w skali silnika (src/people/palce.js): kciuk, wskazujący, środkowy, serdeczny, mały (0 prosty, 0,35 luźny, 1 zaciśnięty), rozstawienie (0,35 zwykłe).
const skala = (q, k) => { const L = LUZ[k]; return [c01(0.35 + (q[0] - L[0]) * 1.1), ...[1, 2, 3, 4].map((f) => { const s = q[f] + q[f + 5], m = L[f]; return c01(s < m ? (0.35 * (s - 0.15)) / (m - 0.15) : 0.35 + (0.65 * (s - m)) / (3.3 - m)); }), c01(0.35 + (q[10] - L[5]) * 1)]; };
export function surowe(b, f) { const L = stawy(b, 'Left'), R = stawy(b, 'Right'); if (!L || !R) return null; const W = b.world(f); return [...dlon(W, L, 1, b.rest), ...dlon(W, R, -1, b.rest)]; }
export function palceKlatek(b, f0, f1, step) { if (!stawy(b, 'Left')) return null; const out = []; for (let f = f0; f <= f1; f += step) { const q = surowe(b, Math.round(f)); out.push([...skala(q.slice(0, 12), 0), ...skala(q.slice(12), 1)]); } return out; }
if (process.argv[2] === 'luz') {
  const { readFileSync } = await import('node:fs'), { readBVH } = await import('./bvh.mjs'), K = [[], []];
  for (const n of ['06_Walk_Stop_Point_And_Continue', '07_Walk_Stop_Agree_And_Continue', '15_Walk_And_Wave', '05_Stand_Agree_And_Walk', '02_Standing_Conversation_01', '04_Stand_Point_And_Walk']) { const b = readBVH(readFileSync(new URL(`../robocze/ruch/rohr/${n}.bvh`, import.meta.url), 'utf8')), j = (q) => b.joints.findIndex((s) => s.name === q); for (let f = 5; f < b.n; f += 12) { const W = b.world(f), s = surowe(b, f), nogi = W[j('Hips')].p[1]; ['Left', 'Right'].forEach((q, k) => { if (W[j(`${q}Hand`)].p[1] < nogi) K[k].push(s.slice(k * 12, k * 12 + 12)); }); } }
  const q = (l, a) => [...l].sort((x, y) => x - y)[Math.floor(l.length * a)]; for (const k of [0, 1]) for (const a of [0.1, 0.5, 0.9]) console.log(['L', 'P'][k], a, K[k].length, Array.from({ length: 12 }, (_, i) => q(K[k].map((r) => r[i]), a).toFixed(2)).join(' '));
}
