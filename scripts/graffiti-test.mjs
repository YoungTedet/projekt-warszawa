// Graffiti: każda praca leży na czymś (ściana, mur, słup, znak, skrzynka), nie wchodzi na drzwi ani witryny, nie powtarza się obok siebie, a odrzucone prace nie wracają. Lista: src/data/graffiti.js.
import fs from 'node:fs';
import { PRACE, FARBY, ATLAS } from '../src/data/graffiti-atlas.js';
import { GRAFFITI, SLEPE } from '../src/data/graffiti.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { buildBuildings } from '../src/world/buildings.js';
import { CollisionWorld } from '../src/player/collision.js';
const city = JSON.parse(fs.readFileSync(new URL('../public/data/city.json', import.meta.url))), err = [], bad = (m) => err.push(m), CELL = 4, key = (x, z) => Math.floor(x / CELL) * 100003 + Math.floor(z / CELL); applyLandmarks(city);
const put = (m, x, z, v) => { const k = key(x, z); if (!m.has(k)) m.set(k, []); m.get(k).push(v); }, get = (m, x, z) => { const o = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) o.push(...(m.get((Math.floor(x / CELL) + i) * 100003 + Math.floor(z / CELL) + j) ?? [])); return o; };
const seg = (m, p, q, v) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let t = 0; t <= L + 1; t += 2) put(m, p[0] + ((q[0] - p[0]) * Math.min(1, t / L)), p[1] + ((q[1] - p[1]) * Math.min(1, t / L)), v); };
const away = ([ax, az], [bx, bz], x, z) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };

const raw = []; for (const t of Object.values(city.tiles)) buildBuildings(t, { walls: raw }); const walls = new Map(), edges = new Map(), posts = new Map(), keys = new Set();
for (const w of raw) { keys.add(`${w.b.id}:${w.ri}:${w.i}`); seg(walls, w.p, w.q, w); }
for (const s of CollisionWorld.fromCity(city).solids) if (s.y1 > 0.5) for (const r of s.rings) r.forEach((p, i) => seg(edges, p, r[(i + 1) % r.length], [p, r[(i + 1) % r.length]]));
for (const t of Object.values(city.tiles)) { for (const l of [t.lamps, t.parkLamps]) for (let i = 0; i < (l?.length ?? 0); i += 3) put(posts, l[i] / 100, l[i + 1] / 100, [l[i] / 100, l[i + 1] / 100]); for (let i = 0; i < (t.signs?.length ?? 0); i += 4) put(posts, t.signs[i] / 100, t.signs[i + 1] / 100, [t.signs[i] / 100, t.signs[i + 1] / 100]); for (let i = 0; i < t.props.length; i += 5) put(posts, t.props[i + 1] / 100, t.props[i + 2] / 100, [t.props[i + 1] / 100, t.props[i + 2] / 100]); }

const n = GRAFFITI.length / 8, big = [], count = {}; if (n !== Math.floor(n) || n < 1000) bad(`dziwna długość listy: ${GRAFFITI.length}`);
for (const [f] of ATLAS) if (!fs.existsSync(new URL(`../public/img/${f}`, import.meta.url))) bad(`brak atlasu ${f}`);
for (let k = 0; k < GRAFFITI.length; k += 8) {
  const [code, X, Y, Z, A, H, , R] = GRAFFITI.slice(k, k + 8), nr = code % 1000, P = PRACE[nr], x = X / 100, z = Z / 100, y = Y / 100, h = H / 100, where = `nr ${nr} w ${x}, ${z}`; if (!P) { bad(`nieznana praca ${nr}`); continue; } if (code >= 1000 && (P[1] !== 2 || !FARBY[Math.floor(code / 1000)])) bad(`zła barwa: ${where}`);
  const [kind, , , , w, q] = P, l = (h * w) / q; count[kind] = (count[kind] ?? 0) + 1; if (y - h / 2 < 0.05) bad(`w ziemi: ${where}`);
  if (R) { if (!get(posts, x, z).some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.02)) bad(`brak słupa: ${where}`); continue; }
  if (!get(edges, x, z).some(([p, q2]) => away(p, q2, x, z) < 0.22) && !get(posts, x, z).some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.3)) bad(`w powietrzu: ${where}`);
  for (const v of get(walls, x, z)) { // drzwi, bramy i witryny tej ściany
    const d = (x - v.p[0]) * ((v.q[1] - v.p[1]) / v.L) - (z - v.p[1]) * ((v.q[0] - v.p[0]) / v.L), t = ((x - v.p[0]) * (v.q[0] - v.p[0]) + (z - v.p[1]) * (v.q[1] - v.p[1])) / v.L; if (Math.abs(d) > 0.02 || t < 0 || t > v.L || y > 3.4) continue;
    if (t - l / 2 < -0.05 || t + l / 2 > v.L + 0.05) bad(`wystaje poza ścianę: ${where}`); for (const [a, b] of v.mark?.holes ?? []) if (t + l / 2 > a && t - l / 2 < b) bad(`na drzwiach lub witrynie: ${where}`);
  }
  if (kind === 'praca' || kind === 'postac') { for (const [m, u, v] of big) if (m === nr && Math.hypot(u - x, v - z) < 90) bad(`ta sama duża praca za blisko: ${where}`); big.push([nr, x, z]); }
}
for (const k of Object.keys(SLEPE)) if (!keys.has(k)) bad(`zamurowane okna na ścianie, której nie ma: ${k}`);
for (const nr of Object.keys(PRACE)) if (!GRAFFITI.some((v, i) => i % 8 === 0 && v % 1000 === +nr)) bad(`praca ${nr} nie wisi nigdzie`);
console.log(`Graffiti: ${n} (${Object.entries(count).map((e) => e.join(' ')).join(', ')}); błędów: ${err.length}`); if (err.length) { console.error(`${err.slice(0, 30).join('\n')}\nPo zmianie budynków uruchom: npm run data:graffiti`); process.exit(1); }
