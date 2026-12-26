// Przeplatanie ruchów ludzi w stałych miejscach: różne klipy, bez powtórek pod rząd, sąsiedzi nie robią tego samego, przejścia bez skoków.
import './ziarno.mjs';
import * as N from '../src/people/nagrania.js';
import { przydziel, zachowanie } from '../src/people/zachowania.js';
import { CLIPS } from '../src/people/human.js';

let bad = 0; const ok = (n, v, x = '') => { console.log(`${v ? 'ok  ' : 'BŁĄD'} ${n}${x !== '' ? `: ${x}` : ''}`); if (!v) bad++; };
N.dlaTestu();
const spots = [], KINDS = ['talk', 'listen', 'idle', 'wait', 'sit', 'sitTalk', 'clap', 'drink', 'phone'];
for (let g = 0; g < 45; g++) for (let i = 0; i < 3; i++) spots.push({ x: g * 30 + i * 0.9, z: 0, y: 0, seed: (g * 0.137 + i * 0.311) % 1, clip: KINDS[g % KINDS.length], opt: { age: 0.4 } });
przydziel(spots); const people = spots.filter((s) => s.zach).map((s) => ({ spot: s, shift: s.seed, live: true, who: { woman: s.seed < 0.5, slots: new Set(), look: {} }, ile: new Map(), ciag: [], skok: 0 })), pool = { trzyma() {} };
const dt = 1 / 30; let razem = 0, taki = 0, pary = 0, gesty = 0, chwile = 0;
for (let k = 0; k < 600 / dt; k++) { const t = 100 + k * dt;
  for (const p of people) { const was = p.mix, od = p.zach?.od.c; if (!zachowanie(p, dt, t, pool)) continue; const z = p.zach, c = (z.do ?? z.od).c; if (p.ciag.at(-1) !== c) p.ciag.push(c); p.ile.set(c, (p.ile.get(c) ?? 0) + dt); if (k && od === z.od.c && Math.abs(p.mix - was) > 0.12) p.skok++; if (!(p.rowA >= 0) || !(p.rowB >= 0) || !(p.mix >= 0 && p.mix <= 1)) p.zle = true; }
  if (k % 15 === 0) for (let i = 0; i < people.length; i++) for (const o of [people[i + 1]]) if (o && Math.abs(o.spot.x - people[i].spot.x) < 2) { pary++; const a = people[i].zach, b = o.zach; if (!a.do && !b.do && a.od.c === b.od.c && a.od.t0 === null) taki++; }
  if (k % 15 === 0) for (const g of [0, 9, 18, 27, 36]) { const G = people.filter((p) => Math.floor(p.spot.x / 30) === g); if (G.length === 3) { chwile++; if (G.filter((p) => /^(aTalk[1-5]|aLaugh|nTalk|nArgue|talk)/.test((p.zach.do ?? p.zach.od).c)).length === 3) gesty++; } }
}
const ruchow = people.map((p) => p.ile.size), po = (l) => l.sort((a, b) => a - b)[l.length >> 1];
ok('każdy ma sporo różnych ruchów', po(ruchow) >= 6, `mediana ${po([...ruchow])}, najmniej ${Math.min(...ruchow)}`);
ok('nikt nie wraca od razu do tego, co przed chwilą robił', people.reduce((n, p) => n + p.ciag.filter((c, i) => i > 1 && c === p.ciag[i - 2] && !/^r|^nS(tretch|hrug)|^nLaugh|^nComb|^q|^nWave|^pL|^pBag/.test(p.ciag[i - 1])).length, 0) / people.reduce((n, p) => n + p.ciag.length, 0) < 0.12, (people.reduce((n, p) => n + p.ciag.filter((c, i) => i > 1 && c === p.ciag[i - 2]).length, 0) / people.reduce((n, p) => n + p.ciag.length, 0)).toFixed(3));
ok('sąsiedzi rzadko robią to samo', taki / pary < 0.05, (taki / pary).toFixed(3)); ok('w trójce rzadko gestykulują wszyscy naraz', gesty / chwile < 0.12, (gesty / chwile).toFixed(3));
ok('przejścia bez skoków i złych wartości', people.every((p) => !p.zle && !p.skok), people.reduce((n, p) => n + p.skok, 0));
console.log(bad ? `Błędy: ${bad}` : 'Przeplatanie: wszystko dobrze'); process.exit(bad ? 1 : 0);
