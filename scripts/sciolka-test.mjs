// Ściółka: nic nie leży w bryle, w wodzie ani w hali dworca, na jezdni tylko pojedyncze rzeczy, a rozmieszczenie jest powtarzalne.
import { readFileSync } from 'node:fs';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Ground } from '../src/people/podloze.js';
import { ILE, podloze, POLE, SEZON, Sciolka } from '../src/data/sciolka.js';
import { toLocal, HALL } from '../src/landmarks/dworzec-hala.js';

const city = applyLandmarks(JSON.parse(readFileSync(new URL('../public/data/city.json', import.meta.url)))), collision = CollisionWorld.fromCity(city), ground = Ground.of(city), B = city.bounds, errors = [];
const plan = () => { const s = new Sciolka(city, podloze(collision, ground)); for (const _ of s.index()); return s; };
const a = plan(), b = plan();
if (SEZON.jesien) errors.push('jesień jest włączona, a ma być tylko przygotowana');
for (const fall of [0, 1]) {
  SEZON.jesien = fall; let all = 0, solid = 0, lane = 0, hall = 0, wrong = 0, most = 0, other = 0; const more = [0, 0, 0];
  for (let i = Math.floor(B.minX / POLE); i < B.maxX / POLE; i++) for (let j = Math.floor(B.minZ / POLE); j < B.maxZ / POLE; j++) {
    const o = a.make(i, j), d = o.d; most = Math.max(most, d.length / ILE); more[0] += o.piach.length / 6; more[1] += o.chwasty.length / 5; more[2] += o.kubki.length / 4;
    if ((i + j) % 7 === 0 && JSON.stringify(o) !== JSON.stringify(b.make(i, j))) other++;
    for (const l of [d, o.piach, o.chwasty, o.kubki]) if (l.some((v) => !Number.isFinite(v))) wrong++;
    for (let q = 0; q < d.length; q += ILE) { const x = d[q], z = d[q + 1], [u, v] = toLocal(x, z); all++; if (collision.hits(x, z, 0, 0.01, 0.5, 0, 0.05) || collision.water(x, z)) solid++; if (ground.at(x, z, -0.6, false) === 1) lane++; if (Math.abs(u) < HALL.U && Math.abs(v) < HALL.V) hall++; }
  }
  console.log(`${fall ? 'jesień' : 'lato'}: ${all} drobnych, piach ${more[0]}, chwasty ${more[1]}, kubki ${more[2]}; w bryłach ${solid}, w hali ${hall}, w pasie ruchu ${((100 * lane) / all).toFixed(1)}%, najwięcej w polu ${most}`);
  if (solid || hall) errors.push(`${solid + hall} rzeczy w bryle, wodzie lub hali`); if (lane / all > 0.03) errors.push('za dużo rzeczy w pasie ruchu'); if (wrong) errors.push(`${wrong} pól z błędną liczbą`); if (other) errors.push(`${other} pól niepowtarzalnych`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); } console.log('Ściółka w porządku.');
