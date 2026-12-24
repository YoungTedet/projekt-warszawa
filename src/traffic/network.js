// Sieć dróg, torów i chodników jako graf skierowanych odcinków. Bez three.js, działa w Node (scripts/traffic-test.mjs).
const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const key = (p) => `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`;

export class Edge {
  constructor(p, info) {
    Object.assign(this, info); this.p = p; this.at = [0]; this.next = []; this.cars = []; this.stops = [];
    for (let i = 1; i < p.length; i++) this.at.push(this.at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    this.length = this.at.at(-1); this.a = key(p[0]); this.b = key(p.at(-1));
    this.headIn = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]); this.headOut = Math.atan2(p.at(-1)[1] - p.at(-2)[1], p.at(-1)[0] - p.at(-2)[0]);
  }
  // Punkt w odległości s od początku, przesunięty o `off` w prawo od kierunku jazdy.
  point(s, off = 0, out = {}) {
    const A = this.at; let i = 1; while (i < A.length - 1 && A[i] < s) i++;
    const a = this.p[i - 1], b = this.p[i], L = A[i] - A[i - 1] || 1, t = (s - A[i - 1]) / L, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    out.x = a[0] + (b[0] - a[0]) * t - uz * off; out.z = a[1] + (b[1] - a[1]) * t + ux * off; out.ang = Math.atan2(uz, ux);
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

export function roadGraph(city) {
  const lines = [];
  for (const t of Object.values(city.tiles)) for (const r of t.roads) {
    if (r.m) continue;
    const w = r.w / 100, lanes = Math.max(1, r.l || 1), per = r.o ? Math.max(1, Math.min(lanes, Math.floor(w / 2.8))) : Math.max(1, Math.floor(Math.min(lanes / 2, w / 5.6)));
    lines.push({ pts: pts(r.p), oneway: !!r.o, info: { w, lanes: per, oneway: !!r.o, laneWidth: r.o ? w / per : w / 2 / per } });
  }
  const edges = buildGraph(lines);
  // Sygnalizatory przypisane do odcinka zgodnego z ich kierunkiem.
  for (const [x, z, a] of city.signals ?? []) for (const e of edges) {
    let best = 2, at = 0;
    for (let i = 1; i < e.p.length; i++) { const p = e.p[i - 1], q = e.p[i], L = e.at[i] - e.at[i - 1], t = Math.max(0, Math.min(1, ((x / 100 - p[0]) * (q[0] - p[0]) + (z / 100 - p[1]) * (q[1] - p[1])) / (L * L))), d = Math.hypot(p[0] + (q[0] - p[0]) * t - x / 100, p[1] + (q[1] - p[1]) * t - z / 100); if (d < best && Math.cos(turn(a / 1000, Math.atan2(q[1] - p[1], q[0] - p[0]))) > 0.7) { best = d; at = e.at[i - 1] + L * t; } }
    if (best < 0.6) e.stops.push({ s: at, ang: a / 1000 });
  }
  for (const e of edges) e.stops.sort((a, b) => a.s - b.s);
  return edges;
}
// Pas liczony od prawej krawędzi; wynik to przesunięcie od osi linii.
export const laneOffset = (e, lane) => (e.oneway ? e.w / 2 - (Math.min(lane, e.lanes - 1) + 0.5) * e.laneWidth : e.laneWidth * (e.lanes - Math.min(lane, e.lanes - 1) - 0.5));

export function railGraph(city) {
  const lines = Object.values(city.tiles).flatMap((t) => t.rails.map((r) => ({ pts: pts(r), oneway: true, info: { w: 3, lanes: 1, oneway: true, laneWidth: 3 } })));
  const edges = buildGraph(lines);
  // Przystanki: rzut środka peronu na najbliższy tor po obu stronach.
  for (const t of Object.values(city.tiles)) for (const s of t.slabs ?? []) {
    const r = pts(s.r), cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[1], 0) / r.length, half = Math.max(...r.map((p) => Math.hypot(p[0] - cx, p[1] - cz)));
    if (half < 12) continue;
    for (const e of edges) { let best = 5.5, at = null; for (let d = 0; d < e.length; d += 1) { const q = e.point(d), l = Math.hypot(q.x - cx, q.z - cz); if (l < best) { best = l; at = d; } } if (at !== null) e.stops.push({ s: Math.min(e.length - 0.5, at + Math.min(half - 2, 15)), halt: true }); }
  }
  for (const e of edges) e.stops.sort((a, b) => a.s - b.s);
  return edges;
}

export function walkGraph(city) {
  const lines = [];
  for (const t of Object.values(city.tiles)) for (const p of t.paths) if (p.k === 'f') lines.push({ pts: pts(p.p), oneway: false, info: { w: p.w / 100, lanes: 1, crossing: !!p.x } });
  return buildGraph(lines);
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
