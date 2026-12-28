// Sklep „AUTO-GRAT” z misji z zepsutym autem: zajmuje lokal przy Świętokrzyskiej. Lokal z OSM w tym miejscu znika razem z szyldem, a front rysuje decor/autograt.js. Wnętrze: src/misje/auto/sklep.js.
import { LOKAL, zeSklepu } from '../misje/auto/miejsce.js';

export const OPONY = [[-2.72, 0.42], [2.02, 0.44]]; // stosy opon przy wejściu: [u, v]
export function autoGrat(city) {
  city.solids ??= []; const kolo = (u, v, r) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI, [x, z] = zeSklepu(u, v); return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
  for (const [i, [u, v]] of OPONY.entries()) city.solids.push({ id: 'autograt', y0: 0, y1: i ? 0.52 : 0.69, rings: [kolo(u, v, 0.33)] });
}
// Dopiero na końcu applyLandmarks(): do tego czasu dawny lokal trzyma wolne dojście do drzwi, a układ ulicy zostaje bez zmian.
export function zwolnijLokal(city) {
  for (const t of Object.values(city.tiles)) for (const b of t.buildings) if (b.sh) { const l = []; for (let i = 0; i < b.sh.length; i += 4) if (Math.hypot(b.sh[i] / 100 - LOKAL[0], b.sh[i + 1] / 100 - LOKAL[1]) > 1) l.push(...b.sh.slice(i, i + 4)); if (l.length !== b.sh.length) { b.witryny = b.sh; /* przechodnie dalej oglądają tę wystawę (walkers.js) */ b.sh = l; } }
}
