// Wejścia do metra Rondo ONZ: szklane „motyle” z obrysów OSM (pasy dachu o wysokościach 1,3–4 m). Rysuje je decor/metro.js.
import { createKit, STYLE } from './kit.js';

// Kosz dachu: oś środkowa od otwartego końca w stronę zejścia, połowa szerokości.
const gate = (id, ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az); return { id, x: ax, z: az, ux: (bx - ax) / L, uz: (bz - az) / L, L, half: 3.05 }; };
export const GATES = [gate('w976213767', -470.04, -187.14, -479.73, -187.82), gate('w978045942', -503.85, -76.01, -506.72, -84.16), gate('w974445815', -507.64, -206.7, -511.91, -215.51)];
export const gateAt = (x, z) => GATES.find((g) => { const a = x - g.x, b = z - g.z, u = a * g.ux + b * g.uz, v = -a * g.uz + b * g.ux; return u > -2 && u < g.L + 1.5 && Math.abs(v) < g.half; });

export default {
  id: 'w976213767', name: 'Metro Rondo ONZ', osm: GATES.map((g) => g.id),
  build() {
    const out = [];
    for (const g of GATES) { // granitowe murki po bokach i z tyłu
      const k = createKit(g.id, this.name, { x: g.x, z: g.z, angle: (Math.atan2(g.uz, g.ux) * 180) / Math.PI }), o = { style: STYLE.BLANK, color: 0x6d6c69, roof: 0x85837e };
      k.box(0.6, g.L, -2.75, -2.45, 0, 1.05, o); k.box(0.6, g.L, 2.45, 2.75, 0, 1.05, o); k.box(g.L - 0.3, g.L, -2.45, 2.45, 0, 1.05, o);
      out.push(...k.solids);
    }
    return out;
  },
};
