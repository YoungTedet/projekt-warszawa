// Światło pod ziemią dla wszystkich materiałów Lambert i Phong. Wstawki GLSL włącza world/light.js, mapy liczy bakeLight() z planu.
// Pod ziemią nie działają mapy z góry: niebo i słońce wpadają tylko przez otwory w ziemi, resztę dają oprawy (`lamps` w planie).
import * as THREE from 'three';
import { distToSegment, inRing, bounds } from '../geo/polygon.js';
import { AREA, underground } from './plan.js';

const RES = 2, W = AREA.w * RES, H = AREA.h * RES; // próbek na metr
const shared = (o) => { o.clone = function () { return this; }; return o; };
const tex = (fmt, n) => { const t = shared(new THREE.DataTexture(new Uint8Array(W * H * n), W, H, fmt)); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
export const under = {
  kwLit4: { value: tex(THREE.RGBAFormat, 4) },  // natężenie z opraw na czterech poziomach: −4, −7,2, −10,8, −14,5
  kwHole: { value: tex(THREE.RGFormat, 2) },    // r: odległość od brzegu otworu (wewnątrz > 0,5), g: głębokość jego dna
  kwUBox: { value: shared(new THREE.Vector4(AREA.x, AREA.z, 1 / AREA.w, 1 / AREA.h)) },
  kwUCol: { value: shared(new THREE.Vector4(1.0, 0.97, 0.90, 3.0)) }, // barwa opraw, w = natężenie
};
export const UNDER_GLSL = `
uniform sampler2D kwLit4, kwHole; uniform vec4 kwUBox, kwUCol;
bool kwBelow(vec3 p){ vec2 uv = (p.xz - kwUBox.xy) * kwUBox.zw; return p.y < -0.06 && all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.))); }
float kwRim(vec2 q, out float deep){ vec2 h = textureLod(kwHole, (q - kwUBox.xy) * kwUBox.zw, 0.).rg; deep = h.g * -16.; return (h.r - 0.5) * 12.; }
// Słońce: promień musi przejść przez otwór w ziemi.
float kwShaft(vec3 p, vec3 sun){ float deep, k = -p.y / max(sun.y, 0.05), d = kwRim(p.xz + sun.xz * k, deep); return smoothstep(-0.05, 0.1, d) * step(deep - 0.4, p.y); }
vec3 kwDeep(vec3 p, vec3 n, vec3 sky){
  float deep, d = kwRim(p.xz + n.xz * 0.6, deep), h = max(-p.y, 0.3), o = d > 5.8 ? 1. : clamp((0.5 + 0.5 * d / sqrt(d * d + h * h * 0.6)) * smoothstep(-5.9, -3., d), 0., 1.) * smoothstep(deep - 2.5, deep - 0.4, p.y);
  o = mix(o, 1., smoothstep(-0.7, -0.06, p.y) * step(-0.3, d)); kwSky *= o;
  vec4 s = textureLod(kwLit4, (p.xz + n.xz * 0.4 - kwUBox.xy) * kwUBox.zw, 0.) * 4.; float e = mix(mix(mix(s.w, s.z, smoothstep(-11.5, -10.95, p.y)), s.y, smoothstep(-8., -7.4, p.y)), s.x, smoothstep(-4.7, -4.1, p.y));
  float up = n.y > 0.5 ? 1. : n.y < -0.5 ? 0.42 : 0.72; // sufit dostaje światło odbite od posadzki
  return sky * o + kwUCol.rgb * kwUCol.w * (e * up + 0.10);
}
`;

const FLOORS = [-4, -7.2, -10.8, -14.5], slice = (y) => { let b = 0; FLOORS.forEach((f, i) => { if (Math.abs(f - y) < Math.abs(FLOORS[b] - y)) b = i; }); return b; };
export function bakeLight() {
  const { levels, lamps } = underground(), lit = new Float32Array(W * H * 4), hole = under.kwHole.value.image.data, best = new Float32Array(W * H).fill(-6);
  for (const [x, y, z, w = 1] of lamps) {
    const p = levels.piece(x, y - 0.6, z), f = p ? p.floorAt(x, z) : y - 2.7, s = slice(f), h = Math.max(1.6, y - f), R = 11, X = (x - AREA.x) * RES, Z = (z - AREA.z) * RES;
    for (let j = Math.max(0, Math.floor(Z - R * RES)); j < Math.min(H, Z + R * RES); j++) for (let i = Math.max(0, Math.floor(X - R * RES)); i < Math.min(W, X + R * RES); i++) {
      const r2 = ((i + 0.5 - X) ** 2 + (j + 0.5 - Z) ** 2) / RES / RES, k = 1 - r2 / (R * R); if (k <= 0) continue;
      lit[(j * W + i) * 4 + s] += (w * k * k * h * 1.5) / (r2 + h * h) ** 1.25;
    }
  }
  const out = under.kwLit4.value.image.data; for (let i = 0; i < out.length; i++) out[i] = Math.min(255, (lit[i] / (1 + lit[i] * 0.12)) * 63.75); // przy wielu oprawach jasność rośnie coraz wolniej
  for (const p of levels.holes) {
    const b = bounds(p.ring), m = 6, deep = Math.min(255, Math.round((-(p.shaft ?? p.lo) / 16) * 255));
    for (let j = Math.max(0, Math.floor((b[1] - m - AREA.z) * RES)); j < Math.min(H, (b[3] + m - AREA.z) * RES); j++) for (let i = Math.max(0, Math.floor((b[0] - m - AREA.x) * RES)); i < Math.min(W, (b[2] + m - AREA.x) * RES); i++) {
      const x = AREA.x + (i + 0.5) / RES, z = AREA.z + (j + 0.5) / RES, k = j * W + i; let d = 1e9; p.ring.forEach((a, q) => { d = Math.min(d, distToSegment(x, z, ...a, ...p.ring[(q + 1) % p.ring.length])); });
      if (!inRing(x, z, p.ring)) d = -d; if (d > best[k]) { best[k] = Math.min(6, d); hole[k * 2 + 1] = deep; }
    }
  }
  // Sąsiednie otwory dają wspólny brzeg: wewnątrz któregokolwiek kawałka brzeg drugiego się nie liczy.
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (best[k] > 0 && best[k] < 0.5 && Math.min(best[k - 1], best[k + 1], best[k - W], best[k + W]) > 0) best[k] = 0.5; }
  for (let k = 0; k < W * H; k++) hole[k * 2] = Math.round((best[k] / 12 + 0.5) * 255);
  under.kwLit4.value.needsUpdate = under.kwHole.value.needsUpdate = true;
}
