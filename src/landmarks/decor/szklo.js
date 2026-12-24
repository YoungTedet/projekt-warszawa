// Przezroczyste szkło daszków, wiatrołapów i wejść do metra: jeden materiał, trójkąty i czworokąty zbierane w jedną siatkę.
import * as THREE from 'three';

const clear = new THREE.MeshLambertMaterial({ color: 0xb9d2cd, transparent: true, opacity: 0.30, depthWrite: false, side: THREE.DoubleSide });
export class Glass {
  constructor() { this.p = []; }
  // Punkty [x, y, z] w świecie, wielokąt wypukły.
  face(...q) { for (let i = 1; i < q.length - 1; i++) this.p.push(...q[0], ...q[i], ...q[i + 1]); }
  mesh(name) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, clear); m.name = name; m.renderOrder = 5; return m; }
}
