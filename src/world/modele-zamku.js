// Modele z public/modele/zamek.dat (format: docs/spoty-modele.md): jedna tekstura i jeden materiał.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
let gotowe = null;
export const wczytajModele = (renderer) => (gotowe ??= (async () => {
  const B = import.meta.env.BASE_URL, l = new KTX2Loader().setTranscoderPath(`${B}miasto/basis/`).detectSupport(renderer), [r, map] = await Promise.all([fetch(`${B}modele/zamek.dat`), l.loadAsync(`${B}modele/zamek.ktx2`)]); l.dispose(); if (!r.ok) throw new Error(String(r.status));
  const buffer = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buffer).getUint32(0, true), at = 4 + n, head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const material = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }), wez = (T, p, k) => new T(buffer.slice(at + p, at + p + k * T.BYTES_PER_ELEMENT));
  return { material, head, geo(klucz, poziom) { const h = head[klucz], q = h.lod[poziom], g = new THREE.BufferGeometry(), P = Float32Array.from(wez(Int16Array, q.p, q.v * 3), (v) => v * h.q); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(wez(Int8Array, q.n, q.v * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(wez(Uint16Array, q.u, q.v * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(wez(Uint16Array, q.x, q.i), 1)); g.computeBoundingSphere(); return g; } };
})());
