// Wykrywa pokrywające się powierzchnie i bryły bez podparcia. Używane przy budowie danych i w teście geometrii.
import { inPolygon, innerPoint, bounds } from '../geo/polygon.js';

const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };

export function findOverlaps(buildings) {
  const S = buildings.map((b) => {
    const rings = b.r.map(pts);
    return { b, rings, bb: bounds(rings[0]), pt: innerPoint(rings), y0: b.y0 / 100, y1: b.y1 / 100, top: (b.y1 - (b.rh || 0)) / 100 };
  });
  const looks = (s) => `${s.b.g}|${s.b.s}|${s.b.c}|${s.b.y0}|${s.b.y1}`, walls = [], roofs = [], floating = [];
  const near = (a, b, m = 0) => a.bb[0] <= b.bb[2] + m && b.bb[0] <= a.bb[2] + m && a.bb[1] <= b.bb[3] + m && b.bb[1] <= a.bb[3] + m;
  const segs = (s) => (s.segs ??= s.rings.flatMap((r, ri) => r.flatMap((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), iv = s.b.w?.[`${ri}:${i}`]?.map((v) => v / 100) ?? [s.y0, s.top]; return L > 0.3 ? [{ p, q, L, d: [(q[0] - p[0]) / L, (q[1] - p[1]) / L], iv }] : []; })));
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const a = S[i], c = S[j];
    if (!near(a, c)) continue;
    if (!a.b.loft && !c.b.loft && looks(a) !== looks(c)) for (const e of segs(a)) for (const f of segs(c)) {
      if (e.d[0] * f.d[0] + e.d[1] * f.d[1] < 0.9998) continue;
      const off = (p) => (p[0] - e.p[0]) * -e.d[1] + (p[1] - e.p[1]) * e.d[0];
      if (Math.abs(off(f.p)) > 0.012 || Math.abs(off(f.q)) > 0.012) continue;
      const t = (p) => (p[0] - e.p[0]) * e.d[0] + (p[1] - e.p[1]) * e.d[1], len = Math.min(e.L, t(f.q)) - Math.max(0, t(f.p));
      let h = 0;
      for (let m = 0; m < e.iv.length; m += 2) for (let n = 0; n < f.iv.length; n += 2) h += Math.max(0, Math.min(e.iv[m + 1], f.iv[n + 1]) - Math.max(e.iv[m], f.iv[n]));
      if (len > 0.3 && h > 0.2) walls.push({ a: a.b, b: c.b, m2: len * h, s: `${a.b.id}+${c.b.id} (${e.p.map(Math.round)}) ${(len * h).toFixed(0)} m²` });
    }
    if (Math.abs(a.y1 - c.y1) < 0.02 && !a.b.rs && !c.b.rs && (a.b.rc !== c.b.rc || a.b.c !== c.b.c || a.b.g !== c.b.g) && (inPolygon(...a.pt, c.rings) || inPolygon(...c.pt, a.rings))) roofs.push({ a: a.b, b: c.b, s: `${a.b.id}+${c.b.id} (${a.pt.map(Math.round)}) y=${a.y1}` });
  }
  for (const s of S) if (s.y0 > 8 && !s.b.k && !S.some((o) => o !== s && o.y0 < s.y0 && o.y1 >= s.y0 - 1.3 && near(o, s) && [s.pt, ...s.rings[0].map(([x, z]) => [x + (s.pt[0] - x) * 0.03, z + (s.pt[1] - z) * 0.03])].some((p) => inPolygon(...p, o.rings)))) floating.push(`${s.b.id} (${s.pt.map(Math.round)}) y0=${s.y0}`);
  walls.sort((a, b) => b.m2 - a.m2);
  return { walls, roofs, floating };
}

// Rozsuwa kolidujące powierzchnie: mniejsza bryła rośnie o 3 cm i jednoznacznie wygrywa.
export function separate(buildings) {
  const span = (b) => { const [x0, z0, x1, z1] = bounds(pts(b.r[0])); return (x1 - x0) * (z1 - z0); };
  let n = 0;
  for (let pass = 0; pass < 4; pass++) {
    const { walls, roofs } = findOverlaps(buildings);
    if (!walls.length && !roofs.length) break;
    const up = new Set(roofs.map(({ a, b }) => (span(a) < span(b) ? a : b))), out = new Set(walls.map(({ a, b }) => (span(a) < span(b) ? a : b)));
    for (const b of up) { // ściany sięgające dachu rosną razem z nim
      for (const iv of Object.values(b.w ?? {})) if (iv.at(-1) === b.y1) iv[iv.length - 1] += 3;
      b.y1 += 3; n++;
    }
    for (const b of out) {
      const [cx, cz] = innerPoint(b.r.map(pts)).map((v) => v * 100);
      b.r[0] = b.r[0].map((v, i) => v + 3 * Math.sign(v - (i % 2 ? cz : cx))); n++;
    }
  }
  return n;
}
