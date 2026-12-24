// Nagrania jazdy na desce (CMU, osoba 134) → małe klipy dla jeźdźca: src/skate/ruch-dane.js.
//   node scripts/deska-ruch.mjs <katalog z plikami 134_XX.bvh> [podglad]
// Osoba z nagrań jedzie goofy, więc ruch jest odbijany do ustawienia regular. Źródło i warunki: docs/ruch-zrodla.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { readBVH, retarget, smoothAngles, toEuler } from './bvh.mjs';
import { euler, app } from '../src/people/rig.js';

const DIR = process.argv[2], T3 = (M) => [0, 1, 2].map((c) => [0, 1, 2].map((r) => M[r][c])), mm = (A, B) => B.map((c) => app(A, c)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (A, w) => A.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(A.length - 1, i + w); j++) { const k = 1 + Math.cos((Math.PI * (j - i)) / (w + 1)); s += A[j] * k; n += k; } return s / n; });
const HALF = 0.055; // od kostki do środka buta (m)
// Układ deski: +x klatka piersiowa, −z nos, początek pod środkiem przedniej stopy. Wynik: tablice kanałów, 120 klatek na sekundę.
export function board(n) {
  const b = readBVH(readFileSync(`${DIR}/134_${String(n).padStart(2, '0')}.bvh`, 'utf8')), P = smoothAngles(retarget(b, 1, b.n - 1, { heading: 'start', ground: 0 })), low = Math.min(...P.map((p) => Math.min(p.footL.p[1], p.footR.p[1])));
  const toe = (R) => { const v = app(R, [1, 0, 0]); return Math.atan2(-v[2], v[0]); }, cx = P.map((p) => { const f = app(p.footR.R, [1, 0, 0]); return p.footR.p[0] + f[0] * HALF; }), cz = P.map((p) => { const f = app(p.footR.R, [1, 0, 0]); return p.footR.p[2] + f[2] * HALF; }), X = smooth(cx, 24), Z = smooth(cz, 24);
  let last = 0; const dir = smooth(X.map((_, i) => { const a = Math.max(0, i - 12), c = Math.min(X.length - 1, i + 12), dx = X[c] - X[a], dz = Z[c] - Z[a]; if (Math.hypot(dx, dz) > 0.03) last = last + wrap(Math.atan2(dx, dz) - last); return last; }), 12); // kierunek jazdy: +z po obrocie, przed odbiciem
  const speed = smooth(X.map((_, i) => { const a = Math.max(0, i - 6), c = Math.min(X.length - 1, i + 6); return (Math.hypot(X[c] - X[a], Z[c] - Z[a]) / (c - a)) * 120; }), 12);
  const F = P.map((p, i) => {
    const s = Math.sin(dir[i]), c = Math.cos(dir[i]), M = [[c, 0, s], [0, 1, 0], [-s, 0, c]], pt = (v) => { const x = v[0] - cx[i], z = v[2] - cz[i]; return [x * c - z * s, v[1], -(x * s + z * c)]; }; // M obraca kierunek jazdy na +z; odbicie: z → −z
    const ang = (e) => { const q = toEuler(mm(M, euler(e))); return [-q[0], q[1], -q[2]]; }, rel = (e) => [-e[0], e[1], -e[2]], foot = (f) => { const e = toEuler(mm(M, f.R)); return { p: pt(f.p), yaw: -e[0], pitch: e[1] }; };
    const A = foot(p.footR), B = foot(p.footL), hip = pt(p.hip), hF = pt(p.armR.to), hB = pt(p.armL.to), y0 = A.p[1];
    return { hip: [hip[0], hip[1] - y0, hip[2]], pelvis: ang(p.pelvis), spine: rel(p.spine), chest: rel(p.chest), look: ang(p.headAbs), hF: [hF[0], hF[1] - hip[1], hF[2]], hB: [hB[0], hB[1] - hip[1], hB[2]], F: [A.yaw, A.pitch, y0 - low], K: [B.p[0], B.p[1] - low, B.p[2], B.yaw, B.pitch], turn: 0 };
  });
  F.forEach((f, i) => { const a = Math.max(0, i - 6), c = Math.min(F.length - 1, i + 6); f.turn = -((dir[c] - dir[a]) / (c - a)) * 120; f.v = speed[i]; });
  for (const k of ['pelvis', 'look']) for (let i = 1; i < F.length; i++) F[i][k][0] = F[i - 1][k][0] + wrap(F[i][k][0] - F[i - 1][k][0]);
  return F;
}
if (process.argv[3] === 'podglad') { const f = (a) => (Array.isArray(a) ? a : [a]).map((v) => v.toFixed(2).padStart(5)).join(' '); for (const n of process.argv.slice(4).map(Number)) { console.log(`134_${n}  v skręt | biodra | miednica | pas | klatka | głowa | dłoń F | dłoń B | stopa F skręt,pochyl,wys | stopa K x y z skręt pochyl`); board(n).forEach((q, i) => { if (i % 8 === 0) console.log((i / 120).toFixed(2), f(q.v), f(q.turn), '|', ['hip', 'pelvis', 'spine', 'chest', 'look', 'hF', 'hB', 'F', 'K'].map((k) => f(q[k])).join(' | ')); }); } }

// ---------- klipy ----------
// Chwile z nagrań (s): stopa rusza z deski, dotyka ziemi, odrywa się, wraca na deskę, ciało ustawia się bokiem. Odczytane z wysokości i drogi tylnej stopy.
const PUSH = { 2: [0.35, 0.65, 0.9, 1.28, 2.0], 6: [0.2, 0.45, 0.63, 0.97, 1.6], 7: [0.35, 0.65, 0.86, 1.22, 1.75], 8: [0.02, 0.3, 0.5, 0.87, 1.2], 9: [0, 0.28, 0.45, 0.85, 1.5], 14: [2.2, 2.52, 3.0, 3.45, 3.9] }; // 14: ruszanie z miejsca
const RIDE = { 2: [1.6, 2.05], 9: [0.95, 1.6], 10: [2.25, 2.75], 11: [2.15, 2.7], 13: [0.3, 0.75], 7: [2.05, 2.4] }, TURN = { heel: [3, 0.6, 2.2], toe: [15, 0.7, 1.6] }, TUCK = [1, 1.85, 2.1]; // jazda na wprost, skręty z przechyłu, przysiad
const NODES = [6, 6, 8, 10]; // próbek na fazę odepchnięcia
const KEYS = ['hip', 'pelvis', 'spine', 'chest', 'look', 'hF', 'hB', 'F', 'K'], flat = (q) => KEYS.flatMap((k) => q[k]), pick = (F, t) => { const x = Math.min(F.length - 1.001, Math.max(0, t * 120)), i = Math.floor(x), a = flat(F[i]), b = flat(F[i + 1]); return a.map((v, j) => v + (b[j] - v) * (x - i)); };
function make() {
  const all = {}, get = (n) => (all[n] ??= (() => { const F = board(n), S = F.map(() => ({})); for (const k of KEYS) for (let j = 0; j < F[0][k].length; j++) { const c = smooth(F.map((q) => q[k][j]), 3); c.forEach((v, i) => ((S[i][k] ??= [])[j] = v)); } return S; })()); // wygładzenie: ok. 50 ms
  // Stopa stojąca płasko na ziemi (początek nagrania 10) to kąt i wysokość zerowa; wzrok bez pochylenia, które wnosi szkielet CMU.
  const st = pick(get(10), 0.2), up = st[25], tip = st[28], tipF = st[22]; // miejsca w wierszu: 21 stopa przednia, 24 tylna
  const fix = (r) => { const q = [...r]; q[13] = 0.12 + (q[13] - 0.78) * 0.8; q[25] -= up; q[28] -= tip; q[22] -= tipF; return q.map((v) => Math.round(v * 1000)); };
  const push = Object.entries(PUSH).map(([n, e]) => { const F = get(n), rows = []; NODES.forEach((m, p) => { for (let i = 0; i < m; i++) rows.push(fix(pick(F, e[p] + ((e[p + 1] - e[p]) * i) / m))); }); rows.push(fix(pick(F, e[4]))); return { n: +n, time: e.slice(1).map((v, i) => +(v - e[i]).toFixed(2)), rows }; });
  const span = (n, a, b, hz = 15) => { const F = get(n), m = Math.max(1, Math.round((b - a) * hz)); return Array.from({ length: m + 1 }, (_, i) => fix(pick(F, a + ((b - a) * i) / m))); }, mean = (R) => R[0].map((_, j) => Math.round(R.reduce((s, r) => s + r[j], 0) / R.length));
  const rides = Object.entries(RIDE).map(([n, [a, b]]) => ({ n: +n, dur: +(b - a).toFixed(2), rows: span(+n, a, b) }));
  return { push, ride: rides, heel: mean(span(...TURN.heel)), toe: mean(span(...TURN.toe)), tuck: mean(span(...TUCK)) };
}
if (process.argv[3] === undefined) {
  const D = make(), row = (r) => `[${r.join(',')}]`, clip = (c, k) => `  { n: ${c.n}, ${k}: ${JSON.stringify(c[k])}, rows: [${c.rows.map(row).join(', ')}] },`;
  writeFileSync(new URL('../src/skate/ruch-dane.js', import.meta.url), `// Plik wygenerowany: node scripts/deska-ruch.mjs <katalog CMU 134>. Nie poprawiaj ręcznie.
// Ruch: CMU Graphics Lab Motion Capture Database, osoba 134 (mocap.cs.cmu.edu, NSF EIA-0196217), po przeróbce. Szczegóły: docs/ruch-zrodla.md.
// Wiersz w tysięcznych (m, rad), układ regular: +x klatka piersiowa, −z nos, początek pod przednią stopą. Biodra xyz (y nad przednią kostką), miednica, pas, klatka, głowa, dłoń przednia, dłoń tylna (y od bioder), stopa przednia [skręt, pochylenie, –], stopa tylna [x, y nad ziemią, z, skręt, pięta w górę].
export const NODES = ${JSON.stringify(NODES)}; // próbek w fazach: noga schodzi, pcha, wraca, ciało ustawia się bokiem
export const PUSH = [\n${D.push.map((c) => clip(c, 'time')).join('\n')}\n];
export const RIDE = [\n${D.ride.map((c) => clip(c, 'dur')).join('\n')}\n];
export const HEEL = ${row(D.heel)}, TOE = ${row(D.toe)}, TUCK = ${row(D.tuck)};\n`);
  for (const k of ['heel', 'toe', 'tuck']) console.log(k, D[k].join(' ')); for (const r of D.ride) console.log('jazda', r.n, r.rows[0].join(' '), '\n     →', r.rows.at(-1).join(' ')); for (const p of D.push) console.log('odepchnięcie', p.n, p.time.join(' '), '\n', [0, 6, 12, 20, 30].map((i) => p.rows[i].join(' ')).join('\n '));
}
