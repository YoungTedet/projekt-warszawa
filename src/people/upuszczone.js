import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from '../world/parts.js';
import { mat, ruchomy } from '../world/przedmioty.js';
import { SLOT } from './rzeczy-siatka.js';
import { clipOf } from './chody.js';

// Rzeczy wypuszczone z ręki przy odskoku: kubek zostaje na chodniku z plamą kawy, telefon właściciel podnosi (ruch `pick`).
const HAND = { phone: [SLOT.phone], cup: [SLOT.cup, SLOT.ice, SLOT.glass] }, MAX = 12, STAYS = 40, G = 9.81;
const C = (g, rodzaj, h) => paint(g, ...mat(rodzaj, h));
export class Dropped {
  constructor(scene) {
    const lakier = ruchomy('rzeczy'), mesh = (g) => { const m = new THREE.InstancedMesh(g, lakier, MAX); m.count = 0; m.visible = false; m.frustumCulled = false; m.userData.place = 'both'; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
    this.cup = mesh(mergeGeometries([C(new THREE.CylinderGeometry(0.041, 0.031, 0.105, 14), 'papier', '#efe9dc'), C(new THREE.CylinderGeometry(0.0415, 0.0385, 0.045, 14, 1, true), 'papier', '#8a5a3c'), C(new THREE.CylinderGeometry(0.043, 0.043, 0.012, 14).translate(0, 0.056, 0), 'plastik', '#2b2624')]));
    const ekran = (w, h, x, z, y, c) => C(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2).translate(x, y, z), 'plastik', c); // ekran blokady: tapeta, godzina i dwa powiadomienia; pod spodem aparat
    this.phone = mesh(mergeGeometries([C(new THREE.BoxGeometry(0.15, 0.009, 0.073), 'plastik', '#17181b'), ekran(0.143, 0.067, 0, 0, 0.0048, '#27507f'), ekran(0.05, 0.067, 0.0465, 0, 0.0050, '#c56a4a'), ekran(0.017, 0.034, -0.045, 0, 0.0052, '#f2f2ee'), ekran(0.012, 0.056, -0.008, 0, 0.0052, '#dfe5ec'), ekran(0.012, 0.056, 0.008, 0, 0.0052, '#dfe5ec')].map((g) => (g.index ? g.toNonIndexed() : g)))); this.list = []; this.o = new THREE.Object3D();
    const s = new THREE.Shape(); for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2, r = 0.15 + 0.035 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 5); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.35, Math.sin(a) * r); }
    this.spill = new THREE.InstancedMesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#2e1d12', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MAX); Object.assign(this.spill, { count: 0, visible: false, frustumCulled: false }); this.spill.userData.place = 'both'; scene.add(this.spill);
  }
  // Rzecz znika z dłoni i spada tam, gdzie właściciel po wylądowaniu (stan odskoku L) po nią sięgnie; kubek trochę dalej. `floor` = wysokość podłoża.
  let(a, what, floor, L) {
    const c = Math.cos(a.ang), s = Math.sin(a.ang), k = a.tall, u = 0.36 * k, v = 0.42 * k, f = ((a.shift % 1) + 1) % 1, C1 = Math.cos(L.ang1), S1 = Math.sin(L.ang1), far = what === 'cup' ? 0.75 + 0.4 * f : 0.40, side = what === 'cup' ? 0.45 : 0.2, x = a.x + c * u - s * v, z = a.z + s * u + c * v, T = (1.1 + Math.sqrt(1.21 + 2 * G * 1.24 * k)) / G; if (this.list.length >= MAX) this.list.shift();
    this.list.push({ what, x, z, y: a.y + 1.25 * k, vx: (L.x1 + (C1 * far - S1 * side) * k - x) / T, vz: (L.z1 + (S1 * far + C1 * side) * k - z) / T, vy: 1.1, spin: 5 + 4 * f, roll: 0, yaw: f * 6.28, floor, t: 0, by: a });
    this.hide(a, what); a.lost = what; if (what === 'phone' && a.p) a.p.zgubil = true; if (what === 'cup') { a.clip = clipOf('zwykły', a.woman); a.niesie = a.nies = null; if (a.gest) a.gest.stale = 0; a.pije = false; a.p.carry = null; }
  }
  hide(a, what) { a.had = a.who; this.pool.rzeczy(a, new Set([...a.who.slots].filter((q) => !HAND[what].includes(q)))); }
  back(a) { this.pool.dress(a, a.had); a.had = null; a.lost = null; if (a.p) a.p.zgubil = false; this.list = this.list.filter((q) => q.by !== a || q.what !== 'phone'); }
  update(dt) {
    if (!this.list.length && !this.cup.count && !this.phone.count) return; const n = { cup: 0, phone: 0 }, o = this.o; let m = 0; this.list = this.list.filter((q) => (q.t += dt) < STAYS);
    for (const q of this.list) {
      const low = q.floor + (q.what === 'cup' ? 0.041 : 0.006); if (!q.down) { q.vy -= G * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt; q.roll += q.spin * dt; if (q.y < low) { q.y = low; if (q.vy < -1.6) { q.vy *= -0.22; q.vx *= q.what === 'cup' ? 0.4 : 0; q.vz *= q.what === 'cup' ? 0.4 : 0; } else { q.down = true; q.roll = q.what === 'cup' ? Math.PI / 2 : 0; } } }
      o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.yaw, q.roll); o.scale.setScalar(1); o.updateMatrix(); this[q.what].setMatrixAt(n[q.what]++, o.matrix);
      if (q.what === 'cup' && q.down) { o.position.set(q.x + Math.cos(q.yaw) * 0.16, q.floor + 0.006, q.z - Math.sin(q.yaw) * 0.16); o.rotation.set(0, q.yaw, 0); o.scale.setScalar(Math.min(1, 0.25 + (q.wet = (q.wet ?? 0) + dt) * 1.1)); o.updateMatrix(); this.spill.setMatrixAt(m++, o.matrix); }
    }
    for (const [k, c] of [['cup', n.cup], ['phone', n.phone], ['spill', m]]) { const h = this[k]; h.count = c; h.visible = c > 0; if (c) h.instanceMatrix.needsUpdate = true; }
  }
}
