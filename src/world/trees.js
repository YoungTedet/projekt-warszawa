import * as THREE from 'three';
import { NOISE } from './noise.js';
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
  [trunk(), crown(0, 0.70, 0, 0.25, 0.28, 1, '#66843f'), crown(0.16, 0.55, 0.08, 0.20, 0.19, 1, '#5d7a3a'), crown(-0.15, 0.58, 0.07, 0.20, 0.20, 1, '#627f3d'), crown(0.0, 0.52, -0.17, 0.19, 0.18, 1, '#587538')],
  [trunk(), crown(0, 0.72, 0, 0.19, 0.28, 1, '#5f7f42'), crown(0.04, 0.50, 0.03, 0.22, 0.24, 1, '#58783d')],
].map((l) => mergeGeometries(l));
// Uproszczone wersje dla dalekich kafli.
const FAR = [
  [trunk(), crown(0, 0.64, 0, 0.33, 0.34, 1, '#5f7c3c')],
  [trunk(), crown(0, 0.62, 0, 0.22, 0.38, 1, '#5c7c40')],
].map((l) => mergeGeometries(l));
const material = new THREE.MeshLambertMaterial({ vertexColors: true });
// Listowie: szum w przestrzeni świata rozjaśnia kępy liści i wystrzępia sylwetkę korony.
material.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 tPos; varying vec3 tNor; varying float tLeaf;')
    .replace('#include <project_vertex>', '#include <project_vertex>\ntPos = (instanceMatrix * vec4(transformed, 1.)).xyz; tNor = mat3(instanceMatrix) * objectNormal; tLeaf = step(0.3, position.y) * step(0.05, color.g - color.b);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 tPos; varying vec3 tNor; varying float tLeaf; ${NOISE}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      if (tLeaf > 0.5) {
        float d = distance(tPos, cameraPosition), near = 1. - smoothstep(25., 90., d);
        float clump = nVal3(tPos * 1.9), leaf = mix(nVal3(tPos * 7.), nVal3(tPos * 17.), 0.45 * near);
        float facing = abs(dot(normalize(tNor), normalize(cameraPosition - tPos)));
        if (facing < 0.10 + 0.42 * leaf * clump + 0.16 * near * leaf) discard;
        diffuseColor.rgb *= (0.55 + 0.75 * clump) * mix(1., 0.62 + 0.76 * leaf, 0.35 + 0.65 * near);
      } else diffuseColor.rgb *= 0.75 + 0.5 * nVal(vec2(tPos.x * 9. + tPos.z * 9., tPos.y * 2.5));`);
};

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
    m.userData.lod = { at: 330, near: MODELS[k], far: FAR[k] };
    group.add(m);
  });
  return group;
}
