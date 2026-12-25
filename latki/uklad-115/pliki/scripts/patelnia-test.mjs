// Scena na patelni: miejsca ludzi i przedmiotów, wolne ciągi pieszych, schody i przejazd deski, treść haseł, rozmiar tekstury ruchów. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { Traffic } from '../src/traffic/traffic.js';
import { planScenes } from '../src/people/scenes.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { bakeClips } from '../src/people/clips.js';
import { KOLUMNA, kolumn } from '../src/people/uklad.js';
import { ROW } from '../src/people/rig.js';
import { toWorld } from '../src/landmarks/patelnia.js';
import { Y, OSOBY, RZECZY, HASLA, BANER, TABLICZKI, GLOSY, patelniaMiejsca, patelniaBryly, patelniaChodzacy } from '../src/people/patelnia-scena.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city);
const T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), W = T.walkers, bad = [], say = (...a) => bad.push(a.join(' ')), before = [];
const lines = city.lowPaths.map((l) => { const o = []; for (let i = 0; i < l.p.length; i += 2) o.push([l.p[i] / 100, l.p[i + 1] / 100]); return o; }), along = (l, step, f) => { for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); for (let k = 0; k <= n; k++) f(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n); } };
const shut = () => { const o = []; for (const l of lines) along(l, 0.25, (x, z) => { const y = w.floor(x, z, 0.2); if (y < -0.6 && w.hits(x, z, y, 0.4, 1.7)) o.push(`${x.toFixed(1)},${z.toFixed(1)}`); }); return o; };
before.push(...shut());
const plan = planScenes(city, w, W.board.stops), S = plan.spots.filter((s) => s.rola), dist = (x, z) => { let d = 1e9; for (const l of lines) along(l, 0.2, (a, b) => { d = Math.min(d, Math.hypot(a - x, b - z)); }); return d; };

// 1. Wszyscy zostali w planie, stoją na dnie, nie w ścianie, i nikt nie wchodzi na oś ścieżki.
for (const o of patelniaMiejsca()) if (!S.some((s) => s.id === o.id)) say('zniknęła osoba', o.id);
for (const s of S) { if (Math.abs(w.floor(s.x, s.z, Y + 0.3) - Y) > 0.05) say('nie na dnie:', s.id); if (w.hits(s.x, s.z, Y, 0.2, 1.7)) say('w ścianie:', s.id); const d = dist(s.x, s.z); if (d < 1.3) say('na ścieżce:', s.id, d.toFixed(2)); }
let near = 9; for (const a of S) for (const b of S) if (a !== b) near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z)); if (near < 0.7) say('osoby za blisko', near.toFixed(2));
// 2. Przedmioty: rogi poza pasem 1,3 m od osi ścieżek, żadna oś ścieżki nie jest zamknięta, na schody da się wejść.
for (const b of patelniaBryly()) for (const [x, z] of b.rings[0]) { if (dist(x, z) < 1.3) say('przedmiot na ścieżce', x.toFixed(1), z.toFixed(1)); if (Math.abs(w.floor(x, z, Y + 0.3, 0) - Y) > 0.05 && w.floor(x, z, Y + 0.05) > Y + 0.05) say('przedmiot na schodach', x.toFixed(1), z.toFixed(1)); }
const now = shut().filter((k) => !before.includes(k)); if (now.length) say('ścieżka zamknięta', now.length, now[0]);
// 3. Deska: korytarz szerokości 1,6 m wzdłuż głównej ścieżki przed zgromadzeniem.
{ let n = 0; along([toWorld(-27, 21.5), toWorld(-15.5, 25.5), toWorld(-7.3, 28.7), toWorld(1.2, 31.9), toWorld(8.5, 35.1)], 0.3, (x, z) => { if (w.hits(x, z, Y, 0.8, 1.7) || S.some((s) => Math.hypot(s.x - x, s.z - z) < 0.8 + 0.25)) n++; }); if (n) say('deska nie przejedzie, punktów:', n); }
// 4. Chodzący: każdy odcinek trasy wolny od brył i stojących.
for (const c of patelniaChodzacy()) { const P = c.kroki.map((k) => k[0]); along([...P, P[0]], 0.1, (x, z) => { if (w.hits(x, z, Y, 0.2, 1.7)) say(c.id, 'wchodzi w bryłę', x.toFixed(1), z.toFixed(1)); const s = S.find((s) => Math.hypot(s.x - x, s.z - z) < 0.42); if (s) say(c.id, 'wchodzi w', s.id); }); }
// 5. Hasła: tylko zatwierdzone tematy, bez nazwisk i nazw prawdziwych partii; głosy wskazują istniejące osoby.
const texts = [BANER, ...HASLA, ...Object.values(TABLICZKI)]; for (const t of texts) if (/tusk|kaczy|duda|trzask|nawroc|platform|koalic|prawo i|konfeder|lewic|psl|\bpo\b|\bpis\b/i.test(t)) say('niedozwolone hasło', t);
for (const g of GLOSY) if (!OSOBY.some((o) => o.id === g.id) || !Number.isFinite(g.x + g.y + g.z)) say('głos bez osoby', g.id);
const H = bakeClips().height; if (KOLUMNA > 4096 || kolumn(H) * ROW > 4096) say('tekstura ruchów za duża', H); /* układ sprawdza ruchy-uklad-test.mjs */ const C = bakeClips().CLIPS; for (const s of [...S, ...patelniaChodzacy().flatMap((c) => c.kroki.map((k) => ({ id: c.id, clip: k[2] })))]) if (!C[s.clip]) say('nie ma ruchu', s.clip);

console.log(`patelnia: osób ${S.length} + ${patelniaChodzacy().length} chodzących, przedmiotów ${RZECZY.length}, haseł ${HASLA.length}, miejsc głosu ${GLOSY.length}; najbliżej siebie ${near.toFixed(2)} m, najbliżej osi ścieżki ${Math.min(...S.map((s) => dist(s.x, s.z))).toFixed(2)} m, wierszy ruchów ${H}`);
console.log(`błędów: ${bad.length}`, [...new Set(bad)].slice(0, 12)); process.exit(bad.length ? 1 : 0);
