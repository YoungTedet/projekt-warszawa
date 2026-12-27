// Rondo Dmowskiego: przezroczysta Rotunda z wnętrzem, gzyms i szyldy hotelu Novotel, krata i daszek Metropolu.
// Nazwy na szyldach są zmyślone. Źródła zdjęć i przybliżenia: docs/referencje-wschod.md.
import * as THREE from 'three';
import { STREET, ROTUNDA } from '../marszalkowska.js';
import { Carver } from './rzezbiarz.js';
import { szyldy } from './szyldy.js';
import { mat } from '../../world/przedmioty.js';

const WHITE = mat('lakier', 0xeceeec), STEEL = mat('stal', 0x8f9798), BRONZE = [0x69625a, 0x5f5952, 0x716a61].map((k) => mat('blacha', k)), RUST = mat('lakier', 0x8c9092);

// Szkło, przez które widać wnętrze: odbicie nieba rośnie przy patrzeniu wzdłuż szyby.
function clearGlass(worldUniforms) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSkyTop = worldUniforms.uSkyTop; sh.uniforms.uSkyLow = worldUniforms.uSkyLow;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aN; varying vec3 gP, gN;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngP = position; gN = aN;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gP, gN; uniform vec3 uSkyTop, uSkyLow;')
      .replace('#include <opaque_fragment>', `vec3 V = normalize(gP - cameraPosition), N = normalize(gN); float back = step(0., dot(N, V)); if (back > 0.5) N = -N;
        vec3 R = reflect(V, N); float f = pow(1. - clamp(dot(-V, N), 0., 1.), 3.); vec3 sky = mix(uSkyLow * mix(0.45, 1., smoothstep(-0.02, 0.12, R.y)), uSkyTop, smoothstep(0.05, 0.6, R.y));
        outgoingLight = sky * vec3(0.74, 0.86, 0.82); diffuseColor.a = mix(0.27 + 0.6 * f, 0.12, back);
        #include <opaque_fragment>`);
  };
  return m;
}

function rotunda(out, { propMaterial, lampMaterial, worldUniforms }) {
  const { u, v, r, glass, eave, top, hub, core, teeth } = ROTUNDA, N = teeth * 2, c = new Carver({ ...STREET, as: 'beton' }), i3 = new Carver({ ...STREET, as: 'tynk' }), L = new Carver(STREET), pos = [], nor = [];
  const P = (rad, i, y) => { const a = (i / N) * Math.PI * 2; return [u + Math.cos(a) * rad, y, v + Math.sin(a) * rad]; };
  const y = (k) => (k % 2 ? top : eave), W = (p) => { const [x, z] = c.world(p[0], p[2]); return [x, p[1], z]; };
  const pane = (...q) => { const w = q.map(W), [cx, cz] = c.world(u, v), n = [w[0][0] + w[1][0] - 2 * cx, 0, w[0][2] + w[1][2] - 2 * cz]; for (let k = 1; k < w.length - 1; k++) for (const p of [w[0], w[k], w[k + 1]]) { pos.push(...p); nor.push(...n); } };
  for (let i = 0; i < N; i++) {
    const m = ((i + 0.5) / N) * Math.PI * 2, o = [Math.cos(m), 0, Math.sin(m)], back = o.map((q) => -q), shade = i % 2 ? 0xe3e6e5 : 0xced3d2;
    const a = P(r, i, y(i)), b = P(r, i + 1, y(i + 1)), d = P(hub, i + 1, top - 0.5), e = P(hub, i, top - 0.5);
    c.face([a, b, d], shade, [0, 1, 0]); c.face([a, d, e], shade, [0, 1, 0]);
    const dn = (p) => [p[0], p[1] - 0.42, p[2]]; c.face([dn(a), dn(b), dn(d)], 0xd9dbd8, [0, -1, 0]); c.face([dn(a), dn(d), dn(e)], 0xd9dbd8, [0, -1, 0]);
    // Gruba biała rama zygzaka: lico i ścianka od środka.
    c.face([P(r + 0.03, i, y(i) - 0.5), P(r + 0.03, i + 1, y(i + 1) - 0.5), P(r + 0.03, i + 1, y(i + 1) + 0.04), P(r + 0.03, i, y(i) + 0.04)], WHITE, o);
    c.face([P(r + 0.03, i, y(i) - 0.5), P(r + 0.03, i + 1, y(i + 1) - 0.5), P(glass - 0.05, i + 1, y(i + 1) - 0.42), P(glass - 0.05, i, y(i) - 0.42)], 0xdcdedb, [0, -1, 0]);
    pane(P(glass, i, 0.12), P(glass, i + 1, 0.12), P(glass, i + 1, 4.45), P(glass, i, 4.45)); pane(P(glass, i, 4.75), P(glass, i + 1, 4.75), P(glass, i + 1, y(i + 1) - 0.45), P(glass, i, y(i) - 0.45));
    // Słupki i poprzeczki szklanej ściany.
    const s = P(glass + 0.02, i, 0), t = i % 2 ? 0.055 : 0.085; c.box(s[0] - t, s[0] + t, s[2] - t, s[2] + t, 0, y(i) - 0.4, STEEL);
    for (const h of [0.12, 2.55, 8.3]) c.face([P(glass + 0.05, i, h), P(glass + 0.05, i + 1, h), P(glass + 0.05, i + 1, h + 0.07), P(glass + 0.05, i, h + 0.07)], STEEL, o), c.face([P(glass - 0.04, i, h), P(glass - 0.04, i + 1, h), P(glass - 0.04, i + 1, h + 0.07), P(glass - 0.04, i, h + 0.07)], STEEL, back);
    // Antresola: pierścień stropu z balustradą, w środku pusta przestrzeń.
    const q = [P(glass - 0.12, i, 4.75), P(glass - 0.12, i + 1, 4.75), P(9.6, i + 1, 4.75), P(9.6, i, 4.75)];
    i3.face(q, mat('gres', 0xb8b2a6), [0, 1, 0]); i3.face(q.map((p) => [p[0], 4.4, p[2]]), 0xe4e2dc, [0, -1, 0]); i3.face([P(9.6, i, 4.4), P(9.6, i + 1, 4.4), P(9.6, i + 1, 4.8), P(9.6, i, 4.8)], WHITE, back); c.face([P(glass + 0.06, i, 4.4), P(glass + 0.06, i + 1, 4.4), P(glass + 0.06, i + 1, 4.8), P(glass + 0.06, i, 4.8)], WHITE, o);
    pane(P(9.62, i, 4.8), P(9.62, i + 1, 4.8), P(9.62, i + 1, 5.8), P(9.62, i, 5.8)); i3.face([P(9.62, i, 5.8), P(9.62, i + 1, 5.8), P(9.62, i + 1, 5.86), P(9.62, i, 5.86)], STEEL, back); i3.face([P(9.62, i, 5.8), P(9.62, i + 1, 5.8), P(9.62, i + 1, 5.86), P(9.62, i, 5.86)], STEEL, o);
    if (i % 4 === 1) { const p = P(12.4, i, 0); i3.lathe(p[0], p[2], [[0.24, 0.12], [0.24, 4.4]], 12, 0xdedcd6); i3.lathe(p[0], p[2], [[0.2, 4.75], [0.2, eave + 0.2]], 12, 0xdedcd6); }
    if (i % 4 === 3) { const p = P(11.6, i, 0); L.lathe(p[0], p[2], [[0, 4.36], [0.5, 4.36], [0.5, 4.3], [0, 4.3]], 12, [2.6, 2.4, 2]); const g = P(8, i, 0); i3.bar([g[0], 8, g[2]], [g[0], eave + 0.5, g[2]], 0.03, STEEL); L.lathe(g[0], g[2], [[0.02, 8.05], [0.42, 7.7], [0.42, 7.62], [0, 7.62]], 12, [2.6, 2.3, 1.8]); }
  }
  // Drewniane lamele na trzonie, stanowiska obsługi i kanapy.
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, x = u + Math.cos(a) * (core + 0.05), z = v + Math.sin(a) * (core + 0.05); i3.box(x - 0.07, x + 0.07, z - 0.07, z + 0.07, 0.12, eave - 0.4, mat('drewno', i % 3 ? 0xb58c60 : 0xa27a50)); }
  for (const [y0, rad, n] of [[0.12, 10.2, 9], [4.75, 13, 11]]) for (let i = 0; i < n; i++) {
    const a = ((i + 0.3) / n) * Math.PI * 2, [x, z] = c.world(u + Math.cos(a) * rad, v + Math.sin(a) * rad); const D = new Carver({ x, z, angle: (a * 180) / Math.PI + 70, as: 'olejne' }); D.mb = i3.mb;
    D.box(-0.4, 0.4, -0.95, 0.95, y0 + 0.68, y0 + 0.74, 0xe8e4da); D.box(-0.3, 0.3, -0.9, -0.84, y0, y0 + 0.68, 0xcfc8b8); D.box(-0.3, 0.3, 0.84, 0.9, y0, y0 + 0.68, 0xcfc8b8); D.box(-0.05, 0, -0.3, 0.3, y0 + 0.86, y0 + 1.22, mat('plastik', 0x22272a)); D.box(-0.05, 0, -0.03, 0.03, y0 + 0.74, y0 + 0.9, mat('plastik', 0x22272a));
    for (const s of [-1, 1]) { D.box(s * 0.95 - 0.24, s * 0.95 + 0.24, -0.25, 0.25, y0 + 0.4, y0 + 0.5, mat('plotno', i % 2 ? 0x2f4d7a : 0x9b2f35)); D.box(s * 1.17 - 0.03, s * 1.17 + 0.03, -0.25, 0.25, y0 + 0.5, y0 + 0.95, mat('plotno', i % 2 ? 0x2f4d7a : 0x9b2f35)); D.box(s * 0.95 - 0.03, s * 0.95 + 0.03, -0.03, 0.03, y0, y0 + 0.4, STEEL); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere();
  const gl = new THREE.Mesh(g, clearGlass(worldUniforms)); gl.name = 'szkło Rotundy'; gl.renderOrder = 5;
  const shell = c.mesh(propMaterial); shell.name = 'Rotunda'; const room = i3.mesh(propMaterial, { cast: false }); room.name = 'wnętrze Rotundy'; const lamps = L.mesh(lampMaterial, { cast: false }); lamps.name = 'lampy Rotundy';
  for (const [m, at] of [[room, 150], [lamps, 190]]) { m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; }
  out.push(shell, room, lamps, gl);
}

// Gzyms prowadzony wzdłuż łamanej (u, v): profil [[wysunięcie, y], …], strona zewnętrzna po prawej od kierunku marszu.
function sweep(C, pts, profile, colors) {
  const D = pts.slice(1).map((q, i) => { const a = q[0] - pts[i][0], b = q[1] - pts[i][1], l = Math.hypot(a, b) || 1; return [b / l, -a / l]; });
  const at = (i, o) => { const a = D[Math.max(0, i - 1)], b = D[Math.min(D.length - 1, i)], k = o / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]); return [pts[i][0] + (a[0] + b[0]) * k, pts[i][1] + (a[1] + b[1]) * k]; };
  for (let i = 0; i < D.length; i++) for (let k = 0; k < profile.length - 1; k++) {
    const [o0, y0] = profile[k], [o1, y1] = profile[k + 1], p = (j, o, y) => { const q = at(j, o); return [q[0], y, q[1]]; }, up = o0 - o1, side = y1 - y0;
    C.face([p(i, o0, y0), p(i + 1, o0, y0), p(i + 1, o1, y1), p(i, o1, y1)], colors[k % colors.length], [D[i][0] * side, up || 0.001, D[i][1] * side]);
  }
}

export default function rondo(env) {
  const out = [], c = new Carver({ ...STREET, as: 'blacha' }), S = szyldy(env.worldUniforms);
  rotunda(out, env);
  { // Novotel: brązowy gzyms z pochylonych blach nad szklanym cokołem
    const line = [[454.2, -326.9], [424.6, -327.3], [406.1, -327.5], [406, -330.3], [398.1, -330.3], [383.8, -344.3], [384.2, -374.3], [384.2, -389.9], [393.2, -389.8], [454.9, -389]];
    sweep(c, line, [[-1.5, 3.42], [0.1, 3.3], [0.1, 3.62], [-0.18, 4.02], [-0.2, 4.06], [-0.48, 4.46], [-0.5, 4.5], [-0.8, 4.92], [-1.6, 4.92], [-1.6, 4.45]], [0x4b453e, BRONZE[0], BRONZE[1], 0x3f3a34, BRONZE[2], 0x3f3a34, BRONZE[0], 0x5d5850, 0x5d5850]);
    // Pionowe łączenia blach co 3,6 m.
    for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; for (let t = 3.6; t < l - 1; t += 3.6) { const p = (o, y) => [a[0] + ((b[0] - a[0]) * t) / l + n[0] * o, y, a[1] + ((b[1] - a[1]) * t) / l + n[1] * o]; c.bar(p(0.11, 3.32), p(0.11, 3.62), 0.03, 0x4b453e); c.bar(p(0.11, 3.62), p(-0.79, 4.93), 0.03, 0x4b453e); } }
    // Ramy szyldów na dachu i napisy.
    for (const [v, s] of [[-371.6, 1], [-386.4, -1]]) { for (let u = 408; u <= 438; u += 3) { c.bar([u, 105.9, v], [u, 111.2, v], 0.14, RUST); c.bar([u, 106, v - s * 2.2], [u, 110.4, v], 0.1, RUST); } for (const y of [106.9, 110.9]) c.bar([407.6, y, v], [438.4, y, v], 0.12, RUST); S.flat(STREET, 'kompas', { u: 423, v: v + s * 0.2, y: 108.9, w: 29, dir: s > 0 ? 'W' : 'E' }); }
    S.flat(STREET, 'kompas', { u: 392.2, v: -379.7, y: 84, w: 30, dir: 'N', turn: true });
  }
  { // Metropol: żelbetowa krata przed oknami od Marszałkowskiej, płyta nad parterem, szyld na dachu
    const [x, z] = c.world(364.2, -221.52), K = new Carver({ x, z, angle: 70 - 0.39, as: 'lany' }), n = 27, len = 88.2, bay = len / n; K.mb = c.mb;
    for (let i = 0; i <= n; i++) { const u = Math.min(len - 0.2, Math.max(0.2, i * bay)); K.box(u - 0.2, u + 0.2, -0.62, 0.02, 3.95, 34.3, 0xdcd6ca); }
    for (let f = 1; f <= 9; f++) { const y = 3.5 + f * 3.44; K.box(0, len, -0.5, 0.02, y - 0.42, y + 0.18, 0xd3ccbf, { bottom: true, top: 0xb7b1a6 }); }
    K.box(-0.3, len + 0.3, -2.5, 0.4, 3.46, 3.95, 0x8f8c85, { bottom: true, top: 0x73726e }); K.box(-0.32, len + 0.32, -2.56, -2.5, 3.4, 4.0, 0x3d5f57, { bottom: true }); // daszek nad witrynami
    for (let u = 2; u < len; u += 3.267) K.box(u - 0.03, u + 0.03, -2.46, -0.3, 3.4, 3.47, 0x6f6d68, { bottom: true });
    for (let u = 30; u <= 56; u += 2.6) { K.bar([u, 36.4, 0.3], [u, 40.7, 0.3], 0.12, RUST); K.bar([u, 36.4, 2.2], [u, 40, 0.3], 0.09, RUST); } for (const y of [37.4, 40.3]) K.bar([29.6, y, 0.3], [56.4, y, 0.3], 0.1, RUST);
    S.flat({ x, z, angle: 70 - 0.39 }, 'metronom', { u: 43, v: 0.1, y: 38.9, w: 25, dir: 'E' });
  }
  // Nazwa banku na szkle Rotundy, wygięta po łuku nad wejściem od strony ronda.
  S.arc(STREET, 'skarbonka', { ...ROTUNDA, r: ROTUNDA.glass + 0.28, a: 0.89, y: 5.6, w: 11.5 });
  const m = c.mesh(env.propMaterial); m.name = 'hotele przy rondzie'; out.push(m, S.mesh());
  return out;
}
