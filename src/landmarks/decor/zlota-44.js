// Powłoka żagla Złotej 44: ściany wschodnia, południowa i północna ze ściętą górą, tył szczytu i skośny dach za nim.
import { skinMaterial, SkinMesh, look, MODE } from './skorki.js';
import { SE, NE, SW, NW, TOP, BASE, CORE_TOP, FOLD, at } from '../zlota-44.js';

export default function zlota44({ worldUniforms }) {
  const mb = new SkinMesh(), glass = 0x223c42;
  const sail = look({ mode: MODE.SAIL, panel: 0xe2e7e9, glass, seed: 0.23 }), low = look({ mode: MODE.STRIPES, panel: 0xdde3e5, glass, seed: 0.61 }), back = look({ mode: MODE.PANEL, panel: 0xb9bfc1, glass, bay: 1.5, lo: 0 });
  // Pas ściany między dwiema krawędziami A i B, od y0 do linii łączącej ich szczyty.
  const wall = (A, B, ya, yb, y0a, y0b, o, NU, NV, bay = 1.5, floor = 3.4) => {
    const id = [];
    for (let i = 0; i <= NU; i++) {
      const k = i / NU, top = ya + (yb - ya) * k, bot = y0a + (y0b - y0a) * k, col = [];
      for (let j = 0; j <= NV; j++) {
        const y = bot + ((top - bot) * j) / NV, a = [A.s(y), A.t(y)], b = [B.s(y), B.t(y)], [x, z] = at(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        col.push(mb.vert([x, y, z], [0, 0, 0], (k * L) / bay, y / floor, o));
      }
      id.push(col);
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; mb.tri(a, c, b); mb.tri(a, d, c); }
  };
  wall(SE, NE, TOP.se, TOP.ne, BASE, BASE, sail, 16, 40);
  wall(SW, SE, TOP.sw, TOP.se, FOLD, FOLD, sail, 12, 26);
  wall(SW, SE, FOLD, FOLD, BASE, BASE, low, 12, 20);
  wall(NE, NW, TOP.ne, TOP.nw, BASE, BASE, sail, 8, 30);
  // Skośny dach między ściętą krawędzią a trzonem.
  const E = [TOP.se, TOP.ne], roof = (P, Q) => { const v = (p) => mb.vert(p, [0, 0, 0], p[0] / 1.5, p[2] / 1.5, back); for (let i = 0; i < P.length - 1; i++) { const a = v(P[i]), b = v(P[i + 1]), c = v(Q[i + 1]), d = v(Q[i]); mb.tri(a, c, b); mb.tri(a, d, c); } };
  const edge = (A, B, ya, yb) => Array.from({ length: 13 }, (_, i) => { const k = i / 12, y = ya + (yb - ya) * k, [x, z] = at(A.s(y) + (B.s(y) - A.s(y)) * k, A.t(y) + (B.t(y) - A.t(y)) * k); return [x, y - 0.05, z]; });
  const inner = (P, s0, t0, s1, t1) => P.map(([, y], i) => { const k = i / 12, [x, z] = at(s0 + (s1 - s0) * k, t0 + (t1 - t0) * k); return [x, Math.min(CORE_TOP - 0.5, y - 3), z]; });
  const e1 = edge(SE, NE, ...E), e2 = edge(SW, SE, TOP.sw, TOP.se);
  roof(e1, inner(e1, 39.6, -8.45, 2.6, -8.45)); roof(e2, inner(e2, 40.2, -21, 39.6, -8.45));
  const e3 = edge(NE, NW, TOP.ne, TOP.nw); roof(e3, inner(e3, 2.6, -8.45, 3, -13));
  const m = mb.build(skinMaterial(worldUniforms), 'żagiel Złotej 44');
  m.geometry.computeVertexNormals(); m.castShadow = true;
  return [m];
}
