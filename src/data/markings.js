// Oznakowanie poziome z tagów OSM: linie między pasami, podwójna ciągła, linie zatrzymania, strzałki i ślady ruchu przed światłami.
// Odcinki tej samej ulicy łączymy w ciągi, żeby rytm kresek nie zaczynał się od nowa w każdym węźle. Kreski układa dopiero ground.js.
import { distToSegment } from '../geo/polygon.js';
import { boxGrid } from '../geo/grid.js';

export const LINE = { SOLID: 0, DASH: 1, WARN: 2, GUIDE: 3, DOUBLE: 4 }; // ciągła, 2/4 m, ostrzegawcza 4/2 m, prowadząca 1/1 m, podwójna ciągła
export const ARROW = { LEFT: 1, THROUGH: 2, RIGHT: 4, BUS: 8, REVERSE: 16 };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), key = (p) => `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const RANK = { primary: 3, secondary: 2, tertiary: 1.5 };

// Układ pasów widziany w kierunku linii OSM: granice jako przesunięcia w prawo od osi i rozdział kierunków.
function layout(r) {
  const n = r.l || 1, w = 2 * r.h, t = r.t ?? {}; if (r.o) return { n, fwd: n, w };
  let f = Number(t['lanes:forward']) || 0, b = Number(t['lanes:backward']) || 0; if (!f && b) f = n - b; if (!f) f = Math.ceil(n / 2); return { n, fwd: Math.max(0, Math.min(n, f)), w };
}
const bits = (s) => { let k = 0; for (const q of s.split(';')) k |= /reverse/.test(q) ? ARROW.REVERSE : /left/.test(q) ? ARROW.LEFT : /right/.test(q) ? ARROW.RIGHT : /through/.test(q) ? ARROW.THROUGH : 0; return k; };

export function markings({ roads, paths, signals, inBox, onTrack = () => false }) {
  const major = roads.filter((r) => !r.m), lines = [], arrows = [], stops = [], wear = new Map();
  const segs = major.flatMap((r) => r.p.slice(1).map((q, i) => ({ a: r.p[i], b: q, h: r.h, r }))), grid = boxGrid(segs, (s) => [Math.min(s.a[0], s.b[0]) - s.h, Math.min(s.a[1], s.b[1]) - s.h, Math.max(s.a[0], s.b[0]) + s.h, Math.max(s.a[1], s.b[1]) + s.h], 2, 20);
  const cross = paths.filter((p) => p.x).flatMap((p) => p.p.slice(1).map((q, i) => ({ a: p.p[i], b: q, half: p.k === 'c' ? p.h + 0.5 : 2.6, bike: p.k === 'c' }))), crossGrid = boxGrid(cross, (s) => [Math.min(s.a[0], s.b[0]), Math.min(s.a[1], s.b[1]), Math.max(s.a[0], s.b[0]), Math.max(s.a[1], s.b[1])], 4, 20);

  // ---------- ciągi ----------
  const ends = new Map(); for (const r of major) for (const e of [0, 1]) { const k = key(e ? r.p.at(-1) : r.p[0]); if (!ends.has(k)) ends.set(k, []); ends.get(k).push({ r, e }); }
  const head = (r, e) => { const a = e ? r.p.at(-2) : r.p[0], b = e ? r.p.at(-1) : r.p[1]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }, used = new Set(), strings = [];
  const next = (r, d) => { // następny odcinek za końcem r (d: 1 zgodnie z linią, −1 pod prąd)
    const at = key(d > 0 ? r.p.at(-1) : r.p[0]), h = head(r, d > 0 ? 1 : 0) + (d > 0 ? 0 : Math.PI); let best = null, bd = 0.6;
    for (const q of ends.get(at) ?? []) { if (q.r === r || used.has(q.r) || !!q.r.o !== !!r.o || (q.r.n !== r.n && !(r.o && Math.abs(q.r.h - r.h) < 0.6 && /^Rondo/.test(q.r.n ?? '') === /^Rondo/.test(r.n ?? '')))) continue; const nd = q.e ? -1 : 1; if (r.o && nd !== d) continue; const t = Math.abs(turn(h, head(q.r, q.e) + (q.e ? Math.PI : 0))) + (q.r.n === r.n ? 0 : 0.2) + Math.abs(q.r.h - r.h) * 0.05; if (t < bd) { bd = t; best = { r: q.r, d: nd }; } }
    return best;
  };
  for (const r of [...major].sort((a, b) => b.h - a.h)) {
    if (used.has(r)) continue; used.add(r); const list = [{ r, d: 1 }]; let q;
    while ((q = next(list.at(-1).r, list.at(-1).d))) { used.add(q.r); list.push(q); }
    while ((q = next(list[0].r, -list[0].d))) { used.add(q.r); list.unshift({ r: q.r, d: -q.d }); }
    const S = { list, V: [], at: [0], ring: /^Rondo/.test(r.n ?? ''), rank: 0, set: new Set(list.map((l) => l.r)) }; let s = 0;
    for (const l of list) { const p = l.d > 0 ? l.r.p : [...l.r.p].reverse(); l.s0 = s; if (!S.V.length) S.V.push(p[0]); for (let i = 1; i < p.length; i++) { const D = dist(p[i], S.V.at(-1)); if (D < 0.01) continue; s += D; S.V.push(p[i]); S.at.push(s); } l.s1 = s; S.rank = Math.max(S.rank, RANK[l.r.t?.highway] ?? 1); }
    if (S.ring) S.rank = 9; if (S.V.length > 1) { S.L = s; strings.push(S); }
  }
  for (const S of strings) S.N = S.V.map((p, i) => { const d = (a, b) => { const L = dist(a, b) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }, a = i ? d(S.V[i - 1], p) : d(p, S.V[1]), b = i < S.V.length - 1 ? d(p, S.V[i + 1]) : a, k = 1 / Math.max(0.5, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) * k, (a[1] + b[1]) * k]; });
  const point = (S, s, o = 0) => { let i = 1; while (i < S.at.length - 1 && S.at[i] < s) i++; const A = S.V[i - 1], B = S.V[i], M = S.N[i - 1], N = S.N[i], t = Math.max(0, Math.min(1, (s - S.at[i - 1]) / (S.at[i] - S.at[i - 1]))); return [A[0] + M[0] * o + (B[0] + N[0] * o - A[0] - M[0] * o) * t, A[1] + M[1] * o + (B[1] + N[1] * o - A[1] - M[1] * o) * t, Math.atan2(B[1] - A[1], B[0] - A[0])]; };
  const where = new Map(); for (const S of strings) for (const r of S.set) where.set(r, S);
  const project = (S, x, z) => { let b = { d: 1e9 }; for (let i = 1; i < S.V.length; i++) { const A = S.V[i - 1], B = S.V[i], L = S.at[i] - S.at[i - 1], t = Math.max(0, Math.min(1, ((x - A[0]) * (B[0] - A[0]) + (z - A[1]) * (B[1] - A[1])) / (L * L))), d = Math.hypot(A[0] + (B[0] - A[0]) * t - x, A[1] + (B[1] - A[1]) * t - z); if (d < b.d) b = { d, s: S.at[i - 1] + L * t, ang: Math.atan2(B[1] - A[1], B[0] - A[0]) }; } return b; };

  // ---------- przejścia i linie zatrzymania na każdym ciągu ----------
  for (const S of strings) {
    S.cuts = []; S.stops = [];
    for (let i = 1; i < S.V.length; i++) { const A = S.V[i - 1], B = S.V[i], L = S.at[i] - S.at[i - 1], near = new Set(); for (let u = 0; u <= L; u += 8) for (const c of crossGrid.at(A[0] + ((B[0] - A[0]) * u) / L, A[1] + ((B[1] - A[1]) * u) / L)) near.add(c); for (const c of crossGrid.at(...B)) near.add(c);
      for (const c of near) { const ux = B[0] - A[0], uz = B[1] - A[1], vx = c.b[0] - c.a[0], vz = c.b[1] - c.a[1], det = ux * vz - uz * vx, sin = Math.abs(det) / (L * (Math.hypot(vx, vz) || 1)); if (sin < 0.35) continue; const t = ((c.a[0] - A[0]) * vz - (c.a[1] - A[1]) * vx) / det, u = ((c.a[0] - A[0]) * uz - (c.a[1] - A[1]) * ux) / det; if (t < 0 || t > 1 || u < -0.05 || u > 1.05) continue; const s = S.at[i - 1] + t * L, half = c.half / sin + 0.35 * 2 * (1 - sin); S.cuts.push([s - half, s + half, !c.bike]); } }
    S.cuts.sort((a, b) => a[0] - b[0]); const m = []; for (const c of S.cuts) if (m.length && c[0] < m.at(-1)[1] + 1.2) { m.at(-1)[1] = Math.max(m.at(-1)[1], c[1]); m.at(-1)[2] ||= c[2]; } else m.push([...c]); S.cuts = m;
  }
  for (const [x, z, ang] of signals) for (const s of new Set(grid.at(x, z).map((q) => where.get(q.r)))) {
    if (!s) continue; const q = project(s, x, z); if (q.d > 0.6) continue; const c = Math.cos(turn(ang, q.ang)); if (Math.abs(c) < 0.7) continue; const d = Math.sign(c), l = s.list.find((e) => q.s >= e.s0 - 0.01 && q.s <= e.s1 + 0.01); if (!l || (l.r.o && d !== l.d)) continue;
    if (!s.stops.some((e) => e.d === d && Math.abs(e.s - q.s) < 3)) s.stops.push({ s: q.s - 0.4 * d, d });
  }

  // ---------- linie ----------
  const over = (S, p, o) => { let hit = false; for (const s of grid.at(p[0], p[1])) { if (S.set.has(s.r)) continue; const B = where.get(s.r); if (!B || distToSegment(p[0], p[1], ...s.a, ...s.b) > s.h - 0.3) continue; if (B.rank > S.rank || (B.rank === S.rank && !S.ring)) return 2; if (S.ring || S.rank > B.rank) hit = true; } return hit ? 1 : 0; };
  const high = (S, s) => S.list.some((l) => l.r.up && s >= l.s0 && s <= l.s1); // jezdnię na wiadukcie maluje jego własny model
  const STEP = 0.25, junction = (S, st) => { // koniec skrzyżowania za linią zatrzymania: ostatni punkt przykryty inną jezdnią albo przejściem
    let end = st.s, clear = 0; for (let k = 0; k < 70 / 0.5 && clear < 7; k++) { const s = st.s + st.d * k * 0.5; if (s < 0 || s > S.L) break; if (S.cuts.some((c) => s > c[0] && s < c[1]) || over(S, point(S, s))) { end = s; clear = 0; } else clear += 0.5; } return end; };
  for (const S of strings) {
    for (const st of S.stops) st.end = S.ring ? st.s + st.d * 1.2 : junction(S, st);
    const groups = []; for (const l of S.list) { const y = layout(l.r), g = groups.at(-1), f = l.d > 0 ? y.fwd : y.n - y.fwd; if (g && g.n === y.n && g.f === f && Math.abs(g.w - y.w) < 0.15) g.s1 = l.s1; else groups.push({ n: y.n, f, w: y.w, s0: l.s0, s1: l.s1, one: !!l.r.o, d: l.d }); }
    for (const g of groups) for (let k = 1; k < g.n; k++) {
      // Ruch prawostronny: pasy zgodne z ciągiem leżą po prawej, więc k liczone od lewej krawędzi.
      const o = -g.w / 2 + (g.w * k) / g.n, back = g.n - g.f, mid = !g.one && k === back, dirs = g.one ? [1] : mid ? [1, -1] : [k > back ? 1 : -1];
      const style = (s) => {
        const p = point(S, s, o); if (!inBox(p[0], p[1], 0) || onTrack(p[0], p[1]) || high(S, s)) return -1; if (S.cuts.some((c) => s > c[0] && s < c[1])) return -1;
        for (const st of S.stops) if ((s - st.s) * st.d > -0.15 && (st.end - s) * st.d > 0) return -1;
        const c = over(S, p, o); if (c === 2) return -1; if (c === 1 && S.ring) return LINE.GUIDE;
        if (mid && g.n > 2) return LINE.DOUBLE;
        for (const st of S.stops) if (dirs.includes(st.d)) { const d = (st.s - s) * st.d; if (d >= 0 && d < 20) return LINE.SOLID; if (d >= 20 && d < 44 && !S.ring) return LINE.WARN; }
        for (const c2 of S.cuts) if (c2[2]) for (const d0 of dirs) { const d = d0 > 0 ? c2[0] - s : s - c2[1]; if (d >= 0 && d < 9) return LINE.SOLID; }
        return LINE.DASH;
      };
      let from = -1, was = -1; const n = Math.max(1, Math.round((g.s1 - g.s0) / STEP)), h = (g.s1 - g.s0) / n;
      for (let i = 0; i <= n; i++) { const now = i < n ? style(g.s0 + (i + 0.5) * h) : -1; if (now === was) continue; if (was >= 0) { const a = g.s0 + from * h, b = g.s0 + i * h; if (b - a > (was === LINE.SOLID || was === LINE.DOUBLE ? 1.5 : 1.9)) lines.push({ k: was, p: [point(S, a, o), ...S.V.map((_, j) => j).filter((j) => S.at[j] > a + 0.05 && S.at[j] < b - 0.05).map((j) => point(S, S.at[j], o)), point(S, b, o)].map((q) => [q[0], q[1]]) }); } from = i; was = now; }
    }

    // ---------- linie zatrzymania i strzałki ----------
    const lane = (g, i, d) => -g.w / 2 + (g.w * ((d > 0 ? g.n - g.f : 0) + i + 0.5)) / g.n, at = (s) => groups.find((g) => s >= g.s0 - 0.01 && s <= g.s1 + 0.01);
    for (const st of S.stops) {
      const g = at(st.s); if (!g) continue; const a = st.d > 0 ? -g.w / 2 + (g.w * (g.n - g.f)) / g.n : -g.w / 2, b = st.d > 0 ? g.w / 2 : -g.w / 2 + (g.w * (g.n - g.f)) / g.n, e = [a + 0.18, b - 0.18]; if (e[1] - e[0] < 1.5) continue;
      const P = point(S, st.s, e[0]), Q = point(S, st.s, e[1]), M = point(S, st.s, (a + b) / 2); if (!inBox(M[0], M[1], 0) || over(S, M) === 2 || high(S, st.s)) continue;
      stops.push({ x: (P[0] + Q[0]) / 2, z: (P[1] + Q[1]) / 2, a: Math.atan2(Q[1] - P[1], Q[0] - P[0]), w: dist(P, Q) }); st.line = true;
      for (const l of S.list) { const lo = Math.max(l.s0, st.d > 0 ? st.s - 34 : st.s), hi = Math.min(l.s1, st.d > 0 ? st.s : st.s + 34); if (hi - lo < 0.5) continue; const v = (s) => Math.round(100 * Math.max(0, 1 - Math.abs(st.s - s) / 34)), u = l.d > 0 ? [lo - l.s0, hi - l.s0, v(lo), v(hi)] : [l.s1 - hi, l.s1 - lo, v(hi), v(lo)]; if (!wear.has(l.r)) wear.set(l.r, []); wear.get(l.r).push([Math.round(u[0] * 100), Math.round(u[1] * 100), u[2], u[3]]); }
    }
    for (const d of [1, -1]) {
      const tag = (l) => { const t = l.r.t ?? {}, same = l.d === d, v = l.r.o ? (same ? t['turn:lanes'] : null) : same ? t['turn:lanes:forward'] : t['turn:lanes:backward'], bus = l.r.o ? (same ? t['bus:lanes'] ?? t['psv:lanes'] : null) : null; return v || bus ? { v: (v ?? '').split('|').map(bits), bus: (bus ?? '').split('|').map((q) => /designated/.test(q)) } : null; };
      const runs = []; for (const l of d > 0 ? S.list : [...S.list].reverse()) { const t = tag(l), id = t && JSON.stringify(t), q = runs.at(-1), a = d > 0 ? l.s0 : l.s1, b = d > 0 ? l.s1 : l.s0; if (t && q && q.id === id && Math.abs(q.b - a) < 0.05) q.b = b; else if (t) runs.push({ ...t, id, a, b }); }
      for (const q of runs) {
        const st = S.stops.filter((e) => e.d === d && (e.s - q.a) * d > 4 && (e.s - q.b) * d < 45).sort((e, f) => (e.s - f.s) * d)[0], ref = st ? st.s : q.b - d * 4;
        for (const back of [7, 27, 50]) { const s = ref - d * back; if ((s - q.a) * d < 3 || (q.b - s) * d < 1.5) continue; const g = at(s); if (!g || S.cuts.some((c) => s > c[0] - 3.5 && s < c[1] + 3.5) || S.stops.some((e) => (s - e.s) * e.d > -4 && (e.end - s) * e.d > -3)) continue;
          const m = d > 0 ? g.f : g.n - g.f; for (let i = 0; i < m; i++) { const code = (q.v.length === m ? q.v[i] : 0) | (q.bus.length === m && q.bus[i] ? ARROW.BUS : 0); if (!code) continue; const o = d > 0 ? lane(g, i, 1) : lane(g, m - 1 - i, -1), p = point(S, s, o); if (inBox(p[0], p[1], 0) && !over(S, p) && !high(S, s) && !onTrack(p[0], p[1])) arrows.push({ x: p[0], z: p[1], a: p[2] + (d > 0 ? 0 : Math.PI), k: code }); } }
      }
    }
  }
  return { lines, arrows, stops, wear, strings: strings.length };
}
