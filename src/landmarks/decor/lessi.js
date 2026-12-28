// Kebab Lessi: attyka z szyldami, daszek, okno sprzedaży z rożnem, lodówka, stoliki i para. Bryły i miejsca: landmarks/lessi.js.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { FRAME, SIZE, TABLES, BIN } from '../lessi.js';
import { FotoBuilder, fotoUv, fotoCrop, fotoOn, LOOK } from '../../world/grafiki.js';
import { hallSpots } from '../../world/light.js';
import { NOISE } from '../../world/noise.js';
import { mat, withMaterial } from '../../world/przedmioty.js';

const RED = mat('lakier', 0xc4161c), DARK = mat('lakier', 0x1a1412), STEEL = mat('stal', 0xaeb3b5), TILE = mat('gres', 0xe8e1d0), YELLOW = 0xf2bd1d, LAMP = [3, 2.8, 2.3];
const part = (name, x0, y0, x1, y1) => { const [a, b, c, d] = fotoUv(name); return [a + (c - a) * x0, d - (d - b) * y1, a + (c - a) * x1, d - (d - b) * y0]; }; // wycinek pola, y od góry

export function budka({ propMaterial, lampMaterial, worldUniforms }) {
  const C = new Carver({ ...FRAME, as: 'lakier' }), I = new Carver(FRAME), L = new Carver(FRAME), P = new FotoBuilder(), { u: U, v: V, wing, sill, low, head, top, win } = SIZE, [w0, w1, wz0, wz1] = wing;
  // Obraz na ścianie: strona S (Aleje), N (Pałac), W, E; a–b wzdłuż ściany od lewej, patrząc z zewnątrz.
  const pic = (side, plane, a, b, y0, y1, F, glow = 0.35, kind = LOOK.FOLIA) => {
    const n = { S: [0, 1], N: [0, -1], W: [-1, 0], E: [1, 0] }[side], at = (t) => (side === 'S' || side === 'N' ? [t, plane + n[1] * 0.012] : [plane + n[0] * 0.012, t]), [A, B] = [C.world(...at(a)), C.world(...at(b))];
    P.quad([[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], [n[0] * C.c - n[1] * C.s, 0, n[0] * C.s + n[1] * C.c], fotoOn(F, kind, a * 3 + plane, y0 * 5), glow);
  };
  const sq = (i) => part('le_kwadraty', i / 4, 0, (i + 1) / 4, 1), band = (i) => part('le_pasy', 0, i / 5, 1, (i + 1) / 5);

  const ru = 1.62, rv = 2.36; // rożen

  // Attyka: ramka, listwa, kasetony na narożach i szyldy z trzech stron.
  const y0 = low + 0.06, y1 = top - 0.06, big = fotoUv('le_szyld'), K = 0.94;
  for (const [a, b, c, d] of [[-0.05, U + 0.05, -0.05, 0.01], [-0.05, 0.01, 0.01, V], [-0.05, U + 0.05, V, V + 0.05], [U, U + 0.05, wz1, V], [U + 0.05, w1 + 0.05, wz1, wz1 + 0.05], [w1, w1 + 0.05, wz0, wz1], [U, w1 + 0.05, wz0 - 0.05, wz0], [U, U + 0.05, -0.05, wz0]]) { C.box(a, b, c, d, low - 0.02, low + 0.05, RED); C.box(a, b, c, d, top - 0.03, top + 0.05, RED); }
  for (const [u, v] of [[-0.14, V - K + 0.14], [w1 - K + 0.14, wz1 - K + 0.14], [-0.14, -0.14], [w1 - K + 0.14, wz0 - 0.14]]) { // kasetony z napojem
    C.box(u, u + K, v, v + K, low - 0.08, top + 0.14, 0xb01218, { bottom: true }); const e = 0.03, a = low - 0.05, b = top + 0.11;
    pic('S', v + K, u + e, u + K - e, a, b, sq(0), 0.45); pic('N', v, u + K - e, u + e, a, b, sq(0), 0.45); pic('W', u, v + e, v + K - e, a, b, sq(0), 0.45); pic('E', u + K, v + K - e, v + e, a, b, sq(0), 0.45);
  }
  pic('S', V, 0.84, 4.02, y0 + 0.02, y1, big, 0.6); pic('N', 0, U - 0.02, 0.84, y0 + 0.02, y1, big, 0.6);
  { const h = 0.33, m = (y0 + y1) / 2, a = 0.82, b = V - K + 0.12; pic('W', 0, a, b, m - h / 2 + 0.17, m + h / 2 + 0.17, fotoCrop('le_szyld', 4), 0.6); pic('W', 0, a, b, m - 0.31, m - 0.21, band(1), 0.8); }
  pic('S', wz1, U + 0.06, w1 - K + 0.1, m0(y0, y1) + 0.04, m0(y0, y1) + 0.3, part('le_szyld', 0.24, 0, 1, 1), 0.6); pic('S', wz1, U + 0.06, w1 - K + 0.1, m0(y0, y1) - 0.26, m0(y0, y1) - 0.2, band(1), 0.8);
  pic('N', wz0, w1 - K + 0.1, U + 0.06, m0(y0, y1) - 0.13, m0(y0, y1) + 0.13, part('le_szyld', 0.24, 0, 1, 1), 0.6);

  // Daszek z blachy falistej: od frontu, zachodu i Pałacu.
  const eave = (side, a, b, plane, out = 0.6) => {
    const n = Math.max(2, Math.round(Math.abs(b - a) / 0.17)), at = (t, o, y) => (side === 'S' ? [t, y, plane + o] : side === 'N' ? [t, y, plane - o] : [plane - o, y, t]), up = side === 'S' ? [0, 1, 0.3] : side === 'N' ? [0, 1, -0.3] : [-0.3, 1, 0];
    for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n, m = (p + q) / 2, c = i % 2 ? 0xa8151b : 0xc21a20;
      C.face([at(p, 0, 2.44), at(m, 0, 2.47), at(m, out, 2.29), at(p, out, 2.26)], c, up); C.face([at(m, 0, 2.47), at(q, 0, 2.44), at(q, out, 2.26), at(m, out, 2.29)], c, up);
      C.face([at(p, out, 2.26), at(m, out, 2.29), at(q, out, 2.26), at(q, out, 2.2), at(p, out, 2.2)], 0x7d1014, side === 'S' ? [0, 0, 1] : side === 'N' ? [0, 0, -1] : [-1, 0, 0]); }
    C.face([at(a, 0, 2.38), at(b, 0, 2.38), at(b, out, 2.2), at(a, out, 2.2)], 0x5d0d10, [0, -1, 0]);
  };
  eave('S', -0.6, U + 0.05, V); eave('W', -0.02, V + 0.02, 0); eave('N', -0.6, U, 0, 0.35);

  // Front: rama okna, lada na zewnątrz, pas pod ladą.
  const [a, b] = win; C.box(a - 0.06, a, V, V + 0.05, sill, head + 0.06, STEEL); C.box(b, b + 0.06, V, V + 0.05, sill, head + 0.06, STEEL); C.box(a, b, V, V + 0.05, head, head + 0.06, STEEL);
  C.box(a - 0.1, b + 0.1, V - 0.12, V + 0.3, sill + 0.01, sill + 0.05, 0xc6cacb, { bottom: true }); for (const u of [a, b - 0.04]) C.bar([u + 0.02, sill, V + 0.26], [u + 0.02, 0.76, V + 0.02], 0.03, STEEL);
  pic('S', V, a + 0.12, b - 0.12, 0.13, 0.93, part('le_kwadraty', 0.25, 0, 0.75, 1), 0.3); pic('S', V, a - 0.04, b + 0.04, head + 0.075, head + 0.165, band(2), 0.7);
  pic('S', V, 0.1, 1.06, 0.72, 2.16, fotoUv('wi_zapiekanka'), 0.4);

  // Wnętrze: kafle, menu, blat, rożen, płyta, pojemniki i sosy.
  I.face([[0.1, sill, 0.115], [U - 0.1, sill, 0.115], [U - 0.1, low, 0.115], [0.1, low, 0.115]], TILE, [0, 0, 1]); I.face([[0.115, sill, 0.1], [0.115, sill, V - 0.1], [0.115, low, V - 0.1], [0.115, low, 0.1]], TILE, [1, 0, 0]); I.face([[U - 0.115, sill, 0.1], [U - 0.115, sill, V - 0.1], [U - 0.115, low, V - 0.1], [U - 0.115, low, 0.1]], TILE, [-1, 0, 0]);
  I.face([[0.1, low - 0.01, 0.1], [U - 0.1, low - 0.01, 0.1], [U - 0.1, low - 0.01, V - 0.1], [0.1, low - 0.01, V - 0.1]], 0xd9d4c8, [0, -1, 0]);
  pic('S', 0.13, 0.95, 3.25, 1.78, 2.355, fotoUv('le_menu'), 0.6); pic('S', 0.13, 3.35, 3.85, 1.7, 2.2, sq(2), 0.7); pic('S', 0.13, 0.35, 0.85, 1.75, 2.25, sq(1), 0.8);
  I.box(0.12, U - 0.12, 0.12, 0.72, sill, sill + 0.05, STEEL); I.box(2.3, 3.5, 0.2, 0.68, sill + 0.05, sill + 0.24, 0x3a3d3f); for (let i = 0; i < 4; i++) I.box(2.38 + i * 0.28, 2.6 + i * 0.28, 0.26, 0.62, sill + 0.24, sill + 0.28, [0xd8a24a, 0xc98a35, 0xe0b25c, 0xb97a2e][i]); // zapiekanki na płycie
   I.box(ru - 0.26, ru + 0.26, rv - 0.34, rv + 0.26, sill, sill + 0.07, STEEL); I.box(ru - 0.24, ru + 0.24, rv - 0.34, rv - 0.27, sill + 0.07, 2.1, 0x767b7e); I.lathe(ru, rv, [[0.02, sill + 0.07], [0.02, 2.16]], 6, STEEL);
  I.lathe(ru, rv, [[0.02, 1.12], [0.13, 1.13], [0.15, 1.19], [0.138, 1.24], [0.172, 1.32], [0.162, 1.37], [0.195, 1.46], [0.186, 1.51], [0.218, 1.6], [0.208, 1.65], [0.236, 1.74], [0.225, 1.79], [0.24, 1.88], [0.2, 1.93], [0.03, 1.95]], 20, 0x9a5228); I.lathe(ru, rv, [[0.03, 1.95], [0.06, 1.96], [0.07, 2.0], [0.04, 2.05], [0.01, 2.06]], 10, 0xc43a22); // pomidor na czubku
  for (let i = 0; i < 6; i++) { I.box(2.05 + i * 0.155, 2.18 + i * 0.155, 2.4, 2.66, sill, sill + 0.09, STEEL, { top: [0x6a9a3a, 0xc4452e, 0xe9e4d6, 0x8a2f55, 0xd9c46a, 0x4f7d33][i] }); }
  [0xf0c84a, 0xe0502a, 0x8c0f14].forEach((c, i) => { const u = 2.55 + i * 0.13; I.lathe(u, V + 0.12, [[0.034, sill + 0.05], [0.034, sill + 0.2], [0.012, sill + 0.23], [0.006, sill + 0.29]], 8, c); }); I.box(1.3, 1.46, V + 0.05, V + 0.17, sill + 0.05, sill + 0.16, 0xf2f2ee);

  // Lodówka z napojami przy ścianie frontowej: szyba, półki, puszki i butelki.
  const f0 = 3.2, f1 = 3.96, fz = V + 0.52; C.box(f0, f1, V + 0.01, V + 0.06, 0.06, 2.0, 0xe9ecec); C.box(f0, f0 + 0.05, V, fz, 0.06, 2.0, RED); C.box(f1 - 0.05, f1, V, fz, 0.06, 2.0, RED); C.box(f0, f1, V, fz, 1.94, 2.16, RED, { bottom: true }); C.box(f0, f1, V, fz, 0.04, 0.2, 0x2a2224);
  const CANS = [0xc4161c, 0xe8782a, 0x2f8a3f, 0xc4161c, 0xf1efe8, 0x2b5fb0]; for (let r = 0; r < 5; r++) { const y = 0.22 + r * 0.345; C.box(f0 + 0.05, f1 - 0.05, V + 0.06, fz - 0.06, y, y + 0.02, 0xd6dada); for (let i = 0; i < 7; i++) { const u = f0 + 0.1 + i * 0.093, c = CANS[(r * 2 + (i >> 1)) % 6], tall = r < 2; C.lathe(u, fz - 0.12, tall ? [[0.034, y + 0.02], [0.034, y + 0.2], [0.012, y + 0.26], [0.012, y + 0.29]] : [[0.033, y + 0.02], [0.033, y + 0.15], [0.02, y + 0.16], [0, y + 0.16]], 7, c); } }
  C.box(f1 - 0.1, f1 - 0.07, fz, fz + 0.04, 0.9, 1.3, STEEL); pic('S', fz, f0 + 0.03, f1 - 0.03, 1.96, 2.14, part('pa_boba', 0.02, 0.02, 1, 0.18), 0.9);

  // Pozostałe ściany: plakaty i kebab od zachodu (Boba Bola została tylko na lodówce), drzwi z kartką od Pałacu, plakaty na wschodnim skrzydle.
  pic('W', 0, 0.2, 1.42, 0.3, 2.13, fotoUv('kebab'), 0.4); pic('W', 0, 1.7, 2.57, 1.26, 2.13, sq(1), 0.4); pic('W', 0, 1.7, 2.57, 0.3, 1.17, sq(2), 0.4);
  pic('E', w1, 2.02, 1.22, 0.62, 1.82, fotoUv('wi_zapiekanka'), 0.35, LOOK.PAPIER); C.box(w1, w1 + 0.03, 0.62, 1.05, 1.2, 1.75, 0x55595b);
  pic('S', wz1, U + 0.35, U + 1.6, 0.36, 2.23, fotoUv('bz_tymczasem'), 0.4); 
  C.box(0.5, 1.42, -0.05, 0, 0.05, 2.08, 0x8f1217); C.box(0.56, 1.36, -0.06, -0.05, 0.12, 2.02, 0xa9171d); C.box(0.64, 0.69, -0.12, -0.06, 0.98, 1.14, STEEL); pic('N', -0.062, 1.12, 0.84, 1.42, 1.7, sq(3), 0.1, LOOK.TABLICA);
  pic('N', 0, 3.75, 2.55, 0.34, 2.14, fotoUv('bz_adagio'), 0.4); C.box(1.72, 2.3, -0.3, -0.02, 1.5, 1.95, 0xcfd2d2, { bottom: true }); C.lathe(5, 1.6, [[0.14, top], [0.14, top + 0.55], [0.22, top + 0.56], [0.2, top + 0.68], [0, top + 0.72]], 12, 0x8d9294); C.box(2.4, 3.3, 0.9, 1.7, top, top + 0.42, 0x9ea3a4); // drzwi, klimatyzator, komin
  C.box(-0.03, U + 0.03, -0.03, 0, 0, 0.1, DARK); C.box(-0.03, 0, 0, V, 0, 0.1, DARK); C.box(-0.03, U + 0.03, V, V + 0.03, 0, 0.1, DARK); C.box(U, w1 + 0.03, wz1, wz1 + 0.03, 0, 0.1, DARK); C.box(w1, w1 + 0.03, wz0, wz1, 0, 0.1, DARK);

  // Stoliki do jedzenia na stojąco i kosz.
  TABLES.forEach(([u, v], i) => { C.lathe(u, v, [[0, 1.05], [0.36, 1.05], [0.36, 1.09], [0, 1.09]], 20, RED); C.lathe(u, v, [[0.26, 0], [0.24, 0.03], [0.035, 0.05], [0.035, 1.05]], 12, 0x8f9496); C.box(u - 0.2, u - 0.08, v - 0.06, v + 0.06, 1.09, 1.2, 0xe9e9e4); C.lathe(u + 0.14, v + 0.08, [[0.03, 1.09], [0.03, 1.22], [0, 1.22]], 8, i ? 0xe8782a : 0xc4161c); C.box(u - 0.02, u + 0.2, v - 0.24, v - 0.1, 1.09, 1.12, 0xe7dcc2); });
  { const [u, v] = BIN; C.box(u - 0.23, u + 0.23, v - 0.23, v + 0.23, 0, 0.98, 0xb01218); C.box(u - 0.25, u + 0.25, v - 0.25, v + 0.25, 0.98, 1.05, DARK); pic('S', v + 0.23, u - 0.18, u + 0.18, 0.45, 0.81, sq(0), 0.1); }

  // Światło: świetlówki w środku i pod daszkiem, lampa nad drzwiami. Oprawy same dopisują się do mapy lamp.
  for (const [u0, u1, v0, v1, y] of [[0.8, 3.2, 1.2, 1.28, 2.36], [0.3, 3.9, V + 0.3, V + 0.37, 2.24], [0.8, 1.1, -0.16, -0.08, 2.22], [-0.34, -0.27, 0.6, 2.4, 2.24]]) L.box(u0, u1, v0, v1, y, y + 0.035, LAMP, { bottom: true });

  const body = C.mesh(propMaterial); body.name = 'kebab Lessi'; body.userData.lod = { at: 260, near: body.geometry, far: null };
  // Plama światła na chodniku: z okna, od zachodu i spod lampy nad drzwiami.
  for (const [u, v, nu, nv] of [[0.9, V + 0.4, 0, 1], [2.1, V + 0.4, 0, 1], [2.1, V + 0.5, 0, 1], [3.4, V + 0.6, 0, 1], [5.2, wz1 + 0.2, 0, 1], [-0.3, 1.5, -1, 0], [0.95, -0.2, 0, -1]]) hallSpots.push(...C.world(u, v), nu * C.c - nv * C.s, nu * C.s + nv * C.c);
  const inside = I.mesh(litMaterial(), { cast: false }); inside.name = 'wnętrze Lessi'; inside.userData.lod = { at: 110, near: inside.geometry, far: null };
  const lamps = L.mesh(lampMaterial, { cast: false }), boards = P.mesh('szyldy Lessi', 420);
  return [body, inside, lamps, boards, steam(C, worldUniforms, [[ru, 1.95, rv, 0.5, 1.1], [2.95, 1.3, 0.5, 0.8, 1], [5, top + 0.7, 1.6, 0.8, 2.2]]), glow(C, [ru, rv], worldUniforms)];
}
// Wnętrze oświetlają tylko świetlówki, tak samo w dzień i w nocy: cień słońca rysował tu smugi.
function litMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => { withMaterial(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'vec3 wn = (vec4(normal, 0.) * viewMatrix).xyz; outgoingLight = diffuseColor.rgb * vec3(1., 0.93, 0.8) * (0.7 + 0.2 * wn.y + 0.12 * wn.x + 0.06 * wn.z);\n#include <opaque_fragment>'); };
  return m;
}
const m0 = (a, b) => (a + b) / 2;

// Żar za mięsem: trzy pręty promiennika.
function glow(C, [u, v]) {
  const p = []; for (let i = 0; i < 4; i++) { const y = 1.2 + i * 0.22, P = [[u - 0.2, y], [u + 0.2, y], [u + 0.2, y + 0.035], [u - 0.2, y + 0.035]].map(([a, b]) => { const [x, z] = C.world(a, v - 0.262); return [x, b, z]; }); p.push(...P[0], ...P[1], ...P[2], ...P[0], ...P[2], ...P[3]); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff5a1c })); m.name = 'żar Lessi'; m.userData.lod = { at: 90, near: g, far: null }; return m;
}

// Para: karty zwrócone do widza, szum przesuwa się w górę. Źródło: [u, y, v, szerokość, wysokość].
function steam(C, { uTime, uLamps }, list) {
  const pos = [], uv = []; for (const [u, y, v, w, h] of list) { const [x, z] = C.world(u, v); for (const [s, t] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 0], [0.5, 1], [-0.5, 1]]) { pos.push(x, y + t * h, z); uv.push(s * w, t, w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCard', new THREE.Float32BufferAttribute(uv, 3)); g.computeBoundingSphere(); g.boundingSphere.radius += 1;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime, uLamps },
    vertexShader: 'attribute vec3 aCard; varying vec3 q; void main(){ q = vec3(aCard.x / aCard.z, aCard.y, position.x); vec2 d = normalize(cameraPosition.xz - position.xz); vec3 p = position + vec3(d.y, 0., -d.x) * aCard.x * (0.5 + aCard.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: `varying vec3 q; uniform float uTime, uLamps; ${NOISE} void main(){ float t = uTime; vec2 p = vec2(q.x * 2.2 + 0.4 * sin(q.y * 4. - t * 0.7) + q.z, q.y * 2.4 - t * 0.55); float n = nVal(p * 1.6) * 0.65 + nVal(p * 3.7 + 7.) * 0.35, e = smoothstep(0.5, 0.12, abs(q.x)) * smoothstep(0., 0.12, q.y) * smoothstep(1., 0.35, q.y); gl_FragColor = vec4(mix(vec3(0.92), vec3(0.85, 0.72, 0.55), uLamps), smoothstep(0.36, 0.85, n) * e * 0.55); }` }));
  m.name = 'para Lessi'; m.renderOrder = 5; m.userData.lod = { at: 70, near: g, far: null }; return m;
}
