// Tester odskakiwania przed deską: setki przejazdów przez tłum z różną prędkością. Nikt nie może wylądować na jezdni, torach, w ścianie, za krawędzią peronu ani w innej osobie. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { Traffic } from '../src/traffic/traffic.js';
import { planScenes } from '../src/people/scenes.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
const PLACES = [[230, 70], [330, 205], [60, -240], [-95, 262], [240, -300], [165, -350]], RIDES = +(process.argv[2] ?? 70), DT = 1 / 30, SPEEDS = [2.2, 4, 6, 9.5, 14];
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), W = T.walkers, F = W.fright;
const plan = planScenes(city, w, W.board.stops); W.pack.settle(plan.spots); for (const s of plan.spots) if (s.y > -0.5) W.post(s.x, s.z, 0.55); // jak w render.js
const still = plan.spots.filter((s) => !/^(lotus|lean|hug|lie|guitar|barista)/.test(s.clip)).map((s) => ({ x: s.x, y: s.y, z: s.z, ang: s.ang, v: 0, tall: 1, r: 0.25, live: true, shift: s.seed * 7, dodge: null, home: [s.x, s.z, s.ang], sits: /^sit/.test(s.clip), led: !!s.dog }));
const LAYOUT = +(process.argv[3] ?? 0); let k = 4242 + LAYOUT * 977; /* drugi argument: inny układ ludzi */ const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, n = { rides: 0, leaps: 0, duck: 0, sit: 0, street: 0, wall: 0, body: 0, step: 0, far: 0, slow: 0, jump: 0, lost: 0, nan: 0, near: 0, above: 0, crawl: 0, over: 0, fly: 0, back: 0, late: 0 }, kinds = {}, hits = {}, where = [], by = Object.fromEntries(SPEEDS.map((v) => [v, [0, 0]])); let cost = 0, steps = 0, idle = 0, idleN = 0;
const st = (p) => (p.role ? p.leap : p.dodge), gap = (a, b) => { let dx = a.x - b.x, dz = a.z - b.z; for (const o of [a, b]) if (o.gap) { const s = Math.sin(o.ang), c = Math.cos(o.ang), g = (o.wide ?? o.gap) / 2, q = Math.max(-g, Math.min(g, -dx * s + dz * c)); dx += q * s; dz -= q * c; } return Math.hypot(dx, dz); };
const all = () => [...W.people.filter((p) => p.live && p.trip?.state !== 'inside'), ...still];
// `fly`: 'land' = spada z 1,8 m i ląduje przy osobie, 'over' = leci 3,4 m nad ziemią
function ride(P, v, off, aim, slow, fly) {
  const a = rnd() * 6.283, c = Math.cos(a), s = Math.sin(a), x0 = aim.x - c * v * 1.7 - s * off, z0 = aim.z - s * v * 1.7 + c * off, on = new Map(); let min = 9, stop = 9; const line = (p) => Math.abs((p.z - z0) * c - (p.x - x0) * s);
  for (let i = 0; i < 170; i++) {
    const t = i * DT; if (stop > 8 && fly !== 'over' && t > 0.2 && T.blocked(x0 + c * v * t, z0 + s * v * t, aim.y || 0)) stop = t; /* prawdziwa deska staje na ścianie albo ławce */ const go = Math.min(t, 3.2, stop), me = { x: x0 + c * v * go, z: z0 + s * v * go, y: (aim.y || 0) + (fly === 'over' ? 3.4 : fly === 'land' ? Math.max(0, t < 1.05 ? 1.8 : 1.8 - 4.9 * (t - 1.05) ** 2) : 0), v: t < Math.min(3.2, stop) ? v : 0, board: true }, list = all().filter((p) => Math.abs(p.x - x0) < 60 && Math.abs(p.z - z0) < 60), was = list.map((p) => [p, p.x, p.z, st(p), st(p)?.stage]);
    const q = performance.now(); T.update(DT, me); const spent = performance.now() - q; F.still.length = 0; for (const p of still) if (p.dodge || F.near(p) || (Math.abs(p.x - me.x) < 20 && Math.abs(p.z - me.z) < 20)) F.still.push(p);
    const q2 = performance.now(); for (const p of F.still) F.step(p, 'dodge', DT, 0.27, { home: true, sits: p.sits, led: p.led }); if (F.list.length) { cost += spent + performance.now() - q2; steps++; } else { idle += spent; idleN++; }
    min = Math.min(min, Math.hypot(me.x - aim.x, me.z - aim.z));
    for (const [p, x, z, l0, stage0] of was) {
      const L = st(p); if (!Number.isFinite(p.x + p.z + p.ang)) { n.nan++; continue; } if ((L || l0) && Math.hypot(p.x - x, p.z - z) > 0.30) { n.jump++; where.push(`skok ${p.x.toFixed(1)},${p.z.toFixed(1)}`); }
      if (L && L !== l0 && !L.back) { if (fly === 'over') n.over++; else if (fly) n.fly++; if (slow) n.slow++; else if (line(p) > 0.27 + (p.gap || 0) / 2 + 1.05 + 0.3 + (p.pace ?? 0) * 1.1) n.far++; on.set(p, [p.x, p.z, all().filter((o) => o !== p && gap(o, p) < 0.45)]); }
      if (!L || L.stage === 'wait' || L.back) continue; if (stage0 === 'wait' || (stage0 === undefined)) { kinds[L.name || 'stoi'] = (kinds[L.name || 'stoi'] || 0) + 1; if (L.d) { n.leaps++; by[v] && by[v][0]++; } else { L.sits ? n.sit++ : n.duck++; } }
      if (L.stage === 'after' && stage0 === 'go' && L.d) { // wylądował
        const o = on.get(p) ?? [L.x0, L.z0, []], at = `${p.x.toFixed(1)},${p.z.toFixed(1)} ${L.name}`, h = p.gap ? p.wide / 2 : 0, sx = -Math.sin(p.ang) * h, sz = Math.cos(p.ang) * h, y = p.y || 0; for (const e of h ? [-1, 1] : [0]) { const X = p.x + sx * e, Z = p.z + sz * e; if (!p.edge?.low && y > -1 && W.wet(X, Z, 0.05) && !W.wet(o[0], o[1], 0.05)) { n.street++; where.push('jezdnia ' + at); } if (T.blocked(X, Z, y) && !T.blocked(o[0], o[1], y)) { n.wall++; where.push('ściana ' + at); } if (Math.abs(F.floor(p, X, Z) - F.floor(p, L.x0, L.z0)) > 0.08) { n.step++; where.push('uskok ' + at); } }
        for (const b of all()) if (b !== p && Math.abs((b.y || 0) - y) < 1 && gap(b, p) < 0.34 && !o[2].includes(b)) { n.body++; where.push(`osoba ${at} ${gap(b, p).toFixed(2)}`); }
      }
    }
    for (const p of list) if (t < Math.min(3.2, stop) && Math.abs(p.x - me.x) < 2 && Math.abs(p.z - me.z) < 2) { const d = gap(p, me); if (d < 0.3 && !p.near) { if (fly === 'over') n.above++; else if (slow) n.crawl++; else n.near++; if (!fly || fly === 'land') { const y0 = fly === 'land' && me.y - (p.y || 0) > 1; if (y0) n.near--; } const q = st(p); if (!slow && fly !== 'over') hits[q ? q.stage + ' ' + (q.name || q.kind) : p.free ? 'w drzwiach' : p.scared > F.t ? 'po odskoku' : 'bez reakcji'] = (hits[q ? q.stage + ' ' + (q.name || q.kind) : p.free ? 'w drzwiach' : p.scared > F.t ? 'po odskoku' : 'bez reakcji'] || 0) + 1; p.near = 1; if (by[v] && !slow && fly !== 'over') by[v][1]++; } if (d > 1.5) p.near = 0; }
  }
  n.rides++; for (const p of still) if (!p.dodge && Math.hypot(p.x - p.home[0], p.z - p.home[1]) > 0.02) n.lost++; else if (p.dodge) n.late++;
}
for (const [x, z] of PLACES) {
  for (let i = 0; i < 240 + LAYOUT * 97; i++) T.update(1 / 30, { x, z, y: 0, v: 0 });
  for (let i = 0; i < RIDES; i++) { const l = all().filter((p) => Math.hypot(p.x - x, p.z - z) < 40 && (p.y || 0) > -1), p = l[Math.floor(rnd() * l.length)]; if (!p) break; if (i % 10 === 9) ride([x, z], 1.5, (rnd() - 0.5) * 2, p, true); else if (i % 10 === 4) ride([x, z], 6, (rnd() - 0.5) * 0.8, p, false, 'land'); else if (i % 20 === 7) ride([x, z], 6, 0, p, false, 'over'); else ride([x, z], SPEEDS[Math.floor(rnd() * SPEEDS.length)], (rnd() - 0.5) * 1.3, p, false); }
}
console.log(`przejazdy ${n.rides}, odskoki ${n.leaps}, skulenia ${n.duck}, siedzący ${n.sit} | ${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map((e) => e.join(' ')).join(', ')}`);
console.log(`po odskoku: jezdnia i tory ${n.street}, ściana ${n.wall}, uskok ${n.step}, w innej osobie ${n.body}, skoki obrazu ${n.jump}, NaN ${n.nan} | przy powolnej jeździe ${n.slow}, za daleko od toru ${n.far} | przed lądującą deską ${n.fly}, pod przelatującą wysoko ${n.over} | nie wrócili ${n.lost} (jeszcze wraca ${n.late})`);
console.log(`przejechani (bliżej niż 30 cm): ${n.near} na ${n.rides} przejazdów (osobno: przelot nad głową ${n.above}, powolna jazda 1,5 m/s ${n.crawl}) ${JSON.stringify(hits)}; według prędkości [odskoki, przejechani]: ${Object.entries(by).map(([v, a]) => `${v} m/s ${a.join('/')}`).join(', ')}`); console.log(`krok symulacji: ${(cost / Math.max(1, steps)).toFixed(3)} ms z deską w ruchu, ${(idle / Math.max(1, idleN)).toFixed(3)} ms bez`); if (where.length) console.log(where.slice(0, 14).join(' | '));
const bad = ['street', 'wall', 'step', 'body', 'jump', 'nan', 'slow', 'far', 'over', 'lost'].filter((q) => n[q]); if (n.leaps < n.rides * 0.5) bad.push('za mało odskoków'); if (!n.fly) bad.push('nikt nie ucieka przed lądującą deską'); console.log(bad.length ? `BŁĄD odskoki: ${bad.join(', ')}` : 'OK   odskoki'); process.exit(bad.length ? 1 : 0);
