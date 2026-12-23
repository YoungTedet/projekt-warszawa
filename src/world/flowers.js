import { crossCards, followMesh, isBed, plantMaterial } from './grass.js';
import { TILE } from './flowers-atlas.js';

// Rabaty bylin i pasy krzewów na małych skrawkach zieleni przy ulicach (wybór wymyślony, powtarzalny).
// Rośliny ustawiamy tylko w pobliżu gracza, z listy zbieranej przy budowie kafli.
const FAR = 130, lists = [[], []]; // byliny, krzewy: x, z, paleta, los
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const hash = (x, z) => { const s = Math.sin(x * 91.7 + z * 47.3) * 43758.5453; return s - Math.floor(s); };
const inside = (rings, x, z) => { let c = false; for (const r of rings) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const [a, b] = r[k], [d, e] = r[i]; if (b > z !== e > z && x < a + ((z - b) / (e - b)) * (d - a)) c = !c; } return c; };

// Zwraca te spośród trawników, które zamieniamy na rabaty, i zapamiętuje ich rośliny.
export function plantBeds(lawns) {
  return lawns.filter((rings) => {
    const r = rings[0], A = Math.abs(area(r)), h = hash(Math.round(r[0][0]), Math.round(r[0][1]));
    if (A < 9 || A > 190 || h > 0.42) return false;
    const kind = h < 0.22 ? 0 : 1, pal = Math.floor(hash(r[0][1], r[0][0]) * 4), d = kind ? 0.72 : 0.46, xs = r.map((p) => p[0]), zs = r.map((p) => p[1]);
    for (let z = Math.min(...zs); z < Math.max(...zs); z += d) for (let x = Math.min(...xs); x < Math.max(...xs); x += d) {
      const q = hash(x, z), px = x + q * d, pz = z + hash(z, x) * d;
      if (inside(rings, px, pz)) lists[kind].push(px, pz, pal, q);
    }
    return true;
  });
}
const fill = (list, base) => (x, z, a, b, cap) => {
  let n = 0;
  for (let i = 0; i < list.length && n < cap; i += 4) {
    const px = list[i], pz = list[i + 1];
    if ((px - x) ** 2 + (pz - z) ** 2 > FAR * FAR || !isBed(px, pz)) continue;
    const o = n++ * 4, q = list[i + 3]; a[o] = px; a[o + 1] = pz; a[o + 2] = q * 6.283; a[o + 3] = base * (0.72 + 0.56 * ((q * 7.3) % 1)); b[o] = list[i + 2]; b[o + 1] = q;
  }
  return n;
};
const SHADE = 'float shade = mix(0.45, 1.1, smoothstep(0., 0.6, fract(tUv.y * 2.))) * (0.45 + 0.95 * lf.r);';
export function buildBeds() {
  const perennials = plantMaterial('byliny', { size: '', fade: [100, FAR - 6], sway: 0.03, color: `${SHADE}
    vec3 pet = vI.x < 0.5 ? vec3(0.30, 0.20, 0.52) : vI.x < 1.5 ? vec3(0.62, 0.28, 0.36) : vI.x < 2.5 ? vec3(0.62, 0.50, 0.26) : vec3(0.74, 0.72, 0.64);
    if (vI.y > 0.62) pet = mix(pet, vec3(0.60, 0.52, 0.32), 0.7);
    diffuseColor.rgb = mix(mix(vec3(0.115, 0.200, 0.050), vec3(0.20, 0.27, 0.08), vI.y), pet, step(0.7, lf.g)) * shade;` });
  const shrubs = plantMaterial('krzewy', { size: '', fade: [100, FAR - 6], sway: 0.012, color: `${SHADE}
    diffuseColor.rgb = mix(vec3(0.075, 0.135, 0.035), vec3(0.13, 0.19, 0.045), fract(vI.x * 0.37 + vI.y * 0.5)) * shade * 1.15;
    if (vI.x < 1.5 && lf.g > 0.70 && lf.r > 0.45) diffuseColor.rgb = (vI.x < 0.5 ? vec3(0.72, 0.30, 0.40) : vec3(0.80, 0.76, 0.70)) * (0.5 + 0.7 * lf.r);` });
  return [
    followMesh(crossCards(TILE.byliny, 2, 0.75, 0.72), perennials, { cap: 9000, step: 6, maxY: 90, fill: fill(lists[0], 1) }),
    followMesh(crossCards(TILE.krzew, 3, 1.15, 1.0, true), shrubs, { cap: 6000, step: 6, maxY: 90, fill: fill(lists[1], 1) }),
  ];
}
