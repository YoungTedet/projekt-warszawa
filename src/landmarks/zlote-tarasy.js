// Złote Tarasy: bryły z OSM, ale kopuły zastępuje jeden falisty dach (decor/zlote-tarasy.js), a ściany dostają skórki ze zdjęć z 2025–2026.
import { createKit, STYLE } from './kit.js';
import { skin, MODE } from './skorki.js';

// Obrys szklanego dachu (OSM w237574573) i wysokość krawędzi: 0 = szkło schodzi do chodnika od strony placu, dalej opiera się o budynki.
export const ATRIUM = { center: [-232, 183], outline: null };
export const WALLS = {}; // obrysy brył w metrach: po nich decor rozkłada szyldy i listwy
// Wybrzuszenia dachu: środek i wysokość. Położenie według kopuł z OSM, wysokości oszacowane ze zdjęć z tarasu Varso i z placu.
export const LOBES = [[-212, 153, 30], [-243, 151, 31], [-267, 170, 30], [-235, 182, 28.5], [-204, 177, 27], [-264, 201, 28], [-234, 207, 23.5], [-204, 204, 21]];
export function roofTarget(x, z) {
  let s = 0; const k = 0.75;
  for (const [cx, cz, h] of LOBES) s += Math.exp(k * (h - ((x - cx) ** 2 + (z - cz) ** 2) / 46));
  return Math.max(15, Math.log(s) / k);
}
// Od rogu przy wieży, przez front, po rotundę: punkty kontrolne wysokości krawędzi [x, z, y].
const EDGE = [[-180, 176, 16], [-185.9, 193.7, 9], [-181.8, 195.5, 5], [-180.7, 202.5, 0], [-218.9, 234, 0], [-221.5, 227.1, 5], [-228.5, 222.1, 10], [-240.9, 224.8, 13], [-245, 235.3, 15], [-259.1, 234.8, 15.5], [-283.4, 198.6, 15.5], [-288.2, 173.5, 16], [-268.5, 149.7, 16], [-232.1, 128.1, 16], [-192.3, 139.1, 16]];
export function edgeHeights(ring) {
  const at = EDGE.map(([x, z]) => ring.reduce((b, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(ring[b][0] - x, ring[b][1] - z) ? i : b), 0));
  const n = ring.length, out = new Array(n).fill(16), len = (i) => Math.hypot(ring[(i + 1) % n][0] - ring[i][0], ring[(i + 1) % n][1] - ring[i][1]);
  EDGE.forEach(([, , ya], k) => {
    const a = at[k], b = at[(k + 1) % EDGE.length], yb = EDGE[(k + 1) % EDGE.length][2];
    let L = 0; for (let i = a; i !== b; i = (i + 1) % n) L += len(i);
    let c = 0; for (let i = a; i !== b; i = (i + 1) % n) { out[i] = ya + ((yb - ya) * c) / (L || 1); c += len(i); }
  });
  return out;
}

const METAL = { mode: MODE.PANEL, panel: 0xb2b6b8, glass: 0x4a6a7c, bay: 3, floor: 1.3, lo: 0 };
// Parter: szkło między słupami z czerwonego granitu (zdjęcia z kwietnia 2026).
const SHOPS = { h: 4.4, bay: 4.2, panel: 0x7a5348, wall: 0xb5a488, fx: 0.075, head: 0.7 };
const YELLOW = { mode: MODE.PANEL, panel: 0xc9ba90, glass: 0x3a4a50, bay: 1.2, floor: 0.62, lo: 0, lobby: SHOPS }, RED = { panel: 0x8a6457, floor: 0.45, bay: 0.9, gap: 1 };
const OFFICE = { mode: MODE.RIBBON, panel: 0xb7bbbc, glass: 0x3a5f76, bay: 1.5, floor: 3.8, lo: 0.36, hi: 0.80, fx: 0.03, gap: 0.04, base: 17 };
// Kamień: żółty piaskowiec od strony Emilii Plater, czerwony przy szkle i od Złotej.
const stone = (L, x, z) => (z > 190 && x < -164 && x > -190) || (x > -166 && z < 158) || (z < 150 && x < -180 && x > -235) ? RED : null;
const SKIN = {
  w89365021: { ...OFFICE, panel: 0xbcbfbe, glass: 0x35566e, gap: 0.24, lo: 0.34, hi: 0.84, base: 0 },
  w89365019: OFFICE, w89365020: OFFICE,
  w238317273: { ...YELLOW, edge: stone }, w983268132: { ...YELLOW, edge: stone }, w983268131: { ...YELLOW, lo: 0, edge: stone }, w238317277: { ...YELLOW, edge: stone }, w237566782: YELLOW,
  w238317271: METAL, w983068953: METAL, w239721519: METAL, w238711087: { ...METAL, panel: 0x74797c }, w238317278: { ...YELLOW, edge: (L, x, z) => (z > 262 ? RED : null) }, w1451160863: METAL,
  w239721518: { ...YELLOW, edge: (L, x) => (x < -290 || (x > -262 && x < -244) ? RED : null) },
  w239721532: { mode: MODE.CURTAIN, panel: 0x8d979b, glass: 0x4fb3b4, bay: 1.8, floor: 3.5, lo: 0.08, hi: 0.96, fx: 0.03 },
  w237541404: { mode: MODE.RIBBON, panel: 0xc9cdcd, glass: 0x33505f, bay: 1.6, floor: 5, lo: 0.55, hi: 0.86, fx: 0.03 },
};
const MINT = new Set(['w239721520', 'w1451160844', 'w983068954', 'w1451160862']);

export default {
  id: 'w30611687', name: 'Złote Tarasy', osm: ['w30611687'],
  build(old) {
    const k = createKit(this.id, this.name, { x: 0, z: 0, angle: 0 }), base = old.find((b) => b.id === 'w237574573');
    for (const b of old) {
      if (b.rs === 'd' || b === base || b.id === 'w239721530') continue; // kopuły, cokół i krążek na rotundzie robi decor
      const s = SKIN[b.id], o = { ...b, s: b.s === 3 && !s ? -1 : b.s, c: s?.panel ?? (MINT.has(b.id) ? 0x9cc9ba : 0xb2b6b8), rc: MINT.has(b.id) ? 0x9cd0bf : b.rc === 0x807e70 ? 0x8a8c8b : b.rc };
      if (b.s === 0) o.s = 0;
      if (s) skin(o, s);
      const r = b.r[0], w = (WALLS[b.id] = []); for (let i = 0; i < r.length; i += 2) w.push([r[i] / 100, r[i + 1] / 100]);
      k.solids.push(o);
    }
    if (base) {
      const ring = []; for (let i = 0; i < base.r[0].length; i += 2) ring.push([base.r[0][i] / 100, base.r[0][i + 1] / 100]);
      ATRIUM.outline = ring;
      // Niski ciemny cokół zatrzymuje pieszych tuż przed szkłem, reszta wnętrza jest pełna tylko pod powłoką dachu.
      k.solids.push({ ...base, y1: 45, s: STYLE.BLANK, c: 0x55504c, rc: 0x55504c, w: undefined });
      const [cx, cz] = ATRIUM.center;
      k.prism(ring.map(([x, z]) => [cx + (x - cx) * 0.8, cz + (z - cz) * 0.8]), 0.45, 9, { style: STYLE.BLANK, color: 0x3a3f42, roof: 0x3a3f42 });
    }
    return k.solids;
  },
};
