// Złota 44, 192 m. Prosty trzon od zachodu (180 m) i szklany „żagiel” od wschodu: ściany wschodnia i południowa schodzą się
// w wygiętej krawędzi zakończonej ostrym szczytem w narożniku południowo-wschodnim. Kształt odczytany ze zdjęć z 2025–2026.
import { createKit, STYLE } from './kit.js';
import { skin, MODE } from './skorki.js';

// Układ: O = narożnik NE, s = wzdłuż ściany wschodniej na południe (0…41), t = na zewnątrz (na wschód).
export const FRAME = { x: -239, z: 46, sx: 0.196, sz: 0.981 };
const curve = (pts) => (y) => { let i = 1; while (i < pts.length - 1 && y > pts[i][0]) i++; const [a, u] = pts[i - 1], [b, v] = pts[i], k = Math.min(1, Math.max(0, (y - a) / (b - a))), m = k * k * (3 - 2 * k) * 0.4 + k * 0.6; return u + (v - u) * m; };
// Krawędzie żagla na wysokości y: SE (szczyt), NE oraz zachodni koniec ściany południowej i północnej.
export const SE = { s: curve([[28, 31], [50, 32.4], [75, 35.6], [110, 38.6], [150, 40.6], [192, 42]]), t: curve([[28, -1.6], [55, -3.2], [80, -3.6], [110, -2.2], [150, 2], [192, 7.5]]) };
export const NE = { s: curve([[28, 1.5], [90, 0.6], [153, -1]]), t: curve([[28, -0.6], [60, -2.4], [85, -2.6], [120, -0.6], [153, 2.2]]) };
export const SW = { s: () => 41.4, t: (y) => -23.6 + Math.max(0, y - 120) * 0.05 }, NW = { s: () => 1, t: () => -15.5 };
export const TOP = { se: 192, ne: 153, sw: 168, nw: 166 }, BASE = 28, CORE_TOP = 180, FOLD = 96;
export const at = (s, t) => [FRAME.x + FRAME.sx * s + FRAME.sz * t, FRAME.z + FRAME.sz * s - FRAME.sx * t];

export default {
  id: 'zlota44',
  name: 'Złota 44',
  osm: ['w33068248'],
  build(osmSolids) {
    const k = createKit(this.id, this.name, { x: 0, z: 0, angle: 0 }), wall = { style: STYLE.BLANK, color: 0xc9d1d3, roof: 0x8b9092 };
    for (const b of osmSolids.filter((q) => q.y1 <= 4000)) { // podium z poziomymi pasami i ogrodem na dachu
      const o = { ...b, id: `zlota44/${b.id}`, g: this.id, w: undefined, s: 0, c: 0xc6cccc, rc: 0x66704f };
      skin(o, { lobby: { h: 6.4, bay: 3.2, panel: 0x9ba3a5, wall: 0xb09a7c, head: 0.6 }, mode: MODE.RIBBON, panel: 0xd5dadb, glass: 0x2f4650, kind: 1, bay: 1.6, floor: 3.5, lo: 0.36, hi: 0.86, fx: 0.03, gap: 0.12 }); k.solids.push(o);
    }
    const core = k.prism([[-274, 56], [-261.2, 92], [-254.8, 90], at(39.6, -8.5), at(2.6, -8.5), [-254, 51]], 0, CORE_TOP, wall);
    skin(core, { mode: MODE.STRIPES, panel: 0xdde3e5, glass: 0x223c42, bay: 1.55, floor: 3.4 });
    // Wnętrze żagla: bryła kolizji i cienia schowana 0,3 m za szkłem.
    const ring = (y) => { const e = 0.35; return [at(NE.s(y) + e, NE.t(y) - e), at(SE.s(y) - e, SE.t(y) - e), at(SW.s(y) - e, SW.t(y) + e), at(NW.s(y) + e, NW.t(y) + e)]; };
    k.loft([28.02, 45, 60, 75, 90, 105, 120, 135, 150].map((y) => [y, ring(y)]), wall);
    return k.solids;
  },
};
