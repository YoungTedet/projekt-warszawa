// To, co z misji widać na ulicy: Łata z otwartą maską na parkingu pod Pałacem, Rysiek trzymający wąż i para spod maski. Logika: auto.js, miejsca: miejsce.js.
import * as THREE from 'three';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { palm } from '../../people/clips.js';
import { AUTA } from '../../data/auta.js';
import { modelCar, ready } from '../../world/nadwozia.js';
import { contactPool, pool } from '../../world/vehicle.js';
import { worldUniforms } from '../../world/shared.js';
import { compile } from '../../world/shaders.js';
import { Postac } from '../postac.js';
import { AUTO, RYSIEK, zAuta } from './miejsce.js';
import { CHWYT } from './modele.js';
import { otwarta } from './maska.js';
import { Silnik } from './silnik.js';

const { sin, min } = Math, LAKIER = '#7d1519', KLEBY = 26;
// Rysiek pochyla się nad błotnikiem i obiema rękami trzyma wąż; p: Postac, puls: 0–1 jak bardzo trzęsą mu się ręce.
export function trzymaWaz(t, p, puls = 0) {
  const d = 0.5 + 0.5 * sin(t * 1.3), drga = puls * 0.006 * sin(t * 31), rece = CHWYT.map(([x, y, z]) => { const [X, Z] = zAuta(x, z); return p.lokal([X, y + drga, Z]); }), [a, b] = rece[0][2] < rece[1][2] ? rece : [rece[1], rece[0]], do_ = (q, s) => ({ to: [q[0] - 0.05, q[1] + 0.085, q[2] + s * 0.03], pole: [-0.5, -0.2, s * 0.9], handM: palm(s, [0.75, -0.6, -s * 0.2], [0.1, -1, 0]) });
  return { hip: [-0.1, 0.885 - 0.006 * d, 0], pelvis: [0, 0.38, 0], spine: [0, 0.26 + 0.012 * d, 0], chest: [0, 0.2, 0.02 * sin(t * 0.8)], head: [0, 0, 0], footL: { p: [-0.02, 0.085, -0.15], yaw: 0.12, pitch: 0 }, footR: { p: [-0.2, 0.09, 0.14], yaw: -0.2, pitch: 0.06 }, armL: do_(a, -1), armR: do_(b, 1) };
}
// Para albo dym spod maski: płaskie kłęby w jednej siatce, jak spaliny (traffic/spaliny.js).
class Kleby {
  constructor(root) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); this.at = new THREE.InstancedBufferAttribute(new Float32Array(KLEBY * 4), 4); this.jak = new THREE.InstancedBufferAttribute(new Float32Array(KLEBY * 2), 2); g.setAttribute('iAt', this.at); g.setAttribute('iHow', this.jak); g.instanceCount = KLEBY;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uLamps: worldUniforms.uLamps }, vertexShader: 'attribute vec4 iAt; attribute vec2 iHow; varying vec2 vQ, vH; void main(){ vQ = position.xy * 2.; vH = iHow; vec4 p = viewMatrix * vec4(iAt.xyz, 1.); p.xy += position.xy * iAt.w; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float uLamps; varying vec2 vQ, vH; void main(){ float r = dot(vQ, vQ); if (r > 1. || vH.x < 0.004) discard; float a = (1. - r) * (1. - r); vec3 c = mix(vec3(0.78, 0.8, 0.82), vec3(0.09, 0.09, 0.1), vH.y) * mix(1., 0.32, uLamps); gl_FragColor = vec4(c, a * vH.x); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'para spod maski'; this.mesh.frustumCulled = false; root.add(this.mesh); this.l = Array.from({ length: KLEBY }, (_, i) => ({ t: 9, len: 1, i })); this.dlug = 0; this.nr = 0;
  }
  // sila: 0 nic, 0,3 lekka para, 1 kłęby; dym: 0 biała para, 1 czarny dym.
  krok(dt, sila, dym) {
    this.dlug += dt * 9 * sila; while (this.dlug > 1) { this.dlug--; const [x, z] = zAuta(1.35 + Math.random() * 0.4, -0.35 + Math.random() * 0.7); Object.assign(this.l[this.nr++ % KLEBY], { t: 0, len: 2 + Math.random() * 1.2, x, z, y: 0.86, s: 0.16 + Math.random() * 0.12, k: (0.13 + 0.3 * sila) * (0.7 + Math.random() * 0.5), dym }); }
    this.l.forEach((b, i) => { if (b.t < b.len) { b.t += dt; const k = min(1, b.t / b.len); b.y += dt * (0.75 - 0.35 * k); b.x += dt * 0.12 * sin(b.t * 2 + i); b.z += dt * 0.1; this.at.setXYZW(i, b.x, b.y, b.z, b.s + (0.75 + 0.5 * sila) * k); this.jak.setXY(i, b.k * (1 - k) * min(1, b.t * 5), b.dym); } else this.jak.setXY(i, 0, 0); }); this.at.needsUpdate = this.jak.needsUpdate = true;
  }
}
export class Widok {
  constructor(g, scena) { this.g = g; this.root = new THREE.Group(); this.root.name = 'misja z autem'; this.root.visible = false; scena.add(this.root); this.wezel = new THREE.Group(); this.root.add(this.wezel); this.maska = true; this.sila = 0.3; this.dym = 0; this.puls = 0.2; }
  static gotowe() { return ready('lada'); }
  async wczytaj(cel) {
    const K = modelCar('lada', AUTA.lada), ot = K.lods.slice(0, 2).map(otwarta), kolor = new THREE.Color(LAKIER); this.auta = [];
    for (const [i, geo] of [[0, ot[0]], [1, ot[1]], [2, K.lods[0]], [3, K.lods[1]]]) for (const m of [K.material.near ?? K.material, i % 2 ? null : K.material.glass].filter(Boolean)) { const p = pool(geo, m, 1, { colors: true, shadow: m !== K.material.glass }); p.frustumCulled = true; p.put(AUTO.x, AUTO.z, AUTO.a, 0, 0, 5, 0, kolor); p.flush(); p.boundingSphere = new THREE.Sphere(new THREE.Vector3(AUTO.x, 1, AUTO.z), 3.2); p.name = `Łata ${i}`; p.userData.wersja = i; this.root.add(p); this.auta.push(p); }
    this.cien = contactPool(1); this.cien.put?.(AUTO.x, AUTO.z, AUTO.a, AUTO.L, AUTO.W); this.cien.flush?.(); this.root.add(this.cien); this.kleby = new Kleby(this.root); this.nowySilnik(cel);
    this.R = new Postac(await gracz(STALI.rysiek, this.g.renderer)); this.R.f.mesh.name = 'Rysiek od Łaty'; this.wezel.add(this.R.f.mesh); this.R.robi((t) => trzymaWaz(t, this.R, this.puls), 0); this.staw(true); this.R.krok(0.1); this.R.naScene(this.wezel);
    const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(this.g.renderer, l, this.g.camera, this.g.scene, this.g.target()); this.gotowy = true; this.ustaw(20); return this;
  }
  nowySilnik(cel) { this.S?.usun(); this.S = new Silnik(cel, LAKIER); this.S.root.position.set(AUTO.x, 0, AUTO.z); this.S.root.rotation.y = -AUTO.a; this.root.add(this.S.root); this.S.root.updateMatrixWorld(true); }
  // Rysiek trzyma wąż przy błotniku albo stoi obok auta przodem do gracza.
  staw(trzyma) { const R = this.R, [x, z] = trzyma ? zAuta(...RYSIEK.p) : zAuta(2.45, 0.75); R.staw(x, 0, z, trzyma ? RYSIEK.ang : AUTO.a + 0.5); this.trzyma = trzyma; if (trzyma) R.robi((this.poza ??= (t) => trzymaWaz(t, R, this.puls)), 0); else R.robi('idle', 0); }
  ustaw(d) { const w = (this.maska ? 0 : 2) + (d < 30 ? 0 : 1); if (w === this.wersja) return; this.wersja = w; for (const p of this.auta) p.visible = p.userData.wersja === w; this.S.root.visible = this.maska; }
  krok(dt, d) { this.ustaw(d); this.R.krok(dt); this.R.naScene(this.wezel); this.kleby.krok(dt, this.sila, this.dym); if (d < 40) this.g.sky.touch?.(); }
}
