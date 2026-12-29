// Radiowóz przed hotelem w finale: zwykłe nadwozie z miasta, a na nim niebieski pas, napis i belka świetlna.
import * as THREE from 'three';
import { CarFleet, carLook } from '../../world/cars.js';
import { AUTA } from '../../data/auta.js';
import { barwa } from './bryly.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const TYP = 'octavia', S = AUTA[TYP];
const napis = () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#1746a8'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#fff'; g.font = '900 78px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '14px'; g.fillText('POLICJA', 512, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export class Radiowoz {
  constructor(root) {
    this.G = new THREE.Group(); this.G.name = 'radiowóz'; root.add(this.G); this.flota = new CarFleet(this.G); this.c = { x: 1e6, z: 0, a: 0, ...carLook(TYP, 3, 11), color: new THREE.Color('#b9bfc6'), lit: 1, steer: 0 }; this.flota.add([this.c]);
    const N = (this.nad = new THREE.Group()); this.G.add(N); const pas = new THREE.MeshLambertMaterial({ map: napis(), polygonOffset: true, polygonOffsetFactor: -2 }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.17), pas); m.position.set(0.02, 0.72, s * (S.W / 2 + 0.006)); if (s < 0) m.rotation.y = Math.PI; N.add(m); }
    N.add(new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(0.2, 0.03, 1.1).translate(0, S.H + 0.03, 0), new THREE.BoxGeometry(0.2, 0.08, 0.24).translate(0, S.H + 0.08, 0)].map((g) => barwa(g, '#1b1d20'))), new THREE.MeshLambertMaterial({ vertexColors: true })));
    this.lampy = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.085, 0.42).translate(0, S.H + 0.085, s * 0.34), new THREE.MeshBasicMaterial({ color: '#1c4dff' })); N.add(m); return m; }); this.t = 0;
  }
  staw(x, z, a) { Object.assign(this.c, { x, z, a }); this.nad.position.set(x, 0, z); this.nad.rotation.y = -a; this.G.visible = true; this.flota.dirty = true; }
  chowaj() { this.G.visible = false; }
  krok(dt, p) { if (!this.G.visible) return; this.t += dt; this.lampy.forEach((m, i) => { const f = (this.t * 1.6 + i * 0.5) % 1, on = f < 0.4 && (f * 10) % 2 < 1.3; m.material.color.setRGB(on ? 0.5 : 0.02, on ? 1.4 : 0.06, on ? 7 : 0.32); }); this.flota.prepare(); this.flota.refresh(p.x, p.y, p.z); }
}
