// Tester ludzi w przejściach pod Rondem i pod Marszałkowską: czy każda trasa jest wolna od ścian, słupów i lokali, a stojący nikomu nie stoją na drodze. node scripts/przejscie-test.mjs
import fs from 'node:fs';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { underground } from '../src/underground/plan.js';
import { PLACES, route, shifted } from '../src/underground/przejscie-trasy.js';

let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'BŁĄD', m); if (!c) bad++; }, f = (v) => v.toFixed(1);
const city = applyLandmarks(JSON.parse(fs.readFileSync(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), { levels } = underground();
for (const P of PLACES) {
  const wrong = new Map(), crowd = new Map(); let n = 0, longest = 0;
  for (const A of P.ends) for (const B of P.ends) if (A !== B) {
    const names = route(P, A.to, B.to); if (!names) { ok(false, `${P.id}: brak drogi ${A.id} → ${B.id}`); continue; } n++;
    for (const o of [0.35, 1.05]) {
      const L = shifted(P.N, names, o); let y = A.y, len = 0;
      for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(d / 0.12)); len += d;
        for (let j = 1; j <= k; j++) { const x = a[0] + ((b[0] - a[0]) * j) / k, z = a[1] + ((b[1] - a[1]) * j) / k, g = levels.floor(x, z, y + 0.45); if (Number.isFinite(g) && g > y - 1.2) y = g;
          if (W.hits(x, z, y + 0.35, 0.22, 1.3)) wrong.set(`${names[i - 1]}→${names[i]} o=${o}`, `${f(x)}, ${f(z)}, y ${f(y)}`);
          for (const s of P.stand) if (Math.abs(y - P.y) < 0.5 && Math.hypot(s.x - x, s.z - z) < 0.5) crowd.set(`${names[i - 1]}→${names[i]} o=${o}`, `${s.clip} ${s.x}, ${s.z}`); } }
      longest = Math.max(longest, len); if (Math.abs(y - B.y) > 0.3) wrong.set(`${A.id}→${B.id} o=${o}`, `kończy na y ${f(y)} zamiast ${B.y}`);
    }
  }
  ok(!wrong.size, `${P.id}: ${n} tras wolnych od ścian, najdłuższa ${longest.toFixed(0)} m`); for (const [k, v] of [...wrong].slice(0, 14)) console.log('       ', k, 'zderzenie w', v);
  ok(!crowd.size, `${P.id}: stojący nie zagradzają drogi`); for (const [k, v] of [...crowd].slice(0, 8)) console.log('       ', k, v);
  const stuck = P.stand.filter((s) => W.hits(s.x, s.z, P.y + 0.35, 0.18, 1.3) || Math.abs(levels.floor(s.x, s.z, P.y + 0.4) - P.y) > 0.05); ok(!stuck.length, `${P.id}: ${P.stand.length} stojących ma wolne miejsce${stuck.map((s) => ` [${s.clip} ${s.x}, ${s.z}]`).join('')}`);
  const far = P.stand.filter((s) => s.clip === 'window' && !W.hits(s.x + Math.cos(s.ang) * 1.3, s.z + Math.sin(s.ang) * 1.3, P.y + 0.35, 0.3, 1.3)); ok(!far.length, `${P.id}: oglądający stoją przed witryną${far.map((s) => ` [${s.x}, ${s.z}]`).join('')}`);
}
process.exit(bad ? 1 : 0);
