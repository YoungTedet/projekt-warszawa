import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, propMaterial } from './parts.js';
import { mat } from './przedmioty.js';
import { addons } from './dodatki.js';

// Sieć trakcyjna nad torami tramwajowymi: przewód jezdny, lina nośna i słupy z wysięgnikami.
const POLE = mergeGeometries([paint(cyl(0.08, 0.13, 7.4, 8, 0, 3.7, 0), ...mat('ocynk', 0.24, 0.27, 0.26)), paint(box(0.06, 0.06, 2.6, 0, 6.5, 1.25), ...mat('ocynk', 0.24, 0.27, 0.26)), paint(box(0.035, 0.035, 2.3, 0, 7.0, 1.1).rotateX(0.0), ...mat('ocynk', 0.24, 0.27, 0.26))]);
const wire = new THREE.LineBasicMaterial({ color: '#23272b', transparent: true, opacity: 0.75 });
const H = 5.75, STEP = 34;

export function buildWires(tile) {
  const p = [], poles = []; for (let i = 0, l = tile.poles ?? []; i < l.length; i += 4) poles.push([l[i] / 100, l[i + 1] / 100, l[i + 2] / 1000, l[i + 3] / 240]); // miejsca wybiera data/placement.js
  for (const f of tile.rails) {
    let carry = 6;
    for (let i = 2; i < f.length; i += 2) {
      const ax = f[i - 2] / 100, az = f[i - 1] / 100, dx = f[i] / 100 - ax, dz = f[i + 1] / 100 - az, L = Math.hypot(dx, dz); if (L < 0.05) continue;
      p.push(ax, H, az, ax + dx, H, az + dz);
      const n = Math.max(1, Math.round(L / 6)); // lina nośna zwisa między słupami
      const sag = (s) => 6.9 - 0.55 * Math.sin((((carry - 6 + s) % STEP) / STEP) * Math.PI) ** 2;
      for (let k = 0; k < n; k++) { const s0 = (L * k) / n, s1 = (L * (k + 1)) / n; p.push(ax + (dx * s0) / L, sag(s0), az + (dz * s0) / L, ax + (dx * s1) / L, sag(s1), az + (dz * s1) / L); if (k % 2 === 0) p.push(ax + (dx * s0) / L, H, az + (dz * s0) / L, ax + (dx * s0) / L, sag(s0), az + (dz * s0) / L); }
      while (carry < L) carry += STEP;
      carry -= L;
    }
  }
  if (!p.length) return [];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeBoundingSphere();
  const lines = new THREE.LineSegments(g, wire), out = [lines]; lines.userData.lod = { at: 420, near: g, far: null }; lines.boundingSphere = g.boundingSphere;
  if (poles.length) {
    const G = mergeGeometries(poles.map(([x, z, a, k]) => { const q = POLE.clone(), P = q.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) > 0.2) P.setZ(i, P.getZ(i) * k); return q.rotateY(-a).translate(x, 0, z); })); // wysięgnik sięga nad tor, maszt zostaje okrągły
    const m = new THREE.Mesh(G, propMaterial); m.castShadow = true; G.computeBoundingSphere(); m.boundingSphere = G.boundingSphere; m.userData.lod = { at: 700, near: G, far: null }; out.push(m, ...addons(poles.flatMap(([x, z, a, k]) => [{ kind: 'slup', x, y: 0, z, a }, { kind: 'ramie', x, y: 0, z, a, d: k }]), 45));
  }
  return out;
}
