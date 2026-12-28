// Składa docs/projekty/minimapa/index.html: szablon, wycinek mapy z city.json i dwa zrzuty z gry (dzien.jpg, noc.jpg).
//   node docs/projekty/minimapa/buduj.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const H = path.dirname(fileURLToPath(import.meta.url)), c = JSON.parse(fs.readFileSync(path.join(H, '../../../public/data/city.json'), 'utf8')), T = Object.values(c.tiles), { minX, minZ, maxX, maxZ } = c.bounds;
const d = (f) => f.map((v) => Math.round(v / 10));
// Trasa po osiach ulic: najkrótsza droga w grafie z punktów wspólnych (zaokrąglonych do metra).
const N = new Map(), key = (x, z) => `${Math.round(x / 100)},${Math.round(z / 100)}`, node = (x, z) => { const k = key(x, z); if (!N.has(k)) N.set(k, { x: x / 100, z: z / 100, e: [] }); return k; };
for (const t of T) for (const r of t.roads) for (let i = 2; i < r.p.length; i += 2) { const a = node(r.p[i - 2], r.p[i - 1]), b = node(r.p[i], r.p[i + 1]), l = Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]) / 100 * (r.n ? 1 : 3); N.get(a).e.push([b, l, r.n]); N.get(b).e.push([a, l, r.n]); }
const near = (x, z) => [...N].reduce((q, [k, n]) => { const e = Math.hypot(n.x - x, n.z - z); return n.e.some((v) => v[2]) && e < q[1] ? [k, e] : q; }, ['', 1e9])[0];
const A = near(320, 180), B = near(-60, -330), dist = new Map([[A, 0]]), prev = new Map(), open = new Set([A]);
while (open.size) { let u, m = 1e9; for (const k of open) if (dist.get(k) < m) m = dist.get(u = k); open.delete(u); if (u === B) break; for (const [v, l, n] of N.get(u).e) if (m + l < (dist.get(v) ?? 1e9)) { dist.set(v, m + l); prev.set(v, [u, n]); open.add(v); } }
if (!prev.has(B)) throw new Error('Brak drogi między końcami trasy');
let P = [], k = B; while (k !== A) { const [u, n] = prev.get(k); P.unshift([N.get(k), n]); k = u; } P.unshift([N.get(A), P[0][1]]);
const names = []; let s = 0, cur; P.forEach(([n, q], i) => { if (i) { if (q && q !== cur) { const a = P[Math.max(0, i - 3)][0], b = P[i - 1][0], e = P[Math.min(P.length - 1, i + 2)][0], x = (b.x - a.x) * (e.z - b.z) - (b.z - a.z) * (e.x - b.x), g = x / (Math.hypot(b.x - a.x, b.z - a.z) * Math.hypot(e.x - b.x, e.z - b.z) || 1); names.push([Math.round(s), q, Math.abs(g) < 0.35 ? 0 : g > 0 ? 1 : 2]); cur = q; } s += Math.hypot(n.x - P[i - 1][0].x, n.z - P[i - 1][0].z); } });
const areas = {}, reg = await import(path.join(H, '../../../src/landmarks/registry.js')).catch(() => null), LM = new Set(reg ? [...reg.MODELS.map((m) => m.id), ...Object.keys(reg.RESTYLE)] : []);
for (const t of T) for (const a of t.areas) (areas[a.k] ??= []).push(a.r.map(d));
const out = { box: [minX, minZ, maxX, maxZ].map(Math.round), areas, roads: T.flatMap((t) => t.roads.map((r) => ({ p: d(r.p), w: r.w / 100, ...(r.m ? { m: 1 } : {}) }))), paths: T.flatMap((t) => t.paths.map((p) => d(p.p))), rails: T.flatMap((t) => t.rails.map(d)),
  b: T.flatMap((t) => t.buildings.filter((b) => !b.k && b.y0 <= 800).map((b) => ({ h: Math.round(b.y1 / 10), r: b.r.map(d), ...(LM.has(b.g) ? { l: 1 } : {}) }))), route: P.flatMap(([n]) => [Math.round(n.x * 10), Math.round(n.z * 10)]), names };
const img = (f) => `data:image/jpeg;base64,${fs.readFileSync(path.join(H, f)).toString('base64')}`;
fs.writeFileSync(path.join(H, 'index.html'), fs.readFileSync(path.join(H, 'szablon.html'), 'utf8').replace('__DANE__', () => JSON.stringify(out)).replace('__DZIEN__', () => img('dzien.jpg')).replace('__NOC__', () => img('noc.jpg')));
console.log('trasa', Math.round(s), 'm', JSON.stringify(names), 'wyróżnione', out.b.filter((b) => b.l).length, 'rejestr', !!reg, 'KB', Math.round(fs.statSync(path.join(H, 'index.html')).size / 1024));
