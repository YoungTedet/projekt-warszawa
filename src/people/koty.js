import * as THREE from 'three';
import { propMaterial } from '../world/parts.js';

// Koty siedzące na podwórkach. Model (Evil_Katz, CC BY, docs/modele.md): 24 gotowe położenia punktów na 6 s ruchu, więc bez kości; wszystkie koty dzielą jedną siatkę i jeden ruch.
// Miejsca są wymyślone: przy kubłach, garażu i wiacie śmietnikowej. [x, z, kąt w stopniach, skala]
const KOTY = [[-344.9, -33.2, 100, 1], [-375.9, -108.6, 200, 0.94], [-302.6, -88.4, 30, 1.05]];
const BLISKO = 45, WCZYTAJ = 120, CZAS = 6;

export class Koty {
  constructor(scene, pool) { this.scene = scene; this.t = 0; pool.hooks.push((dt, t, C) => this.update(dt, C)); }
  async load() {
    try {
      const r = await fetch(`${import.meta.env?.BASE_URL ?? '/'}modele/kot.dat`); if (!r.ok) throw new Error(r.status);
      const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), [f, n, i] = new Uint32Array(b, 0, 3), g = new THREE.BufferGeometry();
      this.f = f; this.n = n; this.P = new Int16Array(b, 12, f * n * 3); const c = new Uint8Array(b, 12 + f * n * 6 + i * 2, n * 3);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(c, (v) => (v / 255) ** 2), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, 12 + f * n * 6, i), 1));
      const m = new THREE.InstancedMesh(g, propMaterial, KOTY.length), o = new THREE.Object3D(); KOTY.forEach(([x, z, a, s], k) => { o.position.set(x, 0, z); o.rotation.y = (-a * Math.PI) / 180; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(k, o.matrix); });
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); // ruchome siatki nie trafiają do zapamiętanego cienia
      m.name = 'koty'; m.castShadow = m.receiveShadow = true; m.visible = false; this.g = g; this.pose(); m.computeBoundingSphere(); m.boundingSphere.radius += 0.5; this.scene.add(m); this.mesh = m;
    } catch (e) { console.warn('kot', e); }
  }
  pose() {
    const q = (this.t / CZAS) * this.f, a = Math.floor(q) % this.f, b = (a + 1) % this.f, e = q - Math.floor(q), s = e * e * (3 - 2 * e), O = this.g.attributes.position.array, A = a * this.n * 3, B = b * this.n * 3; for (let i = 0; i < O.length; i++) O[i] = (this.P[A + i] * (1 - s) + this.P[B + i] * s) / 1e4;
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
  update(dt, C) {
    let d = 1e9; for (const [x, z] of KOTY) d = Math.min(d, Math.hypot(x - C.x, C.y, z - C.z)); if (d < WCZYTAJ && !this.asked) { this.asked = true; this.load(); }
    if (!this.mesh) return; this.mesh.visible = d < BLISKO; if (!this.mesh.visible) return; this.t = (this.t + dt) % CZAS; this.pose();
  }
}
