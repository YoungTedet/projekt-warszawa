import * as THREE from 'three';
import earcut from 'earcut';
import { bounds } from '../geo/polygon.js';

// Gzyms: pas wystający ze ściany na całym obwodzie, z przyciętymi narożnikami. gaps zwraca przerwy [od, do] w metrach (drzwi w cokole).
export function moulding(mb, rings, y, h, out, col, e, skip = () => false, gaps = () => null) {
  rings.forEach((r, ri) => {
    const n = r.length, N = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; });
    const O = r.map((p, i) => { const a = N[(i + n - 1) % n], b = N[i], k = out * Math.min(2, 1 / Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1])); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
    r.forEach((p, i) => {
      if (skip(ri, i)) return;
      const j = (i + 1) % n, q = r[j], a = O[i], b = O[j], [nx, nz] = N[i];
      const quad = (A, ya, B, yb, C, yc, D, yd, m) => { const v = (P, yy) => mb.vert(P[0], yy, P[1], ...m, col, ...e), i0 = v(A, ya), i1 = v(B, yb), i2 = v(C, yc), i3 = v(D, yd); mb.tri(i0, i1, i2); mb.tri(i0, i2, i3); };
      const strip = (p, q, a, b) => {
        quad(a, y, a, y + h, b, y + h, b, y, [nx, 0, nz]);
        quad(a, y + h, p, y + h, q, y + h, b, y + h, [0, 1, 0]);
        if (y > 1) quad(p, y, a, y, b, y, q, y, [0, -1, 0]);
      };
      const cuts = gaps(ri, i); if (!cuts?.length) { strip(p, q, a, b); return; }
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (t) => { const P = [p[0] + ((q[0] - p[0]) * t) / L, p[1] + ((q[1] - p[1]) * t) / L]; return [P, [P[0] + nx * out, P[1] + nz * out]]; };
      const tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L; let P = p, A = a;
      for (const [t0, t1] of [...cuts].sort((m, n) => m[0] - n[0])) {
        const [e0, o0] = at(t0), [e1, o1] = at(t1); strip(P, e0, A, o0);
        quad(o0, y, o0, y + h, e0, y + h, e0, y, [tx, 0, tz]); quad(e1, y, e1, y + h, o1, y + h, o1, y, [-tx, 0, -tz]); P = e1; A = o1;
      }
      strip(P, q, A, b);
    });
  });
}

// Dach dwuspadowy ('g') lub czterospadowy ('h') nad dowolnym obrysem: wysokość zależy od odległości od osi najdłuższej ściany.
export function pitchedRoof(mb, ring, y, rh, kind, col, wallCol, flat) {
  let best = 0, ang = 0;
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best) { best = L; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
  let c = Math.cos(ang), s = Math.sin(ang), loc = ring.map(([x, z]) => [x * c + z * s, -x * s + z * c]), [u0, v0, u1, v1] = bounds(loc);
  if (u1 - u0 < v1 - v0) { ang += Math.PI / 2; c = Math.cos(ang); s = Math.sin(ang); loc = ring.map(([x, z]) => [x * c + z * s, -x * s + z * c]); [u0, v0, u1, v1] = bounds(loc); }
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, U = (u1 - u0) / 2, W = Math.max(0.5, (v1 - v0) / 2), P = loc.map(([u, v]) => [u - cu, v - cv]);
  const clip = (poly, f) => { const o = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if (fa >= 0 !== fb >= 0) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return o; };
  const side = ([, v]) => W - Math.abs(v), end = ([u]) => U - Math.abs(u), H = (p) => (rh * Math.max(0, kind === 'h' ? Math.min(side(p), end(p)) : side(p))) / W;
  const world = ([u, v]) => { const a = u + cu, b = v + cv; return [a * c - b * s, a * s + b * c]; };
  const faces = [];
  for (const k of [1, -1]) {
    const half = clip(P, ([, v]) => v * k);
    if (kind === 'g') faces.push(half); else {
      // połać boczna: tam gdzie bliżej do okapu niż do szczytu; dwie połacie szczytowe
      faces.push(clip(clip(half, ([u, v]) => (U - u) - (W - v * k)), ([u, v]) => (U + u) - (W - v * k)));
      for (const m of [1, -1]) faces.push(clip(clip(half, ([u]) => u * m), ([u, v]) => (W - v * k) - (U - u * m)));
    }
  }
  for (const f of faces) {
    if (f.length < 3) continue;
    const V = f.map((p) => { const w = world(p); return new THREE.Vector3(w[0], y + H(p), w[1]); }), t = earcut(f.flat());
    for (let i = 0; i < t.length; i += 3) {
      const a = V[t[i]], b = V[t[i + 1]], d = V[t[i + 2]], n = new THREE.Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize(), up = n.y > 0; if (!up) n.negate();
      const id = [a, b, d].map((w) => mb.vert(w.x, w.y, w.z, n.x, n.y, n.z, col, ...flat)); if (up) mb.tri(...id); else mb.tri(id[0], id[2], id[1]);
    }
    f.forEach((p, i) => { // szczyty: ściana od okapu do połaci, tylko na obrysie
      const q = f[(i + 1) % f.length], onEdge = P.some((a, k) => { const b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dist = (r) => Math.abs((r[0] - a[0]) * (b[1] - a[1]) - (r[1] - a[1]) * (b[0] - a[0])) / L; return dist(p) < 0.02 && dist(q) < 0.02; });
      if (!onEdge || H(p) + H(q) < 0.05) return;
      const A = world(p), B = world(q), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n = [(B[1] - A[1]) / L, 0, -(B[0] - A[0]) / L], v = (w, yy) => mb.vert(w[0], yy, w[1], ...n, wallCol, ...flat);
      const i0 = v(A, y), i1 = v(A, y + H(p)), i2 = v(B, y + H(q)), i3 = v(B, y); mb.tri(i0, i1, i2); mb.tri(i0, i2, i3); mb.tri(i0, i2, i1); mb.tri(i0, i3, i2);
    });
  }
}
