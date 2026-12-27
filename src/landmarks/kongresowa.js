// Zaplecze remontu Sali Kongresowej: jeden układ dla kolizji (palac-kultury.js) i rysunku (decor/kongresowa.js), bez three.js.
// Osie Pałacu: u na południe, v na zachód, do ulicy Emilii Plater. Kąt w stopniach od osi u; 180 = front do Pałacu.
// Układ jest wymyślony: na filmach widać tylko białe kontenery z niebieskimi oknami za płotem (docs/referencje-filmy.md).

// Piętrowe biuro z galerią i schodami; te same pola co KONTENERY w plac-meble.js.
export const BLOK = { u: -102.4, v: 106.5, n: 2, krok: 6.04, l: 6, w: 2.4, h: 2.56, pietro: 2.6, galeria: [1.22, 2.38], schody: { x: [1.5, 2.5, 5.62], z: [2.4, 3.35] }, slupki: [-5.9, -2.2, 1.42, 5.9] };
export const POSTOJ = [-121, -69, 103, 108.2]; // zajęte miejsca postojowe: u0, u1, v0, v1
// Rząd na parkingu i rzeczy za płotem: [rodzaj, u, v, kąt, pół długości, pół szerokości, wysokość kolizji].
export const RZAD = [
  ['magazyn', -116.6, 106.5, 180, 3, 1.2, 2.6], ['toaleta', -112.2, 106.9, 180, 0.57, 0.57, 2.35], ['toaleta', -110.9, 106.86, 177, 0.57, 0.57, 2.35],
  ['rozdzielnica', -95.6, 107.1, 180, 0.48, 0.23, 1.62], ['zbiornik', -94.2, 106.7, 180, 0.6, 0.5, 1.18], ['zbiornik', -92.75, 106.74, 185, 0.6, 0.5, 1.18],
  ['sztukateria', -88.4, 106.5, 180, 3, 1.2, 2.6], ['stol', -86.6, 104.35, 180, 0.9, 0.35, 0.8], ['plyty', -83.9, 106.7, 184, 0.62, 0.42, 0.62], ['worki', -82.2, 106.6, 176, 0.62, 0.42, 0.72],
  ['socjalny', -77.4, 106.5, 180, 3, 1.2, 2.6], ['rury', -71.9, 105.9, 90, 1.55, 0.5, 0.66],
];
export const PLAC = [
  ['plyty', -41, 112, 16, 0.62, 0.42, 0.62], ['worki', -37.4, 117.8, 28, 0.62, 0.42, 0.72], ['cegly', -33.8, 122.6, 32, 0.6, 0.45, 0.85], ['bigbag', -29.4, 124.4, 40, 0.5, 0.5, 1.05],
  ['rury', -24.4, 128.6, 25, 1.55, 0.5, 0.66], ['beben', -18.4, 131.4, 52, 0.42, 0.62, 1.24], ['mulda', -36.2, 113.4, 48, 2.15, 1, 1.5],
];

// Prostokąty do kolizji: [u, v, kąt, pół długości, pół szerokości, wysokość].
export function brylyZaplecza() {
  const K = BLOK, na = (x0, x1, z0, z1, h) => [K.u - (x0 + x1) / 2, K.v - (z0 + z1) / 2, 180, (x1 - x0) / 2, (z1 - z0) / 2, h];
  return [...RZAD, ...PLAC].map((q) => q.slice(1)).concat([[K.u, K.v, 180, (K.n * K.krok) / 2, K.w / 2, 5.2], na(K.schody.x[0], K.schody.x[2], K.galeria[1] + 0.02, K.schody.z[1], 3.7)], K.slupki.map((x) => na(x - 0.05, x + 0.05, K.galeria[1] - 0.1, K.galeria[1], 3.7)));
}

// Graffiti na magazynie od strony ulicy: numer pracy, u, wysokość środka i wysokość pracy w metrach (format wiersza jak w data/graffiti.js).
export const kongresowaGraffiti = ({ x, z, angle }) => { const a = (angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), v = 106.5 + 1.122; return [[283, -116.3, 1.2, 1.25]].flatMap(([nr, u, y, h]) => [nr, (x + u * c - v * s) * 100, y * 100, (z + u * s + v * c) * 100, Math.atan2(-s, c) * 1000, h * 100, 0, 0]); };
