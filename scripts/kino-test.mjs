// Kino letnie „Odlot” o złotej godzinie: dojścia widzów nie wchodzą w przeszkody, nikt nie przeciska się obok siedzących, a widownia zapełnia się stopniowo. node scripts/kino-test.mjs
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { KINO, WIDZOWIE, WEJSCIA, dojscie } from '../src/landmarks/kino-odlot.js';

const w = CollisionWorld.fromCity(applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))))), zle = new Map(); let dlug = 0, ile = 0;
const ida = WIDZOWIE.filter((q) => q.kiedy >= 0 && q.kiedy < Infinity), odRazu = WIDZOWIE.filter((q) => q.kiedy < 0), siedza = [...odRazu];
for (const q of [...ida].sort((a, b) => a.kiedy - b.kiedy)) {
  for (let nr = 0; nr < WEJSCIA.length; nr++) {
    const P = dojscie(q.l, nr); for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), wRzedzie = i >= P.length - 1 || q.l.s === 2; dlug += d; ile += i === 1;
      for (let s = 0; s <= d; s += 0.15) {
        const u = a[0] + ((b[0] - a[0]) * s) / d, v = a[1] + ((b[1] - a[1]) * s) / d, [x, z] = KINO.w(u, v);
        if (w.hits(x, z, 0, wRzedzie ? 0.02 : 0.22, 1.7)) { const k = `${i === P.length - 1 ? 'rząd' : 'dojście'} ${Math.round(u)} ${Math.round(v)}`; zle.set(k, (zle.get(k) ?? 0) + 1); }
        if (wRzedzie) for (const o of siedza) if (o.l.s === q.l.s && o.l.r === q.l.r && o.l.k === q.l.k && Math.hypot(o.l.u - 0.4 - u, o.l.v - v) < 0.35) { const k = `przez siedzącego ${o.nr}`; zle.set(k, (zle.get(k) ?? 0) + 1); }
      }
    }
  }
  siedza.push(q);
}
const kiedy = ida.map((q) => q.kiedy), ok = !zle.size && odRazu.length > 15 && ida.length > 50 && siedza.length < WIDZOWIE.length * 0.7;
console.log(`${ok ? 'OK  ' : 'BŁĄD'} kino: od razu siedzi ${odRazu.length}, dochodzi ${ida.length} przez ${Math.round(Math.max(...kiedy) / 60)} min, na noc ${WIDZOWIE.length}; dojście średnio ${(dlug / ile).toFixed(0)} m${zle.size ? `; przeszkody: ${[...zle].slice(0, 14).map((q) => q.join(' × ')).join(', ')}` : ''}`); process.exit(ok ? 0 : 1);
