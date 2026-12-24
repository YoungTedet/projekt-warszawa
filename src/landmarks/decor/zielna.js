// Detale pierzei Zielnej: łukowe okna i Kotwica PAST-y, kamienny front Małej PAST-y, podcień nad ul. Bagno, żebra szklanego sklepienia.
// Podział i kolory ze zdjęć (docs/referencje-zlota-chmielna.md); rozstaw i profile przybliżone.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { Wall } from './sciana.js';
import { ZIELNA, PAST, MALA, BAGNO, VAULT } from '../zielna.js';

const range = (n) => Array.from({ length: n }, (_, i) => i);
const PLASTER = 0x9d958b, DARK = 0x83776e, PALE = 0xbdb8ae, STONE = 0xd6d0c2, WOOD = 0x6e4c33, IRON = 0x1f2123, GOLD = 0xb98a2c, METAL = 0x54595c;

function past(C) {
  const L = PAST.u, F = new Wall(C, [0, 0], [L, 0], 1), sides = [new Wall(C, [L, 0], [L, PAST.v], 1), new Wall(C, [0, 0], [0, PAST.v], -1)], ts = [3.6, 8.3, 13, 17.7], W = 2.9;
  // Przyziemie: brunatne boniowanie, portal z czerwonego piaskowca i małe okna; lokale z OSM zostają na swoich miejscach.
  F.courses(0, 2.3, 0, 6.2, 0.62, 0.14, DARK); F.courses(6.3, 9.3, 0, 6.2, 0.62, 0.14, DARK); F.courses(12, 14.8, 0, 6.2, 0.62, 0.14, DARK); F.courses(18.6, L, 0, 6.2, 0.62, 0.14, DARK);
  for (const [a, b] of [[2.3, 6.3], [9.3, 12], [14.8, 18.6]]) F.courses(a, b, 3.72, 6.2, 0.62, 0.14, DARK);
  for (const t of [4.3, 16.7]) F.window(t, 1.5, 4.15, 5.75, { d: 0.15 }); for (const t of [7.8, 13.4]) F.window(t, 1.5, 1.1, 5.4, { d: 0.15, ny: 5 });
  const RED = 0x7c3d30; F.block(9.4, 9.95, 0, 3.2, 0, 0.42, RED); F.block(11.35, 11.9, 0, 3.2, 0, 0.42, RED); F.ring(10.65, 3.2, 0.72, 1.3, 0, 0.42, RED); F.block(9.2, 12.1, 4.55, 4.85, 0, 0.5, RED);
  F.quad(9.95, 11.35, 0, 3.2, 0.16, 0x2b1d17); F.half(10.65, 3.2, 0.72, 0.16, 0x39444a); F.quad(10.63, 10.67, 0, 3.2, 0.18, 0x0f0b09); for (const t of [10.12, 10.8]) F.quad(t, t + 0.38, 1.1, 2.8, 0.18, 0x3b474d);
  F.block(0, L, 6.2, 6.6, 0, 0.32, DARK);
  // Trzy grupy okien: najniższa w płytkich niszach z jasnym półkolem, dwie wyższe z pełnymi łukami.
  for (const t of ts) {
    F.quad(t - W / 2, t + W / 2, 6.9, 15.7, 0.012, PALE); F.half(t, 15.7, W / 2, 0.012, PALE); F.ring(t, 15.7, W / 2, W / 2 + 0.3, 0, 0.14, PLASTER);
    F.window(t, 2.2, 7.4, 9.5, { nx: 3 }); F.window(t, 2.2, 10.6, 14.9, { nx: 3, ny: 4 });
    F.window(t, 2.4, 18.9, 21, { nx: 3 }); F.archWindow(t, 2.4, 21.9, 25.2, { nx: 3, ny: 4, stone: PLASTER, rim: 0.22 }); F.block(t - 1.3, t + 1.3, 21.2, 21.75, 0, 0.12, PALE);
    F.window(t, 2.3, 28.2, 30, { nx: 3 }); F.archWindow(t, 2.4, 31.6, 35.3, { nx: 3, ny: 4, stone: PLASTER, rim: 0.22 });
  }
  for (const t of [1.05, 5.95, 10.65, 15.35, 20.25]) F.block(t - 0.55, t + 0.55, 6.6, 17.4, 0, 0.2, DARK);
  F.block(0, L, 17.4, 17.8, 0, 0.42, DARK); F.block(0, L, 17.8, 18, 0, 0.55, PLASTER);
  // Korona na trzech ścianach: wsporniki, jasne piętro z arkadami, gzyms i balustrada; narożne wykusze na konsolach.
  for (const [S, n] of [[F, 8], [sides[0], 6], [sides[1], 6]]) {
    const l = S.L, step = (l - 3) / n; S.quad(0, l, 38.4, PAST.top, 0.1, PALE); S.block(-0.35, l + 0.35, 38.2, 38.75, 0, 0.4, PALE); for (let i = 0; i <= 14; i++) S.block(0.3 + ((l - 0.6) * i) / 14 - 0.16, 0.3 + ((l - 0.6) * i) / 14 + 0.16, 37.7, 38.2, 0, 0.32, PALE);
    for (const i of range(n)) { const t = 1.5 + step * (i + 0.5); S.quad(t - 0.72, t + 0.72, 39.6, 43.3, 0.115, 0x837c72); S.half(t, 43.3, 0.72, 0.115, 0x837c72); S.archWindow(t, 1.05, 40.2, 42.9, { nx: 2, ny: 3, d: 0.125 }); S.ring(t, 43.3, 0.72, 0.92, 0.1, 0.24, PALE); S.block(t - step / 2 - 0.13, t - step / 2 + 0.13, 39.2, 43.3, 0.1, 0.26, PALE); }
    S.block(-0.3, l + 0.3, 44.9, 45.3, 0, 0.35, PALE); S.block(-0.55, l + 0.55, 45.3, 45.75, 0, 0.62, PALE, 0x7b7d7c); S.block(-0.2, l + 0.2, 45.75, PAST.top + 0.75, -0.3, 0.12, PALE);
  }
  for (const [u, v] of [[0.35, 0.35], [L - 0.35, 0.35]]) { C.taper(u, v, 0.25, 1.05, 30.6, 32, PALE); C.box(u - 1.05, u + 1.05, v - 1.05, v + 1.05, 32, 32.4, PALE); C.box(u - 0.85, u + 0.85, v - 0.85, v + 0.85, 32.4, 38.2, PLASTER); }
  for (const S of sides) for (const t of [4.6, 9, 13.4]) for (const y of [32.6, 35.6]) S.window(t, 1.1, y, y + 1.2, { nx: 1, ny: 1, rim: 0.12 });
  // Szklane piętro na tarasie i Kotwica.
  for (const [S, l] of [[new Wall(C, [2.6, 2.6], [L - 2.6, 2.6], 1), L - 5.2], [new Wall(C, [L - 2.6, 2.6], [L - 2.6, PAST.v - 0.2], 1), PAST.v - 2.8], [new Wall(C, [2.6, 2.6], [2.6, PAST.v - 0.2], -1), PAST.v - 2.8]]) { const n = Math.round(l / 1.6); for (const i of range(n)) S.window(((i + 0.5) * l) / n, l / n - 0.06, 46.9, 49.1, { nx: 1, ny: 2, glass: 0x5c7f82 }); S.block(-0.4, l + 0.4, 49.5, 49.85, -0.5, 0.5, 0x8e8f8c); }
  const K = new Wall(C, [L / 2 - 2, 3.2], [L / 2 + 2, 3.2], 1), q = (a, b, w = 0.42) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / n) * w / 2, y = ((b[0] - a[0]) / n) * w / 2, p = [[a[0] + x, a[1] + y], [a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y]]; K.poly(p, 0.22, GOLD); K.C.face(p.map(([t, h]) => K.at(t, h, -0.22)), GOLD, [-K.nu, 0, -K.nv]); };
  q([2, 50.4], [2, 55.2]); const arc = (cx, cy, r, a0, a1, n) => { for (const i of range(n)) { const s = (k) => { const a = a0 + ((a1 - a0) * k) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }; q(s(i), s(i + 1)); } };
  arc(2, 54.2, 1, Math.PI / 2, -Math.PI / 2, 7); arc(1.15, 51.3, 0.9, Math.PI, Math.PI * 2, 7); arc(2.85, 51.3, 0.9, Math.PI, Math.PI * 2, 7); q([0.05, 51], [0.25, 52]); q([3.95, 51], [3.75, 52]);
  for (const t of [1.2, 2.8]) C.bar(K.at(t, 49.8, -0.1), K.at(t, 51, -0.1), 0.12, METAL);
}

function mala(C) {
  const L = MALA.u1 - MALA.u0, F = new Wall(C, [MALA.u0, 0], [MALA.u1, 0], 1), ax = L / 7, T = range(7).map((i) => ax * (i + 0.5)), WIN = { frame: WOOD, glass: 0x4d555a, nx: 2, ny: 3 };
  F.courses(0, 0.7, 0, 5, 0.62, 0.16, STONE); F.courses(L - 0.7, L, 0, 5, 0.62, 0.16, STONE); F.block(0, L, 4.75, 5.15, 0, 0.34, STONE); F.block(0, L, 0, 0.7, 0, 0.12, 0x9f988a);
  const arches = [[T[0], 1.9], [T[4], 2.1], [T[6] - 0.1, 1.9]], shop = 7; // lokal z OSM stoi między drugą a trzecią osią
  for (const [t, w] of arches) F.archWindow(t, w, 1.2, 2.9, { frame: WOOD, glass: 0x4d555a, nx: 4, ny: 2, stone: STONE, rim: 0.45, d: 0.04 });
  const p = T[3]; if (Math.abs(p - shop) > 2.4) { F.ring(p, 2.7, 0.75, 1.25, 0, 0.3, STONE); F.block(p - 1.25, p - 0.75, 0, 2.7, 0, 0.3, STONE); F.block(p + 0.75, p + 1.25, 0, 2.7, 0, 0.3, STONE); F.quad(p - 0.75, p + 0.75, 0, 2.7, 0.03, 0x2a1b12); F.half(p, 2.7, 0.75, 0.03, 0x46525a); for (const s of [-1, 1]) F.poly([[p, 5.35], [p + s * 1.7, 4.75], [p + s * 1.7, 5.05], [p, 5.75]], 0.4, STONE); }
  for (const [i, t] of T.entries()) {
    F.window(t, 1.15, 5.75, 7.9, WIN); F.window(t, 1.15, 9.3, 11.4, WIN); F.window(t, 0.95, 13.4, 14.5, { ...WIN, ny: 2 }); F.window(t, 1.05, 16.8, 18.3, { ...WIN, ny: 2 }); F.half(t, 18.3, 0.52, 0.035, 0x4d555a);
    for (const [y, h] of [[5.6, 2.4], [9.15, 2.4], [13.2, 1.45], [16.6, 2.4]]) { F.block(t - 0.82, t - 0.6, y, y + h, 0, 0.12, STONE); F.block(t + 0.6, t + 0.82, y, y + h, 0, 0.12, STONE); F.block(t - 0.95, t + 0.95, y - 0.16, y, 0, 0.22, STONE); }
    if (i % 3 === 0) { F.block(t - 1.1, t + 1.1, 8.95, 9.15, 0, 0.85, STONE); F.rail(t - 1.05, t + 1.05, 9.15, 0.95, 0.8, IRON); for (const s of [-1.05, 1.05]) C.bar(F.at(t + s, 10.07, 0), F.at(t + s, 10.07, 0.8), 0.04, IRON); for (const s of [-1, 1]) F.poly([[t, 12.5], [t + s * 1.05, 11.75], [t + s * 1.05, 11.95], [t, 12.8]], 0.2, STONE); }
    F.block(t - 0.5, t + 0.5, MALA.top + 0.6, MALA.top + 1.35, 0.25, 0.42, STONE); F.ring(t, MALA.top + 1.35, 0, 0.5, 0.25, 0.42, STONE, 6, 0.7); // sterczyny balustrady
  }
  for (const i of range(8)) { const t = Math.min(L - 0.3, Math.max(0.3, i * ax)); F.block(t - 0.27, t + 0.27, 8.7, 20.4, 0, 0.1, STONE); F.block(t - 0.4, t + 0.4, 20.1, 20.6, 0, 0.3, STONE); }
  F.block(0, L, 8.35, 8.65, 0, 0.2, STONE); F.block(0, L, 12.95, 13.1, 0, 0.12, STONE); for (const i of range(28)) F.block((L * (i + 0.5)) / 28 - 0.14, (L * (i + 0.5)) / 28 + 0.14, 21.2, 21.7, 0, 0.62, STONE);
  F.block(0, L, 20.7, 21.2, 0, 0.3, STONE); F.block(0, L, 21.7, 22.2, 0, 0.95, STONE); F.block(0, L, 22.2, MALA.top + 0.05, 0, 1.1, STONE, 0x7e8386); F.rail(0, L, MALA.top + 0.05, 1.15, 0.33, IRON, 0.3);
  const R = new Wall(C, [MALA.u0, 1.5], [MALA.u1, 1.5], 1); for (const t of T) { R.window(t, 2.5, 24, 26.9, { frame: WOOD, glass: 0x4d555a, nx: 4, ny: 2 }); } for (const i of range(8)) R.block(Math.max(0, i * ax - 0.12), Math.min(L, i * ax + 0.12), 22.5, 28.2, 0, 0.24, METAL); R.block(0, L, 27.6, 28.4, 0, 0.5, METAL, 0x8b9194);
}

function bagno(C) {
  const { u0, core, u1, v: V, y, top } = BAGNO, F = new Wall(C, [core, -0.25], [u1, -0.25], 1), S = new Wall(C, [u1, 0], [u1, V], 1), G = 0xc9c9c4;
  for (const i of range(7)) { const h = 6 + i * 3.55; F.window(2, 1.05, h, h + 1.1, { nx: 1, ny: 5, frame: 0x8a9094, glass: 0x2c3a44 }); F.block(1.3, 2.7, h + 1.1, h + 1.25, 0, 0.5, G); if (h < 26) for (const t of [3, 7, 11, 15]) S.window(t, 1.5, h, h + 1.6, { nx: 2, ny: 1, frame: 0x6f777c, glass: 0x2c3a44 }); }
  F.window(3.2, 1.8, 0.05, 2.7, { nx: 2, ny: 1, frame: 0x4c5358, glass: 0x3a4750 }); F.block(2, 4.4, 2.85, 3, 0, 1.2, 0x8d9396);
  // Sufit nad ulicą: płyty, belki i rząd opraw; ściana sąsiada i schodów z cokołem.
  C.face([[u0, y - 0.03, 0], [core, y - 0.03, 0], [core, y - 0.03, V], [u0, y - 0.03, V]], 0xb4b3ad, [0, -1, 0]);
  for (const v of [1.1, 6.3, 11.5, 16.7]) C.box(u0, core, v - 0.25, v + 0.25, y - 0.42, y, 0xa9a8a2, { bottom: true });
  const g = [0, 0, -2, 0.4]; for (const v of [3.7, 8.9, 14.1]) for (const u of [49.9, 53.4]) { C.box(u - 0.65, u + 0.65, v - 0.16, v + 0.16, y - 0.16, y, 0x6b7073); C.face([[u - 0.6, y - 0.17, v - 0.12], [u + 0.6, y - 0.17, v - 0.12], [u + 0.6, y - 0.17, v + 0.12], [u - 0.6, y - 0.17, v + 0.12]], 0xfff0cf, [0, -1, 0], [g, g, g, g]); }
  for (const E of [new Wall(C, [MALA.u1, 0.05], [MALA.u1, V], 1), new Wall(C, [core, 0], [core, V], -1)]) { E.quad(0, V, 0, 0.7, 0.03, 0x77746c); E.quad(0, V, 0.7, 0.78, 0.035, 0x5d5a54); E.block(V * 0.3, V * 0.3 + 0.9, 0.5, 1.6, 0, 0.22, 0x8f9493); E.quad(V * 0.62, V * 0.62 + 1.1, 0.02, 2.15, 0.04, 0x5f666a); C.bar(E.at(1.2, 0.8, 0.07), E.at(1.2, y, 0.07), 0.09, 0x8b8f8f); }
  F.block(0, 0.12, y - 0.3, y + 0.2, 0, 0.2, G); const T = new Wall(C, [u0, 0], [core, 0], 1); T.block(0, core - u0, y - 0.15, y + 0.4, 0, 0.18, 0xe0ded6); T.block(0, core - u0, top - 1.3, top - 1, 0, 0.35, 0xe0ded6);
  C.box(u0 + 0.4, core - 0.4, 0.3, 0.36, top - 1.2, top - 0.1, 0x9fb3bb); for (const i of range(7)) C.box(u0 + 0.5 + i * 1.8, u0 + 0.56 + i * 1.8, 0.24, 0.3, top - 1.2, top, G);
}

function vault(C) { // stalowe łuki i podłużnice, betonowy cokół, ciemna pochylnia pod szkłem
  C.face([[-7.1, 0.02, -2.8], [7.1, 0.02, -2.8], [7.1, 0.02, 2.8], [-7.1, 0.02, 2.8]], 0x55565a, [0, 1, 0]); for (const i of range(9)) C.face([[-6.4 + i * 1.5, 0.03, -2.4], [-6.2 + i * 1.5, 0.03, -2.4], [-6.2 + i * 1.5, 0.03, 2.4], [-6.4 + i * 1.5, 0.03, 2.4]], 0x3c3d40, [0, 1, 0]);
  const { r, h } = VAULT, pt = (a, k = 1) => [h * Math.sin(a) * k, -r * Math.cos(a) * k], N = 10, c = 0x9ea6a6;
  for (const i of range(11)) { const u = -7.1 + i * 1.42; for (const j of range(N)) { const [y0, v0] = pt((Math.PI * j) / N, 1.012), [y1, v1] = pt((Math.PI * (j + 1)) / N, 1.012); C.bar([u, y0, v0], [u, y1, v1], 0.09, c); } }
  for (const a of [0.5, 1.05, Math.PI / 2, 2.09, 2.64]) { const [y, v] = pt(a, 1.012); C.bar([-7.1, y, v], [7.1, y, v], 0.06, c); }
  for (const s of [-1, 1]) { C.box(-7.25, 7.25, s * r - 0.15, s * r + 0.15, 0, 0.35, 0x8e8d88); for (const v of [-1.4, 0, 1.4]) C.bar([s * 7.1, 0, v], [s * 7.1, h * Math.sqrt(1 - (v / r) ** 2), v], 0.07, c); C.bar([s * 7.12, 2.2, -2.3], [s * 7.12, 2.2, 2.3], 0.07, c); }
}

export default function zielna({ facadeMaterial }) {
  const G = new Carver(VAULT), { r, h, l } = VAULT, p = (k) => [h * Math.sin((Math.PI * k) / 10), -r * Math.cos((Math.PI * k) / 10)];
  for (const k of range(10)) { const [a, b] = p(k), [c, d] = p(k + 1), m = (Math.PI * (k + 0.5)) / 10; G.face([[-l, a, b], [l, a, b], [l, c, d], [-l, c, d]], 0xd3e6e2, [0, Math.sin(m), -Math.cos(m)]); }
  for (const s of [-1, 1]) G.face(range(11).map((k) => [s * l, ...p(k)]), 0xd3e6e2, [s, 0, 0]);
  const glass = G.mesh(new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, shininess: 90, specular: 0x8899a0 }), { cast: false }); glass.name = 'zielna: szkło'; glass.boundingSphere = glass.geometry.boundingSphere; glass.userData.lod = { at: 160, near: glass.geometry, far: null };
  const C = new Carver(ZIELNA); past(C); mala(C); bagno(C); const V = new Carver(VAULT); V.mb = C.mb; vault(V);
  const m = C.mesh(facadeMaterial); m.name = 'zielna'; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at: 420, near: m.geometry, far: null }; return [m, glass];
}
