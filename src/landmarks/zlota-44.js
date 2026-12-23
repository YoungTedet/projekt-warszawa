// Złota 44, 192 m: szklany żagiel. Zachodnia krawędź wygina się ku szczytowi.
import { createKit, STYLE } from './kit.js';

export default {
  id: 'zlota44',
  name: 'Złota 44',
  osm: ['w33068248'],
  build(osmSolids) {
    const k = createKit(this.id, this.name, { x: -240.9, z: 66.3, angle: 78 });
    const glass = { style: STYLE.GLASS, color: 0xa9c3c8, roof: 0x7d8c90 };
    osmSolids.filter((b) => b.y1 <= 4000).forEach((b) => k.raw({ ...b, id: `zlota44/${b.id}`, g: this.id, w: undefined }));
    // Przekrój: prosty bok wschodni, zachodni (v) cofa się po łuku od 95 m w górę.
    const ring = (y) => {
      const t = Math.max(0, (y - 85) / 107), w = 30 - 24 * t * t, tilt = 4 * t; // tilt: ukośne ścięcie boków
      return [[-17, -3], [13, -4], [20, -3], [21 - tilt * 0.3, w * 0.55], [20 - tilt, w * 0.86], [-17 + tilt, w]];
    };
    const ys = [0, 85, 100, 115, 130, 143, 155, 166, 176, 185, 192];
    k.loft(ys.map((y) => [y, ring(y)]), glass);
    // Pionowa „płetwa” od strony Pałacu.
    k.box(-19.5, 14, -6.2, -3.4, 32, 178, { ...glass, color: 0xc3d3d6 });
    return k.solids;
  },
};
