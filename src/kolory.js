import * as THREE from 'three';
// Wersje kolorów z menu grafiki: gotowe tablice barw (LUT) 33 × 33 × 33 z public/tex/kolory. Ostatnie przejście obrazu (post.js) zamienia każdą barwę jednym odczytem,
// więc koszt jest ten sam dla każdej wersji. Plik pobiera się dopiero po wybraniu. Skąd wzięły się tablice: docs/kolory.md.
export const KOLORY = ['', 'klisza', 'kino', 'naturalne', 'mocne-kino', 'kodak-2383', 'kino-cieple', 'kino-chlodne', 'kino-jasne', 'kino-kontrast', 'kino-turkus'];
const BOK = 33, gotowe = new Map();

export function wczytajKolory(nazwa) {
  if (!gotowe.has(nazwa)) gotowe.set(nazwa, fetch(`${import.meta.env?.BASE_URL ?? '/'}tex/kolory/${nazwa}.bin`).then(async (r) => {
    const rgb = r.ok ? new Uint8Array(await r.arrayBuffer()) : []; if (rgb.length !== BOK ** 3 * 3) throw new Error(`zły plik kolorów ${nazwa}`);
    const d = new Uint8Array(BOK ** 3 * 4).fill(255); for (let i = 0; i < BOK ** 3; i++) { d[i * 4] = rgb[i * 3]; d[i * 4 + 1] = rgb[i * 3 + 1]; d[i * 4 + 2] = rgb[i * 3 + 2]; }
    const t = new THREE.Data3DTexture(d, BOK, BOK, BOK); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }).catch((e) => { gotowe.delete(nazwa); console.warn('Kolory zostają bez zmian:', e.message); return null; }));
  return gotowe.get(nazwa);
}

// `c` to gotowa barwa na ekranie (0–1); środki skrajnych pól tablicy leżą pół pola od brzegu.
export const KOLORY_GLSL = `uniform mediump sampler3D tKolory; uniform float uKolory;
  vec3 kolory(vec3 c){ return texture(tKolory, clamp(c, 0., 1.) * ${((BOK - 1) / BOK).toFixed(6)} + ${(0.5 / BOK).toFixed(6)}).rgb; }`;
