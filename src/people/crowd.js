import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Tłum: jedna siatka instancjonowana, chód liczony w shaderze. Przód postaci w stronę +x, letnie ubrania.
// aBody = (część: 0 skóra, 1 góra, 2 dół, 3 buty, 4 włosy, 5 torba, 6 oczy, 7 usta; wymach −1/0/1; wysokość osi obrotu; wysokość drugiego stawu)
function part(g, kind, swing = 0, pivot = 0, joint = 0) {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([kind, swing, pivot, joint], i * 4);
  g.setAttribute('aBody', new THREE.BufferAttribute(a, 4)); g.deleteAttribute('uv'); return g;
}
const tube = (r0, r1, y0, y1, x, z, n = 8, sx = 1) => new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1).scale(sx, 1, 1).translate(x, (y0 + y1) / 2, z);
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 9, 7).scale(sx, sy, sz).translate(x, y, z);
function model(woman) {
  const p = [part(ball(0.1, 0.01, 1.63, 0, 1, 1.22, 0.9), 0), part(tube(0.05, 0.05, 1.42, 1.54, 0, 0, 7), 0), part(new THREE.ConeGeometry(0.018, 0.04, 4).rotateZ(-Math.PI / 2).translate(0.118, 1.62, 0), 0),
    part(ball(0.112, -0.018, 1.665, 0, 1.02, 1.12, 0.95), 4), part(tube(0.135, 0.185, 1.0, 1.36, 0, 0, 10, 0.68), 1), part(ball(0.185, 0, 1.36, 0, 0.66, 0.5, 1), 1), part(tube(0.15, 0.137, 0.86, 1.02, 0, 0, 10, 0.75), 2)];
  for (const s of [-1, 1]) p.push(part(ball(0.013, 0.098, 1.65, s * 0.036, 0.6, 0.8, 1.2), 6), part(new THREE.BoxGeometry(0.012, 0.008, 0.034).translate(0.1, 1.678, s * 0.037), 4));
  p.push(part(new THREE.BoxGeometry(0.01, 0.008, 0.04).translate(0.104, 1.578, 0), 7));
  if (woman) p.push(part(ball(0.1, -0.075, 1.53, 0, 0.7, 1.5, 0.95), 4), part(tube(0.215, 0.15, 0.6, 0.92, 0, 0, 10, 0.85), 2));
  else p.push(part(new THREE.BoxGeometry(0.15, 0.4, 0.27).translate(-0.17, 1.2, 0), 5));
  for (const s of [-1, 1]) {
    p.push(part(tube(woman ? 0.058 : 0.072, 0.085, 0.47, 0.9, 0, s * 0.085, 8), woman ? 0 : 2, s, 0.9, 0.47), part(tube(0.04, 0.056, 0.07, 0.48, 0, s * 0.085, 7), 0, s, 0.9, 0.47), part(new THREE.BoxGeometry(0.25, 0.075, 0.09).translate(0.05, 0.038, s * 0.085), 3, s, 0.9, 0.47),
      part(tube(0.04, 0.05, 1.18, 1.4, 0, s * 0.215, 7), 1, -s * 0.8, 1.38, 0), part(tube(0.031, 0.039, 0.86, 1.19, 0.015, s * 0.22, 6), 0, -s * 0.8, 1.38, 0), part(ball(0.04, 0.02, 0.83, s * 0.22, 0.8, 1.2, 0.6), 0, -s * 0.8, 1.38, 0));
  }
  return mergeGeometries(p);
}
const TOPS = ['#f2efe8', '#e8e4d8', '#27303d', '#7d9bb5', '#b8433a', '#d9b04a', '#5f7a5a', '#d88f7a', '#1f2124', '#a9b8c4', '#6d4b63', '#f0d9c0'], LEGS = ['#2b3850', '#3c4a63', '#1f2125', '#b8a888', '#8b8574', '#d8d0c0', '#4f5b46'], SKINS = ['#e3b89a', '#d9a886', '#eac6ab', '#b98563', '#7a5138'], HAIR = ['#2a1d15', '#4b3322', '#7a5a38', '#b8925a', '#15120f', '#8d8a86', '#6b2f1c'], BAGS = ['#23262b', '#3d4a3a', '#6b4a33', '#8a2f2f'];
const C = (l) => l.map((c) => new THREE.Color(c));

const material = new THREE.MeshLambertMaterial();
material.onBeforeCompile = (sh) => {
  const common = `attribute vec4 aBody; attribute vec3 iTop, iLeg, iSkin, iHair, iBag; attribute vec2 iWalk; varying vec3 vCol;
    vec3 bend(vec3 p, inout vec3 n){
      bool sit = iWalk.y < -0.5; float a = sit ? (aBody.w > 0. ? 1.5 : 0.75) : aBody.y * sin(iWalk.x) * iWalk.y * (aBody.w > 0. ? 0.52 : 0.60);
      if (aBody.w > 0. && p.y < aBody.w) { float k = sit ? 1.5 : iWalk.y * 1.05 * max(0., sin(iWalk.x * 1. + (aBody.y > 0. ? 4.2 : 1.05))); float c = cos(-k), s = sin(-k); vec2 q = vec2(p.x, p.y - aBody.w); p.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + vec2(0., aBody.w); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
      if (aBody.y != 0.) { float c = cos(a), s = sin(a); vec2 q = vec2(p.x, p.y - aBody.z); p.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + vec2(0., aBody.z); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
      if (sit) { if (aBody.y == 0. && aBody.x > 1.5 && aBody.x < 2.5) p.y = max(p.y, 0.84); p.y -= 0.36; return p; }
      p.y += abs(cos(iWalk.x)) * 0.035 * iWalk.y - 0.02 * iWalk.y; return p; }`;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${common}`)
    .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal; vec3 bent = bend(position, objectNormal);`)
    .replace('#include <begin_vertex>', `vec3 transformed = bent; vCol = aBody.x < 0.5 ? iSkin : aBody.x < 1.5 ? iTop : aBody.x < 2.5 ? iLeg : aBody.x < 3.5 ? vec3(0.62, 0.61, 0.59) : aBody.x < 4.5 ? iHair : aBody.x < 5.5 ? iBag : aBody.x < 6.5 ? vec3(0.03) : iSkin * vec3(0.62, 0.38, 0.38);`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;').replace('#include <color_fragment>', 'diffuseColor.rgb = vCol;');
};

export class Crowd {
  constructor(scene, people) {
    this.groups = [false, true].map((woman) => {
      const list = people.filter((p) => p.seed > 0.5 === woman), g = model(woman), n = list.length, m = new THREE.InstancedMesh(g, material, n);
      const col = (name, src, k) => { const a = new Float32Array(n * 3), P = C(src); list.forEach((p, i) => P[Math.floor(((p.seed * k) % 1) * P.length)].toArray(a, i * 3)); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, 3)); };
      col('iTop', TOPS, 97.3); col('iLeg', LEGS, 53.1); col('iSkin', SKINS, 31.7); col('iHair', HAIR, 71.9); col('iBag', BAGS, 19.3);
      const walk = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); walk.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iWalk', walk);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
      return { list, m, walk };
    });
    this.o = new THREE.Object3D();
  }
  update() {
    for (const { list, m, walk } of this.groups) {
      list.forEach((p, i) => { const o = this.o; o.position.set(p.live ? p.x : 0, p.live ? p.y : -50, p.live ? p.z : 0); o.rotation.y = -p.ang; o.scale.setScalar(p.live ? p.tall : 0.001); o.updateMatrix(); m.setMatrixAt(i, o.matrix); walk.setXY(i, p.phase, p.v < 0 ? -1 : Math.min(1, p.v)); });
      m.instanceMatrix.needsUpdate = true; walk.needsUpdate = true;
    }
  }
}
