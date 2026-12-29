// Plan filmowy na placu Defilad: kamera na statywie, reflektory, ekipa, Bruno i Liliana, okruszki i stos kartonów. Logika: statysta.js, miejsca: miejsce.js, źródła modeli: docs/modele.md.
import * as THREE from 'three';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { box, cyl, paint, propMaterial } from '../../world/parts.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { compile } from '../../world/shaders.js';
import { wczytaj, wczytajZestaw } from '../../world/modele.js';
import { Postac } from '../postac.js';
import { AKTORZY, EKIPA, KAMERA, KARTONY, KLIN, OKRUSZKI, ROZMOWA, SPRZET, TOR, ZNAK, kat, w } from './miejsce.js';
import { KLAPS, PALCE, W_DLONI, klapser, operator, rezyser } from './pozy.js';

const { PI, sin, cos, min, max, hypot, random } = Math, KAR = 26, UP = new THREE.Vector3(0, 1, 0);
const los = (n) => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const siatka = (l, nazwa) => { const m = new THREE.Mesh(mergeGeometries(l), propMaterial); m.name = nazwa; m.castShadow = m.receiveShadow = true; return m; };
const noga = (r, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 8); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray()); };
const statyw = (h, r, gr = 0.014) => [0, 1, 2].map((i) => { const a = (i / 3) * 2 * PI + 0.5; return paint(noga(gr, [0, h, 0], [cos(a) * r, 0, sin(a) * r]), 0.05, 0.05, 0.055); });

export class Plan {
  constructor(g) { this.g = g; this.root = new THREE.Group(); this.root.name = 'plan filmowy'; this.root.visible = false; g.scene.add(this.root); this.krzyczy = 0; this.krzyk = 0; this.klap = 0; this.lecaT = 0; }
  async wczytaj() {
    const g = this.g, [m, k, ...osoby] = await Promise.all([wczytajZestaw('plan'), wczytaj('cardboard_box_01'), ...['klaps', 'jagoda', 'bruno', 'liliana', 'filmowiec'].map((n) => gracz(STALI[n], g.renderer))]); if (!m || !k) throw new Error('brak modeli planu');
    const model = (nazwa, skala) => { const { g, m: mat, s } = m[nazwa], q = new THREE.Mesh(g, mat); q.scale.setScalar(s * skala); q.castShadow = q.receiveShadow = true; q.name = nazwa; return q; }, daj = (nazwa, skala, [u, v], y, kier) => { const q = model(nazwa, skala), [x, z] = w(u, v); q.position.set(x, y, z); q.rotation.y = kier; this.root.add(q); };
    // Kamera: głowica, statyw i kompendium; w ujęciu patrzymy z jej miejsca, więc wtedy znika razem z operatorem.
    const K = KAMERA, ka = kat(K.p, K.cel); this.kamera = new THREE.Group(); { const [x, z] = w(...K.p); this.kamera.position.set(x, 0, z); this.kamera.rotation.y = -ka; const cam = model('vintage_video_camera', 2.7); cam.position.set(-0.06, 1.3, 0); cam.rotation.y = PI / 2; this.kamera.add(cam, siatka([...statyw(1.24, 0.5, 0.017), paint(cyl(0.05, 0.065, 0.1, 14, -0.05, 1.27, 0), 0.06), paint(noga(0.011, [-0.08, 1.27, 0.05], [-0.42, 1.2, 0.17]), 0.05), paint(box(0.16, 0.2, 0.02, 0.24, 1.6, 0).rotateY(0), 0.03)], 'statyw kamery')); this.root.add(this.kamera); }
    // Reflektory: świecą od Pałacu na aktorów, klosz ma własny jasny materiał.
    const swieci = new THREE.MeshBasicMaterial({ color: '#fff1cf' }); for (const p of SPRZET.lampy) { const cel = [1.3, 6.7], a = kat(p, cel), [x, z] = w(...p), L = new THREE.Group(); L.position.set(x, 0, z); L.rotation.y = -a; const r = model('portable_searchlight', 2.1); r.position.set(0, 2.02, 0); r.rotation.y = PI / 2; const sz = new THREE.Mesh(new THREE.CircleGeometry(0.125, 28), swieci); sz.position.set(0.262, 2.2, 0); sz.rotation.y = PI / 2; L.add(r, sz, siatka([...statyw(2.05, 0.55), paint(cyl(0.02, 0.02, 0.12, 10, 0, 2.03, 0), 0.05)], 'statyw lampy')); this.root.add(L); }
    daj('folding_wooden_stool', 1, SPRZET.krzeslo, 0, 0.6); daj('folding_wooden_stool', 1, SPRZET.stolek, 0, 2.1);
    // Krzyżyk z taśmy na torze statysty i kreska, od której się rusza.
    { const [x, z] = w(ZNAK, TOR), t = siatka([PI / 4, -PI / 4].map((a) => paint(box(0.62, 0.006, 0.06, 0, 0.005, 0).rotateY(a), 0.9, 0.24, 0.12)), 'krzyżyk z taśmy'); t.castShadow = false; t.position.set(x, 0.004, z); t.rotation.y = -kat([0, 0], [1, 0]); this.root.add(t); }
    // Klin ze sklejki na krawężniku.
    { const { u0, u1, v, b, h } = KLIN, q = new THREE.Shape([[0, 0], [u0 - u1, h], [u0 - u1 + 0.35, h], [u0 - u1 + 0.35, 0]].map((p) => new THREE.Vector2(...p))), [x, z] = w(u0, v), k = siatka([paint(new THREE.ExtrudeGeometry(q, { depth: 2 * b, bevelEnabled: false }).translate(0, 0.006, -b), 0.62, 0.44, 0.25)], 'klin na krawężniku'); k.position.set(x, 0, z); k.rotation.y = -kat([0, 0], [-1, 0]); this.root.add(k); }
    // Okruszki: kawałki bułki, widać je z kamery.
    this.okruszki = OKRUSZKI.map((u, i) => { const [x, z] = w(u, TOR), o = siatka([0, 1, 2].map((n) => paint(new THREE.DodecahedronGeometry(0.036 + 0.014 * los(i * 5 + n), 0).scale(1, 0.62, 1).translate((los(i + n * 9) - 0.5) * 0.13, 0.024, (los(i * 3 + n) - 0.5) * 0.13), 0.86, 0.66, 0.36)), 'okruszek'); o.position.set(x, 0, z); o.visible = false; this.root.add(o); return o; });
    // Kartony dla kaskadera.
    this.kartony = new THREE.InstancedMesh(k.geometria, k.material, KAR); this.kartony.name = 'kartony kaskadera'; this.kartony.castShadow = this.kartony.receiveShadow = true; this.kartony.frustumCulled = false; k.geometria.computeBoundingBox(); this.bok = k.geometria.boundingBox.getSize(new THREE.Vector3()); this.root.add(this.kartony); this.ulozKartony(); this.kartony.visible = false;
    // Klaps i tuba w rękach.
    this.tuba = model('Megaphone_01', 1); this.root.add(this.tuba); this.klaps = new THREE.Group(); { const b = siatka([paint(box(0.012, 0.21, 0.3, 0, 0, 0), 0.035, 0.036, 0.04), ...[-0.06, 0, 0.055].map((y) => paint(box(0.003, 0.004, 0.27, 0.008, y, 0), 0.8))], 'klaps'), l = this.listwa = new THREE.Group(); l.add(siatka(Array.from({ length: 6 }, (_, i) => paint(box(0.016, 0.036, 0.05, 0, 0.02, 0.025 + i * 0.05), i % 2 ? 0.9 : 0.03)), 'listwa klapsa')); l.position.set(0, 0.107, -0.15); this.klaps.add(b, l); } this.root.add(this.klaps);
    // Ludzie
    this.osoby = {}; this.wezly = {}; ['K', 'J', 'B', 'L', 'T'].forEach((id, i) => { const p = new Postac(osoby[i]), n = new THREE.Group(); n.add(osoby[i].mesh); osoby[i].mesh.name = `plan ${id}`; this.root.add(n); this.osoby[id] = p; this.wezly[id] = n; });
    const O = this.osoby, R = O.K; this.pozaK = (t, kto) => rezyser(t, { krzyczy: this.krzyczy, mowi: R.gest }, kto); R.chwyt = PALCE; this.naMiejsca(); for (const id in O) { O[id].krok(0.1); O[id].naScene(this.wezly[id]); }
    this.trzymane(); const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(g.renderer, l, g.camera, g.scene, g.target()); this.gotowy = true; return this;
  }
  // Wszyscy na swoich miejscach: reżyser przodem do rozmówcy, aktorzy do siebie.
  naMiejsca() { this.szok = 0;
    const O = this.osoby, staw = (id, p, na) => { const [x, z] = w(...p); O[id].staw(x, 0, z, kat(p, na)); }; staw('K', EKIPA.K, ROZMOWA); staw('J', EKIPA.J, ROZMOWA); staw('T', EKIPA.T, KAMERA.cel); staw('B', AKTORZY.B, AKTORZY.L); staw('L', AKTORZY.L, AKTORZY.B);
    O.K.robi(this.pozaK, 0); O.J.robi(klapser, 0); O.T.robi(operator, 0); O.B.robi('idle', 0); O.L.robi('idle', 0); for (const id in O) { O[id].wzrok = null; O[id].mowi = 0; O[id].nastroj = null; }
  }
  // Co widać z kamery filmowej: bez niej samej i bez operatora.
  filmowo(on) { this.kamera.visible = this.wezly.T.visible = !on; }
  // Rzeczy w rękach idą za pozami.
  trzymane() {
    this.osoby.K.wDloni(this.tuba, W_DLONI); const J = this.osoby.J; this.klaps.position.set(...J.swiat(KLAPS)); this.klaps.rotation.set(0, -J.ang, -0.12, 'YXZ'); this.listwa.rotation.x = -0.75 * this.klap;
  }
  krzyknij(s = 1.8) { this.krzyk = max(this.krzyk, s); }
  // Aktorzy grają kwestię z taśmy (albo milczą); na: punkt świata, na który patrzy Liliana.
  gra(q, na = null) {
    if (this.szok > 0) return; const { B, L } = this.osoby; if (q !== this.kwestia) { this.kwestia = q; const kto = q?.kto; B.mowi = +(kto === 'B'); L.mowi = +(kto === 'L'); B.robi(kto === 'B' ? 'talk' : 'listen'); L.robi(kto === 'L' ? (q.znak ? 'shrug' : 'talk') : kto ? 'crossed' : 'listen'); } B.wzrok = L.oczy(); L.wzrok = na ?? B.oczy();
  }
  // Kartony lecą: aktorzy wypadają z roli i odwracają się do tła.
  zdziwieni(s = 3) { const { B, L } = this.osoby, [x, z] = w(KARTONY.u, KARTONY.v); this.szok = s; this.kwestia = null; B.mowi = L.mowi = 0; B.robi('gape', 0.25); L.robi('laugh', 0.35); B.wzrok = L.wzrok = [x, 0.8, z]; }
  ulozKartony() {
    const B = this.bok, [X, Z] = w(KARTONY.u, KARTONY.v), a = -kat([0, 0], [1, 0]), c = cos(a), s = sin(a); this.lataja = []; let n = 0; for (let p = 0; p < 4 && n < KAR; p++) for (let i = 0; i < 3 - (p > 2) && n < KAR; i++) for (let j = 0; j < 4 - p && n < KAR; j++) { const du = (i - 1 + (p > 2) * 0.5) * (B.x * 1.12) + (los(n) - 0.5) * 0.08, dv = (j - (3 - p) / 2) * (B.z * 1.12) + (los(n + 50) - 0.5) * 0.08; this.lataja.push({ x: X + du * c + dv * s, y: p * B.y * 0.99, z: Z - du * s + dv * c, r: a + (los(n + 9) - 0.5) * 0.5, rx: 0, rz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, lezy: true }); n++; } this.kartony.count = n; this.lecaT = 0; this.wpiszKartony();
  }
  wpiszKartony() { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), j = new THREE.Vector3(1, 1, 1), h = this.bok.y / 2; this.lataja.forEach((b, i) => { q.setFromEuler(e.set(b.rx, b.r, b.rz, 'YXZ')); p.set(0, -h, 0).applyQuaternion(q); this.kartony.setMatrixAt(i, M.compose(p.add(j.set(b.x, b.y + h, b.z)), q, j.set(1, 1, 1))); }); this.kartony.instanceMatrix.needsUpdate = true; }
  // Wjechał w stos z prędkością (vx, vz): kartony rozlatują się na boki.
  rozrzuc(x, z, vx, vz) { const v = max(3, hypot(vx, vz)); this.lecaT = 4; for (const b of this.lataja) { const dx = b.x - x, dz = b.z - z, d = hypot(dx, dz) + 0.2, k = min(1.3, 1.5 / d) * (0.6 + 0.8 * random()); Object.assign(b, { vx: vx * 0.45 * k + (dx / d) * v * 0.4 * k, vz: vz * 0.45 * k + (dz / d) * v * 0.4 * k, vy: (1.6 + 2.6 * random()) * k + b.y * 0.6, wx: (random() - 0.5) * 9 * k, wy: (random() - 0.5) * 7 * k, wz: (random() - 0.5) * 9 * k, lezy: false }); } }
  kartonyKrok(dt) {
    if (this.lecaT <= 0) return; this.lecaT -= dt; for (const b of this.lataja) { if (b.lezy) continue; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.wy * dt; b.rx += b.wx * dt; b.rz += b.wz * dt; if (b.y <= 0) { b.y = 0; const k = Math.exp(-dt * 7); b.vx *= k; b.vz *= k; b.wy *= k; if (b.vy < -1) { b.vy *= -0.28; b.wx *= 0.5; b.wz *= 0.5; } else { b.vy = 0; b.wx = b.wz = 0; const z = 1 - Math.exp(-dt * 12), do90 = (a) => a + (Math.round(a / (PI / 2)) * (PI / 2) - a) * z; b.rx = do90(b.rx); b.rz = do90(b.rz); if (hypot(b.vx, b.vz) < 0.03) b.lezy = true; } } } this.wpiszKartony();
  }
  krok(dt, d = 5) {
    this.krzyk = max(0, this.krzyk - dt); this.szok = max(0, (this.szok ?? 0) - dt); this.krzyczy += max(-dt * 3.2, min(dt * 5, (this.krzyk > 0 ? 1 : 0) - this.krzyczy)); this.kartonyKrok(dt); this.co = (this.co ?? 0) + dt; const rzadko = d > 45; if (rzadko && this.co < 0.1) return; const q = rzadko ? this.co : dt; this.co = 0; for (const id in this.osoby) if (this.wezly[id].visible) { this.osoby[id].krok(q); this.osoby[id].naScene(this.wezly[id]); } if (this.krzyk > 0) this.osoby.K.mowi = 1; this.trzymane(); if (d < 45) this.g.sky.touch?.();
  }
}
