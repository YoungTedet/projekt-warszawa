// Gotowe modele mebli ulicznych (docs/modele.md): jedna tekstura i jeden plik z geometrią, robione przez scripts/modele.
// Do czasu pobrania (i w testach w Node) stoją nasze proste modele. Z daleka zostają one na stałe, z bliska podmienia je model gotowy: prostszy na niskiej i średniej, dokładny na wysokiej i ultra.
import * as THREE from 'three';
import { made } from './przedmioty.js';

const WHITE = [0.5, 1032 / 1040]; // biały pas atlasu: tu trafiają części barwione wierzchołkami
const dot = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
export const readyMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, map: dot() });
const near = {}, walls = {}; let data = null, packs = null, fine = -1, want = 1;

// `old` to dotychczasowa geometria z kolorem w wierzchołkach. Zwraca { near, far }: near podmieni się w miejscu, więc pule i siatki kafli trzymają ten sam obiekt.
// `tone`: [r, g, b, od jakiej jasności] przemalowuje jaśniejsze części dalekiego modelu na barwę gotowego, żeby zmiana poziomu nie rzucała się w oczy.
export function readyModel(name, old, tone) {
  const far = old.clone(), n = far.attributes.position.count, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) uv.set(WHITE, i * 2);
  if (tone) { const C = far.attributes.color; for (let i = 0; i < n; i++) if (C.getX(i) > tone[3]) C.setXYZ(i, tone[0], tone[1], tone[2]); }
  far.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return (near[name] = { near: far.clone(), far });
}
// Element elewacji (elewacja.dat): bez tekstury, z własną barwą. `base` to części naszego modelu, które zostają (płyta, wsporniki), a na niskiej i średniej stoi cały stary model.
// Mebel z meble.dat ma barwy w wierzchołkach (`h.k`), więc rysuje go ten sam materiał co stary model.
export function readyWall(name, old, base, as = null) { const m = (walls[name] = { near: old.clone(), far: old, base, as }); /* as = materiał modelu z przedmioty.js */ if (packs) swapWall(name, m, packs.fine); return m; } // detale landmarków dochodzą już po wczytaniu paczek
export const readyLod = (m, at, gone) => ({ at, near: m.near, far: m.far, gone });
const count = (g) => g.attributes.position.count;
function swapWalls() {
  const k = want > 1.2 ? 2 : want >= 1 ? 1 : 0; if (!packs || k === packs.fine) return false; packs.fine = k;
  for (const [name, m] of Object.entries(walls)) swapWall(name, m, k);
  return true;
}
function swapWall(name, m, k) {
  const wall = packs.find((q) => q.head[name]), h = wall?.head[name][k], g = m.near, b = m.base, n = h && b ? count(b) : 0; g.dispose(); if (!h) { for (const a of ['position', 'normal', 'color']) g.setAttribute(a, m.far.attributes[a].clone()); g.setIndex(m.far.index?.clone() ?? null); return; }
  const mix = (a, T, at, div) => { const o = new Float32Array((n + h.v) * 3); if (b) o.set(b.attributes[a].array); const q = T && new T(wall.buffer, wall.at + at, h.v * 3); for (let i = 0; i < h.v * 3; i++) o[n * 3 + i] = q ? q[i] / div : h.c?.[i % 3] ?? 0; g.setAttribute(a, new THREE.BufferAttribute(o, 3)); };
  mix('position', Int16Array, h.p, h.d ?? 1e4); mix('normal', Int8Array, h.n, 127); mix('color', null, 0, 1); if (h.k !== undefined) { const c = new Uint8Array(wall.buffer, wall.at + h.k, h.v * 3), o = g.attributes.color.array; for (let i = 0; i < c.length; i++) o[n * 3 + i] = (c[i] / 255) ** 2; }
  if (m.as) made(m.as, g);
  const old = b?.index ? Array.from(b.index.array) : [...Array(n).keys()], add = new Uint16Array(wall.buffer, wall.at + h.x, h.i); g.setIndex(new THREE.BufferAttribute(Uint16Array.from([...old, ...Array.from(add, (i) => i + n)]), 1)); g.computeBoundingSphere(); g.boundingBox = null;
}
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
const watch = []; export const onDetail = (f) => watch.push(f), detailNow = () => want; // stacje metra (underground/metro-modele.js) mają własny plik
export const readyDetail = (v) => { want = v; const a = swap(), b = swapWalls(); for (const f of watch) f(); return a || b; };
const unpack = async (r) => { const buffer = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buffer).getUint32(0, true); return { buffer, at: 4 + n, head: JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))) }; };
export async function loadReady() {
  try {
    const url = (f) => `${import.meta.env.BASE_URL}modele/${f}`, [r, w, f, map] = await Promise.all([fetch(url('ulica.dat')), fetch(url('elewacja.dat')), fetch(url('meble.dat')), new THREE.TextureLoader().loadAsync(url('ulica.webp'))]); if (!r.ok || !w.ok || !f.ok) throw new Error(`${r.status} ${w.status} ${f.status}`);
    map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    [data, ...packs] = await Promise.all([unpack(r), unpack(w), unpack(f)]); const old = readyMaterial.map; readyMaterial.map = map; old.dispose(); return readyDetail(want);
  } catch (e) { console.warn('gotowe modele ulicy', e); return false; } // bez pliku zostają proste modele
}
