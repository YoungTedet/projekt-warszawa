// Obeliski, kamień milowy, neon „Warszawa”, brązowa głowa i tablica. Miejsca i kolizje: ../pomniki.js, zdjęcia: docs/referencje-plac-centralny.md.
import * as THREE from 'three';
import { OBELISKS, STOPNIE, BLOK, MILESTONE, SHOW_NEON, NEON, HEAD, PLAQUE, NOZYCZKI, AXIS } from '../pomniki.js';
import { nozyczki } from './nozyczki.js';
import { Carver } from './rzezbiarz.js';
import { mat, made } from '../../world/przedmioty.js';
import { floodSpots } from '../../world/light.js';

const at = ([x, z], angle = AXIS) => new Carver({ x, z, angle, as: 'kamien' });

// Obelisk z ciosów piaskowca, 21 m (oszacowane ze zdjęć): dwa stopnie, cokół, nadstawa z girlandami, zwężający się trzon i ostrosłup.
function obelisk(mb, spot, n) {
  const c = at(spot); c.mb = mb; const tone = (k, l = 0.30) => { const g = l * (0.86 + 0.28 * (((k * 73 + n * 31) % 97) / 97)); return [g, g * 0.93, g * 0.82]; }, ST = [0.165, 0.16, 0.15];
  // Dwa stopnie z ciemnego, wyślizganego kamienia: bloki ze spoinami, wierzch jaśniejszy od desek i butów.
  STOPNIE.forEach(([r, y], j) => {
    const y0 = j ? STOPNIE[j - 1][1] : 0, B = 5, w = (2 * r) / B, e = 0.006; c.box(-r + 0.01, r - 0.01, -r + 0.01, r - 0.01, y0, y - 0.006, [0.09, 0.087, 0.08]);
    for (let a = 0; a < B; a++) for (let b = 0; b < B; b++) { if (a && b && a < B - 1 && b < B - 1) continue; const g = 0.84 + 0.3 * (((a * 37 + b * 61 + j * 23 + n * 11) % 89) / 89), C = ST.map((q) => q * g); c.box(-r + a * w + (a ? e : 0), -r + (a + 1) * w - (a < B - 1 ? e : 0), -r + b * w + (b ? e : 0), -r + (b + 1) * w - (b < B - 1 ? e : 0), y0, y, C, { top: C.map((q) => q * 1.14) }); }
  });
  const trzon = mb.p.length;
  { const D = [0.05, 0.047, 0.042]; c.taper(0, 0, BLOK - 0.05, BLOK - 0.05, 0.4, 1.752, D); c.taper(0, 0, 1.66, 1.62, 1.7, 4.95, D); c.taper(0, 0, 1.38, 1.3, 5.3, 6.25, D); c.taper(0, 0, 1.22, 0.79, 6.15, 20.12, D); } // ciemny rdzeń: bez niego przez spoiny było widać niebo
  for (const [a, b, k] of [[0.4, 1.08, 1], [1.08, 1.75, 2]]) c.taper(0, 0, BLOK - 0.02, BLOK - 0.02, a + 0.004, b - 0.004, tone(k)); c.taper(0, 0, 1.72, 1.69, 1.75, 2.5, tone(3)); // pionowy blok z ostrą krawędzią, wyżej lekkie cofnięcie
  for (let i = 0; i < 4; i++) c.taper(0, 0, 1.68, 1.66, 2.5 + i * 0.6, 3.1 + i * 0.6, tone(5 + i));
  c.box(-1.84, 1.84, -1.84, 1.84, 4.9, 5.2, tone(11), { bottom: true }); c.box(-1.7, 1.7, -1.7, 1.7, 5.2, 5.34, tone(12)); c.taper(0, 0, 1.42, 1.36, 5.34, 6.2, tone(13));
  for (const a of [0, 1, 2, 3]) { // girlanda, narożne woluty i płyta na każdym boku nadstawy
    const d = ['S', 'W', 'N', 'E'][a], s = a < 2 ? 1 : -1, p = 1.68; c.panel(d, s * p, -0.75, 0.75, 2.75, 3.75, tone(20 + a, 0.25), null, 0.04);
    for (let i = 0; i < 24; i++) { const t = (q) => -1.3 + (2.6 * q) / 24, y = (q) => 4.55 - 0.42 * Math.abs(Math.sin((q / 24) * Math.PI * 3)), P = (q) => (a % 2 ? [t(q), y(q), s * (p + 0.06)] : [s * (p + 0.06), y(q), t(q)]); c.bar(P(i), P(i + 1), 0.13, tone(30 + i, 0.24)); }
    for (const q of [-1, 1]) { const u = a % 2 ? q * 1.62 : s * 1.8, v = a % 2 ? s * 1.8 : q * 1.62; c.box(u - 0.16, u + 0.16, v - 0.16, v + 0.16, 4.35, 4.95, tone(40 + a)); }
  }
  const N = 18, y0 = 6.2, y1 = 20.1, R = (y) => 1.25 - (0.43 * (y - y0)) / (y1 - y0);
  for (let i = 0; i < N; i++) { const a = y0 + ((y1 - y0) * i) / N, b = a + (y1 - y0) / N; c.taper(0, 0, R(a), R(b), a, b, tone(50 + i * 5)); }
  c.box(-0.86, 0.86, -0.86, 0.86, y1, y1 + 0.08, tone(90)); c.taper(0, 0, 0.82, 0.03, y1 + 0.08, 21, tone(91));
  for (let i = trzon + 1; i < mb.p.length; i += 3) mb.p[i] += STOPNIE[1][1] - 0.4; // cokół i trzon są opisane od wysokości 0,4 m
}

// Szkielet liter z prostych pociągnięć w polu 0…1.
const GLYPH = { W: [0.95, [[0, 1, 0.24, 0], [0.24, 0, 0.47, 0.92], [0.47, 0.92, 0.71, 0], [0.71, 0, 0.95, 1]]], A: [0.8, [[0, 0, 0.4, 1], [0.4, 1, 0.8, 0], [0.17, 0.36, 0.63, 0.36]]], R: [0.62, [[0, 0, 0, 1], [0, 1, 0.38, 1], [0.38, 1, 0.55, 0.86], [0.55, 0.86, 0.55, 0.64], [0.55, 0.64, 0.38, 0.5], [0.38, 0.5, 0, 0.5], [0.3, 0.5, 0.62, 0]]], S: [0.55, [[0.53, 0.86, 0.38, 1], [0.38, 1, 0.16, 1], [0.16, 1, 0.02, 0.86], [0.02, 0.86, 0.04, 0.66], [0.04, 0.66, 0.5, 0.4], [0.5, 0.4, 0.54, 0.18], [0.54, 0.18, 0.4, 0], [0.4, 0, 0.14, 0], [0.14, 0, 0, 0.15]]], Z: [0.62, [[0.02, 1, 0.6, 1], [0.6, 1, 0, 0], [0, 0, 0.62, 0]]] };
function neon(frame, tubes) { // czytany od strony Marszałkowskiej (−v), więc biegnie w stronę −u
  const H = 1.15, text = 'WARSZAWA', gap = 0.16, wide = [...text].reduce((s, ch) => s + GLYPH[ch][0] * H + gap, -gap), DARK = mat('lakier', 0x33383a), RED = mat('lakier', 0xa8191e); let u = wide / 2;
  for (const ch of text) { const [w, st] = GLYPH[ch], f = (a, b, d) => [u - a * H, 1.25 + b * H, d]; for (const [a, b, p, q] of st) { frame.bar(f(a, b, 0.03), f(p, q, 0.03), 0.15, RED); tubes.bar(f(a, b, -0.06), f(p, q, -0.06), 0.045, 0xe8483c); } u -= w * H + gap; }
  for (const s of [-3.4, 0, 3.4]) { frame.bar([s, 0.03, 0.14], [s, 2.35, 0.14], 0.09, DARK); frame.bar([s, 0.04, -0.6], [s, 0.04, 0.7], 0.09, DARK); frame.bar([s, 0.05, -0.5], [s, 0.8, 0.14], 0.06, DARK); frame.bar([s, 0.05, 0.62], [s, 0.8, 0.14], 0.06, DARK); }
  for (const y of [1.3, 2.25]) frame.bar([-wide / 2, y, 0.14], [wide / 2, y, 0.14], 0.06, DARK);
}

// Brązowy fragment głowy, ok. 4 m: uproszczona maska z nosem, oczami i ustami, urwana u góry i z tyłu. Nie jest kopią konkretnej rzeźby.
const FACE = 40; // w którą stronę patrzy (przybliżone)
function head(material) {
  const H = 3.9, A = 40, B = 54, g = (x, w) => Math.exp(-(x * x) / (w * w)), st = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const W = [[0, 0.30], [0.06, 0.52], [0.16, 0.72], [0.32, 0.87], [0.5, 0.97], [0.7, 1], [0.88, 0.86], [1, 0.62]], wide = (t) => { for (let i = 1; i < W.length; i++) if (t <= W[i][0]) { const [a, p] = W[i - 1], [b, q] = W[i]; return p + (q - p) * st(a, b, t); } return W.at(-1)[1]; };
  const P = (i, j, inner) => {
    const s = -1.08 + (2.16 * i) / A, top = 0.92 + 0.05 * Math.sin(s * 6) - 0.2 * st(0.1, 0.9, s), t = (j / B) * top, th = (s * Math.PI) / 2, r = wide(t), y = Math.sin(th) * r, e = Math.abs(y);
    const ridge = st(0.36, 0.40, t) * (1 - 0.62 * st(0.40, 0.62, t)) * (1 - st(0.60, 0.70, t)), nose = 0.52 * ridge * g(y, 0.13 + 0.09 * (1 - st(0.38, 0.5, t))), socket = -0.26 * g(e - 0.36, 0.2) * g(t - 0.585, 0.05), ball = 0.15 * g(e - 0.36, 0.13) * g(t - 0.578, 0.026), brow = 0.13 * g(t - 0.655, 0.03) * g(e - 0.34, 0.3);
    const lips = 0.17 * g(y, 0.25) * (g(t - 0.285, 0.02) + 0.95 * g(t - 0.235, 0.02)) - 0.12 * g(y, 0.28) * g(t - 0.259, 0.009), chin = 0.17 * g(y, 0.26) * g(t - 0.10, 0.06) - 0.07 * g(y, 0.3) * g(t - 0.19, 0.02), cheek = 0.06 * g(e - 0.55, 0.2) * g(t - 0.44, 0.09);
    const front = Math.cos(th) * 1.02 * r, k = inner ? 0.86 : 1; return [(front + nose + socket + ball + brow + lips + chin + cheek) * k - 0.35, 0.13 + t * H, y * 1.08 * k];
  };
  const pos = [], idx = [], C = Math.cos((FACE * Math.PI) / 180), S = Math.sin((FACE * Math.PI) / 180), N = A + 1;
  for (const inner of [false, true]) for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const [u, y, v] = P(i, j, inner); pos.push(HEAD[0] + u * C - v * S, y, HEAD[1] + u * S + v * C); }
  const M = N * (B + 1), quad = (a, b, c, d) => idx.push(a, c, b, a, d, c);
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * N + i; quad(a, a + 1, a + 1 + N, a + N); quad(M + a, M + a + N, M + a + 1 + N, M + a + 1); }
  for (let i = 0; i < A; i++) { const a = B * N + i; quad(a, a + 1, M + a + 1, M + a); }
  for (let j = 0; j < B; j++) { const a = j * N, b = a + A; quad(a, a + N, M + a + N, M + a); quad(b, M + b, M + b + N, b + N); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals();
  const col = [], n = pos.length / 3; for (let k = 0; k < n; k++) { const x = pos[3 * k], y = pos[3 * k + 1], z = pos[3 * k + 2], w = 0.5 + 0.25 * Math.sin(y * 5 + x * 3) + 0.25 * Math.sin(z * 7 - y * 2.3), d = k >= M ? 0.55 : 1; col.push((0.23 - 0.07 * w) * d, (0.165 + 0.01 * w) * d, (0.09 + 0.05 * w) * d); }
  q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); made('zeliwo', q); q.computeBoundingSphere(); const m = new THREE.Mesh(q, material); m.castShadow = m.receiveShadow = true; m.name = 'głowa z brązu'; return m;
}

let swieci = false;
export default function pomniki({ propMaterial, worldUniforms }) {
  if (!swieci) { swieci = true; const c = Math.cos((AXIS * Math.PI) / 180), s = Math.sin((AXIS * Math.PI) / 180); for (const [x, z] of OBELISKS) floodSpots.push(x + c * 6.4, 3.6, z + s * 6.4, 13, 46); } // nocny reflektor na cokół od strony placu
  const stone = new Carver(), art = new Carver(), tubes = at(NEON); OBELISKS.forEach((o, i) => obelisk(stone.mb, o, i));
  { // kamień milowy: granitowy słup z rzędami brązowych liter (wiersze bez treści)
    const c = at(MILESTONE); c.mb = stone.mb; const G = 0x86857f; c.box(-0.68, 0.68, -0.68, 0.68, 0, 2.78, G); c.box(-0.62, 0.62, -0.62, 0.62, 2.78, 3, 0x908f89);
    for (const [d, s] of [['S', 1], ['W', 1], ['N', -1], ['E', -1]]) for (let i = 0; i < 9; i++) { const y = 2.45 - i * 0.125; for (let k = 0, t = -0.55; t < 0.5; k++) { const w = 0.05 + 0.03 * ((i * 5 + k * 3) % 3); if (!(k > 7 - (i % 3) && t < 0.25)) c.panel(d, s * 0.68, t, Math.min(0.56, t + w), y, y + 0.075, 0x5e4326, null, 0.02); t += w + 0.022; } }
  }
  if (SHOW_NEON) { const c = at(NEON); c.mb = art.mb; neon(c, tubes); }
  { const c = at(HEAD, FACE); c.mb = art.mb; c.box(-1.2, 1.2, -1.3, 1.3, 0, 0.14, 0x8d8b85); }
  { const c = at([NOZYCZKI.x, NOZYCZKI.z]), [u, v] = NOZYCZKI.pol, J = mat('granit', 0xc9c1b2); c.mb = art.mb; c.box(-u, u, -v, v, 0, NOZYCZKI.h, J, { top: mat('granit', 0xd6cfc2) }); }
  { const c = at(PLAQUE); c.mb = art.mb; c.box(-0.45, 0.45, -0.3, 0.3, 0.002, 0.015, 0x4b4d4f); for (let i = 0; i < 3; i++) c.box(-0.32 + i * 0.05, 0.3 - i * 0.04, -0.16 + i * 0.13, -0.11 + i * 0.13, 0.015, 0.018, 0xb0b2b4); }
  const glow = new THREE.MeshLambertMaterial({ vertexColors: true }); // rurki neonu świecą, gdy świecą latarnie
  glow.onBeforeCompile = (sh) => { sh.uniforms.uLamps = worldUniforms.uLamps; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps;').replace('#include <opaque_fragment>', 'outgoingLight += vec3(2.3, 0.12, 0.07) * uLamps;\n#include <opaque_fragment>'); };
  const h = head(propMaterial), a = stone.mesh(propMaterial), b = art.mesh(propMaterial), n = SHOW_NEON ? tubes.mesh(glow, { cast: false }) : null; a.name = 'obeliski'; b.name = 'rzeźby placu'; if (n) n.name = 'neon placu';
  for (const [m, d] of [[b, 220], [n, 260], [h, 160]]) { if (!m) continue; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at: d, near: m.geometry, far: null }; }
  const z = nozyczki(propMaterial); return SHOW_NEON ? [a, b, n, h, z] : [a, b, h, z];
}
