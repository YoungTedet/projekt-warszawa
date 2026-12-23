// Skatepark Zagroda: wygląd. Położenie i kształt przeszkód: skate/zagroda.js.
import * as THREE from 'three';
import earcut from 'earcut';
import { NOISE } from '../../world/noise.js';
import { MeshBuilder, polygon } from '../../world/geometry.js';
import { Carver } from './rzezbiarz.js';
import { FRAME, OUTLINE, SLAB, RAMPS, PADS, BENCHES, DOMES, PITS, CANOPY, PAVILION, TABLES, FENCE } from '../../skate/zagroda.js';

const CONCRETE = 0xb3b1aa, EDGE = 0xa6a49d, WOOD = 0x7c8088, SLAT = 0x8496b8, SLATD = 0x54627f, POST = 0x9aa2ac, CLAD = 0x7b7d80, CLADD = 0x5a5c60;
const F = (v) => v.toFixed(3);

// Nawierzchnia: deski z modrzewia, gładki beton i okrągłe boiska z białym obrzeżem.
function floorMaterial() {
  const m = new THREE.MeshLambertMaterial({ depthWrite: false }), a = (FRAME.angle * Math.PI) / 180;
  m.customProgramCacheKey = () => 'zagroda-posadzka';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gp;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngp = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 gp; ${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = gp - vec2(${F(FRAME.x)}, ${F(FRAME.z)}), p = vec2(q.x * ${F(Math.cos(a))} + q.y * ${F(Math.sin(a))}, -q.x * ${F(Math.sin(a))} + q.y * ${F(Math.cos(a))});
        float w = max(length(dFdx(p)), length(dFdy(p))); vec3 col;
        #define FADE(k) (1. - smoothstep(0.25, 0.9, w * (k)))
        // deski w poprzek placu: szerokość 14,5 cm, długość 4 m, ciemne szpary
        float row = floor(p.x / 0.145), len = p.y / 4. + nHash(vec2(row, 3.)) * 4.; float tone = nHash(vec2(row, floor(len)));
        float gx = abs(fract(p.x / 0.145) - 0.5) * 0.145, gy = abs(fract(len) - 0.5) * 4., gap = max(smoothstep(0.0685 - w, 0.0685 + w * 0.4, gx), smoothstep(1.994 - w, 1.994 + w, gy));
        col = vec3(0.262, 0.268, 0.285) * (0.82 + 0.36 * mix(0.5, tone, FADE(5.))) * (0.93 + 0.14 * nVal(vec2(p.x * 40., p.y * 2.5)) * FADE(40.)); col = mix(col, vec3(0.05), gap * 0.7 * FADE(6.)); col *= 1. - 0.07 * (1. - FADE(6.));
        vec3 conc = vec3(0.47, 0.465, 0.44) * (0.86 + 0.24 * nFbm(p * 0.35)) * (0.96 + 0.08 * nVal(p * 14.) * FADE(14.));
        conc *= 1. - 0.10 * smoothstep(0.55, 0.8, nFbm(p * vec2(0.25, 1.6) + 7.)); // ślady kółek
        vec2 j = abs(fract(p / vec2(4.3, 3.53) + vec2(0.21, 0.83)) - 0.5) * vec2(4.3, 3.53); float jw = w * 0.7;
        conc *= 1. - 0.45 * FADE(3.) * max(smoothstep(2.144 - jw, 2.144 + jw, j.x), smoothstep(1.76 - jw, 1.76 + jw, j.y));
        vec2 c0 = vec2(${F((SLAB.u0 + SLAB.u1) / 2)}, ${F((SLAB.v0 + SLAB.v1) / 2)}), hs = vec2(${F((SLAB.u1 - SLAB.u0) / 2)}, ${F((SLAB.v1 - SLAB.v0) / 2)}); vec2 e = abs(p - c0) - hs; float s = max(e.x, e.y);
        col = mix(col, conc, 1. - smoothstep(-w, w, s)); col = mix(col, vec3(0.6, 0.59, 0.56), (1. - smoothstep(0.05 - w, 0.05 + w, abs(s))) * 0.8);
        ${PITS.map(([u, v, r]) => `{ float d = length(p - vec2(${F(u)}, ${F(v)})) - ${F(r)}; col = mix(col, conc * (0.72 + 0.28 * smoothstep(0., -1.1, d)), 1. - smoothstep(-w, w, d)); col = mix(col, vec3(0.72), 1. - smoothstep(0.05 - w, 0.05 + w, abs(d))); }`).join('\n')}
        ${DOMES.map(([u, v, r]) => `{ float d = length(p - vec2(${F(u)}, ${F(v)})) - ${F(r + 0.75)}; col = mix(col, vec3(0.42, 0.375, 0.32) * (0.9 + 0.2 * nVal(p * 30.)), 1. - smoothstep(-w, w, d)); }`).join('\n')}
        diffuseColor.rgb = col; }`);
  };
  return m;
}

// Własne graffiti: grube litery-bąble, strzałki i zacieki, bez cudzych tagów.
function graffiti() {
  const W = 1024, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sets = [['ZAGRODA', '#ff7fb2', '#ffffff', '#2a2140'], ['PKiN', '#7ad3f0', '#103a63', '#ffffff'], ['OLLIE', '#ffd34d', '#1b1b1b', '#e2543a'], ['WWA', '#c9f27b', '#23502f', '#ffffff']];
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  sets.forEach(([word, fill, line, glow], k) => {
    const y = k * 256; g.save(); g.beginPath(); g.rect(0, y, W, 256); g.clip();
    for (let i = 0; i < 16; i++) { g.globalAlpha = 0.35 + rnd() * 0.35; g.fillStyle = [fill, glow, '#d8d4cc'][i % 3]; g.beginPath(); g.ellipse(60 + rnd() * (W - 120), y + 128 + (rnd() - 0.5) * 110, 40 + rnd() * 90, 22 + rnd() * 44, rnd() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 0.95; const n = word.length, step = Math.min(210, 820 / n);
    [...word].forEach((ch, i) => {
      g.save(); g.translate(W / 2 + (i - (n - 1) / 2) * step, y + 128 + (i % 2 ? 9 : -9)); g.rotate((rnd() - 0.5) * 0.28); g.scale(1.12, 1); g.font = `900 ${step > 150 ? 190 : 165}px "Arial Rounded MT Bold", "Arial Black", sans-serif`;
      g.strokeStyle = glow; g.lineWidth = 46; g.strokeText(ch, 0, 0); g.strokeStyle = line; g.lineWidth = 26; g.strokeText(ch, 0, 0); g.fillStyle = fill; g.fillText(ch, 0, 0); g.restore();
    });
    for (let i = 0; i < 9; i++) { g.globalAlpha = 0.6; g.fillStyle = rnd() < 0.5 ? line : fill; g.fillRect(100 + rnd() * 820, y + 170, 4 + rnd() * 4, 20 + rnd() * 60); }
    g.restore();
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function zagroda({ propMaterial }) {
  const c = new Carver(FRAME), out = [];
  { const mb = new MeshBuilder(); polygon(mb, earcut, [OUTLINE], 0, new THREE.Color(1, 1, 1)); const m = new THREE.Mesh(mb.build(), floorMaterial()); m.renderOrder = -2; m.receiveShadow = true; out.push(m); }

  // Rampy: pasy powierzchni, boki i stalowa rurka na krawędzi.
  for (const r of RAMPS) {
    const us = [r.u0, r.flat[0], r.flat[1], r.u1]; for (let i = 1; i < r.steps; i++) us.push(r.flat[1] + ((r.u1 - r.flat[1]) * i) / r.steps);
    const U = [...new Set(us)].sort((a, b) => a - b), y = (u) => Math.max(0, r.profile(u));
    for (let i = 1; i < U.length; i++) {
      const a = U[i - 1], b = U[i], tone = 0xb7b5ae;
      c.face([[a, y(a), r.v0], [b, y(b), r.v0], [b, y(b), r.v1], [a, y(a), r.v1]], tone, [0, 1, 0]);
      for (const [v, s] of [[r.v0, -1], [r.v1, 1]]) c.face([[a, 0, v], [b, 0, v], [b, y(b), v], [a, y(a), v]].filter((p, k, l) => k < 2 || p[1] > 0.001 || l.length < 4), EDGE, [0, 0, s]);
    }
    if (y(r.u0) > 0) c.face([[r.u0, 0, r.v0], [r.u0, 0, r.v1], [r.u0, y(r.u0), r.v1], [r.u0, y(r.u0), r.v0]], EDGE, [-1, 0, 0]);
    for (const u of r.id === 'quarter' ? [r.flat[1]] : r.flat) c.bar([u, r.top + 0.005, r.v0], [u, r.top + 0.005, r.v1], 0.05, 0xb9bec2);
  }
  for (const [u0, u1, v0, v1, h] of PADS) { c.box(u0 + 0.05, u1 - 0.05, v0 + 0.05, v1 - 0.05, 0, h - 0.07, 0x716f69); c.box(u0, u1, v0, v1, h - 0.1, h, CONCRETE, { bottom: true }); }
  // Siedziska z czterech belek z cieniem przy ziemi.
  for (const [u0, u1, v0, v1, h] of BENCHES) {
    c.box(u0 + 0.1, u1 - 0.1, v0 + 0.1, v1 - 0.1, 0, 0.08, 0x26282c);
    const long = u1 - u0 > v1 - v0, vm = (v0 + v1) / 2, um = (u0 + u1) / 2, ym = 0.07 + (h - 0.07) / 2;
    for (const [a, b] of [[0.07, ym - 0.008], [ym + 0.008, h]]) if (long) { c.box(u0, u1, v0, vm - 0.008, a, b, WOOD, { bottom: true }); c.box(u0, u1, vm + 0.008, v1, a, b, 0x737780, { bottom: true }); } else { c.box(u0, um - 0.008, v0, v1, a, b, WOOD, { bottom: true }); c.box(um + 0.008, u1, v0, v1, a, b, 0x737780, { bottom: true }); }
  }
  for (const [u, v, r] of DOMES) c.lathe(u, v, Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI / 2; return [Math.max(0.001, Math.cos(t) * r), Math.sin(t) * r * 0.85]; }), 28, 0xc9c0ab);
  // Bramki w obrzeżach boisk.
  for (const [u, v, r] of PITS) for (const s of [-1, 1]) { const a = u + s * r * 0.96; for (const o of [-0.55, 0.55]) c.bar([a, 0, v + o], [a, 0.5, v + o], 0.05, 0x2e3033); c.bar([a, 0.5, v - 0.55], [a, 0.5, v + 0.55], 0.05, 0x2e3033); }

  // Stoły do ping-ponga.
  for (const [u, v] of TABLES) { c.box(u - 1.37, u + 1.37, v - 0.76, v + 0.76, 0.7, 0.76, 0x5b7f8f, { bottom: true }); for (const s of [-0.85, 0.85]) c.box(u + s - 0.12, u + s + 0.12, v - 0.5, v + 0.5, 0, 0.7, CONCRETE); c.box(u - 0.015, u + 0.015, v - 0.8, v + 0.8, 0.76, 0.9, 0xc4c8ca); }

  // Ogrodzenie z niebieskich listew od strony Pałacu, tablica i słupki.
  for (const [a, b] of FENCE.spans) {
    c.box(a, b, FENCE.v - 0.04, FENCE.v + 0.04, 0.06, FENCE.h - 0.06, SLATD);
    const n = Math.floor((b - a) / 0.19);
    for (let i = 0; i < n; i++) { const u = a + 0.095 + i * 0.19, col = i % 5 === 2 ? 0x7688ac : SLAT; for (const s of [-1, 1]) c.face([[u - 0.07, 0.08, FENCE.v + s * 0.08], [u + 0.07, 0.08, FENCE.v + s * 0.08], [u + 0.07, FENCE.h, FENCE.v + s * 0.08], [u - 0.07, FENCE.h, FENCE.v + s * 0.08]], col, [0, 0, s]); }
    for (let u = a; u <= b + 0.01; u += (b - a) / Math.round((b - a) / 3.1)) c.box(u - 0.04, u + 0.04, FENCE.v - 0.13, FENCE.v + 0.13, 0, FENCE.h + 0.06, POST);
    c.box(a, b, FENCE.v - 0.1, FENCE.v + 0.1, FENCE.h, FENCE.h + 0.05, POST);
  }
  // Okrągłe zadaszenie pergoli.
  { const P = CANOPY, ring = (r, y) => Array.from({ length: 36 }, (_, i) => [P.u + Math.cos((i / 36) * 6.2832) * r, y, P.v + Math.sin((i / 36) * 6.2832) * r]);
    c.face(ring(P.r, P.h + 0.24), 0x6e747c, [0, 1, 0]); c.face(ring(P.r, P.h), 0x9aa0a6, [0, -1, 0]); const a = ring(P.r, P.h), b = ring(P.r, P.h + 0.24);
    for (let i = 0; i < 36; i++) { const j = (i + 1) % 36; c.face([a[i], a[j], b[j], b[i]], 0x7f868e, [a[i][0] - P.u, 0, a[i][2] - P.v]); }
    for (let i = 0; i < P.posts; i++) { const t = (i / P.posts) * 6.2832, u = P.u + Math.cos(t) * (P.r - 0.5), v = P.v + Math.sin(t) * (P.r - 0.5); c.bar([u, 0, v], [u, P.h, v], 0.13, POST); }
    for (let i = -3; i <= 3; i++) { const l = Math.sqrt(P.r ** 2 - (i * 1.25) ** 2) - 0.15; c.box(P.u + i * 1.25 - 0.05, P.u + i * 1.25 + 0.05, P.v - l, P.v + l, P.h - 0.16, P.h, 0x868d95, { bottom: true }); } }
  // Pawilon: skośne ściany z szarej blachy, wysokości narożników różne.
  { const { u0, u1, v0, v1 } = PAVILION, um = 32.6, w = (a, b, y0, y1, vv, col, o) => c.face([[a, 0, vv], [b, 0, vv], [b, y1, vv], [a, y0, vv]], col, o);
    const y = (u, v) => 3.1 + 1.5 * ((v1 - v) / (v1 - v0)) + 0.55 * ((u - u0) / (u1 - u0));
    const wall = (a, b, col, o) => { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42)); for (let i = 0; i < n; i++) { const p = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], [ua, va] = p(i + 0.03), [ub, vb] = p(i + 0.97); c.face([[ua, 0, va], [ub, 0, vb], [ub, y(ub, vb), vb], [ua, y(ua, va), va]], i % 3 ? col : new THREE.Color(col).multiplyScalar(0.94), o); } };
    const inner = 0.04; c.face([[u0 + inner, 0, v0 + inner], [u0 + inner, 0, v1 - inner], [u0 + inner, y(u0, v1) - 0.02, v1 - inner], [u0 + inner, y(u0, v0) - 0.02, v0 + inner]], 0x4a4c50, [-1, 0, 0]);
    wall([u0, v0], [u0, v1], CLAD, [-1, 0, 0]); wall([u1, v0], [u1, v1], CLADD, [1, 0, 0]); wall([u0, v0], [u1, v0], CLAD, [0, 0, -1]); wall([u0, v1], [u1, v1], CLADD, [0, 0, 1]);
    c.face([[u0, y(u0, v0), v0], [u1, y(u1, v0), v0], [u1, y(u1, v1), v1], [u0, y(u0, v1), v1]], 0x66696d, [0, 1, 0]);
    c.face([[u0 - 0.03, 0.02, -3.4], [u0 - 0.03, 0.02, -2.1], [u0 - 0.03, 2.35, -2.1], [u0 - 0.03, 2.75, -3.4]], 0x17191c, [-1, 0, 0]); }
  out.push(c.mesh(propMaterial));

  // Naklejone graffiti.
  const tex = graffiti(), paint = new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), k = new Carver(FRAME);
  const geo = [], put = (row, P, flip = false) => { // P: cztery narożniki [u, y, v] od lewego dolnego, przeciwnie do zegara patrząc z zewnątrz
    const g = new THREE.BufferGeometry(), q = P.map(([u, y, v]) => { const [x, z] = k.world(u, v); return new THREE.Vector3(x, y, z); }), n = new THREE.Vector3().crossVectors(q[1].clone().sub(q[0]), q[3].clone().sub(q[0])).normalize(); q.forEach((p) => p.addScaledVector(n, 0.012));
    const v0 = 1 - (row + 1) / 4 + 0.01, v1 = 1 - row / 4 - 0.01, [a, b] = flip ? [1, 0] : [0, 1];
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((p) => [p.x, p.y, p.z]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.flatMap(() => [n.x, n.y, n.z]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([a, v0, b, v0, b, v1, a, v1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); geo.push(g);
  };
  const [Q, B] = RAMPS;
  put(0, [[Q.u0, 0.1, Q.v0 + 2.6], [Q.u0, 0.1, Q.v0 + 6.9], [Q.u0, 1.1, Q.v0 + 6.9], [Q.u0, 1.1, Q.v0 + 2.6]]);
  put(2, [[B.flat[0] - 0.55, 0.03, B.v1], [B.flat[1] + 0.55, 0.03, B.v1], [B.flat[1] + 0.2, 0.62, B.v1], [B.flat[0] - 0.2, 0.62, B.v1]]);
  put(3, [[B.flat[1] + 0.5, 0.03, B.v0], [B.flat[0] - 0.5, 0.03, B.v0], [B.flat[0] - 0.2, 0.62, B.v0], [B.flat[1] + 0.2, 0.62, B.v0]]);
  { // na pochyłości quartera, od strony jazdy
    const a = Q.flat[1] + 0.25, b = Q.flat[1] + 1.15, y = Q.profile; put(1, [[b, y(b), -2.6], [b, y(b), -5], [a, y(a), -5], [a, y(a), -2.6]]); }
  for (const [i, [u0, u1, , v1, h]] of PADS.entries()) put(i ? 1 : 3, [[u0 + 1.2, 0.02, v1], [u0 + 2.5, 0.02, v1], [u0 + 2.5, h - 0.02, v1], [u0 + 1.2, h - 0.02, v1]]);
  put(2, [[-24, 0.1, BENCHES[0][3]], [-22.3, 0.1, BENCHES[0][3]], [-22.3, 0.43, BENCHES[0][3]], [-24, 0.43, BENCHES[0][3]]]);
  for (const g of geo) { const m = new THREE.Mesh(g, paint); m.receiveShadow = true; m.renderOrder = 2; out.push(m); }
  // Napis na ogrodzeniu od strony skateparku.
  { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#e9edf2'; g.font = '800 168px Helvetica, Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('ZAGRODA', 560, 138); g.beginPath(); g.arc(80, 128, 54, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), [x, z] = k.world(-6, FENCE.v - 0.15); m.position.set(x, 1.45, z); m.rotation.y = Math.PI - (FRAME.angle * Math.PI) / 180; m.renderOrder = 2; out.push(m); }
  return out;
}
