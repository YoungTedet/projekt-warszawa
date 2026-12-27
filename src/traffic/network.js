// Sieć dróg, torów i chodników jako graf skierowanych odcinków. Bez three.js, działa w Node (scripts/traffic-test.mjs).
import { onDeck } from '../landmarks/wiadukt.js';
import { GATES } from '../data/bramy.js';
import { BUS_STOPS } from './lines.js';

const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const key = (p) => `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`;

export class Edge {
  constructor(p, info) {
    Object.assign(this, info); this.p = p; this.at = [0]; this.next = []; this.cars = []; this.stops = [];
    for (let i = 1; i < p.length; i++) this.at.push(this.at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    this.length = this.at.at(-1); this.a = key(p[0]); this.b = key(p.at(-1)); this.tracks = [];
    this.headIn = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]); this.headOut = Math.atan2(p.at(-1)[1] - p.at(-2)[1], p.at(-1)[0] - p.at(-2)[0]);
  }
  // Punkt w odległości s od początku, przesunięty o `off` w prawo od kierunku jazdy.
  point(s, off = 0, out = {}) {
    const A = this.at; let i = 1; while (i < A.length - 1 && A[i] < s) i++; const D = (this.dirs ??= []);
    const a = this.p[i - 1], b = this.p[i], L = A[i] - A[i - 1] || 1, t = (s - A[i - 1]) / L, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    out.x = a[0] + (b[0] - a[0]) * t - uz * off; out.z = a[1] + (b[1] - a[1]) * t + ux * off; out.ang = D[i] ??= Math.atan2(uz, ux); // kierunek kawałka linii liczy się raz
    return out;
  }
}
// Główny kwartał: al. Jana Pawła II, Świętokrzyska, Marszałkowska, Al. Jerozolimskie (przecięcia osi ulic) z zapasem na całe jezdnie.
// Tu ruch jest najgęstszy.
const CORE = [[-506, -180], [163, -378], [356, 204], [-306, 444]], MARGIN = 28;
export const inCore = (x, z) => CORE.every(([ax, az], i) => { const [bx, bz] = CORE[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az); return ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / L > -MARGIN; });
// Same cztery ulice: pas wokół osi, a nie boczne uliczki w środku kwartału.
export const onMain = (x, z) => CORE.some(([ax, az], i) => { const [bx, bz] = CORE[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az), s = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L; return s > -30 && s < L + 30 && Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / L < 32; });
export const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Tnie linie w węzłach wspólnych dla kilku dróg i łączy odcinki w graf.
export function buildGraph(lines) {
  const uses = new Map();
  for (const l of lines) l.pts.forEach((p, i) => { const k = key(p); uses.set(k, (uses.get(k) || 0) + (i === 0 || i === l.pts.length - 1 ? 1 : 2)); });
  const edges = [], from = new Map();
  const add = (p, info) => { if (p.length < 2) return null; const e = new Edge(p, info); if (e.length < 0.5) return null; edges.push(e); if (!from.has(e.a)) from.set(e.a, []); from.get(e.a).push(e); return e; };
  for (const l of lines) {
    let run = [l.pts[0]];
    for (let i = 1; i < l.pts.length; i++) {
      run.push(l.pts[i]);
      if (i < l.pts.length - 1 && uses.get(key(l.pts[i])) < 3) continue;
      const f = add(run, l.info), b = l.oneway ? null : add([...run].reverse(), l.info);
      if (f && b) { f.twin = b; b.twin = f; }
      run = [l.pts[i]];
    }
  }
  for (const e of edges) { const m = e.point(e.length / 2); e.core = inCore(m.x, m.z); e.main = onMain(m.x, m.z); }
  const degree = new Map();
  for (const e of edges) { if (!degree.has(e.a)) degree.set(e.a, new Set()); if (!degree.has(e.b)) degree.set(e.b, new Set()); degree.get(e.a).add(e.b); degree.get(e.b).add(e.a); }
  for (const e of edges) { e.next = (from.get(e.b) || []).filter((n) => n !== e.twin); e.degree = degree.get(e.b).size; }
  const into = new Map(); for (const e of edges) into.set(e.b, (into.get(e.b) || 0) + 1);
  for (const e of edges) e.source = !(from.has(e.a) && [...(from.get(e.a) || [])].length && into.get(e.a) > (e.twin ? 1 : 0));
  return edges;
}

// Test ścian na wysokości jezdni: na wiadukcie (`up`) przeszkodą są balustrady, a nie sam pomost.
const level = (e, wall) => (e.up ? (x, z, r) => wall(x, z, r, deckY(e, x, z)) : wall);
export const deckY = (e, x, z) => (e.up ? onDeck(x, z, e.headIn)?.y ?? 0 : 0);

// Tor jazdy środkiem pasa, próbkowany co ok. metr: załamania linii są wygładzone, a przy ścianach tor odsuwa się od nich.
// Parametrem zostaje odległość `s` wzdłuż odcinka, więc światła i odstępy liczą się po staremu; `stretch` = ile metrów toru przypada na metr `s`.
export function track(e, lane, solid = () => false) {
  if (e.tracks[lane]) return e.tracks[lane]; const wall = level(e, solid);
  const off = laneOffset(e, lane), n = Math.max(2, Math.ceil(e.length)), X = new Float32Array(n + 1), Z = new Float32Array(n + 1), D = new Float32Array(n + 1); let hit = 0;
  for (let i = 0; i <= n; i++) {
    const s = (i * e.length) / n, q = e.point(s, off); if (!wall(q.x, q.z, 1.05)) continue;
    const d = [0.3, 0.6, 0.9, 1.3, 1.7].flatMap((k) => (off > 0 ? [-k, k] : [k, -k])).find((k) => { const p = e.point(s, off + k); return !wall(p.x, p.z, 1.05); }); if (d === undefined) hit++; else D[i] = d;
  }
  for (let k = 0; k < 5; k++) { const P = D.slice(); for (let i = 0; i <= n; i++) { const m = Math.max(P[Math.max(0, i - 1)], P[i], P[Math.min(n, i + 1)]), l = Math.min(P[Math.max(0, i - 1)], P[i], P[Math.min(n, i + 1)]); D[i] = m > -l ? m : l; } } // odsunięcie obejmuje też sąsiednie próbki
  for (let i = 0; i <= n; i++) { const q = e.point((i * e.length) / n, off + D[i]); X[i] = q.x; Z[i] = q.z; }
  for (let k = 0; k < 10; k++) { const A = X.slice(), B = Z.slice(); for (let i = 1; i < n; i++) { X[i] = (A[i - 1] + 2 * A[i] + A[i + 1]) / 4; Z[i] = (B[i - 1] + 2 * B[i] + B[i + 1]) / 4; } }
  return (e.tracks[lane] = finish({ X, Z, n, length: e.length, hit: hit / (n + 1) }));
}
// Łącznik między pasami dwóch odcinków: krzywa Béziera zastępuje ostatnie `a` metrów pierwszego i pierwsze `b` metrów drugiego.
export function link(e, lane, f, into, wall) {
  const id = `${lane}>${into}`, all = (e.links ??= new Map()), had = all.get(f)?.[id]; if (had) return had;
  const A = track(e, lane, wall), B = track(f, into, wall), bend = Math.abs(turn(e.headOut, f.headIn)), ca = Math.cos(e.headOut), sa = Math.sin(e.headOut), cb = Math.cos(f.headIn), sb = Math.sin(f.headIn);
  // Przecięcie obu pasów: o ile przed węzłem (dodatnie) kończy się pierwszy, a zaczyna drugi.
  const dx = B.X[0] - A.X[A.n], dz = B.Z[0] - A.Z[A.n], det = Math.sin(turn(e.headOut, f.headIn)), side = Math.abs(dz * ca - dx * sa); let ta = 0, tb = 0;
  if (Math.abs(det) > 0.2) { ta = -(dx * sb - dz * cb) / det; tb = (dx * sa - dz * ca) / -det; }
  const R = bend > 0.2 ? 7.5 * Math.tan(Math.min(bend, 2.2) / 2) : 1.5 + side * 3.2, a = Math.max(0.6, Math.min(e.length * 0.45, 24, R + ta)), b = Math.max(0.6, Math.min(f.length * 0.45, 24, R + tb));
  const p = at(A, e.length - a, {}), q = at(B, b, {}), n = Math.max(8, Math.ceil(a + b)), h = Math.hypot(q.x - p.x, q.z - p.z) * (bend > 2.2 ? 0.75 : 0.35 + 0.05 * bend), X = new Float32Array(n + 1), Z = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t; X[i] = k0 * p.x + k1 * (p.x + p.ux * h) + k2 * (q.x - q.ux * h) + k3 * q.x; Z[i] = k0 * p.z + k1 * (p.z + p.uz * h) + k2 * (q.z - q.uz * h) + k3 * q.z; }
  const L = finish({ X, Z, n, length: a + b, a, b, bend, way: turn(e.headOut, f.headIn) }); if (!all.has(f)) all.set(f, {}); all.get(f)[id] = L; return L;
}
// Czy dwa łączniki wchodzą sobie w drogę (tory bliżej niż 2,3 m). Wynik zostaje w pamięci.
export function crosses(p, q) {
  const m = (p.with ??= new Map()); if (m.has(q)) return m.get(q); let hit = false;
  for (let i = 0; i <= p.n && !hit; i++) for (let j = 0; j <= q.n; j++) if ((p.X[i] - q.X[j]) ** 2 + (p.Z[i] - q.Z[j]) ** 2 < 5.3) { hit = true; break; }
  m.set(q, hit); (q.with ??= new Map()).set(p, hit); return hit;
}
// Długości kawałków i miejsca, w których łuk wymusza zwolnienie: [s, prędkość], przyspieszenie poprzeczne ok. 1,9 m/s².
function finish(T) {
  const { X, Z, n } = T, step = T.length / n; T.stretch = new Float32Array(n); T.slow = []; for (let i = 0; i < n; i++) T.stretch[i] = Math.max(0.15, Math.hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]) / step);
  for (let i = 1; i < n; i++) { const k = Math.max(1, Math.round(1.5 / step)), a = Math.max(0, i - k), b = Math.min(n, i + k), h0 = Math.atan2(Z[i] - Z[a], X[i] - X[a]), h1 = Math.atan2(Z[b] - Z[i], X[b] - X[i]), d = (Math.hypot(X[i] - X[a], Z[i] - Z[a]) + Math.hypot(X[b] - X[i], Z[b] - Z[i])) / 2, v = Math.sqrt(1.9 * Math.max(0.5, d / Math.max(1e-3, Math.abs(turn(h0, h1))))); if (v < 12) T.slow.push([i * step, Math.max(2.6, v)]); }
  return T;
}
export function at(T, s, out) {
  const f = Math.max(0, Math.min(T.n - 1e-4, (s / T.length) * T.n)), i = Math.floor(f), t = f - i, dx = T.X[i + 1] - T.X[i], dz = T.Z[i + 1] - T.Z[i], L = Math.hypot(dx, dz) || 1;
  out.x = T.X[i] + dx * t; out.z = T.Z[i] + dz * t; out.ux = dx / L; out.uz = dz / L; out.stretch = T.stretch[i]; return out;
}

// `wall(x, z, r)`: czy koło o promieniu r wchodzi w bryłę. Jezdnie idące przez ściany (zamknięte bramy) wypadają z sieci.
export function roadGraph(city, wall = () => false) {
  const lines = [];
  for (const t of Object.values(city.tiles)) for (const r of t.roads) {
    if (r.m) continue;
    const w = r.w / 100, lanes = Math.max(1, r.l || 1), per = r.o ? Math.max(1, Math.min(lanes, Math.floor(w / 2.8))) : Math.max(1, Math.floor(Math.min(lanes / 2, w / 5.6)));
    lines.push({ pts: pts(r.p), oneway: !!r.o, info: { w, up: !!r.up, lanes: per, oneway: !!r.o, laneWidth: r.o ? w / per : w / 2 / per } });
  }
  let edges = buildGraph(lines);
  const shut = new Set(edges.filter((e) => { let n = 0, k = 0; for (let l = 0; l < e.lanes; l++) for (let d = 0; d <= e.length; d += 1) { const q = e.point(d, laneOffset(e, l)); k++; if (level(e, wall)(q.x, q.z, 0.3)) n++; } return n > 3 && n / k > 0.1; }));
  // Zostają odcinki, którymi da się dojechać do skraju mapy albo krążyć: ślepe zaułki odpadają, dopóki jakieś są.
  const B = city.bounds, leaves = (e) => { const [x, z] = e.p.at(-1); return x < B.minX - 5 || x > B.maxX + 5 || z < B.minZ - 5 || z > B.maxZ + 5; };
  for (let n = -1; n !== shut.size; ) { n = shut.size; for (const e of edges) if (!shut.has(e) && !leaves(e) && !e.next.some((f) => !shut.has(f))) shut.add(e); }
  edges = edges.filter((e) => !shut.has(e)); for (const e of edges) { e.next = e.next.filter((f) => !shut.has(f)); if (shut.has(e.twin)) e.twin = null; }
  // Jezdnia urwana tuż za skrajem mapy biegnie dalej prosto, aż auto całkiem się rozpłynie (30 m, `faded` w traffic.js), a nie znika w połowie.
  const over = (x, z) => Math.max(B.minX - x, x - B.maxX, B.minZ - z, z - B.maxZ);
  for (const e of edges) { const [x, z] = e.p.at(-1), c = Math.cos(e.headOut), q = Math.sin(e.headOut); if (e.next.length || over(x, z) < 0) continue; let k = 0; while (k < 90 && over(x + c * k, z + q * k) < 34) k += 3; if (!k) continue; e.p.push([x + c * k, z + q * k]); e.at.push(e.length + k); e.length = e.at.at(-1); e.dirs = null; }
  // Sygnalizatory przypisane do odcinka zgodnego z ich kierunkiem.
  for (const [x, z, a] of city.signals ?? []) for (const e of edges) {
    let best = 2, at = 0;
    for (let i = 1; i < e.p.length; i++) { const p = e.p[i - 1], q = e.p[i], L = e.at[i] - e.at[i - 1], t = Math.max(0, Math.min(1, ((x / 100 - p[0]) * (q[0] - p[0]) + (z / 100 - p[1]) * (q[1] - p[1])) / (L * L))), d = Math.hypot(p[0] + (q[0] - p[0]) * t - x / 100, p[1] + (q[1] - p[1]) * t - z / 100); if (d < best && Math.cos(turn(a / 1000, Math.atan2(q[1] - p[1], q[0] - p[0]))) > 0.7) { best = d; at = e.at[i - 1] + L * t; } }
    if (best < 0.6 && deckY(e, x / 100, z / 100) < 1) e.stops.push({ s: at, ang: a / 1000 });
  }
  for (const e of edges) e.stops.sort((a, b) => a.s - b.s);
  zebras(city, edges); halts(edges, wall); return edges;
}
// Przystanki autobusowe: e.halts = [{ s, pull }], s = miejsce czoła autobusu, pull = o ile metrów w prawo dociąga do krawężnika.
// Szuka do 14 m od słupka miejsca, w którym autobus mieści się na odcinku, nie stoi na pasach, a wszystkie drzwi wychodzą na chodnik, a nie na jezdnię, ścianę czy ogrodzenie.
function halts(edges, wall) {
  for (const e of edges) e.halts = []; const BODY = 19, OUT = 1.275, DOORS_AT = [1.35, 5, 9.7, 15.65]; // odległości drzwi od czoła
  for (const [x, z] of BUS_STOPS) { let best = null;
    for (const e of edges) { if (e.w < 6) continue; for (let d = 0; d <= e.length; d += 1) { const q = e.point(d), D = Math.hypot(q.x - x, q.z - z); if (D < 15 && (!best || D < best.D) && (z - q.z) * Math.cos(q.ang) - (x - q.x) * Math.sin(q.ang) > 0) best = { e, d, D }; } }
    if (!best || best.e.length < BODY + 3 || best.e.up) continue; const { e, d } = best, off = laneOffset(e, 0), close = edges.filter((f) => f.p.some((p, i) => Math.hypot(p[0] - x, p[1] - z) < 40 || (i && near(f.p[i - 1], p, x, z) < 40)));
    const road = (px, pz) => close.some((f) => f.p.some((p, i) => i && near(f.p[i - 1], p, px, pz) < f.w / 2 - 0.05)), kerb = (s) => { const q = e.point(s, off), nx = -Math.sin(q.ang), nz = Math.cos(q.ang); let k = OUT; while (k < 3.6 && road(q.x + nx * k, q.z + nz * k)) k += 0.1; return { q, nx, nz, k }; };
    let pick = null; for (let s = BODY + 1; s < e.length - 1; s += 1) { const far = Math.abs(s - Math.max(d, BODY + 1)); if (far > 14 || e.zebra.some((c) => s > c.s - c.half - 1 && s - BODY < c.s + c.half) || e.halts.some((h) => Math.abs(h.s - s) < 21)) continue;
      const K = DOORS_AT.map((u) => kerb(s - u)), pull = Math.max(0, Math.min(0.9, Math.min(...K.map((q) => q.k)) - OUT - 0.2)); let bad = 0; for (const { q, nx, nz, k } of K) { const o = OUT + pull + 0.55; if (k > OUT + pull + 0.6) bad += 1; if (wall(q.x + nx * o, q.z + nz * o, 0.25)) bad += 1; if (wall(q.x + nx * (OUT + pull - 0.15), q.z + nz * (OUT + pull - 0.15), 0.12)) bad += 3; }
      const cost = bad * 6 + far; if (!pick || cost < pick.cost) pick = { s, pull, bad, cost }; }
    if (pick && pick.bad < 4) e.halts.push(pick); }
  for (const e of edges) e.halts.sort((a, b) => a.s - b.s);
}
const near = (a, b, x, z) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
// Przejścia dla pieszych na jezdniach: e.zebra = [{ s, half, x, z, ang, people, lit }]; `people` uzupełnia Traffic, `lit` = sygnalizator do 45 m wcześniej.
function zebras(city, edges) {
  const cells = new Map(), C = 16, k = (x, z) => `${Math.floor(x / C)},${Math.floor(z / C)}`, back = new Map(); for (const e of edges) { e.zebra = []; for (const f of e.next) { if (!back.has(f)) back.set(f, []); back.get(f).push(e); } }
  for (const t of Object.values(city.tiles)) for (const p of t.paths) if (p.k === 'f' && p.x) { const l = pts(p.p); for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)), seen = new Set(); for (let j = 0; j <= n; j++) { const c = k(a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n); if (seen.has(c)) continue; seen.add(c); if (!cells.has(c)) cells.set(c, []); cells.get(c).push([a, b, p.w / 100]); } } }
  const lit = (e, s, left) => { for (const st of e.stops) if (st.s <= s + 1 && s - st.s < left) return true; return s < left && (back.get(e) ?? []).some((f) => lit(f, f.length, left - s)); };
  for (const e of edges) for (let i = 1; i < e.p.length; i++) {
    const a = e.p[i - 1], b = e.p[i], L = e.at[i] - e.at[i - 1], n = Math.max(1, Math.ceil(L / 6)), near = new Set(); for (let j = 0; j <= n; j++) for (const q of cells.get(k(a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n)) ?? []) near.add(q);
    for (const [c, d, w] of near) { const ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1], det = ux * vz - uz * vx; if (Math.abs(det) < 0.3 * L * Math.hypot(vx, vz)) continue; const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / det, u = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / det; if (t < 0 || t > 1 || u < -0.05 || u > 1.05) continue; const s = e.at[i - 1] + t * L, had = e.zebra.find((q) => Math.abs(q.s - s) < 1.5); if (!had && deckY(e, a[0] + ux * t, a[1] + uz * t) < 1) e.zebra.push({ s, half: Math.max(1.6, w / 2), x: a[0] + ux * t, z: a[1] + uz * t, ang: Math.atan2(vz, vx), people: [], lit: false }); }
  }
  for (const e of edges) { e.zebra.sort((a, b) => a.s - b.s); for (const z of e.zebra) z.lit = lit(e, z.s, 45); }
}
// Pas liczony od prawej krawędzi; wynik to przesunięcie od osi linii.
export const laneOffset = (e, lane) => (e.oneway ? e.w / 2 - (Math.min(lane, e.lanes - 1) + 0.5) * e.laneWidth : e.laneWidth * (e.lanes - Math.min(lane, e.lanes - 1) - 0.5));

export function railGraph(city) {
  const lines = Object.values(city.tiles).flatMap((t) => t.rails.map((r) => ({ pts: pts(r), oneway: true, info: { w: 3, lanes: 1, oneway: true, laneWidth: 3 } })));
  const edges = buildGraph(lines), B = city.bounds, out = ([x, z]) => x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ, into = new Set(edges.flatMap((e) => e.next));
  // Tory wybiegają 45 m dalej za skraj mapy, żeby cały skład zdążył zniknąć za nim, a nie na nim.
  for (const e of edges) { const n = e.p.length, end = !e.next.length && out(e.p[n - 1]), start = !into.has(e) && out(e.p[0]); if (!end && !start) continue; if (end) e.p.push([e.p[n - 1][0] + Math.cos(e.headOut) * 45, e.p[n - 1][1] + Math.sin(e.headOut) * 45]); if (start) e.p.unshift([e.p[0][0] - Math.cos(e.headIn) * 45, e.p[0][1] - Math.sin(e.headIn) * 45]); e.dirs = null; e.at = [0]; for (let i = 1; i < e.p.length; i++) e.at.push(e.at[i - 1] + Math.hypot(e.p[i][0] - e.p[i - 1][0], e.p[i][1] - e.p[i - 1][1])); e.length = e.at.at(-1); }
  // Światła drogowe obowiązują też tramwaj jadący środkiem tej samej ulicy.
  for (const e of edges) { e.lights = []; for (const [x, z, a] of city.signals ?? []) { let best = 15, s = 0; for (let d = 0; d <= e.length; d += 1) { const q = e.point(d), dx = x / 100 - q.x, dz = z / 100 - q.z, u = Math.abs(dx * Math.cos(q.ang) + dz * Math.sin(q.ang)), v = Math.abs(dz * Math.cos(q.ang) - dx * Math.sin(q.ang)); if (u < 0.6 && v < best && Math.cos(turn(a / 1000, q.ang)) > 0.95) { best = v; s = d; } } if (best < 15 && !e.lights.some((l) => Math.abs(l.s - s) < 12)) e.lights.push({ s, ang: a / 1000 }); } e.lights.sort((p, q) => p.s - q.s); }
  // Przystanki: rzut środka peronu na najbliższy tor po obu stronach.
  for (const t of Object.values(city.tiles)) for (const s of t.slabs ?? []) {
    const r = pts(s.r), cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[1], 0) / r.length, half = Math.max(...r.map((p) => Math.hypot(p[0] - cx, p[1] - cz)));
    if (half < 12) continue;
    const fit = edges.map((e) => { let best = 5.5, at = null; for (let d = 0; d < e.length; d += 1) { const q = e.point(d), l = Math.hypot(q.x - cx, q.z - cz); if (l < best) { best = l; at = d; } } return { e, best, at }; }).filter((f) => f.at !== null), first = Math.min(...fit.map((f) => f.best));
    for (const { e, best, at } of fit) if (best < first + 1) { const q = e.point(at); e.stops.push({ s: Math.min(e.length - 0.5, at + Math.min(half - 2, 15)), halt: true, side: (cz - q.z) * Math.cos(q.ang) - (cx - q.x) * Math.sin(q.ang) >= 0 ? 1 : -1 }); } // dalszy tor ma między sobą a peronem drugi tor
  }
  for (const e of edges) e.stops.sort((a, b) => a.s - b.s);
  return edges;
}

export function walkGraph(city) {
  const lines = [];
  for (const t of Object.values(city.tiles)) for (const p of t.paths) if (p.k === 'f') lines.push({ pts: pts(p.p), oneway: false, info: { w: p.w / 100, lanes: 1, crossing: !!p.x } });
  for (const p of city.lowPaths ?? []) lines.push({ pts: pts(p.p), oneway: false, info: { w: p.w / 100, lanes: 1, crossing: false, low: true } }); // dolny poziom: landmarks/patelnia.js
  for (const G of GATES) if (G.ends) gateWalk(lines, G); // otwarte bramy, których OSM nie łączy z chodnikiem
  return buildGraph(joinEnds(once(weld(lines))));
}
// Węzły bliżej niż 0,6 m od siebie to jedno miejsce: tak krótkie odcinki `buildGraph` pomija, więc bez scalenia chodniki by się w nich rozrywały.
function weld(lines) {
  const uses = ends(lines), top = new Map(), at = new Map(), root = (k) => { while (top.has(k)) k = top.get(k); return k; };
  for (const l of lines) { let a = l.pts[0], L = 0; for (let i = 1; i < l.pts.length; i++) { const p = l.pts[i], o = l.pts[i - 1]; L += Math.hypot(p[0] - o[0], p[1] - o[1]); if (i < l.pts.length - 1 && uses.get(key(p)) < 3) continue; const A = root(key(a)), B = root(key(p)); if (L < 0.6 && A !== B) { top.set(B, A); at.set(A, at.get(A) ?? a); } a = p; L = 0; } }
  if (!top.size) return lines; const out = []; for (const l of lines) { const P = []; for (const p of l.pts) { const k = root(key(p)), q = at.get(k) ?? p; if (!P.length || key(P.at(-1)) !== key(q)) P.push(q); } if (P.length > 1) out.push({ ...l, pts: P }); } return out;
}
// Ten sam kawałek chodnika bywa w danych dwa razy (leży w dwóch kaflach albo w dwóch drogach OSM). Bez drugiego egzemplarza nikt nie zawraca „inną” ścieżką, która jest tą samą.
function once(lines) {
  const seen = new Set(), out = [], id = (a, b) => { const k = key(a), m = key(b); return k < m ? `${k}|${m}` : `${m}|${k}`; };
  for (const l of [...lines].sort((a, b) => b.info.crossing - a.info.crossing)) { let P = [l.pts[0]]; const cut = () => { if (P.length > 1) out.push({ ...l, pts: P }); }; for (let i = 1; i < l.pts.length; i++) { const k = id(l.pts[i - 1], l.pts[i]); if (seen.has(k)) { cut(); P = [l.pts[i]]; } else { seen.add(k); P.push(l.pts[i]); } } cut(); }
  return out;
}
const ends = (lines) => { const u = new Map(); for (const l of lines) l.pts.forEach((p, i) => { const k = key(p); u.set(k, (u.get(k) || 0) + (i === 0 || i === l.pts.length - 1 ? 1 : 2)); }); return u; };
// Ścieżka urwana tuż przy innej (w OSM brakuje wspólnego punktu) dostaje łącznik do 9 m. Czy da się nim przejść, sprawdza potem `survey()` w walkers.js: łącznik przez jezdnię albo ścianę jest zagrodzony.
function joinEnds(lines) {
  const uses = ends(lines), more = [];
  for (const l of [...lines]) for (const end of [0, 1]) {
    const E = l.pts, [x, z] = E[end ? E.length - 1 : 0]; if (l.info.crossing || uses.get(key([x, z])) !== 1) continue;
    let q = null; for (const o of lines) { if (o === l || o.info.crossing || !o.info.low !== !l.info.low) continue; for (let i = 1; i < o.pts.length; i++) { const [a, b] = o.pts[i - 1], [c, d] = o.pts[i], L = (c - a) ** 2 + (d - b) ** 2; if (L < 1e-4 || Math.min(a, c) > x + 9 || Math.max(a, c) < x - 9 || Math.min(b, d) > z + 9 || Math.max(b, d) < z - 9) continue; const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / L)), D = Math.hypot(a + (c - a) * t - x, b + (d - b) * t - z); if (D < (q?.D ?? 9)) q = { o, i, D, p: [Math.round((a + (c - a) * t) * 100) / 100, Math.round((b + (d - b) * t) * 100) / 100] }; } }
    if (!q) continue; const P = q.o.pts, hit = P.find((p) => Math.hypot(p[0] - q.p[0], p[1] - q.p[1]) < 0.6), p = hit ?? q.p, F = E[end ? 0 : E.length - 1]; if (Math.hypot(F[0] - p[0], F[1] - p[1]) < 2 && E.length < 6) continue; /* tam prowadzi już drugi koniec tej samej ścieżki */ if (!hit) P.splice(q.i, 0, p); uses.set(key([x, z]), 2); uses.set(key(p), 3); /* dwa luźne końce łączy jeden łącznik, nie dwa */
    if (Math.hypot(p[0] - x, p[1] - z) < 0.6) E[end ? E.length - 1 : 0] = p; else more.push({ pts: [[x, z], p], oneway: false, info: { w: Math.min(l.info.w, q.o.info.w), lanes: 1, crossing: false, link: true, ...(l.info.low ? { low: true } : {}) } });
  }
  return [...lines, ...more];
}
// Dopisuje przejście przez bramę i łączy oba jego końce z najbliższą ścieżką (do 9 m); tam, gdzie OSM już przez bramę prowadzi, nic nie robi.
function gateWalk(lines, { line: [x0, z0, x1, z1], w }) {
  const near = (x, z, max) => { let best = null; for (const l of lines) for (let i = 1; i < l.pts.length; i++) { const [a, b] = l.pts[i - 1], [c, d] = l.pts[i], L = (c - a) ** 2 + (d - b) ** 2; if (L < 1e-4 || l.info.crossing) continue; const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / L)), D = Math.hypot(a + (c - a) * t - x, b + (d - b) * t - z); if (D < max && (!best || D < best.D)) best = { l, i, t, D, p: [Math.round((a + (c - a) * t) * 100) / 100, Math.round((b + (d - b) * t) * 100) / 100] }; } return best; };
  const m = near((x0 + x1) / 2, (z0 + z1) / 2, 0.8); if (m) return; const run = [[x0, z0], [x1, z1]];
  for (const end of [0, 1]) { const [x, z] = run[end ? run.length - 1 : 0], q = near(x, z, 9); if (!q) continue; const E = q.l.pts, hit = E.find((p) => Math.hypot(p[0] - q.p[0], p[1] - q.p[1]) < 0.3), p = hit ?? q.p; if (!hit) E.splice(q.i, 0, p); if (Math.hypot(p[0] - x, p[1] - z) > 0.05) end ? run.push(p) : run.unshift(p); }
  lines.push({ pts: run, oneway: false, info: { w, lanes: 1, crossing: false, gate: true } });
}

// Drogi rowerowe. Odcinki, na których coś stoi (`blocked`), odpadają; `off` to przesunięcie w prawo, `cross` przedziały na jezdni.
export function cycleGraph(city, roads, blocked) {
  const lines = []; for (const t of Object.values(city.tiles)) for (const p of t.paths) if (p.k === 'c') lines.push({ pts: pts(p.p), oneway: false, info: { w: p.w / 100, lanes: 1 } });
  const all = buildGraph(lines), cells = new Map(), C = 20, near = (x, z) => cells.get(`${Math.floor(x / C)},${Math.floor(z / C)}`) ?? [];
  for (const e of roads) for (let d = 0; d <= e.length; d += 1.5) { const q = e.point(d), k = (i, j) => `${Math.floor(q.x / C) + i},${Math.floor(q.z / C) + j}`; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { if (!cells.has(k(i, j))) cells.set(k(i, j), []); cells.get(k(i, j)).push([q.x, q.z, e.w / 2]); } }
  const clear = (e, off) => { for (let d = 0; d <= e.length; d += 0.4) { const q = e.point(d, off); if (blocked(q.x, q.z)) return false; } return true; };
  const good = all.filter((e) => { e.off = [Math.min(0.6, e.w / 4), 0.25, 0].find((o) => clear(e, o)); return e.off !== undefined; }), keep = new Set(good);
  for (const e of good) {
    e.next = e.next.filter((n) => keep.has(n)); if (e.twin && !keep.has(e.twin)) e.twin = null; e.cross = []; let on = null;
    for (let d = 0; d <= e.length + 0.99; d += 1) { const s = Math.min(d, e.length), q = e.point(s, e.off), hit = d <= e.length && near(q.x, q.z).some((r) => Math.hypot(r[0] - q.x, r[1] - q.z) < r[2] + 0.4); if (hit && on === null) on = s; if (!hit && on !== null) { e.cross.push([on, s]); on = null; } }
    if (on !== null) e.cross.push([on, e.length]);
  }
  return good;
}
