// Napisy i banery Pałacu: jeden atlas i jedna siatka. Nazwy są opisowe (teatr, kino, muzeum), afisze zmyślone.
import * as THREE from 'three';
import { fotoUv, fotoPatch, fotoOn, fotoAt, NO_FOTO, LOOK } from '../../world/grafiki.js';
import { BANERY } from '../../data/grafiki.js';

const W = 1024, ROW = 80, SIGNS = {
  sala: ['SALA  KONGRESOWA', '#64221e', 9], restauracja: ['RESTAURACJA', '#26221d', 6], klub: ['KLUB MUZYCZNY', '#26221d', 6], teatr: ['TEATR', '#2f2a24', 14], lalki: ['TEATR LALEK', '#2f2a24', 10],
  dramat: ['TEATR DRAMATYCZNY', '#2f2a24', 8], kino: ['KINO', '#e4dfd0', 18], muzeum: ['MUZEUM', '#2f2a24', 14], technika: ['MUZEUM TECHNIKI', '#2f2a24', 8], mlodziez: ['PAŁAC MŁODZIEŻY', '#2f2a24', 8], info: ['INFORMACJA TURYSTYCZNA', '#2f2a24', 5], y1955: ['1955', '#7d6a45', 8], y1952: ['1952', '#7d6a45', 8],
  pkin: ['PAŁAC  KULTURY  I  NAUKI', '#b3202b', 7], dramatB: ['TEATR  DRAMATYCZNY', '#efe9db', 7], studio: ['STUDIO', '#efe9db', 14],
};
const KEYS = Object.keys(SIGNS), PW = 170, PH = 420, POSTERS = 6, H = KEYS.length * ROW + PH;

// Afisze: proste kompozycje z wymyślonymi tytułami.
function poster(g, i, x, y) {
  const ink = ['#1d2f3a', '#f1e7cf', '#20201e', '#f4efe2', '#5b1f1c', '#0f3b34'][i], paper = ['#e9dfc8', '#2d5c57', '#e6b93c', '#b5432f', '#e8d9c6', '#d8e0d2'][i], word = ['LATO', 'NOC', 'ECHO', 'WIATR', 'LALKA I KOT', 'OGRÓD'][i];
  g.save(); g.beginPath(); g.rect(x, y, PW, PH); g.clip(); g.fillStyle = paper; g.fillRect(x, y, PW, PH); g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 9;
  const cx = x + PW / 2, cy = y + 210;
  if (i === 0) { g.beginPath(); g.arc(cx, cy, 52, 0, 7); g.fill(); for (let k = 0; k < 12; k++) { const a = k * 0.5236; g.beginPath(); g.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62); g.lineTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80); g.stroke(); } }
  else if (i === 1) { g.beginPath(); g.arc(cx, cy, 58, 0, 7); g.fill(); g.fillStyle = paper; g.beginPath(); g.arc(cx + 26, cy - 14, 50, 0, 7); g.fill(); }
  else if (i === 2) for (let k = 1; k < 6; k++) { g.beginPath(); g.arc(cx, cy, k * 15, 0, 7); g.stroke(); }
  else if (i === 3) for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + 14, cy - 60 + k * 24); g.bezierCurveTo(cx - 20, cy - 95 + k * 24, cx + 20, cy - 25 + k * 24, x + PW - 14, cy - 60 + k * 24); g.stroke(); }
  else if (i === 4) { g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx - 44, cy - 14); g.lineTo(cx - 36, cy - 72); g.lineTo(cx - 6, cy - 40); g.moveTo(cx + 44, cy - 14); g.lineTo(cx + 36, cy - 72); g.lineTo(cx + 6, cy - 40); g.fill(); g.fillStyle = paper; g.fillRect(cx - 24, cy - 12, 12, 16); g.fillRect(cx + 12, cy - 12, 12, 16); }
  else for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(cx - 48 + k * 16, cy + 10, 7, 62 - Math.abs(k - 3) * 11, (k - 3) * 0.14, 0, 7); g.fill(); }
  g.fillStyle = ink; g.textAlign = 'center'; g.font = '700 34px "Avenir Next", "Trebuchet MS", sans-serif'; g.fillText(word, cx, y + 62, PW - 20); g.font = '500 15px "Avenir Next", "Trebuchet MS", sans-serif'; g.fillText('premiera', cx, y + 92); g.fillText('czerwiec · lipiec', cx, y + PH - 34); g.restore();
}

function atlas() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), fit = {}; g.textBaseline = 'middle'; g.textAlign = 'left';
  KEYS.forEach((k, i) => {
    const [text, color, gap] = SIGNS[k]; g.font = '700 62px Optima, "Trajan Pro", Georgia, serif'; const wide = [...text].reduce((s, ch) => s + g.measureText(ch).width + gap, -gap), q = Math.min(1, (W - 16) / wide);
    g.save(); g.translate(8, i * ROW + ROW / 2 + 3); g.scale(q, 1); g.fillStyle = color; let x = 0; for (const ch of text) { g.fillText(ch, x, 0); x += g.measureText(ch).width + gap; } g.restore();
    fit[k] = { u1: (wide * q + 16) / W, ratio: ROW / (wide * q + 16), v: [1 - ((i + 1) * ROW) / H, 1 - (i * ROW) / H] };
    // Barwa liter także pod przezroczystymi pikselami, żeby mipmapy nie robiły ciemnej obwódki.
    const d = g.getImageData(0, i * ROW, W, ROW), c = parseInt(color.slice(1), 16); for (let p = 0; p < d.data.length; p += 4) { d.data[p] = c >> 16; d.data[p + 1] = (c >> 8) & 255; d.data[p + 2] = c & 255; d.data[p + 3] = Math.max(1, d.data[p + 3]); } g.putImageData(d, 0, i * ROW);
  });
  g.textBaseline = 'alphabetic'; for (let i = 0; i < POSTERS; i++) poster(g, i, i * PW, KEYS.length * ROW);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, fit };
}

export function napisy(worldUniforms) {
  const { t, fit } = atlas(), p = [], n = [], uv = [], ph = [], idx = [];
  // Afisze (dolna część atlasu) są podświetlone z portyku, litery nocą ledwie widać, tylko „KINO” świeci.
  const mat = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false });
  const kino = fit.kino.v, pkin = fit.pkin.v;
  mat.onBeforeCompile = (sh) => { fotoPatch(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * uLamps * (vMapUv.y > ${kino[0].toFixed(4)} && vMapUv.y < ${kino[1].toFixed(4)} ? 1.8 : vMapUv.y > ${pkin[0].toFixed(4)} && vMapUv.y < ${pkin[1].toFixed(4)} ? 1.5 : vMapUv.y < ${(PH / H).toFixed(4)} ? 0.35 : 0.10);\n#include <opaque_fragment>`); };
  const strip = (at, N, u0, u1, v0, v1, seg, F) => { const b = p.length / 3; for (let i = 0; i <= seg; i++) { const q = i / seg, k = N(q); for (const [s, v] of [[0, v0], [1, v1]]) { p.push(...at(q, s)); n.push(...k); uv.push(u0 + (u1 - u0) * q, v); ph.push(...(F ? fotoAt(F, q, s) : NO_FOTO)); } } for (let i = 0; i < seg; i++) { const a = b + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
  const normal = (c, a, b) => [a * c.c - b * c.s, 0, a * c.s + b * c.c];
  return {
    // Napis na ścianie: c = Carver, dir = strona, z której się go czyta, t = środek wzdłuż ściany, plane = lico, y = środek, h = wysokość wiersza (litera ma ok. 0,55 h).
    flat(c, key, dir, plane, t0, y, h, out = 0.12) {
      const f = fit[key], w = h / f.ratio, s = dir === 'S' || dir === 'W' ? 1 : -1, ns = dir === 'S' || dir === 'N', way = dir === 'W' || dir === 'N' ? 1 : -1;
      const at = (q, v) => { const a = t0 + way * (q - 0.5) * w, o = plane + s * out, [x, z] = ns ? c.world(o, a) : c.world(a, o); return [x, y + (v - 0.5) * h, z]; };
      strip(at, () => (ns ? normal(c, s, 0) : normal(c, 0, s)), 0, f.u1, f.v[0], f.v[1], 1);
    },
    // Napis na walcu o środku (u, v) i promieniu r; a = kąt środka od osi +v ku +u w stopniach. Z zewnątrz czyta się go w stronę rosnących kątów.
    arc(c, key, u, v, r, a, y, h) {
      const f = fit[key], w = h / f.ratio, half = w / r / 2, A = (a * Math.PI) / 180, ang = (q) => A + (q - 0.5) * 2 * half;
      strip((q, s) => { const b = ang(q), [x, z] = c.world(u + Math.sin(b) * r, v + Math.cos(b) * r); return [x, y + (s - 0.5) * h, z]; }, (q) => normal(c, Math.sin(ang(q)), Math.cos(ang(q))), 0, f.u1, f.v[0], f.v[1], 14);
    },
    poster(c, i, dir, plane, t0, y0, y1, w) {
      const s = dir === 'S' || dir === 'W' ? 1 : -1, ns = dir === 'S' || dir === 'N', way = dir === 'W' || dir === 'N' ? 1 : -1, u0 = ((i % POSTERS) * PW + 1) / W;
      strip((q, v) => { const [x, z] = ns ? c.world(plane, t0 + way * (q - 0.5) * w) : c.world(t0 + way * (q - 0.5) * w, plane); return [x, v ? y1 : y0, z]; }, () => (ns ? normal(c, s, 0) : normal(c, 0, s)), u0, u0 + (PW - 2) / W, 0.002, PH / H - 0.002, 1, fotoOn(fotoUv(BANERY[i % POSTERS]), LOOK.PLOTNO, i, t0));
    },
    mesh() {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aFoto', new THREE.Float32BufferAttribute(ph, 4)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.name = 'napisy Pałacu'; m.renderOrder = 6; m.receiveShadow = true; m.userData.lod = { at: 260, near: g, far: null }; return m;
    },
  };
}
