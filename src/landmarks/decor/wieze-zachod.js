// Drobne zwieńczenia wież: maszt i krążki Varso, maszt Marriotta, maszt Rondo 1, urządzenia na dachu Warsaw Financial Center.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box } from '../../world/parts.js';
import { Carver } from './rzezbiarz.js';
import { mat, made } from '../../world/przedmioty.js';
import { VARSO_PASY } from '../skorki.js';
import { SE, NE, SW, TOP, FOLD, at } from '../zlota-44.js';

// Korona Varso od południa: dwa piętra jasnych ram przed szkłem (zdjęcia z lat 2022–2025; podział przybliżony).
const CROWN = [[-363.2, 338.9, -395.8, 351.1, 5], [-401.4, 350.6, -426.1, 331.9, 4]];
function varsoCrown(material) {
  const C = new Carver(), mb = C.mb, WHITE = mat('lakier', 0xe4e6e5);
  for (const [ax, az, bx, bz, n] of CROWN) {
    const L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L, F = new Carver({ x: (ax + bx) / 2, z: (az + bz) / 2, angle: (Math.atan2(-nx, nz) * 180) / Math.PI }), w = L / n; F.mb = mb;
    for (const [y0, y1] of [[205.4, 218.8], [219.8, 233.6]]) for (let i = 0; i < n; i++) {
      const a = -L / 2 + i * w + 0.35, b = a + w - 0.7, T = 0.5, v0 = 0.12, v1 = 0.75;
      F.box(a, a + T, v0, v1, y0, y1, WHITE); F.box(b - T, b, v0, v1, y0, y1, WHITE); F.box(a + T, b - T, v0, v1, y0, y0 + T, WHITE); F.box(a + T, b - T, v0, v1, y1 - T, y1, WHITE, { bottom: true });
      F.box((a + b) / 2 - 0.08, (a + b) / 2 + 0.08, v0, 0.4, y0 + T, y1 - T, WHITE);
    }
  }
  const m = C.mesh(material); m.name = 'korona Varso'; return m;
}

// Światła wież widziane nocą (docs/referencje-filmy.md): białe obrysy pięter i jasny maszt Varso, czerwone ukośne pasy w białym obrysie na krawędzi żagla Złotej 44.
// Kolor wierzchołka to barwa światła; w dzień wszystko jest zgaszonym, szarym profilem.
function swiatla(uniforms) {
  const C = new Carver(), BIEL = [0.92, 0.95, 1], CZERWIEN = [0.46, 0.004, 0.003];
  for (const { r, y } of VARSO_PASY) for (let i = 0, n = r.length / 2; i < n; i++) {
    const j = (i + 1) % n, a = [r[2 * i] / 100, r[2 * i + 1] / 100], b = [r[2 * j] / 100, r[2 * j + 1] / 100], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.2) continue;
    const o = [((b[1] - a[1]) / L) * 0.3, (-(b[0] - a[0]) / L) * 0.3]; C.face([[a[0] + o[0], y - 1.9, a[1] + o[1]], [b[0] + o[0], y - 1.9, b[1] + o[1]], [b[0] + o[0], y - 0.35, b[1] + o[1]], [a[0] + o[0], y - 0.35, a[1] + o[1]]], BIEL, [o[0], 0, o[1]]);
  }
  const [vx, vz] = MASZT; C.lathe(vx, vz, [[1.02, 260.2], [0.78, 285], [0.56, 308]], 10, BIEL); C.lathe(vx, vz, [[0.05, 310.6], [0.45, 310.9], [0.45, 311.5], [0.05, 311.8]], 8, CZERWIEN);
  // Pas szerokości 3,2 m przy krawędzi SE na obu ścianach żagla: k liczone od krawędzi, y w górę.
  for (const [B, east] of [[NE, 1], [SW, 0]]) {
    const P = (m, y) => { const s0 = SE.s(y), t0 = SE.t(y), s1 = B.s(y), t1 = B.t(y), L = Math.hypot(s1 - s0, t1 - t0) || 1, [x, z] = at(s0 + ((s1 - s0) * m) / L + (east ? 0 : 0.35), t0 + ((t1 - t0) * m) / L + (east ? 0.35 : 0)); return [x, y, z]; }, top = TOP.se - 6, out = east ? [0.98, 0, -0.2] : [0.2, 0, 0.98];
    const pas = (m0, y0, m1, y1, w, c, pion) => C.face(pion ? [P(m0, y0), P(m0 + w, y0), P(m0 + w, y1), P(m0, y1)] : [P(m0, y0), P(m1, y1), P(m1, y1 + w), P(m0, y0 + w)], c, out);
    for (let y = FOLD; y < top; y += 4.5) { const e = Math.min(top, y + 4.5); pas(0.3, y, 0, e, 0.2, BIEL, true); pas(3.9, y, 0, e, 0.2, BIEL, true); if (e < top) pas(0.6, y + 0.2, 3.8, y + 2.7, 1.9, CZERWIEN, false); }
  }
  const glow = new THREE.MeshLambertMaterial({ vertexColors: true });
  glow.onBeforeCompile = (sh) => { sh.uniforms.uLamps = uniforms.uLamps; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps;').replace('#include <color_fragment>', 'vec3 barwa = vColor.rgb; diffuseColor.rgb = vec3(0.50, 0.53, 0.55);').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, barwa * 1.9, uLamps);\n#include <opaque_fragment>'); };
  const m = C.mesh(glow, { cast: false, receive: false }); m.name = 'światła wież'; return m;
}
const MASZT = [-398.4, 349.7];

export default function wieze({ propMaterial, worldUniforms }) {
  const parts = [], tube = (r0, r1, y0, y1, x, z, c, n = 8) => parts.push(paint(new THREE.CylinderGeometry(r1, r0, y1 - y0, n).translate(x, (y0 + y1) / 2, z), ...c));
  const STEEL = mat('stal', 0.52, 0.54, 0.56), RED = mat('lakier', 0.62, 0.09, 0.07), WHITE = mat('lakier', 0.80, 0.80, 0.79);
  // Marriott / LIM: biało-czerwona kratownica na dachu, do 170 m.
  const [lx, lz] = [-81, 457];
  parts.push(paint(box(9, 4, 7, lx, 142, lz), 0.30, 0.31, 0.31));
  for (let i = 0; i < 6; i++) tube(0.85 - i * 0.12, 0.85 - (i + 1) * 0.12, 144 + i * 4.4, 144 + (i + 1) * 4.4, lx, lz, i % 2 ? WHITE : RED, 4);
  for (const y of [146, 151, 157]) tube(1.7, 1.7, y, y + 0.35, lx, lz, WHITE, 10);
  // Rondo 1: biało-czerwony maszt do 192 m obok maszynowni w ciemnej blasze.
  parts.push(paint(box(9, 6, 7, -441, 162, -114), 0.17, 0.18, 0.19), paint(box(1.2, 5, 12, -431, 161.5, -106), 0.17, 0.18, 0.19));
  for (let i = 0; i < 9; i++) tube(0.42 - i * 0.03, 0.39 - i * 0.03, 159 + i * 3.67, 159 + (i + 1) * 3.67, -435, -110, i % 2 ? RED : WHITE, 6);
  // Warsaw Financial Center: płaski dach z niskimi stelażami i krótkimi antenami.
  for (let i = 0; i < 6; i++) { const x = -322 + i * 5; parts.push(paint(box(3.4, 1.8, 3, x, 145, -186 + (i % 2) * 5), 0.42, 0.43, 0.43)); tube(0.07, 0.05, 144, 149 + (i % 3), x + 2.2, -180, STEEL, 4); }
  parts.push(paint(box(30, 0.12, 0.12, -309, 146.6, -180), ...STEEL), paint(box(30, 0.12, 0.12, -309, 145.4, -180), ...STEEL));
  // Varso: poprzeczki i drabinka masztu, żeby z bliska nie był gładkim walcem.
  const [vx, vz] = MASZT;
  for (let y = 262; y < 306; y += 2.2) { const r = 0.95 - ((y - 260) / 50) * 0.45; parts.push(paint(new THREE.TorusGeometry(r, 0.05, 4, 10).rotateX(Math.PI / 2).translate(vx, y, vz), ...STEEL)); }
  const m = new THREE.Mesh(made('ocynk', mergeGeometries(parts)), propMaterial); m.castShadow = m.receiveShadow = true; m.name = 'zwieńczenia wież';
  return [m, varsoCrown(propMaterial), swiatla(worldUniforms)];
}
