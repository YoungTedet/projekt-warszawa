// Plac Centralny (stan: czerwiec 2026): nawierzchnie, lustro wody, kandelabry, maszty, ławki kręgowe, byliny i budowa TR Warszawa.
// Geometria nawierzchni pochodzi z OSM (plac-centralny-dane.js), wzory są liczone w shaderze i zanikają z odległością.
import * as THREE from 'three';
import earcut from 'earcut';
import { NOISE } from '../../world/noise.js';
import { MeshBuilder, polygon } from '../../world/geometry.js';
import { inPolygon, bounds } from '../../geo/polygon.js';
import { PAVING, FOUNTAIN, SLABS, BEDS } from './plac-centralny-dane.js';
import { CANDELABRA, RING_BENCHES, SITE, CRANES, TRIBUNE } from '../muzeum-sztuki.js';
import { Carver } from './rzezbiarz.js';

const ring = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
// Osie dawnych ulic Zielnej, Wielkiej i Złotej (OSM), z połową szerokości.
const STREETS = [[[184.2, -120.5], [204.4, -68.2], [212.6, -46.7], [216.4, -17.9], [221, -5]], [[121.3, -88.3], [130.2, -62.5], [147.9, -11.1], [156.1, 12.7]], [[254.8, -70.8], [209.4, -55.3], [173.1, -43], [141.2, -30.5], [113.2, -22.2], [76.9, -10.5], [56, -10]]];
const HALF = [7.4, 6.6, 6.4], F = (v) => v.toFixed(2);
const streetGlsl = STREETS.map((s, i) => s.slice(1).map((p, k) => `d = min(d, seg(gp, vec2(${s[k].map(F)}), vec2(${p.map(F)})) - ${F(HALF[i])});`).join('\n')).join('\n');

const COMMON = `
  varying vec2 gp; uniform vec3 uSkyTop, uSkyLow; ${NOISE}
  float gpw; float fade(float q){ return 1. - smoothstep(0.25, 0.9, gpw * q); }
  float seg(vec2 p, vec2 a, vec2 b){ vec2 e = b - a, w = p - a; return length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.)); }
  // Układ cegiełkowy: x = odcień płyty 0…1, y = fuga 0…1.
  vec2 bricks(vec2 p, vec2 size, float joint, float shift){ vec2 q = p / size; q.x += shift * floor(q.y); vec2 c = floor(q), f = abs(fract(q) - 0.5); vec2 e = (0.5 - f) * size;
    float w = gpw * 0.7; return vec2(nHash(c + 3.7), 1. - smoothstep(joint - w, joint + w, min(e.x, e.y))); }`;

function groundMaterial(kind, body, uniforms) {
  const m = new THREE.MeshLambertMaterial({ depthWrite: false });
  m.customProgramCacheKey = () => `plac-${kind}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSkyTop = uniforms.uSkyTop; sh.uniforms.uSkyLow = uniforms.uSkyLow;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gp;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngp = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ gpw = max(length(dFdx(gp)), length(dFdy(gp))); vec2 lp = mat2(0.342, -0.9397, 0.9397, 0.342) * gp; vec3 col = vec3(0.4); float d = 1e3; ${body} diffuseColor.rgb = col; }`)
      .replace('#include <opaque_fragment>', kind === 'woda' ? `{ float wet = film(gp); vec3 VV = normalize(vec3(gp.x, 0., gp.y) - cameraPosition); float fr = 0.06 + 0.94 * pow(1. - clamp(-VV.y, 0., 1.), 4.);
        vec3 sky = mix(uSkyLow, uSkyTop, clamp(-VV.y * 1.6 + 0.05 * nVal(gp * 2.), 0., 1.)); outgoingLight = mix(outgoingLight, outgoingLight * 0.42 + sky * (0.12 + 0.75 * fr), wet); }\n#include <opaque_fragment>` : '#include <opaque_fragment>');
  };
  return m;
}
// lp.x rośnie na południe, lp.y na zachód (jak u, v w modelach).
const GREEN_SLABS = (joint) => `{ vec2 q = vec2(lp.y, lp.x); vec2 s = bricks(q, vec2(1.25, 0.62), 0.012, 0.37); float row = abs(fract(q.y / 0.62) - 0.5) * 0.62; float gap = 1. - smoothstep(${joint} - gpw * 0.7, ${joint} + gpw * 0.7, 0.31 - row);
  col = vec3(0.30, 0.295, 0.285) * (0.78 + 0.5 * mix(0.5, s.x, fade(1.2))); col *= 1. - 0.35 * s.y * fade(4.); col = mix(col, vec3(0.13, 0.17, 0.06) * (0.7 + 0.7 * nVal(gp * 9.)), gap * fade(3.) + 0.12 * (1. - fade(3.))); }`;
const PAVE = `
  ${streetGlsl}
  float big = nFbm(gp * 0.13), pal = dot(gp - vec2(12.5, 5.7), vec2(-0.9397, 0.342)); // pal: odległość od osi Pałacu (ujemna ku Marszałkowskiej)
  if (pal > -88.) { // górny plac: jasne płyty i ciemna krata co 7,5 m
    vec2 s = bricks(vec2(lp.y, lp.x), vec2(1.5, 0.75), 0.006, 0.5); col = vec3(0.50, 0.485, 0.45) * (0.88 + 0.24 * mix(0.5, s.x, fade(1.))) * (1. - 0.28 * s.y * fade(5.));
    vec2 g = abs(fract(vec2(lp.x + 1.2, pal) / 7.5) - 0.5) * 7.5; float w = gpw * 0.7, band = 1. - smoothstep(0.24 - w, 0.24 + w, 3.75 - max(g.x, g.y)); col = mix(col, vec3(0.17, 0.17, 0.175) * (0.9 + 0.2 * s.x), band * 0.9);
  } else if (pal > -91.2) { // stopnie między placem górnym i dolnym
    float q = fract((pal + 91.2) / 0.64), w = gpw / 0.64; col = vec3(0.50, 0.49, 0.46) * mix(0.86, 1.12, smoothstep(0.1 - w, 0.1 + w, q)) * (0.95 + 0.1 * nVal(gp * 3.));
  } else if (d < 0.) { // jezdnie dawnych ulic: drobna kostka granitowa
    vec2 s = bricks(vec2(lp.y, lp.x), vec2(0.24, 0.13), 0.008, 0.5); col = vec3(0.47, 0.455, 0.425) * (0.76 + 0.48 * mix(0.5, s.x, fade(5.))) * (1. - 0.38 * s.y * fade(9.));
    col *= 0.90 + 0.2 * big; float w = gpw * 0.7; col = mix(col, vec3(0.54, 0.525, 0.49), 1. - smoothstep(0.32 - w, 0.32 + w, abs(d + 0.4)));
  } else { // pola między ulicami: płyty w kilku odcieniach szarości i różu
    vec2 s = bricks(vec2(lp.y, lp.x), vec2(1.05, 0.52), 0.007, 0.41); float t = mix(0.5, s.x, fade(1.4));
    col = mix(vec3(0.215, 0.21, 0.205), vec3(0.36, 0.345, 0.325), t); col = mix(col, vec3(0.34, 0.285, 0.255), step(0.72, fract(s.x * 7.3)) * 0.8 * fade(1.4)); col *= (1. - 0.32 * s.y * fade(5.)) * (0.92 + 0.16 * big);
  }
  // Pole z płyt odzyskanych z placu Defilad, z trawą w fugach, na wschód od trybuny.
  { vec2 t = mat2(0.342, -0.9397, 0.9397, 0.342) * (gp - vec2(${F(TRIBUNE.x)}, ${F(TRIBUNE.z)})); if (abs(t.x + 3.) < 6.6 && abs(t.y + 25.) < 13.) ${GREEN_SLABS('0.045')} }
  // Linia muru getta z 1940 r. (przebieg przybliżony).
  { float l = min(seg(gp, vec2(137.4, -68.6), vec2(161.8, -76.8)), seg(gp, vec2(161.8, -76.8), vec2(153., -103.))), w = gpw * 0.7; col = mix(col, vec3(0.10, 0.095, 0.09), (1. - smoothstep(0.2 - w, 0.2 + w, l)) * 0.85); }
  col *= 1. + (nHash(floor(gp * 55.)) - 0.5) * 0.10 * fade(55.); col *= 1. - 0.12 * smoothstep(0.62, 0.8, nFbm(gp * 0.7 + 5.));`;
const WATER = `${GREEN_SLABS('0.02')} col *= 1.15; float wetness = film(gp); col *= 1. - 0.35 * smoothstep(0., 0.5, wetness);`;
const EARTH = `float a = nFbm(gp * 0.09), b = nFbm(gp * 0.8); col = mix(vec3(0.30, 0.235, 0.16), vec3(0.42, 0.36, 0.27), a) * (0.72 + 0.5 * b); col *= 1. - 0.22 * smoothstep(0.42, 0.5, abs(fract(lp.x * 0.09 + nVal(gp * 0.2)) - 0.5)) * fade(1.);`;
// Wykop pod teatr: ziemia nie zasłania, więc głębię liczymy promieniem w prostopadłościanie pod y = 0.
const PIT = `
  vec2 o = mat2(0.342, -0.9397, 0.9397, 0.342) * (gp - vec2(${F(TRIBUNE.x - 0.6)}, ${F(TRIBUNE.z + 0.2)})); vec3 r3 = vec3(gp.x, 0., gp.y) - cameraPosition; vec2 rl = mat2(0.342, -0.9397, 0.9397, 0.342) * r3.xz; float ry = min(-0.02, r3.y);
  vec2 lo = vec2(-127., -23.), hi = vec2(-66., 31.); float tf = 9. / -ry; vec2 tw = (mix(lo, hi, step(0., rl)) - o) / (rl + sign(rl) * 1e-5); float t = min(tf, min(tw.x, tw.y)); vec3 h = vec3(o + rl * t, ry * t); float px = gpw * (1. + t);
  if (t >= tf - 1e-4) { // płyta fundamentowa z siatką zbrojenia i słupami
    col = vec3(0.40, 0.39, 0.37) * (0.82 + 0.3 * nFbm(h.xy * 0.22)); vec2 g = abs(fract(h.xy / 7.8) - 0.5) * 7.8; col = mix(col, vec3(0.20, 0.12, 0.08), (1. - smoothstep(0.55, 0.65 + px, max(3.9 - g.x, 3.9 - g.y))) * 0.8);
    float wall = min(abs(h.x + 95.), abs(h.y - 6.)); col = mix(col, vec3(0.56, 0.55, 0.52), 1. - smoothstep(0.3, 0.42 + px, wall)); col = mix(col, vec3(0.42, 0.33, 0.2), step(0.62, nFbm(h.xy * 0.12 + 7.)) * 0.7); col *= 0.62;
  } else { // ściany szczelinowe, oczep i poziome rozpory
    float s = tw.x < tw.y ? h.y : h.x, q = abs(fract(s / 5.2) - 0.5) * 5.2; col = vec3(0.47, 0.45, 0.41) * (0.75 + 0.35 * nFbm(vec2(s * 0.5, h.z * 0.8))); col *= 1. - 0.4 * (1. - smoothstep(0.04, 0.08 + px, 2.6 - q));
    col = mix(col, vec3(0.32, 0.12, 0.08), 1. - smoothstep(0.22, 0.28 + px, abs(h.z + 3.2))); col = mix(col, vec3(0.62, 0.61, 0.58), step(-0.9, h.z)); col *= (tw.x < tw.y ? 0.55 : 0.75) * mix(0.6, 1., smoothstep(-9., 0., h.z));
  }`;

const flatMesh = (polys, material, order) => {
  const mb = new MeshBuilder(), white = new THREE.Color(1, 1, 1);
  for (const rings of polys) polygon(mb, earcut, rings, 0, white, []);
  const m = new THREE.Mesh(mb.build(), material); m.renderOrder = order; m.receiveShadow = true;
  return m;
};

export function placCentralny({ propMaterial, lampMaterial, worldUniforms }) {
  const out = [], G = new Carver(), L = new Carver();
  // --- nawierzchnie: nad ścieżkami z OSM, pod drogą rowerową i wodą ---
  out.push(flatMesh(PAVING.map((p) => p.map(ring)), groundMaterial('posadzka', PAVE, worldUniforms), -46.5));
  out.push(flatMesh(SLABS.map((r) => [ring(r)]), groundMaterial('plyty', `${GREEN_SLABS('0.022')} col *= 1.2;`, worldUniforms), -46.4));
  const fr = ring(FOUNTAIN), [fx0, fz0, fx1, fz1] = bounds(fr), fc = [(fx0 + fx1) / 2, (fz0 + fz1) / 2];
  const water = groundMaterial('woda', WATER, worldUniforms), wc = water.onBeforeCompile;
  // Cienka warstwa wody pośrodku posadzki, o rozmytym brzegu.
  water.onBeforeCompile = (sh) => { wc(sh); sh.fragmentShader = sh.fragmentShader.replace('void main() {', `float film(vec2 p){ vec2 q = mat2(0.342, -0.9397, 0.9397, 0.342) * (p - vec2(${fc.map(F)})); float e = length(max(abs(q) - vec2(3.2, 8.6), 0.)) - 1.9 + (nFbm(p * 0.35) - 0.5) * 1.6; return 1. - smoothstep(-0.15, 0.25, e); }\nvoid main() {`); };
  out.push(flatMesh([[fr]], water, -40.5));
  // --- budowa TR: ziemia, wykop, parkan, żurawie ---
  out.push(flatMesh([[SITE]], groundMaterial('ziemia', EARTH, worldUniforms), -46.3));
  const T = new Carver({ ...TRIBUNE, x: 151, z: -48 });
  out.push(flatMesh([[[[-127, -23], [-66, -23], [-66, 31], [-127, 31]].map(([u, v]) => T.world(u, v))]], groundMaterial('wykop', PIT, worldUniforms), -46.2));
  const HUE = [0x2a1f4d, 0x3b2a72, 0x1f3f7a, 0x2c1f45, 0x1c7f86, 0x4b2f86, 0xc4542e, 0x232040, 0x2f58a0, 0x8a2f6b];
  let seed = 41; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  SITE.forEach((a, i) => { // parkan z pełnych paneli w ciemnych fioletach i granatach, bez napisów
    const b = SITE[(i + 1) % SITE.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.5)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = [d[1], -d[0]];
    for (let k = 0; k < n; k++) {
      const P = (t, y, o) => [a[0] + d[0] * l * t + N[0] * o, y, a[1] + d[1] * l * t + N[1] * o], t0 = k / n, t1 = (k + 1) / n, base = HUE[Math.floor(rand() * 5)], c2 = HUE[Math.floor(rand() * HUE.length)], c3 = HUE[Math.floor(rand() * HUE.length)], m = t0 + (t1 - t0) * (0.25 + 0.5 * rand()), h = 0.6 + rand() * 1.1;
      for (const s of [1, -1]) {
        const o = [N[0] * s, 0, N[1] * s], e = s * 0.07;
        G.face([P(t0, 0.06, e), P(t1, 0.06, e), P(t1, 2.3, e), P(t0, 2.3, e)], s > 0 ? base : 0x8d9094, o);
        if (s > 0 && k % 3) { G.face([P(t0, 0.06, 0.085), P(m, 0.06, 0.085), P(t0, h, 0.085)], c2, o); G.face([P(t1, 2.3, 0.085), P(m, 2.3, 0.085), P(t1, 2.3 - h, 0.085)], c3, o); }
      }
      G.face([P(t0, 2.3, 0.08), P(t1, 2.3, 0.08), P(t1, 2.3, -0.08), P(t0, 2.3, -0.08)], 0xb9bcc0, [0, 1, 0]);
      G.box(...((p) => [p[0] - 0.05, p[0] + 0.05, p[2] - 0.05, p[2] + 0.05])(P(t0, 0, -0.12)), 0, 2.2, 0x777b80);
    }
  });
  for (const cr of CRANES) {
    const c = new Carver({ x: cr.x, z: cr.z, angle: cr.yaw }), R = 0xc3202a, w = 0.95, S = 2.3, n = Math.round(cr.h / S), top = 1.4 + n * S; c.mb = G.mb;
    const cor = [[-w, -w], [w, -w], [w, w], [-w, w]];
    cor.forEach(([u, v]) => c.bar([u, 1.3, v], [u, top, v], 0.2, R));
    for (let i = 0; i <= n; i++) cor.forEach((p, k) => { const q = cor[(k + 1) % 4], y = 1.4 + i * S; c.bar([p[0], y, p[1]], [q[0], y, q[1]], 0.09, R); if (i < n) c.bar(i % 2 ? [p[0], y, p[1]] : [q[0], y, q[1]], i % 2 ? [q[0], y + S, q[1]] : [p[0], y + S, p[1]], 0.09, R); });
    c.box(-1.4, 1.4, -1.4, 1.4, top, top + 0.7, 0x9a1a22); c.box(1.1, 2.9, 0.8, 2.3, top - 0.4, top + 1.9, 0xd8dadb); c.box(1.6, 2.95, 0.75, 2.35, top + 0.5, top + 1.6, 0x2b3238);
    const y0 = top + 1, jn = Math.round(cr.jib / 2); // wysięgnik o przekroju trójkątnym
    for (const v of [-0.7, 0.7]) c.bar([-13, y0, v], [cr.jib, y0, v], 0.15, R); c.bar([1, y0 + 1.3, 0], [cr.jib, y0 + 1.3, 0], 0.14, R);
    for (let i = 0; i < jn; i++) { const u = 1 + i * 2; for (const v of [-0.7, 0.7]) { c.bar([u, y0, v], [u + 1, y0 + 1.3, 0], 0.07, R); c.bar([u + 1, y0 + 1.3, 0], [u + 2, y0, v], 0.07, R); } c.bar([u, y0, -0.7], [u, y0, 0.7], 0.07, R); }
    for (const v of [-0.6, 0.6]) c.bar([0, top + 0.7, v], [0, top + 8, 0], 0.16, R);
    for (const v of [-0.35, 0.35]) { c.bar([0, top + 8, v * 0.3], [cr.jib * 0.62, y0 + 1.3, v * 0.3], 0.05, 0x55585c); c.bar([0, top + 8, v], [-11.5, y0, v], 0.05, 0x55585c); }
    c.box(-13, -10, -0.65, 0.65, y0 - 1.9, y0 + 0.5, 0xa8a69f); c.box(-9.6, -7.6, -0.7, 0.7, y0, y0 + 1.1, 0x6d7175);
    const hk = cr.jib * 0.55; c.box(hk - 0.6, hk + 0.6, -0.5, 0.5, y0 - 0.4, y0 - 0.1, 0x55585c); for (const v of [-0.15, 0.15]) c.bar([hk, y0 - 0.3, v], [hk, 13, v], 0.035, 0x3a3d40); c.box(hk - 0.25, hk + 0.25, -0.2, 0.2, 12.2, 13, 0xd7b021);
    c.box(-0.12 + w, 0.12 + w, -w, w, 12, 13.4, 0xe8e8e4); // tablica z numerem, bez cyfry
  }
  // Sprzęt i materiały wokół wykopu.
  for (const [u, v, a, b, h, c] of [[-60, 22, 5, 2, 1.1, 0x7a5a3a], [-58, 32, 3.5, 1.4, 0.8, 0x8b3d2a], [-133, -8, 6, 2.2, 1.3, 0x8d8a83], [-134, 0, 5, 1.6, 0.9, 0x7a5a3a], [-59, 0, 4, 2.4, 1.2, 0xa8a69f], [-138, 20, 6, 2.4, 2.6, 0x3f6f9a]]) { const M = T.world(u, v), q = new Carver({ x: M[0], z: M[1], angle: 70 }); q.mb = G.mb; q.box(-a / 2, a / 2, -b / 2, b / 2, 0, h, c); }
  { // koparka
    const M = T.world(-61, 10), q = new Carver({ x: M[0], z: M[1], angle: 118 }); q.mb = G.mb; const Yl = 0xd9a11c, Dk = 0x2a2c2e;
    for (const v of [-1.1, 1.1]) q.box(-1.9, 1.9, v - 0.3, v + 0.3, 0, 0.85, Dk); q.box(-1.9, 1.3, -1.25, 1.25, 1, 2.1, Yl); q.box(0, 1.35, -1.2, -0.2, 2.1, 3, 0x33393d);
    q.bar([1.1, 1.9, 0.3], [4, 4.6, 0.3], 0.5, Yl); q.bar([4, 4.6, 0.3], [6, 1.9, 0.3], 0.38, Yl); q.box(5.5, 6.6, -0.3, 0.9, 0.9, 1.9, Dk);
  }

  // --- kandelabry (pięć kloszy) i wysokie maszty z czterema oprawami ---
  const HOT = [3, 2.9, 2.6], IRON = [0.09, 0.10, 0.10], GRAPH = [0.13, 0.145, 0.15];
  for (const [x, z] of CANDELABRA) {
    L.lathe(x, z, [[0.5, 1.5], [0.42, 1.75], [0.36, 1.95], [0.33, 3.4], [0.28, 5.1], [0.33, 5.2], [0.3, 5.35], [0.46, 5.75], [0.5, 5.9], [0, 5.9]], 16, 0xb3b0a8);
    L.lathe(x, z, [[0.12, 5.9], [0.2, 6.1], [0.07, 6.35], [0.06, 7.1]], 10, IRON);
    const bulb = (u, v, y) => { L.lathe(u, v, [[0.05, y - 0.12], [0.16, y]], 8, IRON); L.lathe(u, v, [[0.14, y], [0.23, y + 0.2], [0.2, y + 0.5], [0.09, y + 0.72]], 10, HOT); L.lathe(u, v, [[0.12, y + 0.7], [0.05, y + 0.85], [0, y + 0.98]], 8, IRON); };
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.2832 + 0.35, u = Math.cos(a), v = Math.sin(a); L.bar([x + u * 0.1, 6.15, z + v * 0.1], [x + u * 0.5, 6.05, z + v * 0.5], 0.07, IRON); L.bar([x + u * 0.5, 6.05, z + v * 0.5], [x + u * 0.68, 6.4, z + v * 0.68], 0.06, IRON); bulb(x + u * 0.68, z + v * 0.68, 6.5); }
    bulb(x, z, 7.2);
  }
  for (const [x, z] of [[231, -15], [166.5, -35.5], [184.5, -8.4], [134.4, 17.4], [228.6, -44.4], [154.5, -67.3], [217, -74]]) {
    L.lathe(x, z, [[0.16, 0], [0.16, 0.7], [0.1, 0.75], [0.075, 9.6], [0, 9.7]], 10, GRAPH);
    L.lathe(x, z, [[0.1, 6.3], [0.36, 6.33], [0.36, 6.55], [0.1, 6.58]], 12, GRAPH);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.2832 + 0.35, u = x + Math.cos(a) * 0.62, v = z + Math.sin(a) * 0.62; L.bar([x, 9.35, z], [u, 9.5, v], 0.06, GRAPH); L.lathe(u, v, [[0.1, 9.62], [0.17, 9.55], [0.17, 9.3]], 10, GRAPH); L.lathe(u, v, [[0.155, 9.3], [0.15, 9.02], [0, 9.0]], 10, HOT); }
  }

  // --- ławki kręgowe z listew wokół drzew, żwir w środku ---
  for (const [x, z] of RING_BENCHES) {
    const n = 40; for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.2832 + 0.012, a1 = ((i + 1) / n) * 6.2832 - 0.012, P = (r, a, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r], c = [0.40 + rand() * 0.08, 0.20 + rand() * 0.04, 0.10], m = (a0 + a1) / 2, o = [Math.cos(m), 0, Math.sin(m)];
      for (const [r0, r1] of [[1.18, 1.46], [1.49, 1.78]]) G.face([P(r0, a0, 0.47), P(r0, a1, 0.47), P(r1, a1, 0.47), P(r1, a0, 0.47)], c, [0, 1, 0]);
      G.face([P(1.78, a0, 0.42), P(1.78, a1, 0.42), P(1.78, a1, 0.47), P(1.78, a0, 0.47)], c, o); G.face([P(1.18, a0, 0.42), P(1.18, a1, 0.42), P(1.18, a1, 0.47), P(1.18, a0, 0.47)], c, o.map((v) => -v));
      if (i % 4 === 0) G.bar(P(1.2, a0, 0.42), P(1.76, a0, 0.42), 0.05, 0x3a3f42);
    }
  }
  // Drewniane siedziska na donicach trybuny.
  { const q = new Carver(TRIBUNE); q.mb = G.mb; for (const [a, b] of [[-9.6, -4.8], [4.4, 9.4]]) for (let i = 0; i < 3; i++) q.box(a, b, 4.55 + i * 0.14, 4.66 + i * 0.14, 0.95, 1.0, 0x8a5a33); for (const s of [-1, 1]) for (const v of [2.2]) q.box(s * 11.4 - 0.75, s * 11.4 + 0.75, v - 7.5, v + 0.4, 2.3, 2.42, 0xc8c7c1); }

  // --- byliny: rabaty przy muzeum, w pasie przed trybuną i w donicach ---
  const spots = [], put = (x, z, s, y = 0) => spots.push([x, y, z, s]);
  for (const f of BEDS) { const r = ring(f), [x0, z0, x1, z1] = bounds(r); for (let x = x0; x < x1; x += 0.62) for (let z = z0; z < z1; z += 0.62) { const a = x + (rand() - 0.5) * 0.5, b = z + (rand() - 0.5) * 0.5; if (inPolygon(a, b, [r])) put(a, b, 0.75 + rand() * 0.7); } }
  { const q = new Carver(TRIBUNE), W = (u, v, s, y) => put(...q.world(u, v), s, y); for (let u = -10.5; u < 10.6; u += 0.5) if (rand() > 0.25) W(u + rand() * 0.3, -7.75 - rand() * 0.3, 0.8 + rand() * 1.1, 0);
    for (const [a, b] of [[-9.6, -4.8], [4.4, 9.4]]) for (let u = a; u < b; u += 0.5) for (const v of [2.6, 3.2, 3.9]) W(u, v + rand() * 0.3, 0.9 + rand() * 1.3, 0.95); for (let u = -2.7; u < 2; u += 0.45) W(u, -3.8, 1 + rand(), 2.5); }
  const p = [], cl = [], tone = new THREE.Color(); // kępa: osiem dwustronnych źdźbeł i kilka kwiatów
  const tri = (a, b, c, k) => { p.push(...a, ...b, ...c, ...a, ...c, ...b); for (let i = 0; i < 6; i++) cl.push(k.r, k.g, k.b); };
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.10 + 0.24 * ((i * 0.37) % 1), h = 0.34 + 0.26 * ((i * 0.61) % 1), w = 0.075, cx = Math.cos(a), cz = Math.sin(a); tone.setHSL(0.23 + 0.05 * ((i * 0.7) % 1), 0.42, 0.20 + 0.10 * ((i * 0.43) % 1)); tri([cx * 0.05 - cz * w, 0, cz * 0.05 + cx * w], [cx * 0.05 + cz * w, 0, cz * 0.05 - cx * w], [cx * r * 1.7, h, cz * r * 1.7], tone); }
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, x = Math.cos(a) * 0.2, z = Math.sin(a) * 0.2, y = 0.52 + i * 0.05; tone.setRGB(1, 1, 1); tri([x - 0.05, y, z], [x + 0.05, y, z + 0.03], [x, y + 0.11, z + 0.02], tone); tri([x, y, z - 0.05], [x + 0.02, y, z + 0.05], [x, y + 0.1, z], tone); }
  const tuft = new THREE.BufferGeometry(); tuft.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); tuft.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); tuft.computeVertexNormals();
  { const N = tuft.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, N.getX(i) * 0.3, 0.95, N.getZ(i) * 0.3); }
  const beds = new THREE.InstancedMesh(tuft, propMaterial, spots.length), o = new THREE.Object3D(), TINT = [0xffffff, 0xd9c7f2, 0xf3e6b0, 0xe8c4d6, 0xe2f0d0].map((c) => new THREE.Color(c));
  spots.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.y = rand() * 6.28; o.scale.setScalar(s); o.updateMatrix(); beds.setMatrixAt(i, o.matrix); beds.setColorAt(i, TINT[Math.floor(rand() * TINT.length)]); });
  beds.receiveShadow = true; beds.computeBoundingSphere(); out.push(beds);

  out.push(G.mesh(propMaterial), L.mesh(lampMaterial));
  return out;
}
