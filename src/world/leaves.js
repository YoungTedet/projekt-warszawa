import * as THREE from 'three';

// Liście ze zdjęć dla bliskich drzew (ambientCG, CC0, i EZ-Tree, MIT; źródła: docs/tekstury.md, budowanie: scripts/drzewa/liscie.py).
// Osiem pól po 1024 px. Kanały jak w atlasie rysowanym (flowers-atlas.js), a średnia jasność i pokrycie pól są podobne,
// więc przejście w dalszy, rysowany model nie skacze. Plik dochodzi po starcie; do tego czasu i bez niego zostaje rysunek.
export const FOTO = { lipa: 0, klon: 1, mlode: 2, dab: 3, jesion: 4, okragly: 5, kasztan: 6, swierk: 7 };
export const LCOLS = 4, LROWS = 2;
const N = 1024;
const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); blank.needsUpdate = true;
export const leafUniforms = { tLeaves: { value: blank }, uLeafIn: { value: 0 } };

let have = 0; // 0 nic, 1 połowa boku (drzewa „proste” i „średnie”), 2 pełne
export function loadLeaves(full = true, base = import.meta.env?.BASE_URL ?? '/') {
  const want = full ? 2 : 1; if (have >= want || typeof Worker === 'undefined') return; have = want;
  const w = new Worker(new URL('./leaves-worker.js', import.meta.url), { type: 'module' }), stop = (why) => { console.warn('Liście:', why); w.terminate(); };
  w.onerror = () => stop('wątek nie ruszył');
  w.onmessage = ({ data }) => {
    if (data.error) return stop(data.error); w.terminate(); if (have > want) return;
    const t = new THREE.DataTexture(data.mips[0], data.w, data.h); t.mipmaps = data.mips.map((d, i) => ({ data: d, width: Math.max(1, data.w >> i), height: Math.max(1, data.h >> i) }));
    t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 1; /* karta widziana z ukosa i tak zanika */ t.needsUpdate = true;
    t.onUpdate = () => { t.mipmaps.forEach((m) => { m.data = null; }); t.image.data = null; t.onUpdate = null; }; // po wysłaniu na kartę piksele zwalniamy z pamięci
    const old = leafUniforms.tLeaves.value; leafUniforms.tLeaves.value = t; leafUniforms.uLeafIn.value = 1; if (old !== blank) old.dispose();
  };
  w.postMessage({ url: new URL(`${base}tex/liscie.webp`, location.href).href, cols: LCOLS, rows: LROWS, n: full ? N : N / 2 });
}
