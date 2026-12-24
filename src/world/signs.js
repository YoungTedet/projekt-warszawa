import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { worldUniforms } from './shared.js';
import { paint, box, propMaterial } from './parts.js';
import { LOOK, ICON, SIGN } from '../data/shops.js';

// Witryny, szyldy i markizy lokali. Napisy to jedna tekstura jednokanałowa (maska), a kolory niesie instancja.
const COLS = 10, CW = 384, CH = 72, FONT = ['600 40px Georgia, serif', '700 38px "Helvetica Neue", Arial, sans-serif', 'italic 600 41px Georgia, serif', '600 39px "Avenir Next", Futura, sans-serif'];
const COLOR = LOOK.map((l) => l.map((c) => new THREE.Color(c)));
let board = null;

const ICONS = { // rysowane kodem, bez cudzych znaków
  [ICON.TOAD]: (x) => { x.beginPath(); x.ellipse(0, 6, 25, 17, 0, 0, 7); x.arc(-14, -10, 10, 0, 7); x.arc(14, -10, 10, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(-14, -11, 5, 0, 7); x.arc(14, -11, 5, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.beginPath(); x.arc(0, 2, 13, 0.35, 2.8); x.stroke(); },
  [ICON.CUP]: (x) => { x.beginPath(); x.moveTo(-18, -8); x.lineTo(12, -8); x.lineTo(7, 20); x.lineTo(-13, 20); x.fill(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); x.arc(13, 3, 8, -1.4, 1.6); x.stroke(); x.lineWidth = 3; for (const k of [-10, 3]) { x.beginPath(); x.moveTo(k, -14); x.quadraticCurveTo(k + 6, -19, k, -25); x.stroke(); } },
  [ICON.CROSS]: (x) => { x.fillRect(-7, -21, 14, 42); x.fillRect(-21, -7, 42, 14); },
};
function makeBoard(names) {
  const rows = Math.ceil(names.length / COLS), c = document.createElement('canvas'); c.width = COLS * CW; c.height = rows * CH;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle';
  names.forEach(([n, look, icon], i) => {
    const X = (i % COLS) * CW, Y = Math.floor(i / COLS) * CH, pad = icon ? 62 : 0; x.fillStyle = '#fff'; x.font = FONT[(i + look) % FONT.length];
    const k = Math.min(1, (CW - 34 - pad) / x.measureText(n).width), w = x.measureText(n).width * k;
    x.save(); x.translate(X + CW / 2 + pad / 2, Y + CH / 2 + 2); x.scale(k, k); x.fillText(n, 0, 0); x.restore();
    if (icon) { x.save(); x.translate(X + CW / 2 - w / 2 - 8, Y + CH / 2); ICONS[icon](x); x.restore(); }
  });
  const t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.anisotropy = 8;
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tText: { value: t }, uLamps: worldUniforms.uLamps });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float iCell; attribute vec3 iBg, iFg; varying vec3 vBg, vFg; varying vec2 vT; varying float vFace;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFace = normal.z < -0.5 ? 1. : 0.; vBg = iBg; vFg = iFg; vT = (vec2(mod(iCell, ${COLS}.), ${rows - 1}. - floor(iCell / ${COLS}.)) + clamp(uv, 0.01, 0.99)) / vec2(${COLS}., ${rows}.);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tText; uniform float uLamps; varying vec3 vBg, vFg; varying vec2 vT; varying float vFace;')
      .replace('#include <color_fragment>', 'float ink = texture2D(tText, vT).r * vFace; diffuseColor.rgb = mix(vBg, vFg, ink);')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (0.10 + uLamps * mix(0.28, 1.1, ink) * vFace);\n#include <opaque_fragment>');
  };
  return m;
}
const BOARD = new THREE.BoxGeometry(SIGN.w, SIGN.h, 0.26).translate(0, SIGN.front + SIGN.h / 2, -0.13);

// Witryna: rama w kolorze lokalu, okno i drzwi. Kod koloru (0,3,0) oznacza szybę, za którą shader rysuje wnętrze.
const FW = SIGN.w, FH = SIGN.front, pane = (w, h, x, y) => paint(new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(x, y, -0.171), 0, 3, 0);
const FRONT = mergeGeometries([paint(box(FW, FH, 0.17, 0, FH / 2, -0.085), 1), pane(1.86, 2.0, -0.52, 1.52), pane(0.86, 2.3, 1.02, 1.3), paint(box(0.04, 0.5, 0.07, 0.68, 1.15, -0.2), 0.7), paint(box(1.96, 0.06, 0.1, -0.52, 0.48, -0.19), 0.45)]);
const front = new THREE.MeshLambertMaterial({ vertexColors: true });
front.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, { uLamps: worldUniforms.uLamps, uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 iShop; flat varying vec2 vShop; flat varying float vPane; varying vec3 vL, vV;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShop = iShop; vPane = color.g > 2. ? 1. : 0.; vL = position; vV = transpose(mat3(instanceMatrix)) * ((instanceMatrix * vec4(position, 1.)).xyz - cameraPosition);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float uLamps; uniform vec3 uSkyTop, uSkyLow; flat varying vec2 vShop; flat varying float vPane; varying vec3 vL, vV;
    float sh1(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 goods(vec2 p, float s){ float row = floor(p.y / 0.42), fy = fract(p.y / 0.42), u = p.x / 0.12 + row * 3.7; vec2 c = vec2(floor(u / 5.) + s * 53., row + s * 91.); float h = sh1(c), fx = fract(u), w = fwidth(u); // towar stoi blokami po kilka takich samych
      vec3 k = h < 0.2 ? vec3(0.62, 0.16, 0.12) : h < 0.36 ? vec3(0.78, 0.60, 0.18) : h < 0.5 ? vec3(0.24, 0.42, 0.20) : h < 0.62 ? vec3(0.20, 0.34, 0.55) : h < 0.8 ? vec3(0.80, 0.77, 0.70) : vec3(0.50, 0.33, 0.20);
      float hgt = 0.45 + 0.35 * fract(h * 7.); vec3 item = fy > 0.1 + hgt * 0.3 && fy < 0.1 + hgt * 0.65 ? mix(k, vec3(0.88), 0.55) : k; item *= mix(smoothstep(0., 0.12, min(fx, 1. - fx)) * 0.5 + 0.5, 0.85, clamp(w * 2., 0., 1.));
      return fy < 0.1 ? (fract(u / 5.) < 0.35 && fy > 0.02 ? vec3(0.80, 0.76, 0.42) : vec3(0.55, 0.53, 0.50)) : fy < 0.1 + hgt ? item : vec3(0.13, 0.12, 0.11); }
    vec3 bar(vec2 p, float s){ if (p.y < 1.08) return mix(vec3(0.30, 0.17, 0.09), vec3(0.16, 0.10, 0.06), step(0.93, fract(p.x / 0.5))); if (p.y < 1.14) return vec3(0.62, 0.52, 0.40);
      vec2 q = vec2(fract(p.x / 1.05 + s), (p.y - 1.75) / 0.6); if (q.x > 0.1 && q.x < 0.9 && q.y > 0. && q.y < 1.) { float r = floor(q.y * 6.); return mix(vec3(0.05, 0.06, 0.055), vec3(0.75, 0.72, 0.62), step(0.45, fract(q.y * 6.)) * step(q.x, 0.35 + 0.45 * sh1(vec2(r, floor(p.x / 1.05 + s)))) * step(0.18, q.x)); }
      return mix(vec3(0.45, 0.30, 0.20), vec3(0.62, 0.56, 0.46), step(0.5, s)); }
    vec3 office(vec2 p, float s){ if (p.y < 1.0 && abs(p.x) < 1.1) return vec3(0.55, 0.52, 0.48); vec2 q = abs(p - vec2(0.35 * (s - 0.5), 1.75)) / vec2(0.62, 0.42); return max(q.x, q.y) < 1. ? 0.4 + 0.35 * cos(6.2832 * (s + vec3(0., 0.3, 0.6))) : vec3(0.74, 0.72, 0.68); }`)
    .replace('#include <opaque_fragment>', `if (vPane > 0.5) {
        vec3 d = normalize(vV); vec3 dd = vec3(abs(d.x) < 1e-3 ? 1e-3 : d.x, abs(d.y) < 1e-3 ? 1e-3 : d.y, max(d.z, 0.03)), p = vec3(vL.xy, 0.);
        float tx = ((dd.x > 0. ? 1.6 : -1.6) - p.x) / dd.x, ty = ((dd.y > 0. ? 2.72 : 0.1) - p.y) / dd.y, tz = 3.2 / dd.z, t = min(tx, min(ty, tz)); vec3 h = p + dd * t; vec3 c;
        if (t == ty) c = dd.y > 0. ? (abs(fract(h.z / 1.1) - 0.5) < 0.1 && abs(h.x) < 1.1 ? vec3(2.6, 2.4, 2.) : vec3(0.55, 0.53, 0.50)) : mix(vec3(0.40, 0.33, 0.26), vec3(0.34, 0.27, 0.20), step(0.5, fract(h.x / 0.4)));
        else { vec2 q = t == tz ? h.xy : vec2(h.z + 7., h.y); c = vShop.x < 0.5 ? goods(q, vShop.y) : vShop.x < 1.5 ? (t == tz ? bar(q, vShop.y) : vec3(0.42, 0.31, 0.22)) : (t == tz ? office(q, vShop.y) : vec3(0.70, 0.68, 0.64)); }
        c *= (1.05 - 0.16 * h.z) * mix(vec3(0.42), vec3(1.15, 1., 0.78), uLamps);
        float F = 0.05 + 0.75 * pow(1. - clamp(-dot(d, vec3(0., 0., -1.)), 0., 1.), 4.); vec3 sky = mix(uSkyLow, uSkyTop, clamp(d.y * 2. + 0.2, 0., 1.)) * 0.8;
        outgoingLight = c * (1. - F) + sky * F;
      }
      #include <opaque_fragment>`);
};

// Markiza: skośny daszek z frędzlą, 1 m szerokości wzdłuż x, wysięg w stronę −z.
const AWNING = (() => {
  const g = new THREE.BufferGeometry(), a = [-0.5, 0.0, 0], b = [0.5, 0.0, 0], c = [0.5, -0.45, -1.25], d = [-0.5, -0.45, -1.25], e = [0.5, -0.65, -1.25], f = [-0.5, -0.65, -1.25], q = (A, B, C, D) => [...A, ...B, ...C, ...A, ...C, ...D];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...q(a, b, c, d), ...q(d, c, e, f)], 3)); g.computeVertexNormals(); return g;
})();
const awning = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
awning.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvS = (position.x + 0.5) * ${(SIGN.w * 2.6).toFixed(2)};`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat w = fwidth(vS); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.84, 0.78), mix(smoothstep(0.5 - w, 0.5 + w, abs(fract(vS) - 0.5) * 2.), 0.5, smoothstep(0.3, 1., w)));');
};
const CLOTH = ['#8c2f2b', '#2f5a48', '#2b4468', '#b5702c', '#5a5f63'].map((c) => new THREE.Color(c));

// Nocna poświata z witryny na chodniku.
const glow = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: worldUniforms.uLamps },
  vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position.x * 3.1, 0., position.z * 3.6, 1.); }',
  fragmentShader: 'varying vec2 p; uniform float uLamps; void main(){ if (uLamps < 0.01) discard; gl_FragColor = vec4(vec3(1., 0.80, 0.52) * pow(max(0., 1. - length(p)), 1.5) * 0.34 * uLamps, 1.); }' });
const HALF = new THREE.CircleGeometry(1, 16, 0, Math.PI).rotateX(-Math.PI / 2);

// Bramy i drzwi: obramienie, stopień, daszek, domofon z lampką i tabliczka z numerem. Samo skrzydło rysuje shader elewacji.
// Miary jak w cityWall (facade.js): brama kamienicy 2,2 m, drzwi bloku 1,7 m, drzwi od podwórka 1,15 m; wysokość otworu niesie skala y.
const JAMB = (w, t, d, r, g, b, cap = 0) => [...[-1, 1].map((s) => paint(box(t, 1, d, s * (w + t) / 2, 0.5, -d / 2), r, g, b)), paint(box(w + 2 * t, 0.09, d + 0.02, 0, 1.045, -(d + 0.02) / 2), r, g, b), ...(cap ? [paint(box(w + 2 * t + 0.24, 0.045, d + cap, 0, 1.112, -(d + cap) / 2), r * 1.08, g * 1.08, b * 1.08)] : [])];
const DOOR = [null,
  mergeGeometries([...JAMB(2.2, 0.26, 0.12, 0.46, 0.42, 0.35, 0.16), paint(box(0.3, 0.13, 0.22, 0, 1.05, -0.11), 0.52, 0.48, 0.40), ...[-1.23, 1.23].map((x) => paint(box(0.32, 0.16, 0.18, x, 0.08, -0.09), 0.30, 0.28, 0.25))]),
  mergeGeometries([...JAMB(1.7, 0.16, 0.08, 0.34, 0.33, 0.31), paint(box(2.5, 0.05, 1.05, 0, 1.13, -0.525), 0.42, 0.42, 0.41), paint(box(2.52, 0.02, 1.07, 0, 1.165, -0.53), 0.13, 0.13, 0.14)]),
  mergeGeometries([...JAMB(1.15, 0.07, 0.04, 0.24, 0.24, 0.23), paint(box(1.6, 0.012, 0.75, 0, 1.12, -0.375), 0.22, 0.23, 0.24), ...[-0.72, 0.72].map((x) => paint(box(0.03, 0.1, 0.6, x, 1.08, -0.3), 0.10, 0.10, 0.11))])];
const LAMP = [0.9, 0.84, 0.66], CALL = mergeGeometries([paint(box(0.15, 0.3, 0.035, 0, 1.46, -0.018), 0.40, 0.41, 0.42), paint(box(0.10, 0.05, 0.01, 0, 1.55, -0.04), 0.06, 0.07, 0.08), ...[1.36, 1.41, 1.46].flatMap((y) => [-0.035, 0, 0.035].map((x) => paint(box(0.022, 0.03, 0.01, x, y, -0.04), 0.62, 0.62, 0.60)))]);
const NAME = 'Śródmieście', PW = 112, PH = 84, PC = 18, PR = 24, plates = { map: new Map(), c: null, t: null, m: null };
// Numer domu → pole wspólnej tekstury (maska: jasne litery); kolejne kafle dorysowują swoje tabliczki.
function plateCell(ad) {
  if (!plates.c) {
    plates.c = document.createElement('canvas'); plates.c.width = PW * PC; plates.c.height = PH * PR; plates.x = plates.c.getContext('2d'); plates.x.fillStyle = '#000'; plates.x.fillRect(0, 0, plates.c.width, plates.c.height); plates.x.fillStyle = '#fff'; plates.x.textAlign = 'center'; plates.x.textBaseline = 'middle';
    plates.t = new THREE.CanvasTexture(plates.c); plates.t.format = THREE.RedFormat; plates.t.anisotropy = 8; plates.m = new THREE.MeshLambertMaterial();
    plates.m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tText: { value: plates.t }, uLamps: worldUniforms.uLamps });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float iCell; varying vec2 vT, vP;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = uv; vT = (vec2(mod(iCell, ${PC}.), ${PR - 1}. - floor(iCell / ${PC}.)) + clamp(uv, 0.02, 0.98)) / vec2(${PC}., ${PR}.);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tText; uniform float uLamps; varying vec2 vT, vP;')
        .replace('#include <color_fragment>', 'float ink = texture2D(tText, vT).r; diffuseColor.rgb = mix(vP.y < 0.17 ? vec3(0.50, 0.02, 0.025) : vec3(0.012, 0.035, 0.20), vec3(0.88), ink);')
        .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uLamps * 0.35;\n#include <opaque_fragment>');
    };
  }
  if (!plates.map.has(ad)) {
    const i = plates.map.size % (PC * PR), x = plates.x, X = (i % PC) * PW + PW / 2, Y = Math.floor(i / PC) * PH, [street, no] = ad.split('|'), fit = (t, w) => { const k = Math.min(1, w / x.measureText(t).width); return k; };
    const put = (t, y, w) => { const k = fit(t, w); x.save(); x.translate(X, Y + y); x.scale(k, 1); x.fillText(t, 0, 0); x.restore(); };
    x.font = '600 14px "Helvetica Neue", Arial, sans-serif'; put(street, 13, PW - 12); x.font = '700 46px "Helvetica Neue", Arial, sans-serif'; put(no, 45, PW - 16); x.font = '500 10px "Helvetica Neue", Arial, sans-serif'; put(NAME, 77.5, PW - 12);
    plates.map.set(ad, i); plates.t.needsUpdate = true;
  }
  return plates.map.get(ad);
}
const PLATE = new THREE.PlaneGeometry(0.52, 0.39).rotateY(Math.PI).translate(0, 0, -0.045);
function buildDoors(list) {
  const out = [], o = new THREE.Object3D(), half = [0, 1.1, 0.85, 0.575], jamb = [0, 0.26, 0.16, 0.07];
  const put = (g, mat, l, at, f) => { const m = new THREE.InstancedMesh(g, mat, l.length); l.forEach((d, i) => { o.scale.set(1, 1, 1); o.rotation.set(0, -d.a, 0); f(d, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = { at, near: g, far: null }; out.push(m); return m; };
  const beside = (d, s, y) => { const k = s * (half[d.door] + jamb[d.door] + (y ? 0.36 : 0.2)); o.position.set(d.x + Math.cos(d.a) * k, y, d.z + Math.sin(d.a) * k); };
  for (const k of [1, 2, 3]) { const l = list.filter((d) => d.door === k); if (l.length) put(DOOR[k], propMaterial, l, 260, (d, i, m) => { o.position.set(d.x, 0, d.z); o.scale.set(1, d.h, 1); const t = 0.82 + ((d.tint * 37) % 1) * 0.3; m.setColorAt(i, new THREE.Color(t, t, t)); }).castShadow = true; }
  const call = list.filter((d) => d.door !== 3 || d.tint > 0.35); if (call.length) put(CALL, propMaterial, call, 70, (d) => beside(d, 1, 0));
  const lamp = put(LAMPS, bulb, list, 240, (d) => { o.position.set(d.x, d.h * (d.door === 1 ? 0.97 : 1.09), d.z); if (d.door === 3) o.scale.setScalar(0.8); }); lamp.receiveShadow = false;
  const pl = list.filter((d) => d.ad);
  if (pl.length) { const cells = pl.map((d) => plateCell(d.ad)), g = PLATE.clone(); g.setAttribute('iCell', new THREE.InstancedBufferAttribute(new Float32Array(cells), 1)); put(g, plates.m, pl, 170, (d) => beside(d, -1, d.door === 1 ? Math.max(2.15, d.h + 0.08) : 2.15)); }
  return out;
}
// Lampka nad wejściem, zapalana razem z latarniami.
const LAMPS = mergeGeometries([paint(box(0.05, 0.05, 0.14, 0, 0.0, -0.07), 0.05), paint(new THREE.SphereGeometry(0.075, 8, 6).translate(0, -0.03, -0.17), ...LAMP)]);
const bulb = new THREE.MeshLambertMaterial({ vertexColors: true });
bulb.onBeforeCompile = (sh) => { sh.uniforms.uLamps = worldUniforms.uLamps; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps;').replace('#include <opaque_fragment>', 'outgoingLight += step(0.5, diffuseColor.r) * uLamps * vec3(1.6, 1.25, 0.75);\n#include <opaque_fragment>'); };

// list: {x, z, a, name} – lokale i {door, x, z, a, ad, h} – wejścia; names: [napis, kolor, znak, wnętrze]
export function buildSigns(all, names) {
  if (!all.length || typeof document === 'undefined') return [];
  const doors = all.filter((s) => s.door), list = all.filter((s) => !s.door), extra = doors.length ? buildDoors(doors) : [];
  if (!list.length) return extra;
  board ||= makeBoard(names);
  const put = (g, m, l, y, at, sx = 1) => {
    const G = g.clone(), M = new THREE.InstancedMesh(G, m, l.length), o = new THREE.Object3D();
    l.forEach((s, i) => { o.position.set(s.x, y, s.z); o.rotation.set(0, -s.a, 0); o.scale.set(sx, 1, 1); o.updateMatrix(); M.setMatrixAt(i, o.matrix); });
    M.receiveShadow = true; M.computeBoundingSphere(); M.userData.lod = { at, near: G, far: null }; return M;
  };
  const attr = (M, name, size, f) => M.geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), size));
  const boards = put(BOARD, board, list, 0, 300), fronts = put(FRONT, front, list, 0, 220);
  attr(boards, 'iCell', 1, (s) => [s.name]); attr(boards, 'iBg', 3, (s) => COLOR[names[s.name][1]][0].toArray()); attr(boards, 'iFg', 3, (s) => COLOR[names[s.name][1]][1].toArray());
  attr(fronts, 'iShop', 2, (s) => [names[s.name][3], Math.abs((s.x * 0.37 + s.z * 0.73) % 1)]);
  list.forEach((s, i) => { const [bg, fg] = COLOR[names[s.name][1]]; fronts.setColorAt(i, bg.getHSL({}).l > 0.6 ? fg : bg); });
  const light = put(HALF, glow, list, 0, 200); light.receiveShadow = false; light.renderOrder = 5;
  const out = [boards, fronts, light, ...extra], shade = list.filter((s) => names[s.name][3] === 1 && Math.abs(Math.floor(s.x + s.z)) % 5 < 3);
  if (shade.length) { const m = put(AWNING, awning, shade, SIGN.front + 0.02, 260, SIGN.w); shade.forEach((s, i) => m.setColorAt(i, CLOTH[Math.abs(Math.floor(s.x)) % CLOTH.length])); m.castShadow = true; out.push(m); }
  return out;
}
