// Dach Dworca Centralnego: wygięty spód z żebrami, biały pas okapu, szczelina i pochylona attyka, szczyty z łukiem. Obok żółte wiaty pętli autobusowej.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from '../../world/parts.js';
import { HALL, PLATFORMS, toWorld, soffit, roofTop } from '../dworzec-centralny.js';

// Litery z nazwą dworca na obu szczytach (zdjęcia z 2022 i 2025): jasne w dzień, podświetlone nocą.
function letters(worldUniforms) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 118px "Helvetica Neue", Arial, sans-serif'; g.letterSpacing = '26px'; g.fillText('WARSZAWA CENTRALNA', 1037, 70, 2000);
  const map = new THREE.CanvasTexture(c); map.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.45, color: 0xdfe2e2 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uNight = worldUniforms.uNight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <opaque_fragment>', 'outgoingLight += vec3(1., 0.96, 0.9) * uNight * 0.9;\n#include <opaque_fragment>'); };
  const rot = -Math.atan2(HALL.s, HALL.c), one = (u, v, a) => { const [x, z] = toWorld(u, v); return new THREE.PlaneGeometry(25, 1.56).rotateY(a + rot).translate(x, 11.35, z); };
  const mesh = new THREE.Mesh(mergeGeometries([one(60.75, -1, Math.PI / 2), one(-58.75, 1, -Math.PI / 2)]), m); mesh.name = 'napis dworca'; return mesh;
}

export default function dworzec({ propMaterial, lampMaterial, worldUniforms }) {
  const { U, V, PV } = HALL, pos = [], nor = [], col = [];
  const W = ([u, y, v]) => { const [x, z] = toWorld(u, v); return [x, y, z]; };
  // Jedna normalna na czworokąt (iloczyn przekątnych), żeby zwichrowane płyty nie dzieliły się w cieniowaniu na trójkąty.
  const quad = (a, b, c, d, k) => {
    const [A, B, C, D] = [a, b, c, d].map(W), p = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], q = [D[0] - B[0], D[1] - B[1], D[2] - B[2]];
    const m = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], L = Math.hypot(...m) || 1;
    for (const v of [A, B, C, A, C, D]) { pos.push(...v); nor.push(m[0] / L, m[1] / L, m[2] / L); col.push(...k); }
  };
  // Dwustronny czworokąt: spód dachu widać z ziemi, wierzch z lotu.
  const strip = (pa, pb, k) => { for (let i = 0; i < pa.length - 1; i++) { quad(pa[i], pb[i], pb[i + 1], pa[i + 1], k); } };
  const S = Array.from({ length: 41 }, (_, i) => { const q = i / 20 - 1; return q * V; }), N = 33;
  const TOPC = [0.50, 0.51, 0.52], SOFF = [0.78, 0.78, 0.75], FACE = [0.60, 0.60, 0.57], WHITE = [0.84, 0.84, 0.82], RIB = [0.33, 0.34, 0.34];
  const us = Array.from({ length: N + 1 }, (_, i) => -U + (2 * U * i) / N);
  for (let i = 0; i < N; i++) {
    const a = us[i], b = us[i + 1], sh = 1 - 0.05 * (i % 2);
    strip(S.map((v) => [b, soffit(v), v]), S.map((v) => [a, soffit(v), v]), SOFF.map((c) => c * sh));
    strip(S.map((v) => [a, roofTop(v), v]), S.map((v) => [b, roofTop(v), v]), TOPC.map((c) => c * (1 - 0.07 * (i % 3 === 0))));
    // żebra spodu
    if (i) { const w = 0.11; strip(S.map((v) => [a + w, soffit(v) - 0.16, v]), S.map((v) => [a - w, soffit(v) - 0.16, v]), RIB); for (const e of [w, -w]) strip(S.map((v) => [a + e, soffit(v) - 0.16 * (e > 0), v]), S.map((v) => [a + e, soffit(v) - 0.16 * (e < 0), v]), RIB); }
  }
  for (const s of [-1, 1]) { // długie okapy: biały pas, cień szczeliny, attyka wychylona na zewnątrz
    const e = s * V, y0 = soffit(V), P = (u, y, v) => [u, y, v], L = s > 0 ? -U : U, R = -L;
    const face = (yA, oA, yB, oB, k) => quad(P(L, yA, e + s * oA), P(R, yA, e + s * oA), P(R, yB, e + s * oB), P(L, yB, e + s * oB), k);
    face(y0 - 0.1, 0.05, y0 + 1.75, 0.05, WHITE); face(y0 + 1.75, -0.5, y0 + 2.05, -0.5, [0.05, 0.055, 0.06]); face(y0 + 2.05, 0.1, 18.75, 0.95, FACE);
    quad(P(L, 18.75, e + s * 0.95), P(R, 18.75, e + s * 0.95), P(R, roofTop(V) - 0.05, e - s * 1.2), P(L, roofTop(V) - 0.05, e - s * 1.2), TOPC);
    quad(P(L, y0 + 1.75, e + s * 0.05), P(R, y0 + 1.75, e + s * 0.05), P(R, y0 + 1.75, e - s * 0.5), P(L, y0 + 1.75, e - s * 0.5), WHITE);
    quad(P(R, y0 + 2.05, e + s * 0.1), P(L, y0 + 2.05, e + s * 0.1), P(L, y0 + 2.05, e - s * 0.5), P(R, y0 + 2.05, e - s * 0.5), FACE);
  }
  for (const s of [-1, 1]) { // szczyty: pas między łukiem spodu a krawędzią dachu, z jaśniejszymi płytami nad filarami
    const lip = (v) => roofTop(v) + 0.75 * Math.max(0, (Math.abs(v) - 30) / 13), o = 1.5, pa = S.map((v) => [s * U, soffit(v), v]), pb = S.map((v) => [s * (U + o), lip(v), v]);
    s > 0 ? strip(pa, pb, FACE) : strip(pb, pa, FACE);
    const inn = S.map((v) => [s * (U - 0.5), roofTop(v) - 0.03, v]); s > 0 ? strip(pb, inn, TOPC) : strip(inn, pb, TOPC);
    for (const pv of [-PV, PV]) { const g = Math.sign(pv), f = 0.05, lo = soffit(pv), q = [[s * (U + f), lo, pv + g * -1.1], [s * (U + f), lo, pv + g * 1.1], [s * (U + o + f), lip(pv + g * 5.2) - 0.05, pv + g * 5.2], [s * (U + o + f), lip(pv + g * 2.4) - 0.05, pv + g * 2.4]]; (s * g > 0 ? quad(...q, [0.70, 0.70, 0.67]) : quad(q[3], q[2], q[1], q[0], [0.70, 0.70, 0.67])); }
  }
  const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); roof.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); roof.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const mat = propMaterial.clone(); mat.side = THREE.DoubleSide; mat.shadowSide = THREE.DoubleSide;
  const m = new THREE.Mesh(roof, mat); m.name = 'dach Dworca Centralnego'; m.castShadow = m.receiveShadow = true;

  const parts = [], glow = [], rot = -Math.atan2(HALL.s, HALL.c), put = (g, u, y, v) => { const [x, z] = toWorld(u, v); return g.rotateY(rot).translate(x, y, z); };
  // Oprawy pod dachem nad ścianą hali i na szczytach.
  for (const v of [-24.2, 24.2]) for (let u = -60; u <= 60; u += 6) glow.push(paint(put(new THREE.BoxGeometry(1.6, 0.06, 0.18), u, soffit(v) - 0.35, v * 1.12), 3, 2.9, 2.7));
  // Żółte wiaty: pas słupów, wygięte wsporniki i szklane pokrycie.
  const Y = [0.86, 0.55, 0.06];
  for (const [a, b, , d] of PLATFORMS) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.hypot(d[0] - a[0], d[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, vx = (d[0] - a[0]) / w, vz = (d[1] - a[1]) / w, ang = -Math.atan2(uz, ux), side = -uz * vx + ux * vz > 0 ? 1 : -1;
    const at = (g, s, t) => g.rotateY(ang).translate(a[0] + ux * s + vx * t, 0, a[1] + uz * s + vz * t), arc = (t) => 3.35 + 1.0 * Math.sin((t / w) * Math.PI * 0.62 + 0.35);
    const K = 6, seg = (t0, t1) => [arc(t0), arc(t1), Math.hypot(t1 - t0, arc(t1) - arc(t0)), Math.atan2(arc(t1) - arc(t0), t1 - t0)];
    for (let k = 0; k < K; k++) {
      const t0 = (k / K) * w, t1 = ((k + 1) / K) * w, [y0, y1, l, p] = seg(t0, t1), my = (y0 + y1) / 2;
      parts.push(paint(at(new THREE.BoxGeometry(L, 0.03, l).rotateX(-p * side).translate(0, my + 0.16, 0), L / 2, (t0 + t1) / 2), 0.46, 0.56, 0.60));
      for (let s = 1.5; s < L; s += 3) parts.push(paint(at(new THREE.BoxGeometry(0.12, 0.22, l + 0.04).rotateX(-p * side).translate(0, my, 0), s, (t0 + t1) / 2), ...Y));
    }
    for (const t of [0.05, w * 0.5, w - 0.05]) parts.push(paint(at(new THREE.BoxGeometry(L, 0.2, 0.12).translate(0, arc(t) - 0.02, 0), L / 2, t), ...Y));
    for (let s = 4.5; s < L; s += 9) { parts.push(paint(at(new THREE.CylinderGeometry(0.11, 0.13, 3.9, 8).translate(0, 1.95, 0), s, w * 0.5), 0.42, 0.44, 0.46)); glow.push(paint(at(new THREE.BoxGeometry(1.4, 0.05, 0.14).translate(0, 3.85, 0), s + 3, w * 0.5), 3, 2.9, 2.6)); }
  }
  const props = new THREE.Mesh(mergeGeometries(parts), propMaterial); props.castShadow = props.receiveShadow = true;
  return [m, props, new THREE.Mesh(mergeGeometries(glow), lampMaterial), letters(worldUniforms)];
}
