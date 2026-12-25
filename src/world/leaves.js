import * as THREE from 'three';

// Liście ze zdjęć (ambientCG, CC0; źródła: docs/tekstury.md) dla najbliższych drzew wzorcowego odcinka Marszałkowskiej.
// Trzy pola po 1024 px: lipa, klon, młode. Kanały jak w atlasie rysowanym (flowers-atlas.js), a średnia jasność i pokrycie pól są takie same,
// więc przejście w dalszy, rysowany model nie skacze. Plik dochodzi po starcie; do tego czasu i bez niego zostaje rysunek.
const COLS = 3, N = 1024;
const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); blank.needsUpdate = true;
export const leafUniforms = { tLeaves: { value: blank }, uLeafIn: { value: 0 } };
// Oś odcinka: Świętokrzyska – rondo Dmowskiego, z drzewami do 62 m po obu stronach. Reszta miasta zostaje przy atlasie rysowanym.
export const LEAVES_GLSL = `
  float leafZone(vec2 p){ vec2 a = vec2(172., -354.), d = vec2(178., 539.), q = p - a; float t = dot(q, d) / dot(d, d); return (t < 0. || t > 1. || distance(q, d * t) > 62.) ? 0. : 1.; }`;

let started = false;
export function loadLeaves(base = import.meta.env?.BASE_URL ?? '/') {
  if (started || typeof Worker === 'undefined') return; started = true;
  const w = new Worker(new URL('./leaves-worker.js', import.meta.url), { type: 'module' }), stop = (why) => { console.warn('Liście:', why); w.terminate(); };
  w.onerror = () => stop('wątek nie ruszył');
  w.onmessage = ({ data }) => {
    if (data.error) return stop(data.error); w.terminate();
    const t = new THREE.DataTexture(data.mips[0], data.w, data.h); t.mipmaps = data.mips.map((d, i) => ({ data: d, width: Math.max(1, data.w >> i), height: Math.max(1, data.h >> i) }));
    t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
    t.onUpdate = () => { t.mipmaps.forEach((m) => { m.data = null; }); t.image.data = null; t.onUpdate = null; }; // po wysłaniu na kartę piksele zwalniamy z pamięci
    leafUniforms.tLeaves.value = t; leafUniforms.uLeafIn.value = 1;
  };
  w.postMessage({ url: new URL(`${base}tex/liscie.webp`, location.href).href, cols: COLS, n: N });
}
