// Cień styku pod stopami jedenastki: położenie bierze z kości stóp, a nie z ruchu ukrytego przechodnia, więc plama jest dokładnie pod butem, a przy uniesionej stopie znika.
import * as THREE from 'three';

const N = 12 * 3, v = new THREE.Vector3(), q = new THREE.Vector3(), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), gl = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const KOSCI = ['LeftFoot', 'LeftToeBase', 'RightFoot', 'RightToeBase', 'Hips'];
export class Stopy {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); const at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.A = at('iA'); this.B = at('iB'); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: `attribute vec4 iA, iB; varying vec4 vQ; void main(){ float c = cos(iA.w), s = sin(iA.w); vec2 p = position.xz * iB.xy; vec4 V = viewMatrix * vec4(iA.x + p.x * c - p.y * s, iA.y + 0.006, iA.z + p.x * s + p.y * c, 1.); vQ = vec4(position.xz, iB.z * smoothstep(34., 22., -V.z), iB.w); gl_Position = projectionMatrix * V; }`,
      fragmentShader: `varying vec4 vQ; void main(){ float r = length(vQ.xy); if (r > 1.) discard; float f = 1. - r * r; gl_FragColor = vec4(0., 0., 0., vQ.z * (vQ.w > .5 ? f * f : smoothstep(1., .42, r))); }` });
    this.mesh = new THREE.Mesh(g, m); Object.assign(this.mesh, { frustumCulled: false, renderOrder: -1, name: 'jedenastka cienie stóp', visible: false }); this.mesh.userData.place = 'both'; scene.add(this.mesh); this.n = 0; this.kosci = new WeakMap();
  }
  plama(x, y, z, ang, rx, rz, moc, duza) { const i = this.n * 4; if (this.n >= N || moc < 0.01) return; this.A.array.set([x, y, z, ang], i); this.B.array.set([rx, rz, moc, duza], i); this.n++; }
  // `y` = poziom ziemi pod postacią. Kości muszą mieć już policzone położenia w świecie.
  dodaj(sk, y) {
    let K = this.kosci.get(sk); if (!K) this.kosci.set(sk, (K = KOSCI.map((n) => sk.bones.find((b) => b.name === n)))); if (K.some((b) => !b)) return; K[4].updateWorldMatrix(true, true);
    for (const k of [0, 2]) { v.setFromMatrixPosition(K[k].matrixWorld); q.setFromMatrixPosition(K[k + 1].matrixWorld); const dx = q.x - v.x, dz = q.z - v.z, L = Math.max(0.02, Math.hypot(dx, dz)), pieta = v.y - y - 0.085, palce = q.y - y - 0.03, lo = Math.min(pieta, palce), up = Math.max(pieta, palce), s = 0.32 + 0.3 * clamp((pieta - palce) * 5, -1, 1); // ciężar przechodzi z pięty na palce
      this.plama(v.x + dx * (s + 0.15), y, v.z + dz * (s + 0.15), Math.atan2(dz, dx), 0.12 + L * 0.42, 0.105, 0.98 * gl(0.10, 0, lo) * (1 - 0.45 * gl(0.02, 0.14, up)), 0); }
    v.setFromMatrixPosition(K[4].matrixWorld); this.plama(v.x, y, v.z, 0, 0.5, 0.5, 0.62 * gl(1.6, 0.5, v.y - y), 1);
  }
  end() { const G = this.mesh; G.geometry.instanceCount = this.n; G.visible = this.n > 0; if (this.n) for (const b of [this.A, this.B]) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; } this.n = 0; }
}
