// Pochylnia przy Teatrze Dramatycznym: da się po niej wjechać i zeskoczyć, poręcz jest w krawędziach i da się na niej ślizgać, a rozbieg i lądowanie są wolne.
// node scripts/palac-teatr-test.mjs
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Ground } from '../src/people/podloze.js';
import { Places } from '../src/audio-places.js';
import { cityEdges } from '../src/skate/edges.js';
import { Skater, LEVELS } from '../src/skate/skater.js';
import { TEATR, toWorld, toLocal, rampY } from '../src/landmarks/palac-teatr.js';
import { palacTeatr } from '../src/landmarks/decor/palac-teatr.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), G = Ground.of(city), P = new Places(city), edges = cityEdges(city, W), DT = 1 / 60, { L, h, rail, steps, side } = TEATR;
let zle = 0; const ok = (n, good, info = '') => { console.log(`${good ? 'OK  ' : 'BŁĄD'} ${n}${info ? `: ${info}` : ''}`); if (!good) zle++; };
const kat = (da, db) => { const [x, z] = toWorld(0, 0), [X, Z] = toWorld(da, db); return Math.atan2(-(X - x), -(Z - z)); };
const jedz = (a, b, da, db, v, sek, f, y = 0) => { const ev = [], [x, z] = toWorld(a, b), s = new Skater(W, edges, (t, d) => ev.push({ t, ...d })); s.help = LEVELS.normalny; s.place(x, z, kat(da, db), y); s.v = v; for (let i = 0; i < sek / DT; i++) if (f(s, ev, ...toLocal(s.x, s.z)) === false) break; return { s, ev, gleba: ev.some((e) => e.t === 'bail') }; };
const PCHA = { fwd: 1, back: 0, side: 0, crouch: 0 }, NIC = { ...PCHA, fwd: 0 };

{ const zajete = {}; for (let a = -6; a <= L + 9; a += 0.25) for (const b of [-1, -0.5, 0, 0.5, 1]) { if ((a < -2.9 || a > 9.9) && Math.abs(b) > 0.6 || a > L && a < L + 0.4) continue; const [x, z] = toWorld(a, b), note = (k) => { (zajete[k] ??= []).push(`${a}/${b}`); }; if (W.hits(x, z, a < 0 || a > L ? 0 : rampY(a), 0.25, 1.75)) note('przeszkoda'); if (G.at(x, z, 0, false)) note('jezdnia'); if (P.at(x, z) === 'trawa') note('trawa'); }
  for (const t of Object.values(city.tiles)) for (let i = 0; i < t.trees.length; i += 2) { const [a, b] = toLocal(t.trees[i] / 100, t.trees[i + 1] / 100); if (a > -6 && a < L + 9 && b > side && b < 2) (zajete.drzewo ??= []).push(`${a}/${b}`); }
  ok('rozbieg i lądowanie wolne', !Object.keys(zajete).length, Object.entries(zajete).map(([k, l]) => `${k} ${l.slice(0, 4).join(' ')} (${l.length})`).join(', ')); }
for (const v of [3, 5, 7]) { let top = 0, lot = 0; const r = jedz(-5, 0, 1, 0, v, 6, (s, ev, a) => { s.update(PCHA, DT); top = Math.max(top, a <= L ? s.y : 0); if (s.state === 'air') lot++; return a < L + 6 && !ev.some((e) => e.t === 'bail'); }), [a] = toLocal(r.s.x, r.s.z); ok(`wjazd i zjazd z czoła, ${v} m/s`, top > h * 0.95 && lot > 5 && a > L + 5 && !r.gleba && r.s.y < 0.02, `na ${top.toFixed(2)} m, w locie ${(lot * DT).toFixed(2)} s, koniec ${a.toFixed(1)} m, ${r.ev.map((e) => e.t + (e.reason ? ` ${e.reason}` : '')).slice(0, 5).join(', ')}`); }
{ let up = false, top = 0; const r = jedz(-5, 0, 1, 0, 5.5, 5, (s, ev, a) => { const pop = !up && a > L - 0.9; if (!up) s.charge = 0.42; s.update({ ...NIC, gest: true, crouch: up || pop ? 0 : 1, ...(pop ? { flick: { k: 1 } } : {}) }, DT); if (pop) up = true; top = Math.max(top, s.y); return a < L + 8 && !ev.some((e) => e.t === 'bail'); }); ok('ollie z końca', up && top > h + 0.4 && !r.gleba && r.ev.some((e) => e.t === 'land' || e.t === 'touch'), `najwyżej ${top.toFixed(2)} m`); }
const E = edges.filter((e) => e.place === 'pochylnia przy teatrze'), len = E.reduce((q, e) => q + Math.hypot(e.bx - e.ax, e.bz - e.az), 0); ok('poręcz w krawędziach do ślizgu', len > (rail.a1 - rail.a0) * 0.9, `${len.toFixed(1)} m`);
{ let n = 0, najdl = 0, dobre = ''; // wskok z pochylni i z ziemi, pod różnymi kątami
  for (const from of [-0.6, 0.2, 1, 1.8]) for (const b of [0.2, 0.5, 0.8]) for (const ang of [6, 10, 15, 22]) for (const v of [4.5, 5.5, 6.5]) { let up = false, g = 0, spadl = false; const t = Math.tan((ang * Math.PI) / 180), r = jedz(from - 2.4, b - 2.4 * t, 1, t, v, 3, (s, ev, a) => { const pop = !up && a > from; if (!up) s.charge = 0.42; s.bal = s.balV = 0; s.update({ ...NIC, gest: true, crouch: up || pop ? 0 : 1, ...(pop ? { flick: { k: 1 } } : {}) }, DT); if (pop) up = true; if (s.state === 'grind' && E.includes(s.grind.e)) g += DT; spadl ||= ev.some((e) => e.t === 'bail'); return !spadl; }); if (g > 0.25 && !spadl) { n++; if (g > najdl) { najdl = g; dobre = `start a=${from}, b=${b}, kąt ${ang}°, ${v} m/s`; } } }
  ok('ślizg po poręczy', n > 5, `${n} udanych z 144, najdłuższy ${najdl.toFixed(2)} s (${dobre})`); }
{ let zlych = 0; for (let i = 0; i < steps; i++) { const y = (h * (i + 1)) / steps, [x, z] = toWorld((L * (i + 0.5)) / steps, (side - TEATR.W) / 2); if (Math.abs(W.floor(x, z, y) - y) > 1e-6 || W.stairs(x, z, y) !== i < steps - 1) zlych++; } ok('stopnie ze znacznikiem', !zlych); }
{ const [m, l] = palacTeatr({ propMaterial: new THREE.MeshBasicMaterial(), lampMaterial: new THREE.MeshBasicMaterial() }); for (const q of [m, l]) { const { position: p, normal: n, color: c } = q.geometry.attributes, I = q.geometry.index.array; let bad = 0, odwrocone = 0; for (const t of [p, n, c]) for (const v of t.array) if (!Number.isFinite(v)) bad++; let min = 1; for (let i = 0; i < p.count; i++) min = Math.min(min, p.getY(i)); const V = (a, i) => new THREE.Vector3().fromBufferAttribute(a, i); for (let i = 0; i < I.length; i += 3) { const [a, b, d] = [I[i], I[i + 1], I[i + 2]], N = V(p, b).sub(V(p, a)).cross(V(p, d).sub(V(p, a))); if (N.length() > 1e-7 && N.dot(V(n, a).add(V(n, b)).add(V(n, d))) < 0) odwrocone++; } ok(`${q.name}: rysunek`, !bad && !odwrocone && min > -0.007, `${I.length / 3} trójkątów, odwróconych ${odwrocone}, najniżej ${min.toFixed(3)} m`); } }
process.exit(zle ? 1 : 0);
