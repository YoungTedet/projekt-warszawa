import * as THREE from 'three';

// Uniformy wspólne dla świata; ustawia je sky.js przy zmianie pory dnia.
export const worldUniforms = {
  uNight: { value: 0 },  // udział świecących okien
  uLamps: { value: 0 },  // latarnie: 0 zgaszone, 1 zapalone
  uTime: { value: 0 },   // sekundy; wiatr w koronach i trawie, przesuwa je pętla główna
  uSkyTop: { value: new THREE.Color('#6fa3d0') }, uSkyLow: { value: new THREE.Color('#cfdde8') },
};
