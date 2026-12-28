// Duże szyldy na dachach i fasadach: jeden atlas ze zmyślonymi nazwami i jedna siatka. Nocą litery świecą.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';

const H = 128;
const ROWS = {
  kompas: ['HOTEL KOMPAS', '#2c5a86', '700', 6], metronom: ['HOTEL METRONOM', '#1f6b52', '700', 8], skarbonka: ['Bank OKO', '#1c2f5c', '600', 1],
};
function atlas(ROWS, KEYS, W) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H * KEYS.length; const g = cv.getContext('2d'), fit = {}; g.textBaseline = 'middle'; g.textAlign = 'left';
  KEYS.forEach((k, i) => {
    const [text, color, weight, gap] = ROWS[k]; g.font = `${weight} 96px "Avenir Next", "Trebuchet MS", sans-serif`;
    const wide = [...text].reduce((s, ch) => s + g.measureText(ch).width + gap, -gap), q = Math.min(1, (W - 16) / wide);
    g.save(); g.translate(8, i * H + H / 2 + 4); g.scale(q, 1); g.fillStyle = color; let x = 0; for (const ch of text) { g.fillText(ch, x, 0); x += g.measureText(ch).width + gap; } g.restore();
    fit[k] = { u1: (wide * q + 16) / W, ratio: H / (wide * q + 16) };
    // Kolor liter także pod przezroczystymi pikselami, żeby mipmapy nie robiły ciemnej obwódki.
    const d = g.getImageData(0, i * H, W, H), c = new THREE.Color(color).getHex(THREE.SRGBColorSpace); for (let p = 0; p < d.data.length; p += 4) { d.data[p] = c >> 16; d.data[p + 1] = (c >> 8) & 255; d.data[p + 2] = c & 255; d.data[p + 3] = Math.max(1, d.data[p + 3]); } g.putImageData(d, 0, i * H);
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, fit };
}

// rows, width – inne napisy niż domyślne (srodmiescie-pkp.js): każdy zestaw ma własny atlas.
export function szyldy(worldUniforms, { rows = ROWS, width = 1024 } = {}) {
  const KEYS = Object.keys(rows), { t, fit } = atlas(rows, KEYS, width), p = [], n = [], uv = [], idx = [];
  const mat = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uLamps = worldUniforms.uLamps; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps;').replace('#include <opaque_fragment>', 'outgoingLight += (diffuseColor.rgb * 1.6 + 0.10) * uLamps;\n#include <opaque_fragment>'); };
  const row = (k) => { const i = KEYS.indexOf(k); return [1 - (i + 1) / KEYS.length, 1 - i / KEYS.length]; };
  const quad = (P, N, U) => { const b = p.length / 3; P.forEach((q, i) => { p.push(...q); n.push(...N); uv.push(...U[i]); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  return {
    // Płaski napis o szerokości w metrów; dir = strona, z której się go czyta; turn = czytany z dołu do góry.
    flat(frame, key, { u, v, y, w, dir, turn = false }) {
      const C = new Carver(frame), f = fit[key], h = w * f.ratio, [v0, v1] = row(key), along = dir === 'W' ? [1, 0] : dir === 'E' ? [-1, 0] : dir === 'N' ? [0, 1] : [0, -1], out = { W: [0, 1], E: [0, -1], N: [-1, 0], S: [1, 0] }[dir];
      const at = (s, q) => { const [x, z] = C.world(u + along[0] * s, v + along[1] * s); return [x, y + q, z]; }, N = [out[0] * C.c - out[1] * C.s, 0, out[0] * C.s + out[1] * C.c];
      if (turn) quad([at(h / 2, -w / 2), at(h / 2, w / 2), at(-h / 2, w / 2), at(-h / 2, -w / 2)], N, [[0, v0], [f.u1, v0], [f.u1, v1], [0, v1]]);
      else quad([at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)], N, [[0, v0], [f.u1, v0], [f.u1, v1], [0, v1]]);
    },
    // Napis na ścianie walca, środek pod kątem a (radiany w układzie u, v).
    arc(frame, key, { u, v, r, a, y, w }) {
      const C = new Carver(frame), f = fit[key], h = w * f.ratio, [v0, v1] = row(key), K = 10, half = w / r / 2;
      const at = (q, dy) => { const b = a - half + 2 * half * q, [x, z] = C.world(u + Math.cos(b) * r, v + Math.sin(b) * r); return [x, y + dy, z]; };
      for (let i = 0; i < K; i++) { const q0 = i / K, q1 = (i + 1) / K, b = a - half + half * (q0 + q1), N = [Math.cos(b) * C.c - Math.sin(b) * C.s, 0, Math.cos(b) * C.s + Math.sin(b) * C.c], U = (q) => f.u1 * (1 - q); quad([at(q0, -h / 2), at(q1, -h / 2), at(q1, h / 2), at(q0, h / 2)], N, [[U(q0), v0], [U(q1), v0], [U(q1), v1], [U(q0), v1]]); }
    },
    mesh() {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.name = 'szyldy'; m.renderOrder = 6; return m;
    },
  };
}
