// Wygląd wyścigu: statyści z trasy (postacie z puli miasta), auta, szyba, kartony, rampa, meta, strzałki i halucynacje. Co i kiedy się rusza, mówi zdarzenia.js; tu jest tylko obraz.
import * as THREE from 'three';
import { DEFS } from '../../people/clips.js';
import { BONE } from '../../people/rig.js';
import { CLIPS, rowOf } from '../../people/human.js';
import { jest } from '../../people/nagrania.js';
import { Hulajnoga } from '../../people/scenki-hulajnoga.js';
import { clipTexture } from '../../people/human.js';
import { person } from '../../people/wardrobe.js';
import { CarFleet, carLook } from '../../world/cars.js';
import { propMaterial } from '../../world/parts.js';
import { Oznaczenia } from './oznaczenia.js';
import { Kleby, karton, meta, rampa, szyba, warzywo } from './sprzet.js';
import { META, punkt } from './trasa.js';

const { sin, cos, min, max, abs, hypot } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), BROKULOW = 14;
const AKTOR = (z) => ({ live: false, wlasny: true, x: 1e6, y: 0, z: 0, ang: 0, shift: z * 7, mix: 0, rowA: 1, rowB: 1, px: 0, pz: 0, rest: 'idle', clip: 'walkM', turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, play: null, dodge: undefined, open: 0, smile: 0, brow: 0, bok: 0, v: 0, k: 1 });
export class Widok {
  constructor(g, R, wolne) {
    this.g = g; this.R = R; const root = (this.root = new THREE.Group()); root.name = 'wyścig'; root.userData.place = 'both'; root.visible = false; g.scene.add(root); this.kleby = new Kleby(root); this.znaki = new Oznaczenia(root, wolne, (co, d) => this.zdarza?.(co, d)); this.O = new THREE.Object3D(); this.t = 0; const pool = (this.pool = g.ruch().crowd.pool);
    this.ludzie = R.aktorzy.filter((a) => a.co === 'czlowiek').map((d) => { const z = d.ziarno ?? 0.5, a = pool.add(AKTOR(z)); pool.dress(a, person(z, { age: d.starsza ? 0.92 : 0.28 + ((z * 97) % 1) * 0.4, ...(d.kobieta !== undefined || d.starsza ? { woman: true } : {}), ...(d.robotnik ? { rola: 'robotnik', woman: false } : {}), without: ['trolley'] })); if (d.sport) a.who = { ...a.who, rola: 'sportowiec' }; a.faza = z * 3; return { d, a }; });
    const auta = R.aktorzy.filter((a) => a.co === 'auto'); this.flota = new CarFleet(root); this.auta = auta.map((d, i) => { const c = { x: 1e6, z: 0, a: 0, ...carLook(d.typ === 'taxi' ? 'hatchback' : d.typ, 11 + i * 7, (i * 173 + 61) % 1024), taxi: d.typ === 'taxi', lit: 1, steer: 0 }; d.dl = d.typ === 'van' ? 2.7 : 2.2; return { d, c }; }); this.flota.add(this.auta.map((q) => q.c));
    const kart = R.aktorzy.filter((a) => a.co === 'karton'); this.kart = kart; this.kM = new THREE.InstancedMesh(karton(), propMaterial, kart.length); this.kM.castShadow = this.kM.receiveShadow = true; this.kM.frustumCulled = false; this.kM.name = 'kartony na trasie'; root.add(this.kM);
    this.szyba = szyba(); this.dSzyba = R.aktorzy.find((a) => a.co === 'szyba'); root.add(this.szyba); const r = (this.dRampa = R.aktorzy.find((a) => a.co === 'rampa')); this.rampa = rampa(r.L, r.w, r.h); root.add(this.rampa); this.meta = meta(); const m = punkt(META); this.meta.position.set(m.x, 0, m.z); this.meta.rotation.y = -m.ang; root.add(this.meta);
    this.glowy = new THREE.InstancedMesh(warzywo(), propMaterial, BROKULOW); this.glowy.frustumCulled = false; this.glowy.count = 0; this.glowy.name = 'brokuły zamiast głów'; root.add(this.glowy); this.M = new THREE.Matrix4(); this.A = new THREE.Matrix4(); this.E = new THREE.Euler(); this.V = new THREE.Vector3(); this.T = new THREE.Matrix4();
  }
  pokaz(on) { this.root.visible = on; if (!on) { for (const { a } of this.ludzie) a.live = false; this.glowy.count = 0; } }
  siatki() { const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); return l; }
  // Podgania modele aut z plików, żeby były na miejscu, zanim wyścig ruszy.
  przygotuj() { this.flota.refresh(0, 0, 0); }
  krok(dt, { s, x, z, faza = 0, odOsi = 0, jada = [] }) {
    this.t += dt; for (const q of this.ludzie) this.czlowiek(q, dt);
    for (const { d, c } of this.auta) { c.x = d.live ? d.x : 1e6; c.z = d.z_; c.a = d.ang; c.lit = d.hamuje ? 2 : 1; c.pitch = (c.pitch ?? 0) + ((d.hamuje ? 0.02 : 0) - (c.pitch ?? 0)) * min(1, dt * 7); } const p = this.g.camera.position; this.flota.refresh(p.x, p.y, p.z);
    const O = this.O; this.kart.forEach((d, i) => { if (!d.live) O.scale.setScalar(0.0001); else O.scale.set(d.w, d.w * 0.62, d.w); O.position.set(d.live ? d.x : 0, d.live ? d.y : -9, d.live ? d.z_ : 0); O.rotation.set(d.lec?.r ?? 0, -d.ang + ((i * 37) % 7) * 0.03, (d.lec?.r ?? 0) * 0.7); O.updateMatrix(); this.kM.setMatrixAt(i, O.matrix); }); this.kM.instanceMatrix.needsUpdate = true;
    const S = this.dSzyba; this.szyba.visible = S.live && !S.rozbita; if (this.szyba.visible) { this.szyba.position.set(S.x, 0.02 * sin(this.t * 7), S.z_); this.szyba.rotation.y = -S.ang; } const r = this.dRampa; this.rampa.visible = r.live; if (r.live) { this.rampa.position.set(r.x, 0, r.z_); this.rampa.rotation.y = -r.ang; }
    this.znaki.krok(dt, s, clamp(odOsi / 5), jada); this.kleby.krok(dt); this.brokuly(x, z, faza);
  }
  ruch(c, bez = 'walkM') { return CLIPS[c] && (!/^[ngr][A-Z]/.test(c) || jest(c)) ? c : bez; }
  czlowiek({ d, a }, dt) {
    a.live = d.live; if (!d.live) { a.x = 1e6; return; } a.px = a.x; a.pz = a.z; a.x = d.x; a.z = d.z_; a.y = 0; a.ang = d.ang; const ucieka = d.skok && d.skok.t < 0.55, chod = ucieka ? 'rush' : this.ruch(d.ruch, d.sport ? 'rush' : 'walkM'), idzie = d.v > 0.25 || ucieka, C = CLIPS[chod]; a.faza += (d.v * dt * (d.tylem ? -1 : 1)) / (C.stride || DEFS[chod]?.stride || 1.4); if (idzie) a.idz = chod;
    const st = d.skok && !idzie ? 'gape' : (d.stoi ?? 'idle'); a.mix = clamp(a.mix + (idzie ? -1 : 1) * dt * 5); a.rowA = rowOf(this.ruch(a.idz ?? 'walkM'), a.faza); a.rowB = rowOf(this.ruch(st, 'idle'), this.t / CLIPS[this.ruch(st, 'idle')].dur + a.shift); a.clip = idzie ? chod : st; a.brow = d.skok ? 1 : 0; a.open = d.skok && d.skok.t < 1.4 ? 0.7 : 0;
  }
  // Halucynacja: przechodnie mają brokuły zamiast głów. Najbliższe postacie z puli, zwykłe z miasta też.
  brokuly(x, z, faza) {
    const m = this.glowy; m.count = 0; if (!(faza > 0.02)) return; const l = []; for (const a of this.pool.actors) if (a.live && !a.inside && a.tall && abs(a.y) < 2) { const d = hypot(a.x - x, a.z - z); if (d < 60 && d > 1.4) l.push([d, a]); } l.sort((p, q) => p[0] - q[0]); this.data ??= clipTexture().image.data; let n = 0;
    for (const [, a] of l) { if (n >= BROKULOW) break; const K = Hulajnoga.prototype.kosc.call(this, a, BONE.head); if (!K) continue; const w = a.tall * 1; this.M.makeRotationFromEuler(this.E.set(a.lean || 0, -a.ang, 0, 'YXZ')).scale(this.V.set(w, w, w)).setPosition(a.x, a.y, a.z); const k = 1.75 * faza * (1 + 0.06 * sin(this.t * 3 + n)); this.M.multiply(K).multiply(this.T.makeScale(k, k, k).setPosition(0, 1.56, 0)); m.setMatrixAt(n++, this.M); } m.count = n; m.instanceMatrix.needsUpdate = true;
  }
  odlamki(x, z, tor, v) { for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, q = Math.random() * 3.5; this.kleby.dodaj(x + (Math.random() - 0.5) * 1.4, 0.4 + Math.random() * 1.4, z + (Math.random() - 0.5) * 1.4, { v: [cos(tor) * v * 0.4 + cos(a) * q, 1 + Math.random() * 3, sin(tor) * v * 0.4 + sin(a) * q], len: 1.3 + Math.random() * 0.7, r: 0.03 + Math.random() * 0.06, rosnie: 0, k: 0.85, kolor: [0.75, 0.93, 1], ostre: true, ciezkie: 9.5 }); } }
  konfetti(x, z) { const K = [[0.9, 0.2, 0.1], [0.5, 0.95, 0.05], [0.1, 0.5, 1], [1, 0.75, 0.05], [0.95, 0.2, 0.6]]; for (let i = 0; i < 90; i++) this.kleby.dodaj(x + (Math.random() - 0.5) * 5, 3 + Math.random() * 1.5, z + (Math.random() - 0.5) * 5, { v: [(Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3], len: 2 + Math.random() * 1.5, r: 0.05 + Math.random() * 0.05, rosnie: 0, k: 0.95, kolor: K[i % 5], ostre: true, ciezkie: 2.4 }); }
  iskry(x, z, tor, st) { const K = [[0.7, 0.75, 0.8], [0.3, 0.65, 1], [1, 0.5, 0.05], [0.75, 0.25, 1]][st]; for (let i = 0; i < (st ? 2 : 1); i++) this.kleby.dodaj(x - cos(tor) * 0.55, 0.08, z - sin(tor) * 0.55, st ? { v: [-cos(tor) * 2 + (Math.random() - 0.5) * 3, 1 + Math.random() * 1.8, -sin(tor) * 2 + (Math.random() - 0.5) * 3], len: 0.35 + Math.random() * 0.25, r: 0.035, rosnie: 0, k: 1, kolor: K, ostre: true, ciezkie: 8 } : { v: [0, 0.3, 0], len: 0.6, r: 0.2, rosnie: 0.7, k: 0.28, kolor: [0.8, 0.8, 0.8] }); }
}
