import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, propMaterial, isFine, sweep, flat } from '../world/parts.js';
import { worldUniforms } from '../world/shared.js';
import { gaze, stride } from './crowd.js';
import { CLIPS, rowOf, clipTexture } from './human.js';
import { BONE } from './rig.js';
import { wDanych } from './uklad.js';
import { person } from './wardrobe.js';
import { graj, trzymaj, wykoncz } from './grajkowie-widok.js';
import { Repertuar } from './grajkowie.js';
import { Y, WIEC, KOSZ, FUTERAL, BANER, HASLA, TABLICZKI, GLOSY, patelniaRzeczy, patelniaChodzacy } from './patelnia-scena.js';
import { made, goly } from '../world/przedmioty.js';
import { toWorld, FRAME } from '../landmarks/patelnia.js';

// Zgromadzenie, grajek i handel na patelni: przedmioty, rzeczy w dłoniach i zachowanie ludzi. Miejsca i hasła: patelnia-scena.js.
// Dźwięk steruje sceną przez mow(); bez niego mówca i tłum zmieniają się sami.
const W = 2048, H = 1280, CW = 512, CH = 384, PAPER = 34, LITTER = 16, NEAR = 105, TURN = (FRAME.angle * Math.PI) / 180, UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (k) => { const v = Math.sin(k * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const col = (g, h) => paint(g, ...new THREE.Color(h).toArray()), uv = (x, y) => [x / W, 1 - y / H];

// ---------- druk ----------
// Ręczne pismo na płótnie `g`; używa go też misja „Ostatnia małpka”.
export function pismo(g) {
  const HAND = '"Marker Felt", "Chalkboard SE", "Comic Sans MS", cursive', lines = (text, max) => { const out = ['']; for (const w of text.split(' ')) { if (out.at(-1) && (out.at(-1) + w).length > max) out.push(''); out[out.length - 1] += (out.at(-1) ? ' ' : '') + w; } return out; };
  // Każda litera osobno i trochę krzywo, jak pisane pędzlem.
  const hand = (text, cx, cy, size, width, seed) => { g.font = `800 ${size}px ${HAND}`; const k = Math.min(1, width / g.measureText(text).width); if (k < 1) g.font = `800 ${(size *= k)}px ${HAND}`; let x = cx - g.measureText(text).width / 2; [...text].forEach((c, i) => { const w = g.measureText(c).width; g.save(); g.translate(x + w / 2, cy + (rnd(seed + i) - 0.5) * size * 0.1); g.rotate((rnd(seed + i * 3) - 0.5) * 0.12); g.fillText(c, 0, 0); g.restore(); x += w; }); };
  return { hand, lines, rnd };
}
function atlas() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  const { hand, lines } = pismo(g);
  const PAL = [['#f4f0e4', '#1d1d1f', '#c23a2e'], ['#fff6c9', '#1c2f5c', '#1c2f5c'], ['#f7f7f3', '#1f5a3c', '#c23a2e'], ['#c79a66', '#1b1a18', '#1b1a18'], ['#f4f0e4', '#5a2468', '#1d1d1f'], ['#e9e7df', '#4a5a78', '#4a5a78'], ['#ffd94a', '#1d1d1f', '#c23a2e']];
  HASLA.forEach((t, i) => {
    const x = (i % 4) * CW, y = Math.floor(i / 4) * CH, [bg, a, b] = PAL[i % PAL.length]; g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip(); g.fillStyle = bg; g.fillRect(x, y, CW, CH);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(90,70,40,${0.02 + 0.03 * rnd(i * 50 + k)})`; g.fillRect(x + rnd(k + i) * CW, y + rnd(k * 3 + i) * CH, 60 * rnd(k), 3); }
    const L = lines(t, t.length > 24 ? 12 : 10), step = Math.min(118, 340 / L.length), wet = t.includes('ZMÓKŁ'); if (wet) g.globalAlpha = 0.85;
    L.forEach((l, k) => { g.fillStyle = k % 2 ? b : a; hand(l, x + CW / 2, y + CH / 2 + (k - (L.length - 1) / 2) * step, step * 0.98, CW - 46, i * 31 + k * 7); });
    if (wet) for (let k = 0; k < 46; k++) { const px = x + 30 + rnd(k * 5) * (CW - 60), py = y + 70 + rnd(k * 9) * 200, h = 30 + rnd(k * 2) * 90, q = g.createLinearGradient(0, py, 0, py + h); q.addColorStop(0, 'rgba(74,90,120,0.5)'); q.addColorStop(1, 'rgba(74,90,120,0)'); g.fillStyle = q; g.fillRect(px, py, 3 + rnd(k) * 6, h); }
    g.restore();
  });
  { const x = 3 * CW, y = CH; g.fillStyle = '#f6f3ea'; g.fillRect(x, y, CW, CH); g.fillStyle = '#c23a2e'; g.fillRect(x, y, CW, 96); g.fillStyle = '#fff'; g.font = '800 58px sans-serif'; g.fillText('CAŁA PRAWDA', x + CW / 2, y + 50); g.fillStyle = '#55524c'; for (let k = 0; k < 11; k++) g.fillRect(x + 30, y + 122 + k * 23, (CW - 60) * (0.7 + 0.3 * rnd(k)), 9); } // ulotka
  g.fillStyle = '#f7f5ee'; g.fillRect(0, 768, 1440, 256); g.fillStyle = '#c23a2e'; g.fillRect(0, 768, 1440, 14); g.fillRect(0, 1010, 1440, 14); g.fillStyle = '#1b1b1e'; hand(BANER, 720, 900, 236, 1330, 5);
  Object.values(TABLICZKI).forEach((t, i) => { const [a, b] = t.split('|'), x = i * CW, y = 1024; g.fillStyle = ['#f7f5ee', '#23312a', '#c79a66'][i]; g.fillRect(x, y, CW, 256); g.fillStyle = ['#c23a2e', '#f4f0e4', '#1b1a18'][i]; lines(a, i ? 9 : 11).forEach((l, k, L) => hand(l, x + CW / 2, y + 92 + (k - (L.length - 1) / 2) * 76, 82, CW - 40, i * 17 + k)); g.globalAlpha = 0.85; hand(b, x + CW / 2, y + 212, 44, CW - 40, i * 11 + 3); g.globalAlpha = 1; });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Prostokąt z wycinkiem atlasu; patrzy na +x, środek w (0, 0, 0).
function card(w, h, [x, y, cw, ch]) { const g = new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, ...uv(x + q.getX(i) * cw, y + (1 - q.getY(i)) * ch)); return g; }

// ---------- przedmioty stałe (+x = w stronę placu) ----------
const rod = (a, b, r, c) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(); return made('lakier', col(new THREE.CylinderGeometry(r, r, L, 7).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(...a), c)); };
const BLOOM = ['#d8343f', '#f0b429', '#e58aa0', '#f4f0e4', '#c23a7a', '#e8793a', '#8a5fb0'];
const CUP = new THREE.LatheGeometry([[0.003, 0], [0.024, 0.012], [0.031, 0.034], [0.025, 0.06], [0.008, 0.072]].map((p) => new THREE.Vector2(...p)), 7); // kielich tulipana
const bunch = (x, y, z, c, seed, n = 9) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = 0.03 + 0.026 * Math.sqrt(i), h = 0.2 + 0.1 * rnd(seed + i), X = x + Math.cos(a) * r * 1.7, Z = z + Math.sin(a) * r * 1.7; return [rod([x + Math.cos(a) * r * 0.5, y, z + Math.sin(a) * r * 0.5], [X, y + h, Z], 0.005, '#4d7a3c'), col(CUP.clone().scale(...Array(3).fill(0.85 + 0.3 * rnd(seed * 3 + i))).rotateY(i).translate(X, y + h - 0.012, Z), c)]; }).flat();
const MAKE = {
  kolumna: () => [...[0, 2.1, 4.2].map((a) => rod([0, 0.55, 0], [Math.cos(a) * 0.42, 0.01, Math.sin(a) * 0.42], 0.014, '#2a2b2e')), rod([0, 0.45, 0], [0, 1.4, 0], 0.02, '#2a2b2e'), col(box(0.32, 0.6, 0.36, 0, 1.66, 0), '#1c1d20'), col(new THREE.CylinderGeometry(0.135, 0.135, 0.012, 20).rotateZ(Math.PI / 2).translate(0.163, 1.56, 0), '#3d3f44'), col(new THREE.CylinderGeometry(0.05, 0.05, 0.016, 14).rotateZ(Math.PI / 2).translate(0.163, 1.56, 0), '#17181a'), col(box(0.012, 0.11, 0.22, 0.162, 1.83, 0), '#34363b')],
  stolik: () => [col(box(0.72, 0.03, 1.6, 0, 0.74, 0), '#e9e6dc'), col(box(0.012, 0.52, 1.6, 0.355, 0.49, 0), '#f1eee5'), ...[-0.72, 0.72].flatMap((z) => [-0.3, 0.3].map((x) => rod([x, 0, z], [x, 0.74, z], 0.015, '#77797c'))), ...[-0.55, -0.3, 0.02, 0.3].map((z, i) => col(box(0.21, 0.04 + 0.025 * i, 0.15, 0.1, 0.775 + 0.0125 * i, z), ['#f6f3ea', '#efe9d6', '#f6f3ea', '#e9e4d2'][i])), col(cyl(0.045, 0.045, 0.24, 14, -0.12, 0.875, 0.6), '#3f6f5c'), col(cyl(0.035, 0.04, 0.05, 14, -0.12, 1.02, 0.6), '#c9ccce')], // termos z przemówienia
  karton: () => [col(box(0.4, 0.34, 0.52, 0, 0.17, 0), '#b48a5c'), col(box(0.3, 0.08, 0.4, 0, 0.36, 0), '#f3f0e6')],
  kosz: () => [col(cyl(0.21, 0.18, 0.78, 16, 0, 0.42, 0), '#3b4a42'), col(new THREE.TorusGeometry(0.21, 0.018, 6, 18).rotateX(Math.PI / 2).translate(0, 0.82, 0), '#6f7a74'), col(cyl(0.19, 0.19, 0.01, 16, 0, 0.8, 0), '#101211')],
  stolek: () => [col(box(0.36, 0.03, 0.4, 0.0, 0.43, 0), '#2f4668'), ...[-0.16, 0.16].flatMap((z) => [rod([-0.17, 0, z], [0.16, 0.42, z], 0.011, '#8c9196'), rod([0.17, 0, z], [-0.16, 0.42, z], 0.011, '#8c9196')])],
  krzeslo: (M) => (M ? [M('plastic_monobloc_chair_01', 0, 0, 0, 1, Math.PI / 2)] : [...MAKE.stolek(), ...[-0.18, 0.18].map((z) => rod([-0.17, 0.42, z], [-0.25, 0.88, z], 0.011, '#8c9196')), col(new THREE.BoxGeometry(0.02, 0.2, 0.38).rotateZ(0.17).translate(-0.235, 0.78, 0), '#2f4668')]),
  futeral: () => [col(box(0.44, 0.08, 0.6, 0, 0.04, 0), '#1d1d20'), col(box(0.4, 0.02, 0.56, 0, 0.085, 0), '#7a2430'), col(new THREE.BoxGeometry(0.44, 0.07, 0.6).rotateZ(1.25).translate(-0.3, 0.24, 0), '#1d1d20'), ...Array.from({ length: 22 }, (_, i) => col(cyl(0.012, 0.012, 0.004, 8, Math.sin(i * 7) * 0.17, 0.099, Math.cos(i * 11) * 0.24), i % 3 ? '#c9a24c' : '#c8c9ca')), col(box(0.06, 0.003, 0.13, 0.08, 0.098, 0.06), '#8fae8b')],
  kwiaty: (M) => { const out = []; if (M) { out.push(col(box(0.2, 0.03, 1.12, 0.4, 0.015, -0.36), '#3c4046')); for (let i = 0; i < 5; i++) { const z = -0.82 + i * 0.23; out.push(col(cyl(0.075, 0.055, 0.12, 12, 0.4, 0.09, z), '#a9603f'), M(`flower_gazania_${'efcef'[i]}`, 0.4, 0.145, z, 1, i * 2)); } } for (let r = 0; r < 2; r++) { out.push(col(box(0.27, 0.05 + r * 0.24, 1.9, 0.14 - r * 0.28, (0.05 + r * 0.24) / 2, 0), '#8a6a48')); for (let i = 0; i < 6; i++) { const x = 0.14 - r * 0.28, y = 0.05 + r * 0.24, z = -0.78 + i * 0.312, k = i + r * 6; out.push(col(cyl(0.12, 0.09, 0.26, 12, x, y + 0.13, z), k % 3 ? '#2d3a44' : '#d9d9d4'), ...bunch(x, y + 0.2, z, BLOOM[k % BLOOM.length], k * 13), ...bunch(x + 0.045, y + 0.17, z + 0.05, BLOOM[(k + (k % 2)) % BLOOM.length], k * 13 + 5, 5)); } } return out; },
  bulki: (M) => { const out = [col(box(0.7, 0.04, 1.2, 0, 0.72, 0), '#d8cfb8'), col(box(0.01, 0.3, 1.2, 0.345, 0.56, 0), '#c65f57')]; for (const x of [-0.3, 0.3]) for (const z of [-0.54, 0.54]) out.push(rod([x, 0, z], [x, 0.72, z], 0.014, '#8c9196')); for (let k = 0; k < 3; k++) { out.push(col(box(0.44, 0.05, 0.34, 0.05, 0.765, -0.38 + k * 0.38), '#b08a55')); if (M && !k) { for (let i = 0; i < 9; i++) out.push(M('croissant', -0.09 + (i % 3) * 0.14, 0.79, -0.5 + Math.floor(i / 3) * 0.12, 0.62, i * 0.21 - 0.3 + Math.PI / 2)); } else for (let i = 0; i < 12; i++) out.push(col(new THREE.SphereGeometry(0.052, 8, 5).scale(1, 0.55, 1).translate(-0.1 + (i % 4) * 0.1, 0.805, -0.48 + k * 0.38 + Math.floor(i / 4) * 0.1), ['#c98a3e', '#8a5a30', '#d9a85a'][k])); }
    out.push(rod([-0.3, 0, -0.66], [-0.3, 2.25, -0.66], 0.018, '#c9ccce')); const cloth = []; for (let i = 0; i < 8; i++) { const g = new THREE.ConeGeometry(1.05, 0.36, 1, 1, true, (i * Math.PI) / 4, Math.PI / 4); for (const under of [0, 1]) { const q = g.toNonIndexed(); if (under) { for (const k of ['position', 'normal']) { const A = q.attributes[k]; for (let j = 0; j < A.count; j += 3) { const a = [A.getX(j), A.getY(j), A.getZ(j)]; A.setXYZ(j, A.getX(j + 1), A.getY(j + 1), A.getZ(j + 1)); A.setXYZ(j + 1, ...a); } } q.attributes.normal.array.forEach((v, j, N) => { N[j] = -v; }); } const c = col(q, i % 2 ? '#e8e2d2' : '#c65f57'); c.translate(-0.3, 2.2, -0.66); cloth.push(c); } } return [...out, ...cloth]; },
  wieszak: () => { const out = [rod([0, 1.45, -0.8], [0, 1.45, 0.8], 0.014, '#a9adb0')]; for (const z of [-0.8, 0.8]) out.push(rod([0, 0, z], [0, 1.45, z], 0.014, '#a9adb0'), rod([-0.25, 0.02, z], [0.25, 0.02, z], 0.014, '#a9adb0')); for (let i = 0; i < 13; i++) { const c = ['#3f6fb5', '#c96f5d', '#f0ede4', '#2a4a42', '#d9b45c', '#6b5068', '#23262b'][(i * 3) % 7], z = -0.68 + i * 0.113, h = 0.62 + 0.25 * rnd(i); out.push(col(new THREE.CylinderGeometry(0.09, 0.23, h, 8, 1).scale(1, 1, 0.16).translate(0, 1.38 - h / 2, z), c)); } return out; },
};
export const stoiskoKwiatow = () => MAKE.kwiaty().map((g) => goly(made('zwykly', g))); // to samo stoisko stoi w przejściu podziemnym (underground/przejscie-ludzie.js)
const STUFF = { stolik: 'plastik', karton: 'papier', kosz: 'lakier', stolek: 'plotno', krzeslo: 'plotno', futeral: 'skora', kolumna: 'plastik', wieszak: 'plotno' }; // materiał części bez własnego
export function still(list, M, y0 = Y) { return mergeGeometries(list.flatMap((r) => MAKE[r.kind](M).map((g) => made(STUFF[r.kind] ?? 'zwykly', g)).map((g) => (g.index ? g.toNonIndexed() : g).rotateY(-r.ang).translate(r.x, y0, r.z)))); }
// Gotowe modele z Poly Haven (scripts/patelnia-modele.mjs): kwiaty w doniczkach, rogale, krzesło. Zanim się wczytają, stoją prostsze zamienniki z klocków.
async function models() {
  const res = await fetch(`${import.meta.env.BASE_URL}data/patelnia.bin`); if (!res.ok) return null; const buf = await res.arrayBuffer(), text = new TextDecoder(); if (text.decode(new Uint8Array(buf, 0, 4)) !== 'PAT1') return null; const kit = {}, c = new THREE.Color();
  for (const { id, n, i, at } of JSON.parse(text.decode(new Uint8Array(buf, 4, 1020)))) {
    const o = 1024 + at, P = new DataView(buf, o), N = new Int8Array(buf, o + n * 6, n * 3), K = new Uint8Array(buf, o + n * 9, n * 3), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n * 3), k = new Float32Array(n * 3), x = new Uint16Array(i);
    for (let j = 0; j < n * 3; j++) { p[j] = P.getInt16(j * 2, true) / 10000; q[j] = N[j] / 127; } for (let j = 0; j < n; j++) c.setRGB(K[j * 3] / 255, K[j * 3 + 1] / 255, K[j * 3 + 2] / 255, THREE.SRGBColorSpace).toArray(k, j * 3); for (let j = 0; j < i; j++) x[j] = P.getUint16(n * 12 + j * 2, true);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.setIndex(new THREE.BufferAttribute(x, 1)); kit[id] = g;
  }
  return (id, x, y, z, size = 1, turn = 0) => kit[id].clone().scale(size, size, size).rotateY(turn).translate(x, y, z);
}
function print(list) {
  const out = [], put = (g, r, x, y, z = 0) => out.push(g.translate(x, y, z).rotateY(-r.ang).translate(r.x, Y, r.z)), of = (k) => list.find((r) => r.kind === k);
  { const [x, z] = toWorld(...WIEC.uv(0, 0.09)); put(card(5.5, 0.98, [0, 768, 1440, 256]), { x, z, ang: WIEC.ang() + TURN }, 0, 3.2); }
  put(card(0.86, 0.43, [0, 1024, CW, 256]), of('stolik'), 0.366, 0.48); put(card(0.62, 0.31, [CW, 1024, CW, 256]), of('kwiaty'), 0.285, 0.2, 0.55); put(card(0.7, 0.35, [CW * 2, 1024, CW, 256]), of('bulki'), 0.352, 0.5); return mergeGeometries(out);
}

// ---------- rzeczy w dłoniach ----------
// Plakat (kij i dwustronna tablica) albo sama tablica; hasło wybiera atrybut instancji aCell.
export function signs(map, n, stick, { W: w = W, H: h = H, CW: cw = CW, CH: ch = CH, bialy = [1700, 900] } = {}) {
  const front = card(0.76, 0.57, [0, 0, CW, CH]), back = front.clone().rotateY(Math.PI), parts = [front.translate(0.018, 0, 0), back.translate(-0.006, 0, 0)]; for (const g of parts) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, i % 2, i < 2 ? 1 : 0); }
  const flat = parts.map((g) => { const q = g.toNonIndexed(); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(18).fill(1), 3)); return q; }); if (stick) { const s = col(new THREE.CylinderGeometry(0.013, 0.013, 1.5, 6).translate(0, -0.45, 0), '#b08a5c'); s.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(s.attributes.position.count * 2).fill(-1), 2)); flat.push(s); }
  const g = mergeGeometries(flat); g.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2));
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true }); m.customProgramCacheKey = () => `patelnia-plakat ${w} ${h}`;
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = uv.x < -0.5 ? vec2(${(bialy[0] / w).toFixed(4)}, ${(1 - bialy[1] / h).toFixed(4)}) : aCell + (uv * 0.98 + 0.01) * vec2(${(cw / w).toFixed(5)}, ${(ch / h).toFixed(5)});`); };
  return new THREE.InstancedMesh(g, m, n);
}
function flags(n) {
  const cloth = new THREE.PlaneGeometry(1.0, 0.62, 10, 2).translate(0.5, 0, 0).toNonIndexed(), p = cloth.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const up = p.getY(i) + p.getY(i + 1) + p.getY(i + 2) > 0; for (let j = 0; j < 3; j++) c.set(up ? [0.86, 0.86, 0.84] : [0.62, 0.02, 0.05], (i + j) * 3); } cloth.setAttribute('color', new THREE.BufferAttribute(c, 3)); cloth.deleteAttribute('uv');
  const g = mergeGeometries([cloth, col(new THREE.CylinderGeometry(0.013, 0.013, 2.0, 6).translate(0, -0.65, 0), '#c9b08a')]), m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'patelnia-flaga';
  m.onBeforeCompile = (sh) => { sh.uniforms.uTime = worldUniforms.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float w = max(position.x - 0.02, 0.), f = uTime * 5.2 + instanceMatrix[3].x * 3.; transformed.z += w * 0.16 * sin(position.x * 6.5 - f + position.y * 1.5); transformed.y -= w * w * 0.16 + w * 0.03 * sin(f * 0.7); }'); };
  return new THREE.InstancedMesh(g, m, n);
}
// Akordeon z bliska: miech jako jedna harmonijka (każda krawędź ma własne aSide, więc fałdy się rozchylają), białe klawisze osobno, guziki basów, kratka, narożniki i pasy.
// Barwy tylko z listy CZESCI w grajkowie-widok.js, bo po nich części dostają materiał.
function akordeonHd(put) {
  const FA = 17, brzeg = (k) => { const big = k % 2 === 0, a = big ? 0.094 : 0.081, b = big ? 0.168 : 0.153, c = 0.014; return [[a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b], [a - c, -b], [a, -b + c]]; }, P = [], N = [], K = [], U = [], n = 2 * FA, C = ['#e4ddcc', '#5d1620'].map((h) => new THREE.Color(h)), z = (u) => u * 0.17;
  for (let k = 0; k < n; k++) { const u = [k, k + 1].map((q) => (q / n) * 2 - 1), A = brzeg(k), B = brzeg(k + 1), c = C[k % 4 < 2 ? 1 : 0]; for (let j = 0; j < 8; j++) { const i = (j + 1) % 8, q = [[A[j], 0], [A[i], 0], [B[i], 1], [B[j], 1]], v = ([p, e]) => new THREE.Vector3(p[0], p[1], z(u[e])), m = v(q[1]).sub(v(q[0])).cross(v(q[3]).sub(v(q[0]))).normalize(), o = m.x * (A[j][0] + A[i][0]) + m.y * (A[j][1] + A[i][1]) < 0; if (o) m.negate(); for (const w of o ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const [p, e] = q[w]; P.push(p[0], p[1], -u[e] * 0.07); N.push(m.x, m.y, m.z); K.push(c.r, c.g, c.b); U.push(u[e]); } } } // −0,07 chowa końce w skrzynkach przy każdym rozwarciu
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); put(g, 0); g.setAttribute('aSide', new THREE.Float32BufferAttribute(U, 1));
  for (let i = 0; i < 16; i++) put(col(box(0.002, 0.0012, 0.03, 0.1105, -0.16 + i * 0.0213, 0.035), '#17181a'), 1); // szpary między białymi klawiszami
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) put(col(cyl(0.0042, 0.0045, 0.005, 10, 0, 0, 0).rotateZ(-Math.PI / 2).translate(0.102, -0.13 + i * 0.0225 + r * 0.004, -0.004 + r * 0.0125), '#f1efe6'), -1); // guziki basów
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) put(col(box(0.003, 0.05, 0.0022, 0.1005, 0.15, -s * 0.03 - 0.03 + i * 0.01), '#c9b48c'), s); for (const y of [-1, 1]) for (const x of [-1, 1]) put(col(box(0.026, 0.026, 0.103, x * 0.0885, y * 0.1685, -s * 0.03), '#c9b48c'), s); // kratka i okucia
    put(col(sweep([[-0.1, 0.15, -s * 0.03], [-0.15, 0.1, -s * 0.03], [-0.165, 0, -s * 0.03], [-0.15, -0.1, -s * 0.03], [-0.1, -0.15, -s * 0.03]], flat(0.034, 0.004), { bend: 0.08, up: [0, 0, 1] }), '#17181a'), s); }
}
// Akordeon: skrzynki i miech rozsuwa uniform (połowa szerokości w metrach).
const akordeonG = () => {
  const parts = [], put = (g, side) => { const n = g.attributes.position.count; g.setAttribute('aSide', new THREE.BufferAttribute(new Float32Array(n).fill(side), 1)); parts.push(g); };
  for (const s of [-1, 1]) { put(col(box(0.2, 0.36, 0.1, 0, 0, -s * 0.03), '#8f1f2b'), s); put(col(box(0.21, 0.02, 0.104, 0, 0.12, -s * 0.03), '#c9b48c'), s); } put(col(box(0.05, 0.34, 0.03, 0.085, 0, 0.035), '#f1efe6'), 1); for (let i = 0; i < 9; i++) put(col(box(0.03, 0.012, 0.032, 0.1, -0.14 + i * 0.035, 0.036), '#17181a'), 1);
  if (isFine()) akordeonHd(put); else for (let i = 0; i < 9; i++) put(col(box(i % 2 ? 0.19 : 0.165, i % 2 ? 0.34 : 0.31, 0.022, 0, 0, 0), i % 2 ? '#e4ddcc' : '#5d1620'), ((i - 4) / 4) * 0.62);
  return mergeGeometries(parts);
};
export function accordion(open) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.customProgramCacheKey = () => 'patelnia-akordeon'; m.onBeforeCompile = (sh) => { sh.uniforms.uOpen = open; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSide; uniform float uOpen;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += aSide * uOpen;'); };
  const A = new THREE.Mesh(akordeonG(), m); A.userData.make = akordeonG; return A;
}

export class Patelnia {
  constructor(scene, idlers, solids) {
    this.idlers = idlers; this.pool = idlers.pool; this.solids = solids; this.glosy = GLOSY; const map = atlas(), G = (this.group = new THREE.Group()), rzeczy = patelniaRzeczy(); G.name = 'patelnia scena'; G.userData.place = 'both'; [this.x, this.z] = toWorld(-2, 30);
    const print_ = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }), S = idlers.spots.filter((s) => s.rola), of = (k) => S.filter((s) => s.rzecz === k).length;
    this.stoi = new THREE.Mesh(still(rzeczy), propMaterial); this.stoi.castShadow = this.stoi.receiveShadow = true; this.druk = new THREE.Mesh(print(rzeczy), print_); this.druk.receiveShadow = true;
    this.plakat = signs(map, Math.max(1, of('plakat')), true); this.tablica = signs(map, Math.max(1, of('tablica')), false); this.flaga = flags(Math.max(1, of('flaga'))); this.papier = new THREE.InstancedMesh(card(0.15, 0.21, [CW * 3, CH, CW, CH]), print_, PAPER);
    this.miech = { value: 0.2 }; this.akordeon = wykoncz(accordion(this.miech)); /* uchwyt: siatka to children[0] */ this.mikrofon = new THREE.Mesh(mergeGeometries([col(cyl(0.014, 0.011, 0.17, 10, 0, 0, 0), '#1c1d20'), col(new THREE.SphereGeometry(0.027, 12, 8).translate(0, 0.1, 0), '#7d8287')]), propMaterial); this.moneta = new THREE.Mesh(col(cyl(0.013, 0.013, 0.004, 10, 0, 0, 0), '#d9b45c'), propMaterial); this.moneta.visible = false;
    for (const m of [this.plakat, this.tablica, this.flaga, this.papier]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; } for (const m of [this.plakat, this.tablica, this.akordeon.children[0]]) m.castShadow = true;
    ['stoi', 'druk', 'plakat', 'tablica', 'flaga', 'papier', 'akordeon', 'mikrofon', 'moneta'].forEach((k) => { this[k].name = `patelnia ${k}`; this[k].frustumCulled = k === 'stoi' || k === 'druk'; G.add(this[k]); }); this.akordeon.children[0].frustumCulled = false; scene.add(G);
    for (const m of [this.plakat, this.tablica, this.flaga, this.papier, this.mikrofon, this.moneta, this.akordeon.children[0]]) m.receiveShadow = true; // w cieniu wieżowców nie mogą świecić jak w słońcu
    models().then((M) => { if (!M) return; const old = this.stoi.geometry; this.stoi.geometry = still(rzeczy, M); old.dispose(); }).catch((e) => console.warn('patelnia: brak modeli', e));
    this.klatki = clipTexture().image; this.v = [0, 0, 0]; this.o = new THREE.Object3D(); this.q = new THREE.Quaternion(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.m = new THREE.Matrix4();
    this.rep = new Repertuar(); this.muzyka = null; // utwory akordeonisty; src/audio/grajek.js czyta położenie i głośność z `muzyka`
    // Faza zgromadzenia: 'mowi', 'tlum', 'cisza' albo 'zaczepka' (przechodzień przerywa mówcy).
    this.faza = 'cisza'; this.koniec = 0; this.nr = 0; this.ruch = 'mowa'; this.led = false; this.usta = {}; this.glos = {}; this.sluchacze = new Set();
    this.dary = new Map(); this.leci = []; this.pytani = new WeakMap(); this.smieci = Array.from({ length: LITTER }, (_, i) => (i < 9 ? this.floor(i) : null)); this.next = LITTER - 1;
    this.ludzie = patelniaChodzacy().map((w) => { const [[x, z], ang] = w.kroki[0], a = this.pool.add({ live: false, x, y: Y, z, ang, f: 0, shift: w.seed, speed: 0, pace: 1.25, gait: 2, mix: 1, rowA: 1, rowB: 1, px: x, pz: z, rest: w.kroki[0][2], clip: w.opt.woman ? 'walkW' : 'walkM', chod: w.opt.woman ? 'walkW' : 'walkM', turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, talk: null, play: null, dodge: null, wlasny: true /* jak w typy-widok.js */, open: 0, smile: 0, brow: 0, w, i: 0, t: rnd(w.seed) * 6, v: 0, was: 0, przed: null, k: 1, done: false }); this.pool.dress(a, person(w.seed, w.opt)); return a; });
  }
  get gra() { return this.rep.gra; } // true, gdy utwór brzmi
  floor(i) { const [u, v] = WIEC.uv(-5.4 + (rnd(i) - 0.5) * 5, 7.6 + rnd(i + 20) * 2.4), [x, z] = toWorld(u, v); return [x, z, rnd(i + 40) * 6]; }

  // ---------- sterowanie dźwiękiem ----------
  // Kwestia osoby z GLOSY: mow('mowca', { czas: 4.2, nr: 13 }). Po wywołaniu scena sama nie zmienia faz, dopóki od końca ostatniej kwestii nie minie 12 s. Tłum: mow('tlum4', { czas }) podnosi plakaty i zaczyna klaskanie.
  mow(id, { czas = 3, nr = 0 } = {}) { const t = this.pool.time; this.led = true; this.znak = t + czas; this.glos[id] = t + czas; this.usta[id] = null; this.nr = nr; if (id === 'mowca') this.start('mowi', t, czas, nr); else if (id.startsWith('tlum')) this.start('tlum', t, czas); else if (id === 'przechodzien') this.start('zaczepka', t, czas); }
  // Rozwarcie ust 0–1 z głośności nagrania, co klatkę; bez tego usta idą sylabami.
  otworz(id, v) { this.usta[id] = v; }
  cisza(id) { delete this.glos[id]; if (id === 'mowca' && this.faza === 'mowi') this.start('cisza', this.pool.time, 1); }
  // Zdarzenia: { co: 'faza', faza }, { co: 'ulotka', id, bierze }, { co: 'moneta' }. Po końcu kwestii mówcy przychodzi 'cisza': to chwila na odpowiedź tłumu.
  sluchaj(f) { this.sluchacze.add(f); return () => this.sluchacze.delete(f); }
  emit(e) { for (const f of this.sluchacze) f(e); }
  start(faza, t, czas, nr = 0) {
    this.faza = faza; this.od = t; this.koniec = t + czas; if (faza === 'mowi') { const l = ['mowa', 'mowaPiesc', 'mowaPalec', 'mowaRece'].filter((c) => c !== this.ruch); this.ruch = { 14: 'mowaPalec', 16: 'mowaRece', 17: 'mowaRece', 21: 'mowaPiesc', 23: 'mowaRece' }[nr] ?? l[Math.floor(Math.random() * l.length)]; } this.emit({ co: 'faza', faza });
  }
  beat(t) {
    if (this.led && t - this.znak > 12) { this.led = false; this.koniec = 0; } // dźwięk zamilkł: wraca własny rytm
    if (t < this.koniec) return; if (this.led) { if (this.faza !== 'cisza') this.start('cisza', t, 1e9); return; } const u = Math.random(), was = this.faza;
    if (was === 'mowi') u < 0.62 ? this.start('tlum', t, 2.2 + u) : u < 0.76 ? this.start('zaczepka', t, 2) : this.start('cisza', t, 1 + u); else if (was === 'zaczepka') this.start('mowi', t, 2.4, 23); else if (was === 'tlum') this.start('cisza', t, 0.7); else this.start('mowi', t, 3 + u * 3.5);
  }

  // ---------- ludzie ----------
  // Płynna zmiana ruchu; najwyżej dwa naraz.
  go(p, want, dt, t, rate = 1) {
    let r = p.ruch; if (!r || r.spot !== p.spot) r = p.ruch = { spot: p.spot, from: p.spot.clip, to: p.spot.clip, k: 0, talk: { mate: null, says: true, open: undefined, mood: 'krzyk' }, ang: p.spot.ang };
    if (r.to !== want) { if (r.to === r.from) { r.to = want; r.k = 0; } else if (r.from === want) { r.from = r.to; r.to = want; r.k = 1 - r.k; } } if (r.to !== r.from && (r.k += dt * 2.6) >= 1) { r.from = r.to; r.k = 0; }
    const row = (c) => rowOf(c, (t / CLIPS[c].dur) * rate + p.shift); p.rowA = row(r.from); p.rowB = r.to === r.from ? p.rowA : row(r.to); p.mix = r.to === r.from ? 0 : r.k * r.k * (3 - 2 * r.k); p.clip = r.to; return r;
  }
  says(p, id, on, mood = 'krzyk') { const T = p.ruch.talk; if (on) { T.open = this.usta[id] ?? undefined; T.mood = mood; if (!p.talk) p.talk = T; } else if (p.talk === T) p.talk = null; }
  to(p, x, z) { return clamp(-wrap(Math.atan2(z - p.z, x - p.x) - p.ang), -1.1, 1.1); }
  // Jedna klatka osoby z rolą; woła ją idlers.js zamiast zwykłego ruchu.
  act(p, dt, t, C) {
    const s = p.spot, F = this.faza, late = (p.shift % 1) * 0.5, on = t - this.od > late, id = s.id, said = this.glos[id] > t, sp = this.kto?.mowca;
    if (s.rola === 'mowca') { const says = F === 'mowi', h = this.kto?.przechodzien; this.go(p, says ? this.ruch : 'mowaCisza', dt, t); this.says(p, id, says); gaze(p, h && (F === 'zaczepka' || this.nr === 23) ? this.to(p, h.x, h.z) : 0.75 * Math.sin(t * 0.55) + 0.2 * Math.sin(t * 1.7), 0.05, dt, 0.3); return; }
    if (s.rola === 'tlum') {
      const sign = s.clip === 'plakat' || s.clip === 'transparent', hot = F === 'tlum' && on, q = p.shift % 1, want = s.clip === 'photo' ? 'photo' : hot ? (sign ? `${s.clip}Hej` : q < 0.4 ? 'fist' : 'clap') : F === 'zaczepka' && !sign && on && q < 0.5 ? 'hip' : s.clip;
      this.go(p, want, dt, t, 0.94 + 0.12 * q); this.says(p, id, said || (hot && q < 0.7)); const h = F === 'zaczepka' ? this.kto?.przechodzien : sp, front = s.rzecz && sp && Math.abs(this.to(p, sp.x, sp.z)) > 1; gaze(p, h && !front ? this.to(p, h.x, h.z) : 0.5 * Math.sin(t * 0.4 + p.shift), F === 'mowi' && q > 0.35 ? 0.1 + 0.16 * Math.max(0, Math.sin(t * 5 + p.shift * 9)) * Math.max(0, Math.sin(t * 0.9 + p.shift * 5)) : 0.03, dt, 0.25); return;
    }
    if (s.rola === 'klotnia') {
      const I = id === 'przechodzien', shout = I && F === 'zaczepka', turn = Math.floor(t / 3.7) % 2 === (I ? 0 : 1), o = this.kto?.[I ? 'zwolennik' : 'przechodzien'], quiet = F === 'zaczepka' || this.led; this.go(p, shout || said ? 'shout' : turn && !quiet ? 'talk' : 'crossed', dt, t); this.says(p, id, shout || said || (turn && !quiet), shout || said ? 'krzyk' : 'spokój'); const T = shout ? sp : o; gaze(p, T ? this.to(p, T.x, T.z) : 0, 0, dt, 0.35); return;
    }
    if (s.rola === 'ulotki') return this.hand(p, dt, t, C, said);
    if (s.rola === 'grajek') { this.go(p, s.clip, dt, t); p.miech = graj(p, this.rep); /* go zakłada stan ruchu i ust, graj podstawia klatki z nagrania */ this.says(p, id, said, 'spokój'); gaze(p, 0, t - (this.dzieki ?? -9) < 1.4 ? 0.35 : 0, dt, 0.1); return; } const machaj = id === 'grazynka' && F === 'mowi' && this.nr === 13; this.go(p, machaj ? 'fist' : s.clip, dt, t, 1); this.says(p, id, said, 'spokój');
    this.idlers.glance(p, dt, t, C);
  }
  // Ulotki: zagaduje przechodzących; jedni biorą, inni odwracają głowę.
  hand(p, dt, t, C, said) {
    const s = p.spot, r = p.ruch, O = r?.offer; let want = 'ulotkaCzeka', look = null;
    if (O) { const q = t - O.t, d = Math.hypot(O.a.x - p.x, O.a.z - p.z); look = O.a; if (q < 1.7 && d < 3.2) want = 'ulotka'; if (q > 0.55 && !O.done) { O.done = true; const take = O.take && d < 2.4; if (take) this.dary.set(O.a, { until: t + 9 + 14 * Math.random(), bin: Math.random() < 0.7 }); else { O.a.eye = Math.sign(this.to(O.a, p.x, p.z) || 1) * -0.8; O.a.until = t + 1.8; } this.emit({ co: 'ulotka', id: s.id, bierze: take }); } if (q > 2.6) r.offer = null; }
    else if (r && t > (r.next ?? 0)) { r.next = t + 0.3; for (const a of this.pool.actors) if (a.p && a.live && Math.abs(a.y - Y) < 0.5 && Math.hypot(a.x - p.x, a.z - p.z) < 2.6 && !this.dary.has(a) && t - (this.pytani.get(a) ?? -99) > 60) { this.pytani.set(a, t); const free = !a.grip && !/Phone|Call|Cup|Sack|push|leash|hands/.test(a.clip); r.offer = { a, t, take: free && Math.random() < 0.5, done: false }; r.next = t + 4; break; } }
    const w = this.go(p, want, dt, t), goal = look ? Math.atan2(look.z - p.z, look.x - p.x) : w.ang, off = clamp(wrap(goal - w.ang), -1, 1); p.ang += wrap(w.ang + off - p.ang) * Math.min(1, dt * 3); this.says(p, s.id, said, 'spokój'); gaze(p, look ? this.to(p, look.x, look.z) : 0.6 * Math.sin(t * 0.6 + p.shift), 0.03, dt, 0.2);
  }
  // Chodzący w kółko: do punktu, zwrot, czynność ze zdarzeniem w połowie.
  walk(a, dt, t) {
    a.live = this.on; if (!a.live || (a.dodge && a.dodge.stage !== 'wait')) return; const [[x, z], ang, clip, time, what] = a.w.kroki[a.i], dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), far = d > 0.06, goal = far ? Math.atan2(dz, dx) : ang, off = wrap(goal - a.ang);
    a.ang += clamp(off, -dt * 3, dt * 3); a.v += clamp((far && Math.abs(off) < 0.7 ? Math.min(a.pace, 0.25 + d * 1.6) : 0) - a.v, -dt * 3.5, dt * 1.8); const m = Math.min(d, a.v * dt); if (far && a.v > 0) { a.x += (dx / d) * m; a.z += (dz / d) * m; }
    if (!CLIPS[a.clip]?.stride) { a.clip = a.chod; a.px = a.x; a.pz = a.z; } /* odskok podstawia ruch bez kroku */ stride(a, dt); if (a.gait >= 1.95 && !far) { const row = (c) => rowOf(c, t / CLIPS[c].dur + a.shift); if (a.rest !== clip) { a.przed = a.rest; a.rest = clip; a.k = 0; } a.k = Math.min(1, a.k + dt * 2.6); a.rowA = row(a.przed ?? clip); a.rowB = row(clip); a.mix = a.k; if (Math.abs(off) < 0.2) a.t += dt; if (what && !a.done && a.t > time * 0.55) { a.done = true; this.zdarzenie(a, what, t); } if (a.t > time) { a.t = 0; a.done = false; a.i = (a.i + 1) % a.w.kroki.length; } }
    gaze(a, 0, what || clip === 'phone' ? 0.3 : 0, dt);
  }
  zdarzenie(a, what, t) {
    if (what === 'bierze') this.dary.set(a, { until: 1e9, bin: false }); else if (what === 'wyrzuca') { if (this.dary.delete(a)) this.rzuc(this.grip(a, 1), KOSZ, 0.82, t); } else if (what === 'moneta') { this.kasa = { from: [...this.grip(a, 1)], t }; this.dzieki = t + 0.5; this.emit({ co: 'moneta' }); }
  }
  rzuc(from, to, y, t) { const [x, z] = to ? toWorld(...to) : [from[0] + Math.random() - 0.5, from[2] + Math.random() - 0.5]; this.leci.push({ from: [...from], x, y: Y + y, z, t, dur: to ? 0.55 : 1.4, bin: !!to }); }
  // Punkt chwytu dłoni w świecie, wprost z zapisanych klatek ruchu (jak shader w human.js). side: 1 prawa, −1 lewa.
  grip(a, side, along = 0.8) {
    const I = this.klatki, D = I.data, H2 = THREE.DataUtils.fromHalfFloat, b = (side > 0 ? BONE.handR : BONE.handL) * 12, B = [0.02, along, side * 0.172, 1], out = [0, 0, 0];
    for (const [row, w] of [[a.rowA, 1 - a.mix], [a.rowB, a.mix]]) { if (w < 0.001) continue; const f = row - 0.5, i = Math.floor(f), k = f - i; for (const [n, e] of [[i, 1 - k], [i + 1, k]]) { if (e < 0.001) continue; const o = wDanych(I, n) + b; /* w pamięci są tylko ruchy z clips.js, nagrania idą od razu na kartę */ for (let r = 0; r < 3; r++) { let v = 0; for (let c = 0; c < 4; c++) v += H2(D[o + r * 4 + c]) * B[c]; out[r] += v * w * e; } } }
    const T = a.tall, c = Math.cos(a.ang), s = Math.sin(a.ang), V = a.dodge?.view, tw = a.twist ?? 0, ct = Math.cos(tw), st = Math.sin(tw), X = (out[0] * ct + out[2] * st) * T, Z = (out[2] * ct - out[0] * st) * T; this.v[0] = (V ? V[0] : a.x) + X * c - Z * s; this.v[1] = a.y + out[1] * T; this.v[2] = (V ? V[1] : a.z) + X * s + Z * c; return this.v;
  }
  put(mesh, i, x, y, z, ang, tilt = 0, roll = 0) { const o = this.o; o.position.set(x, y, z); o.rotation.set(roll, -ang, tilt, 'YXZ'); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }

  // Raz na klatkę, przed ruchem osób: czy scena działa, faza, kto jest kim.
  begin(dt, t, C) {
    const night = worldUniforms.uNight.value > 0.5, d = Math.hypot(C.x - this.x, C.z - this.z, (C.y - Y) * 0.5); if (night !== this.night) { this.night = night; for (const s of this.solids) s.off = night; }
    this.on = !night && d < NEAR * Math.max(1, this.pool.far ?? 1) && Y <= this.pool.roof && !this.pool.out?.(this.x, Y, this.z); this.group.visible = this.on; const K = (this.kto = {}); for (const p of this.idlers.people) if (p.spot?.rola && p.live) K[p.spot.id] = p;
    if (!this.on) { for (const p of this.idlers.people) if (p.ruch && p.talk === p.ruch.talk) p.talk = null; for (const a of this.ludzie) a.live = false; if (this.dary.size) this.dary.clear(); this.muzyka = null; return; } this.beat(t); this.rep.step(dt);
    { const g = K.grajek; if (!g) this.muzyka = null; else { const m = (this.muzyka ??= { rep: this.rep, pod: false }); m.x = g.x; m.y = Y + 0.9; m.z = g.z; m.glos = this.glos.grajek > t ? 0.3 : this.faza === 'mowi' ? 1 - 0.55 * Math.max(0, Math.min(1, (Math.hypot(C.x - g.x, C.z - g.z) - 4) / 10)) : 1; } } // cichnie, gdy sam mówi; przy przemowie tylko dla słuchacza z daleka (od 4 do 14 m)
  }
  // Po ruchu osób: rzeczy w dłoniach, kartki, moneta, miech.
  end(dt, t) {
    if (!this.on) return; for (const a of this.ludzie) this.walk(a, dt, t); let n = 0, m = 0, f = 0, k = 0; this.akordeon.visible = this.mikrofon.visible = false;
    for (const id in this.kto) {
      const p = this.kto[id], s = p.spot; if (id === 'mowca') { const h = this.grip(p, -1), c = Math.cos(p.ang), q = Math.sin(p.ang), M = this.mikrofon; this.a.set(...h); this.b.set(p.x + c * 0.1 * p.tall, p.y + 1.545 * p.tall, p.z + q * 0.1 * p.tall).sub(this.a).normalize(); M.position.copy(this.a).addScaledVector(this.b, 0.03); M.quaternion.setFromUnitVectors(UP, this.b); M.visible = !p.dodge?.view; }
      if (s.rzecz === 'plakat' || s.rzecz === 'flaga') { const h = this.grip(p, 1), y = h[1], sway = 0.05 * Math.sin(t * 1.3 + p.shift * 5); if (s.rzecz === 'plakat') { this.cell(this.plakat, n, s.h); const brak = clamp(1.87 * p.tall + 0.32 - (y + 0.8 - p.y), 0, 0.8), u = clamp((brak - 0.08) / 0.34, 0, 1), lean = 0.55 * u * u * (3 - 2 * u), kij = 0.8 + Math.min(brak, 0.36); /* dłoń w dół: kij przesuwa się w dłoni i pochyla do przodu, żeby tablica nie przeszła przez głowę */ this.put(this.plakat, n++, h[0] + Math.cos(p.ang) * kij * Math.sin(lean), y + kij * Math.cos(lean), h[2] + Math.sin(p.ang) * kij * Math.sin(lean), p.ang, sway * 0.5 - lean, sway); } else this.put(this.flaga, f++, h[0], y + 1.25, h[2], p.ang + 1.9 + 0.35 * Math.sin(t * 0.7 + p.shift), 0, sway); }
      else if (s.rzecz === 'tablica') { const a = [...this.grip(p, 1)], b = this.grip(p, -1); this.cell(this.tablica, m, s.h); this.put(this.tablica, m++, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.06, (a[2] + b[2]) / 2, p.ang); }
      else if (s.rzecz === 'ulotki') { for (const [side, tilt] of [[1, 1.0], [-1, 1.45], [-1, 1.5]]) { const h = this.grip(p, side, 0.76); this.put(this.papier, k++, h[0], h[1] + (tilt > 1.47 ? 0.03 : 0.02), h[2], p.ang, tilt); } }
      else if (s.rzecz === 'akordeon' && !p.dodge?.view) { trzymaj(p, this.akordeon, this.miech, p.miech ?? 0); this.akordeon.visible = true; }
    }
    // Ulotki u przechodniów: część trafia do kosza, część na ziemię, reszta znika razem z człowiekiem.
    const [bx, bz] = (this.kosz ??= toWorld(...KOSZ)); for (const [a, g] of this.dary) {
      if (!a.live || Math.abs(a.y - Y) > 0.6) { this.dary.delete(a); continue; } const h = this.grip(a, 1, 0.76); if (g.bin && Math.hypot(a.x - bx, a.z - bz) < 2.4) { this.rzuc(h, KOSZ, 0.82, t); this.dary.delete(a); continue; } if (t > g.until) { this.rzuc(h, null, 0.012, t); this.dary.delete(a); continue; } if (k < PAPER) this.put(this.papier, k++, h[0], h[1], h[2], a.ang, 0.5);
    }
    this.leci = this.leci.filter((q) => { const u = (t - q.t) / q.dur; if (u >= 1) { if (!q.bin) this.smieci[(this.next = 9 + ((this.next - 8) % (LITTER - 9)))] = [q.x, q.z, q.t % 6]; return false; } if (k < PAPER) this.put(this.papier, k++, q.from[0] + (q.x - q.from[0]) * u, q.from[1] + (q.y - q.from[1]) * u * u + (q.bin ? 0.5 * u * (1 - u) : 0), q.from[2] + (q.z - q.from[2]) * u, u * 5, 1.2 + Math.sin(u * 9) * 0.5); return true; });
    for (const s of this.smieci) if (s && k < PAPER) this.put(this.papier, k++, s[0], Y + 0.012, s[1], s[2], Math.PI / 2);
    { const q = this.kasa, M = this.moneta, u = q ? (t - q.t) / 0.4 : 2; M.visible = u < 1; if (u < 1) { const [x, z] = toWorld(...FUTERAL); M.position.set(q.from[0] + (x - q.from[0]) * u, q.from[1] + (Y + 0.1 - q.from[1]) * u * u, q.from[2] + (z - q.from[2]) * u); M.rotation.set(u * 14, 0, 0); } }
    for (const [o, c] of [[this.plakat, n], [this.tablica, m], [this.flaga, f], [this.papier, k]]) { o.count = c; o.visible = c > 0; o.instanceMatrix.needsUpdate = true; }
  }
  cell(mesh, i, h) { const A = mesh.geometry.attributes.aCell, [x, y] = uv((h % 4) * CW, (Math.floor(h / 4) + 1) * CH); if (A.getX(i) !== Math.fround(x) || A.getY(i) !== Math.fround(y)) { A.setXY(i, x, y); A.needsUpdate = true; } }
}
