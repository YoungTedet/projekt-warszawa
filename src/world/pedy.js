import * as THREE from 'three';
import { COLS, ROWS, TILE } from './pedy-rysuj.js';

// Atlas pędów z liśćmi dla drzew tuż przy graczu. Składa go osobny wątek ze zdjęć liści (2 MB, pobierane po starcie); do tego czasu `ready` = false.
const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); blank.needsUpdate = true;
export const sprigUniforms = { tSprig: { value: blank } };
export const sprigs = { ready: false };
let started = false;
export function loadSprigs(base = import.meta.env?.BASE_URL ?? '/') {
  if (started || typeof Worker === 'undefined') return; started = true;
  const w = new Worker(new URL('./pedy-worker.js', import.meta.url), { type: 'module' }), stop = (why) => { console.warn('Pędy drzew:', why); w.terminate(); };
  w.onerror = () => stop('wątek nie ruszył');
  w.onmessage = ({ data }) => {
    if (data.error) return stop(data.error); w.terminate(); const W = COLS * TILE, H = ROWS * TILE;
    const t = new THREE.DataTexture(data.mips[0], W, H); t.mipmaps = data.mips.map((d, i) => ({ data: d, width: Math.max(1, W >> i), height: Math.max(1, H >> i) }));
    t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
    t.onUpdate = () => { t.mipmaps.forEach((m) => { m.data = null; }); t.image.data = null; t.onUpdate = null; sprigs.ready = true; }; // piksele zwalniamy, gdy są już na karcie
    sprigUniforms.tSprig.value = t;
  };
  w.postMessage({ base: new URL(`${base}tex/pedy/`, location.href).href });
}
