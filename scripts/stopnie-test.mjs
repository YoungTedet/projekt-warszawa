// Ślizgi po stopniach: przy każdych schodach miasta gracz wyskakuje z równego (z dołu, z podestu, z ulicy) wzdłuż stopnia i ma go złapać,
// a po chwili zeskoczyć na równe. Skoki na wprost, czyli przez całe schody, nie mogą kończyć się w ślizgu.
// node scripts/stopnie-test.mjs [fragment nazwy] wypisuje każdy stopień osobno
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { cityEdges } from '../src/skate/edges.js';
import { Kerbs } from '../src/skate/kerbs.js';
import { Skater, LEVELS } from '../src/skate/skater.js';

const only = process.argv[2], DT = 1 / 60, DEG = Math.PI / 180, city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), kerbs = new Kerbs(city.tiles), E = cityEdges(city, W, kerbs), S = E.filter((e) => e.step && (!only || e.step.includes(only)));
const events = [], s = Object.assign(new Skater(W, E, (t, d) => events.push({ t, ...d })), { kerbs }); s.help = LEVELS.normalny; let bad = 0; const ok = (n, c, more = '') => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BŁĄD'} ${n}${more ? ` | ${more}` : ''}`); };
const flat = (x, z, y) => { const f = W.floor(x, z, y, 0.3); return Number.isFinite(f) && (f > -0.4 || W.under.at(x, z).some((p) => Math.abs(p.floorAt(x, z) - f) < 0.05)) && !W.stairs(x, z, f) && !W.slope(x, z, f) && !W.hits(x, z, f, 0.3, 1.75, 0, 0.09) ? f : null; };

// Skok z równego na stopień: k = strona (1 = niższa), ang = kąt do krawędzi, part = w którym miejscu krawędzi ma trafić.
function start(e, k, sgn, ang, v, part) {
  const L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = ((e.bx - e.ax) / L) * sgn, uz = ((e.bz - e.az) / L) * sgn, vy = 4.1; let nx = uz, nz = -ux; const m = [e.ax + (e.bx - e.ax) * 0.5, e.az + (e.bz - e.az) * 0.5];
  if ((W.floor(m[0] + nx * 0.15, m[1] + nz * 0.15, e.y, 0.05) < e.y - 0.05 ? 1 : -1) !== k) { nx = -nx; nz = -nz; } const c = Math.cos(ang * DEG), q = Math.sin(ang * DEG), t0 = (sgn > 0 ? part : 1 - part) * L * 1, X = e.ax + ((e.bx - e.ax) / L) * t0, Z = e.az + ((e.bz - e.az) / L) * t0; let y = e.y - (k > 0 ? 0.3 : 0), x, z;
  for (let i = 0; i < 4; i++) { const d = vy * vy - 2 * 9.4 * (e.y - y); if (d < 0) return null; const T = (vy + Math.sqrt(d)) / 9.4; x = X - (ux * c - nx * q) * v * T; z = Z - (uz * c - nz * q) * v * T; const f = flat(x, z, y); if (f === null) return null; if (Math.abs(f - y) < 0.01) { if (f - e.y > 0.9) return null; /* za głęboko, żeby ktoś tak skakał */ for (let t = 0; t < T - 0.02; t += 0.06) if (W.hits(x + (ux * c - nx * q) * v * t, z + (uz * c - nz * q) * v * t, y + vy * t - 4.7 * t * t, 0.32, 1.75, 0, 0.09)) return null; /* ściana, słup albo poręcz na drodze */ return { x, z, y: f, dir: Math.atan2(-(ux * c - nx * q), -(uz * c - nz * q)) }; } y = f; }
  return null;
}
const hold = () => { const b = s.bal + s.balV * 0.35; return b > 0.02 ? -1 : b < -0.02 ? 1 : 0; };
function ride(p, v, out) {
  s.reset?.(); events.length = 0; s.place(p.x, p.z, p.dir, p.y); s.v = v; s.charging = true; s.charge = 0.42; s.prevCrouch = true; let grind = null, at = 0;
  for (let t = 0; t < 4; t += DT) {
    const g = s.state === 'grind'; if (g && !grind) { grind = s.grind.e; at = t; } const go = g && t - at > out; if (go) { s.charging = true; s.charge = 0.42; }
    s.update({ fwd: 0, back: 0, side: g ? hold() : 0, crouch: 0, gest: true, flick: t === 0 || go ? { k: 1, nollie: false } : null }, DT);
    if (events.some((q) => q.t === 'bail')) return { grind, bail: events.find((q) => q.t === 'bail').reason }; if (grind && s.state === 'roll') return { grind, bail: null }; if (!grind && s.state === 'roll' && t > 0.3) return { grind: null };
  }
  return { grind, bail: null };
}
const G = {}; let tried = 0, caught = 0, landed = 0; const falls = {};
for (const e of S) {
  const g = (G[e.step] ??= { n: 0, reach: 0, hit: 0, land: 0, why: {} }); g.n++; let any = false, hit = false, fine = false;
  for (const k of [1, -1]) for (const sgn of [1, -1]) for (const ang of [10, 18, 28]) for (const v of [4, 5.5]) {
    if (fine) break; const p = start(e, k, sgn, ang, v, 0.35); if (!p) continue; const r = ride(p, v, 0.25); if (!any) any = true; if (r.grind?.step !== e.step) { if (!r.grind && r.bail) g.why[`dolot: ${r.bail}`] = (g.why[`dolot: ${r.bail}`] ?? 0) + 1; continue; } hit = true; if (!r.bail) fine = true; else { g.why[r.bail] = (g.why[r.bail] ?? 0) + 1; falls[r.bail] = (falls[r.bail] ?? 0) + 1; }
  }
  if (any) { g.reach++; tried++; } if (hit) { g.hit++; caught++; } if (fine) { g.land++; landed++; } if (only) console.log(e.step, `(${e.ax.toFixed(1)}, ${e.az.toFixed(1)}) y ${e.y.toFixed(2)}`, any ? (hit ? (fine ? 'złapany, zeskok czysty' : 'złapany, zeskok z upadkiem') : 'niezłapany') : 'brak rozbiegu z równego');
}
if (only) { for (const [k, g] of Object.entries(G)) console.log(k, JSON.stringify(g)); process.exit(0); }
for (const [k, g] of Object.entries(G)) if (g.reach) console.log(`${k}: stopni ${g.n}, z rozbiegiem ${g.reach}, złapane ${g.hit}, z czystym zeskokiem ${g.land}${Object.keys(g.why).length ? `, upadki ${JSON.stringify(g.why)}` : ''}`);
ok('schody mają krawędzie', S.length > 1800, `${S.length} stopni, ${Object.keys(G).length} biegów`);
ok('stopnie łapią', caught / tried > 0.9, `${caught} z ${tried}`); ok('stopnie Pałacu: złapane i z czystym zeskokiem', G.pkin.hit > 260 && G.pkin.land / G.pkin.hit > 0.8, `${G.pkin.land} z ${G.pkin.hit}`); console.log(`czysty zeskok w całym mieście: ${landed} z ${caught}; w wąskich zejściach zwykle kończy go ściana`);
// Przeskok całych schodów na wprost i pod lekkim skosem.
{ let n = 0, wrong = []; for (const e of S) for (const ang of [60, 75, 90]) for (const sgn of [1, -1]) { const p = start(e, -1, sgn, ang, 6, 0.5); if (!p) continue; n++; const g = ride(p, 6, 9).grind; if (g?.step && Math.abs(((g.bx - g.ax) * (e.bx - e.ax) + (g.bz - g.az) * (e.bz - e.az)) / Math.hypot(g.bx - g.ax, g.bz - g.az) / Math.hypot(e.bx - e.ax, e.bz - e.az)) > 0.7) wrong.push(`${e.step} ${ang}°`); } ok('skok przez schody nie wkleja w stopień', wrong.length <= n * 0.002, `${n} skoków; ${[...new Set(wrong)].join(', ')}`); }
// Otarcie o najniższy stopień pod małym kątem: deska zsuwa się wzdłuż, a pod dużym jest gleba.
{ const e = S.filter((q) => q.step === 'pkin' && Math.abs(q.y - 0.2) < 0.01).sort((a, b) => Math.hypot(b.bx - b.ax, b.bz - b.az) - Math.hypot(a.bx - a.ax, a.bz - a.az))[0], run = (ang) => { const L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L; let nx = uz, nz = -ux; const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2; if (W.floor(mx + nx * 0.2, mz + nz * 0.2, 0.2, 0.05) > 0.1) { nx = -nx; nz = -nz; } const c = Math.cos(ang * DEG), q = Math.sin(ang * DEG), D = 0.8 / q; events.length = 0; s.place(mx + nx * 0.8 - ux * c * Math.min(D, L * 0.4), mz + nz * 0.8 - uz * c * Math.min(D, L * 0.4), Math.atan2(-(ux * c - nx * q), -(uz * c - nz * q)), 0); s.v = 4.5; for (let t = 0; t < 1.2; t += DT) s.update({ fwd: 0, back: 0, side: 0, crouch: 0, gest: true, flick: null }, DT); return events.find((q2) => q2.t === 'bail')?.reason ?? null; };
  ok('otarcie o stopień pod 12° nie przewraca', run(12) === null, String(run(12))); ok('wjazd w stopnie pod 50° kończy się glebą', run(50) === 'Schody', String(run(50))); }
process.exit(bad ? 1 : 0);
