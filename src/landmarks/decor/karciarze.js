// Meble karciarzy na placu Centralnym: blat ze sklejki na palecie, skrzynki pod spodem i ławki. Miejsca i wymiary: people/karciarze-scena.js.
// Paleta, skrzynka i karton to gotowe modele z public/modele (źródła: docs/modele.md), ławka jest ta sama co w mieście.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, propMaterial } from '../../world/parts.js';
import { mat } from '../../world/przedmioty.js';
import { readyMaterial, readyLod } from '../../world/gotowe.js';
import { LAWKA_MIASTA } from '../../world/furniture.js';
import { wczytaj } from '../../world/modele.js';
import { STOLY, BLAT, POL, LAWKA, SRODEK, naStole } from '../../people/karciarze-scena.js';

const kula = new THREE.Sphere(new THREE.Vector3(SRODEK[0], 0.5, SRODEK[1]), 5.5), PI2 = Math.PI / 2, SKLEJKA = mat('sklejka', '#b98d54'), KANT = mat('sklejka', '#8a5a2e');
// Gotowe modele: [stół, u, v, y, obroty (Y, Z), skala]; skrzynki stoją na boku, więc paleta leży na wysokości 0,55 m.
const MODELE = {
  'paleta-st': STOLY.map((_, nr) => [nr, 0, 0, 0.552, 0, 0, [1, 1, 0.667]]),
  plastic_crate_02: STOLY.flatMap((_, nr) => [[nr, -0.42 + 0.137, 0, 0.276, 0.05, PI2, [1.08, 1.08, 1.08]], [nr, 0.42 + 0.137, 0, 0.276, -0.04, PI2, [1.08, 1.08, 1.08]]]),
  cardboard_box_01: [[0, 1.42, 0.5, 0, 0.5, 0, [1, 1, 1]], [1, 1.35, -0.75, 0, -0.35, 0, [0.9, 0.8, 0.9]]],
};
const uloz = (m, lista, f) => { const o = new THREE.Object3D(); lista.forEach((q, i) => { f(o, q); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.boundingSphere = kula; m.castShadow = m.receiveShadow = true; return m; };
export function karciarze({ city }) {
  const out = [];
  const blat = mergeGeometries([paint(box(POL[0] * 2 + 0.04, 0.02, POL[1] * 2 + 0.03, 0, BLAT - 0.0105, 0), ...SKLEJKA), ...[-1, 1].map((s) => paint(box(0.012, 0.021, POL[1] * 2 + 0.032, s * (POL[0] + 0.0205), BLAT - 0.0105, 0), ...KANT))]);
  const B = uloz(new THREE.InstancedMesh(blat, propMaterial, STOLY.length), STOLY, (o, T) => { o.position.set(T.x, 0, T.z); o.rotation.set(0, -T.obr + 0.02, 0); }); B.name = 'karciarze: blaty'; B.userData.lod = { at: 60, near: blat, far: blat, gone: 220 }; out.push(B);
  const lawki = STOLY.flatMap((T, nr) => [1, -1].map((s) => [T, nr, s])), L = uloz(new THREE.InstancedMesh(LAWKA_MIASTA.near, readyMaterial, lawki.length), lawki, (o, [T, nr, s]) => { const [x, z] = naStole(nr, 0, s * LAWKA.v); o.position.set(x, 0, z); o.rotation.set(0, -T.obr, 0); o.scale.set(LAWKA.L, 1, 1); });
  L.name = 'karciarze: ławki'; L.userData.lod = readyLod(LAWKA_MIASTA, 40, 220); out.push(L);
  // Modele schodzą z sieci dopiero, gdy ktoś podejdzie na 80 m.
  const puste = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) puste.setAttribute(k, new THREE.BufferAttribute(new Float32Array(9), 3)); /* bez normalnych three.js składa płaski wariant shadera, który się nie kompiluje */ puste.boundingSphere = kula; let stan = 0;
  const M = Object.entries(MODELE).map(([nazwa, lista]) => { const m = uloz(new THREE.InstancedMesh(puste, propMaterial, lista.length), lista, (o, [nr, u, v, y, ry, rz, k]) => { const [x, z] = naStole(nr, u, v); o.position.set(x, y, z); o.rotation.set(0, ry - STOLY[nr].obr, rz, 'YXZ'); o.scale.set(...k); }); m.name = `karciarze: ${nazwa}`; m.visible = false; return [nazwa, m]; });
  B.onBeforeRender = (r, s, kamera) => { if (stan || kamera.position.distanceTo(kula.center) > 80) return; stan = 1; for (const [nazwa, m] of M) wczytaj(nazwa).then((g) => { if (!g) return; m.geometry = g.geometria; m.material = g.material; m.userData.gotowy = true; m.visible = true; }); };
  (city.karciarze ??= {}).meble = M.map(([, m]) => m); // chowa je z daleka karciarze-widok.js
  return [...out, ...M.map(([, m]) => m)];
}
