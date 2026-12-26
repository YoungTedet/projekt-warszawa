// Wymiary trzech szybkich aut (traffic/szybkie.js): stare BWM po przejściach, nowe BWM i czerwony klin z silnikiem z tyłu. Nadwozia są z plików (nadwozia.js, scripts/auta).
// Marki to parodie, znaczki własne. seed: stały numer auta (tablica, kierowca), inny niż u aut z ruchu; cab: gdzie są szyby i siedzenia.
export const SPORT = {
  gruchot: { seed: 40, model: true, L: 4.36, W: 1.744, H: 1.351, r: 0.3115, arch: 0.355, wheels: [-1.181, 1.41], coupe: true, color: '#ffffff', cab: { belt: 0.86, roof: 1.3, front: 0.98, rear: -1.35, z: 0.72, pillar: -0.42, seats: [-0.1, -8, 1.0] } },
  bawaria: { seed: 61, model: true, L: 4.47, W: 1.86, H: 1.428, r: 0.337, arch: 0.38, wheels: [-1.27, 1.432], coupe: true, clean: true, color: '#ffffff', cab: { belt: 0.95, roof: 1.37, front: 1.0, rear: -1.5, z: 0.77, pillar: -0.5, seats: [-0.2, -8, 1.06] } },
  ferrati: { seed: 77, model: true, L: 4.49, W: 1.96, H: 1.154, r: 0.372, arch: 0.41, wheels: [-1.602, 1.288], coupe: true, clean: true, color: '#7d0000', cab: { belt: 0.84, roof: 1.08, front: 1.25, rear: -1.3, z: 0.8, pillar: -0.72, seats: [-0.34, -8, 0.8], small: 0.9 } },
};
