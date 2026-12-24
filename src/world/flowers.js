import * as THREE from 'three';
import { crossCards, followMesh, isBed, plantMaterial } from './grass.js';
import { TILE } from './flowers-atlas.js';
import { bedOf, PLANTS } from '../data/rabaty.js';

// Rabaty bylin i pasy krzewów. Które trawniki są rabatami i gdzie stoi każda roślina, liczy src/data/rabaty.js dla całego miasta;
// tu są tylko siatki, wypełniane roślinami z pobliża gracza.
const FAR = 130;
// Zwraca te spośród trawników, które są rabatami: ground.js rysuje pod nimi ziemię.
export const plantBeds = (lawns) => lawns.filter(bedOf);
const fill = (list) => (x, z, a, b, cap) => {
  let n = 0;
  for (let i = 0; i < list.length && n < cap; i += 6) {
    const px = list[i], pz = list[i + 1], y = list[i + 5];
    if ((px - x) ** 2 + (pz - z) ** 2 > FAR * FAR || (y === 0 && !isBed(px, pz))) continue; // mapa zna też miejsca pod leżącymi ludźmi
    const o = n++ * 4, q = list[i + 3]; a[o] = px; a[o + 1] = pz; a[o + 2] = q * 6.283; a[o + 3] = list[i + 4]; b[o] = list[i + 2]; b[o + 1] = q; b[o + 2] = y;
  }
  return n;
};
// Karty bylin i krzewu: 3 × 2 pola wypieczone z modeli Poly Haven (docs/tekstury.md, scripts/rosliny). Pola: 0 gazania, 1 złocień, 2 barwinek, 3 żółte koszyczki, 4 krzew, 5 aster.
let sheet; const cards = () => { if (!sheet) { sheet = new THREE.TextureLoader().load(`${import.meta.env?.BASE_URL ?? '/'}img/rosliny.webp`); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; } return sheet; };
const cell = (k) => `transformed.y += iVar.z; vI.w = uv.y; { float k = ${k}; tUv = vec2((mod(k, 3.) + 0.006 + 0.988 * uv.x) / 3., (1. - floor(k / 3.) + 0.006 + 0.988 * uv.y) / 2.); }`;
// Od dołu ciemno, na wierzchu jasno: rośliny w grupie zacieniają się nawzajem. Mipmapy rozrzedzają liście, więc z daleka krycie rośnie.
const SHEET = 'float up = vI.w; vec2 tx = tUv * vec2(1536., 640.); lf.a *= 1. + 0.35 * max(0., 0.5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx)))));';
const SHADE = 'float up = fract(tUv.y * 3.), shade = mix(0.26, 1.10, smoothstep(0., 0.70, up)) * (0.24 + 1.20 * lf.r);';
export function buildBeds() {
  const perennials = plantMaterial('byliny', { map: cards(), size: cell('vI.y > 0.90 ? 3. : vI.x < 0.5 ? 5. : vI.x < 1.5 ? 2. : vI.x < 2.5 ? 0. : 1.'), fade: [100, FAR - 6], sway: 0.02,
    color: `${SHEET} diffuseColor.rgb = lf.rgb * mix(0.42, 1.02, smoothstep(0., 0.42, up)) * (0.86 + 0.26 * fract(vI.y * 9.1));` });
  const shrubs = plantMaterial('krzewy', { map: cards(), size: `transformed.y *= 0.85 + 0.35 * fract(vI.y * 5.7); ${cell('4.')}`, fade: [100, FAR - 6], sway: 0.012,
    color: `${SHEET} diffuseColor.rgb = lf.rgb * mix(vec3(0.62, 0.78, 0.60), vec3(0.98, 0.95, 0.72), fract(vI.x * 0.37 + vI.y * 0.5)) * mix(0.34, 0.95, smoothstep(0., 0.6, up));` });
  const grasses = plantMaterial('trawy', { size: 'transformed.y *= 0.8 + 0.4 * fract(vI.y * 7.3); transformed.y += iVar.z;', fade: [100, FAR - 6], sway: 0.05, color: `${SHADE}
    diffuseColor.rgb = mix(mix(vec3(0.105, 0.165, 0.060), vec3(0.20, 0.24, 0.085), vI.y), vec3(0.42, 0.36, 0.20), step(0.93, lf.g)) * shade * 1.15;` });
  return [
    followMesh(crossCards(null, 3, 0.8, 0.5, false, 0.55), perennials, { cap: 9000, step: 6, maxY: 90, fill: fill(PLANTS[0]) }),
    followMesh(crossCards(null, 3, 1.25, 0.88, true), shrubs, { cap: 6000, step: 6, maxY: 90, fill: fill(PLANTS[1]) }),
    followMesh(crossCards(TILE.lan, 2, 0.85, 0.78), grasses, { cap: 6000, step: 6, maxY: 90, fill: fill(PLANTS[2]) }),
  ];
}
