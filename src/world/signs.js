import * as THREE from 'three';
import { NOISE } from './noise.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { worldUniforms } from './shared.js';
import { paint, box, propMaterial } from './parts.js';
import { made } from './przedmioty.js';
import { buildShops } from './shopfront.js';
import { readyWall } from './gotowe.js';

// Lokale rysuje shopfront.js; tutaj jest poświata na chodniku oraz bramy, drzwi i tabliczki z numerami.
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
  made('kamien', mergeGeometries([...JAMB(2.2, 0.26, 0.12, 0.46, 0.42, 0.35, 0.16), paint(box(0.3, 0.13, 0.22, 0, 1.05, -0.11), 0.52, 0.48, 0.40), ...[-1.23, 1.23].map((x) => paint(box(0.32, 0.16, 0.18, x, 0.08, -0.09), 0.30, 0.28, 0.25))])),
  made('beton', mergeGeometries([...JAMB(1.7, 0.16, 0.08, 0.34, 0.33, 0.31), paint(box(2.5, 0.05, 1.05, 0, 1.13, -0.525), 0.42, 0.42, 0.41), paint(box(2.52, 0.02, 1.07, 0, 1.165, -0.53), 0.13, 0.13, 0.14)])),
  made('lakier', mergeGeometries([...JAMB(1.15, 0.07, 0.04, 0.24, 0.24, 0.23), paint(box(1.6, 0.012, 0.75, 0, 1.12, -0.375), 0.22, 0.23, 0.24), ...[-0.72, 0.72].map((x) => paint(box(0.03, 0.1, 0.6, x, 1.08, -0.3), 0.10, 0.10, 0.11))]))];
const LAMP = [0.9, 0.84, 0.66], CALL = made('stal', mergeGeometries([paint(box(0.15, 0.3, 0.035, 0, 1.46, -0.018), 0.40, 0.41, 0.42), paint(box(0.10, 0.05, 0.01, 0, 1.55, -0.04), 0.06, 0.07, 0.08), ...[1.36, 1.41, 1.46].flatMap((y) => [-0.035, 0, 0.035].map((x) => paint(box(0.022, 0.03, 0.01, x, y, -0.04), 0.62, 0.62, 0.60)))]));
const NAME = 'Śródmieście', PW = 112, PH = 84, PC = 18, PR = 24, plates = { map: new Map(), c: null, t: null, m: null };
// Numer domu → pole wspólnej tekstury (maska: jasne litery); kolejne kafle dorysowują swoje tabliczki.
function plateCell(ad) {
  if (!plates.c) {
    plates.c = document.createElement('canvas'); plates.c.width = PW * PC; plates.c.height = PH * PR; plates.x = plates.c.getContext('2d'); plates.x.fillStyle = '#000'; plates.x.fillRect(0, 0, plates.c.width, plates.c.height); plates.x.fillStyle = '#fff'; plates.x.textAlign = 'center'; plates.x.textBaseline = 'middle';
    plates.t = new THREE.CanvasTexture(plates.c); plates.t.format = THREE.RedFormat; plates.t.userData.zmienna = true; plates.t.anisotropy = 8; plates.m = new THREE.MeshLambertMaterial();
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
// Skrzydła bramy kamienicy z meble.dat (wysoka i ultra, z bliska). Dalej i na niższych stoi samo skrzydło z shadera elewacji, więc stary model to pusty trójkąt.
const LEAF = readyWall('gate', paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(9, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(9, 3)), 0)), WOODS = ['#5b4433', '#46352a', '#35433a', '#4b2f2b', '#3c3a38', '#6b5a48'].map((c) => new THREE.Color(c));
// Stare malowane drewno: słoje przebijające spod farby, wytarcia wokół klamki i na krawędziach, zabrudzony i odbity dół. Okucia (ciemne w wierzchołkach) zostają gładkie.
const wood = new THREE.MeshLambertMaterial({ vertexColors: true }); wood.customProgramCacheKey = () => 'skrzydla-bram';
wood.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vD;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vD = vec4(position.x, position.y, color.r, 0.);
    #ifdef USE_INSTANCING
      vD.y *= length(instanceMatrix[1].xyz); vD.w = fract(instanceMatrix[3].x * 0.371 + instanceMatrix[3].z * 0.173) * 40.;
    #endif`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vD; ${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
    if (vD.z > 0.5) { vec2 p = vD.xy + vD.w; float px = max(length(dFdx(vD.xy)), length(dFdy(vD.xy))), near = 1. - smoothstep(0.004, 0.016, px), warp = nVal(p * vec2(3., 0.7)) * 0.10;
      float grain = nVal(vec2((p.x + warp) * 46., p.y * 1.7)) * 0.6 + nVal(vec2((p.x + warp) * 130., p.y * 4.5)) * 0.4, crack = smoothstep(0.045, 0.0, abs(nVal(vec2((p.x + warp) * 21., p.y * 0.9)) - 0.5)) * smoothstep(0.55, 0.8, nVal(p * vec2(9., 1.3)));
      diffuseColor.rgb *= mix(0.94, 0.72 + 0.44 * grain, near) * (0.98 + 0.26 * nFbm(p * 1.7)) * (1. - 0.45 * crack * near);
      float hand = exp(-dot((vD.xy - vec2(0., 1.12)) * vec2(3.4, 2.1), (vD.xy - vec2(0., 1.12)) * vec2(3.4, 2.1))), age = fract(vD.w * 0.71), bare = smoothstep(0.80, 0.86, nFbm(p * vec2(17., 5.)) * 0.62 + nVal(p * vec2(60., 9.)) * 0.20 + 0.12 * age + 0.17 * hand + 0.24 * smoothstep(0.35, 0., vD.y)) * mix(0.4, 1., near); // starsze skrzydła są bardziej zdarte, najpierw u dołu i przy klamce
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.145, 0.095) * (0.6 + 0.8 * grain), 0.55 * bare); diffuseColor.rgb *= mix(0.52, 1., smoothstep(0.0, 0.42 + 0.25 * nVal(p * vec2(5., 0.)), vD.y)); }`);
};
const PLATE = new THREE.PlaneGeometry(0.52, 0.39).rotateY(Math.PI).translate(0, 0, -0.045);
function buildDoors(list) {
  const out = [], o = new THREE.Object3D(), half = [0, 1.1, 0.85, 0.575], jamb = [0, 0.26, 0.16, 0.07];
  const put = (g, mat, l, at, f) => { const m = new THREE.InstancedMesh(g, mat, l.length); l.forEach((d, i) => { o.scale.set(1, 1, 1); o.rotation.set(0, -d.a, 0); f(d, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = { at, near: g, far: null }; out.push(m); return m; };
  const beside = (d, s, y) => { const k = s * (half[d.door] + jamb[d.door] + (y ? 0.36 : 0.2)); o.position.set(d.x + Math.cos(d.a) * k, y, d.z + Math.sin(d.a) * k); };
  for (const k of [1, 2, 3]) { const l = list.filter((d) => d.door === k); if (l.length) put(DOOR[k], propMaterial, l, 260, (d, i, m) => { o.position.set(d.x, 0, d.z); o.scale.set(1, d.h, 1); const t = 0.82 + ((d.tint * 37) % 1) * 0.3; m.setColorAt(i, new THREE.Color(t, t, t)); }).castShadow = true; }
  const gates = list.filter((d) => d.door === 1); if (gates.length) put(LEAF.near, wood, gates, 45, (d, i, m) => { o.position.set(d.x, 0, d.z); o.scale.set(1, d.h, 1); m.setColorAt(i, WOODS[Math.floor(((d.tint * 53) % 1) * WOODS.length)]); }).name = 'skrzydła bram';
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

// all: {x, z, a, name, W, d, H, F, era, wall, row} – lokale (patrz shopSpans w buildings.js) i {door, x, z, a, ad, h} – wejścia; names: [napis, kolor, znak, wnętrze]
export function buildSigns(all, names) {
  if (!all.length || typeof document === 'undefined') return [];
  const doors = all.filter((s) => s.door), list = all.filter((s) => !s.door), extra = doors.length ? buildDoors(doors) : [];
  if (!list.length) return extra;
  const o = new THREE.Object3D(), light = new THREE.InstancedMesh(HALF, glow, list.length); // szerokość plamy światła zależy od szerokości lokalu
  list.forEach((q, i) => { o.position.set(q.x, 0, q.z); o.rotation.set(0, -q.a, 0); o.scale.set(q.W / 1.7, 1, 1); o.updateMatrix(); light.setMatrixAt(i, o.matrix); });
  light.renderOrder = 5; light.computeBoundingSphere(); light.userData.lod = { at: 200, near: HALF, far: null };
  return [...buildShops(list, names), light, ...extra];
}
