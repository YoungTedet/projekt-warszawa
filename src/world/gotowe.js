// Gotowe modele mebli ulicznych (docs/modele.md): jedna tekstura i jeden plik z geometrią, robione przez scripts/modele.
// Do czasu pobrania (i w testach w Node) stoją nasze proste modele. Z daleka zostają one na stałe, z bliska podmienia je model gotowy: prostszy na niskiej i średniej, dokładny na wysokiej i ultra.
import * as THREE from 'three';

const WHITE = [0.5, 1032 / 1040]; // biały pas atlasu: tu trafiają części barwione wierzchołkami
const dot = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
export const readyMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, map: dot() });
const near = {}; let data = null, fine = -1, want = 1;

// `old` to dotychczasowa geometria z kolorem w wierzchołkach. Zwraca { near, far }: near podmieni się w miejscu, więc pule i siatki kafli trzymają ten sam obiekt.
// `tone`: [r, g, b, od jakiej jasności] przemalowuje jaśniejsze części dalekiego modelu na barwę gotowego, żeby zmiana poziomu nie rzucała się w oczy.
export function readyModel(name, old, tone) {
  const far = old.clone(), n = far.attributes.position.count, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) uv.set(WHITE, i * 2);
  if (tone) { const C = far.attributes.color; for (let i = 0; i < n; i++) if (C.getX(i) > tone[3]) C.setXYZ(i, tone[0], tone[1], tone[2]); }
  far.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return (near[name] = { near: far.clone(), far });
}
export const readyLod = (m, at, gone) => ({ at, near: m.near, far: m.far, gone });
function swap() {
  const k = want >= 1 ? 1 : 0; if (!data || k === fine) return false; fine = k;
  for (const [name, m] of Object.entries(near)) {
    const h = data.head[name]?.[k]; if (!h) continue; const g = m.near, take = (T, at, c, z, div) => { const s = new T(data.buffer, data.at + at, h.v * c), o = new Float32Array(h.v * z); for (let i = 0; i < o.length; i++) o[i] = s[i] / div; return new THREE.BufferAttribute(o, z); };
    g.dispose(); g.setAttribute('position', take(Int16Array, h.p, 3, 3, 1e4)); g.setAttribute('normal', take(Int8Array, h.n, 3, 3, 127)); g.setAttribute('uv', take(Uint16Array, h.u, 2, 2, 65535)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(h.v * 3).fill(1), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(data.buffer, data.at + h.x, h.i), 1)); g.computeBoundingSphere(); g.boundingBox = null;
  }
  return true;
}
// Mnożnik zasięgu szczegółów z ustawień grafiki; zwraca true, gdy siatki się zmieniły.
export const readyDetail = (v) => { want = v; return swap(); };
export async function loadReady() {
  try {
    const url = (f) => `${import.meta.env.BASE_URL}modele/${f}`, [r, map] = await Promise.all([fetch(url('ulica.dat')), new THREE.TextureLoader().loadAsync(url('ulica.webp'))]); if (!r.ok) throw new Error(r.status);
    const buffer = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buffer).getUint32(0, true); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    data = { buffer, at: 4 + n, head: JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))) }; const old = readyMaterial.map; readyMaterial.map = map; old.dispose(); return swap();
  } catch (e) { console.warn('gotowe modele ulicy', e); return false; } // bez pliku zostają proste modele
}
