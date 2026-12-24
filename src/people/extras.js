import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { worldUniforms } from '../world/shared.js';

// Psy na smyczy i wózki dziecięce towarzyszące pieszym. Instancje; łapy i ogon poruszają się w shaderze.
const paint = (g, c, leg = 0, py = 0) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, col = new THREE.Color(c), a = new Float32Array(n * 3), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { col.toArray(a, i * 3); b[i * 2] = leg; b[i * 2 + 1] = py; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aLeg', new THREE.BufferAttribute(b, 2)); g.deleteAttribute('uv'); return g; };
const ball = (x, y, z, a, b, c, n = 12) => new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(a, b, c).translate(x, y, z);
const bar = (a, b, r0, r1 = r0, n = 8) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(); return new THREE.CylinderGeometry(r1, r0, L, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(L))).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };

// Pies wielkości labradora, przód w +x. leg: ±1 i ±2 łapy (para po przekątnej), 3 ogon, 4 głowa.
function dogModel() {
  const W = '#ffffff', D = '#1a1614', p = [paint(ball(0.16, 0.46, 0, 0.19, 0.135, 0.115, 16), W), paint(ball(-0.12, 0.47, 0, 0.2, 0.115, 0.1, 16), W), paint(ball(-0.27, 0.46, 0, 0.1, 0.11, 0.095), W), paint(bar([0.26, 0.5, 0], [0.4, 0.66, 0], 0.085, 0.062, 12), W),
    paint(ball(0.44, 0.69, 0, 0.095, 0.075, 0.07, 14), W, 4, 0.6), paint(ball(0.535, 0.665, 0, 0.065, 0.036, 0.038), W, 4, 0.6), paint(ball(0.597, 0.677, 0, 0.014, 0.012, 0.016, 8), D, 4, 0.6), paint(bar([-0.33, 0.52, 0], [-0.55, 0.62, 0], 0.028, 0.009), W, 3, 0.52), paint(new THREE.TorusGeometry(0.073, 0.011, 6, 14).rotateY(Math.PI / 2).rotateZ(-0.7).translate(0.335, 0.59, 0), '#7a2222')];
  for (const s of [-1, 1]) {
    p.push(paint(ball(0.415, 0.685, s * 0.072, 0.034, 0.055, 0.014, 8), '#b8b0a8', 4, 0.6), paint(ball(0.505, 0.712, s * 0.036, 0.01, 0.01, 0.008, 6), D, 4, 0.6));
    p.push(paint(bar([0.2, 0.42, s * 0.075], [0.19, 0.2, s * 0.075], 0.045, 0.026), W, s, 0.44), paint(bar([0.19, 0.21, s * 0.075], [0.2, 0.03, s * 0.075], 0.025, 0.02), W, s, 0.44), paint(ball(0.22, 0.025, s * 0.075, 0.042, 0.025, 0.028, 8), W, s, 0.44));
    p.push(paint(ball(-0.26, 0.38, s * 0.075, 0.085, 0.12, 0.048), W, -s * 2, 0.46), paint(bar([-0.27, 0.3, s * 0.075], [-0.36, 0.17, s * 0.075], 0.036, 0.022), W, -s * 2, 0.46), paint(bar([-0.36, 0.18, s * 0.075], [-0.32, 0.03, s * 0.075], 0.022, 0.019), W, -s * 2, 0.46), paint(ball(-0.3, 0.025, s * 0.075, 0.042, 0.025, 0.028, 8), W, -s * 2, 0.46));
  }
  return mergeGeometries(p);
}
// Wózek spacerowy: gondola z budką, stelaż, koła i rączka w −x.
function strollerModel() {
  const M = '#2b2d31', S = '#8d9195', W = '#ffffff', seat = new THREE.CapsuleGeometry(0.17, 0.42, 6, 16).rotateZ(Math.PI / 2).scale(1, 0.62, 1.05).translate(0.03, 0.66, 0), hood = new THREE.SphereGeometry(0.235, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 1.05, 0.9).rotateZ(0.5).translate(-0.12, 0.74, 0), p = [paint(seat, W), paint(hood, W), paint(ball(-0.03, 0.78, 0, 0.075, 0.07, 0.07), '#e2b494'), paint(ball(0.12, 0.745, 0, 0.17, 0.05, 0.13), '#d8d2c4'), paint(new THREE.BoxGeometry(0.42, 0.03, 0.3).translate(0, 0.27, 0), M)];
  for (const s of [-1, 1]) p.push(paint(bar([-0.44, 1.0, s * 0.2], [0.27, 0.16, s * 0.22], 0.012, 0.012, 6), S), paint(bar([0.16, 0.66, s * 0.2], [-0.3, 0.16, s * 0.24], 0.012, 0.012, 6), S), paint(new THREE.TorusGeometry(0.115, 0.022, 8, 18).translate(-0.3, 0.137, s * 0.26), M), paint(new THREE.TorusGeometry(0.08, 0.02, 8, 16).translate(0.3, 0.1, s * 0.22), M), paint(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10).rotateX(Math.PI / 2).translate(-0.3, 0.137, s * 0.26), S));
  p.push(paint(bar([-0.44, 1.0, -0.2], [-0.44, 1.0, 0.2], 0.017, 0.017, 8), M)); return mergeGeometries(p);
}
const COATS = ['#c9a26a', '#2a2320', '#8a5a34', '#e4dccd', '#5b4636', '#a7794a'].map((c) => new THREE.Color(c)), CLOTH = ['#3b4656', '#5a6b5c', '#8a8d92', '#6b3f44', '#2b2d31'].map((c) => new THREE.Color(c));

export class Extras {
  constructor(scene) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), deep = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking }); mat.customProgramCacheKey = () => 'psy'; deep.customProgramCacheKey = () => 'psy-cien';
    const move = (sh) => { sh.uniforms.uTime = worldUniforms.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLeg; attribute vec2 iGait; uniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float k = abs(aLeg.x), a = 0.; vec3 q = vec3(k > 3.5 ? 0.36 : k > 2.5 ? -0.33 : k > 1.5 ? -0.26 : 0.2, aLeg.y, 0.); if (k > 0.5 && k < 2.5) a = 0.55 * iGait.y * sin(iGait.x * 9.5 + (aLeg.x > 0. ? 0. : 3.14159)); else if (k > 3.5) a = 0.08 * sin(iGait.x * 9.5); vec3 d = transformed - q;
        if (k > 2.5 && k < 3.5) { float w = 0.5 * sin(uTime * 11. + iGait.x); d = vec3(d.x * cos(w) - d.z * sin(w), d.y, d.x * sin(w) + d.z * cos(w)); } else d = vec3(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a), d.z); transformed = q + d; transformed.y += 0.012 * iGait.y * abs(sin(iGait.x * 9.5)); }`); };
    mat.onBeforeCompile = deep.onBeforeCompile = move;
    const mesh = (g, n, m = mat, d = deep) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (d) o.customDepthMaterial = d; o.setColorAt(0, CLOTH[0]); o.count = 0; scene.add(o); return o; };
    const g = dogModel(); this.gait = new THREE.InstancedBufferAttribute(new Float32Array(80), 2); g.setAttribute('iGait', this.gait); this.dogs = mesh(g, 40); this.carts = mesh(strollerModel(), 40, new THREE.MeshLambertMaterial({ vertexColors: true }), null); this.lines = mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 4), 40, new THREE.MeshLambertMaterial({ color: '#2a2a2c' }), null);
    this.o = new THREE.Object3D(); this.up = new THREE.Vector3(0, 1, 0); this.v = new THREE.Vector3();
  }
  begin() { this.dogs.count = this.carts.count = this.lines.count = 0; }
  put(m, x, y, z, ang, k, color) { const i = m.count++, o = this.o; o.position.set(x, y, z); o.rotation.set(0, -ang, 0); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, color); return i; }
  stroller(x, y, z, ang, s) { if (this.carts.count < 40) this.put(this.carts, x, y, z, ang, 1, CLOTH[Math.floor(s * 997) % CLOTH.length]); }
  dog(x, y, z, ang, f, s, hand, v) {
    if (this.dogs.count >= 40) return; const k = [1, 0.62, 0.5, 0.86][Math.floor(s * 611) % 4], i = this.put(this.dogs, x, y, z, ang, k, COATS[Math.floor(s * 1361) % COATS.length]); this.gait.setXY(i, f / k, Math.min(1, Math.max(0, v)));
    const n = this.lines.count++, o = this.o, a = [x + Math.cos(ang) * 0.33 * k, y + 0.62 * k, z + Math.sin(ang) * 0.33 * k]; this.v.set(hand[0] - a[0], hand[1] - a[1], hand[2] - a[2]); const L = this.v.length(); o.position.set((a[0] + hand[0]) / 2, (a[1] + hand[1]) / 2, (a[2] + hand[2]) / 2); o.quaternion.setFromUnitVectors(this.up, this.v.divideScalar(L)); o.scale.set(1, L, 1); o.updateMatrix(); this.lines.setMatrixAt(n, o.matrix); this.lines.setColorAt(n, COATS[1]);
  }
  end() { for (const m of [this.dogs, this.carts, this.lines]) { m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.gait.needsUpdate = true; }
}
