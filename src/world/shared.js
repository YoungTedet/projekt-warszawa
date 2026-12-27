import * as THREE from 'three';

// Uniformy wspólne dla świata; ustawia je sky.js przy zmianie pory dnia.
export const worldUniforms = {
  uNight: { value: 0 },  // udział świecących okien
  uLamps: { value: 0 },  // latarnie: 0 zgaszone, 1 zapalone
  uBloom: { value: 0.06 }, // siła poświaty w etapie końcowym
  uTime: { value: 0 },   // sekundy; wiatr w koronach i trawie, przesuwa je pętla główna
  uGracz: { value: new THREE.Vector3(0, -99, 0) }, // gracz: x, wysokość, z; rozchyla wysokie trawy
  uTex: { value: 2 },    // tekstury z plików (textures.js): 0 sam wzór z kodu, 1 tekstury, 2 tekstury i wypukłość
  uGlass: { value: 2 },  // szyby (glass.js): 0 odbicie samego nieba, 1 także pokoje, 2 pełne odbicia
  uSkyTop: { value: new THREE.Color('#6fa3d0') }, uSkyLow: { value: new THREE.Color('#cfdde8') },
};
