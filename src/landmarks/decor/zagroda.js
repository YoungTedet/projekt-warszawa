// Skatepark Zagroda: wygląd. Położenie i kształt przeszkód: skate/zagroda.js.
import * as THREE from 'three';
import earcut from 'earcut';
import { NOISE } from '../../world/noise.js';
import { MALE, TEX_GLSL, MALE_GLSL, texUniforms, maleUniforms } from '../../world/textures.js';
import { MeshBuilder, polygon } from '../../world/geometry.js';
import { Carver } from './rzezbiarz.js';
import { mat, matColor } from '../../world/przedmioty.js';
import { Zestaw, klocek, deska, krazek, rura, walec, M, X, Y, Z, minus } from './druk-miasta.js';
import { floodSpots } from '../../world/light.js';
import { withWorks } from '../../world/graffiti.js';
import { FARBY, PRACE } from '../../data/graffiti-atlas.js';
import { toWorld, FRAME, TERRACE, OUTLINE, SLAB, RAMPS, RAIL, PADS, BENCHES, DOMES, PITS, PIT_DEPTH, CANOPY, PERGOLA, MAT, PAVILION, KIOSK, FENCE } from '../../skate/zagroda.js';

const CONCRETE = 0xb3b1aa, EDGE = 0xa6a49d, SLATD = 0x62728f, POST = 0x9aa2ac, CLAD = 0x8f9193, CLADD = 0x474b53;
const F = (v) => v.toFixed(3), board = (c) => { const q = matColor('sklejka', c); q.r -= 256; return q; }; // pionowa listwa: słoje w górę, kod osi jak w przedmioty.js

// Kosz tarasu 0,56 × 0,6 × 1 m: drzwiczki na zawiasach, worek pod daszkiem, popielniczka i naklejki. Przód w +z.
function kosz(G, d) {
  const N = mat('lakier', '#24427f'), K = mat('lakier', '#1b3161'); G.push(klocek(0.5, 0.06, 0.54, 0, 0.03, 0, M.ciemny, 0.01, 1), klocek(0.56, 0.74, 0.6, 0, 0.42, 0, N, 0.03), klocek(0.46, 0.64, 0.014, 0, 0.42, 0.301, N, 0.006, 2), klocek(0.62, 0.055, 0.68, 0, 1.035, 0, K, 0.026), klocek(0.46, 0.2, 0.5, 0, 0.89, 0, M.szpara, 0.02, 1));
  for (const x of [-1, 1]) for (const z of [-1, 1]) G.push(klocek(0.04, 0.24, 0.04, x * 0.25, 0.9, z * 0.27, N, 0.01, 1)); G.push(klocek(0.52, 0.022, 0.56, 0, 0.8, 0, M.czarny, 0.01, 1)); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) G.push(klocek(0.05, 0.05 + (i % 3) * 0.014, 0.012, -0.22 + i * 0.055, 0.775, s * 0.304, M.czarny, 0.005, 1)); // zawinięty worek
  for (const y of [0.2, 0.64]) G.push(rura([[-0.235, y - 0.035, 0.31], [-0.235, y + 0.035, 0.31]], 0.009, M.stal, 0, 8)); G.push(krazek(0.017, 0.008, 0.185, 0.44, 0.308, M.jasna, 'z', 14), deska(0.007, 0.018, 0.002, 0.185, 0.44, 0.3165, M.szpara), klocek(0.17, 0.012, 0.11, 0, 1.066, 0, M.jasna, 0.004, 1), klocek(0.13, 0.004, 0.07, 0, 1.072, 0, M.szpara, 0.001, 1));
  d.add([-0.01, 0.46, 0.3085], X, Y, 0.28, 0.35, 'kosz'); d.add([0.2805, 0.5, 0.02], minus(Z), Y, 0.26, 0.325, 'zagroda'); d.add([-0.2805, 0.56, -0.06], Z, Y, 0.27, 0.186, 'naklejka'); for (const [c, w, l] of [[[0, 0.24, 0.3088], X, 0.46], [[0.2808, 0.26, 0], minus(Z), 0.58], [[-0.2808, 0.26, 0], Z, 0.58]]) d.add(c, w, Y, l, 0.4, 'brud');
}
// Betonowy stolik do szachów z niedokończoną partią i cztery siedziska; wymiary bez zmian.
function stolik(G, d) {
  const B = mat('lany', CONCRETE), J = mat('lany', EDGE); G.push(klocek(0.9, 0.06, 0.9, 0, 0.72, 0, B, 0.014, 2), klocek(0.24, 0.66, 0.24, 0, 0.36, 0, J, 0.03), klocek(0.5, 0.05, 0.5, 0, 0.025, 0, J, 0.012, 1)); d.add([0, 0.7502, 0], X, minus(Z), 0.56, 0.56, 'szachy');
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { G.push(klocek(0.4, 0.09, 0.4, x * 0.85, 0.405, z * 0.85, B, 0.018, 2), klocek(0.3, 0.35, 0.3, x * 0.85, 0.185, z * 0.85, J, 0.02, 2), klocek(0.36, 0.03, 0.36, x * 0.85, 0.015, z * 0.85, J, 0.008, 1)); for (const [c, w] of [[[x * 0.85, 0.14, z * 0.85 + 0.1505], X], [[x * 0.85, 0.14, z * 0.85 - 0.1505], minus(X)]]) d.add(c, w, Y, 0.29, 0.22, 'brud'); }
  const k = (0.56 * 26) / 256, pion = [[0.017, 0], [0.018, 0.004], [0.008, 0.014], [0.007, 0.026], [0.011, 0.028], [0.012, 0.036], [0.007, 0.044], [0, 0.046]], hetman = [[0.02, 0], [0.021, 0.006], [0.01, 0.02], [0.008, 0.05], [0.015, 0.054], [0.017, 0.066], [0.006, 0.07], [0.006, 0.078], [0, 0.08]], BI = mat('plastik', '#d8cfb8'), CZ = mat('plastik', '#1f1c19');
  for (const [f, w, bialy, duzy] of [[4, 3, 1], [3, 2, 1], [5, 1, 1], [6, 1, 1], [7, 1, 1], [4, 4, 0], [2, 5, 0], [5, 6, 0], [6, 6, 0], [7, 5, 0], [6, 0, 1, 1], [3, 0, 1, 1], [6, 7, 0, 1], [1, 3, 0, 1]]) G.push(walec((duzy ? hetman : pion).map(([q, y]) => [q, y + 0.751]), (f - 3.5) * k, (3.5 - w) * k, bialy ? BI : CZ, 10));
}

// Nawierzchnia: deski z modrzewia, gładki beton i okrągłe boiska z białym obrzeżem.
function floorMaterial() {
  const m = new THREE.MeshLambertMaterial({ depthWrite: false }), a = (FRAME.angle * Math.PI) / 180;
  m.customProgramCacheKey = () => 'zagroda-posadzka2';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms, maleUniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gp;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngp = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 gp; ${NOISE} ${TEX_GLSL} ${MALE_GLSL}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = gp - vec2(${F(FRAME.x)}, ${F(FRAME.z)}), p = vec2(q.x * ${F(Math.cos(a))} + q.y * ${F(Math.sin(a))}, -q.x * ${F(Math.sin(a))} + q.y * ${F(Math.cos(a))});
        vec2 px = dFdx(p), py = dFdy(p); float w = max(length(px), length(py)); vec3 col;
        #define FADE(k) (1. - smoothstep(0.25, 0.9, w * (k)))
        // deski w poprzek placu: szerokość 14,5 cm, długość 4 m, ciemne szpary
        float row = floor(p.x / 0.145), len = p.y / 4. + nHash(vec2(row, 3.)) * 4.; float tone = nHash(vec2(row, floor(len)));
        float gx = abs(fract(p.x / 0.145) - 0.5) * 0.145, gy = abs(fract(len) - 0.5) * 4., gap = max(smoothstep(0.0685 - w, 0.0685 + w * 0.4, gx), smoothstep(1.994 - w, 1.994 + w, gy));
        float worn = smoothstep(0.35, 0.75, nFbm(p * vec2(0.22, 0.3) + 3.) + (tone - 0.5) * 0.35 * FADE(5.)); col = mix(vec3(0.215, 0.235, 0.275), mix(vec3(0.262, 0.248, 0.23), vec3(0.20, 0.19, 0.18), tone * FADE(5.)), worn) * (0.80 + 0.40 * mix(0.5, tone, FADE(5.))) * (0.93 + 0.14 * nVal(vec2(p.x * 40., p.y * 2.5)) * FADE(40.)); col = mix(col, vec3(0.05), gap * 0.7 * FADE(6.)); col *= 1. - 0.07 * (1. - FADE(6.));
        int skin = ${MALE.drewno}; vec2 at = p + vec2(tone * 7.3, nHash(vec2(floor(len), row)) * 5.1), force = vec2(1.2, 0.45); // każda deska to inny kawałek drewna
        vec3 conc = vec3(0.47, 0.465, 0.44) * (0.86 + 0.24 * nFbm(p * 0.35)) * (0.96 + 0.08 * nVal(p * 14.) * FADE(14.));
        conc *= 1. - 0.10 * smoothstep(0.55, 0.8, nFbm(p * vec2(0.25, 1.6) + 7.)); // ślady kółek
        vec2 j = abs(fract(p / vec2(4.6, 3.35) + vec2(0.46, 0.45)) - 0.5) * vec2(4.6, 3.35); float jw = w * 0.7;
        conc *= 1. - 0.45 * FADE(3.) * max(smoothstep(2.294 - jw, 2.294 + jw, j.x), smoothstep(1.669 - jw, 1.669 + jw, j.y));
        vec2 c0 = vec2(${F((SLAB.u0 + SLAB.u1) / 2)}, ${F((SLAB.v0 + SLAB.v1) / 2)}), hs = vec2(${F((SLAB.u1 - SLAB.u0) / 2)}, ${F((SLAB.v1 - SLAB.v0) / 2)}); vec2 e = abs(p - c0) - hs; float s = max(e.x, e.y);
        #define SKIN(k, d, f) if (d < 0.) { skin = k; at = p; force = f; }
        SKIN(${MALE['beton-gladki']}, s, vec2(1.1, 0.45))
        col = mix(col, conc, 1. - smoothstep(-w, w, s)); col = mix(col, vec3(0.6, 0.59, 0.56), (1. - smoothstep(0.05 - w, 0.05 + w, abs(s))) * 0.8);
        #define LINE(d) col = mix(col, vec3(0.66, 0.66, 0.64), (1. - smoothstep(0.035 - w * 0.5, 0.035 + w, abs(d))) * (0.35 + 0.65 * FADE(4.)));
        vec3 mat = vec3(0.30, 0.31, 0.30) * (0.88 + 0.24 * nVal(p * 45.) * FADE(45.)) * (0.86 + 0.28 * nFbm(p * 0.8));
        { vec2 q2 = abs(p - vec2(${F((MAT.u0 + MAT.u1) / 2)}, ${F((MAT.v0 + MAT.v1) / 2)})) - vec2(${F((MAT.u1 - MAT.u0) / 2)}, ${F((MAT.v1 - MAT.v0) / 2)}); float d = max(q2.x, q2.y); col = mix(col, mat, 1. - smoothstep(-w, w, d)); LINE(d) SKIN(${MALE.guma}, d, vec2(0.8, 0.4)) }
        ${DOMES.map(([u, v, , R]) => `{ float d = length(p - vec2(${F(u)}, ${F(v)})) - ${F(R)}; col = mix(col, mat * 1.25, 1. - smoothstep(-w, w, d)); LINE(d) SKIN(${MALE.guma}, d, vec2(0.8, 0.4)) }`).join('\n')}
        ${PITS.map(([u, v, r]) => `{ float d = length(p - vec2(${F(u)}, ${F(v)})) - ${F(r + 0.03)}; LINE(d) }`).join('\n')}
        { vec2 t0 = abs(p - vec2(${F((TERRACE.u0 + TERRACE.u1) / 2)}, ${F((TERRACE.v0 + TERRACE.v1) / 2)})) - vec2(${F((TERRACE.u1 - TERRACE.u0) / 2)}, ${F((TERRACE.v1 - TERRACE.v0) / 2)}); float d = max(t0.x, t0.y); col = mix(col, vec3(0.56, 0.57, 0.58), smoothstep(-0.11 - w, -0.11 + w, d)); SKIN(${MALE['metal-malowany']}, -0.11 - d, vec2(1., 0.2)) }
        vec4 t = maleSkin(skin, at, px, py, skin == ${MALE.drewno}, force.x, force.y); diffuseColor.rgb = col * t.x;
        if (uTex > 1.5) kwBump = vec3(t.y * ${F(Math.cos(a))} - t.z * ${F(Math.sin(a))}, 0., t.y * ${F(Math.sin(a))} + t.z * ${F(Math.cos(a))}); }`);
  };
  return m;
}

// Osiem pasów graffiti 2048×256 na rampy, niecki i ławki: podkład z plam farby, na nim bąble, a między nimi tagi z atlasu graffiti (world/graffiti.js).
const ROWS = 8;
function graffiti() {
  const W = 2048, H = 256 * ROWS, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  withWorks((mury, podpisy) => {
    const kind = (k) => Object.keys(PRACE).filter((n) => PRACE[n][0] === k).map(Number), big = kind('babel'), tags = kind('tag'), INK = ['#d9d4c8', '#c7d3d8', '#e3c9cf', '#cfd8c4', '#d8c9e0'];
    const put = (nr, cx, cy, h, a) => { const [, at, x, y, w, q, , , ink] = PRACE[nr], l = (h * w) / q; g.save(); g.translate(cx, cy); g.rotate(a); g.drawImage(at ? inked(ink, x, y, w, q) : mury, at ? 0 : x, at ? 0 : y, w, q, -l / 2, -h / 2, l, h); g.restore(); };
    // Podpis z atlasu krycia: jasność zamieniona na przezroczystość farby.
    const inked = (ink, x, y, w, q) => { const c = document.createElement('canvas'); c.width = w; c.height = q; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(podpisy, x, y, w, q, 0, 0, w, q); const d = k.getImageData(0, 0, w, q), [r, v, b] = FARBY[ink]; for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i]; d.data[i] = r; d.data[i + 1] = v; d.data[i + 2] = b; } k.putImageData(d, 0, 0); return c; };
    for (let k = 0; k < ROWS; k++) {
      const y = k * 256; g.save(); g.beginPath(); g.rect(0, y, W, 256); g.clip();
      for (let i = 0; i < 46; i++) { g.globalAlpha = 0.10 + rnd() * 0.28; g.fillStyle = INK[(i + k) % 5]; g.beginPath(); g.ellipse(rnd() * W, y + rnd() * 256, 40 + rnd() * 130, 20 + rnd() * 60, rnd() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 16; i++) { g.globalAlpha = 0.45 + rnd() * 0.4; put(tags[Math.floor(rnd() * tags.length)], rnd() * W, y + 40 + rnd() * 176, 44 + rnd() * 62, (rnd() - 0.5) * 0.5); } // starsze podpisy pod spodem
      g.globalAlpha = 0.96; for (let i = 0; i < 4; i++) { const nr = big[(k * 4 + i * 5 + (k >> 1)) % big.length], [, , , , w, q] = PRACE[nr]; put(nr, 256 + i * 512 + (rnd() - 0.5) * 24, y + 128 + (rnd() - 0.5) * 14, Math.min(226, (476 * q) / w), (rnd() - 0.5) * 0.08); }
      for (let i = 0; i < 5; i++) { g.globalAlpha = 0.9; put(tags[Math.floor(rnd() * tags.length)], 512 * (i % 4) + rnd() * 60, y + 50 + rnd() * 160, 50 + rnd() * 40, (rnd() - 0.5) * 0.6); }
      g.restore();
    }
    t.needsUpdate = true;
  });
  return t;
}

export function zagroda({ propMaterial, lampMaterial }) {
  const c = new Carver(FRAME), out = [], T = TERRACE, TAU = Math.PI * 2;
  { const mb = new MeshBuilder(); polygon(mb, earcut, [OUTLINE], 0, new THREE.Color(1, 1, 1)); const m = new THREE.Mesh(mb.build(), floorMaterial()); m.renderOrder = -2; m.receiveShadow = true; out.push(m); }
  // Ziemia nie zapisuje głębi, więc taras dostaje niewidoczną maskę z otworami: dzięki niej niecki widać tylko przez otwory.
  { const mb = new MeshBuilder(), hole = ([u, v, r]) => Array.from({ length: 48 }, (_, i) => c.world(u + Math.cos((-i / 48) * TAU) * r, v + Math.sin((-i / 48) * TAU) * r));
    polygon(mb, earcut, [OUTLINE, ...PITS.map(hole)], -0.006, new THREE.Color(1, 1, 1)); const m = new THREE.Mesh(mb.build(), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.renderOrder = -1; out.push(m); }

  // Rampy z litego betonu i stalowa rurka na krawędzi quartera.
  c.as = 'lany';
  for (const r of RAMPS) {
    const y = r.profile;
    for (let i = 1; i < r.cuts.length; i++) {
      const a = r.cuts[i - 1], b = r.cuts[i];
      c.face([[a, y(a), r.v0], [b, y(b), r.v0], [b, y(b), r.v1], [a, y(a), r.v1]], 0xb7b5ae, [-r.back * 0.5, 1, 0]);
      for (const [v, s] of [[r.v0, -1], [r.v1, 1]]) c.face([[a, 0, v], [b, 0, v], [b, y(b), v], [a, y(a), v]].filter((p, k) => k < 2 || p[1] > 0.001), EDGE, [0, 0, s]);
    }
    const e = r.back > 0 ? r.u1 : r.u0; c.face([[e, 0, r.v0], [e, 0, r.v1], [e, r.top, r.v1], [e, r.top, r.v0]], EDGE, [r.back, 0, 0]);
    if (r.coping) c.bar([r.lip, r.top + 0.005, r.v0], [r.lip, r.top + 0.005, r.v1], 0.05, matColor('stal', 0xb9bec2));
  }
  c.as = 'stal'; { const R = RAIL; c.box(R.u - 0.05, R.u + 0.05, R.v0, R.v1, R.y1 - 0.1, R.y1, 0xa9adb0, { bottom: true }); for (const v of [R.v0 + 0.05, R.v1 - 0.05]) c.box(R.u - 0.05, R.u + 0.05, v - 0.05, v + 0.05, R.y0, R.y1 - 0.1, 0xa9adb0); }
  c.as = 'lany'; for (const [u0, u1, v0, v1, h] of PADS) { c.box(u0 + 0.06, u1 - 0.06, v0 + 0.06, v1 - 0.06, 0, h - 0.13, 0x5f5d58); c.box(u0, u1, v0, v1, h - 0.14, h, CONCRETE, { bottom: true }); }
  // Siedziska z belek z cieniem przy ziemi.
  c.as = 'sklejka'; for (const [u0, u1, v0, v1, h] of BENCHES) {
    c.box(u0 + 0.1, u1 - 0.1, v0 + 0.1, v1 - 0.1, 0, 0.08, 0x26282c);
    const long = u1 - u0 > v1 - v0, lo = long ? v0 : u0, hi = long ? v1 : u1, ym = 0.07 + (h - 0.07) / 2;
    for (const [a, b] of [[0.07, ym - 0.008], [ym + 0.008, h]]) for (let i = 0; i < 3; i++) { const p = lo + ((hi - lo) * i) / 3 + 0.005, q = lo + ((hi - lo) * (i + 1)) / 3 - 0.005; c.box(long ? u0 : p, long ? u1 : q, long ? p : v0, long ? q : v1, a, b, [0x74829a, 0x6d7a90, 0x7a87a0][i], { bottom: true }); }
  }
  c.as = 'guma'; for (const [u, v, r] of DOMES) c.lathe(u, v, Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * Math.PI / 2; return [Math.max(0.001, Math.cos(t) * r), Math.sin(t) * r * 0.74]; }), 36, 0xcbc6b8);

  // Niecki: dno, ścianka i ciemne kraty bramek od wschodu i zachodu.
  const hole = new Carver({ ...FRAME, as: 'lany' });
  for (const [u, v, r] of PITS) {
    const P = (i, y) => [u + Math.cos((i / 48) * TAU) * r, y, v + Math.sin((i / 48) * TAU) * r];
    hole.face(Array.from({ length: 48 }, (_, i) => P(i, -PIT_DEPTH)), 0x9c9f99, [0, 1, 0]);
    for (let i = 0; i < 48; i++) hole.face([P(i, -PIT_DEPTH), P(i + 1, -PIT_DEPTH), P(i + 1, 0), P(i, 0)], 0xa9a79f, [-Math.cos((i / 48) * TAU), 0, -Math.sin((i / 48) * TAU)]);
    for (const s of [-1, 1]) { const a = u + s * (r - 0.05); hole.box(a - 0.02, a + 0.02, v - 0.5, v + 0.5, -PIT_DEPTH + 0.04, -0.07, 0x17191c); for (let k = -4; k <= 4; k++) hole.box(a - s * 0.03 - 0.008, a - s * 0.03 + 0.008, v + k * 0.11 - 0.008, v + k * 0.11 + 0.008, -PIT_DEPTH + 0.04, -0.07, matColor('ocynk', 0x4c5055)); }
  }
  out.push(hole.mesh(propMaterial, { cast: false }));

  // Ogrodzenie z niebieskich listew i ocynkowana pergola na całej długości.
  c.as = 'sklejka'; { const a = T.u0, b = T.u1, V = FENCE.v, H = FENCE.h, n = Math.floor((b - a) / 0.16), G = PERGOLA;
    c.box(a, b, V - 0.03, V + 0.03, 0.06, H - 0.04, SLATD);
    for (let i = 0; i < n; i++) { const u = a + 0.08 + i * 0.16, col = [0x9aabc6, 0x91a3c0, 0xa3b3cc, 0x96a7c3][(i * 7) % 4]; for (const s of [-1, 1]) c.face([[u - 0.062, 0.06, V + s * 0.07], [u + 0.062, 0.06, V + s * 0.07], [u + 0.062, H - 0.04, V + s * 0.07], [u - 0.062, H - 0.04, V + s * 0.07]], board(col), [0, 0, s]); }
    c.as = 'ocynk'; for (let i = 0; i <= G.bays; i++) { const u = a + 0.1 + ((b - a - 0.2) * i) / G.bays; c.box(u - 0.045, u + 0.045, G.v0 - 0.045, G.v0 + 0.045, 0, G.h, POST); c.box(u - 0.045, u + 0.045, V - 0.12, V - 0.03, 0, G.h, POST); c.box(u - 0.045, u + 0.045, G.v0, V - 0.03, G.h - 0.09, G.h, POST, { bottom: true }); }
    for (const v of [G.v0, V - 0.075]) c.box(a, b, v - 0.045, v + 0.045, G.h, G.h + 0.09, POST, { bottom: true });
    c.as = 'sklejka'; c.box(a, b, V - 0.1, V - 0.04, 1.28, 1.33, 0x6b7892);
    // Tor sprawnościowy: półki na różnych wysokościach i lina.
    for (let i = 0; i < 9; i++) { const u = 8.9 + i * 0.86, y = [0.35, 0.6, 0.42, 0.85, 0.55, 0.3, 0.72, 0.48, 0.66][i]; c.box(u, u + 0.52, V - 0.48, V - 0.07, y, y + 0.07, 0x7f8eab, { bottom: true }); }
    for (let i = 0; i < 40; i++) { const q = (k) => { const u = 7.4 + k * 0.25, m = (u - 7.4) % 2.5 / 2.5; return [u, 1.55 - 0.55 * m * (1 - m), V - 0.16]; }; c.bar(q(i), q(i + 1), 0.03, matColor('plotno', 0xc9ccd2)); } }
  // Girlanda żarówek pod przednią belką pergoli i oprawy pod zadaszeniem. Wymyślone: na tarasie nie ma latarni, a bez nich nocą nie widać przeszkód. Światło na deski liczy z nich LightMaps (light.js).
  const lm = new Carver(FRAME), GLOW = [3, 2.8, 2.3];
  c.as = 'plastik'; { const G = PERGOLA, a = T.u0 + 0.1, step = (T.u1 - T.u0 - 0.2) / G.bays, sag = (m) => G.h - 0.03 - 0.6 * m * (1 - m);
    for (let i = 0; i < G.bays; i++) for (let k = 0; k < 4; k++) { const u = a + (i + k / 4) * step, w = u + step / 4, y = sag(k / 4), z = G.v0 - 0.07; c.bar([u, y, z], [w, sag((k + 1) / 4), z], 0.012, 0x26282b);
      const q = u + step / 8, h = sag((k + 0.5) / 4); c.box(q - 0.014, q + 0.014, z - 0.014, z + 0.014, h - 0.05, h, 0x26282b); lm.lathe(q, z, [[0.012, h - 0.12], [0.034, h - 0.1], [0.036, h - 0.075], [0.016, h - 0.05]], 6, GLOW); }
    for (const [x, z] of [[1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8]]) lm.box(CANOPY.u + x - 0.16, CANOPY.u + x + 0.16, CANOPY.v + z - 0.16, CANOPY.v + z + 0.16, CANOPY.h - 0.06, CANOPY.h - 0.03, GLOW, { bottom: true }); }
  // Reflektory na wysięgnikach z istniejących słupków pergoli, skierowane na taras: bez nowych słupów na drodze deski.
  c.as = 'lakier'; { const G = PERGOLA, step = (T.u1 - T.u0 - 0.2) / G.bays, first = !floodSpots.length;
    for (const i of [2, 6, 10, 14, 18]) { const u = T.u0 + 0.1 + i * step, z = G.v0, h = G.h + 1.15; c.box(u - 0.03, u + 0.03, z - 0.03, z + 0.03, G.h, h, matColor('ocynk', POST)); c.box(u - 0.2, u + 0.2, z - 0.16, z + 0.04, h, h + 0.24, 0x26282b, { bottom: true, top: 0x26282b });
      c.face([[u - 0.17, h + 0.03, z - 0.165], [u + 0.17, h + 0.03, z - 0.165], [u + 0.17, h + 0.21, z - 0.165], [u - 0.17, h + 0.21, z - 0.165]], 0x26282b, [0, 0, -1]); lm.face([[u - 0.16, h + 0.04, z - 0.17], [u + 0.16, h + 0.04, z - 0.17], [u + 0.16, h + 0.2, z - 0.17], [u - 0.16, h + 0.2, z - 0.17]], GLOW, [0, 0, -1]);
      if (first) { const [x, w] = toWorld(u, z - 1.2); floodSpots.push(x, h + 0.6, w, 27, 150); } } }
  const meble = new Zestaw();
  // Okrągłe zadaszenie: ciemny dach, jasny otok, lustrzany spód; pod nim stolik do szachów i kosze.
  { const P = CANOPY, ring = (r, y) => Array.from({ length: 48 }, (_, i) => [P.u + Math.cos((i / 48) * TAU) * r, y, P.v + Math.sin((i / 48) * TAU) * r]), a = ring(P.r, P.h), b = ring(P.r, P.h + 0.3);
    c.face(b, 0x35353a, [0, 1, 0]); c.face(a, 0xa7adb4, [0, -1, 0]); for (let i = 0; i < 48; i++) { const j = (i + 1) % 48; c.face([a[i], a[j], b[j], b[i]], 0xb4b6b8, [a[i][0] - P.u, 0, a[i][2] - P.v]); }
    for (let i = 0; i < P.posts; i++) { const t = (i / P.posts) * TAU + 0.4, u = P.u + Math.cos(t) * (P.r - 0.75), v = P.v + Math.sin(t) * (P.r - 0.75); c.bar([u, 0, v], [u, P.h, v], 0.12, matColor('ocynk', POST)); }
    for (let i = -2; i <= 2; i++) { const l = Math.sqrt(P.r ** 2 - (i * 1.2) ** 2) - 0.1; c.box(P.u + i * 1.2 - 0.02, P.u + i * 1.2 + 0.02, P.v - l, P.v + l, P.h - 0.03, P.h, 0x3a3d42, { bottom: true }); c.box(P.u - l, P.u + l, P.v + i * 1.2 - 0.02, P.v + i * 1.2 + 0.02, P.h - 0.03, P.h, 0x3a3d42, { bottom: true }); }
    meble.dodaj(...toWorld(P.u, P.v), FRAME.angle, stolik); for (const u of [-7.2, 22.6]) meble.dodaj(...toWorld(u, 7.6), FRAME.angle + 180, kosz); }

  // Pawilon: dwie bryły z blachy na rąbek. Niższa, jasna od strony tarasu ma skośny dach i wychylony narożnik, wyższa ciemna rośnie ku południu.
  { const sheet = (P, col, o, n) => { // P: dół-lewy, dół-prawy, góra-prawa, góra-lewa; n arkuszy z cieniem na rąbku
      const L = (a, b, k) => a.map((q, i) => q + (b[i] - q) * k), base = new THREE.Color(col); c.face(P, base.clone().multiplyScalar(0.62), o); const l = Math.hypot(...o), f = o.map((q) => (q / l) * 0.025);
      for (let i = 0; i < n; i++) { const a = (i + 0.04) / n, b = (i + 0.96) / n; c.face([L(P[0], P[1], a), L(P[0], P[1], b), L(P[3], P[2], b), L(P[3], P[2], a)].map((q) => q.map((w, k) => w + f[k])), base.clone().multiplyScalar(0.95 + ((i * 5) % 4) * 0.028), o); } };
    const [m0, m1, n0, n1] = PAVILION.main, hN = 2.8, hS = 6.2, D = CLADD;
    sheet([[m0, 0, n0], [m0, 0, n1], [m0, hS, n1], [m0, hN, n0]], D, [-1, 0, 0], 38); sheet([[m1, 0, n0], [m1, 0, n1], [m1, hS, n1], [m1, hN, n0]], D, [1, 0, 0], 38);
    sheet([[m0, 0, n0], [m1, 0, n0], [m1, hN, n0], [m0, hN, n0]], D, [0, 0, -1], 17); sheet([[m0, 0, n1], [m1, 0, n1], [m1, hS, n1], [m0, hS, n1]], D, [0, 0, 1], 17); sheet([[m0, hN, n0], [m1, hN, n0], [m1, hS, n1], [m0, hS, n1]], 0x6e7177, [0, 1, -0.2], 17);
    const [f0, f1, g0, g1] = PAVILION.front, zN = 4.7, zS = 2.6, lean = 0.75, E = CLAD;
    // Ściana frontowa jest złamana po przekątnej: dolny trójkąt stoi pionowo, górny wychyla się nad taras.
    const seg = (k0, k1, n, up) => { for (let i = 0; i < n; i++) { const a = k0 + ((k1 - k0) * (i + 0.04)) / n, b = k0 + ((k1 - k0) * (i + 0.96)) / n, v = (k) => g0 + (g1 - g0) * k, top = (k) => zN + (zS - zN) * k, mid = (k) => (zN - 0.35) * (1 - k); const col = new THREE.Color(E).multiplyScalar((up ? 1.04 : 0.9) * (0.97 + (i % 3) * 0.02));
      if (up) c.face([[f0, mid(a), v(a)], [f0, mid(b), v(b)], [f0 - lean * b, top(b), v(b)], [f0 - lean * a, top(a), v(a)]], col, [-1, 0.1, 0]); else c.face([[f0, 0, v(a)], [f0, 0, v(b)], [f0, mid(b), v(b)], [f0, mid(a), v(a)]], col, [-1, 0, 0]); } };
    seg(0, 1, 26, true); seg(0, 1, 26, false);
    sheet([[f0, 0, g0], [f1, 0, g0], [f1, zN, g0], [f0, zN, g0]], E, [0, 0, -1], 12); sheet([[f0, 0, g1], [f1, 0, g1], [f1, zS, g1], [f0 - lean, zS, g1]], E, [0, 0, 1], 12);
    sheet([[f0, zN, g0], [f1, zN, g0], [f1, zS, g1], [f0 - lean, zS, g1]], 0xb5b3ac, [0, 1, 0.1], 12);
    c.face([[f0 - 0.04, 0.02, -3.6], [f0 - 0.04, 0.02, -2.2], [f0 - 0.04, 2.1, -2.2], [f0 - 0.04, 2.6, -3.6]], 0x101114, [-1, 0, 0]);
    for (const v of [2.4, 4.3]) { c.box(m0 - 0.42, m0, v, v + 0.95, 3.4, 4.25, 0xd6d8d9, { bottom: true }); c.face(Array.from({ length: 16 }, (_, i) => [m0 - 0.43, 3.82 + Math.sin((i / 16) * TAU) * 0.33, v + 0.47 + Math.cos((i / 16) * TAU) * 0.33]), 0x3b3e42, [-1, 0, 0]); } }
  c.as = 'lakier'; { const [a, b, q, w, h] = KIOSK; c.box(a, b, q, w, 0, h, 0xe4e3df); c.box(a - 0.05, b + 0.05, q - 0.05, w + 0.05, h, h + 0.12, 0x9b9c9b); }
  out.push(c.mesh(propMaterial)); { const m = lm.mesh(lampMaterial, { cast: false }); m.name = 'żarówki Zagrody'; out.push(m); }

  // Graffiti: płaty dopasowane do powierzchni. at(s, t) = [u, y, v]; s i t od 0 do 1, s w prawo, t w górę; k0–k1 = wycinek pasa tekstury.
  const P = [], N = [], UV = [], I = [], k = new Carver(FRAME);
  const patch = (row, k0, k1, at, ns = 1, nt = 1, alphaTop = 1) => {
    const o = P.length / 3, lo = 1 - (row + 1) / ROWS + 0.004, hi = 1 - row / ROWS - 0.004;
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { const [u, y, v] = at(i / ns, j / nt), [x, z] = k.world(u, v); P.push(x, y, z); N.push(0, 1, 0); UV.push(k0 + (k1 - k0) * (i / ns), lo + (hi - lo) * (j / nt) * alphaTop); }
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = o + j * (ns + 1) + i, b = a + ns + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  };
  const side = (row, k0, k1, u0, v0, u1, v1, y0, y1) => patch(row, k0, k1, (s, t) => [u0 + (u1 - u0) * s, y0 + (y1 - y0) * t, v0 + (v1 - v0) * s]);
  const [Q, B] = RAMPS, e = 0.012;
  patch(0, 0, 0.5, (s, t) => { const u = -10.95 + 1.62 * t; return [u - e, Q.profile(u) + e, Q.v0 + 0.1 + (Q.v1 - Q.v0 - 0.2) * s]; }, 1, 12);
  side(5, 0, 0.75, Q.u1 + e, Q.v1 - 0.2, Q.u1 + e, Q.v0 + 0.2, 0.06, Q.top - 0.03);
  patch(4, 0, 0.5, (s, t) => { const u = B.lip + 0.1 + (B.u1 - B.lip - 0.45) * (1 - t); return [u + e, B.profile(u) + e, B.v1 - 0.25 - (B.v1 - B.v0 - 1.6) * s]; });
  side(1, 0, 0.75, B.u0 - e, B.v0 + 0.3, B.u0 - e, B.v1 - 0.3, 0.05, B.top - 0.04);
  { const w = B.v1 + e; patch(5, 0.1, 0.34, (s, t) => { const u = B.u0 + 0.06 + 1.7 * s; return [u, 0.03 + (Math.max(0.05, B.profile(u) - 0.05) - 0.03) * t, w]; }, 8, 1); }
  PADS.forEach(([u0, u1, v0, v1, h], i) => { side(2 + i, 0, (u1 - u0) / 8, u0, v1 + e, u1, v1 + e, h - 0.14, h); side(6, 0, (u1 - u0) / 8, u1, v0 - e, u0, v0 - e, h - 0.14, h); side(7, 0.2, 0.36, u1 + e, v1, u1 + e, v0, h - 0.14, h); side(3, 0.2, 0.36, u0 - e, v0, u0 - e, v1, h - 0.14, h); });
  BENCHES.slice(0, 2).forEach(([u0, u1, v0, v1, h], i) => { const n = Math.max(1, Math.round((u1 - u0) / 3.4)); for (let q = 0; q < n; q++) { const a = u0 + ((u1 - u0) * q) / n, b = u0 + ((u1 - u0) * (q + 1)) / n; side((q * 3 + 1 + i) % ROWS, 0, 1, a, v1 + e, b, v1 + e, 0.08, h - 0.01); side((q * 3 + 5 + i) % ROWS, 0, 1, b, v0 - e, a, v0 - e, 0.08, h - 0.01); if (q % 2 === 0) patch((q + 4 + i) % ROWS, 0.1, 0.7, (s, t) => [a + (b - a) * (0.1 + 0.6 * s), h + e, v1 - 0.05 - (v1 - v0 - 0.1) * t]); } });
  PITS.forEach(([u, v, r], i) => { for (let q = 0; q < 6; q++) patch((i * 2 + q) % ROWS, 0, 0.75, (s, t) => { const a = Math.PI * (q % 2 ? 0.13 : 1.13) + Math.PI * 0.74 * ((s + (q >> 1)) / 3); return [u + Math.cos(a) * (r - e), -PIT_DEPTH + 0.02 + (PIT_DEPTH - 0.04) * t, v + Math.sin(a) * (r - e)]; }, 10, 1); });
  DOMES.slice(1).forEach(([u, v, r], i) => { for (let q = 0; q < 3; q++) patch([1, 4, 0][(q + i) % 3], q / 3, (q + 1) / 3, (s, t) => { const a = -(q + s) * (TAU / 3), b = 0.03 + t * 1.3, w = 1.012; return [u + Math.cos(a) * Math.cos(b) * r * w, Math.sin(b) * r * 0.74 * w, v + Math.sin(a) * Math.cos(b) * r * w]; }, 12, 8); });
  for (const [row, u, v, w, h] of [[5, -1.3, 0.6, 2.2, 0.8], [4, 0.9, -1.2, 1.5, 0.55], [1, 0.3, 1.8, 1.4, 0.5]]) patch(row, 0.55, 0.98, (s, t) => [CANOPY.u + u + w * (s - 0.5), CANOPY.h + 0.3 + e, CANOPY.v + v - h * (t - 0.5)]);
  for (const [row, a, b] of [[3, 20.5, 25.2], [7, -39.8, -35.6]]) side(row, 0, 0.6, b, FENCE.v + 0.085, a, FENCE.v + 0.085, 0.2, 1.9);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  { const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: graffiti(), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; m.renderOrder = 2; out.push(m); }

  // Napis na ogrodzeniu od strony tarasu, jak na zdjęciach z 2020 roku: biała kropka, białe TARAS i ciemnoniebieskie PSW.
  { const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 256; const q = cv.getContext('2d'); q.font = '700 262px Helvetica, Arial, sans-serif'; q.textBaseline = 'alphabetic'; q.fillStyle = '#eef0f3'; q.beginPath(); q.arc(98, 118, 88, 0, 7); q.fill();
    const w = q.measureText('TARAS').width, w2 = q.measureText('PSW').width, f = (2048 - 520) / (w + w2); q.save(); q.translate(510, 222); q.scale(f, 1); q.fillText('TARAS', 0, 0); q.fillStyle = '#3d5c93'; q.fillText('PSW', w, 0); q.restore();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 1.35), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), [x, z] = k.world(-32.6, FENCE.v - 0.085); m.position.set(x, 1.62, z); m.rotation.y = Math.PI - (FRAME.angle * Math.PI) / 180; m.renderOrder = 2; out.push(m); }
  out.push(...meble.siatki('meble Zagrody', 80)); return out;
}
