// Poziom ulicy: krawężniki z obniżeniami, pasy dotykowe, włazy i kratki, znaki, tablice z nazwami ulic, wejścia do przejść podziemnych.
// Miejsca przejść, schodów, sygnalizacji i wypożyczalni pochodzą z OSM; reszta jest wymyślona, ale powtarzalna.
import { sciezka } from './sciezka.js';
import { PROP, ENTRANCE_WIDTH } from './props.js';
import { distToSegment, inPolygon, signedArea, bounds } from '../geo/polygon.js';
import { boxGrid, pointGrid } from '../geo/grid.js';
import { EXITS } from '../underground/przejscie.js';
import { roadField, roundCorners, simplify, toRing } from './kerbs.js';

export const COVER = { GRATE: 0, MANHOLE: 1, TELECOM: 2, VALVE: 3, SWITCH: 5, DRAIN: 6 }; // 4 zajmuje pas dotykowy
export const SIGNS = { CROSSING: 0, YIELD: 1, STOP: 2, PRIORITY: 3, ONEWAY: 4, NO_ENTRY: 5, NO_STOPPING: 6, PARKING: 7, LIMIT30: 8, BIKES: 9, PAID: 10, SUBWAY: 11 };
export const GROUND = { BASE: 0, SLAB: 1, SETT: 2, GRASS: 3, CYCLE: 4 }; // nawierzchnia za krawężnikiem
const KERB = { road: 0.12, minor: 0.06, low: 0.015 };
const SEDUM = [[-492, -70], [-350, 300]]; // środek torowiska al. Jana Pawła II: rozchodnik ułożony w 2022 r. (docs/referencje-ulice.md)
const MARSZ = [[172, -354], [240, -165], [302, 0], [350, 185]]; // oś Marszałkowskiej między Świętokrzyską a rondem Dmowskiego
const METRO = [[321, 200], [157, -356], [-526, -133]]; // Centrum, Świętokrzyska, Rondo ONZ

const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const hash = (x, z, k = 0) => { const s = Math.sin(Math.round(x * 10) * 12.9898 + Math.round(z * 10) * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dir = (a, b) => { const L = dist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };

export function streetscape({ tiles, elements, nodes, blocked, box }) {
  const all = [...tiles.values()], roads = all.flatMap((t) => t.roads.map((r) => ({ ...r, p: pts(r.p), h: r.w / 200, out: r }))), paths = all.flatMap((t) => t.paths.map((p) => ({ ...p, p: pts(p.p), h: p.w / 200 })));
  const areas = all.flatMap((t) => t.areas.map((a) => ({ k: a.k, r: a.r.map(pts) }))).map((a) => ({ ...a, bb: bounds(a.r[0]) })), parks = areas.filter((a) => a.k === 'parking');
  const cut = (list) => list.flatMap((l) => l.p.slice(1).map((q, i) => ({ a: l.p[i], b: q, h: l.h, l })));
  const segBox = (s) => [Math.min(s.a[0], s.b[0]) - s.h, Math.min(s.a[1], s.b[1]) - s.h, Math.max(s.a[0], s.b[0]) + s.h, Math.max(s.a[1], s.b[1]) + s.h];
  const roadSegs = cut(roads), roadGrid = boxGrid(roadSegs, segBox, 4, 20), pathGrid = boxGrid(cut(paths), segBox, 3, 20), areaGrid = boxGrid(areas, (a) => a.bb, 1, 20), parkGrid = boxGrid(parks, (a) => a.bb, 4, 20);
  const railGrid = boxGrid(cut(all.flatMap((t) => t.rails.map((r) => ({ p: pts(r), h: 1.6 })))), segBox, 1, 20);
  const away = (s, x, z) => distToSegment(x, z, s.a[0], s.a[1], s.b[0], s.b[1]);
  const inBox = (x, z, m = 1) => x > box.minX + m && x < box.maxX - m && z > box.minZ + m && z < box.maxZ - m;
  const tile = (x, z) => { const k = `${Math.floor(x / T)},${Math.floor(z / T)}`; return tiles.get(k); }, T = 200;
  for (const t of all) Object.assign(t, { kerbs: [], fills: [], fillers: [], sedum: [], covers: [], tact: [], signs: [], plates: [] });
  const cm = (v) => Math.round(v * 100), mrad = (v) => Math.round(v * 1000);
  { // ławki i latarnie rozstawione wzdłuż chodników nie znają torów: ze skrajni tramwaju znikają
    const onRail = (x, z, m) => railGrid.at(x, z).some((q) => away(q, x, z) < m), sift = (l, n, bad) => { const o = []; for (let i = 0; i < l.length; i += n) if (!bad(l, i)) o.push(...l.slice(i, i + n)); return o; };
    for (const t of all) { t.props = sift(t.props, 5, (l, i) => l[i] === PROP.BENCH && onRail(l[i + 1] / 100, l[i + 2] / 100, 2)); t.lamps = sift(t.lamps, 3, (l, i) => onRail(l[i] / 100, l[i + 1] / 100, 1.5)); }
  }

  // ---------- 1. brzeg jezdni: suma dróg i parkingów, wygładzona w kerbs.js ----------
  // Zmiana liczby pasów: zamiast okrągłego końca szerszej jezdni jest klin prowadzący do węższej.
  const nodesAt = new Map(), at2 = (p) => `${cm(p[0])},${cm(p[1])}`, wedges = []; let tapers = 0;
  for (const r of roads) if (!r.m) r.p.forEach((q, i) => { const k = at2(q); if (!nodesAt.has(k)) nodesAt.set(k, []); nodesAt.get(k).push({ r, e: i === 0 ? 0 : i === r.p.length - 1 ? 1 : -1 }); });
  for (const list of nodesAt.values()) {
    if (list.length !== 2 || list.some((q) => q.e < 0) || list[0].r === list[1].r) continue; const [A, B] = list[0].r.h >= list[1].r.h ? list : [list[1], list[0]], line = (q) => (q.e ? q.r.p.slice().reverse() : q.r.p), a = line(A), b = line(B), u = dir(a[1], a[0]), v = dir(b[0], b[1]);
    if (A.r.h - B.r.h < 0.1 || u[0] * v[0] + u[1] * v[1] < 0.94) continue; const total = b.slice(1).reduce((s, q, i) => s + dist(b[i], q), 0), L = Math.min(total * 0.9, Math.max(3, 7 * (A.r.h - B.r.h))), left = [], right = []; if (L < 0.5) continue;
    const put = (p, n, h) => { left.push([p[0] + n[0] * h, p[1] + n[1] * h]); right.unshift([p[0] - n[0] * h, p[1] - n[1] * h]); }; let s = 0;
    for (let i = 1; i < b.length && s < L; i++) { const d = dir(b[i - 1], b[i]), n = [-d[1], d[0]], D = dist(b[i - 1], b[i]), h = (q) => B.r.h + (A.r.h - B.r.h) * (1 - q / L); if (i === 1) put(b[0], n, A.r.h); const e = Math.min(D, L - s); put([b[i - 1][0] + d[0] * e, b[i - 1][1] + d[1] * e], n, h(s + e)); s += D; }
    const ring = [...left, ...right]; A.r.flat = (A.r.flat ?? 0) | (A.e ? 2 : 1); A.r.out.f = A.r.flat; wedges.push({ r: [ring], bb: bounds(ring) }); tile(...b[0])?.fillers.push(ring.flatMap((q) => [cm(q[0]), cm(q[1])])); tapers++;
  }
  // Zatoka postojowa równoległa do drogi wewnętrznej leży w OSM nawet 4 m od niej. To jeden asfalt, więc dostaje prosty pas; samo zalewanie szczelin dawało tu falisty krawężnik na środku jezdni (aleja Dulębianki).
  const lawns = boxGrid(areas.filter((a) => a.k === 'grass' || a.k === 'pitch' || a.k === 'water'), (a) => a.bb, 1, 20); let joined = 0;
  for (const park of parks) { const R = park.r[0], S = Math.sign(signedArea(R)); for (let i = 0; i < R.length; i++) {
    const a = R[i], b = R[(i + 1) % R.length], L = dist(a, b); if (L < 6) continue; const e = dir(a, b), n = [e[1] * S, -e[0] * S], seen = new Set(), at = (t, q) => [a[0] + e[0] * t + n[0] * q, a[1] + e[1] * t + n[1] * q];
    for (let t = 0; t <= L; t += 4) for (const s of roadGrid.at(...at(t, 3))) { if (!s.l.m || seen.has(s)) continue; seen.add(s); const d = dir(s.a, s.b); if (Math.abs(d[0] * e[1] - d[1] * e[0]) > 0.1) continue;
      const to = (p) => [(p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1], (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1] - s.h]; let A = to(s.a), B = to(s.b); if (A[0] > B[0]) [A, B] = [B, A]; const lo = Math.max(0, A[0]), hi = Math.min(L, B[0]); if (hi - lo < 3) continue;
      const g = (t) => A[1] + ((B[1] - A[1]) * (t - A[0])) / (B[0] - A[0] || 1), g0 = g(lo), g1 = g(hi); if (Math.min(g0, g1) < 0.4 || Math.max(g0, g1) > 4.4) continue;
      let ok = true; for (let t = lo; t <= hi && ok; t += 1) for (const q of [0.25, 0.5, 0.75]) { const [x, z] = at(t, g(t) * q); if (lawns.at(x, z).some((o) => inPolygon(x, z, o.r)) || pathGrid.at(x, z).some((o) => !o.l.x && away(o, x, z) < 0.8 && Math.abs((o.b[0] - o.a[0]) * e[0] + (o.b[1] - o.a[1]) * e[1]) > 0.8 * dist(o.a, o.b))) { ok = false; break; } } if (!ok) continue;
      const ring = [at(lo, -0.2), at(hi, -0.2), at(hi, g1 + 0.25), at(lo, g0 + 0.25)]; if (signedArea(ring) < 0) ring.reverse(); wedges.push({ r: [ring], bb: bounds(ring) }); tile(...ring[0])?.fillers.push(ring.flatMap((q) => [cm(q[0]), cm(q[1])])); joined++; } } }
  const wedgeGrid = boxGrid(wedges, (a) => a.bb, 4, 20), greens = areas.filter((a) => a.k === 'grass' || a.k === 'pitch' || a.k === 'water'), greenGrid = boxGrid(greens, (a) => a.bb, 4, 20);
  const slabs = all.flatMap((t) => t.slabs.map((q) => { const r = [pts(q.r)]; return { r, bb: bounds(r[0]) }; })), slabGrid = boxGrid(slabs, (a) => a.bb, 4, 20);
  for (const s of roadSegs) { const i = s.l.p.indexOf(s.a); s.cut = [i === 0 && s.l.flat & 1, s.b === s.l.p.at(-1) && s.l.flat & 2]; }
  const reach = (s, x, z) => { const L = dist(s.a, s.b) || 1e-6, ux = (s.b[0] - s.a[0]) / L, uz = (s.b[1] - s.a[1]) / L, u = (x - s.a[0]) * ux + (z - s.a[1]) * uz, over = u < 0 ? -u : u - L; if (over > 0 && s.cut[u < 0 ? 0 : 1]) return Math.hypot(over, Math.max(0, Math.abs((z - s.a[1]) * ux - (x - s.a[0]) * uz) - s.h)); return away(s, x, z) - s.h; };
  const raw = (x, z) => { let d = 4; for (const s of roadGrid.at(x, z)) d = Math.min(d, reach(s, x, z)); for (const a of parkGrid.at(x, z)) d = Math.min(d, toRing(x, z, a.r)); for (const a of wedgeGrid.at(x, z)) d = Math.min(d, toRing(x, z, a.r)); return d; };
  const field = roadField({ box, raw, busy: (x, z) => roadGrid.at(x, z).length > 0 || parkGrid.at(x, z).length > 0,
    gap: (x, z) => (parkGrid.at(x, z).some((a) => x > a.bb[0] - 2 && x < a.bb[2] + 2 && z > a.bb[1] - 2 && z < a.bb[3] + 2 && toRing(x, z, a.r) < 1.9) ? 1.75 : 0.45), // szczelina między zatoką a jezdnią jest wąska, więc należy do jezdni
    hold: (x, z) => greenGrid.at(x, z).some((a) => inPolygon(x, z, a.r)) || slabGrid.at(x, z).some((a) => inPolygon(x, z, a.r)) || railGrid.at(x, z).some((s) => away(s, x, z) < 1.6) || pathGrid.at(x, z).some((s) => s.l.x && away(s, x, z) < 1),
    keep: (x, z) => { let d = 4; for (const g of [greenGrid, slabGrid]) for (const a of g.at(x, z)) if (x > a.bb[0] - 4 && x < a.bb[2] + 4 && z > a.bb[1] - 4 && z < a.bb[3] + 4) d = Math.min(d, toRing(x, z, a.r)); return d; } });
  const carriage = (x, z, m = 0) => field.field(x, z) < m, patches = field.patches();
  for (const r of patches) tile(...r[0])?.fillers.push(r.flatMap((q) => [cm(q[0]), cm(q[1])]));
  // Podrzędna krawędź (niższy krawężnik, bez ścieku): bliżej drogi wewnętrznej lub parkingu niż ulicy.
  const lesser = (x, z) => { let a = 9, b = 9; for (const s of roadGrid.at(x, z)) if (s.l.m) b = Math.min(b, reach(s, x, z)); else a = Math.min(a, reach(s, x, z)); for (const q of parkGrid.at(x, z)) b = Math.min(b, toRing(x, z, q.r)); return b < a - 0.05; };

  // ---------- 2. wyokrąglone narożniki i podział na odcinki ----------
  const things = pointGrid([...all.flatMap((t) => { const o = []; for (let i = 0; i < t.trees.length; i += 2) o.push([t.trees[i] / 100, t.trees[i + 1] / 100]); for (const k of ['lamps', 'parkLamps', 'cars']) for (let i = 0; i < t[k].length; i += 3) o.push([t[k][i] / 100, t[k][i + 1] / 100]); for (let i = 0; i < t.props.length; i += 5) o.push([t.props[i + 1] / 100, t.props[i + 2] / 100]); return o; })]);
  const edge = (x, z, ux, uz) => inBox(x, z) && !blocked(x - uz * 0.1, z + ux * 0.1, 0) && !blocked(x + uz * 0.05, z - ux * 0.05, 0) && !railGrid.at(x, z).some((s) => away(s, x, z) < s.h);
  const chains = [], steps = []; let corners = 0;
  for (const line of field.lines()) {
    if (line.length < 4) continue;
    const { p, arcs } = roundCorners(simplify(line, 0.05), (P) => (lesser(...P) ? 2.5 : 6), (P, m, g) => !blocked(m[0], m[1], 1.2) && !things((P[0] + m[0]) / 2, (P[1] + m[1]) / 2, g * 0.7 + 0.6));
    for (const { P, arc } of arcs) { const A = arc[0], B = arc.at(-1), t = Math.sign((P[0] - A[0]) * (B[1] - P[1]) - (P[1] - A[1]) * (B[0] - P[0])); if (t > 0 && inBox(...P)) { corners++; tile(...P)?.fills.push(...[P, A, B].flatMap((q) => [cm(q[0]), cm(q[1])])); } }
    let run = null; const parts = [], start = (a) => { run = { p: [a], minor: 0, n: 0 }; parts.push(run); };
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], L = dist(a, b); if (L < 0.005) continue; const [ux, uz] = dir(a, b), at = (s) => [a[0] + ux * s, a[1] + uz * s], n = Math.max(1, Math.ceil(L / 0.3)), ok = (s) => edge(...at(s), ux, uz);
      const cutAt = (lo, hi) => { const v = ok(lo); for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (ok(m) === v) lo = m; else hi = m; } return (lo + hi) / 2; };
      for (let k = 0; k < n; k++) {
        const s = ((k + 0.5) / n) * L, prev = k ? s - L / n : 0, now = ok(s);
        if (now && !run) start(at(k ? cutAt(prev, s) : 0)); if (!now && run) { if (k) run.p.push(at(cutAt(prev, s))); run = null; } if (!now) continue;
        const less = lesser(...at(s)) ? 1 : 0; if (run.n && less !== run.minor && L / n > 0.1) { const q = at(k ? s - L / n / 2 : 0); if (dist(run.p.at(-1), q) > 0.01) run.p.push(q); steps.push(q); start(q); } run.minor = less; run.n++;
      }
      if (run) run.p.push(b);
    }
    if (parts.length > 1 && run && dist(parts[0].p[0], p[0]) < 0.01 && dist(run.p.at(-1), p.at(-1)) < 0.01 && dist(p[0], p.at(-1)) < 0.01 && run.minor === parts[0].minor) { parts[0].p.unshift(...run.p.slice(0, -1)); parts.pop(); } // obrys jest zamknięty, więc początek i koniec to ten sam krawężnik
    for (const q of parts) { let L = 0; for (let i = 1; i < q.p.length; i++) L += dist(q.p[i - 1], q.p[i]); if (L > 0.6) chains.push({ p: q.p, minor: !!q.minor }); }
  }
  const stepGrid = boxGrid(steps, (q) => [q[0], q[1], q[0], q[1]], 2, 10);

  // ---------- 2a. ścieżki przez trawnik i drogi rowerowe poza jezdnią (e), czerwone przejazdy między krawężnikami (r): przedziały wzdłuż linii w cm ----------
  const lawn = (x, z) => areaGrid.at(x, z).some((a) => (a.k === 'grass' || a.k === 'pitch') && inPolygon(x, z, a.r)), rails = (x, z, m = 1.5) => railGrid.at(x, z).some((s) => away(s, x, z) < m);
  for (const t of all) for (const w of t.paths) {
    if (w.k === 'f' && (w.x || w.s)) continue; const p = pts(w.p), out = [], on = w.k === 'c' && !w.x ? (x, z) => !carriage(x, z, -0.1) : w.x ? (x, z) => carriage(x, z, 0.02) || rails(x, z) : lawn; let s0 = 0, from = -1, total = 0;
    for (let i = 1; i < p.length; i++) { const L = dist(p[i - 1], p[i]), [ux, uz] = dir(p[i - 1], p[i]), n = Math.max(1, Math.ceil(L / 0.2)); for (let k = 0; k < n; k++) { const s = ((k + 0.5) * L) / n, now = on(p[i - 1][0] + ux * s, p[i - 1][1] + uz * s), at = s0 + (k * L) / n; if (now && from < 0) from = at; if (!now && from >= 0) { out.push([from, at]); from = -1; } } s0 += L; }
    if (from >= 0) out.push([from, s0]); const joined = []; for (const o of out) if (joined.length && o[0] - joined.at(-1)[1] < 1.2) joined.at(-1)[1] = o[1]; else joined.push(o);
    const list = joined.filter(([a, b]) => b - a > 0.6).flatMap(([a, b]) => [cm(a), cm(b)]); if (list.length || w.k === 'c') w[w.x ? 'r' : 'e'] = list;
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
      gates.push({ x: a[0] + d[0] * t, z: a[1] + d[1] * t, half: w.k === 'c' ? w.h + 0.2 : w.x ? 2.1 : w.h + 0.1, n, u, w, steep: Math.abs(x) / (L * Math.hypot(...e)), into: Math.atan2(-d[1] * walk, -d[0] * walk) });
    }
  }
  const gateGrid = boxGrid(gates, (g) => [g.x, g.z, g.x, g.z], 6, 10);
  const lowered = (x, z) => { let k = 1; for (const g of gateGrid.at(x, z)) { const d = Math.hypot(g.x - x, g.z - z) - g.half; k = Math.min(k, Math.max(0, Math.min(1, d / 1.1))); } return k; };

  const rise = (x, z, H) => { if (H > KERB.minor) for (const q of stepGrid.at(x, z)) H = Math.min(H, KERB.minor + 0.06 * dist(q, [x, z])); return H; }; // wysoki krawężnik schodzi łagodnie do niskiego

  // ---------- 4. zapis: [podrzędna?, a potem czwórki dx, dz, wysokość, nawierzchnia za krawężnikiem] ----------
  const groundAt = (x, z) => {
    let walk = false; for (const s of pathGrid.at(x, z)) if (away(s, x, z) < s.h) { if (s.l.k === 'c') return GROUND.CYCLE; walk = true; }
    let lawn = false; for (const a of areaGrid.at(x, z)) if (inPolygon(x, z, a.r)) { if (a.k === 'plaza') return GROUND.SETT; if (a.k === 'grass' || a.k === 'pitch') lawn = true; } return lawn ? walk ? GROUND.SLAB : GROUND.GRASS : GROUND.BASE; // chodnik ma fakturę tła, płyty tylko przez trawnik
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
      for (let k = 0; k <= n; k++) { const s = (L * k) / n, x = a[0] + ux * s, z = a[1] + uz * s, m = Math.min(L, s + L / n / 2); o.push([x, z, KERB.low + (rise(x, z, H) - KERB.low) * lowered(x, z), groundAt(a[0] + ux * m - uz * 0.4, a[1] + uz * m + ux * 0.4), s0 + s, ux, uz]); if (!c.minor && s > 0 && k < n) spots.push({ x, z, ux, uz, s: s0 + s, h: o.at(-1)[2], g: o.at(-1)[3], c }); }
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
  const free = (x, z, r) => inBox(x, z, 4) && !rails(x, z, 1.8 + r) && !carriage(x, z, r + 0.1) && !blocked(x, z, r + 1.1) && !old(x, z, r + 1.1) && fresh(x, z, r + 1.3) && !trees(x, z, r + 0.5) && !gateGrid.at(x, z).some((g) => Math.hypot(g.x - x, g.z - z) < g.half + 0.6);
  const put = (type, x, z, a, len, r) => { props.push([type, x, z, a, len]); solid.push([x, z, r]); };
  const tact = [];
  for (const g of gates) {
    if (!g.w.x || g.w.k === 'c' || g.steep < 0.55) continue;
    const at = (d, s = 0) => [g.x + g.n[0] * d + g.u[0] * s, g.z + g.n[1] * d + g.u[1] * s];
    if (!noTact(g.x, g.z, 7) && !tact.some((q) => Math.hypot(q[0] - g.x, q[1] - g.z) < 2.5) && [-1.9, 0, 1.9].every((s) => !carriage(...at(0.6, s)) && !carriage(...at(1.3, s)) && !blocked(...at(0.92, s), 0.1))) { tact.push([g.x, g.z]); const q = at(0.92); tile(...q)?.tact.push(cm(q[0]), cm(q[1]), mrad(Math.atan2(g.u[1], g.u[0])), 400); }
    if (lights(g.x, g.z, 11)) for (const s of [2.5, -2.5]) { const q = at(0.75, s); if (!inBox(...q, 3) || rails(...q, 1.7) || carriage(...q, 0.3) || blocked(...q, 0.7) || old(...q, 0.9) || !fresh(...q, 4)) continue; put(PROP.PEDSIG, ...q, g.into, 0.2, 0.1); break; }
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
    let carry = 9 + 20 * hash(...r.p[0]); const lanes = Math.max(1, r.l || (r.o ? 1 : 2));
    for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], [ux, uz] = dir(a, r.p[i]), L = dist(a, r.p[i]); for (; carry < L; carry += 16 + 22 * hash(a[0] + carry, a[1], 6)) { // studzienki w nierównych odstępach i na różnych pasach, przy części z nich mały zawór wodociągowy
      const h = hash(a[0], a[1] + carry, 7), lane = Math.floor(h * lanes), o = -r.h + (2 * r.h * (lane + 0.5)) / lanes + 0.25 + 0.5 * (hash(a[0] - carry, a[1], 8) - 0.5), at = (s, t) => [a[0] + ux * (carry + s) - uz * (o + t), a[1] + uz * (carry + s) + ux * (o + t)], p = at(0, 0), v = at(1.7, h > 0.5 ? 0.6 : -0.6);
      if (inBox(...p)) cover(COVER.MANHOLE, ...p, Math.atan2(uz, ux)); if ((h * 7.3) % 1 < 0.4 && inBox(...v)) cover(COVER.VALVE, ...v, Math.atan2(uz, ux)); } carry -= L; }
  }

  // ---------- 6a. tory: zwrotnice, odwodnienia i torowisko z rozchodnikiem ----------
  const lines = all.flatMap((t) => t.rails.map(pts)), forks = new Map();
  for (const l of lines) l.forEach((q, i) => { const k = at2(q); if (!forks.has(k)) forks.set(k, { p: q, in: [], out: [] }); if (i) forks.get(k).in.push(dir(l[i - 1], q)); if (i < l.length - 1) forks.get(k).out.push(dir(q, l[i + 1])); });
  const spread = (list) => list.length > 1 && list.some((v) => list.some((w) => v[0] * w[0] + v[1] * w[1] < 0.9999)); let switches = 0;
  for (const f of forks.values()) for (const [list, k] of [[f.out, -1], [f.in, 1]]) if (spread(list)) { const u = list[0], a = Math.atan2(u[1], u[0]); if (!inBox(...f.p, 6)) continue; cover(COVER.SWITCH, f.p[0] + u[0] * k * 1.4, f.p[1] + u[1] * k * 1.4, a); cover(COVER.DRAIN, f.p[0] + u[0] * k * 5, f.p[1] + u[1] * k * 5, a); switches++; }
  // Zielone torowisko al. Jana Pawła II: od ronda ONZ do Dworca Centralnego; płyty zostają przy peronach, na przejściach i skrzyżowaniach.
  const [GA, GB] = SEDUM, GL = dist(GA, GB), gu = dir(GA, GB); let green = 0;
  const lush = (x, z) => { const s = (x - GA[0]) * gu[0] + (z - GA[1]) * gu[1], d = Math.abs((z - GA[1]) * gu[0] - (x - GA[0]) * gu[1]); return s > 0 && s < GL && d < 24 && field.raw(x, z) > 0.5 && !pathGrid.at(x, z).some((q) => away(q, x, z) < q.h + 1) && !slabGrid.at(x, z).some((q) => toRing(x, z, q.r) < 2.5); };
  for (const t of all) for (const l of t.rails.map(pts)) { let run = []; // w kaflu szyn, bo inny kafel przykryłby ją swoimi płytami
    const flush = () => { if (run.length > 6) { t.sedum.push({ w: 340, p: simplify(run, 0.02).flatMap((q) => [cm(q[0]), cm(q[1])]) }); green += run.length * 0.5; } run = []; }; for (let i = 1; i < l.length; i++) { const L = dist(l[i - 1], l[i]), [ux, uz] = dir(l[i - 1], l[i]), n = Math.max(1, Math.round(L / 0.5)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const q = [l[i - 1][0] + (ux * L * k) / n, l[i - 1][1] + (uz * L * k) / n]; if (lush(...q)) run.push(q); else flush(); } } flush(); }
  for (const l of lines) { let carry = 20 + 30 * hash(...l[0]); for (let i = 1; i < l.length; i++) { const L = dist(l[i - 1], l[i]), [ux, uz] = dir(l[i - 1], l[i]); for (; carry < L; carry += 58) { const x = l[i - 1][0] + ux * carry, z = l[i - 1][1] + uz * carry; if (inBox(x, z, 4) && !lush(x, z)) cover(COVER.DRAIN, x, z, Math.atan2(uz, ux)); } carry -= L; } }

  // Perony przy szynach kafla, choćby zapisane w sąsiednim: słupy trakcji (wires.js) mają je omijać.
  for (const t of all) { const near = slabs.filter((q) => t.rails.some((r) => pts(r).some((p, i, l) => i && q.r[0].some((v) => distToSegment(...v, ...l[i - 1], ...p) < 4)))); if (near.length) t.guard = near.map((q) => q.r[0].flatMap((v) => [cm(v[0]), cm(v[1])])); }

  // ---------- 7. znaki ----------
  const posts = []; let signs = 0;
  // Słupek po prawej stronie jadącego w kierunku u, najbliżej jak się da od krawędzi jezdni.
  const sign = (kind, x, z, u, h, gap = 3) => {
    for (const extra of [0.55, 0.9, 1.4, 2.1]) {
      const px = x - u[1] * (h + extra), pz = z + u[0] * (h + extra);
      if (!inBox(px, pz, 2) || rails(px, pz, 1.8) || carriage(px, pz, 0.35) || blocked(px, pz, 0.4) || old(px, pz, 0.5) || trees(px, pz, 0.7) || posts.some((q) => Math.hypot(q[0] - px, q[1] - pz) < gap)) continue;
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
      if (!inBox(x, z, 3) || rails(x, z, 2) || carriage(x, z, 0.55) || !carriage(x, z, 1.8) || blocked(x, z, 0.7) || old(x, z, 0.8) || trees(x, z, 1) || !fresh(x, z, 1) || posts.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.6) || (prev && Math.hypot(prev[0] - x, prev[1] - z) < 14) || gateGrid.at(x, z).some((g) => Math.hypot(g.x - x, g.z - z) < g.half)) continue;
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
  // ---------- 10a. Marszałkowska od Świętokrzyskiej do ronda Dmowskiego: zwykłe wyposażenie pasa przy krawężniku ----------
  // OSM nie zna tu większości koszy, stojaków i słupków. Rozstawienie jest wymyślone, ale trzyma się pasa 0,5–1,3 m od jezdni, z dala od osi chodników i przejść.
  let avenue = 0; const near = (x, z) => MARSZ.some((q, i) => i && distToSegment(x, z, ...MARSZ[i - 1], ...q) < 34) && z > MARSZ[0][1] && z < MARSZ.at(-1)[1];
  const soil = (x, z, m) => greenGrid.at(x, z).some((a) => toRing(x, z, a.r) < m), track = boxGrid(cut(all.flatMap((t) => t.rails.map((r) => ({ p: pts(r), h: 1.6 })))), segBox, 9, 20); // trawniki, z których flowers.js robi rabaty; torowisko z pasem dzielącym
  const clear = (x, z, r) => free(x, z, r) && !soil(x, z, r + 0.05) && !track.at(x, z).some((s) => away(s, x, z) < (r < 0.3 ? 4 : 8)) && !pathGrid.at(x, z).some((s) => !s.l.x && away(s, x, z) < Math.min(s.h, r + 0.75));
  const strips = new Map(); for (const q of spots) if (q.h >= 0.1 && q.g !== GROUND.GRASS && q.g !== GROUND.CYCLE && near(q.x, q.z)) { if (!strips.has(q.c)) strips.set(q.c, []); strips.get(q.c).push(q); }
  for (const [kind, gap, first] of [['stojaki', 120, 40], ['ławka', 62, 18], ['donica', 84, 60], ['kosz', 38, 6]]) for (const [c, list] of strips) {
    let next = first * (0.5 + hash(...c.p[0], 6));
    for (const q of list) {
      if (q.s < next) continue;
      const a = Math.atan2(q.uz, q.ux), at = (d, u = 0) => [q.x - q.uz * d + q.ux * u, q.z + q.ux * d + q.uz * u];
      if (kind === 'stojaki') { // pięć pałąków w rzędzie, prostopadle do jezdni
        const row = [-1.8, -0.9, 0, 0.9, 1.8].map((u) => at(1.15, u)); if (!row.every((w) => clear(...w, 0.35))) continue; for (const w of row) put(PROP.RACK, ...w, a + Math.PI / 2, 0.9, 0.3); avenue += 5;
      } else {
        const [type, d, len, r] = kind === 'ławka' ? [PROP.BENCH, 1.0, 2, 0.4] : kind === 'donica' ? [PROP.PLANTER, 1.15, 1.8, 0.6] : [PROP.BIN, 0.75, 0.42, 0.25], w = at(d); // ławka stoi tyłem do jezdni
        if (!(r > 0.3 ? [-0.7, 0, 0.7] : [0]).every((u) => clear(...at(d, u), r))) continue; put(type, ...w, a, len, r); if (r > 0.3) for (const u of [-0.8, 0.8]) solid.push([...at(d, u), r]); avenue++;
      }
      next = q.s + gap * (0.85 + 0.3 * hash(q.x, q.z, 7));
    }
  }
  for (const g of gates) if (near(g.x, g.z) && g.w.x && g.w.k !== 'c' && g.steep > 0.55) for (const side of [-1, 1]) for (const k of [0, 1, 2]) { // słupki przeciw parkowaniu po obu stronach przejścia, co 1,5 m
    const u = side * (g.half + 0.9 + 1.5 * k), x = g.x + g.n[0] * 0.5 + g.u[0] * u, z = g.z + g.n[1] * 0.5 + g.u[1] * u;
    if (!inBox(x, z, 4) || rails(x, z, 2) || carriage(x, z, 0.3) || !carriage(x, z, 0.95) || blocked(x, z, 0.9) || old(x, z, 0.9) || trees(x, z, 0.6) || solid.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.05) || pathGrid.at(x, z).some((s) => away(s, x, z) < Math.min(s.h, 0.9)) || gateGrid.at(x, z).some((q) => Math.hypot(q.x - x, q.z - z) < q.half + 0.5)) continue;
    put(PROP.BOLLARD, x, z, Math.atan2(g.u[1], g.u[0]), 0.14, 0.1); avenue++;
  }
  // ---------- 10a2. prążkowana ścieżka dla niewidomych środkiem wschodniego chodnika ----------
  let guided = 0; for (const [x, z, a, len] of sciezka((x, z) => inBox(x, z, 2) && !carriage(x, z, 0.8) && !blocked(x, z, 0.5) && !soil(x, z, 0.35) && !rails(x, z, 1.8))) { const t = tile(x, z); if (t) { (t.guide ??= []).push(cm(x), cm(z), mrad(a), Math.ceil(len * 100)); guided++; } }
  // ---------- 10b. ten sam odcinek w głębi: duży chodnik przy Domach Centrum i plac od strony metra ----------
  // Grupy stoją poza pasami, którymi chodzą piesi (`clear` pilnuje ścieżek, przejść, wejść, trawników i torów). Osie: u na południe wzdłuż ulicy, w na wschód (jak w domy-centrum.js).
  const AX = [0.34202, 0.93969], uw = (u, w) => [AX[0] * u + AX[1] * w, AX[1] * u - AX[0] * w], south = Math.atan2(AX[1], AX[0]), deep = { groups: 0, items: 0 };
  const pit = (x, z) => { const a = x - 311, b = z - 144.9, u = 0.9017 * a - 0.4324 * b, v = 0.4324 * a + 0.9017 * b; return u > -52 && u < 33 && v > -27 && v < 60; }; // zagłębiony plac przy metrze Centrum (landmarks/patelnia.js)
  const lay = (u, w, turn, list) => { // list: [typ, przesunięcie wzdłuż, w poprzek, obrót, długość, promień]; stawia całą grupę albo nic
    const c = Math.cos(turn), s = Math.sin(turn), at = list.map(([k, a, b, r, L, m]) => ({ k, p: uw(u + a * c - b * s, w - a * s - b * c), a: south + turn + r, L, m }));
    if (at.some((q) => pit(...q.p)) || !at.every((q) => { const l = q.L > 1 ? (q.L - 0.8) / 2 : 0; return (l ? [-l, l] : [0]).every((d) => clear(q.p[0] + Math.cos(q.a) * d, q.p[1] + Math.sin(q.a) * d, q.m)); })) return false;
    for (const q of at) { put(q.k, ...q.p, q.a, q.L, q.m); if (q.L > 1.5) for (const d of [-0.5, 0.5]) solid.push([q.p[0] + Math.cos(q.a) * d, q.p[1] + Math.sin(q.a) * d, q.m]); } deep.groups++; deep.items += list.length; return true;
  };
  const H = Math.PI / 2, GROUP = {
    wyspa: [[PROP.PLANTER, -2.4, 0, 0, 1.8, 0.5], [PROP.BENCH, 0, 0, 0, 2, 0.3], [PROP.PLANTER, 2.4, 0, 0, 1.8, 0.5], [PROP.BIN, 3.9, 0, 0, 0.42, 0.22]],
    ławki: [[PROP.BENCH, -1.3, 0, 0, 2, 0.3], [PROP.BENCH, 1.3, 0, 0, 2, 0.3], [PROP.BIN, 2.8, 0, 0, 0.42, 0.22]],
    kwietnik: [[PROP.PLANTER, -1.7, 0, 0, 1.1, 0.5], [PROP.PLANTER, 0, 0, 0, 1.8, 0.5], [PROP.PLANTER, 1.7, 0, 0, 1.1, 0.5]],
    hulajnogi: [0, 1, 2, 3, 4].map((i) => [PROP.SCOOTER, (i - 2) * 0.62, i % 2 ? 0.05 : -0.04, H + [0.10, -0.06, 0.16, 0.02, -0.12][i], 1.15, 0.25]),
    słup: [[PROP.COLUMN, 0, 0, 0, 1.3, 0.7]], stojaki: [-1.5, -0.5, 0.5, 1.5].map((d) => [PROP.RACK, d, 0, H, 0.9, 0.35]),
    skrzynka: [[PROP.CABINET, 0, 0, 0, 1.2, 0.3], [PROP.POST, 1.5, 0, H, 0.5, 0.25]],
    ogródek: [-2.3, 0, 2.3].map((d) => [PROP.CAFE, d, 0, 0.3 * d, 0.8, 0.75]), stoliki: [-1.15, 1.15].map((d) => [PROP.CAFE, d, 0, 0.3 * d, 0.8, 0.6]), potykacz: [[PROP.ASIGN, 0, 0, H, 0.62, 0.3]],
  };
  // Najpierw rzeczy przy konkretnych lokalach: stoliki przed cukierniami i barem, potykacze przy wejściach (LOKALE w domy-centrum.js).
  for (const u of [-53.5, 50, 212]) seek: for (const kind of ['ogródek', 'stoliki']) for (const d of [0, 2, -2, 4, -4, 7, -7, 10, -10, 14, -14, 18]) for (let w = 316; w > 305.5; w -= 0.5) if (lay(u + d, w, 0, GROUP[kind])) break seek;
  for (const u of [-90, -70, -48, -10, 37, 56, 66, 93, 141, 177, 205]) seek: for (const d of [0, 1, -1, 2, -2, 3]) for (let w = 318; w > 307; w -= 0.5) if (lay(u + d, w, 0, GROUP.potykacz)) break seek;
  // Potem powtarzany ciąg grup po obu stronach ulicy, co kilkanaście metrów, za każdym razem w innym miejscu szerokości chodnika.
  const TURN = ['wyspa', 'hulajnogi', 'słup', 'ławki', 'kwietnik', 'stojaki', 'wyspa', 'skrzynka', 'kwietnik', 'ławki', 'hulajnogi'];
  for (const [w0, w1, start, step] of [[286, 312, 2, 11], [226, 274, 6, 11]]) {
    let turn = start, next = -240; const last = {};
    for (let u = -240; u < 285; u += 1) {
      if (u < next) continue; const lanes = []; for (let w = w0; w <= w1; w += 1) if (clear(...uw(u, w), 0.5)) lanes.push(w); if (!lanes.length) continue;
      for (let i = 0; i < 3 && u >= next; i++) { const kind = TURN[(turn + i) % TURN.length]; if (u - (last[kind] ?? -999) < (kind === 'słup' ? 95 : 30)) continue;
        for (let j = 0; j < 8; j++) { const w = lanes[Math.floor(hash(u, w0, j) * lanes.length)]; if (lay(u, w, 0, GROUP[kind])) { last[kind] = u; turn += i + 1; next = u + step * (0.8 + 0.4 * hash(u, w, 9)); break; } } }
    }
  }
  // ---------- 10c. pozostałe ruchliwe ulice: ten sam pas przy krawężniku, rzadziej i w innej kolejności na każdej ulicy ----------
  // Rozstawienie jest wymyślone. `clear` pilnuje ścieżek, przejść, wejść, trawników i torów, a po dwóch stronach grupy zostaje przejście.
  const BUSY = ['Aleja Jana Pawła II', 'Aleje Jerozolimskie', 'Marszałkowska', 'Świętokrzyska', 'Emilii Plater', 'Tytusa Chałubińskiego', 'Prosta', 'Złota', 'Chmielna', 'Nowogrodzka', 'Sienna', 'Twarda', 'Grzybowska', 'Jasna', 'Żurawia', 'Poznańska', 'Hoża', 'Wspólna'];
  const busyGrid = boxGrid(roadSegs.filter((q) => BUSY.includes(q.l.n)), (q) => [Math.min(q.a[0], q.b[0]) - 16, Math.min(q.a[1], q.b[1]) - 16, Math.max(q.a[0], q.b[0]) + 16, Math.max(q.a[1], q.b[1]) + 16], 1, 20);
  const busy = (x, z) => !near(x, z) && busyGrid.at(x, z).some((q) => away(q, x, z) < q.h + 7), curbs = new Map(), more = {};
  for (const q of spots) if (q.h >= 0.1 && q.g !== GROUND.GRASS && q.g !== GROUND.CYCLE && busy(q.x, q.z)) { if (!curbs.has(q.c)) curbs.set(q.c, []); curbs.get(q.c).push(q); }
  const KIT = { // [typ, przesunięcie wzdłuż, od krawężnika, obrót, długość, promień]
    donice: [[PROP.PLANTER, -1.6, 1.15, 0, 1.8, 0.55], [PROP.PLANTER, 1.6, 1.15, 0, 1.8, 0.55]], ławka: [[PROP.BENCH, 0, 1.0, 0, 2, 0.4], [PROP.BIN, 1.7, 0.9, 0, 0.42, 0.25]], kosz: [[PROP.BIN, 0, 0.75, 0, 0.42, 0.25]],
    stojaki: [-1.35, -0.45, 0.45, 1.35].map((u) => [PROP.RACK, u, 1.15, Math.PI / 2, 0.9, 0.35]), hulajnogi: [0, 1, 2, 3].map((i) => [PROP.SCOOTER, (i - 1.5) * 0.62, 1.1 + (i % 2) * 0.06, Math.PI / 2 + [0.1, -0.06, 0.15, 0.03][i], 1.15, 0.25]),
    słup: [[PROP.COLUMN, 0, 1.25, 0, 1.3, 0.7]], szafka: [[PROP.CABINET, 0, 0.9, 0, 1.2, 0.35]] };
  // Rozbieg przed schodami do przejścia: 18 m w osi biegu zostaje puste, bo tędy wchodzi tłum i tu zaczynają się wyzwania deski.
  const runway = (x, z) => EXITS.some((e) => { const L = Math.hypot(e.hi[0] - e.lo[0], e.hi[1] - e.lo[1]), c = (e.hi[0] - e.lo[0]) / L, s = (e.hi[1] - e.lo[1]) / L, a = (x - e.hi[0]) * c + (z - e.hi[1]) * s; return a > -1 && a < 18 && Math.abs((x - e.hi[0]) * s - (z - e.hi[1]) * c) < e.w / 2 + 0.8; });
  const SEQ = ['kosz', 'donice', 'hulajnogi', 'ławka', 'szafka', 'stojaki', 'kosz', 'ławka', 'donice', 'słup'], columns = []; let island = 0;
  for (const [c, list] of curbs) {
    let i = Math.floor(hash(...c.p[0], 11) * SEQ.length), next = 5 + 9 * hash(...c.p[0], 12), stuck = 0;
    for (const q of list) {
      if (q.s < next) continue;
      const kind = SEQ[i % SEQ.length], a = Math.atan2(q.uz, q.ux), at = (d, u) => [q.x - q.uz * d + q.ux * u, q.z + q.ux * d + q.uz * u], set = KIT[kind];
      if ([3, 4.5, 6, 7.5, 9, 10.5].some((d) => [-2, 0, 2].some((u) => carriage(...at(d, u), 0)))) { island++; continue; } // wysepka albo wąski pas między jezdniami
      const fits = !(kind === 'słup' && columns.some((w) => Math.hypot(w[0] - q.x, w[1] - q.z) < 130)) && set.every(([, u, d, , L, r]) => (L > 1.5 ? [-0.6, 0, 0.6] : [0]).every((e) => clear(...at(d, u + e), r)));
      if (!fits) { if (++stuck > 5) { i++; stuck = 0; } continue; }
      if (!set.some(([, u, d]) => runway(...at(d, u)))) for (const [type, u, d, turn, L, r] of set) { put(type, ...at(d, u), a + turn, L, r); if (L > 1.5) for (const e of [-0.6, 0.6]) solid.push([...at(d, u + e), r]); }
      if (kind === 'słup') columns.push([q.x, q.z]); more[kind] = (more[kind] ?? 0) + 1; i++; stuck = 0; next = q.s + 21 * (0.8 + 0.5 * hash(q.x, q.z, 13));
    }
  }
  // ---------- 11. latarnie w parkach ----------
  // OSM nie ma latarni w parku Świętokrzyskim ani na większości skwerów, a alejki są oświetlone: słup co 26 m po jednej stronie, tylko tam, gdzie obok jest trawa.
  const lit = pointGrid(all.flatMap((t) => ['lamps', 'parkLamps'].flatMap((k) => { const o = []; for (let i = 0; i < t[k].length; i += 3) o.push([t[k][i] / 100, t[k][i + 1] / 100]); return o; })), 20), fresh2 = []; let parkLit = 0;
  for (const w of paths) if (w.k === 'f' && w.h >= 0.9 && !w.x) {
    let carry = 9;
    for (let i = 1; i < w.p.length; i++) {
      const a = w.p[i - 1], L = dist(a, w.p[i]); if (L < 0.01) continue; const [ux, uz] = dir(a, w.p[i]);
      for (; carry < L; carry += 4) {
        const at = (o) => [a[0] + ux * carry - uz * o, a[1] + uz * carry + ux * o], o = [w.h + 0.6, -w.h - 0.6].find((q) => lawn(...at(q)) && lawn(...at(q * 1.8)) && free(...at(q), 0.15)); if (o === undefined) continue; const [x, z] = at(o);
        if (lit(x, z, 17) || fresh2.some((q) => Math.hypot(q[0] - x, q[1] - z) < 24)) continue; fresh2.push([x, z]); tile(x, z)?.parkLamps.push(cm(x), cm(z), 0); solid.push([x, z, 0.2]); parkLit++;
      } carry -= L;
    }
  }
  for (const [k, x, z, a, L] of props) tile(x, z)?.props.push(k, cm(x), cm(z), mrad(a), cm(L));
  return { streets, report: { kerbs: Math.round(length), corners, tapers, joined, patches: patches.length, switches, sedum: Math.round(green), tactile: tact.length, guided, covers, signs, plates: posts.length - signs, parkLit, avenue, deep, more, island, entrances, metro: props.filter((p) => p[0] === PROP.METRO).length, extra: props.length } };
}
