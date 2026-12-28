// Tester detali landmarków: każda funkcja z DECOR ma się zbudować i oddać listę gotowych siatek.
// Wyjątek w jednej z nich nie psuje testów geometrii, a w grze znika wtedy jej wyposażenie.
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { applyLandmarks } from '../src/landmarks/registry.js';

const nic = () => {}, ctx = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? (t) => ({ width: String(t).length * 10 }) : /^create.*Gradient$/.test(k) ? () => ({ addColorStop: nic }) : k === 'getImageData' || k === 'createImageData' ? (x, y, w = x, h = y) => ({ data: new Uint8ClampedArray(Math.max(4, Math.round(w) * Math.round(h) * 4)), width: w, height: h }) : nic), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => { const g = ctx(), c = { width: 1, height: 1, style: {}, getContext: () => g, addEventListener: nic }; g.canvas = c; return c; }, createElementNS: () => ({ style: {}, addEventListener: nic, removeEventListener: nic }), fonts: { load: async () => [], ready: Promise.resolve() } };
globalThis.Image ??= class { addEventListener() {} };
globalThis.Path2D ??= class { constructor() { return new Proxy(this, { get: (o, k) => (k in o ? o[k] : nic) }); } };
globalThis.self ??= globalThis; globalThis.window ??= globalThis; globalThis.location ??= new URL('http://localhost/');

const { DECOR } = await import('../src/landmarks/decor/index.js');
const { propMaterial } = await import('../src/world/parts.js'), { lampMaterial } = await import('../src/world/furniture.js'), { worldUniforms } = await import('../src/world/shared.js');
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))));
const dane = { city, renderer: { capabilities: { getMaxAnisotropy: () => 8, maxTextureSize: 8192 }, extensions: { has: () => false, get: () => null }, initTexture: nic, getContext: () => null }, facadeMaterial: new THREE.MeshLambertMaterial(), propMaterial, lampMaterial, worldUniforms };

let zle = 0, siatek = 0;
for (const make of DECOR) {
  let wynik; try { wynik = make(dane); } catch (e) { zle++; console.log(`BŁĄD ${make.name}: ${e.message} ${(e.stack ?? '').split('\n').find((l) => l.includes('/src/'))?.trim() ?? ''}`); continue; }
  if (!Array.isArray(wynik)) { zle++; console.log(`BŁĄD ${make.name}: oddaje ${wynik?.type ?? typeof wynik} zamiast listy`); continue; }
  const obce = wynik.filter((o) => !o?.isObject3D).length; if (obce) { zle++; console.log(`BŁĄD ${make.name}: ${obce} pozycji nie jest obiektem sceny`); continue; }
  for (const o of wynik) o.traverse((q) => { if (!q.isMesh) return; siatek++; if (q.userData.lod && !q.boundingSphere && !q.geometry?.boundingSphere) { zle++; console.log(`BŁĄD ${make.name}: siatka „${q.name}” z lod nie ma boundingSphere (World.updateLod zatrzyma klatkę)`); } const p = q.geometry?.attributes?.position; if (!p) return; for (let i = 0; i < p.array.length; i += 997) if (!Number.isFinite(p.array[i])) { zle++; console.log(`BŁĄD ${make.name}: siatka „${q.name}” ma współrzędną ${p.array[i]}`); break; } });
}
console.log(`${zle ? 'BŁĄD' : 'OK  '} detale landmarków: ${DECOR.length} zestawów, ${siatek} siatek, błędów ${zle}`); process.exit(zle ? 1 : 0);
