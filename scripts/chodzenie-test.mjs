// Tester chodzenia: czy piesi nie wchodzą w siebie, w stojących i w słupki, nie klinują się i nie kręcą w miejscu. Bez przeglądarki.
// node scripts/chodzenie-test.mjs uruchamia wszystkie miejsca naraz; numer miejsca jako argument liczy jedno, `--src katalog` mierzy inną wersję, `--gdzie` wypisuje przypadki.
import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = process.argv.indexOf('--src'), ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : HERE, WHERE = process.argv.includes('--gdzie');
const PLACES = [[330, 205, 'Patelnia'], [-95, 290, 'Dworzec'], [165, -350, 'Świętokrzyska'], [425, -10, 'Pasaż Wiecha'], [240, 60, 'plac Defilad'], [60, -240, 'Pałac od północy'], [-480, -170, 'zachód'], [330, -20, 'Marszałkowska']], SEC = 75, DT = 1 / 30, one = /^\d+$/.test(process.argv[2] ?? '') ? +process.argv[2] : -1;
// Granice na 100 osobominut; poniżej nich miasto wygląda naturalnie.
const MAX = { wSobie: 1.2, wStojacym: 0.6, wSlupku: 0.6, klin: 0.9, kreci: 0.5 }, NAME = { wSobie: 'w sobie', wStojacym: 'w stojącym', wSlupku: 'w słupku', klin: 'zaklinowani', kreci: 'kręcą się', nawroty: 'zawracają z zatoru' };
if (one < 0) {
  const sum = { czas: 0 }, queue = PLACES.map((_, i) => i), work = async () => { while (queue.length) { const i = queue.shift(); await new Promise((done) => { let s = ''; const p = spawn(process.execPath, [fileURLToPath(import.meta.url), String(i), ...process.argv.slice(2)], { stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => { s += d; }); p.on('close', () => { for (const l of s.trim().split('\n')) if (l.startsWith('część ')) for (const [k, v] of Object.entries(JSON.parse(l.slice(6)))) sum[k] = (sum[k] ?? 0) + v; else console.log(l); done(); }); }); } };
  await Promise.all([0, 1, 2, 3].map(work)); const per = (k) => (100 * sum[k]) / (sum.czas / 60); console.log(`razem ${(sum.czas / 60).toFixed(0)} osobominut; na 100 osobominut: ${Object.keys(NAME).map((k) => `${NAME[k]} ${per(k).toFixed(2)}`).join(', ')}; krok ${(sum.ms / PLACES.length).toFixed(2)} ms`);
  const bad = Object.keys(MAX).filter((k) => !(per(k) <= MAX[k])); console.log(bad.length ? `BŁĄD chodzenie: ${bad.map((k) => `${NAME[k]} ${per(k).toFixed(2)} > ${MAX[k]}`).join(', ')}` : 'OK   chodzenie'); process.exit(bad.length ? 1 : 0);
}
const I = (p) => import(pathToFileURL(path.join(ROOT, 'src', p)).href), [{ Traffic }, { planScenes }, { CollisionWorld }, { applyLandmarks }] = await Promise.all(['traffic/traffic.js', 'people/scenes.js', 'player/collision.js', 'landmarks/registry.js'].map(I));
const city = applyLandmarks(JSON.parse(await readFile(path.join(ROOT, 'public/data/city.json')))), w = CollisionWorld.fromCity(city), T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), W = T.walkers, F = W.fright;
const plan = planScenes(city, w, W.board.stops); W.pack.settle(plan.spots); for (const s of plan.spots) if (s.y > -0.5) W.post(s.x, s.z, 0.55);
const still = plan.spots.map((s) => ({ x: s.x, y: s.y, z: s.z, ang: s.ang, v: 0, r: 0.25, clip: s.clip })), [X, Z, name] = PLACES[one], n = { czas: 0, wSobie: 0, wStojacym: 0, wSlupku: 0, klin: 0, kreci: 0, nawroty: 0, ms: 0 }, why = {}, where = [], pairs = new Map(), hist = new Map();
const rev = W.reverse; let quiet = true; W.reverse = function (p) { if (!quiet && p.lost === 0 && Math.hypot(p.x - X, p.z - Z) < 60 && p.v < 0.5) n.nawroty++; return rev.call(this, p); };
const say = (k, p, more) => { const co = `${k} ${p.trip ? 'przystanek ' + p.trip.state : p.hold ? 'światła' : p.talks === 2 ? 'rozmowa' : p.mode + (p.goal ? ' ' + p.goal.what : '')} ${p.role}${more ? ' ' + more : ''}`; why[co] = (why[co] ?? 0) + 1; if (where.length < 40) where.push(`${co} ${p.x.toFixed(1)},${p.z.toFixed(1)}`); };
{ const t = performance.now(); while (T.prepare?.(1000)); if (WHERE) console.log(`   siatka chodników ${(performance.now() - t).toFixed(0)} ms`); } // w grze liczy się w tle przez pierwsze sekundy
for (let i = 0; i < 300 + SEC / DT; i++) {
  if (i === 300) quiet = false; const a = i * DT * 0.12, me = { x: X + Math.cos(a) * 6, z: Z + Math.sin(a) * 6, y: 0, v: 0 }, q = performance.now(); T.update(DT, me); if (i >= 300) n.ms += performance.now() - q; if (i < 300) continue;
  const L = W.people.filter((p) => p.live && p.trip?.state !== 'inside' && Math.abs(p.x - X) < 60 && Math.abs(p.z - Z) < 60 && (p.y || 0) > -1); n.czas += L.length * DT; const seen = new Set();
  // W sobie: środki (albo odcinki par) bliżej niż 34 cm przez co najmniej 0,3 s.
  if (i % 3 === 0) for (let j = 0; j < L.length; j++) {
    const p = L[j]; for (let k = j + 1; k < L.length; k++) { const o = L[k]; if (Math.abs(p.x - o.x) > 2 || Math.abs(p.z - o.z) > 2) continue; if (F.apart(p, p.x, p.z, o, o.x, o.z) < 0.34) seen.add(p.id * 1000 + o.id); }
    for (let k = 0; k < still.length; k++) { const o = still[k]; if (Math.abs(p.x - o.x) < 1 && Math.abs(p.z - o.z) < 1 && Math.abs((p.y || 0) - o.y) < 1 && F.apart(p, p.x, p.z, o, o.x, o.z) < 0.34) seen.add(-(p.id * 10000 + k)); }
    if (!p.trip) for (const s of W.posts.get((Math.floor(p.x / 4) + 4096) * 8192 + Math.floor(p.z / 4) + 4096) ?? []) if (s[2] < 0.5 && Math.hypot(p.x - s[0], p.z - s[1]) < s[2] - 0.16) seen.add(`s${p.id}`);
  }
  if (i % 3 === 0) { for (const k of seen) { const c = (pairs.get(k) ?? 0) + 1; pairs.set(k, c); if (c === 3) { if (typeof k === 'string') { n.wSlupku++; say('słupek', W.people[+k.slice(1)]); } else if (k < 0) { n.wStojacym++; say('stojący', W.people[Math.floor(-k / 10000)], still[-k % 10000].clip); } else { n.wSobie++; const o = W.people[k % 1000]; say('w sobie', W.people[Math.floor(k / 1000)], `+ ${o.trip ? 'przystanek' : o.hold ? 'światła' : o.mode} ${o.role}`); } } } for (const k of pairs.keys()) if (!seen.has(k)) pairs.delete(k); }
  // Klin: chce iść, a przez 3 s nie ruszył się dalej niż 40 cm. Kręci się: w 6 s przeszedł ponad 3 m, a jest nie dalej niż metr od miejsca, z którego wyszedł.
  if (i % 6 === 0) for (const p of L) {
    let h = hist.get(p); if (!h) hist.set(p, (h = { l: [], stop: false, spin: false })); const idzie = p.mode === 'walk' && !p.hold && p.talks !== 2 && !p.leap && !p.wst && !p.trip && p.heel > 0.3 && !p.znaj; if (!idzie) { h.l.length = 0; h.stop = false; continue; } const last = h.l.at(-1); if (last && Math.hypot(p.x - last[0], p.z - last[1]) > 3) h.l.length = 0;
    h.l.push([p.x, p.z, last && h.l.length ? last[2] + Math.hypot(p.x - last[0], p.z - last[1]) : 0]); if (h.l.length > 31) h.l.shift(); const b = h.l.at(-16), c = h.l[0];
    if (b && h.l.length > 15) { let d = 0; for (const q of h.l.slice(-16)) d = Math.max(d, Math.hypot(p.x - q[0], p.z - q[1])); if (d < 0.4 && !h.stop) { h.stop = true; n.klin++; say('klin', p, `obok ${W.close(p.x, p.z).filter((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < 1.2).length}`); } else if (d > 0.8) h.stop = false; }
    if (h.l.length > 30) { const s = h.l.at(-1)[2] - c[2]; if (s > 3 && Math.hypot(p.x - c[0], p.z - c[1]) < 1) { if (!h.spin) { h.spin = true; n.kreci++; say('kręci', p); } } else h.spin = false; }
  }
}
n.ms /= SEC / DT; const m = n.czas / 60; console.log(`${name}: ${m.toFixed(0)} osobominut, ${Object.keys(NAME).map((k) => `${NAME[k]} ${n[k]}`).join(', ')}`); if (WHERE) { console.log('   ' + Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 14).map((e) => e.reverse().join('× ')).join('; ')); console.log('   ' + where.slice(0, 10).join(' | ')); }
console.log(`część ${JSON.stringify(n)}`);
