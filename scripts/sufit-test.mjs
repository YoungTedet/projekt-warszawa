// Twarde stropy pod ziemią: deska skacze z góry każdego krytego biegu i na płaskim pod każdym stropem. Głowa skulonego jeźdźca nigdy nie wchodzi w strop,
// mocne wybicie pod niskim stropem kończy się glebą, a słabe na płaskim zostaje czyste. `-v` wypisuje biegi.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { underground } from '../src/underground/plan.js';
import { Skater, TUNE, LEVELS } from '../src/skate/skater.js';

const city = JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))); applyLandmarks(city);
const W = CollisionWorld.fromCity(city), { levels } = underground(), DT = 1 / 60, none = { fwd: 0, back: 0, side: 0, crouch: 0 }; let bad = 0, deep = 0, where = '';
const say = (ok, name) => { if (!ok) bad++; if (!ok || process.argv.includes('-v')) console.log(`${ok ? 'ok ' : 'BŁĄD'} ${name}`); };
function jump(x, y, z, dir, v, pow, level = 'normalny') {
  const ev = [], s = new Skater(W, [], (t, d) => ev.push({ t, ...d })); s.help = LEVELS[level]; s.place(x, z, dir, y); s.y = y; s.v = v; s.charging = true; s.charge = 0.42 * pow; s.prevCrouch = true;
  for (let t = 0; t < 2; t += DT) {
    s.update({ ...none, gest: true, flick: t === 0 ? { k: 1, nollie: false } : null }, DT); if (s.state !== 'air') { if (t > 0.1) break; continue; }
    const c = s.y < -0.3 ? levels.ceil(s.x, s.z, s.y) : Infinity, d = s.y + TUNE.tuck - c; if (d > deep) { deep = d; where = `${x.toFixed(1)}, ${z.toFixed(1)}, y ${s.y.toFixed(2)}`; }
  }
  return ev.find((q) => q.t === 'bail')?.reason ?? 'czysto';
}
const count = {}, runs = levels.pieces.filter((p) => p.ramp && (p.ramp.n || p.ramp.carry) && !p.sky && p.clear);
for (const p of runs) {
  const { lo, hi, y1 } = p.ramp, down = p.y < y1, [a, b] = down ? [hi, lo] : [lo, hi], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, top = Math.max(p.y, y1), x = a[0] - ux * 0.6, z = a[1] - uz * 0.6, got = [];
  if (Math.abs(W.floor(x, z, top) - top) > 0.1) continue;
  for (const v of [3, 5, 7, 9]) for (const pow of [0.4, 1]) { const r = jump(x, top, z, Math.atan2(-ux, -uz), v, pow); got.push(r); count[r] = (count[r] ?? 0) + 1; }
  if (process.argv.includes('-v')) console.log('    ', p.id, `${(top - Math.min(p.y, y1)).toFixed(1)} m`, got.join(', '));
}
const flat = { slabe: 0, mocne: 0, n: 0 };
for (const p of levels.pieces.filter((q) => !q.ramp && !q.sky && !q.lift && Number.isFinite(q.top) && q.top - q.y > 2.3)) {
  const x = (p.box[0] + p.box[2]) / 2, z = (p.box[1] + p.box[3]) / 2; if (levels.piece(x, p.y + 0.1, z) !== p || W.hits(x, z, p.y, 1, 1.7, 0, 0.1)) continue;
  flat.n++; if (jump(x, p.y, z, 0, 0.6, 0.4) === 'Sufit') flat.slabe++; if (jump(x, p.y, z, 0, 0.6, 1) === 'Sufit') flat.mocne++;
}
say(deep < 0.01, `głowa nie wchodzi w strop (najgłębiej ${deep.toFixed(3)} m ${where})`);
say((count.Sufit ?? 0) > 5, `skok nad krytymi schodami może skończyć się na stropie: ${JSON.stringify(count)}`);
say(flat.slabe === 0, `lekkie ollie na płaskim nie zawadza o strop (${flat.n} miejsc, lekkie ${flat.slabe}, najmocniejsze ${flat.mocne})`);
console.log(bad ? `Sufity: ${bad} błędów` : 'Sufity: bez błędów'); process.exit(bad ? 1 : 0);
