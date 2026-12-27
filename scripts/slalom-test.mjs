// Jazda między ludźmi: gracz omija ich łukami, a większość ma zostać na swoim miejscu; dopiero ten, w kogo jedzie się prosto, odskakuje. Bez przeglądarki.
// node scripts/slalom-test.mjs [przejazdów na miejsce]
import { readFile } from 'node:fs/promises';
import { Traffic } from '../src/traffic/traffic.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { dlaTestu } from '../src/people/nagrania.js';
dlaTestu();
const PLACES = [[230, 70], [330, 205], [60, -240], [-95, 262]], RIDES = +(process.argv[2] ?? 30), DT = 1 / 30;
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), W = T.walkers, F = W.fright;
let k = 777; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const near = (p, x, z) => { let dx = x - p.x, dz = z - p.z; if (p.gap) { const S = p.szyk ?? p.ang, s = Math.sin(S), c = Math.cos(S), g = (p.wide ?? p.gap) / 2, q = clamp(-dx * s + dz * c, -g, g); dx += q * s; dz -= q * c; } return Math.hypot(dx, dz); };
// slalom: kierunek zmienia się najwyżej o 1,6 rad/s, jak na desce, i co klatkę wybiera najluźniejszy tor na 1,1 s naprzód. prosto: jedzie w cel bez skrętu.
function ride(v, aim, slalom, home) {
  let a = rnd() * 6.283; const out = { minieci: 0, ruszyli: 0, trafieni: 0, cel: false, kiedy: [] }; const czas = slalom || aim.arrived ? 0 : 2 * (aim.v || 0); let x = aim.x + Math.cos(aim.ang) * czas - Math.cos(a) * v * 2, z = aim.z + Math.sin(aim.ang) * czas - Math.sin(a) * v * 2, turn = 0; const seen = new Map();
  for (let i = 0; i < (slalom ? 200 : 100); i++) {
    const l = W.people.filter((p) => p.live && p.trip?.state !== 'inside' && (p.y || 0) > -1 && Math.abs(p.x - x) < 9 && Math.abs(p.z - z) < 9);
    if (slalom) { let best = 0, top = -1e9; for (const t of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) { let q = -Math.abs(t) * 0.25 - Math.abs(t - turn) * 0.15, b = a, X = x, Z = z; for (let s = 1; s <= 8; s++) { const h = 1.1 / 8; b += t * h; X += Math.cos(b) * v * h; Z += Math.sin(b) * v * h; if (T.blocked(X, Z, 0)) { q -= 9 - s; break; } for (const p of l) { const d = near(p, X + 0 - Math.cos(p.ang) * (p.leap ? 0 : p.v || 0) * s * h, Z - Math.sin(p.ang) * (p.leap ? 0 : p.v || 0) * s * h); if (d < 0.95) q -= (0.95 - d) * 6; } } if (q > top) { top = q; best = t; } } turn += clamp(best - turn, -8 * DT, 8 * DT); a += turn * DT; }
    const X = x + Math.cos(a) * v * DT, Z = z + Math.sin(a) * v * DT; if (T.blocked(X, Z, 0)) break; x = X; z = Z; T.update(DT, { x, z, y: 0, v, board: true });
    for (const p of l) { const d = near(p, x, z), q = seen.get(p) ?? { d: 9, moved: false, hit: false }; q.d = Math.min(q.d, d); if (p.leap?.d && !p.leap.back) { if (!q.moved && p === aim) out.kiedy.push(Math.hypot(p.leap.x0 - x, p.leap.z0 - z) / v); q.moved = true; } if (d < 0.32) q.hit = true; seen.set(p, q); }
  }
  for (const [, q] of seen) { if (q.hit) out.trafieni++; if (q.d < 2.2) { out.minieci++; if (q.moved) out.ruszyli++; } }
  out.cel = seen.get(aim)?.moved ?? null; out.wCel = !!seen.get(aim)?.hit; out.blisko = seen.get(aim)?.d ?? 9; for (let i = 0; i < 90; i++) T.update(DT, { x: home[0], z: home[1], y: 0, v: 0 }); return out;
}
// Prosto: deska celuje tam, gdzie człowiek dojdzie za 2 s. Liczą się tylko ci, którzy naprawdę zostali na torze: odskoczyli albo deska przeszła bliżej niż 0,75 m.
const S = { minieci: 0, ruszyli: 0, trafieni: 0, n: 0 }, P = { n: 0, obok: 0, skok: 0, hit: 0, kiedy: [] }; let stoi = 0, stoiN = 0;
for (const [x, z] of PLACES) { for (let i = 0; i < 200; i++) T.update(1 / 30, { x, z, y: 0, v: 0 });
  for (let i = 0; i < RIDES; i++) { const l = W.people.filter((p) => p.live && !p.trip && (p.y || 0) > -1 && Math.hypot(p.x - x, p.z - z) < 40 && !(p.arrived && p.goal?.what === 'sit')), p = l[Math.floor(rnd() * l.length)]; if (!p) break; const v = [3.5, 5, 6.5][i % 3];
    if (i % 3 !== 2) { const r = ride(v, p, true, [x, z]); S.n++; S.minieci += r.minieci; S.ruszyli += r.ruszyli; S.trafieni += r.trafieni; } else { const r = ride(v, p, false, [x, z]); if (r.cel === null || (!r.cel && r.blisko > 0.75)) { P.obok++; continue; } P.n++; P.skok += r.cel; P.hit += r.wCel; P.kiedy.push(...r.kiedy); } } }
P.kiedy.sort((a, b) => a - b); const med = P.kiedy[Math.floor(P.kiedy.length / 2)] ?? 0, udzial = S.ruszyli / Math.max(1, S.minieci); let failed = 0; const ok = (n, g, t) => { if (!g) failed++; console.log(`${g ? 'OK  ' : 'BŁĄD'} ${n}: ${t}`); };
ok('slalom: większość ludzi zostaje na miejscu', udzial < 0.2, `odskoczyło ${S.ruszyli} z ${S.minieci} miniętych bliżej niż 2,2 m (${(udzial * 100).toFixed(0)}%), ${S.n} przejazdów`);
ok('slalom: da się przejechać bez potrąceń', S.trafieni <= S.n * 0.15, `${S.trafieni} potrąconych`);
ok('jazda prosto w człowieka: odskakuje', P.skok >= P.n * 0.6 && P.hit <= P.n * 0.1, `${P.skok} z ${P.n} na torze odskoczyło (${P.obok} zeszło samych), potrąconych ${P.hit}, zwykle ${med.toFixed(2)} s przed dojazdem`); process.exit(failed ? 1 : 0);
