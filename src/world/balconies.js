import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, propMaterial } from './parts.js';

// Balkon: szerokość 1 m wzdłuż x (skalowana), wysięg w stronę −z. Dwa typy: pełna płyta i pręty.
const D = 1.0, slab = paint(box(1, 0.14, D, 0, -0.02, -D / 2), 0.62, 0.60, 0.57);
const rail = (g) => mergeGeometries([slab, paint(box(1, 0.045, 0.045, 0, 1.02, -D + 0.03), 0.2, 0.2, 0.21), ...[-0.49, 0.49].map((x) => paint(box(0.018, 0.045, D, x, 1.02, -D / 2), 0.2, 0.2, 0.21)), ...g]);
const PANEL = rail([paint(box(0.98, 0.78, 0.03, 0, 0.52, -D + 0.03), 1), ...[-0.485, 0.485].map((x) => paint(box(0.012, 0.78, D - 0.06, x, 0.52, -D / 2), 1))]);
const BARS = rail([...Array.from({ length: 11 }, (_, i) => paint(box(0.008, 0.95, 0.02, -0.48 + i * 0.096, 0.52, -D + 0.03), 0.2, 0.2, 0.21)), ...[-0.49, 0.49].flatMap((x) => [0.25, 0.5, 0.75].map((z) => paint(box(0.008, 0.95, 0.02, x, 0.52, -z), 0.2, 0.2, 0.21)))]);
const TINT = ['#c9c2b4', '#a8b4ae', '#b58d6b', '#8f9aa6', '#d6d2c8', '#a3a08f'].map((c) => new THREE.Color(c));

export function buildBalconies(list) {
  const o = new THREE.Object3D(), out = [];
  [PANEL, BARS].forEach((g, k) => {
    const l = list.filter((b) => b.kind === k); if (!l.length) return;
    const m = new THREE.InstancedMesh(g, propMaterial, l.length);
    l.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.set(0, -b.a, 0); o.scale.set(b.w, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, TINT[b.tint % TINT.length]); });
    m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = { at: 420, near: g, far: null }; out.push(m);
  });
  return out;
}
