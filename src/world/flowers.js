import { crossCards, followMesh, isBed, plantMaterial } from './grass.js';
import { TILE } from './flowers-atlas.js';

// Rabaty bylin i pasy krzewów na małych skrawkach zieleni przy ulicach (wybór wymyślony, powtarzalny).
// Rośliny ustawiamy tylko w pobliżu gracza, z listy zbieranej przy budowie kafli.
const FAR = 130, lists = [[], [], []]; // byliny, krzewy, trawy ozdobne: x, z, paleta, los
// Krzewy i rabaty znane z OSM (© OpenStreetMap contributors): środek obrysu i rodzaj. Pozostałe są wymyślone.
const KNOWN = [[1, '70,209 99,198 65,93 28,106 262,91 65,376 -25,486 -517,-280 -516,-273 -519,-287 -537,-353 -535,-346 -533,-339 -524,-306 -526,-313 -528,-320'], [2, '123,-201 167,-208 121,-191 164,-134 181,-137 170,-122 173,-129'], [0, '173,-137 184,-128 180,-125 167,-125 228,-86 410,-175 425,-138 416,-160 289,557']].flatMap(([k, s]) => s.split(' ').map((p) => [k, ...p.split(',').map(Number)]));
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const hash = (x, z) => { const s = Math.sin(x * 91.7 + z * 47.3) * 43758.5453; return s - Math.floor(s); };
const inside = (rings, x, z) => { let c = false; for (const r of rings) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const [a, b] = r[k], [d, e] = r[i]; if (b > z !== e > z && x < a + ((z - b) / (e - b)) * (d - a)) c = !c; } return c; };

// Zwraca te spośród trawników, które zamieniamy na rabaty, i zapamiętuje ich rośliny.
export function plantBeds(lawns) {
  return lawns.filter((rings) => {
    const r = rings[0], A = Math.abs(area(r)), h = hash(Math.round(r[0][0]), Math.round(r[0][1]));
    const mx = r.reduce((s, p) => s + p[0], 0) / r.length, mz = r.reduce((s, p) => s + p[1], 0) / r.length, osm = KNOWN.find((q) => Math.hypot(q[1] - mx, q[2] - mz) < 3 && A < 700);
    const v = mx * 0.3256 + mz * 0.9455, u = mx * 0.9455 - mz * 0.3256, park = v > -285 && v < -150 && u > -370 && u < 230; // w parku tylko rabaty z OSM
    if (!osm && (park || A < 9 || A > 190 || h > 0.42)) return false;
    const kind = osm ? osm[0] : h < 0.17 ? 0 : h < 0.36 ? 1 : 2, pal = Math.floor(hash(r[0][1], r[0][0]) * 4), d = [0.46, 0.72, 0.52][kind], xs = r.map((p) => p[0]), zs = r.map((p) => p[1]);
    for (let z = Math.min(...zs); z < Math.max(...zs); z += d) for (let x = Math.min(...xs); x < Math.max(...xs); x += d) {
      const q = hash(x, z), px = x + q * d, pz = z + hash(z, x) * d;
      if (inside(rings, px, pz)) lists[kind === 2 && q > 0.86 ? 0 : kind].push(px, pz, pal, q);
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
// Od dołu ciemno, na wierzchu jasno: rośliny w grupie zacieniają się nawzajem.
const SHADE = 'float up = fract(tUv.y * 3.), shade = mix(0.26, 1.10, smoothstep(0., 0.70, up)) * (0.24 + 1.20 * lf.r);';
export function buildBeds() {
  const perennials = plantMaterial('byliny', { size: '', fade: [100, FAR - 6], sway: 0.03, color: `${SHADE}
    vec3 pet = vI.x < 0.5 ? vec3(0.30, 0.20, 0.52) : vI.x < 1.5 ? vec3(0.62, 0.28, 0.36) : vI.x < 2.5 ? vec3(0.62, 0.50, 0.26) : vec3(0.56, 0.55, 0.47);
    if (vI.y > 0.45) pet = mix(pet, vec3(0.60, 0.52, 0.32), 0.7);
    diffuseColor.rgb = mix(mix(vec3(0.090, 0.165, 0.042), vec3(0.17, 0.24, 0.07), vI.y), pet, step(0.7, lf.g)) * shade;` });
  const shrubs = plantMaterial('krzewy', { size: 'transformed.y *= 0.75 + 0.5 * fract(vI.y * 5.7);', fade: [100, FAR - 6], sway: 0.012, color: `${SHADE}
    diffuseColor.rgb = mix(vec3(0.062, 0.115, 0.030), vec3(0.125, 0.185, 0.045), fract(vI.x * 0.37 + vI.y * 0.5)) * mix(vec3(0.85, 0.96, 1.08), vec3(1.14, 1.03, 0.84), lf.g) * shade * 0.86;
    if (vI.x < 1.5 && vI.y > 0.35 && lf.g > 0.72 && lf.r > 0.60 && up > 0.45) diffuseColor.rgb = (vI.x < 0.5 ? vec3(0.66, 0.30, 0.40) : vec3(0.76, 0.73, 0.66)) * (0.45 + 0.7 * lf.r);` });
  const grasses = plantMaterial('trawy', { size: 'transformed.y *= 0.8 + 0.4 * fract(vI.y * 7.3);', fade: [100, FAR - 6], sway: 0.05, color: `${SHADE}
    diffuseColor.rgb = mix(mix(vec3(0.105, 0.165, 0.060), vec3(0.20, 0.24, 0.085), vI.y), vec3(0.42, 0.36, 0.20), step(0.93, lf.g)) * shade * 1.15;` });
  return [
    followMesh(crossCards(TILE.byliny, 2, 0.75, 0.72), perennials, { cap: 9000, step: 6, maxY: 90, fill: fill(lists[0], 1) }),
    followMesh(crossCards(TILE.krzew, 3, 1.25, 1.15, true), shrubs, { cap: 6000, step: 6, maxY: 90, fill: fill(lists[1], 1) }),
    followMesh(crossCards(TILE.lan, 2, 0.85, 0.78), grasses, { cap: 6000, step: 6, maxY: 90, fill: fill(lists[2], 1) }),
  ];
}
