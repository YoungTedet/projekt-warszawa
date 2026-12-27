// Drobne rzeczy ze spacerów po Marszałkowskiej (docs/referencje-filmy.md), których nie ma w OSM: głazy w rabatach z wysoką trawą. Bez three.js; rysuje decor/filmy.js.
import { GLAZ, os } from './palac-plac.js';

// [x, z, obrót, skala, wysokość, ziarno]: miejsca w środku rabat wybrane przez nas, z zapasem od brzegu, pni i latarni.
export const GLAZY = [[267.4, -56.7, 40, 0.98, 0.62, 3], [269.9, -67.3, 115, 1.15, 0.78, 8], [272.0, -62.3, 200, 0.72, 0.42, 14], [274.8, -40.1, 15, 1.05, 0.7, 21], [279.0, -38.9, 80, 0.8, 0.48, 33], [257.6, -101.9, 60, 1.05, 0.66, 41], [258.1, -95.3, 150, 0.82, 0.5, 52], [248.3, -104.4, 20, 0.95, 0.6, 63]]
  .map(([x, z, angle, s, h, ziarno]) => ({ ...os(x, z, angle), h, ziarno, ring: GLAZ.ring.map(([u, v]) => [u * s, v * s]) }));

// Przed settle() i plantCity(): meble i rośliny omijają głazy.
export function furnishFilmy(city) {
  const B = city.bounds; (city.solids ??= []).push(...GLAZY.filter((g) => g.x > B.minX && g.x < B.maxX && g.z > B.minZ && g.z < B.maxZ).map((g) => ({ id: 'głaz w rabacie', y0: 0, y1: g.h * 0.94, rings: [g.ring.map(([u, v]) => g.w(u * 0.9, v * 0.9))] })));
}
