// Światło pod ziemią dla wszystkich materiałów Lambert i Phong. Wstawki GLSL włącza world/light.js, mapy liczy bakeLight() z planu.
// Pod ziemią nie działają mapy z góry: niebo i słońce wpadają tylko przez otwory w ziemi, resztę dają oprawy (`lamps` w planie).
import * as THREE from 'three';
import { distToSegment, inRing, bounds } from '../geo/polygon.js';
import { AREA, AREA2, AREA3, underground } from './plan.js';

const RES = 2, H1 = AREA.h * RES, H2 = H1 + AREA2.h * RES, W = Math.max(AREA.w, AREA2.w, AREA3.w) * RES, H = H2 + AREA3.h * RES; // próbek na metr; w teksturze pod mapą śródmieścia (AREA) leży mapa dworca (AREA2), a pod nią Świętokrzyska (AREA3)
// Obszary: początek w pikselach, rozmiar, przejście świat ↔ piksel, poziomy podłóg w kolejnych kanałach.
const ZONES = [
  { j0: 0, w: AREA.w * RES, h: H1, to: (x, z) => [(x - AREA.x) * RES, (z - AREA.z) * RES], from: (i, j) => [AREA.x + i / RES, AREA.z + j / RES], floors: [-4, -7.2, -10.8, -14.5] },
  { j0: H1, w: AREA2.w * RES, h: AREA2.h * RES, to: (x, z) => { const a = x - AREA2.o[0], b = z - AREA2.o[1]; return [(a * AREA2.c + b * AREA2.s) * RES, (b * AREA2.c - a * AREA2.s) * RES]; }, from: (i, j) => [AREA2.o[0] + (i * AREA2.c - j * AREA2.s) / RES, AREA2.o[1] + (i * AREA2.s + j * AREA2.c) / RES], floors: [-4, -9.4] },
  { j0: H2, w: AREA3.w * RES, h: AREA3.h * RES, to: (x, z) => [(x - AREA3.x) * RES, (z - AREA3.z) * RES], from: (i, j) => [AREA3.x + i / RES, AREA3.z + j / RES], floors: [-7, -12, -17, -19] },
], within = (Z, x, z) => { const [i, j] = Z.to(x, z); return i >= 0 && j >= 0 && i < Z.w && j < Z.h; };
const shared = (o) => { o.clone = function () { return this; }; return o; };
const tex = (fmt, n) => { const t = shared(new THREE.DataTexture(new Uint8Array(W * H * n), W, H, fmt)); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
export const under = {
  kwLit4: { value: tex(THREE.RGBAFormat, 4) },  // natężenie z opraw na poziomach z ZONES
  kwRefl: { value: tex(THREE.RGBAFormat, 4) },  // te same oprawy, ale wąsko: odbicia świetlówek w posadzce i kaflach
  kwHole: { value: tex(THREE.RGFormat, 2) },    // r: odległość od brzegu otworu (wewnątrz > 0,5), g: głębokość jego dna
  kwUBox: { value: shared(new THREE.Vector4(AREA.x, AREA.z, AREA.w, AREA.h)) },
  kwUBox2: { value: shared(new THREE.Vector4(...AREA2.o, AREA2.c, AREA2.s)) }, kwUSize: { value: shared(new THREE.Vector4(AREA2.w, AREA2.h, RES / W, RES / H)) },
  kwUBox3: { value: shared(new THREE.Vector4(AREA3.x, AREA3.z, AREA3.w, AREA3.h)) },
  kwUCol: { value: shared(new THREE.Vector4(1.0, 0.97, 0.90, 3.8)) }, // barwa opraw, w = natężenie
};
export const UNDER_GLSL = `
uniform sampler2D kwLit4, kwHole, kwRefl; uniform vec4 kwUBox, kwUBox2, kwUBox3, kwUSize, kwUCol;
bool kwInBox(vec2 q, vec2 size){ return all(greaterThan(q, vec2(0.))) && all(lessThan(q, size)); }
vec2 kwHall(vec2 p){ p -= kwUBox2.xy; return vec2(dot(p, kwUBox2.zw), dot(p, vec2(-kwUBox2.w, kwUBox2.z))); } // osie dworca
bool kwBelow(vec3 p){ return p.y < -0.06 && (kwInBox(p.xz - kwUBox.xy, kwUBox.zw) || kwInBox(kwHall(p.xz), kwUSize.xy) || kwInBox(p.xz - kwUBox3.xy, kwUBox3.zw)); }
vec2 kwUv(vec2 p){ vec2 q = p - kwUBox.xy; if (!kwInBox(q, kwUBox.zw)) { vec2 r = p - kwUBox3.xy; q = kwInBox(r, kwUBox3.zw) ? clamp(r, vec2(.5), kwUBox3.zw - .5) + vec2(0., kwUBox.w + kwUSize.y) : clamp(kwHall(p), vec2(.5), kwUSize.xy - .5) + vec2(0., kwUBox.w); } return q * kwUSize.zw; }
float kwRim(vec2 q, out float deep){ vec2 h = textureLod(kwHole, kwUv(q), 0.).rg; deep = h.g * -16.; return (h.r - 0.5) * 12.; }
// Słońce: promień musi przejść przez otwór w ziemi. Zejście w Dworcu jest pod dachem hali, więc słońca nie ma.
float kwShaft(vec3 p, vec3 sun){ if (p.x < kwUBox.x) return 0.; float deep, k = -p.y / max(sun.y, 0.05), d = kwRim(p.xz + sun.xz * k, deep); return smoothstep(-0.05, 0.1, d) * step(deep - 0.4, p.y); }
float kwLevel(vec4 s, vec3 p){ return p.x < kwUBox.x ? mix(s.y, s.x, smoothstep(-4.6, -4.1, p.y)) : p.z < kwUBox.y ? mix(mix(mix(s.w, s.z, smoothstep(-17.6, -17.1, p.y)), s.y, smoothstep(-12.6, -12.1, p.y)), s.x, smoothstep(-7.6, -7.1, p.y)) : mix(mix(mix(s.w, s.z, smoothstep(-11.5, -10.95, p.y)), s.y, smoothstep(-8., -7.4, p.y)), s.x, smoothstep(-4.7, -4.1, p.y)); } // kanał mapy dla poziomu, na którym leży punkt
// Odbicie opraw: promień trafia w płaszczyznę sufitu h metrów wyżej. Bez rysowania sceny drugi raz.
float kwMirror(vec3 p, vec3 r, float h){ if (r.y < 0.03) return 0.; float d = h / r.y; return kwLevel(textureLod(kwRefl, kwUv(p.xz + r.xz * min(d, 26.)), 0.), p) * smoothstep(26., 12., d); }
// Poziom podłogi, na którym leży punkt; progi jak w kwLevel.
float kwFloor(vec3 p){ float y = p.y; return p.x < kwUBox.x ? (y > -4.35 ? -4. : -9.4) : p.z < kwUBox.y ? (y > -7.35 ? -7. : y > -12.35 ? -12. : y > -17.35 ? -17. : -19.) : y > -4.4 ? -4. : y > -7.7 ? -7.2 : y > -11.2 ? -10.8 : -14.5; }
// Odbicie opraw w pionowej, szkliwionej ścianie. Oprawa leży na różnych odległościach przed ścianą, więc jej obraz jest pionową smugą: waga maleje, gdy promień mija ją górą lub dołem. y: poświata otoczenia.
vec2 kwGlaze(vec3 p, vec3 r){
  vec2 d = r.xz / max(length(r.xz), 1e-3); float h = max(kwFloor(p) + 2.95 - p.y, .3), q = .7, sum = 0.;
  for (int i = 0; i < 4; i++) { float e = h / sqrt(h * h + q * q) - r.y; sum += kwLevel(textureLod(kwRefl, kwUv(p.xz + d * q), 0.), p) * exp(-e * e * 9.); q *= 1.95; }
  return vec2(smoothstep(.08, .73, sum), min(kwLevel(textureLod(kwLit4, kwUv(p.xz + d * 2.5), 0.), p) * 4., 1.));
}
vec3 kwDeep(vec3 p, vec3 n, vec3 sky){
  float deep, d = kwRim(p.xz + n.xz * 0.6, deep), h = max(-p.y, 0.3), o = d > 5.8 ? 1. : clamp((0.5 + 0.5 * d / sqrt(d * d + h * h * 0.6)) * smoothstep(-5.9, -3., d), 0., 1.) * smoothstep(deep - 2.5, deep - 0.4, p.y);
  o = mix(o, 1., smoothstep(-0.7, -0.06, p.y) * step(-0.3, d)); kwSky *= o;
  vec4 s = textureLod(kwLit4, kwUv(p.xz + n.xz * 0.4), 0.) * 4.; float e = kwLevel(s, p);
  if (n.y < -0.5) return sky * o + kwUCol.rgb * kwUCol.w * (min(e * clamp(e * 4.4, 0.45, 1.7), max(0.56, e)) + 0.06); // sufit: jasna smuga wzdłuż opraw i ciemniej między rzędami, reszta to światło odbite od posadzki
  float up = n.y > 0.5 ? 1. : 0.80;
  return sky * o + kwUCol.rgb * kwUCol.w * (e * up + 0.10);
}
`;

const slice = (floors, y) => { let b = 0; floors.forEach((f, i) => { if (Math.abs(f - y) < Math.abs(floors[b] - y)) b = i; }); return b; };
export function bakeLight() { for (const _ of bakeSteps()); }
// To samo w krokach; mapa trafia na kartę dopiero na końcu.
export function* bakeSteps() {
  const { levels, lamps } = underground(), lit = new Float32Array(W * H * 4), refl = under.kwRefl.value.image.data.fill(0), hole = under.kwHole.value.image.data, best = new Float32Array(W * H).fill(-6);
  for (const [x, y, z, w = 1] of lamps) {
    yield; const A = ZONES.find((q) => within(q, x, z)); if (!A) continue; // `spot`: w metrze światło skupia się pod oprawą, więc między rzędami jest ciemniej
    const p = levels.piece(x, y - 0.6, z), f = p ? p.floorAt(x, z) : y - 2.7, s = slice(A.floors, f), h = Math.max(1.6, y - f), R = 11, spot = f < -6 && A !== ZONES[1], [X, Z] = A.to(x, z);
    for (let j = Math.max(0, Math.floor(Z - R * RES)); j < Math.min(A.h, Z + R * RES); j++) for (let i = Math.max(0, Math.floor(X - R * RES)); i < Math.min(A.w, X + R * RES); i++) {
      const r2 = ((i + 0.5 - X) ** 2 + (j + 0.5 - Z) ** 2) / RES / RES, k = 1 - r2 / (R * R); if (k <= 0) continue;
      const q = ((j + A.j0) * W + i) * 4 + s; lit[q] += w * k * k * (spot ? (h ** 1.7 * 1.7) / (r2 + h * h) ** 1.6 : (h * 1.5) / (r2 + h * h) ** 1.25); if (r2 < 2.6) refl[q] = Math.min(255, refl[q] + 255 * Math.min(1, w) * Math.exp(-r2 / 0.55));
    }
  }
  const out = under.kwLit4.value.image.data; for (let i = 0; i < out.length; i++) out[i] = Math.min(255, (lit[i] / (1 + lit[i] * 0.12)) * 63.75); // przy wielu oprawach jasność rośnie coraz wolniej
  for (const p of levels.holes) {
    yield; const A = ZONES.find((q) => within(q, ...p.ring[0])); if (!A) continue; const b = bounds(p.ring.map((q) => A.to(...q))), m = 6 * RES, deep = Math.min(255, Math.round((-(p.shaft ?? p.lo) / 16) * 255));
    for (let j = Math.max(0, Math.floor(b[1] - m)); j < Math.min(A.h, b[3] + m); j++) for (let i = Math.max(0, Math.floor(b[0] - m)); i < Math.min(A.w, b[2] + m); i++) {
      const [x, z] = A.from(i + 0.5, j + 0.5), k = (j + A.j0) * W + i; let d = 1e9; p.ring.forEach((a, q) => { d = Math.min(d, distToSegment(x, z, ...a, ...p.ring[(q + 1) % p.ring.length])); });
      if (!inRing(x, z, p.ring)) d = -d; if (d > best[k]) { best[k] = Math.min(6, d); hole[k * 2 + 1] = deep; }
    }
  }
  yield;
  // Sąsiednie otwory dają wspólny brzeg: wewnątrz któregokolwiek kawałka brzeg drugiego się nie liczy.
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (best[k] > 0 && best[k] < 0.5 && Math.min(best[k - 1], best[k + 1], best[k - W], best[k + W]) > 0) best[k] = 0.5; }
  for (let k = 0; k < W * H; k++) hole[k * 2] = Math.round((best[k] / 12 + 0.5) * 255);
  under.kwLit4.value.needsUpdate = under.kwRefl.value.needsUpdate = under.kwHole.value.needsUpdate = true;
}
