import * as THREE from 'three';
import earcut from 'earcut';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FAR, WALLS, ROOFS, KINDS } from '../../config/far.js';
import { SolidBuilder, UNIT, joinSolids } from './far-mesh.js';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { GRASS_COLOR } from './grass.js';
import { pitchedRoof } from './details.js';
import { buildBuildings } from './buildings.js';
import { buildTrees } from './trees.js';
import { inRing } from '../geo/polygon.js';
import { buildFarLandmarks } from './far-landmarks.js';
import { sees } from './view.js';
import { layout } from './geometry.js';

// Dalekie tło: uproszczone miasto za granicą mapy szczegółowej, z pliku public/data/far.bin (scripts/build-far.mjs).
// Nie rzuca cieni do mapy cieni i nie ma kolizji. Cienie na ziemi to te same bryły rozpłaszczone wzdłuż promieni słońca.
const CELL = 250; // bok komórki drzew
const color = (l) => l.map((c) => new THREE.Color(c));
const WALL = color(WALLS), ROOF = color(ROOFS), BAY = [3.2, 2.7, 3.0, 5], FLOOR = [3.6, 3.1, 3.7, 4.5];
const GROUND = Object.fromEntries(Object.entries({ water: '#59655c', forest: '#38492a', park: GRASS_COLOR, grass: GRASS_COLOR, yard: '#4d5f39', sand: '#b7a988', pitch: '#7d7a5c', plaza: '#a29b90', road: '#727170', curb: '#b4afa5', rail: '#6f6a63', tram: '#8b8781' }).map(([k, v]) => [k, new THREE.Color(v)]));
const uniforms = { sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, uDisc: { value: 1 }, tMask: { value: null }, uShade: { value: new THREE.Color() }, uShadeOn: { value: 1 }, uDzielo: { value: new THREE.Vector3() } }; // uDzielo: przesunięcie układu far.bin i czy wycinać ulice w granicy (Stare Miasto)

// ---------- materiały ----------
const HEAD = `varying vec3 vP; uniform float uNight, uLamps; ${NOISE} float far1(float w){ return 1. - smoothstep(0.35, 0.95, w); }`;
function patch(material, key, { vertex = '', vHead = '', fHead = '', diffuse = '', out = '' }) {
  material.customProgramCacheKey = () => `far-${key}`;
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, worldUniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; ${vHead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex} vP = (modelMatrix * vec4(transformed, 1.)).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD} ${fHead}`).replace('#include <color_fragment>', `#include <color_fragment>\n${diffuse}`).replace('#include <opaque_fragment>', `${out}\n#include <opaque_fragment>`);
  };
  return material;
}
const solidMaterial = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 'bryly', {
  vHead: 'attribute vec4 aWall; varying vec2 vB; flat varying vec2 vK; flat varying float vF; varying vec3 vN;',
  vertex: 'vB = aWall.xy; vK = vec2(mod(aWall.z, 8.), aWall.w / 65535.); vF = floor(aWall.z / 8.); vN = normal;',
  fHead: `varying vec2 vB; flat varying vec2 vK; flat varying float vF; varying vec3 vN; uniform vec3 uSkyTop, uSkyLow; float gW, gL, gG;
    float pas(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }`,
  diffuse: `gW = gL = gG = 0.; float st = floor(vK.x + 0.5), sd = vK.y;
    if (st > 3.5) { // dach albo gładka bryła
      if (vN.y > 0.3) {
        vec2 q = vP.xz; float pw = length(fwidth(q)), a = nVal(q * 0.09 + sd * 40.), b = mix(0.5, nVal(q * 0.5), far1(pw * 0.5)), e = mix(0.5, nVal(q * vec2(2.7, 2.1)), far1(pw * 2.4));
        diffuseColor.rgb *= 0.76 + 0.20 * a + 0.18 * b + 0.14 * e;
        if (vN.y > 0.98 && vP.y > 5.) { // wyłazy, wywietrzniki i świetliki
          vec2 g = q / 5.5, c = floor(g), f = (fract(g) - 0.5 - (vec2(nHash(c), nHash(c + 7.)) - 0.5) * 0.5) * 5.5; float h = nHash(c + sd * 90.), k = (1. - smoothstep(0.45, 0.45 + pw, abs(f.x))) * (1. - smoothstep(0.35 + 0.9 * h, 0.35 + 0.9 * h + pw, abs(f.y))) * step(0.66, h) * far1(pw * 0.8);
          diffuseColor.rgb = mix(diffuseColor.rgb, h > 0.86 ? vec3(0.09, 0.11, 0.13) : diffuseColor.rgb * 0.45 + 0.25, k); }
      }
    } else {
      diffuseColor.rgb *= mix(0.72, 1., smoothstep(0., 5., vP.y)) * (0.92 + 0.12 * nVal(vec2(vP.x + vP.z, vP.y) * vec2(0.2, 0.08)));
      vec2 c = floor(vB), f = vB - c, w = max(fwidth(vB), vec2(5e-4)); float wm = max(w.x, w.y), d = far1(wm);
      vec4 r = st < 0.5 ? vec4(0.04, 0.96, 0.18, 0.97) : st < 1.5 ? vec4(0.25, 0.75, 0.28, 0.78) : st < 2.5 ? vec4(0.29, 0.71, 0.20, 0.82) : vec4(0.06, 0.94, 0.35, 0.78);
      float on = vB.x > 0.001 ? 1. : 0.;
      if (st > 0.5 && st < 2.5) { // gzyms wieńczący, pas nad parterem i witryny na części parterów
        float t = vF - vB.y; diffuseColor.rgb *= 1. + (0.10 * (1. - smoothstep(0.10, 0.10 + w.y, t)) - 0.30 * pas(t, 0.12, 0.22, w.y)) * far1(w.y * 2.5);
        if (vF > 2.5) diffuseColor.rgb *= 1. - 0.22 * pas(vB.y, 0.94, 1.02, w.y) * far1(w.y * 3.);
        if (c.y < 0.5 && vP.y < 5.) { diffuseColor.rgb *= 0.86; if (fract(sd * 57.3) > 0.45) r = vec4(0.08, 0.92, 0.06, 0.74); }
      }
      if (st > 0.5 && st < 1.5 && fract(sd * 31.7) > 0.62 && c.y > 0.5) r.xy = vec2(0.10, 0.90); // bloki z pasmami okien i loggii
      gW = mix((r.y - r.x) * (r.w - r.z), pas(f.x, r.x, r.y, min(w.x, 0.3)) * pas(f.y, r.z, r.w, min(w.y, 0.3)), d) * on;
      float rnd = mix(0.5, nHash(c + sd * 917.), d); gG = st < 0.5 ? 1. : 0.5;
      if (st > 0.5 && st < 1.5) { float col = step(0.72, nHash(vec2(c.x, sd * 300.))) * step(0.4, fract(sd * 7.3)); diffuseColor.rgb *= 1. - 0.20 * col * d; }
      if (st > 0.5 && d > 0.) { float o = pas(f.x, r.x - 0.04, r.y + 0.04, min(w.x, 0.3)) * pas(f.y, r.z - 0.07, r.w + 0.04, min(w.y, 0.3)) - gW, m = 1. - smoothstep(0.02, 0.02 + w.x, abs(f.x - 0.5 * (r.x + r.y))); diffuseColor.rgb *= 1. + 0.14 * clamp(o, 0., 1.) * d * on; gW *= 1. - 0.75 * m * far1(wm * 8.); }
      vec3 pane = st < 0.5 ? diffuseColor.rgb * (0.40 + 0.22 * rnd) : mix(vec3(0.075, 0.095, 0.115), vec3(0.20, 0.21, 0.21), rnd);
      diffuseColor.rgb = mix(st < 0.5 ? diffuseColor.rgb * 0.75 : diffuseColor.rgb, pane, gW);
      if (uNight > 0.01 && on > 0.) { // światła w oknach: z daleka komórki rosną, więc zostają punkty, a nie szara plama
        float l = max(0., log2(wm * 1.6)), k0 = exp2(floor(l)), k1 = k0 * 2.; vec2 a = floor(vB / k0), b = floor(vB / k1);
        float h0 = nHash(a + sd * 517.), h1 = nHash(b + sd * 517.), t = st < 0.5 ? 0.62 : st > 2.5 ? 0.7 : 0.70;
        vec2 e0 = fract(vB / k0), e1 = fract(vB / k1); float s0 = l > 0. ? pas(e0.x, 0.2, 0.8, 0.15) * pas(e0.y, 0.2, 0.8, 0.15) : gW, s1 = pas(e1.x, 0.2, 0.8, 0.15) * pas(e1.y, 0.2, 0.8, 0.15);
        if (st < 0.5) { h0 = 0.45 * h0 + 0.55 * nHash(vec2(a.y, floor(a.x / 6.)) + sd * 431.); }
        gL = mix(step(t, h0) * (0.35 + 0.65 * fract(h0 * 37.)) * s0, step(t, h1) * (0.35 + 0.65 * fract(h1 * 37.)) * s1, l > 0. ? fract(l) : 0.) / (1. + 0.55 * l);
      }
    }`,
  out: `if (gW > 0.) { vec3 V = normalize(vP - cameraPosition), N = normalize(vN), Rr = reflect(V, N); float fr = 0.10 + 0.90 * pow(1. - clamp(dot(-V, N), 0., 1.), 4.);
      vec3 rf = mix(uSkyLow * 0.4, mix(uSkyLow, uSkyTop, smoothstep(0., 0.6, Rr.y)), smoothstep(-0.05, 0.10, Rr.y)); outgoingLight = mix(outgoingLight, rf, gW * gG * clamp(fr + (gG > 0.9 ? 0.20 : 0.04), 0., 0.8)); }
    outgoingLight += gL * uNight * mix(vec3(1., 0.56, 0.22), vec3(0.95, 0.82, 0.62), step(0.6, fract(vK.y * 13.7))) * 1.05;
    if (vK.x > 6.5) outgoingLight += diffuseColor.rgb * 1.5 * uLamps; else if (vK.x > 5.5) outgoingLight += vec3(2.4, 1.6, 0.85) * uLamps; else if (vK.x > 4.5) outgoingLight += vec3(1.6, 0.10, 0.06) * uLamps;
    else if (uLamps > 0. && vN.y < 0.5) outgoingLight += diffuseColor.rgb * vec3(1., 0.58, 0.28) * 0.30 * uLamps * exp(-vP.y * 0.14); // poświata ulicy na parterach`,
});
// Podwórka i trawniki, których nie ma w OSM jako wielokątów: miękka plama zieleni z maski 16 m. Reszta to zwykłe tło.
const blend = { depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const yardMaterial = patch(new THREE.MeshLambertMaterial({ color: GRASS_COLOR, ...blend }), 'podworka', {
  fHead: 'uniform sampler2D tMask; uniform vec4 uBox; uniform vec3 uDzielo;',
  diffuse: `vec2 q = vP.xz; float d = length(max(max(uBox.xy - q, q - uBox.zw), 0.)); if (d < 2.) discard;
    float g = texture2D(tMask, (q - uDzielo.xy) / ${(FAR.mask.cell * FAR.mask.n).toFixed(1)} + 0.5).r, pw = length(fwidth(q));
    float n = nVal(q * 0.055) * 0.6 + mix(0.5, nVal(q * 0.21), far1(pw * 0.21)) * 0.4, soft = 0.05 + min(0.4, pw * 0.02);
    float green = smoothstep(0.62 - soft, 0.62 + soft, g * 1.05 + (n - 0.5) * 0.75) * smoothstep(20., 60., d);
    float paved = smoothstep(30., 160., d) * (0.62 + 0.25 * n); // dalej od granicy asfalt i dachy parkingów ściemniają jasne tło
    vec3 stone = vec3(0.235, 0.228, 0.215) * (0.8 + 0.4 * n);
    diffuseColor.rgb *= 0.82 + 0.36 * nVal(q * 0.09 + 7.); diffuseColor.rgb = mix(stone, diffuseColor.rgb, green); diffuseColor.a = max(green, paved);`,
});
const areaMaterial = patch(new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false }), 'tereny', {
  fHead: 'uniform vec4 uBox;',
  diffuse: `if (vP.x > uBox.x && vP.x < uBox.z && vP.z > uBox.y && vP.z < uBox.w) discard; float pw = length(fwidth(vP.xz)); diffuseColor.rgb *= 0.72 + 0.34 * nVal(vP.xz * 0.02) + 0.22 * mix(0.5, nVal(vP.xz * 0.16), far1(pw * 0.16));
    diffuseColor.rgb *= 0.90 + 0.20 * mix(0.5, nVal(vP.xz * 0.9), far1(pw * 0.9));`,
});
const waterMaterial = patch(new THREE.MeshBasicMaterial({ vertexColors: true, depthWrite: false }), 'woda', {
  fHead: 'uniform vec3 uSkyTop, uSkyLow, sunDir, sunCol; uniform float uTime, uDisc; uniform vec4 uBox;',
  diffuse: 'if (vP.x > uBox.x && vP.x < uBox.z && vP.z > uBox.y && vP.z < uBox.w) discard;',
  out: `if (vColor.r < 0.3) { // piaskowe łachy mają jasną barwę i zostają matowe
      vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; float calm = 1. - smoothstep(300., 2500., dist);
      vec2 q = vP.xz * 0.05 + vec2(uTime * 0.02, -uTime * 0.05); float a = nVal(q * 3.1), b = nVal(q * 3.1 + 17.), big = nFbm(vP.xz * 0.004);
      vec3 N = normalize(vec3((a - 0.5) * 0.10 * (0.25 + calm), 1., (b - 0.5) * 0.10 * (0.25 + calm))), Rr = reflect(V, N); Rr.y = abs(Rr.y) + 0.16;
      float fr = 0.03 + 0.97 * pow(1. - clamp(-dot(V, N), 0., 1.), 5.);
      vec3 sky = mix(uSkyLow, uSkyTop, smoothstep(0.02, 0.55, Rr.y)); outgoingLight = diffuseColor.rgb * (0.30 + 0.85 * dot(uSkyLow, vec3(0.33))) * (0.85 + 0.3 * big);
      outgoingLight = mix(outgoingLight, sky, clamp(fr * 1.15 + 0.10 + 0.10 * (big - 0.5), 0., 0.92));
      outgoingLight += sunCol * uDisc * pow(max(dot(normalize(Rr + vec3(0., 0.02, 0.)), sunDir), 0.), 90.) * 0.9;
    } else outgoingLight *= 0.25 + 0.65 * dot(uSkyLow, vec3(0.33));`,
});
// Jezdnie: krawężnik, asfalt, oś, a na głównych ulicach płynący ruch rysowany w shaderze (nocą światła).
const roadMaterial = patch(new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false }), 'ulice', {
  vHead: 'attribute vec4 aRoad; varying vec4 vR;', vertex: 'vR = aRoad;',
  fHead: 'varying vec4 vR; uniform float uTime; uniform vec4 uBox; uniform vec3 uDzielo; vec3 gE;',
  diffuse: `gE = vec3(0.); float pw = length(fwidth(vP.xz)), hw = vR.z, x = vR.y * hw, kind = floor(vR.w + 0.5); // vR: wzdłuż, w poprzek −1…1, pół szerokości, rodzaj (0 jezdnia, 1 lokalna, 2 tory; +4 dwukierunkowa)
    bool two = kind > 3.5; if (two) kind -= 4.; float d = length(max(max(uBox.xy - vP.xz, vP.xz - uBox.zw), 0.)); if (uDzielo.z > 0.5 && d <= 0.) discard;
    diffuseColor.rgb *= 0.90 + 0.20 * nVal(vP.xz * 0.12);
    if (kind < 1.5) {
      float edge = smoothstep(hw - 0.30 - pw * 0.5, hw - 0.25 + pw * 0.5, abs(x)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.43, 0.39), edge * 0.8);
      float lanes = max(1., floor(hw * 2. / 3.1)), lw = hw * 2. / lanes, lx = (x + hw) / lw, lane = floor(lx), dash = step(fract(vR.x / 9.), 0.33);
      float line = 1. - smoothstep(0.07, 0.07 + pw, abs(fract(lx + 0.5) - 0.5) * lw); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74), line * dash * far1(pw * 1.2) * step(0.5, lx) * step(lx, lanes - 0.5));
      if (kind < 0.5) {
        float dir = two && lane < lanes * 0.5 ? -1. : 1., sp = 26., s = (vR.x - dir * uTime * (9. + 3. * nHash(vec2(lane, 4.)))) / sp + lane * 0.37, c = floor(s), h = nHash(vec2(c, lane + hw * 7.));
        float u = (fract(s) - 0.5) * sp - (h - 0.5) * 10., v = (fract(lx) - 0.5) * lw, ex = max(pw, 0.12) * 0.6, car = (1. - smoothstep(2.1 - ex, 2.1 + ex, abs(u))) * (1. - smoothstep(0.85 - ex, 0.85 + ex, abs(v)));
        car *= step(0.45, h) * smoothstep(40., 90., d) * (1. - smoothstep(1.6, 4.5, pw)); float t = fract(h * 91.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, t < 0.35 ? vec3(0.70) : t < 0.6 ? vec3(0.03) : t < 0.85 ? vec3(0.22) : t < 0.93 ? vec3(0.32, 0.03, 0.03) : vec3(0.05, 0.10, 0.28), car);
        float lamp = step(0.45, h) * smoothstep(40., 90., d) * (1. - smoothstep(0.5, 0.9 + pw, abs(v))) * (1. - smoothstep(2., 9., pw));
        gE += lamp * (vec3(1.5, 1.35, 1.0) * (1. - smoothstep(0.3, 1.4 + pw, abs(u * dir - 2.6))) + vec3(1.3, 0.05, 0.03) * (1. - smoothstep(0.2, 0.6 + pw, abs(u * dir + 2.2))));
      }
      float pool = far1(pw / 14.); gE += vec3(1., 0.62, 0.30) * mix(0.30, 0.55 * exp(-pow((fract(vR.x / 30.) - 0.5) * 3.6, 2.)), pool) * (kind < 0.5 ? 1. : 0.65);
    } else { // tory
      float r = min(abs(abs(x) - 0.72), 9.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.14, 0.13), (1. - smoothstep(0.06, 0.06 + pw, r)) * far1(pw * 1.4)); }`,
  out: 'outgoingLight += gE * uLamps;',
});
uniforms.uBox = { value: new THREE.Vector4() };
// Cień na ziemi: bryła spłaszczona wzdłuż promieni. Mieszanie MIN sprawia, że nakładające się cienie nie ciemnieją podwójnie.
const flat = { depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
const SQUASH = 'transformed.xz -= sunDir.xz / max(sunDir.y, 0.12) * transformed.y; transformed.y = 0.;';
const shadeMaterial = patch(new THREE.MeshBasicMaterial(flat), 'cien', { vHead: 'uniform vec3 sunDir;', vertex: SQUASH, fHead: 'uniform vec3 uShade;', diffuse: 'diffuseColor.rgb = uShade;' });
const TREE = `float s = iT.z, a = iT.w * 6.283, ca = cos(a), sa = sin(a), rr = s < 0.5 ? 3.0 : s < 1.5 ? 4.6 : s < 2.5 ? 7.5 : 11.5, hh = s < 0.5 ? 9. : s < 1.5 ? 13. : s < 2.5 ? 14.5 : 17.; hh *= 0.78 + 0.44 * fract(iT.w * 17.); rr *= 0.85 + 0.3 * fract(iT.w * 41.);`;
const treeShade = patch(new THREE.MeshBasicMaterial(flat), 'cien-drzew', { vHead: 'attribute vec4 iT; uniform vec3 sunDir;', vertex: `${TREE} transformed = vec3(position.x * rr + iT.x, position.y * hh, position.z * rr + iT.y); ${SQUASH}`, fHead: 'uniform vec3 uShade;', diffuse: 'diffuseColor.rgb = uShade * vec3(0.72, 0.85, 0.55);' });
const treeMaterial = patch(new THREE.MeshLambertMaterial(), 'drzewa', {
  vHead: 'attribute vec4 iT; varying vec2 vT;',
  vertex: `${TREE} float bump = 1. + 0.16 * sin(position.y * 9. + a * 3. + atan(position.z, position.x) * 3.); transformed = vec3((ca * position.x - sa * position.z) * rr * bump + iT.x, position.y * hh, (sa * position.x + ca * position.z) * rr * bump + iT.y); vT = vec2(position.y, iT.w);`,
  fHead: 'varying vec2 vT;',
  diffuse: `float pw = length(fwidth(vP)), t = fract(vT.y * 7.31); vec3 leaf = mix(vec3(0.090, 0.150, 0.036), vec3(0.190, 0.245, 0.062), t); leaf = mix(leaf, vec3(0.10, 0.145, 0.075), step(0.86, fract(vT.y * 23.7)));
    float n = mix(0.5, nVal3(vP * 0.6), far1(pw * 0.45)), m = mix(0.5, nVal3(vP * 1.9 + 9.), far1(pw * 1.5)), l = mix(0.5, nVal3(vP * 5.3), far1(pw * 4.)); n = smoothstep(0.2, 0.8, n); m = smoothstep(0.25, 0.75, m);
    leaf = mix(leaf, mix(vec3(0.300, 0.235, 0.050), vec3(0.260, 0.130, 0.040), step(0.95, fract(vT.y * 53.1))), step(0.80, fract(vT.y * 53.1)) * (0.25 + 0.55 * m) * smoothstep(0.1, 0.8, vT.x)); // co piąte drzewo żółknie od góry, jak w trees.js
    diffuseColor.rgb = leaf * (0.34 + 0.66 * smoothstep(0.05, 0.75, vT.x)) * (0.30 + 0.62 * n + 0.50 * m + 0.36 * l); // jasne kiście i ciemne prześwity`,
});

// Korona jako nieregularna kopuła; normalne lekko uniesione, więc drzewa łapią światło miękko.
function crown(rings, seg) {
  const p = [], n = [], idx = [];
  for (const [y, r, ny] of rings) for (let k = 0; k < seg; k++) { const a = (k / seg) * 6.2832 + y * 2, c = Math.cos(a), s = Math.sin(a); p.push(c * r, y, s * r); const l = Math.hypot(1, ny); n.push(c / l, ny / l, s / l); }
  p.push(0, 1, 0); n.push(0, 1, 0); const top = p.length / 3 - 1;
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + ((k + 1) % seg); idx.push(a, a + seg, b, b, a + seg, b + seg); }
  for (let k = 0; k < seg; k++) { const a = (rings.length - 1) * seg; idx.push(a + k, top, a + ((k + 1) % seg)); }
  return { p, n, idx };
}
const CROWN = [crown([[0.08, 0.42, -0.5], [0.36, 1.0, 0.1], [0.68, 0.86, 0.8], [0.90, 0.45, 2]], 7), crown([[0.05, 0.8, 0], [0.55, 0.98, 0.7]], 5)];
const DISC = { p: Array.from({ length: 6 }, (_, k) => [Math.cos(k * 1.0472), 0.42 + 0.2 * (k % 2), Math.sin(k * 1.0472)]).flat(), n: null, idx: [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5] };
const share = ({ p, n, idx }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx); return g; };
const SHAPES = [share(CROWN[0]), share(CROWN[1]), share(DISC)];

// ---------- odczyt pliku ----------
// Płaski kwadrat ±half z wyciętym prostokątem mapy szczegółowej.
// `gesto`: ile pól na bok w pasie granicy, bo wzgórze wygina ziemię w wierzchołkach.
function frameAround({ minX, minZ, maxX, maxZ }, half, [dx, dz] = [0, 0], gesto = 1) {
  const os = (a, b, c, d) => [a, ...Array.from({ length: gesto + 1 }, (_, i) => b + ((c - b) * i) / gesto), d], x = os(dx - half, minX, maxX, dx + half), z = os(dz - half, minZ, maxZ, dz + half), n = gesto + 3, p = [], idx = []; for (const b of z) for (const a of x) p.push(a, 0, b);
  const w = (i) => i > 0 && i <= gesto; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) if (!w(i) || !w(j)) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); return g;
}
class Reader {
  constructor(b) { this.b = b; this.i = 0; }
  byte() { return this.b[this.i++]; }
  u() { let v = 0, m = 1, c; do { c = this.b[this.i++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v; }
  s() { const v = this.u(); return v & 1 ? -(v + 1) / 2 : v / 2; }
}
async function load(url) {
  const res = await fetch(url); if (!res.ok) throw new Error(`Brak dalekiego tła (${res.status}). Uruchom: npm run data:far`);
  let buf = new Uint8Array(await res.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); // serwer mógł już rozpakować
  const n = new DataView(buf.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n))); let at = 4 + n;
  const streams = {}; for (const [k, len] of head.streams) { streams[k] = new Reader(buf.subarray(at, at + len)); at += len; }
  return { head, S: streams };
}

// ---------- budowa ----------
export class FarCity {
  // przesun: gdzie w tym układzie leży początek far.bin; centrum: adres city.json, gdy to tło ogląda się z drugiego kawałka mapy (wtedy bez pierwszego pasa z pełnymi elewacjami).
  constructor(scene, { sky, facadeMaterial, bounds, lods = [], przesun = [0, 0], centrum = null }) {
    Object.assign(this, { przesun, centrum }); uniforms.uDzielo.value.set(...przesun, centrum ? 1 : 0);
    Object.assign(this, { scene, sky, facade: facadeMaterial, bounds, lods, tiles: [], cells: new Map(), ready: false }); this.group = new THREE.Group(); this.group.name = 'dalekie tło'; scene.add(this.group);
    uniforms.uBox.value.set(bounds.minX, bounds.minZ, bounds.maxX, bounds.maxZ); uniforms.sunDir = sky.uniforms.sunDir; uniforms.sunCol = sky.uniforms.sunCol; uniforms.uDisc = sky.uniforms.disc;
  }
  add(o, order = 0, shadow = false) { o.renderOrder = order; o.receiveShadow = shadow; o.matrixAutoUpdate = false; o.updateMatrix(); this.group.add(o); o.updateMatrixWorld(true); return o; }
  // Buduje w porcjach po kilka ms, od kafli najbliższych centrum.
  async build(url = `${import.meta.env.BASE_URL}data/far.bin`, budget = 5) {
    const [{ head, S }, miasto] = await Promise.all([load(url), this.centrum ? fetch(this.centrum).then((r) => r.json()) : null]); if (miasto) this.zarys = (await import('./far-centrum.js')).zarys(miasto, this.przesun); const run = this.steps(head, S); let t0 = performance.now();
    while (!run.next().done) if (performance.now() - t0 > budget) { await new Promise((r) => setTimeout(r, 4)); t0 = performance.now(); }
    this.ready = true; this.update(...this.last ?? [0, 0, 0]);
  }
  *steps(head, S) {
    const M = FAR.mask.n, tex = new THREE.DataTexture(Uint8Array.from(S.mask.b, (v) => v * 36), M, M, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; uniforms.tMask.value = tex;
    this.add(new THREE.Mesh(frameAround(this.bounds, (M * FAR.mask.cell) / 2, this.przesun, this.centrum ? 24 : 1), yardMaterial), -99, true);
    yield* this.areas(head, S);
    const near = new Map(), [dx, dz] = this.przesun, Z = this.zarys;
    for (const [i, j, nb, nr, nt] of head.tiles) {
      const T = head.tile, ox = (i + 0.5) * T + dx, oz = (j + 0.5) * T + dz, tile = { at: [[ox, oz]], key: `${Math.floor(i / 2)},${Math.floor(j / 2)}` };
      yield* this.solids(S, nb, ox, oz, tile, near); yield* this.roads(S, nr, ox, oz, tile); this.trees(S, nt, i * T + dx, j * T + dz, near);
      this.tiles.push(tile); yield;
    }
    if (Z) for (const [ox, oz] of [[-400, -300], [100, -300], [-400, 300], [100, 300]].map(([x, z]) => [x + 100 + dx, z + dz])) { // centrum w czterech częściach
      const W = (p) => (p[0] < dx - 50) === (ox < dx - 50) && (p[1] < dz) === (oz < dz), tile = { at: [[ox, oz]], key: `c${ox},${oz}` }; this.bryly(Z.bryly.filter((b) => W(b.rings[0][0])), ox, oz, tile); this.siatkaUlic(Z.ulice.filter((u) => W(u.pts[0])), tile); this.tiles.push(tile); yield;
    }
    for (const [x, z] of Z?.drzewa ?? []) this.drzewo(x, z, 1);
    this.plant(); yield; yield* this.join(); if (!Z) yield* this.ring(near);
    this.add(new THREE.Group()).add(...buildFarLandmarks().map((q) => ({ ...q, x: q.x + dx, z: q.z + dz })).filter((q) => !Z || !this.wGranicy(q.x, q.z)).map(({ geometry, x, z, road }) => { const m = new THREE.Mesh(geometry, solidMaterial); m.position.set(x, 0, z); m.scale.setScalar(UNIT); m.updateMatrix(); m.matrixAutoUpdate = false; m.updateMatrixWorld(true); return m; }));
  }
  wGranicy(x, z, m = 0) { const B = this.bounds; return x > B.minX - m && x < B.maxX + m && z > B.minZ - m && z < B.maxZ + m; }
  *solids(S, n, ox, oz, tile, near) {
    const list = [], ring = [], edges = new Map(); let px = 0, pz = 0;
    for (let k = 0; k < n; k++) {
      const f = S.kind.byte(), b = { style: f & 3, roof: (f >> 2) & 7, top: S.h.u() / 4, base: f & 64 ? S.base.u() / 4 : 0 }; b.rh = b.roof ? S.rh.u() / 4 : 0; b.wall = S.col.byte(); b.rc = S.col.byte();
      const nr = f & 32 ? S.n.u() : 1; b.rings = []; b.keys = [];
      for (let r = 0; r < nr; r++) { const m = S.n.u(), ring = [], ids = []; for (let q = 0; q < m; q++) { px += S.x.s(); pz += S.z.s(); ring.push([ox + px / 5, oz + pz / 5]); ids.push((px + 8192) * 16384 + pz + 8192); } b.rings.push(ring); b.keys.push(ids); }
      b.seed = ((Math.abs(b.keys[0][0] * 7919 + k * 31) % 9973) + 0.5) / 9973;
      const c = b.rings[0][0], B = this.bounds, d = Math.hypot(Math.max(B.minX - c[0], c[0] - B.maxX, 0), Math.max(B.minZ - c[1], c[1] - B.maxZ, 0)), obok = this.centrum; if (obok && b.rings[0].some((p) => this.wGranicy(...p))) continue; // te bryły ma już mapa szczegółowa
      if (b.base < 1) b.keys.forEach((ids) => ids.forEach((a, q) => { const e = ids[(q + 1) % ids.length]; edges.set((a % 67108864) * 134217728 + (e % 134217728), b.top - b.rh); }));
      if (d < FAR.near && !obok) { ring.push(b); if (b.base < 1) list.push({ ...b, ghost: true }); } else list.push(b); if (k % 60 === 59) yield;
    }
    for (const b of ring) this.cell(near, ...b.rings[0][0]).buildings.push(toDetail(b, edges));
    yield* this.siatkaBryl(list, edges, ox, oz, tile);
  }
  bryly(list, ox, oz, tile) { for (const _ of this.siatkaBryl(list, new Map(), ox, oz, tile)); }
  *siatkaBryl(list, edges, ox, oz, tile) {
    // Najpierw wysokie: z ulicy rysujemy w dalekich kaflach tylko początek bufora.
    const mb = new SolidBuilder(ox, oz), ghost = new SolidBuilder(ox, oz); let tall = 0, k = 0;
    for (const pass of [1, 0]) { for (const b of list) if (!b.ghost && b.top > 24 === !!pass) { extrude(mb, b, edges); if (++k % 25 === 0) yield; } if (pass) tall = mb.i.n; }
    for (const b of list) if (b.ghost) extrude(ghost, { ...b, roof: b.roof > 2 ? 0 : b.roof, plain: true }, edges);
    const mesh = (g, m, order) => { const o = new THREE.Mesh(g, m); o.position.set(ox, 0, oz); o.scale.setScalar(UNIT); return this.add(o, order); };
    const g = mb.build(), h = ghost.build();
    if (g) { tile.solid = mesh(g, solidMaterial, 0.2); tile.tall = tall; tile.all = g.index.count; tile.shade = [mesh(longer(g), shadeMaterial, 0.5)]; }
    if (h) (tile.shade ??= []).push(mesh(longer(h), shadeMaterial, 0.5));
  }
  *roads(S, n, ox, oz, tile) {
    const list = []; let px = 0, pz = 0;
    for (let k = 0; k < n; k++) {
      const kind = S.road.byte(), w = S.road.u() / 4, m = S.road.u(), pts = []; for (let q = 0; q < m; q++) { px += S.rx.s(); pz += S.rz.s(); pts.push([ox + px / 4, oz + pz / 4]); }
      list.push({ kind, w, pts });
    }
    yield; this.siatkaUlic(list, tile);
  }
  siatkaUlic(list, tile) {
    const p = [], c = [], a = [], idx = [];
    for (const { kind = 1, w, pts } of list) {
      const m = pts.length, px = pts[m - 1][0] * 4, pz = pts[m - 1][1] * 4;
      const rail = kind > 2, h = w / 2 + (rail ? 0 : 0.25), col = rail ? (kind === 3 ? GROUND.rail : GROUND.tram) : GROUND.road, code = rail ? 2 : kind > 1 ? 1 : w > 7.5 ? 4 : 0; let along = (Math.abs(px * 13 + pz * 7) % 997) * 1;
      const first = p.length / 3, dir = pts.map((q, i) => { const u = pts[Math.max(0, i - 1)], v = pts[Math.min(m - 1, i + 1)], L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / L, (v[1] - u[1]) / L]; });
      pts.forEach((q, i) => {
        if (i) along += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]);
        const e = rail ? 0 : i === 0 ? -h * 0.6 : i === m - 1 ? h * 0.6 : 0, [dx, dz] = dir[i]; let mit = 1; if (i && i < m - 1) { const L = Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) || 1; mit = 1 / Math.max(0.6, ((q[0] - pts[i - 1][0]) * dx + (q[1] - pts[i - 1][1]) * dz) / L); }
        for (const s of [-1, 1]) { p.push(q[0] + dx * e - dz * h * s * mit, 0, q[1] + dz * e + dx * h * s * mit); c.push(col.r, col.g, col.b); a.push(along + e, s, h, code); }
        if (i) { const b = first + 2 * i; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); }
      });
    }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry(), at = (k, d, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); at('position', p, 3); at('color', c, 3); at('aRoad', a, 4); at('normal', p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3);
    for (let i = 0; i < idx.length; i += 3) { const [A, B, C] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; if ((p[B] - p[A]) * (p[C + 2] - p[A + 2]) - (p[C] - p[A]) * (p[B + 2] - p[A + 2]) > 0) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
    g.setIndex(idx); tile.road = this.add(new THREE.Mesh(g, roadMaterial), -97, true);
  }
  // Drzewa trafiają do komórek po 250 m; rysują je trzy wspólne pule, wypełniane przez fill().
  trees(S, n, x0, z0, near) {
    let px = 0, pz = 0; const B = this.bounds;
    for (let k = 0; k < n; k++) {
      px += S.tx.s(); pz += S.tz.s(); const x = x0 + px, z = z0 + pz, s = S.ts.byte(), q = Math.sin(x * 12.99 + z * 78.23) * 43758.5453, u = q - Math.floor(q);
      if (this.centrum) { if (this.wGranicy(x, z)) continue; } else if (Math.hypot(Math.max(B.minX - x, x - B.maxX, 0), Math.max(B.minZ - z, z - B.maxZ, 0)) < 60) { this.cell(near, x, z).trees.push(x * 100, z * 100); continue; }
      this.drzewo(x, z, s, u);
    }
  }
  drzewo(x, z, s, u = Math.abs(Math.sin(x * 12.99 + z * 78.23) * 43758.5453) % 1) {
    const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; if (!this.cells.has(key)) this.cells.set(key, { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, list: [] }); this.cells.get(key).list.push(x + (u - 0.5), z, s, u);
  }
  plant() {
    let total = 0; this.cells = [...this.cells.values()];
    // Przeplot: pierwsza połowa komórki to równomierna próbka, więc daleko wystarczy ją narysować.
    for (const c of this.cells) { const n = c.list.length / 4, half = Math.ceil(n / 2), d = new Float32Array(n * 4); for (let w = 0; w < n; w++) { const k = w < half ? 2 * w : 2 * (w - half) + 1; for (let q = 0; q < 4; q++) d[w * 4 + q] = c.list[k * 4 + q]; } Object.assign(c, { d, n, list: null }); total += n; }
    if (!total) return;
    const make = (shape, material, order) => { const g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.index = shape.index; for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]); g.setAttribute('iT', at); g.instanceCount = 0; const m = this.add(new THREE.Mesh(g, material), order); m.frustumCulled = false; return m; };
    this.crowns = [make(SHAPES[0], treeMaterial, 0.3), make(SHAPES[1], treeMaterial, 0.3), make(SHAPES[2], treeShade, 0.4)]; this.fill(...this.last ?? [0, 0, 0]);
  }
  // Drzewa w kadrze: bliżej pełniejsza korona i plama cienia, dalej prostsza, a za 2800 m co drugie. Z ulicy dalsze giną za domami.
  fill(x, y, z) {
    if (!this.crowns) return; const low = y < 25, day = !!this.sky.current.disc, n = [0, 0, 0], at = this.crowns.map((m) => m.geometry.attributes.iT);
    const put = (k, c, m) => { at[k].array.set(m < c.n ? c.d.subarray(0, m * 4) : c.d, n[k] * 4); n[k] += m; };
    for (const c of this.cells) {
      const D = Math.hypot(c.x - x, c.z - z); if ((low && D > 950) || !sees(c.x, 8, c.z, CELL * 0.71 + 12)) continue;
      put(!low && D < 1000 ? 0 : 1, c, D > 2800 ? Math.ceil(c.n / 2) : c.n); if (day && !low && D < 900 + y) put(2, c, c.n);
    }
    this.crowns.forEach((m, k) => { m.geometry.instanceCount = n[k]; m.visible = n[k] > 0; at[k].clearUpdateRanges(); if (n[k]) { at[k].addUpdateRange(0, n[k] * 4); at[k].needsUpdate = true; } }); this.was = low + 2 * day;
  }
  // Łączy gotowe kafle po cztery: mniej wywołań rysowania, a kadr i tak rzadko obejmuje mniejszy wycinek. Cienie widać tylko z bliska, więc zostają po kaflu.
  *join() {
    const sets = new Map(); for (const t of this.tiles) { if (!sets.has(t.key)) sets.set(t.key, []); sets.get(t.key).push(t); } this.tiles = [];
    for (const list of sets.values()) {
      if (list.length < 2) { this.tiles.push(...list); continue; } for (const q of list) if (q.shade) this.tiles.push({ at: q.at, shade: q.shade }); const t = { at: list.flatMap((q) => q.at) }, [ox, oz] = [0, 1].map((k) => (Math.min(...t.at.map((p) => p[k])) + Math.max(...t.at.map((p) => p[k]))) / 2), old = [];
      const mesh = (g, m, order) => { const o = new THREE.Mesh(g, m); o.position.set(ox, 0, oz); o.scale.setScalar(UNIT); return this.add(o, order); };
      const parts = list.filter((q) => q.solid).map((q) => ({ g: q.solid.geometry, x: q.solid.position.x - ox, z: q.solid.position.z - oz, tall: q.tall }));
      const S = joinSolids(parts), R = list.filter((q) => q.road); if (S) { t.solid = mesh(S.g, solidMaterial, 0.2); t.tall = S.tall; }
      if (R.length) t.road = this.add(new THREE.Mesh(mergeGeometries(R.map((q) => q.road.geometry)), roadMaterial), -97, true);
      for (const q of list) old.push(q.solid, q.road); for (const o of old) if (o) { o.removeFromParent(); o.geometry.dispose(); }
      this.tiles.push(t); yield;
    }
    this.update(...this.last ?? [0, 0, 0]);
  }
  *areas(head, S) {
    const sets = [0, 1].map(() => ({ p: [], c: [], i: [] })); let px = 0, pz = 0;
    const put = (kind, f, holes) => {
      const o = sets[kind === 'water' || kind === 'sand' ? 1 : 0], c = GROUND[kind], first = o.p.length / 3; for (let q = 0; q < f.length; q += 2) { o.p.push(f[q], 0, f[q + 1]); o.c.push(c.r, c.g, c.b); }
      const t = earcut(f, holes); for (let q = 0; q < t.length; q += 3) { const [A, B, C] = [t[q], t[q + 1], t[q + 2]], cr = (f[2 * B] - f[2 * A]) * (f[2 * C + 1] - f[2 * A + 1]) - (f[2 * C] - f[2 * A]) * (f[2 * B + 1] - f[2 * A + 1]); o.i.push(first + A, first + (cr > 0 ? C : B), first + (cr > 0 ? B : C)); }
    };
    for (let k = 0; k < head.areas; k++) {
      const [dx, dz] = this.przesun, kind = KINDS[S.area.byte()], nr = S.area.u(), f = [], holes = [];
      for (let r = 0; r < nr; r++) { if (r) holes.push(f.length / 2); const m = S.area.u(); for (let q = 0; q < m; q++) { px += S.ax.s(); pz += S.az.s(); f.push(px / 2 + dx, pz / 2 + dz); } }
      put(kind, f, holes); if (k % 20 === 0) yield;
    }
    for (const { k, rings } of this.zarys?.tereny ?? []) { const holes = []; let n = 0; rings.forEach((r, i) => { if (i) holes.push(n); n += r.length; }); put(k === 'grass' ? 'park' : k, rings.flat(2), holes); }
    sets.forEach((o, k) => { if (!o.i.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(o.i); this.add(new THREE.Mesh(g, k ? waterMaterial : areaMaterial), k ? -97.5 : -98, !k); });
  }
  // Pierwszy pas za granicą: te same elewacje i drzewa co na mapie szczegółowej, więc z krawędzi nie widać szwu.
  cell(near, x, z) { const k = `${Math.floor(x / 200)},${Math.floor(z / 200)}`; if (!near.has(k)) near.set(k, { buildings: [], trees: [] }); return near.get(k); }
  *ring(near) {
    const blocks = new Map();
    for (const [k, t] of near) {
      const { geometry } = buildBuildings(t); if (geometry) { const b = k.split(',').map((v) => Math.floor(v / 3)).join(); if (!blocks.has(b)) blocks.set(b, []); blocks.get(b).push(geometry); }
      yield;
      const trees = buildTrees(t, `far${k}`); if (trees) { this.add(trees); trees.traverse((o) => { o.castShadow = false; o.matrixAutoUpdate = false; if (o.userData.lod) this.lods.push(o); }); }
      yield;
    }
    for (const list of blocks.values()) { for (const g of fuse(list)) this.add(new THREE.Mesh(g, this.facade), 0, true); yield; }
  }
  // Co widać z danej wysokości: z ulicy daleki teren, drzewa i niska zabudowa giną za bliższymi domami.
  update(x, y, z) {
    this.last = [x, y, z]; const low = y < 25, sky = this.sky, day = sky.current.disc;
    uniforms.uShade.value.copy(sky.hemi.color).multiplyScalar((sky.hemi.intensity / Math.PI) * 0.20);
    for (const t of this.tiles) {
      let d = 1e9; for (const [a, b] of t.at) d = Math.min(d, Math.max(0, Math.hypot(a - x, b - z) - 600));
      if (t.solid) { const full = !low || d < 800; t.solid.geometry.setDrawRange(0, Infinity); if (!full) t.solid.geometry.setDrawRange(0, t.tall); t.solid.visible = full || t.tall > 0; }
      for (const s of t.shade ?? []) s.visible = d < (low ? 1 : 500 + y * 2) && !!day;
      if (t.road) t.road.visible = !low || d < 800;
    }
    if (this.was !== low + 2 * !!day) this.fill(x, y, z);
  }
}

// Siatki o tych samych atrybutach w jedną; pozostałe bez zmian.
function fuse(list) { const sets = new Map(); for (const g of list) { const k = layout(g); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(g); } return [...sets.values()].map((l) => (l.length > 1 ? mergeGeometries(l) : l[0])); }
// Te same bufory, większa sfera: cień wystaje poza bryły.
function longer(g) { const o = new THREE.BufferGeometry(); for (const k of ['position']) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.boundingSphere = g.boundingSphere.clone(); o.boundingSphere.radius += 250 / UNIT; return o; }
const BRICK = new THREE.Color('#8a6a5a');
const HEX = [WALLS, ROOFS].map((l) => l.map((c) => parseInt(c.slice(1), 16)));
let serial = 0;
const shared = (edges, a, b) => edges.get((b % 67108864) * 134217728 + (a % 134217728)); // wysokość sąsiada za wspólną ścianą
// Bryła w formacie city.json: pierwszy pas rysuje buildings.js. Epoka (e) i rodzaj ściany (f) są zgadywane, bo opis elewacji ma tylko city.json.
function toDetail(b, edges) {
  const id = `w9${1e6 + serial++}`, [x, z] = b.rings[0][0], old = z > 300 || x > 345, plain = b.style === 1 || b.style === 2;
  const f = b.keys.map((ids) => ids.map((a, i) => ((shared(edges, a, ids[(i + 1) % ids.length]) ?? 0) > b.top * 0.5 ? 'b' : 's')).join('')).join('');
  const e = b.top < 5.5 ? 6 : b.style === 2 ? (b.seed > 0.5 ? 5 : 2) : b.top > 27 ? 3 : old || f.includes('b') ? 1 : b.seed < 0.25 ? 4 : 3;
  return { id, g: id, s: b.style, y0: b.base * 100, y1: b.top * 100, r: b.rings.map((r) => r.flatMap(([u, v]) => [u * 100, v * 100])), c: HEX[0][b.wall], ...(plain ? { e, f } : {}), ...(b.roof ? { rs: ' ghpd'[b.roof], rh: b.rh * 100, rc: HEX[1][b.rc] } : {}) };
}

function extrude(mb, b, edges) {
  const col = b.kol ? new THREE.Color(b.kol) : WALL[b.wall], roof = b.kolD ? new THREE.Color(b.kolD) : ROOF[b.rc], top = b.top - b.rh, S = b.style, floors = Math.max(1, Math.round((top - b.base) / FLOOR[S])), v = (y) => ((y - b.base) / Math.max(0.1, top - b.base)) * floors, seed = b.seed;
  b.rings.forEach((r, ri) => {
    let u = 1; const ids = b.keys[ri];
    r.forEach((p, i) => {
      const j = (i + 1) % r.length, q = r[j], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = L < 1.6 ? 0 : Math.max(1, Math.round(L / BAY[S]));
      let y0 = b.base; if (!b.plain) { const o = shared(edges, ids[i], ids[j]); if (o !== undefined) y0 = Math.max(y0, o); } // ściana wspólna z sąsiadem
      if (y0 < top - 0.05) mb.wall(p, q, y0, top, col, n ? u : 0, n ? u + n : 0, v(y0), floors, S + 8 * floors, seed);
      u += n + 1;
    });
  });
  if (b.roof === 1 || b.roof === 2) pitchedRoof(mb, b.rings[0], top, b.rh, b.roof === 1 ? 'g' : 'h', roof, col, [0, 0, 4, seed]);
  else if (b.roof) mb.taper(b.rings[0], b.roof === 3 ? [[1, top], [0, b.top]] : [0, 1, 2, 3, 4].map((k) => [Math.cos((k / 4) * 1.5708), top + Math.sin((k / 4) * 1.5708) * b.rh]), roof, seed);
  else {
    mb.flat(b.rings, b.top, roof, seed); if (b.plain) return;
    // Nadbudówki na większych płaskich dachach: maszynownie i centrale.
    const r = b.rings[0]; let cx = 0, cz = 0; for (const p of r) { cx += p[0] / r.length; cz += p[1] / r.length; }
    const a = Math.atan2(r[1][1] - r[0][1], r[1][0] - r[0][0]), c = Math.cos(a), s = Math.sin(a), w = 2.5 + seed * 4, h = 2 + ((seed * 7) % 1) * 2.2;
    if (b.top - b.base > 9) for (const o of b.top > 26 && seed > 0.4 ? [-12, 9] : [seed * 6 - 3]) {
      const box = [[-w, -2.4], [w, -2.4], [w, 2.4], [-w, 2.4]].map(([x, z]) => [cx + (x + o) * c - z * s, cz + (x + o) * s + z * c]);
      if (box.every((p) => inRing(p[0], p[1], r))) mb.prism(box, b.top, b.top + h, col, roof, 4, 3, 3, seed);
    }
    // Kominy kamienic w pobliżu śródmieścia.
    if (S === 1 && b.top > 9 && b.top < 27 && Math.hypot(mb.ox, mb.oz) < 1900) for (let k = 0; k < Math.min(4, r.length); k += 2) {
      const p = r[k], q = r[(k + 1) % r.length], f = 0.25 + 0.5 * ((seed * (k + 3) * 5.7) % 1), x = p[0] + (q[0] - p[0]) * f + (cx - p[0] - (q[0] - p[0]) * f) * 0.35, z = p[1] + (q[1] - p[1]) * f + (cz - p[1] - (q[1] - p[1]) * f) * 0.35; if (!inRing(x, z, r)) continue;
      mb.prism([[-0.9, -0.35], [0.9, -0.35], [0.9, 0.35], [-0.9, 0.35]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]), b.top, b.top + 1.5, BRICK, BRICK, 4, 3, 3, seed);
    }
    if (b.top > 95 && b.base < 1 || b.top > 120) mb.prism([[cx - 0.7, cz - 0.7], [cx + 0.7, cz - 0.7], [cx + 0.7, cz + 0.7], [cx - 0.7, cz + 0.7]], b.top, b.top + 2, col, col, 5);
  }
  if (b.base > 3) mb.flat([b.rings[0]], b.base, col, seed, true);
}
