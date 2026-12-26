// Dym z wydechu starego auta i płomyki przy strzałach. Kilkadziesiąt płaskich kłębów w jednej siatce, rysowanych tylko w czasie przejazdu.
import * as THREE from 'three';
import { worldUniforms as uniforms } from '../world/shared.js';
const N = 40, TAIL = { gruchot: [0.55, 0.24, 1], bawaria: [0.43, 0.25, 0], ferrati: [0.05, 0.47, 0] }; // bok rury, wysokość, czy kopci
export class Spaliny {
  constructor(parent) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); this.at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.how = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('iAt', this.at); g.setAttribute('iHow', this.how); g.instanceCount = N; // iAt: miejsce i rozmiar, iHow: krycie i ogień
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uLamps: uniforms.uLamps }, vertexShader: 'attribute vec4 iAt; attribute vec2 iHow; varying vec2 vQ, vH; void main(){ vQ = position.xy * 2.; vH = iHow; vec4 p = viewMatrix * vec4(iAt.xyz, 1.); p.xy += position.xy * iAt.w; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float uLamps; varying vec2 vQ, vH; void main(){ float r = dot(vQ, vQ); if (r > 1. || vH.x < 0.004) discard; float a = (1. - r) * (1. - r); vec3 smoke = mix(vec3(0.34, 0.35, 0.38), vec3(0.05), uLamps * 0.8), fire = mix(vec3(3., 0.7, 0.08), vec3(5., 4., 2.4), a); gl_FragColor = vec4(mix(smoke, fire, vH.y), a * vH.x); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'spaliny'; this.mesh.frustumCulled = false; this.mesh.visible = false; parent.add(this.mesh); this.bits = Array.from({ length: N }, () => ({ t: 1, len: 1 })); this.i = 0; this.owe = 0; this.seq = 0;
  }
  puff(c, fire) { const [z, y] = TAIL[c.kind.id], L = c.kind.length, a = Math.cos(c.ang), s = Math.sin(c.ang), b = this.bits[this.i++ % N], side = Math.random() < 0.5 || c.kind.id === 'gruchot' ? z : -z; Object.assign(b, { t: 0, len: fire ? 0.09 : 1.5 + Math.random(), fire, x: c.fx - a * (L + 0.12) - s * side, z: c.fz - s * (L + 0.12) + a * side, y: y + (c.y || 0), vx: a * c.v * (fire ? 0.9 : 0.25), vz: s * c.v * (fire ? 0.9 : 0.25), size: fire ? 0.35 + Math.random() * 0.3 : 0.25, k: fire ? 1 : 0.3 + 0.2 * Math.random() }); }
  update(dt, sport) {
    const c = sport.on, M = sport.engine; if (c && !c.away) { if (TAIL[c.kind.id][2]) { this.owe += dt * (6 + 14 * M.gas); while (this.owe > 1) { this.owe--; this.puff(c, 0); } } if (M.seq !== this.seq) { this.seq = M.seq; this.puff(c, 1); this.puff(c, 1); } }
    let live = 0; this.bits.forEach((b, i) => { if (b.t < b.len) { b.t += dt; const k = Math.min(1, b.t / b.len); b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= 1 - Math.min(1, dt * 2.5); b.vz *= 1 - Math.min(1, dt * 2.5); if (!b.fire) b.y += dt * 0.35; const size = b.size + (b.fire ? 0 : 1.9 * k); this.at.setXYZW(i, b.x, Math.max(b.y, 0.1), b.z, size); this.how.setXY(i, b.k * (1 - k) * (b.fire ? 1 : Math.min(1, b.t * 8)), b.fire ? 1 : 0); live++; } else this.how.setXY(i, 0, 0); });
    this.mesh.visible = live > 0; if (live) this.at.needsUpdate = this.how.needsUpdate = true;
  }
}
