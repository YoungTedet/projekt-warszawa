import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, propMaterial } from './parts.js';
import { distToSegment, inPolygon } from '../geo/polygon.js';
import { unpack } from '../data/load.js';

// Sieć trakcyjna nad torami tramwajowymi: przewód jezdny, lina nośna i słupy z wysięgnikami.
const POLE = mergeGeometries([paint(cyl(0.08, 0.13, 7.4, 8, 0, 3.7, 0), 0.24, 0.27, 0.26), paint(box(0.06, 0.06, 2.6, 0, 6.5, 1.25), 0.24, 0.27, 0.26), paint(box(0.035, 0.035, 2.3, 0, 7.0, 1.1).rotateX(0.0), 0.24, 0.27, 0.26)]);
const wire = new THREE.LineBasicMaterial({ color: '#23272b', transparent: true, opacity: 0.75 });
const H = 5.75, STEP = 34;

export function buildWires(tile) {
  const p = [], poles = [], roads = tile.roads.flatMap((r) => { const o = []; for (let i = 2; i < r.p.length; i += 2) o.push([r.p[i - 2] / 100, r.p[i - 1] / 100, r.p[i] / 100, r.p[i + 1] / 100, r.w / 200]); return o; });
  const slabs = (tile.guard ?? []).map(unpack), onSlab = (x, z) => slabs.some((q) => inPolygon(x, z, [q])); // słup nie staje na peronie
  const onRoad = (x, z) => roads.some((s) => distToSegment(x, z, s[0], s[1], s[2], s[3]) < s[4] + 0.3);
  for (const f of tile.rails) {
    let carry = 6;
    for (let i = 2; i < f.length; i += 2) {
      const ax = f[i - 2] / 100, az = f[i - 1] / 100, dx = f[i] / 100 - ax, dz = f[i + 1] / 100 - az, L = Math.hypot(dx, dz); if (L < 0.05) continue;
      p.push(ax, H, az, ax + dx, H, az + dz);
      const n = Math.max(1, Math.round(L / 6)); // lina nośna zwisa między słupami
      const sag = (s) => 6.9 - 0.55 * Math.sin((((carry - 6 + s) % STEP) / STEP) * Math.PI) ** 2;
      for (let k = 0; k < n; k++) { const s0 = (L * k) / n, s1 = (L * (k + 1)) / n; p.push(ax + (dx * s0) / L, sag(s0), az + (dz * s0) / L, ax + (dx * s1) / L, sag(s1), az + (dz * s1) / L); if (k % 2 === 0) p.push(ax + (dx * s0) / L, H, az + (dz * s0) / L, ax + (dx * s0) / L, sag(s0), az + (dz * s0) / L); }
      for (; carry < L; carry += STEP) for (const side of [1, -1]) {
        const x = ax + (dx * carry) / L - (dz / L) * 2.4 * side, z = az + (dz * carry) / L + (dx / L) * 2.4 * side;
        if (onRoad(x, z) || onSlab(x, z) || poles.some((q) => Math.hypot(q[0] - x, q[1] - z) < 12)) continue;
        poles.push([x, z, Math.atan2(dz, dx) + (side > 0 ? Math.PI : 0)]); break; // wysięgnik (+z lokalne) nad tor
      }
      carry -= L;
    }
  }
  if (!p.length) return [];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeBoundingSphere();
  const lines = new THREE.LineSegments(g, wire), out = [lines]; lines.userData.lod = { at: 420, near: g, far: null }; lines.boundingSphere = g.boundingSphere;
  if (poles.length) { const m = new THREE.InstancedMesh(POLE, propMaterial, poles.length), o = new THREE.Object3D(); poles.forEach(([x, z, a], i) => { o.position.set(x, 0, z); o.rotation.set(0, -a, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = true; m.computeBoundingSphere(); m.userData.lod = { at: 700, near: POLE, far: null }; out.push(m); }
  return out;
}
