import * as THREE from 'three';
import { worldUniforms } from './shared.js';

// Szyldy nad witrynami. Wszystkie nazwy są zmyślone; napisy rysuje kod na jednej wspólnej teksturze.
const NAMES = ['Piekarnia Pod Lipą', 'Kawa i Spokój', 'Apteka Szałwia', 'Fryzjer u Romana', 'Księgarnia Kartka', 'Pierogi Babci Zofii', 'Optyk Soczewka', 'Kwiaty Malwina', 'Bar Mleczny Kubek', 'Rowery Szprycha', 'Lody Trzy Gałki', 'Zegary Wahadło', 'Delikatesy Spiżarka', 'Szewc Podeszwa', 'Antykwariat Mól', 'Ramen Mały Smok', 'Pralnia Bąbel', 'Butik Mgiełka', 'Winyle Rysa', 'Herbaciarnia Imbryk', 'Pizzeria Węgielek', 'Zoo Merdek', 'Krawiec Fastryga', 'Warzywa Rzodkiewka', 'Foto Migawka', 'Cukiernia Beza', 'Galeria Ramka', 'Kebab Rożen', 'Papiernia Bibuła', 'Burger Ruszt', 'Sushi Bambus', 'Gabinet Uśmiech'];
const LOOK = [['#17352b', '#f4ead2'], ['#f3efe6', '#23262b'], ['#7a1f24', '#fff3df'], ['#1f2b45', '#ffffff'], ['#26282c', '#ffd98a'], ['#e9dcc0', '#7a3b1f'], ['#2f5d50', '#ffffff'], ['#c9782c', '#fff8ea']];
const FONT = ['600 58px Georgia, serif', '700 56px "Helvetica Neue", Arial, sans-serif', 'italic 600 60px Georgia, serif', '500 56px "Avenir Next", Futura, sans-serif'];
const COLS = 4, ROWS = 8; let material;

function make() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  NAMES.forEach((n, i) => {
    const X = (i % COLS) * 512, Y = Math.floor(i / COLS) * 128, [bg, fg] = LOOK[(i * 5) % LOOK.length]; x.fillStyle = bg; x.fillRect(X, Y, 512, 128); x.fillStyle = fg; x.font = FONT[i % FONT.length];
    const w = x.measureText(n).width, k = Math.min(1, 450 / w); x.save(); x.translate(X + 256, Y + 66); x.scale(k, 1); x.fillText(n, 0, 0); x.restore(); if (i % 3 === 0) { x.strokeStyle = fg; x.lineWidth = 3; x.strokeRect(X + 12, Y + 12, 488, 104); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshLambertMaterial({ map: t });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLamps = worldUniforms.uLamps;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float iCell; varying float vFace;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvFace = normal.z < -0.5 ? 1. : 0.; vMapUv = (vec2(mod(iCell, ${COLS}.), ${ROWS - 1}. - floor(iCell / ${COLS}.)) + (vFace > 0.5 ? vec2(1. - uv.x, uv.y) * vec2(1., 1.) : vec2(0.03, 0.06))) / vec2(${COLS}., ${ROWS}.);`);
    sh.vertexShader = sh.vertexShader.replace('vec2(1. - uv.x, uv.y) * vec2(1., 1.)', 'uv');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps; varying float vFace;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uLamps * 0.85 * vFace;\n#include <opaque_fragment>');
  };
  return m;
}
const BOARD = new THREE.BoxGeometry(1, 1, 0.12);

// Markiza: skośny daszek z frędzlą, 1 m szerokości wzdłuż x, wysięg w stronę −z.
const AWNING = (() => {
  const g = new THREE.BufferGeometry(), a = [-0.5, 0.0, 0], b = [0.5, 0.0, 0], c = [0.5, -0.55, -1.25], d = [-0.5, -0.55, -1.25], e = [0.5, -0.78, -1.25], f = [-0.5, -0.78, -1.25], q = (A, B, C, D) => [...A, ...B, ...C, ...A, ...C, ...D];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...q(a, b, c, d), ...q(d, c, e, f)], 3)); g.computeVertexNormals(); return g;
})();
const awning = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
awning.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vS; attribute float iWide;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = (position.x + 0.5) * iWide * 2.6;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat w = fwidth(vS); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.84, 0.78), mix(smoothstep(0.5 - w, 0.5 + w, abs(fract(vS) - 0.5) * 2.), 0.5, smoothstep(0.3, 1., w)));');
};
const CLOTH = ['#8c2f2b', '#2f5a48', '#2b4468', '#b5702c', '#5a5f63'].map((c) => new THREE.Color(c));

export function buildSigns(list) {
  if (!list.length || typeof document === 'undefined') return [];
  material ||= make();
  const put = (g, m, l, y, sx, sy) => {
    const G = g.clone(), M = new THREE.InstancedMesh(G, m, l.length), o = new THREE.Object3D();
    l.forEach((s, i) => { o.position.set(s.x, s.y + y, s.z); o.rotation.set(0, -s.a, 0); o.scale.set(sx(s), sy, 1); o.updateMatrix(); M.setMatrixAt(i, o.matrix); });
    M.receiveShadow = true; M.computeBoundingSphere(); M.userData.lod = { at: 260, near: G, far: null }; return M;
  };
  const boards = put(BOARD, material, list, 0, (s) => s.w, 0.5); boards.geometry.setAttribute('iCell', new THREE.InstancedBufferAttribute(new Float32Array(list.map((s) => s.pick % NAMES.length)), 1));
  const out = [boards], shade = list.filter((s) => s.pick % 5 < 2);
  if (shade.length) { const m = put(AWNING, awning, shade, -0.26, (s) => s.w, 1); m.geometry.setAttribute('iWide', new THREE.InstancedBufferAttribute(new Float32Array(shade.map((s) => s.w)), 1)); shade.forEach((s, i) => m.setColorAt(i, CLOTH[s.pick % CLOTH.length])); m.castShadow = true; out.push(m); }
  return out;
}
