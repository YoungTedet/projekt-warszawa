// Siadanie i wstawanie przechodnia: czy biodra, głowa, dłonie i stopy idą bez skoków, z nagraniami i bez, także gdy ktoś przerwie siadanie.
import { readFile } from 'node:fs/promises';
import { bakeClips } from '../src/people/clips.js';
import { solve, app, ROW, J } from '../src/people/rig.js';
import { NAGRANIA } from '../src/people/nagrania-spis.js';
import { POSE, readPose } from '../src/people/nagrania-format.js';
import { dlaTestu } from '../src/people/nagrania.js';
import { siadanie } from '../src/people/siadanie.js';

const B = bakeClips(), { CLIPS } = B, W = ROW * 4, bin = await readFile(new URL('../public/ruchy/klipy.bin', import.meta.url)), src = new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2); let H = B.height;
const extra = new Map(); for (const c of NAGRANIA) if (/^a(SitDown|StandUp)$/.test(c.id)) { CLIPS[c.id] = { row: H, n: c.n, dur: c.dur }; for (let i = 0; i <= c.n; i++) { const o = new Float32Array(W); solve(readPose(src, (c.row + i) * POSE), o); extra.set(H + i, o); } H += c.n + 2; }
const wiersz = (r) => extra.get(r) ?? B.data.subarray(r * W, r * W + W), PUNKTY = { biodra: [0, [0, J.hipY, 0]], głowa: [3, [0, J.neckY + 0.15, 0]], dłońL: [8, [0, J.wristY, -J.shoulderZ]], dłońP: [9, [0, J.wristY, J.shoulderZ]], stopaL: [14, [0, J.ankleY, -J.hipZ]], stopaP: [15, [0, J.ankleY, J.hipZ]] };
const wezel = (row, bone, p) => { const f = row - 0.5, i = Math.floor(f), k = f - i, out = [0, 0, 0]; for (const [r, w] of [[i, 1 - k], [i + 1, k]]) { if (!w) continue; const d = wiersz(r), o = bone * 12; for (let a = 0; a < 3; a++) out[a] += w * (d[o + a * 4] * p[0] + d[o + a * 4 + 1] * p[1] + d[o + a * 4 + 2] * p[2] + d[o + a * 4 + 3]); } return out; };
const stan = (a) => Object.fromEntries(Object.entries(PUNKTY).map(([n, [b, p]]) => { const A = wezel(a.rowA, b, p), C = wezel(a.rowB, b, p); return [n, A.map((v, i) => v * (1 - a.mix) + C[i] * a.mix + (i === 0 ? a.x : i === 1 ? a.y : 0))]; }));
// siada w 0,5 s, wstaje po `siedzi` s; przy `przerwa` zmienia zdanie w połowie siadania
function proba(siedzi) {
  const a = { who: { tall: 1, age: 0.4 }, tall: 1, sit: null }, max = {}, gdzie = {}; let was = null, t = 0, koniec = 0, dol = 9; const dt = 1 / 60;
  for (; t < siedzi + 9; t += dt) { Object.assign(a, { x: 0, y: 0, z: 0, rowA: CLIPS.idle.row + 0.5, rowB: CLIPS.idle.row + 0.5, mix: 0 }); const down = t > 0.5 && t < 0.5 + siedzi; if (down || a.sit) siadanie(a, down, 1, 0, dt, CLIPS); else if (t > 1 && !koniec) koniec = t - 0.5 - siedzi;
    const s = stan(a); dol = Math.min(dol, s.biodra[1]); if (was) for (const n in s) { const v = Math.hypot(...s[n].map((q, i) => q - was[n][i])) / dt; if (v > (max[n] ?? 0)) { max[n] = v; gdzie[n] = t; } } was = s; }
  return { max, gdzie, koniec, dol };
}
let zle = 0; const LIM = { biodra: 1.6, głowa: 2.4, dłońL: 3.5, dłońP: 3.5, stopaL: 1.5, stopaP: 1.5 };
const pokaz = (nazwa, q) => { const bad = Object.keys(LIM).filter((n) => q.max[n] > LIM[n]), ok = !bad.length && q.koniec > 0 && q.koniec < 1.95; if (!ok) zle++; console.log(ok ? 'ok  ' : 'BŁĄD', nazwa, Object.entries(q.max).map(([n, v]) => `${n} ${v.toFixed(1)}@${q.gdzie[n].toFixed(1)}`).join(', '), 'm/s, wstanie', q.koniec.toFixed(2), 's, biodra najniżej', q.dol.toFixed(2)); };
pokaz('bez nagrań', proba(8)); dlaTestu(); pokaz('z nagraniami', proba(8)); pokaz('przerwane siadanie', proba(1.6)); pokaz('przerwane tuż przed końcem', proba(2.9));
console.log(zle ? `Siadanie: błędów ${zle}` : 'Siadanie: wszystko dobrze'); process.exit(zle ? 1 : 0);
