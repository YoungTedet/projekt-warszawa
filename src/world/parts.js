import * as THREE from 'three';
import { tworzywo } from './tworzywo.js';

// Wspólne klocki do modeli wyposażenia: geometria z kolorem w wierzchołkach i jeden materiał.
export const paint = (g, r, gg = r, b = r) => {
  g = g.index ? g.toNonIndexed() : g.clone();
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([r, gg, b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
};
export const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const cyl = (r0, r1, h, n, x, y, z) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z);
export const propMaterial = tworzywo(new THREE.MeshLambertMaterial({ vertexColors: true }));
