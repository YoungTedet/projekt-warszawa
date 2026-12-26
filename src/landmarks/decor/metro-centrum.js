// Szklane budki nad zejściami do stacji Świętokrzyska, windy metra i żaluzje czerpni (dane: landmarks/metro-centrum.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Carver } from './rzezbiarz.js';
import { Glass } from './szklo.js';
import { SHEDS, LIFTS, VENTS } from '../metro-centrum.js';

const STEEL = 0x8f9496, DARK = 0x24272a, STONE = 0x8b8984, TINT = new THREE.MeshLambertMaterial({ color: 0xa9b832, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
export default function metroCentrum({ propMaterial, lampMaterial }) {
  if (!LIFTS.length) return [];
  const list = [], glow = [], tinted = new Glass(), clear = new Glass(), LIGHT = new THREE.Color(3, 2.9, 2.6);
  for (const g of SHEDS) {
    const angle = (Math.atan2(g.uz, g.ux) * 180) / Math.PI, C = new Carver({ x: g.x, z: g.z, angle }), h = g.w / 2 + 0.05, top = (u) => g.h + ((3.5 - g.h) * u) / g.L, N = Math.round(g.L / 1.8);
    const W = (u, y, v) => { const [x, z] = C.world(u, v); return [x, y, z]; };
    for (const v of [-h, h]) {
      C.box(0, g.L, v - 0.1, v + 0.1, 0, 0.3, STONE); C.bar([0, top(0), v], [g.L, top(g.L), v], 0.12, STEEL); C.bar([0, 2.6, v], [g.L, 2.6, v], 0.06, STEEL);
      for (let i = 0; i <= N; i++) { const u = (g.L * i) / N; C.bar([u, 0.3, v], [u, top(u), v], i % N ? 0.07 : 0.14, STEEL); }
      tinted.face(W(0, 0.3, v), W(g.L, 0.3, v), W(g.L, top(g.L), v), W(0, top(0), v));
    }
    for (let i = 0; i <= N; i++) { const u = (g.L * i) / N; C.bar([u, top(u), -h], [u, top(u), h], i % N ? 0.08 : 0.14, STEEL); }
    if (g.w > 5) C.bar([0, top(0), 0], [g.L, top(g.L), 0], 0.08, STEEL);
    tinted.face(W(0, top(0) + 0.05, -h - 0.1), W(g.L, top(g.L) + 0.05, -h - 0.1), W(g.L, top(g.L) + 0.05, h + 0.1), W(0, top(0) + 0.05, h + 0.1)); // dach
    tinted.face(W(g.L, 1, -h), W(g.L, 1, h), W(g.L, top(g.L), h), W(g.L, top(g.L), -h)); tinted.face(W(0, 3.3, -h), W(0, 3.3, h), W(0, top(0), h), W(0, top(0), -h)); // tył i nadświetle nad wejściem
    C.box(g.L - 0.2, g.L, -h, h, 0, 1, STONE); C.bar([0, 3.3, -h], [0, 3.3, h], 0.14, DARK); C.box(-0.1, 0.1, -0.12, 0.12, 0, 3.3, DARK);
    const lamp = new Carver({ x: g.x, z: g.z, angle }); for (let u = 1.2; u < g.L - 1; u += 2.2) lamp.box(u, u + 1.1, -0.05, 0.05, top(u + 1.1) - 0.14, top(u + 1.1) - 0.1, LIGHT, { bottom: true });
    glow.push(lamp.mb.build()); list.push(C.mb.build());
  }
  for (const q of LIFTS) { // szyb ze szkła, w środku kabina na parterze; drzwi od węższej strony
    const at = { x: q.x, z: q.z, angle: (q.a * 180) / Math.PI }, C = new Carver(at), u = q.w / 2 - 0.08, v = q.d / 2 - 0.08, H = q.h ?? 3.15, W = (a, y, b) => { const [x, z] = C.world(a, b); return [x, y, z]; }, G = q.tint ? tinted : clear;
    if (!q.real) C.box(-u - 0.08, u + 0.08, -v - 0.08, v + 0.08, 0, 0.12, STONE); C.box(-u - 0.12, u + 0.12, -v - 0.12, v + 0.12, H, H + 0.16, DARK, { bottom: true });
    for (const a of [-u, u]) for (const b of [-v, v]) C.bar([a, 0.1, b], [a, H, b], 0.09, STEEL);
    if (q.real) { // prawdziwa winda: kabinę i drzwi rysuje stacja, tu jest szklana obudowa z przejściem
      const [c, s] = q.real.F.along(0), k = (Math.cos(q.a) * c + Math.sin(q.a) * s) * (q.real.stops.at(-1).door === 's1' ? 1 : -1) > 0 ? 1 : -1;
      for (const b of [-v, v]) { G.face(W(-u, 0.05, b), W(u, 0.05, b), W(u, H, b), W(-u, H, b)); for (const y of [0.06, 1.05, 2.25]) C.bar([-u, y, b], [u, y, b], 0.05, STEEL); }
      G.face(W(-k * u, 0.05, -v), W(-k * u, 0.05, v), W(-k * u, H, v), W(-k * u, H, -v)); C.bar([-k * u, 1.05, -v], [-k * u, 1.05, v], 0.05, STEEL);
      for (const b of [-1, 1]) C.box(k * u - 0.04, k * u + 0.04, Math.min(b * 0.62, b * v), Math.max(b * 0.62, b * v), 0, H, 0x6f7376); C.box(k * u - 0.04, k * u + 0.04, -0.62, 0.62, 2.22, H, DARK); C.box(k * u + k * 0.05 - 0.01, k * u + k * 0.05 + 0.01, 0.72, 0.84, 1.0, 1.28, 0x2c5fa8);
      const lamp = new Carver(at); lamp.box(-0.3, 0.3, -0.2, 0.2, H - 0.03, H - 0.01, LIGHT, { bottom: true }); glow.push(lamp.mb.build()); list.push(C.mb.build()); continue;
    }
    for (const y of [1.05, 2.25]) { for (const b of [-v, v]) C.bar([-u, y, b], [u, y, b], 0.05, STEEL); C.bar([-u, y, -v], [-u, y, v], 0.05, STEEL); }
    for (const b of [-v, v]) G.face(W(-u, 0.12, b), W(u, 0.12, b), W(u, H, b), W(-u, H, b)); G.face(W(-u, 0.12, -v), W(-u, 0.12, v), W(-u, H, v), W(-u, H, -v));
    const s = Math.min(0.55, v - 0.15); for (const k of [-1, 1]) C.box(u - 0.04, u + 0.04, k * s, k * v, 0.12, H, 0x6f7376); C.box(u - 0.04, u + 0.04, -s, s, 2.15, H, DARK); C.box(u - 0.06, u - 0.02, -s, s, 0.12, 2.15, 0xa9adaf); C.box(u - 0.015, u, -0.01, 0.01, 0.12, 2.15, DARK); // drzwi
    C.box(u + 0.04, u + 0.06, s + 0.08, s + 0.2, 1.0, 1.28, 0x2c5fa8); C.box(-u + 0.25, u - 0.2, -v + 0.18, v - 0.18, 0.12, 0.2, 0x4b4e50); C.box(-u + 0.25, -u + 0.3, -v + 0.18, v - 0.18, 0.2, 2.3, 0x9a9d9e); C.box(-u + 0.25, u - 0.2, -v + 0.18, v - 0.18, 2.3, 2.42, 0x7d8183, { bottom: true });
    const lamp = new Carver(at); lamp.box(-0.3, 0.3, -0.2, 0.2, 2.27, 2.29, LIGHT, { bottom: true }); glow.push(lamp.mb.build()); list.push(C.mb.build());
  }
  for (const q of VENTS) { // żaluzje na wszystkich ścianach i drzwi techniczne
    const C = new Carver({ x: q.x, z: q.z, angle: (q.a * 180) / Math.PI });
    for (const [dir, plane, half] of [['S', q.w / 2, q.d / 2], ['N', -q.w / 2, q.d / 2], ['W', q.d / 2, q.w / 2], ['E', -q.d / 2, q.w / 2]]) {
      const t = half - 0.45; if (t < 0.3) continue; C.panel(dir, plane, -t, t, q.h - 2.1, q.h - 0.4, 0x3c403d, undefined, 0.02);
      for (let y = q.h - 2.0; y < q.h - 0.45; y += 0.2) C.panel(dir, plane, -t, t, y, y + 0.11, 0x8c9484, undefined, 0.06);
    }
    C.panel('W', q.d / 2, -0.5, 0.5, 0.05, 2.1, 0x6d7468, undefined, 0.05); list.push(C.mb.build());
  }
  const m = new THREE.Mesh(mergeGeometries(list), propMaterial); m.castShadow = m.receiveShadow = true; m.name = 'metro Świętokrzyska'; m.geometry.computeBoundingSphere();
  const roof = tinted.mesh('żółte szkło metra'); roof.material = TINT;
  const out = [m, new THREE.Mesh(mergeGeometries(glow), lampMaterial), roof]; if (clear.p.length) out.push(clear.mesh('szkło wind')); return out;
}
