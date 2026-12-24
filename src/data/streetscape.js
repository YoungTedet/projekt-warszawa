// Poziom ulicy: krawężniki z obniżeniami, pasy dotykowe, włazy i kratki, znaki, tablice z nazwami ulic, wejścia do przejść podziemnych.
// Miejsca przejść, schodów, sygnalizacji i wypożyczalni pochodzą z OSM; reszta jest wymyślona, ale powtarzalna.
import { PROP, ENTRANCE_WIDTH } from './props.js';
import { distToSegment, inPolygon, bounds } from '../geo/polygon.js';
import { boxGrid, pointGrid } from '../geo/grid.js';

export const COVER = { GRATE: 0, MANHOLE: 1, TELECOM: 2, VALVE: 3 };
export const SIGNS = { CROSSING: 0, YIELD: 1, STOP: 2, PRIORITY: 3, ONEWAY: 4, NO_ENTRY: 5, NO_STOPPING: 6, PARKING: 7, LIMIT30: 8, BIKES: 9, PAID: 10, SUBWAY: 11 };
export const GROUND = { BASE: 0, SLAB: 1, SETT: 2, GRASS: 3, CYCLE: 4 }; // nawierzchnia za krawężnikiem
const KERB = { road: 0.12, minor: 0.06, low: 0.015 };
const METRO = [[321, 200], [157, -356], [-526, -133]]; // Centrum, Świętokrzyska, Rondo ONZ

const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const hash = (x, z, k = 0) => { const s = Math.sin(Math.round(x * 10) * 12.9898 + Math.round(z * 10) * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dir = (a, b) => { const L = dist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };

export function streetscape({ tiles, elements, nodes, blocked, box }) {
  const all = [...tiles.values()], roads = all.flatMap((t) => t.roads.map((r) => ({ ...r, p: pts(r.p), h: r.w / 200 }))), paths = all.flatMap((t) => t.paths.map((p) => ({ ...p, p: pts(p.p), h: p.w / 200 })));
  const areas = all.flatMap((t) => t.areas.map((a) => ({ k: a.k, r: a.r.map(pts) }))).map((a) => ({ ...a, bb: bounds(a.r[0]) })), parks = areas.filter((a) => a.k === 'parking');
  const cut = (list) => list.flatMap((l) => l.p.slice(1).map((q, i) => ({ a: l.p[i], b: q, h: l.h, l })));
  const segBox = (s) => [Math.min(s.a[0], s.b[0]) - s.h, Math.min(s.a[1], s.b[1]) - s.h, Math.max(s.a[0], s.b[0]) + s.h, Math.max(s.a[1], s.b[1]) + s.h];
  const roadSegs = cut(roads), roadGrid = boxGrid(roadSegs, segBox, 3, 20), pathGrid = boxGrid(cut(paths), segBox, 3, 20), areaGrid = boxGrid(areas, (a) => a.bb, 1, 20), parkGrid = boxGrid(parks, (a) => a.bb, 1, 20);
  const railGrid = boxGrid(cut(all.flatMap((t) => t.rails.map((r) => ({ p: pts(r), h: 1.6 })))), segBox, 1, 20);
  const away = (s, x, z) => distToSegment(x, z, s.a[0], s.a[1], s.b[0], s.b[1]);
  const carriage = (x, z, m = 0) => roadGrid.at(x, z).some((s) => away(s, x, z) < s.h + m) || parkGrid.at(x, z).some((a) => inPolygon(x, z, a.r));
  const inBox = (x, z, m = 1) => x > box.minX + m && x < box.maxX - m && z > box.minZ + m && z < box.maxZ - m;
  const tile = (x, z) => { const k = `${Math.floor(x / T)},${Math.floor(z / T)}`; return tiles.get(k); }, T = 200;
  for (const t of all) Object.assign(t, { kerbs: [], fills: [], covers: [], tact: [], signs: [], plates: [] });
  const cm = (v) => Math.round(v * 100), mrad = (v) => Math.round(v * 1000);

  // ---------- 1. brzeg jezdni: suma dróg i parkingów ----------
  const runs = [], good = (x, z, ox, oz) => inBox(x, z) && [0.05, 0.4, 0.8].every((d) => !carriage(x + ox * d, z + oz * d)) && !blocked(x + ox * 0.1, z + oz * 0.1, 0) && !railGrid.at(x, z).some((s) => away(s, x, z) < s.h);
  // Odcinek a→b, chodnik po prawej stronie. Zostają fragmenty, które naprawdę są brzegiem.
  const trace = (a, b, minor) => {
    const L = dist(a, b); if (L < 0.02) return;
    const [ux, uz] = dir(a, b), at = (s) => [a[0] + ux * s, a[1] + uz * s], ok = (s) => good(...at(s), -uz, ux), n = Math.max(1, Math.ceil(L / 0.3));
    const edge = (p, q) => { const v = ok(p); for (let i = 0; i < 6; i++) { const m = (p + q) / 2; if (ok(m) === v) p = m; else q = m; } return (p + q) / 2; };
    let from = -1, was = false;
    for (let k = 0; k <= n; k++) {
      const s = ((k + 0.5) / n) * L, now = k < n && ok(s);
      if (now && !was) from = k ? edge(s - L / n, s) : 0;
      if (!now && was) { const to = k < n ? edge(s - L / n, s) : L; if (to - from > 0.03) runs.push({ p: [at(from), at(to)], minor }); }
      was = now;
    }
  };
  for (const r of roads) {
    const m = !!r.m;
    r.p.forEach((a, i) => {
      if (i) { const b = r.p[i - 1], [ux, uz] = dir(b, a), ox = -uz * r.h, oz = ux * r.h; trace([b[0] + ox, b[1] + oz], [a[0] + ox, a[1] + oz], m); trace([a[0] - ox, a[1] - oz], [b[0] - ox, b[1] - oz], m); }
      for (let k = 0; k < 72; k++) { const t0 = -k * Math.PI / 36, t1 = t0 - Math.PI / 36; trace([a[0] + Math.cos(t0) * r.h, a[1] + Math.sin(t0) * r.h], [a[0] + Math.cos(t1) * r.h, a[1] + Math.sin(t1) * r.h], m); }
    });
  }
  for (const a of parks) for (const r of a.r) r.forEach((p, i) => trace(r[(i + 1) % r.length], p, true));

  // Łączenie w łamane.
  const starts = new Map(), cell = (p) => `${Math.floor(p[0])},${Math.floor(p[1])}`;
  for (const r of runs) { const k = cell(r.p[0]); if (!starts.has(k)) starts.set(k, []); starts.get(k).push(r); }
  const follow = (r) => { const e = r.p.at(-1); let best = null, bd = 0.45; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of starts.get(`${Math.floor(e[0]) + i},${Math.floor(e[1]) + j}`) ?? []) { const d = dist(q.p[0], e); if (d < bd && q !== r && !q.prev) { bd = d; best = q; } } return best; };
  for (const r of [...runs].sort((a, b) => dist(b.p[0], b.p[1]) - dist(a.p[0], a.p[1]))) { const q = follow(r); if (q) { r.next = q; q.prev = r; } }
  const chains = [], seen = new Set();
  const walk = (r, loop) => { const c = { p: [r.p[0]], minor: true, loop }; for (let q = r; q && !seen.has(q); q = q.next) { seen.add(q); c.minor &&= q.minor; const [a, b] = q.p, l = c.p.at(-1); if (c.p.length > 1) meet(c.p, a, b, l); c.p.push(b); } if (c.p.length > 1) chains.push(c); };
  const meet = (p, a, b, l) => { // róg: przecięcie prostych, inaczej środek szczeliny
    const u = dir(p.at(-2), l), v = dir(a, b), x = u[0] * v[1] - u[1] * v[0];
    if (Math.abs(x) > 0.3) { const t = ((a[0] - l[0]) * v[1] - (a[1] - l[1]) * v[0]) / x; if (Math.abs(t) < 1) { p[p.length - 1] = [l[0] + u[0] * t, l[1] + u[1] * t]; return; } }
    p[p.length - 1] = [(a[0] + l[0]) / 2, (a[1] + l[1]) / 2];
  };
  for (const r of runs) if (!r.prev) walk(r, false);
  for (const r of runs) if (!seen.has(r)) walk(r, true);
  // Upraszczanie łamanej (Douglas–Peucker, 4 cm), żeby nie mnożyć trójkątów.
  const simplify = (p) => {
    const keep = new Set([0, p.length - 1]), split = (a, b) => { let k = -1, m = 0.04; for (let i = a + 1; i < b; i++) { const d = distToSegment(...p[i], ...p[a], ...p[b]); if (d > m) { m = d; k = i; } } if (k > 0) { keep.add(k); split(a, k); split(k, b); } };
    if (p.length > 3 && dist(p[0], p.at(-1)) < 0.5) { const k = p.length >> 1; keep.add(k); split(0, k); split(k, p.length - 1); } else split(0, p.length - 1);
    return [...keep].sort((a, b) => a - b).map((i) => p[i]);
  };

  // ---------- 2. wyokrąglone narożniki skrzyżowań ----------
  const things = pointGrid([...all.flatMap((t) => { const o = []; for (let i = 0; i < t.trees.length; i += 2) o.push([t.trees[i] / 100, t.trees[i + 1] / 100]); for (const k of ['lamps', 'parkLamps', 'cars']) for (let i = 0; i < t[k].length; i += 3) o.push([t[k][i] / 100, t[k][i + 1] / 100]); for (let i = 0; i < t.props.length; i += 5) o.push([t.props[i + 1] / 100, t.props[i + 2] / 100]); return o; })]);
  let corners = 0;
  for (const c of chains) {
    const p = simplify(c.p), o = [p[0]];
    for (let i = 1; i < p.length - 1; i++) {
      const P = p[i], u = dir(p[i - 1], P), v = dir(P, p[i + 1]), turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
      if (turn < 0.6 || turn > 2.4) { o.push(P); continue; }
      const k = Math.tan(turn / 2), room = Math.min(dist(o.at(-1), P) * 0.9, dist(P, p[i + 1]) * (i === p.length - 2 ? 0.9 : 0.48)), R = Math.min(c.minor ? 2.5 : 6, room / k);
      let r = R; const mid = (q) => { const g = q * (1 / Math.cos(turn / 2) - 1), n = [v[0] - u[0], v[1] - u[1]], L = Math.hypot(...n); return [P[0] + (n[0] / L) * g, P[1] + (n[1] / L) * g, g]; };
      for (; r > 0.7; r *= 0.7) { const m = mid(r); if (!blocked(m[0], m[1], 1.2) && !things((P[0] + m[0]) / 2, (P[1] + m[1]) / 2, m[2] * 0.7 + 0.6)) break; }
      if (r <= 0.7) { o.push(P); continue; }
      const A = [P[0] - u[0] * r * k, P[1] - u[1] * r * k], O = [A[0] - u[1] * r, A[1] + u[0] * r], a0 = Math.atan2(A[1] - O[1], A[0] - O[0]), n = Math.max(3, Math.ceil(turn / 0.24)), arc = [];
      for (let q = 0; q <= n; q++) arc.push([O[0] + Math.cos(a0 + (turn * q) / n) * r, O[1] + Math.sin(a0 + (turn * q) / n) * r]);
      o.push(...arc); corners++; tile(...P)?.fills.push(...[P, arc[0], arc.at(-1)].flatMap((q) => [cm(q[0]), cm(q[1])]));
    }
    o.push(p.at(-1)); c.p = o;
  }

  // ---------- 3. przejścia przecinające krawężnik ----------
  const kerbSegs = chains.flatMap((c) => c.p.slice(1).map((q, i) => ({ a: c.p[i], b: q, h: 0, c }))), kerbGrid = boxGrid(kerbSegs, segBox, 2, 10);
  const plain = elements.filter((e) => e.type === 'node' && e.tags?.highway === 'crossing').map((e) => ({ t: e.tags, p: nodes.get(e.id) })).filter((e) => e.p && inBox(...e.p));
  const noTact = pointGrid(plain.filter((e) => e.t.tactile_paving === 'no').map((e) => e.p)), lights = pointGrid(plain.filter((e) => e.t.crossing === 'traffic_signals').map((e) => e.p)), gates = [];
  for (const w of paths) for (let i = 1; i < w.p.length; i++) {
    const a = w.p[i - 1], b = w.p[i], d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), hit = new Set();
    for (let s = 0; s <= L; s += 5) for (const k of kerbGrid.at(a[0] + (d[0] * s) / L, a[1] + (d[1] * s) / L)) hit.add(k);
    for (const k of hit) {
      const e = [k.b[0] - k.a[0], k.b[1] - k.a[1]], x = d[0] * e[1] - d[1] * e[0]; if (Math.abs(x) < 1e-6) continue;
      const t = ((k.a[0] - a[0]) * e[1] - (k.a[1] - a[1]) * e[0]) / x, s = ((k.a[0] - a[0]) * d[1] - (k.a[1] - a[1]) * d[0]) / x; if (t < 0 || t > 1 || s < 0 || s > 1) continue;
      const u = dir(k.a, k.b), n = [-u[1], u[0]], walk = Math.sign(d[0] * n[0] + d[1] * n[1]) || 1;
      gates.push({ x: a[0] + d[0] * t, z: a[1] + d[1] * t, half: w.x ? 2.1 : w.h + 0.1, n, u, w, steep: Math.abs(x) / (L * Math.hypot(...e)), into: Math.atan2(-d[1] * walk, -d[0] * walk) });
    }
  }
  const gateGrid = boxGrid(gates, (g) => [g.x, g.z, g.x, g.z], 6, 10);
  const lowered = (x, z) => { let k = 1; for (const g of gateGrid.at(x, z)) { const d = Math.hypot(g.x - x, g.z - z) - g.half; k = Math.min(k, Math.max(0, Math.min(1, d / 1.1))); } return k; };

  // ---------- 4. zapis: [podrzędna?, a potem czwórki dx, dz, wysokość, nawierzchnia za krawężnikiem] ----------
  const groundAt = (x, z) => {
    let best = GROUND.BASE; for (const s of pathGrid.at(x, z)) if (away(s, x, z) < s.h) best = s.l.k === 'c' ? GROUND.CYCLE : Math.max(best, GROUND.SLAB); if (best) return best;
    for (const a of areaGrid.at(x, z)) if (inPolygon(x, z, a.r)) { if (a.k === 'plaza') return GROUND.SETT; if (a.k === 'grass' || a.k === 'pitch') best = GROUND.GRASS; } return best;
  };
  const pack = (list) => { let X = 0, Z = 0; return list.flatMap((v) => { const x = cm(v[0]), z = cm(v[1]), o = [x - X, z - Z, cm(v[2]), v[3]]; X = x; Z = z; return o; }); }; // x i z jako przyrosty
  let length = 0; const spots = []; // miejsca wzdłuż krawężnika do rozstawiania drobiazgów
  for (const c of chains) {
    let out = [], total = 0; const H = c.minor ? KERB.minor : KERB.road;
    for (let i = 1; i < c.p.length; i++) total += dist(c.p[i - 1], c.p[i]);
    if (total < 0.8) continue;
    length += total;
    const flush = () => { if (out.length > 1) tile(out[0][0], out[0][1])?.kerbs.push([c.minor ? 1 : 0, ...pack(out)]); out = out.length ? [out.at(-1)] : []; };
    let s0 = 0;
    for (let i = 1; i < c.p.length; i++) {
      const a = c.p[i - 1], b = c.p[i], L = dist(a, b), [ux, uz] = dir(a, b), n = Math.max(1, Math.ceil(L / 0.55)), o = [];
      for (let k = 0; k <= n; k++) { const s = (L * k) / n, x = a[0] + ux * s, z = a[1] + uz * s, m = Math.min(L, s + L / n / 2); o.push([x, z, KERB.low + (H - KERB.low) * lowered(x, z), groundAt(a[0] + ux * m - uz * 0.4, a[1] + uz * m + ux * 0.4), s0 + s, ux, uz]); if (!c.minor && s > 0 && k < n) spots.push({ x, z, ux, uz, s: s0 + s, h: o.at(-1)[2], g: o.at(-1)[3], c }); }
      o.forEach((v, k) => { const p = o[k - 1], q = o[k + 1]; if (p && q && p[3] === v[3] && Math.abs(p[2] + q[2] - 2 * v[2]) < 0.012) return; if (k === 0 && out.length) { out.at(-1)[3] = v[3]; return; } out.push(v); });
      s0 += L; if (out.length > 60) flush();
    }
    flush();
  }

  // ---------- 5. pasy dotykowe i światła dla pieszych ----------
  const props = [], solid = [], fresh = (x, z, m) => !solid.some((q) => Math.abs(q[0] - x) < m && Math.abs(q[1] - z) < m);
  const old = pointGrid(all.flatMap((t) => { const o = []; for (let i = 0; i < t.props.length; i += 5) { const L = t.props[i + 4] / 200, a = t.props[i + 3] / 1000; for (let u = -L; u <= L + 0.01; u += Math.max(0.5, L)) o.push([t.props[i + 1] / 100 + Math.cos(a) * u, t.props[i + 2] / 100 + Math.sin(a) * u]); } for (const k of ['cars', 'lamps', 'parkLamps']) for (let i = 0; i < t[k].length; i += 3) o.push([t[k][i] / 100, t[k][i + 1] / 100]); for (const f of t.fences) for (const [i] of f.p.entries()) if (i % 2 === 0 && i) { const a = [f.p[i - 2] / 100, f.p[i - 1] / 100], b = [f.p[i] / 100, f.p[i + 1] / 100], n = Math.ceil(dist(a, b)); for (let k = 0; k <= n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); } return o; }));
  const trees = pointGrid(all.flatMap((t) => { const o = []; for (let i = 0; i < t.trees.length; i += 2) o.push([t.trees[i] / 100, t.trees[i + 1] / 100]); return o; }));
  // Wolne miejsce na przedmiot z kolizją: między nim a sąsiadami i ścianą musi zmieścić się człowiek.
  const free = (x, z, r) => inBox(x, z, 4) && !carriage(x, z, r + 0.1) && !blocked(x, z, r + 1.1) && !old(x, z, r + 1.1) && fresh(x, z, r + 1.3) && !trees(x, z, r + 0.5) && !gateGrid.at(x, z).some((g) => Math.hypot(g.x - x, g.z - z) < g.half + 0.6);
  const put = (type, x, z, a, len, r) => { props.push([type, x, z, a, len]); solid.push([x, z, r]); };
  const tact = [];
  for (const g of gates) {
    if (!g.w.x || g.w.k === 'c' || g.steep < 0.55) continue;
    const at = (d, s = 0) => [g.x + g.n[0] * d + g.u[0] * s, g.z + g.n[1] * d + g.u[1] * s];
    if (!noTact(g.x, g.z, 7) && !tact.some((q) => Math.hypot(q[0] - g.x, q[1] - g.z) < 2.5) && [-1.9, 0, 1.9].every((s) => !carriage(...at(0.6, s)) && !carriage(...at(1.3, s)) && !blocked(...at(0.92, s), 0.1))) { tact.push([g.x, g.z]); const q = at(0.92); tile(...q)?.tact.push(cm(q[0]), cm(q[1]), mrad(Math.atan2(g.u[1], g.u[0])), 400); }
    if (lights(g.x, g.z, 11)) for (const s of [2.5, -2.5]) { const q = at(0.75, s); if (!inBox(...q, 3) || carriage(...q, 0.3) || blocked(...q, 0.7) || old(...q, 0.9) || !fresh(...q, 4)) continue; put(PROP.PEDSIG, ...q, g.into, 0.2, 0.1); break; }
  }

  // ---------- 6. kratki, włazy, hydranty, szafki ----------
  let covers = 0; const cover = (k, x, z, a) => { tile(x, z)?.covers.push(k, cm(x), cm(z), mrad(a)); covers++; }, every = new Map();
  for (const q of spots) {
    const a = Math.atan2(q.uz, q.ux), out = (d) => [q.x - q.uz * d, q.z + q.ux * d], h0 = hash(...q.c.p[0]), step = (k, gap) => { const key = k, n = Math.floor(q.s / gap + h0), m = every.get(q.c) ?? {}; if ((m[key] ?? 0) === n) return false; m[key] = n; every.set(q.c, m); return true; };
    if (q.h > 0.1 && step('grate', 23)) cover(COVER.GRATE, ...out(-0.27), a);
    if (step('cover', 31)) { const p = out(1.3 + 1.4 * hash(q.x, q.z, 1)); if (!carriage(...p, 0.5) && !blocked(...p, 0.6) && q.g !== GROUND.GRASS) cover(hash(q.x, q.z, 2) < 0.45 ? COVER.TELECOM : COVER.VALVE, ...p, a); }
    if (q.h > 0.1 && step('hydrant', 260)) { const p = out(0.9); if (free(...p, 0.2)) put(PROP.HYDRANT, ...p, a, 0.3, 0.2); else every.get(q.c).hydrant--; }
    if (q.h > 0.1 && step('cabinet', 210)) { const p = out(q.g === GROUND.GRASS ? 1.4 : 0.85); if (free(...p, 0.6)) put(PROP.CABINET, ...p, a, 0.8 + 0.5 * Math.round(hash(q.x, q.z, 3) * 2) / 2, 0.6); else every.get(q.c).cabinet--; }
  }
  for (const r of roads) {
    if (r.m) continue;
    let carry = 9 + 20 * hash(...r.p[0]); const lanes = Math.max(1, r.l || (r.o ? 1 : 2)), lane = Math.floor(hash(...r.p[0], 5) * lanes);
    for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], [ux, uz] = dir(a, r.p[i]), L = dist(a, r.p[i]); for (; carry < L; carry += 37) { const o = -r.h + (2 * r.h * (lane + 0.5)) / lanes + 0.25, x = a[0] + ux * carry - uz * o, z = a[1] + uz * carry + ux * o; if (inBox(x, z)) cover(COVER.MANHOLE, x, z, Math.atan2(uz, ux)); } carry -= L; }
  }

  // ---------- 7. znaki ----------
  const posts = []; let signs = 0;
  // Słupek po prawej stronie jadącego w kierunku u, najbliżej jak się da od krawędzi jezdni.
  const sign = (kind, x, z, u, h, gap = 3) => {
    for (const extra of [0.55, 0.9, 1.4, 2.1]) {
      const px = x - u[1] * (h + extra), pz = z + u[0] * (h + extra);
      if (!inBox(px, pz, 2) || carriage(px, pz, 0.35) || blocked(px, pz, 0.4) || old(px, pz, 0.5) || trees(px, pz, 0.7) || posts.some((q) => Math.hypot(q[0] - px, q[1] - pz) < gap)) continue;
      posts.push([px, pz]); tile(px, pz)?.signs.push(cm(px), cm(pz), mrad(Math.atan2(-u[1], -u[0])), kind); signs++; return true;
    }
    return false;
  };
  const back = (r) => r.p.slice().reverse(), along = (p, s) => { for (let i = 1; i < p.length; i++) { const L = dist(p[i - 1], p[i]); if (s <= L || i === p.length - 1) { const u = dir(p[i - 1], p[i]); return [p[i - 1][0] + u[0] * s, p[i - 1][1] + u[1] * s, u]; } s -= L; } }, len = (p) => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);
  for (const e of plain) {
    if (e.t.crossing === 'traffic_signals' || e.t.crossing === 'unmarked' || e.t['crossing:markings'] === 'no') continue;
    const s = roadGrid.at(...e.p).filter((q) => !q.l.m && away(q, ...e.p) < 1.2)[0]; if (!s) continue;
    const u = dir(s.a, s.b); for (const d of s.l.o ? [1] : [1, -1]) { const w = [u[0] * d, u[1] * d]; sign(SIGNS.CROSSING, e.p[0] - w[0] * 2.9, e.p[1] - w[1] * 2.9, w, s.h); }
  }
  const named = new Map(); // węzeł → ulice, które się w nim spotykają
  for (const r of roads) if (r.n && !r.m) r.p.forEach((q) => { const k = `${cm(q[0])},${cm(q[1])}`; if (!named.has(k)) named.set(k, []); named.get(k).push(r); });
  for (const r of roads) {
    const L = len(r.p); if (L < 14) continue;
    for (const [p, dirOut] of [[r.p, 1], [back(r), -1]]) { // koniec linii p: dojazd do skrzyżowania
      const end = p.at(-1), other = roadGrid.at(...end).filter((q) => q.l !== r && !q.l.m && away(q, ...end) < 0.6);
      if (!other.length) continue;
      const cross = other.find((q) => { const u = dir(q.a, q.b), v = dir(p.at(-2), end); return Math.abs(u[0] * v[1] - u[1] * v[0]) > 0.6; });
      if (!cross) continue;
      if (r.m && !(r.o && dirOut < 0) && hash(...end) < 0.6) { const [x, z, u] = along(p, L - cross.h - 1.8); sign(hash(...end, 1) < 0.18 ? SIGNS.STOP : SIGNS.YIELD, x, z, u, r.h, 6); }
      if (r.n && r.o && !other.some((q) => q.l.n === r.n)) {
        const [x, z, u] = along(p, L - cross.h - 3);
        if (dirOut > 0) sign(SIGNS.NO_ENTRY, x, z, [-u[0], -u[1]], r.h, 6); else sign(SIGNS.ONEWAY, x, z, [-u[0], -u[1]], r.h, 6);
      }
    }
    if (r.m || !r.n) continue;
    if (L > 45) { const [x, z, u] = along(r.p, 20); sign(r.l >= 3 ? SIGNS.PRIORITY : hash(x, z) < 0.5 ? SIGNS.LIMIT30 : SIGNS.PAID, x, z, u, r.h, 40); }
    for (let s = 60 + 40 * hash(...r.p[0]); s < L - 20; s += 110) { const [x, z, u] = along(r.p, s); sign(SIGNS.NO_STOPPING, x, z, u, r.h, 25); }
  }
  for (const a of parks) { const r = a.r[0], w = a.bb[2] - a.bb[0] + a.bb[3] - a.bb[1]; if (w < 20) continue; const i = Math.floor(hash(...r[0]) * r.length), P = r[i], Q = r[(i + 1) % r.length], u = dir(Q, P); sign(SIGNS.PARKING, (P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, u, 0, 32); }
  for (const w of paths) if (w.k === 'c' && len(w.p) > 25) { const [x, z, u] = along(w.p, 2.5); sign(SIGNS.BIKES, x, z, u, w.h - 0.2, 20); }

  // ---------- 8. tablice z nazwami ulic na narożnikach ----------
  const streets = [], id = (n) => { let i = streets.indexOf(n); if (i < 0) i = streets.push(n) - 1; return i; }, done = [];
  for (const list of named.values()) {
    const names = [...new Set(list.map((r) => r.n))]; if (names.length < 2) continue;
    const at = (r) => { const q = r.p.reduce((b, v, i) => (dist(v, P) < dist(r.p[b], P) ? i : b), 0), u = dir(r.p[Math.max(0, q - 1)], r.p[Math.min(r.p.length - 1, q + 1)]); return Math.atan2(u[1], u[0]); };
    const any = list.find((r) => r.n === names[0]), P = any.p.find((q) => list.every((r) => r.p.some((v) => dist(v, q) < 0.02))) ?? any.p[0], key = names.slice(0, 2).sort().join('|');
    if (done.filter((d) => d.key === key).some((d) => Math.hypot(d.x - P[0], d.z - P[1]) < 34)) continue;
    const a = at(any), b = at(list.find((r) => r.n === names[1])); let n = 0, prev = null;
    for (let R = 4; R < 22 && n < 2; R += 0.7) for (let k = 0; k < 24 && n < 2; k++) {
      const t = (k / 24) * 6.283 + hash(...P) * 6, x = P[0] + Math.cos(t) * R, z = P[1] + Math.sin(t) * R;
      if (!inBox(x, z, 3) || carriage(x, z, 0.55) || !carriage(x, z, 1.8) || blocked(x, z, 0.7) || old(x, z, 0.8) || trees(x, z, 1) || !fresh(x, z, 1) || posts.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.6) || (prev && Math.hypot(prev[0] - x, prev[1] - z) < 14) || gateGrid.at(x, z).some((g) => Math.hypot(g.x - x, g.z - z) < g.half)) continue;
      prev = [x, z]; posts.push(prev); n++; tile(x, z)?.plates.push(cm(x), cm(z), mrad(a), id(names[0]), mrad(b), id(names[1]));
      const bin = [x - Math.cos(t) * -1.4, z - Math.sin(t) * -1.4]; if (hash(x, z) < 0.6 && free(...bin, 0.25)) put(PROP.BIN, ...bin, a, 0.42, 0.25);
    }
    if (n) done.push({ key, x: P[0], z: P[1] });
  }

  // ---------- 9. zejścia pod ziemię (schody z OSM łączące poziom 0 z −1) ----------
  const tops = [], surface = new Set(elements.filter((e) => e.type === 'way' && /^(footway|pedestrian|path)$/.test(e.tags?.highway) && !(Number(e.tags.layer) < 0) && !e.tags.tunnel && !/-/.test(e.tags.level ?? '') && e.tags.indoor !== 'yes').flatMap((e) => e.nodes));
  for (const e of elements) {
    const t = e.tags; if (t?.highway !== 'steps' || t.indoor === 'yes' || t.covered === 'yes' && t.tunnel === 'building_passage') continue;
    const lv = t.level === undefined ? null : String(t.level).split(';').map(Number);
    if (lv ? !(lv.length > 1 && Math.max(...lv) === 0 && Math.min(...lv) < 0) : !(Number(t.layer) < 0 && surface.has(t.incline === 'up' ? e.nodes.at(-1) : e.nodes[0]))) continue;
    const p = e.nodes.map((q) => nodes.get(q)).filter(Boolean); if (p.length < 2) continue;
    if (t.incline === 'up') p.reverse(); else if (t.incline !== 'down') continue; // p[0] = góra schodów
    const L = len(p), d = dir(p[0], along(p, Math.min(L, 6)).slice(0, 2)); if (L < 2.5 || !inBox(...p[0], 6)) continue;
    tops.push({ p: p[0], d, w: ENTRANCE_WIDTH });
  }
  const gone = []; let entrances = 0;
  for (const s of tops) {
    if (gone.some((q) => Math.hypot(q[0] - s.p[0], q[1] - s.p[1]) < 7)) continue;
    for (const L of [6.4, 5, 4]) {
      const cx = s.p[0] + s.d[0] * (L / 2 + 0.2), cz = s.p[1] + s.d[1] * (L / 2 + 0.2), test = []; for (let u = -L / 2 - 0.2; u <= L / 2 + 0.21; u += 0.8) for (const v of [-s.w / 2 - 0.2, -s.w / 4, 0, s.w / 4, s.w / 2 + 0.2]) test.push([cx + s.d[0] * u - s.d[1] * v, cz + s.d[1] * u + s.d[0] * v]);
      const kerb = (x, z) => gateGrid.at(x, z).some((g) => Math.hypot(g.x - x, g.z - z) < 2.5);
      if (test.some(([x, z]) => carriage(x, z, 0.7) || blocked(x, z, 1.0) || old(x, z, 0.75) || !fresh(x, z, 1.2) || kerb(x, z) || railGrid.at(x, z).some((q) => away(q, x, z) < 2.2))) continue;
      const metro = METRO.some((m) => Math.hypot(m[0] - cx, m[1] - cz) < 150);
      props.push([metro ? PROP.METRO : PROP.UNDERPASS, cx, cz, Math.atan2(s.d[1], s.d[0]), L]); for (const q of test) solid.push([...q, 0.2]); entrances++; gone.push(s.p); break;
    }
  }

  // ---------- 10. donice na deptakach ----------
  for (const w of paths) if (w.k === 'f' && w.h >= 2.5 && !w.x) {
    let carry = 8, side = 1;
    for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], L = dist(a, w.p[i]), [ux, uz] = dir(a, w.p[i]); for (; carry < L; carry += 13) { side = -side; const o = side * (w.h - 0.9), x = a[0] + ux * carry - uz * o, z = a[1] + uz * carry + ux * o; if (hash(x, z) < 0.75 && free(x, z, 0.6)) put(PROP.PLANTER, x, z, Math.atan2(uz, ux), hash(x, z, 1) < 0.5 ? 1.1 : 1.8, 0.6); } carry -= L; }
  }
  for (const [k, x, z, a, L] of props) tile(x, z)?.props.push(k, cm(x), cm(z), mrad(a), cm(L));
  return { streets, report: { kerbs: Math.round(length), corners, tactile: tact.length, covers, signs, plates: posts.length - signs, entrances, metro: props.filter((p) => p[0] === PROP.METRO).length, extra: props.length } };
}
