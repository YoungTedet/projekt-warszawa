// Wejścia do wieżowców zachodniej części: portale, drzwi obrotowe, daszki ze szkła lub blachy, wycieraczki i oprawy w podsufitce.
// Miejsca drzwi dobrane do ścian z OSM i zdjęć; dokładny podział stolarki jest przybliżony.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { Glass } from './szklo.js';
import { ARCADE } from '../skorki.js';
import { DOORS } from '../wejscia.js';
import { mat } from '../../world/przedmioty.js';

const STEEL = mat('stal', 0xa9aeb0), DARK = mat('lakier', 0x474b4e), MAT = mat('guma', 0x5a5b5c);

export default function wejscia({ propMaterial, lampMaterial }) {
  const body = new Carver(), lamp = new Carver(), glass = new Glass(), WARM = new THREE.Color(3, 2.8, 2.4);
  for (const d of DOORS) {
    const angle = (Math.atan2(-d.n[0], d.n[1]) * 180) / Math.PI, C = new Carver({ x: d.x, z: d.z, angle }), G = new Carver({ x: d.x, z: d.z, angle }); C.mb = body.mb; G.mb = lamp.mb;
    const W = (u, y, v) => { const [x, z] = C.world(u, v); return [x, y, z]; }, h = 3, w2 = d.w / 2, R = 1.4;
    for (const s of [-1, 1]) C.box(s * w2 - 0.12, s * w2 + 0.12, 0, 0.42, 0, h + 0.36, DARK);
    C.box(-w2, w2, 0, 0.42, h, h + 0.36, DARK, { bottom: true }); C.box(-w2, w2, 0, 2.4, 0, 0.014, MAT);
    // Drzwi obrotowe: bęben z ciemną pokrywą, słupki, skrzydła i gięte szyby po bokach.
    C.lathe(0, 0.5, [[0, 2.5], [R, 2.5], [R, h], [0, h]], 20, DARK);
    for (const a of [35, 90, 145]) { const q = (a * Math.PI) / 180, u = Math.cos(q) * R, v = 0.5 + Math.sin(q) * R; if (a !== 90) C.box(u - 0.04, u + 0.04, v - 0.04, v + 0.04, 0, 2.5, STEEL); }
    for (const s of [0, Math.PI]) for (let i = 0; i < 3; i++) { const P = (k) => { const a = s ? Math.PI - (k / 3) * 0.61 : (k / 3) * 0.61; return [Math.cos(a) * R, 0.5 + Math.sin(a) * R]; }, a = P(i), b = P(i + 1); glass.face(W(a[0], 0.1, a[1]), W(b[0], 0.1, b[1]), W(b[0], 2.5, b[1]), W(a[0], 2.5, a[1])); }
    for (let i = 0; i < 4; i++) { const a = 0.5 + (i * Math.PI) / 2, u = Math.cos(a) * (R - 0.06), v = Math.sin(a) * (R - 0.06); if (0.5 + v < 0.02) continue; glass.face(W(0, 0.1, 0.5), W(u, 0.1, 0.5 + v), W(u, 2.45, 0.5 + v), W(0, 2.45, 0.5)); for (const y of [0.1, 1.05, 2.42]) C.bar([0, y, 0.5], [u, y, 0.5 + v], 0.05, STEEL); }
    C.box(-0.04, 0.04, 0.46, 0.54, 0, 2.5, STEEL);
    // Drzwi rozwierane po bokach.
    for (const s of [-1, 1]) for (let u = R + 0.25; u + 0.95 < w2; u += 1.05) {
      const a = s * u, b = s * (u + 1); for (const q of [a, b]) C.box(q - 0.035, q + 0.035, 0.1, 0.18, 0, 2.5, STEEL); C.box(a, b, 0.1, 0.18, 2.44, 2.52, STEEL); C.box(a, b, 0.1, 0.18, 0.02, 0.14, STEEL); C.box(b - s * 0.14, b - s * 0.11, 0.2, 0.25, 0.8, 1.7, 0xd0d3d4);
    }
    if (!d.roof) continue;
    const [D, Y, kind] = d.roof, U = w2 + 0.9;
    if (kind === 'szkło') {
      glass.face(W(-U, Y + 0.22, 0.05), W(U, Y + 0.22, 0.05), W(U, Y + 0.02, D), W(-U, Y + 0.02, D)); C.box(-U, U, D - 0.08, D + 0.06, Y - 0.12, Y + 0.04, STEEL, { bottom: true });
      const n = Math.max(2, Math.round((2 * U) / 1.7)); for (let i = 0; i <= n; i++) { const u = -U + (2 * U * i) / n; C.face([[u, Y - 0.1, 0.05], [u, Y + 0.18, 0.05], [u, Y, D], [u, Y - 0.1, D]], STEEL, [1, 0, 0]); C.face([[u + 0.05, Y - 0.1, 0.05], [u + 0.05, Y + 0.18, 0.05], [u + 0.05, Y, D], [u + 0.05, Y - 0.1, D]], STEEL, [1, 0, 0]); C.face([[u - 0.03, Y - 0.1, 0.05], [u + 0.05, Y - 0.1, 0.05], [u + 0.05, Y - 0.1, D], [u - 0.03, Y - 0.1, D]], STEEL, [0, -1, 0]); if (!d.posts && i % 2 === 0) C.bar([u, Y + 0.1, D - 0.3], [u, Y + 1.9, 0.05], 0.035, STEEL); }
    } else { C.box(-U, U, 0.02, D, Y, Y + 0.32, DARK, { bottom: true, top: mat('beton', 0x55595b) }); C.box(-U - 0.03, U + 0.03, D - 0.05, D + 0.05, Y - 0.04, Y + 0.36, mat('stal', 0x8b9092), { bottom: true }); }
    if (d.posts) for (const s of [-1, 1]) C.lathe(s * (U - 0.5), D - 0.6, [[0.14, 0], [0.14, Y]], 12, STEEL);
    for (let u = -U + 0.9; u < U - 0.3; u += 1.8) G.box(u, u + 0.5, D * 0.55, D * 0.55 + 0.12, Y - 0.05, Y - 0.02, WARM, { bottom: true });
  }
  // Podcień LIM: pas opraw w podsufitce pod nadwieszonym piętrem i słupy (kolizje: skorki.js).
  { const [ax, az, bx, bz] = ARCADE.line, L = Math.hypot(bx - ax, bz - az), angle = (Math.atan2(bz - az, bx - ax) * 180) / Math.PI, C = new Carver({ x: ax, z: az, angle }), G = new Carver({ x: ax, z: az, angle }); C.mb = body.mb; G.mb = lamp.mb;
    for (const u of ARCADE.posts) C.box(u - 0.4, u + 0.4, -0.4, 0.4, 0, 5, mat('granit', 0x6f706c)); C.box(0, L, 0.9, 1.0, 4.9, 4.99, 0x3b3d3d, { bottom: true });
    for (let u = 2; u < L - 2; u += 3.6) G.box(u, u + 1.5, 3.2, 3.36, 4.93, 4.97, WARM, { bottom: true }); }
  const m = body.mesh(propMaterial); m.name = 'wejścia zachód'; const l = lamp.mesh(lampMaterial, { cast: false }); l.name = 'oprawy wejść';
  return [m, l, glass.mesh('szkło wejść')];
}
