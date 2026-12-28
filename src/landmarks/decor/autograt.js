// Front sklepu z częściami przy Świętokrzyskiej (landmarks/autograt.js): drewniana witryna, szyld, stosy opon. Obraz za szybą to zdjęcie naszego wnętrza (src/misje/auto/sklep.js).
import * as THREE from 'three';
import { propMaterial } from '../../world/parts.js';
import { mat } from '../../world/przedmioty.js';
import { szyba } from '../../world/tworzywo.js';
import { wczytaj } from '../../world/modele.js';
import { SKLEP, zeSklepu } from '../../misje/auto/miejsce.js';
import { OPONY } from '../autograt.js';
import { klocek, krazek, rura, Zestaw } from './druk-miasta.js';

const ZIEL = mat('olejne', '#23422f'), CIEMNY = mat('olejne', '#182c20'), STAL = mat('stal', '#b9bdbe'), KAT = (Math.atan2(-SKLEP.n[0], SKLEP.n[1]) * 180) / Math.PI;
const napis = () => { const c = document.createElement('canvas'); c.width = 1536; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#c8261d'; g.fillRect(0, 0, 1536, 256); g.strokeStyle = '#ffd21f'; g.lineWidth = 8; g.strokeRect(12, 12, 1512, 232); g.textBaseline = 'middle'; g.fillStyle = '#ffd21f'; g.font = '900 150px -apple-system, "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'left'; g.fillText('AUTO-GRAT', 48, 134, 830); g.fillStyle = '#fff'; g.font = '700 50px -apple-system, "Helvetica Neue", Arial, sans-serif'; g.fillText('CZĘŚCI SAMOCHODOWE', 920, 98, 570); g.font = '600 36px -apple-system, "Helvetica Neue", Arial, sans-serif'; g.fillText('nowe, używane i znalezione', 920, 162, 570); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export function autograt() {
  const Z = new Zestaw(), G0 = (G) => {
    G.push(klocek(4.5, 0.62, 0.14, 0.1, 3.0, 0.07, CIEMNY, 0.02), klocek(4.5, 0.07, 0.2, 0.1, 2.66, 0.1, ZIEL), klocek(4.5, 0.05, 0.22, 0.1, 3.33, 0.11, ZIEL)); // skrzynia szyldu
    for (const u of [-2.1, 0.42, 1.68, 2.3]) G.push(klocek(0.1, 2.64, 0.12, u, 1.32, 0.06, ZIEL)); G.push(klocek(2.52, 0.62, 0.1, -0.84, 0.31, 0.05, ZIEL), klocek(2.54, 0.06, 0.18, -0.84, 0.65, 0.09, CIEMNY), klocek(0.62, 2.64, 0.05, 1.99, 1.32, 0.03, ZIEL)); for (const u of [-1.27, -0.42]) G.push(klocek(0.06, 1.95, 0.09, u, 1.64, 0.055, ZIEL)); for (const u of [-1.68, -0.84, 0]) G.push(klocek(0.72, 0.4, 0.02, u, 0.31, 0.105, CIEMNY, 0.006, 1));
    G.push(klocek(1.16, 0.5, 0.06, 1.05, 0.27, 0.05, ZIEL), klocek(1.16, 0.16, 0.06, 1.05, 2.5, 0.05, ZIEL)); for (const s of [-0.52, 0.52]) G.push(klocek(0.12, 2.5, 0.06, 1.05 + s, 1.27, 0.05, ZIEL)); G.push(klocek(1.2, 0.03, 0.3, 1.05, 0.015, 0.15, mat('beton', '#8d8a82')), rura([[0.6, 0.95, 0.085], [0.6, 0.95, 0.14], [0.6, 1.3, 0.14], [0.6, 1.3, 0.085]], 0.013, STAL, 0.02), krazek(0.02, 0.02, 0.6, 1.42, 0.08, STAL));
  };
  Z.dodaj(SKLEP.x, SKLEP.z, KAT, G0); const out = Z.siatki('autograt', 220), a = -(KAT * Math.PI) / 180, daj = (g, m, u, y, v, nazwa) => { g.computeBoundingSphere(); const o = new THREE.Mesh(g, m), [x, z] = zeSklepu(u, v); o.position.set(x, y, z); o.rotation.y = a; o.name = nazwa; o.receiveShadow = true; o.userData.lod = { at: 300, near: g, far: null }; out.push(o); return o; };
  daj(new THREE.PlaneGeometry(4.32, 0.53), new THREE.MeshLambertMaterial({ map: napis(), emissive: '#ffffff', emissiveIntensity: 0.12 }), 0.1, 3.0, 0.145, 'autograt: szyld'); out.at(-1).material.emissiveMap = out.at(-1).material.map;
  const foto = new THREE.TextureLoader().load(`${import.meta.env?.BASE_URL ?? '/'}img/warsztat/witryna.webp`); foto.colorSpace = THREE.SRGBColorSpace; foto.anisotropy = 8; const wn = new THREE.MeshLambertMaterial({ map: foto, emissive: '#ffffff', emissiveMap: foto, emissiveIntensity: 0.32, color: '#777777' }), kadr = (w, h, u0, u1) => { const g = new THREE.PlaneGeometry(w, h), t = g.attributes.uv; for (let i = 0; i < 4; i++) t.setX(i, u0 + t.getX(i) * (u1 - u0)); return g; };
  daj(kadr(2.46, 1.96, 0.05, 0.72), wn, -0.84, 1.65, 0.012, 'autograt: wnętrze'); daj(kadr(0.94, 1.95, 0.72, 0.98), wn, 1.05, 1.48, 0.03, 'autograt: wnętrze za drzwiami'); const sz = szyba({ color: '#9fb4bd', opacity: 0.16 }); daj(new THREE.PlaneGeometry(2.46, 1.96), sz, -0.84, 1.65, 0.04, 'autograt: szyba'); daj(new THREE.PlaneGeometry(0.94, 1.95), sz, 1.05, 1.48, 0.06, 'autograt: szyba drzwi');
  // Opony schodzą z sieci dopiero, gdy ktoś podejdzie.
  const l = OPONY.flatMap(([u, v], k) => Array.from({ length: k ? 3 : 4 }, (_, i) => [u, i * 0.172, v, i * 1.7 + k])), kula = new THREE.Sphere(new THREE.Vector3(SKLEP.x, 0.4, SKLEP.z), 4), puste = new THREE.BufferGeometry(); puste.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); puste.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3)); puste.boundingSphere = kula;
  const op = new THREE.InstancedMesh(puste, propMaterial, l.length), o = new THREE.Object3D(); l.forEach(([u, y, v, k], i) => { const [x, z] = zeSklepu(u + Math.sin(k * 5) * 0.02, v); o.position.set(x, y, z); o.rotation.y = k; o.updateMatrix(); op.setMatrixAt(i, o.matrix); }); op.name = 'autograt: opony'; op.boundingSphere = kula; op.castShadow = op.receiveShadow = true; op.visible = false; out.push(op);
  let stan = 0; out[0].onBeforeRender = (r, s, kamera) => { if (stan || kamera.position.distanceTo(kula.center) > 70) return; stan = 1; wczytaj('old_tyre').then((g) => { if (!g) return; op.geometry = g.geometria; op.material = g.material; op.visible = true; }); };
  return out;
}
