import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const paint = (g, hex) => {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
};
// Korona z dwóch nieregularnych brył; normalne kuliste dają miękkie cieniowanie. Wysokość modelu = 1.
function crown(x, y, z, rx, ry, detail, hex) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + 0.13 * Math.sin(v.x * 5.1 + v.y * 3.7) * Math.cos(v.z * 4.3 + v.y * 2.1);
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, x + v.x * rx * k, y + v.y * ry * k, z + v.z * rx * k);
  }
  return paint(g, hex);
}
const trunk = () => paint(new THREE.CylinderGeometry(0.016, 0.026, 0.42, 5, 1, true).translate(0, 0.21, 0).toNonIndexed(), '#5d5044');
const MODELS = [
  [trunk(), crown(0, 0.66, 0, 0.30, 0.33, 1, '#6d8b4b'), crown(0.13, 0.5, 0.09, 0.2, 0.18, 0, '#5f7d42')],
  [trunk(), crown(0, 0.62, 0, 0.22, 0.38, 1, '#64854a')],
].map((l) => mergeGeometries(l));
const material = new THREE.MeshLambertMaterial({ vertexColors: true });

let seed = 1;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function buildTrees(tile, key) {
  const n = tile.trees.length / 2;
  if (!n) return null;
  seed = [...key].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;
  const buckets = MODELS.map(() => []), group = new THREE.Group();
  for (let i = 0; i < n; i++) buckets[rand() < 0.65 ? 0 : 1].push([tile.trees[2 * i] / 100, tile.trees[2 * i + 1] / 100]);
  const o = new THREE.Object3D(), c = new THREE.Color();
  buckets.forEach((list, k) => {
    if (!list.length) return;
    const m = new THREE.InstancedMesh(MODELS[k], material, list.length);
    list.forEach(([x, z], i) => {
      const h = 6 + rand() * 6;
      o.position.set(x, 0, z); o.rotation.y = rand() * 6.283; o.scale.set(h * (0.9 + rand() * 0.25), h, h * (0.9 + rand() * 0.25)); o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.setHSL(0.2 + rand() * 0.06, 0.15, 0.78 + rand() * 0.2));
    });
    m.castShadow = m.receiveShadow = true; m.computeBoundingSphere();
    group.add(m);
  });
  return group;
}
