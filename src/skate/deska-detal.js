// Dokładna deska gracza: gęsty blat ze śladami zużycia, śruby, wózki i kółka z łożyskiem. Kształty i rysunek własne.
// Rider bierze dokladna(boardModel()): podmienia nimi części prostej deski; przy niższych teksturach (uTex < 2) wracają proste. Reszta miasta ma prostą deskę.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { worldUniforms } from '../world/shared.js';

const HALF = 0.1025, STRAIGHT = 0.3, TIP = 0.105, BEND = 0.215;
// Wysokość blatu jak w prostej desce, tylko załamanie przy nosie i ogonie jest łagodne.
const rise = (z) => { const k = Math.max(0, Math.abs(z) - BEND); return ((k * k) / (k + 0.012)) * 0.36 * 1.063; };
const rows = (() => { const o = []; for (let i = 0; i <= 12; i++) { const q = (Math.PI / 2) * (1 - i / 12); o.push([-(STRAIGHT + TIP * Math.sin(q)), Math.cos(q)]); } for (let i = 1; i < 22; i++) o.push([-STRAIGHT + (2 * STRAIGHT * i) / 22, 1]); return [...o, ...o.slice(0, 13).reverse().map(([z, w]) => [-z, w])]; })();
const COLS = 12;

function blat(y, up) {
  const p = [], ix = []; for (const [z, w] of rows) for (let c = 0; c <= COLS; c++) { const x = HALF * w * ((c / COLS) * 2 - 1); p.push(x, y + rise(z) + x * x * 0.6, z); }
  for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < COLS; c++) { const a = r * (COLS + 1) + c, b = a + COLS + 1; if (up) ix.push(a, b, a + 1, a + 1, b, b + 1); else ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// Bok: zaokrąglony pasek siedmiu warstw; aWar = wysokość w grubości blatu, 0 spód, 1 góra.
function bok() {
  const ring = [...rows.map(([z, w]) => [HALF * w, z]), ...rows.slice(1, -1).reverse().map(([z, w]) => [-HALF * w, z])], n = ring.length, L = [0, 0.18, 0.5, 0.82, 1], p = [], h = [], ix = [];
  ring.forEach(([x, z], i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n]; let nx = b[1] - a[1], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nx * x + nz * z < 0) { nx = -nx; nz = -nz; } for (const t of L) { const o = 0.0014 * (1 - (2 * t - 1) ** 2); p.push(x + nx * o, rise(z) + x * x * 0.6 + 0.012 * t, z + nz * o); h.push(t); } });
  for (let i = 0; i < n; i++) for (let k = 0; k < L.length - 1; k++) { const a = i * L.length + k, b = ((i + 1) % n) * L.length + k; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aWar', new THREE.Float32BufferAttribute(h, 1)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const paint = (g, hex) => { const c = new THREE.Color(hex), q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; };
const join = (l) => mergeGeometries(l), cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);
const STAL = '#a9aeb4', CIEMNA = '#6d7278', GUMA = '#c8412f';

// Podstawa wózka: płytka, sworzeń, gumki. Siatka stoi w (0, −0,02, z), stąd przesunięcie o 0,02.
const podstawa = () => join([
  paint(new THREE.BoxGeometry(0.055, 0.006, 0.08).translate(0, 0.017, 0), STAL), paint(cyl(0.013, 0.016, 0.012, 12).translate(0, 0.008, 0), STAL),
  paint(cyl(0.0125, 0.0125, 0.009, 14).translate(0, -0.002, 0), GUMA), paint(cyl(0.0135, 0.0135, 0.002, 14).translate(0, -0.0075, 0), CIEMNA), paint(cyl(0.0045, 0.0045, 0.03, 8).translate(0, -0.02, 0), CIEMNA), paint(cyl(0.0072, 0.0072, 0.005, 6).translate(0, -0.036, 0), CIEMNA),
  ...[-1, 1].flatMap((a) => [-1, 1].map((b) => paint(cyl(0.0046, 0.0046, 0.0045, 6).translate(a * 0.0205, 0.0118, b * 0.027), CIEMNA))),
]);
// Oś: korpus zwężany ku kółkom, pręt i nakrętki. Siatka stoi w (0, −0,05, 0).
const os = () => {
  const arm = (s) => cyl(0.0085, 0.0145, 0.056, 10).rotateZ((-s * Math.PI) / 2).translate(s * 0.042, 0, 0);
  return join([paint(arm(1), STAL), paint(arm(-1), STAL), paint(cyl(0.017, 0.014, 0.024, 12).translate(0, 0.009, 0), STAL), paint(cyl(0.004, 0.004, 0.224, 8).rotateZ(Math.PI / 2), CIEMNA), ...[-1, 1].map((s) => paint(cyl(0.0066, 0.0066, 0.005, 6).rotateZ(Math.PI / 2).translate(s * 0.1085, 0, 0), CIEMNA))]);
};
// Kółko: [promień, od środka, barwa odcinka do następnego punktu]; łuk nadruku pokazuje, że się toczy.
function kolko() {
  const half = [[0.0042, 0.0125, CIEMNA], [0.0072, 0.0125, '#d4d7da'], [0.0074, 0.0118, '#2b6f8f'], [0.0102, 0.0118, '#d4d7da'], [0.0112, 0.0125, '#cfc3a0'], [0.0114, 0.0150, '#e9dfc2'], [0.0165, 0.0156, 'druk'], [0.0205, 0.0162, '#e9dfc2'], [0.0245, 0.0168, '#ddd1b0'], [0.0278, 0.0146, '#b9ad91'], [0.0290, 0.0108, '#9c927c']], parts = [];
  for (const s of [-1, 1]) for (let i = 0; i < half.length; i++) {
    const [r0, y0, c] = half[i], [r1, y1] = half[i + 1] ?? [r0, 0], N = 24, dr = r1 - r0, dy = (y1 - y0) * s, l = Math.hypot(dr, dy) || 1, p = [], n = [], col = [], k = new THREE.Color();
    for (let j = 0; j < N; j++) { const a = (j / N) * Math.PI * 2, b = ((j + 1) / N) * Math.PI * 2, v = (r, y, q) => { p.push(y, r * Math.cos(q), r * Math.sin(q)); n.push((dr / l) * s, (-dy / l) * s * Math.cos(q), (-dy / l) * s * Math.sin(q)); }, Q = [[r0, y0 * s, a], [r1, y1 * s, a], [r1, y1 * s, b], [r0, y0 * s, a], [r1, y1 * s, b], [r0, y0 * s, b]]; for (const e of s > 0 ? Q : [Q[0], Q[2], Q[1], Q[3], Q[5], Q[4]]) v(...e); k.set(c === 'druk' ? (j % 12 < 7 ? '#23262b' : '#e9dfc2') : c); for (let m = 0; m < 6; m++) col.push(k.r, k.g, k.b); }
    const g = new THREE.BufferGeometry(); for (const [name, d] of [['position', p], ['normal', n], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(d, 3)); parts.push(g);
  }
  return join(parts);
}
// Osiem śrub z krzyżakiem, wpuszczonych w papier.
const sruby = () => join([-0.205, 0.205].flatMap((z) => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => { const x = a * 0.0205, w = z + b * 0.027, y = 0.0123 + rise(w) + x * x * 0.6, t = 0.5 + a + b * 2 + z * 9; return [paint(cyl(0.0043, 0.0048, 0.0012, 12).translate(x, y, w), STAL), ...[0, Math.PI / 2].map((q) => paint(new THREE.BoxGeometry(0.0052, 0.0004, 0.0011).rotateY(q + t).translate(x, y + 0.0006, w), '#24262a'))]; }))));

const SZUM = `varying vec3 vDes; varying float vWar;
  float dH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float dV(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(dH(i), dH(i + vec2(1., 0.)), f.x), mix(dH(i + vec2(0., 1.)), dH(i + vec2(1., 1.)), f.x), f.y); }
  float dS(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); } // jak smoothstep, ale progi mogą maleć
  float dK(float x){ return x * x; }
  float dF(vec2 p){ return .55 * dV(p) + .3 * dV(p * 2.3 + 7.) + .15 * dV(p * 5.1 + 3.); }`;
// Odległość od brzegu blatu w metrach. Rysy po ślizgach biegną w poprzek deski, bo w tę stronę jedzie ona po murku.
const WSPOLNE = 'vec2 d = vDes.xz; float az = abs(d.y), px = max(length(dFdx(d)), length(dFdy(d))), gr = 1. - dS(.0006, .003, px), en = max(0., az - .3) / .105, brz = .1025 * sqrt(max(0., 1. - en * en)) - abs(d.x);';
const WZORY = {
  papier: `${WSPOLNE} float f = dF(d * 26.), st = exp(-dK((d.y + .17) / .062) - dK(d.x / .075)) + exp(-dK((d.y - .285) / .058) - dK(d.x / .075));
    vec3 c = vec3(.0145, .0155, .0175) * mix(1., .55 + .9 * dH(floor(d * 1500.)), gr); c = mix(c, vec3(.040, .037, .033), clamp(st * (.35 + .9 * f), 0., .75)); c = mix(c, vec3(.075, .070, .062), .35 * dS(.52, .8, dF(d * vec2(60., 14.) + 9.)));
    float sc = dS(.0045, .0005, brz - .0035 * f) + dS(.378, .403, az + .018 * (f - .5)); c = mix(c, vec3(.13, .115, .095), clamp(sc, 0., 1.) * .8);
    float ciecie = dS(.0011 + px, .0011, abs(d.y + .102 + d.x * .32)); c = mix(c, vec3(.42, .27, .13), ciecie * .85); diffuseColor.rgb = c;`,
  spod: `${WSPOLNE} float f = dF(d * 22.), w = dS(px, -px, length(d - vec2(0., -.035)) - .058), pas = step(.5, fract((d.x + d.y * .8) * 13.)) * dS(.055, .062, d.y) * dS(.150, .143, d.y);
    vec3 c = vec3(.62, .085, .045); c = mix(c, vec3(.82, .62, .36), w); c = mix(c, vec3(.030, .045, .085), w * step(d.y + .035, .006 * sin(d.x * 95.) + .010)); c = mix(c, vec3(.030, .045, .085), pas); c *= .86 + .28 * dF(d * vec2(8., 90.));
    float str = dV(vec2(d.y * 420., d.x * 11.)) * .6 + dV(vec2(d.y * 1100., d.x * 17. + 4.)) * .4, gdzie = dS(.150, .085, az) + dS(.245, .29, az) * dS(.375, .33, az) * .9, r = dS(.62, .50, str + .55 * (1. - gdzie) + .25 * (f - .5)) * dS(0., .3, gdzie);
    vec3 dre = vec3(.50, .33, .17) * (.75 + .5 * dF(d * vec2(18., 300.))); c = mix(c, dre, r * .9); c = mix(c, vec3(.10, .095, .09), .55 * dS(.70, .80, dV(vec2(d.y * 700. + 31., d.x * 7.))) * dS(.2, .8, gdzie));
    float kon = clamp(dS(.372, .398, az + .02 * (f - .5)) + dS(.0035, .0003, brz - .003 * f), 0., 1.); c = mix(c, dre * .8, kon); diffuseColor.rgb = c;`,
  bok: `${WSPOLNE} float w = floor(clamp(vWar, 0., .999) * 7.), f = dF(vec2(d.x + d.y, vWar * .02) * 70.), blisko = 1. - dS(.0008, .0035, px); vec3 c = mod(w, 2.) < .5 ? vec3(.56, .37, .19) : vec3(.40, .245, .115); if (w == 3.) c = vec3(.045, .22, .27); c = mix(vec3(.43, .29, .16), c, blisko) * (.8 + .4 * f);
    c = mix(c, vec3(.17, .145, .115), clamp(dS(.355, .40, az) * (.45 + .6 * f), 0., .85)); c = mix(c, vec3(.60, .42, .24), dS(.62, .8, dF(vec2(d.x - d.y, vWar * .1) * 38.)) * .5); diffuseColor.rgb = c;`,
};
// Wzór dokładany do materiału prostej deski. Wcześniejsze zmiany shadera (na przykład faktury materiałów) zostają i liczą się po nim.
function zuzyty(base, wzor) {
  const m = base.clone(), old = base.onBeforeCompile, key = base.customProgramCacheKey?.() ?? '';
  m.onBeforeCompile = function (sh, r) {
    old?.call(this, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${wzor === 'bok' ? 'attribute float aWar;' : ''} varying vec3 vDes; varying float vWar;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvDes = position; vWar = ${wzor === 'bok' ? 'aWar' : '0.'};`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${SZUM}`).replace('#include <color_fragment>', `#include <color_fragment>\n{ ${WZORY[wzor]} }`);
  }; m.customProgramCacheKey = () => `deska-gracza-${wzor}-${key.length > 60 ? 'x' : key}`; return m;
}

// g: grupa z boardModel(); kolejność części: wierzch, spód, bok, a w wózkach podstawa, oś, kółka.
export function dokladna(g) {
  const flat = g.children.filter((o) => o.isMesh), [top, bottom, rim, ...bases] = flat, metal = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#5a5d60' }), pu = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: '#26241f' }), swap = [];
  const add = (mesh, geometry, material) => swap.push({ mesh, stare: [mesh.geometry, mesh.material], nowe: [geometry, material] }), P = podstawa(), O = os(), K = kolko();
  add(top, blat(0.012, true), zuzyty(top.material, 'papier')); add(bottom, blat(0, false), zuzyty(bottom.material, 'spod')); add(rim, bok(), zuzyty(rim.material, 'bok')); for (const b of bases) add(b, P, metal);
  for (const t of g.children) if (/^truck/.test(t.name)) for (const o of t.children) o.name === 'wheel' ? add(o, K, pu) : add(o, O, metal);
  const S = new THREE.Mesh(sruby(), metal); S.name = 'śruby'; S.receiveShadow = true; g.add(S); let on = null;
  g.userData.detal = () => { const q = worldUniforms.uTex.value > 1.5; if (q === on) return; on = q; S.visible = q; for (const s of swap) [s.mesh.geometry, s.mesh.material] = q ? s.nowe : s.stare; }; g.userData.detal(); return g;
}
