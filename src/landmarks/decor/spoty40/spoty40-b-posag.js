// Posąg na lawecie: skan z Poly Haven (CC0) w public/modele/spoty40-b-posag.dat i .webp. Robi go scripts/modele/spoty40-b-posag.mjs, opis w docs/spoty40-b-modele.md.
// Trzy siatki, po jednej na poziom dokładności, a widać zawsze jedną. Pliki pobierają się dopiero, gdy gracz pierwszy raz widzi posąg z odległości mniejszej niż 300 m. Wzór: src/world/pien.js.
import * as THREE from 'three';
import { rozpakuj, zloz } from '../../../world/spoty-modele.js';

const BLISKO = 12, SREDNIO = 45, DALEKO = 230; // m: zasięgi poziomów
let mat = null, dane = null;
const material = () => { if (!mat) { const t = new THREE.DataTexture(new Uint8Array([150, 140, 118, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; mat = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); } return mat; };
const wczytaj = () => (dane ??= (async () => {
  const url = (f) => `${import.meta.env.BASE_URL}modele/spoty40-b-posag.${f}`, [r, map] = await Promise.all([fetch(url('dat')), new THREE.TextureLoader().loadAsync(url('webp'))]); if (!r.ok) throw new Error(String(r.status));
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const H = rozpakuj(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), stara = mat.map; mat.map = map; stara.dispose(); return H;
})().catch((e) => { console.warn('posąg', e); return null; }));

// `s`: osie spotu (x, z, angle, y), `p`: miejsce posągu w tych osiach (u, v, y nad ziemią, rot).
export function posag(s, p) {
  const parts = [{ t: 'model', key: 'posag', k: 1, rot: 0, ...p }], a = (s.angle * Math.PI) / 180, kula = new THREE.Sphere(new THREE.Vector3(s.x + Math.cos(a) * p.u - Math.sin(a) * p.v, (s.y ?? 0) + p.y + 0.7, s.z + Math.sin(a) * p.u + Math.cos(a) * p.v), 1.6), pusta = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) pusta.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n)); pusta.boundingSphere = kula; pusta.computeBoundingSphere = () => {}; let stan = 0;
  const siatki = [{ at: BLISKO, near: pusta, far: null }, { at: BLISKO, near: null, far: pusta, gone: SREDNIO }, { at: SREDNIO, near: null, far: pusta, gone: DALEKO }].map((lod, lv) => {
    const m = new THREE.Mesh(pusta, material()); m.name = `skan ${lv}`; m.boundingSphere = kula; m.userData.lod = lod;
    m.onBeforeRender = (r, sc, kamera) => { if (stan || kamera.position.distanceTo(kula.center) > 300) return; stan = 1; wczytaj().then((H) => { if (!H) return; siatki.forEach((q, i) => { const g = zloz(H, { ...s, parts }, i), l = q.userData.lod; if (l.near) l.near = g; else l.far = g; q.geometry = g; q.onBeforeRender = () => {}; }); pusta.dispose(); }); };
    return m;
  }); return siatki;
}
