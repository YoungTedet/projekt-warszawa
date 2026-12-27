// Powalony pień, pniak i kloce na spocie „pien”: skany z Poly Haven (CC0) w public/modele/pien.dat i pien.webp. Robi je scripts/modele/pien.mjs, opis w docs/modele.md.
// Trzy siatki, po jednej na poziom dokładności, a widać zawsze jedną. Pliki pobierają się dopiero, gdy gracz pierwszy raz widzi pień z odległości mniejszej niż 300 m.
import * as THREE from 'three';
import { rozpakuj, zloz } from './spoty-modele.js';

const DLUGOSC = 6.7, BLISKO = 12, SREDNIO = 50, DALEKO = 230; // m: długość modelu pnia i zasięgi poziomów
let mat = null, dane = null;
const material = () => { if (!mat) { const t = new THREE.DataTexture(new Uint8Array([70, 56, 38, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; mat = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); } return mat; };
const wczytaj = () => (dane ??= (async () => {
  const url = (f) => `${import.meta.env.BASE_URL}modele/pien.${f}`, [r, map] = await Promise.all([fetch(url('dat')), new THREE.TextureLoader().loadAsync(url('webp'))]); if (!r.ok) throw new Error(String(r.status));
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const H = rozpakuj(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), stara = mat.map; mat.map = map; stara.dispose(); return H;
})().catch((e) => { console.warn('pień', e); return null; }));

// Części spotu, które rysuje ten plik; pozostałe zostają w decor/spoty.js.
export const zeSkanu = (p) => p.t === 'pien' || (p.t === 'rzecz' && (p.co === 'pniak' || p.co === 'polana'));
// Miejsca biorą się z opisu spotu (landmarks/spoty.js), więc przesunięcie spotu lub części przesuwa też model. Złamany koniec pnia leży w punkcie `a`.
export function pienZeSkanu(s) {
  const parts = s.parts.filter(zeSkanu).map((p) => { if (p.t !== 'pien') return { t: 'model', key: p.co, u: p.u, v: p.v, y: 0, rot: p.rot ?? 0, k: 1 }; const du = p.b[0] - p.a[0], dv = p.b[1] - p.a[1]; return { t: 'model', key: 'pien', u: (p.a[0] + p.b[0]) / 2, v: (p.a[1] + p.b[1]) / 2, y: 0, rot: (Math.atan2(dv, du) * 180) / Math.PI, k: Math.hypot(du, dv) / DLUGOSC }; });
  const kula = new THREE.Sphere(new THREE.Vector3(s.x, s.y ?? 0, s.z), 6), pusta = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) pusta.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n)); pusta.boundingSphere = kula; let stan = 0;
  const siatki = [{ at: BLISKO, near: pusta, far: null }, { at: BLISKO, near: null, far: pusta, gone: SREDNIO }, { at: SREDNIO, near: null, far: pusta, gone: DALEKO }].map((lod, lv) => {
    const m = new THREE.Mesh(pusta, material()); m.name = `spot ${s.id}: skan ${lv}`; m.castShadow = m.receiveShadow = true; m.boundingSphere = kula; m.userData.lod = lod;
    m.onBeforeRender = (r, sc, kamera) => { if (stan || kamera.position.distanceTo(kula.center) > 300) return; stan = 1; wczytaj().then((H) => { if (!H) return; siatki.forEach((q, i) => { const g = zloz(H, { ...s, parts }, i), l = q.userData.lod; if (l.near) l.near = g; else l.far = g; q.geometry = g; q.onBeforeRender = () => {}; }); pusta.dispose(); }); };
    return m;
  }); return siatki;
}
