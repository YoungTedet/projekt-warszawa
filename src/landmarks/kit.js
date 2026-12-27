// Narzędzia do modelowania landmarków. Model to zwykłe dane (bryły w formacie kafla),
// więc renderer, kolizje i tester chodzenia obsługują go tak samo jak budynki z OSM.
import { signedArea } from '../geo/polygon.js';

export const STYLE = { GLASS: 0, PLASTER: 1, STONE: 2, RETAIL: 3, BLANK: -1, GLOW: -2 };
const cm = (v) => Math.round(v * 100);

// Lokalny układ (u, v) obrócony o `angle` stopni względem osi x (wschód), o środku w (x, z).
export function createKit(group, name, { x, z, angle }) {
  const A = (angle * Math.PI) / 180, c = Math.cos(A), s = Math.sin(A), solids = [];
  const flat = (ring) => {
    const w = ring.map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
    if (signedArea(w) < 0) w.reverse();
    return w.flatMap(([a, b]) => [cm(a), cm(b)]);
  };
  const add = (rings, y0, y1, o = {}) => {
    const b = { id: `${group}/${solids.length}`, g: group, n: name, s: o.style ?? STYLE.STONE, y0: cm(y0), y1: cm(y1), r: rings, c: o.color, rc: o.roof };
    if (o.cap) { b.rs = o.cap; b.rh = cm(o.capHeight); }
    if (o.loft) b.loft = o.loft;
    if (o.own) b.own = 1; // kolizję daje landmark w city.solids
    if (o.stairs) b.st = 1; // stopień: chodzi się po nim, deska nie przejedzie
    if (o.granite) b.gr = Math.round(A * 1000); // okładzina z płyt granitowych, ułożona w osiach bryły
    if (o.slab) { b.gr = Math.round(A * 1000); b.gk = 8; } // to samo z lanego betonu (ROOF.SLAB)
    solids.push(b);
    return b;
  };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const kit = {
    solids, rect,
    ellipse: (u, v, ru, rv, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [u + Math.cos(t) * ru, v + Math.sin(t) * rv]; }),
    prism: (ring, y0, y1, o) => add([flat(ring)], y0, y1, o),
    box: (u0, u1, v0, v1, y0, y1, o) => add([flat(rect(u0, u1, v0, v1))], y0, y1, o),
    // Bryła o zmiennym przekroju: [[y, ring], …], wszystkie pierścienie z tą samą liczbą punktów.
    loft: (levels, o) => add([flat(levels[0][1])], levels[0][0], levels.at(-1)[0], { ...o, loft: levels.map(([y, r]) => [cm(y), flat(r)]) }),
    raw: (b, o = {}) => solids.push({ ...b, ...(o.color ? { c: o.color } : {}), ...(o.roof ? { rc: o.roof } : {}) }),
  };
  return kit;
}
