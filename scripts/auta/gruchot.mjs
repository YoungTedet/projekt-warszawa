// Stare BWM: „BMW M3 E30” Martina Trafasa (CC BY 4.0, docs/modele-aut.md), po przejściach. Rdzę, łaty i nasz znak daje atlas (atlas.py), wgniecenia bend().
import { Matrix4, CircleGeometry, TorusGeometry } from 'three';
import { GLOSS, METAL, LAMP, PANE, CABIN, PAINT, HEAD, MATTE, BLACK } from './narzedzia.mjs';
const as = (k, t = 1) => [t, t, t, k], R = 0.3115, X = -1.1815, C = 0.059;
// [środek, promienie, przesunięcie w środku]: lewy przedni róg, drzwi, tylny błotnik, maska, klapa.
const DENTS = [[[2.1, 0.62, -0.62], [0.34, 0.3, 0.34], [-0.085, -0.01, 0.03]], [[0.25, 0.6, -0.86], [0.34, 0.16, 0.25], [0, 0, 0.032]], [[-1.75, 0.62, 0.84], [0.26, 0.15, 0.25], [0, 0, -0.045]], [[-0.62, 0.55, -0.87], [0.15, 0.12, 0.2], [0, 0, 0.026]], [[-2.2, 0.55, 0.35], [0.2, 0.22, 0.3], [0.05, 0, 0]], [[0.55, 0.45, 0.86], [0.2, 0.09, 0.2], [0, 0, -0.022]]];
const bend = (x, y, z) => { const o = [0, 0, 0]; for (const [c, r, d] of DENTS) { const q = ((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2; if (q > 6) continue; const w = Math.exp(-q * 1.4); for (let i = 0; i < 3; i++) o[i] += d[i] * w; }
  if (x > 1.0 && x < 2.02 && y > 0.7 && Math.abs(z) < 0.72) o[1] += 0.022 * Math.exp(-(((x - 1.52 + z * 0.16) / 0.09) ** 2)) * Math.max(0, 1 - Math.abs(z) / 0.72) ** 0.5; // złamana maska
  if (x < -1.98 && y < 0.56) { const k = Math.min(1, (0.56 - y) / 0.08); o[1] -= k * 0.05 * Math.max(0, z + 0.7) / 1.4; } // tylny zderzak wisi z prawej
  return o; };
export default {
  map: new Matrix4().set(0, 0, 1, C, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1),
  atlas: { BMW_E30_M3_PAINT: [0, 0, 0.75, 4 / 3], BMW_E30_M3_RIM: [0.75, 0, 0.25, 4 / 3], BMW_E30_M3_LENS: [0.75, 1 / 3, 0.25, 4 / 3], BMW_E30_M3_EMBLEMS: [0.75, 2 / 3, 0.125, 4 / 3], Brembo_Calipers: [0.875, 2 / 3, 0.125, 4 / 3], Brake_Disc: [0.75, 5 / 6, 0.125, 4 / 3] },
  R, rim: 0.2235, wide: [-0.837, -0.6], wheels: [X, 1.41],
  wheel: (name, mat) => /_35$|_39$|_41$/.test(name) && { at: [X], parts: [/RIM/.test(mat) ? [as(METAL, 0.75), 1, 0.0006] : /Disc/.test(mat) ? [as(METAL, 0.5), 0.6, 0.001] : [as(GLOSS, 0.35), 0.4, 0.002, true]] },
  // Prawa przednia felga jest z innego kompletu, ciemniejsza.
  wheelTint: (m, i, s) => (m[3] === METAL && i === 1 && s > 0 ? [0.34, 0.31, 0.28, METAL] : null),
  rules: [
    [/./, /RIM$|TIRE|Disc|Caliper|Logo_Plane/, null], [/./, /EMBLEMS/, as(GLOSS), 0.6, 0.0004], [/./, /PAINT/, as(PAINT, 0.95), 1, 0.0002, 1], [/./, /WINDOWS/, [0, 0, 0, CABIN], 1, 0, 1],
    [/./, /LENS/, [[as(LAMP), (c) => c.x < 0 || c.y < 0.5], [[0, 0, 0, PANE], (c) => c.x > 0 && c.y > 0.5]], 0.7, 0.0006, 1], [/./, /HEADLIGHT/, [0.68, 0.69, 0.7, METAL], 0.5, 0.0006, 1], [/./, /TAILLIGHT/, [0.05, 0.05, 0.05, GLOSS], 0.4, 0.001], [/./, /CHROME/, [0.34, 0.32, 0.29, METAL], 0.7, 0.0006, 1], [/./, /MIRROR/, [0.6, 0.62, 0.64, METAL], 1, 0.0005],
    [/./, /PLASTIC/, [0.018, 0.018, 0.018, GLOSS], 0.8, 0.0006, 1], [/./, /BLACKOUT/, BLACK, 0.8, 0.001, 1]],
  // Prawdziwe wnętrze jest tylko atrapą (płaska półka i dwa fotele), więc za szybami liczy je shader. Lewy zewnętrzny reflektor wybity, znaczki modelu odpadły.
  drop: (c, n, name, mat) => (/PLASTIC|BLACKOUT/.test(mat) && c.x > -1.62 && c.x < 0.78 && c.y > 0.4 && c.y < 1.27 && Math.abs(c.z) < 0.63 - Math.max(0, c.y - 0.86) * 0.42) || (/EMBLEMS/.test(mat) && Math.abs(c.z) > 0.08) || (/LENS|HEADLIGHT/.test(mat) && c.x > 1.9 && c.z < -0.505 && c.y > 0.5),
  bend,
  extras: ({ add, N }) => { const out = [], put = (g, m) => out.push(add(g, m)); // żarówki i resztki rozbitego klosza
    for (const z of [-0.415, 0.415, 0.59]) put(new CircleGeometry(0.03, N(14)).rotateY(Math.PI / 2).translate(1.955 + C, 0.6, z), [0.95, 0.93, 0.85, HEAD]);
    put(new CircleGeometry(0.064, N(20)).rotateY(Math.PI / 2).translate(1.895 + C, 0.6, -0.585), [0.012, 0.012, 0.013, MATTE]); put(new TorusGeometry(0.064, 0.006, 6, N(20), 4.4).rotateY(Math.PI / 2).translate(1.93 + C, 0.6, -0.585), [0.55, 0.57, 0.58, GLOSS]); return out; },
  plates: [[0.4, 1], [0.655, -1]],
};
