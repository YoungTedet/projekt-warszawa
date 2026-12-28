// Przegląd: które krawędzie wyglądające na ślizg gra pomija. Bierze wszystkie bryły kolizji o wierzchu 0,2–1,15 m nad podłogą obok, z wolnym miejscem na najazd i nad głową,
// i sprawdza, czy leży tam krawędź z cityEdges. node scripts/przeglad-krawedzi.mjs [fragment nazwy] wypisuje miejsca
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { cityEdges } from '../src/skate/edges.js';
import { Kerbs } from '../src/skate/kerbs.js';
import { PROP, readProps, propSolid } from '../src/data/props.js';

const only = process.argv[2], city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), kerbs = new Kerbs(city.tiles), E = cityEdges(city, W, kerbs).filter((e) => !e.kerb);
const names = Object.fromEntries(Object.entries(PROP).map(([k, v]) => [v, k])), kind = new Map(), key = (r) => r.slice(0, 3).map((q) => q.map((v) => v.toFixed(2))).join(); for (const t of Object.values(city.tiles)) for (const p of readProps(t.props)) kind.set(key(propSolid(p).rings[0]), `mebel ${names[p.type] ?? p.type}`);
// Siatka znanych krawędzi: punkty co 0,25 m.
const grid = new Map(), cell = (x, z) => Math.floor(x) * 100003 + Math.floor(z); for (const e of E) { const L = Math.hypot(e.bx - e.ax, e.bz - e.az), n = Math.max(1, Math.ceil(L / 0.25)); for (let i = 0; i <= n; i++) { const k = i / n, x = e.ax + (e.bx - e.ax) * k, z = e.az + (e.bz - e.az) * k, c = cell(x, z); if (!grid.has(c)) grid.set(c, []); grid.get(c).push([x, z, e.y + ((e.y2 ?? e.y) - e.y) * k, (e.bx - e.ax) / (L || 1), (e.bz - e.az) / (L || 1)]); } }
const known = (x, z, y, ux, uz) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(cell(x + i, z + j)) ?? []) if (Math.abs(q[2] - y) < 0.12 && Math.hypot(q[0] - x, q[1] - z) < 0.32 && Math.abs(q[3] * ux + q[4] * uz) > 0.9) return true; return false; };
const R = new Map(); let have = 0, miss = 0; const list = [];
for (const s of W.solids) {
  if (s.canopy || s.pit || s.off || s.stairs || s.id === "auto" || !(s.y1 > -8 && s.y1 < 12)) continue; const id = kind.get(key(s.rings[0])) ?? s.id;
  for (const r of s.rings) for (let i = 0; i < (s.line ? 1 : r.length); i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.8) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = Math.ceil(L / 0.25);
    for (const k of s.line ? [1, -1] : [1]) { const nx = uz * k, nz = -ux * k; let run = 0, hs = [], seen = 0, from = 0;
      const end = (t) => { if (run * (L / n) >= 1) { const len = run * (L / n); have += (seen / run) * len; if (seen / run < 0.5) { miss += len; const h = hs.sort((p, q) => p - q)[hs.length >> 1], x = a[0] + ux * ((from + t) / 2 / n) * L, z = a[1] + uz * ((from + t) / 2 / n) * L; const g = String(id).replace(/^[wr]\d+.*/, 'budynek'), o = R.get(g) ?? { m: 0, n: 0, lo: 9, hi: 0, at: [] }; o.m += len; o.n++; o.lo = Math.min(o.lo, h); o.hi = Math.max(o.hi, h); o.at.push([len, x, z, h, s.y1, id]); R.set(g, o); } } run = 0; hs = []; seen = 0; };
      for (let j = 0; j <= n; j++) { const x = a[0] + ux * L * Math.min(0.995, Math.max(0.005, j / n)), z = a[1] + uz * L * Math.min(0.995, Math.max(0.005, j / n)), y = s.ramp ? s.ramp(x, z) : s.y1, X = x + nx * 0.4, Z = z + nz * 0.4, f = W.floor(X, Z, y - 0.15, 0.02), h = y - f, real = Number.isFinite(f) && (f > -0.5 || W.under?.at(X, Z)?.length);
        const good = real && h >= 0.2 && h <= 1.22 && !W.stairs(X, Z, f) && !W.hits(x + nx * 0.02, z + nz * 0.02, y, 0.16, 1.7, 0, 0.5) && !W.hits(X, Z, f, 0.3, 1.7, 0, Math.min(0.4, h - 0.05)) === true ? true : real && h >= 0.2 && h <= 1.22 && !W.stairs(X, Z, f) && !W.hits(x + nx * 0.02, z + nz * 0.02, y, 0.16, 1.7, 0, 0.5) && !W.hits(x + nx * 0.75, z + nz * 0.75, f, 0.3, 1.7);
        if (good) { if (!run) from = j; run++; hs.push(h); if (known(x, z, y, ux, uz)) seen++; } else if (run) end(j); }
      if (run) end(n);
    }
  }
}
console.log(`gra zna ${have.toFixed(0)} m, pomija ${miss.toFixed(0)} m`);
if (only) for (const [k, o] of R) { if (k.includes(only)) for (const q of o.at.sort((p, q) => q[0] - p[0]).slice(0, 60)) console.log(k, q[5], `${q[0].toFixed(1)} m`, `(${q[1].toFixed(1)}, ${q[2].toFixed(1)})`, `h ${q[3].toFixed(2)} y ${q[4].toFixed(2)}`); }
else for (const [k, o] of [...R].sort((p, q) => q[1].m - p[1].m)) console.log(`${o.m.toFixed(0).padStart(6)} m ${String(o.n).padStart(4)}×  h ${o.lo.toFixed(2)}–${o.hi.toFixed(2)}  ${k}  np. ${o.at.sort((p, q) => q[0] - p[0]).slice(0, 2).map((q) => `(${q[1].toFixed(0)}, ${q[2].toFixed(0)})`).join(' ')}`);
