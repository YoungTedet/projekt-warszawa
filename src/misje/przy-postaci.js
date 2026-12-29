import * as THREE from 'three';
// Imię i podpowiedź przy głowie osoby, do której się podchodzi: liczy miejsce na ekranie i sprawdza, czy nic jej nie zasłania. Rysuje to hud.js (postac).
export class PrzyPostaci {
  constructor(hud, collision) { Object.assign(this, { hud, collision, v: new THREE.Vector3(), t: 0, kto: null, widac: false }); }
  klatka(dt, misje, me, camera, ukryj) {
    const o = ukryj ? null : misje?.postac(me); if (!o || o.p.mowi || (o.d < 3.3 && misje.podpowiedz?.kto !== o.imie)) { this.kto = null; this.hud.postac(null); return; }
    const [x, y, z] = o.p.oczy(), c = camera.position; if (o.p !== this.kto || (this.t -= dt) < 0) { this.kto = o.p; this.t = 0.25; this.widac = this.wolne(c.x, c.y, c.z, x, y, z); } if (!this.widac && o.d > 3.3) { this.hud.postac(null); return; }
    const e = camera.matrixWorld.elements, v = this.v.set(x + e[0] * 0.3, y, z + e[2] * 0.3).project(camera); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { this.hud.postac(null); return; }
    this.hud.postac({ imie: o.imie, x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight });
  }
  wolne(x, y, z, a, b, c) { const d = Math.hypot(a - x, c - z), n = Math.ceil(d / 0.5); for (let i = 1; i < n - 1; i++) { const k = i / n; if (this.collision.hits(x + (a - x) * k, z + (c - z) * k, y + (b - y) * k, 0.05, 0.1)) return false; } return true; }
}
