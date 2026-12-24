// Widoczne ciało gracza pieszo: ta sama postać co na desce. Kamera siedzi w miejscu oczu, więc głowa jest rysowana tylko w mapie cieni.
import * as THREE from 'three';
import { Solo } from '../people/human.js';
import { person, writeLook } from '../people/wardrobe.js';
import { BONE } from '../people/rig.js';
import { SKATER } from '../skate/rider.js';
import { Legs } from './legs.js';

export class Body {
  constructor(scene, world) {
    const P = person(...SKATER); this.legs = new Legs(world); this.root = new THREE.Group(); this.root.name = 'gracz'; this.root.visible = false;
    this.full = new Solo(P, writeLook); this.bare = new Solo(P, writeLook); // full: cała postać, z oczu tylko do cienia (warstwa 1); bare: bez głowy, do widoku
    this.bare.mesh.castShadow = false; this.root.add(this.full.mesh, this.bare.mesh); scene.add(this.root); this.outside = null; const mesh = {};
    this.legs.clock = (p) => { const n = p.name === 'Warszawa Centralna' ? 'dworzec schody ruchome' : 'metro schody ruchome'; return (mesh[n] ??= scene.getObjectByName(n))?.userData.time.value ?? 0; }; // zegar siatki ruchomych stopni
  }
  reset() { this.legs.reset(); }
  // outside: kamera jest poza głową (przejście z deski), więc widać całą postać.
  update(m, stride, dt, { pitch = 0, show = true, outside = false } = {}) {
    if (this.root.visible !== show) { this.root.visible = show; this.legs.reset(); } if (!show) return;
    if (this.outside !== outside) { this.outside = outside; this.full.mesh.layers.set(outside ? 0 : 1); this.bare.mesh.visible = !outside; }
    this.legs.update(m, stride, dt); const fist = this.legs.run * this.legs.go > 0.5 ? 5 : 0; for (const q of [this.full.mesh, this.bare.mesh]) if (q.iFx.array[0] !== fist) { q.iFx.array[0] = fist; q.iFx.needsUpdate = true; } // w biegu dłonie są luźno zaciśnięte
    const down = Math.min(1, Math.max(0, -pitch / 1.2)), deep = Math.min(1, Math.max(0, (-pitch - 1.05) / 0.45)), j = this.full.pose(this.legs.pose(m, stride, outside ? 0 : 0.1 + 0.11 * down + 0.14 * deep));
    if (!outside) { // przy patrzeniu prosto w dół głowa wysuwa się przed tors (deep), więc szyja zostaje poza kadrem; głowa ściągnięta do szyi
      const a = this.full.tex.image.data, b = this.bare.tex.image.data, k = BONE.head * 12; b.set(a); for (let r = 0; r < 3; r++) { b[k + r * 4] = b[k + r * 4 + 1] = b[k + r * 4 + 2] = 0; b[k + r * 4 + 3] = THREE.DataUtils.toHalfFloat(j.neck[r] - (r === 1 ? 0.03 : 0)); } this.bare.tex.needsUpdate = true;
    }
    this.root.position.set(m.x, m.y, m.z); this.root.rotation.y = this.legs.yaw + Math.PI / 2;
  }
}
