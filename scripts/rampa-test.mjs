// Quarter Zagrody na udawanym padzie i niedokładnym graczu: powietrza, obroty, chwyty, flipy i ślizgi po rurce.
// `node scripts/rampa-test.mjs <inne src>` mierzy inną wersję fizyki (np. sprzed zmiany), bez progów.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const old = process.argv[2], root = pathToFileURL(resolve(old ?? 'src') + '/'), get = (f) => import(new URL(f, root));
const { Skater, LEVELS } = await get('skate/skater.js'), { SkateInput } = await get('skate/input.js'), { Pad, B } = await get('player/gamepad.js'), { shapePoints } = await get('skate/gestures.js'), { CollisionWorld } = await get('player/collision.js'), { zagrodaSolids, zagrodaEdges, toWorld, toLocal, FRAME, RAMPS } = await get('skate/zagroda.js');
const DT = 1 / 60, D = Math.PI / 180, Q = RAMPS[0], A = FRAME.angle * D, EAST = Math.atan2(-Math.cos(A), -Math.sin(A)), none = new Set();
const world = new CollisionWorld({ minX: -500, maxX: 500, minZ: -500, maxZ: 500 }); zagrodaSolids().forEach((s) => world.add(s));
let failed = 0; const ok = (name, good, info = '') => { if (!good) failed++; console.log(`${good ? 'OK  ' : old ? '--  ' : 'BŁĄD'} ${name}${info ? ': ' + info : ''}`); };
const lin = (P, t) => { if (t <= P[0][0]) return [P[0][1], P[0][2]]; for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { const a = P[i - 1], b = P[i], k = (t - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } return [0, 0]; };
// Gest od chwili wybicia: przysiad wcześniej, `t` = sekundy od ruszenia gałki.
const gest = (id, speed) => { const q = shapePoints(id, 1), P = [[0, ...q[0]]]; let t = 0; for (let i = 1; i < q.length; i++) { t += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) / speed; P.push([t, ...q[i]]); } P.push([t + 0.06, ...q.at(-1)], [t + 0.14, 0, 0]); return (k) => lin(P, k); };

// kat: odchylenie najazdu od prostej pod górę; flick: u, przy którym gracz rusza gałką (null = bez wybicia)
export function jazda({ level = 'normalny', v = 6, u = -16, w = -4.8, kat = 0, flick = null, id = 'ollie', speed = 18, goofy = false, time = 8, plan = () => {}, kazda = null }) {
  const g = { id: 'udawany', connected: true, mapping: 'standard', index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }, pad = new Pad(() => [g]), inp = new SkateInput(), ev = [], [x, z] = toWorld(u, w);
  const s = new Skater(world, zagrodaEdges(), (type, d) => ev.push({ type, y: s.y, ...d })); s.help = LEVELS[level]; s.goofy = goofy; s.place(x, z, EAST + kat * D); s.v = v; const move = gest(id, speed); let t0 = null, top = 0, jerk = 0, was = null, at = '';
  for (let t = 0; t < time; t += DT) {
    g.axes.fill(0); g.buttons.forEach((b) => { b.value = 0; }); const [U, V] = toLocal(s.x, s.z), p = { rs: (a, b) => { g.axes[2] = a; g.axes[3] = -b; }, ls: (a, b = 0) => { g.axes[0] = a; g.axes[1] = -b; }, down: (...i) => i.forEach((q) => { g.buttons[q].value = 1; }) };
    if (flick !== null) { if (t0 === null && U >= flick) t0 = t; if (t0 !== null) p.rs(...move(t - t0)); else if (U > flick - 3.2) p.rs(...shapePoints(id, 1)[0]); }
    plan(s, t, p, U, V); s.update(inp.frame(DT, { keys: none, mouse: [0, 0], pad: pad.poll(), s }), DT); kazda?.(s, t);
    if (was && s.state !== 'bail' && s.state !== 'off') { const j = Math.hypot(s.x - was[0], s.y - was[1], s.z - was[2]); if (j > jerk) { jerk = j; at = `${s.state} ${t.toFixed(2)} v ${s.v.toFixed(1)} vy ${s.vy.toFixed(1)} y ${s.y.toFixed(2)}`; } } was = [s.x, s.y, s.z]; top = Math.max(top, s.y);
    if (ev.some((e) => e.type === 'land' && e.points) || ev.some((e) => e.type === 'bail')) break;
  }
  const land = ev.find((e) => e.type === 'land' && e.points), bail = ev.find((e) => e.type === 'bail'); return { s, ev, top, jerk, at, land, bail, end: toLocal(s.x, s.z), ids: land?.ids ?? [], grind: ev.find((e) => e.type === 'grind') };
}
const N = 200, seria = (o) => { const out = []; for (let k = 0; k < N; k++) { let q = (k + 7) * 7919; const rnd = (a = 0, b = 1) => { q = (q * 48271) % 2147483647; return a + (b - a) * (q / 2147483647); }; rnd(); rnd(); out.push(jazda(o(rnd))); } return out; };
const ile = (l, f) => (l.filter(f).length / l.length) * 100, dlaczego = (l) => { const m = {}; for (const r of l) { const k = r.bail?.reason ?? (r.grind ? 'ślizg' : r.ids.includes('air') ? (r.end[0] > Q.lip ? 'na podest' : 'powrót') : r.land ? 'inny trik' : 'nic'); m[k] = (m[k] ?? 0) + 1; } return Object.entries(m).map(([k, n]) => `${k} ${n}`).join(', '); };
const wraca = (r) => !r.bail && !r.grind && r.ids.includes('air') && r.end[0] < Q.lip, wys = (l) => { const h = l.filter((r) => r.ids.includes('air')).map((r) => r.top - Q.top).sort((a, b) => a - b); return h.length ? `, nad rurką ${h[h.length >> 1].toFixed(2)} m` : ''; };
const proba = (name, l, f, min) => ok(name, ile(l, f) >= min, `${ile(l, f).toFixed(0)}% (${dlaczego(l)})${wys(l)}`);
const obrot = (cel, los) => (s, p) => { if (s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) * 0.12 < cel) p.ls(los, 0); };
const balans = (s, p) => { if (s.state === 'grind') { const e = s.bal + s.balV * 0.35; p.ls(e > 0.02 ? -1 : e < -0.02 ? 1 : 0); return true; } };
const start = (r, o = {}) => ({ v: r(5.6, 8), kat: r(-18, 18), w: r(-6.6, -3.2), speed: r(12, 26), ...o });

proba('wybicie gałką gdziekolwiek na łuku', seria((r) => start(r, { flick: r(-10.7, -9.2) })), wraca, 95);
proba('to samo z lewą gałką trzymaną w górę od rozbiegu', seria((r) => start(r, { flick: r(-10.7, -9.2), plan: (s, t, p) => p.ls(0, 0.9) })), wraca, 95);
proba('bez wybicia, samym rozpędem', seria((r) => start(r)), wraca, 95);
proba('180 z niedokładnym obrotem', seria((r) => { const c = (180 + r(-35, 35)) * D, k = r() < 0.5 ? -1 : 1; return start(r, { v: r(6, 8), flick: r(-10.4, -9.3), plan: (s, t, p) => obrot(c, k)(s, p) }); }), (r) => wraca(r) && r.ids.some((i) => /180/.test(i)), 90);
proba('chwyt trzymany aż do lądowania', seria((r) => start(r, { flick: r(-10.4, -9.3), plan: (s, t, p) => { if (s.state === 'air' && s.airT > 0.15) p.down(B.RT); } })), (r) => wraca(r) && r.ids.includes('grab'), 90);
proba('kickflip nad rurką', seria((r) => start(r, { v: r(6, 8), id: 'kick', flick: r(-10.4, -9.3) })), (r) => wraca(r) && r.ids.includes('kick'), 90);
proba('gałka w górę wciśnięta dopiero na łuku przenosi na podest', seria((r) => { return start(r, { v: r(6.4, 8), kat: r(-8, 8), plan: (s, t, p) => { if (s.y > 0.25) p.ls(0, 0.9); } }); }), (r) => !r.bail && r.end[0] > Q.lip, 90);
const skos = (r, a = 38, b = 58) => { const k = r() < 0.5 ? -1 : 1; return { v: r(6, 8), kat: k * r(a, b), u: -11.8, w: k > 0 ? r(-3, -2) : r(-7.7, -6.7) }; };
const S5 = (r) => !r.bail && r.ids.includes('5050');
proba('50-50 z najazdu skosem, bez wybicia', seria((r) => ({ ...skos(r), plan: (s, t, p) => balans(s, p) })), S5, 90);
proba('50-50 z najazdu skosem, z wybiciem', seria((r) => ({ ...skos(r), flick: r(-10.4, -9.3), plan: (s, t, p) => balans(s, p) })), S5, 90);
proba('50-50 z lotu na wprost po ćwierć obrotu', seria((r) => { const k = r() < 0.5 ? -1 : 1, c = (90 + r(-18, 18)) * D; return start(r, { flick: r(-10.4, -9.3), plan: (s, t, p) => { if (!balans(s, p)) obrot(c, k)(s, p); } }); }), S5, 85);
for (const [n, id, y] of [['5-0', '50', -0.4], ['nosegrind', 'nosegrind', 0.4]]) proba(`${n} po rurce`, seria((r) => ({ ...skos(r), plan: (s, t, p) => { if (balans(s, p) && s.grind.time > 0.15 && s.grind.time < 0.6) p.rs(0, y); } })), (r) => !r.bail && r.ids.includes(id), 85);
proba('boardslide po rurce', seria((r) => ({ ...skos(r), v: r(6.8, 8), plan: (s, t, p) => { if (balans(s, p) && s.grind.time > 0.15 && s.grind.time < 0.5) p.rs(1, 0); } })), (r) => !r.bail && r.ids.some((i) => /boardslide|lipslide/.test(i)), 85);
if (!old) {
  const l = seria((r) => ({ ...skos(r), plan: (s, t, p) => balans(s, p) })); ok('ślizg po rurce kończy się na rampie albo podeście, a nie w trawie', l.every((r) => r.bail?.reason !== 'Trawa'));   ok('deska nigdzie nie przeskakuje', Math.max(...l.map((r) => r.jerk)) < 0.24, `najwięcej ${(Math.max(...l.map((r) => r.jerk)) * 100).toFixed(0)} cm na klatkę, ${l.reduce((a, b) => (b.jerk > a.jerk ? b : a)).at}`);
  { let q = 0; for (const goofy of [false, true]) for (const level of Object.keys(LEVELS)) for (const v of [6.2, 7.4]) for (const k of [-1, 1]) { const r = jazda({ goofy, level, v, kat: k * 48, u: -11.8, w: k > 0 ? -2.8 : -6.9, plan: (s, t, p) => balans(s, p) }); if (!S5(r)) { q++; console.log('    ', goofy, level, v, k, dlaczego([r])); } } ok('50-50 na każdym poziomie, regular i goofy', !q, `${q} nieudanych z 24`); }
}
if (failed && !old) { console.log(`\nBłędów: ${failed}`); process.exit(1); } else if (!old) console.log('\nWszystko w porządku.');
