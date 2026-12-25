// Rzeczy na stoliku w scenkach 102 i 103: kawy i telefony (znikają z blatu, gdy ktoś ma je w dłoni), kluczyki, próbnik lakierów, pizza z kebabem. Dane: `siedza.stol` w data/scenki.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, propMaterial } from '../world/parts.js';
import { mat, made } from '../world/przedmioty.js';

const BLAT = 0.755, los = (i) => { const v = Math.sin(i * 91.7 + 4.1) * 43758.5; return v - Math.floor(v); }; // wierzch stolika z world/furniture.js
const siatka = (g, name) => { const m = new THREE.Mesh(g, propMaterial); m.castShadow = m.receiveShadow = true; m.name = name; return m; };
const obroc = (g, x, z, kat = 0) => g.rotateY(kat).translate(x, BLAT, z);
const kubek = () => made('papier', mergeGeometries([paint(cyl(0.041, 0.03, 0.108, 18, 0, 0.054, 0), 0.72, 0.68, 0.6), paint(cyl(0.0425, 0.038, 0.045, 18, 0, 0.056, 0), 0.3, 0.17, 0.09), paint(cyl(0.0435, 0.0435, 0.012, 18, 0, 0.114, 0), ...mat('plastik', 0.03))])); // kubek na wynos, ten sam kształt co w dłoni
const telefon = () => mergeGeometries([paint(box(0.15, 0.0085, 0.073, 0, 0.0043, 0), ...mat('plastik', 0.02)), paint(box(0.143, 0.001, 0.067, 0, 0.009, 0), 0.05, 0.075, 0.11), paint(box(0.05, 0.0006, 0.03, -0.02, 0.0098, 0), 0.42, 0.45, 0.5)]);
const RZECZY = {
  // Pilot z dwoma guzikami, kluczyk, kółko i brelok z filcu; bez znaku marki.
  kluczyki: () => mergeGeometries([paint(new THREE.CylinderGeometry(0.021, 0.021, 0.012, 18).scale(1.35, 1, 1).translate(0, 0.006, 0), ...mat('plastik', 0.02)), paint(cyl(0.006, 0.006, 0.002, 10, -0.009, 0.0128, 0), ...mat('guma', 0.4)), paint(cyl(0.006, 0.006, 0.002, 10, 0.01, 0.0128, 0), ...mat('guma', 0.4)), paint(new THREE.TorusGeometry(0.013, 0.0016, 6, 18).rotateX(Math.PI / 2).translate(0.041, 0.003, 0), ...mat('stal', 0.55)),
    paint(box(0.042, 0.002, 0.007, 0.072, 0.003, 0.012).rotateY(0.25), ...mat('stal', 0.5)), paint(cyl(0.01, 0.01, 0.003, 12, 0.056, 0.003, 0.012).rotateY(0.25), ...mat('stal', 0.5)), paint(box(0.045, 0.007, 0.024, 0.066, 0.0036, -0.02).rotateY(-0.4), ...mat('plotno', 0.55, 0.03, 0.035))]),
  // Kartka z kolorami lakieru: „zielony jest piękny”, „on chce czarny”.
  lakiery: () => made('papier', mergeGeometries([paint(box(0.2, 0.0016, 0.105, 0, 0.0008, 0), 0.82), ...[[0.012, 0.13, 0.05], [0.01, 0.01, 0.012], [0.42, 0.02, 0.02], [0.75, 0.72, 0.62], [0.05, 0.17, 0.42]].map((c, i) => paint(box(0.031, 0.0014, 0.06, -0.076 + i * 0.038, 0.0021, -0.012), ...mat('lakier', ...c))), paint(box(0.12, 0.0006, 0.005, -0.03, 0.0018, 0.036), 0.25)])),
  // Pizza na talerzu, bez jednego kawałka: ciasto, sos, ser, wióry kebabu i biały sos nalany po upieczeniu.
  pizza: () => {
    const R = 0.138, A = Math.PI / 3.6, Z = 2 * Math.PI - A, g = [paint(cyl(0.155, 0.11, 0.012, 32, 0, 0.006, 0), ...mat('gres', 0.8, 0.79, 0.76)), paint(new THREE.CylinderGeometry(R, R, 0.01, 40, 1, false, 0, Z).translate(0, 0.017, 0), 0.55, 0.32, 0.12), paint(new THREE.CylinderGeometry(R - 0.014, R - 0.014, 0.003, 40, 1, false, 0, Z).translate(0, 0.0232, 0), 0.5, 0.09, 0.02), paint(new THREE.CylinderGeometry(R - 0.019, R - 0.022, 0.003, 26, 1, false, 0, Z).translate(0, 0.0252, 0), 0.8, 0.52, 0.16)];
    g.push(paint(new THREE.TorusGeometry(R - 0.007, 0.0088, 7, 40, Z).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2 + Z).translate(0, 0.0225, 0), 0.52, 0.27, 0.08));
    const punkt = (i, m) => { const u = 0.09 + los(i) * (Z - 0.18), r = (0.2 + 0.8 * Math.sqrt(los(i + 50))) * m; return [Math.sin(u) * r, Math.cos(u) * r]; };
    for (let i = 0; i < 46; i++) { const [x, z] = punkt(i, R - 0.034), k = 0.6 + los(i + 90) * 0.7; g.push(paint(box(0.034 * k, 0.0045, 0.0115, 0, 0, 0).rotateZ((los(i + 7) - 0.5) * 0.35).rotateY(los(i + 20) * 6.3).translate(x, 0.0295 + los(i + 33) * 0.007, z), ...mat('skora', 0.2 * k + 0.06, 0.085 * k + 0.02, 0.03 * k + 0.008))); }
    for (let i = 0; i < 9; i++) { const [x, z] = punkt(i + 200, R - 0.036); g.push(paint(new THREE.TorusGeometry(0.011, 0.0017, 4, 10, 3.6).rotateX(Math.PI / 2).rotateY(los(i) * 6).translate(x, 0.037, z), 0.46, 0.1, 0.22)); }
    for (let k = 0; k < 5; k++) { let was = null; for (let i = 0; i <= 14; i++) { const x = -0.1 + (i / 14) * 0.2, z = -0.082 + k * 0.041 + 0.007 * Math.sin(i * 1.5 + k), kat = (Math.atan2(x, z) + 2 * Math.PI) % (2 * Math.PI), jest = Math.hypot(x, z) < R - 0.028 && kat > 0.07 && kat < Z - 0.07; if (jest && was) { const d = Math.hypot(x - was[0], z - was[1]); g.push(paint(box(d + 0.003, 0.0035, 0.006, 0, 0, 0).rotateY(-Math.atan2(z - was[1], x - was[0])).translate((x + was[0]) / 2, 0.0405, (z + was[1]) / 2), 0.86, 0.83, 0.74)); } was = jest ? [x, z] : null; } } // zygzaki sosu
    return made('papier', mergeGeometries(g)); // ciasto i ser: matowa, drobna faktura
  },
  sztucce: () => made('stal', mergeGeometries([paint(box(0.1, 0.0015, 0.17, 0, 0.0008, 0), ...mat('papier', 0.78, 0.77, 0.72)), paint(box(0.006, 0.002, 0.14, -0.018, 0.003, 0), 0.5), paint(box(0.013, 0.002, 0.075, -0.018, 0.0032, -0.04), 0.52), paint(box(0.006, 0.002, 0.13, 0.018, 0.003, 0.004), 0.5), paint(box(0.018, 0.002, 0.035, 0.018, 0.0032, -0.062), 0.52)])),
};
export class Stol {
  constructor(scene, S) {
    const G = (this.group = new THREE.Group()), D = S.siedza.stol; G.name = 'stolik scenki'; G.userData.place = 'up'; G.position.set(S.x, S.y, S.z); G.rotation.y = -S.ang; // w grupie x = q, z = p
    G.add(siatka(mergeGeometries(D.rzeczy.map(([co, q, p, kat]) => obroc(RZECZY[co](), q, p, kat))), 'rzeczy na stoliku'));
    this.kubki = D.kubki.map(([q, p]) => siatka(obroc(kubek(), q, p), 'kawa')); this.telefony = D.telefony.map((t) => t && siatka(obroc(telefon(), ...t), 'telefon na stoliku')); G.add(...this.kubki, ...this.telefony.filter(Boolean)); scene.add(G); G.visible = false;
  }
  schowaj() { this.group.visible = false; }
  // To, co ktoś ma w dłoni, znika ze stolika; warunek jest ten sam co w `siedza()`. Po odejściu telefon idzie z właścicielem.
  graj(osoby) { this.group.visible = true; osoby.forEach((a, i) => { this.kubki[i].visible = a.clip !== 'sitDrink'; const t = this.telefony[i]; if (t) t.visible = a.clip !== 'sitPhone' && !(a.stoi > 0.5); }); }
}
