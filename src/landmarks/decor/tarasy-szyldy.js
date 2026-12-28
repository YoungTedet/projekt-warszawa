// Szyldy, ekrany i listwy na elewacjach Złotych Tarasów. Nazwy sklepów i reklamy to parodie; prawdziwa jest tylko nazwa budynku.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { WALLS } from '../zlote-tarasy.js';
import { fotoFit, fotoPatch, fotoOn, fotoAt, NO_FOTO, LOOK } from '../../world/grafiki.js';
import { MIEJSCA } from '../../data/grafiki.js';
import { hallSpots } from '../../world/light.js';

const W = 2048, H = 1024;
// Najemcy z planu centrum (źródło w docs/grafiki.md) jako parodie: [pole atlasu, napis, kolor napisu, kolor kasetonu]. Napis z tej listy widać tylko do wczytania atlasu.
const NAMES = [['zn_pangraf', 'Pan Graf', '#f0ece2', 0x20262a], ['zn_reversed', 'REVERSED', '#111111', 0xf4f4f2], ['zn_mrok', 'Media Mrok', '#ffffff', 0x1c1c1f], ['zn_softrock', 'Soft Rock Cafe', '#ffe2b0', 0x5a2f6b], ['zn_sfora', 'SFORA', '#ffffff', 0x111111], ['zn_manko', 'MANKO', '#111111', 0xf3f1ec], ['zn_interspac', 'Interspać', '#ffffff', 0x1d3a5c], ['zn_ropucha', 'ropucha', '#f6edc4', 0x2f6b2c],
  ['zn_ccc', 'ĆĆĆ', '#ffffff', 0x101010], ['zn_zaraz', 'ZARAZ', '#111111', 0xf3f3f1], ['zn_rutyna', 'Rutyna', '#efe7d6', 0x2b2d29], ['zn_kalafour', 'Kalafour', '#12408c', 0xf4f6f8], ['zn_hmm', 'Hmm…', '#c4152c', 0xefe8dc], ['zn_rozmaz', 'Rozmaz', '#c1121f', 0xf5f3f0]];
const SIGN = (i) => [(i % 8) * 256, 334 + Math.floor(i / 8) * 66, 256, 64], LOGO = [0, 0, 900, 330], KINO = [900, 0, 820, 160], KULA = [900, 160, 820, 160], SCREEN = [0, 560, 1024, 464], TEAL = [1024, 560, 512, 464], TALL = [1536, 560, 300, 464], ENTRY = [1720, 0, 328, 160];
function atlas() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.clearRect(0, 0, W, H); g.textBaseline = 'middle';
  const text = (s, x, y, px, c, f = '700', al = 'center', max) => { g.font = `${f} ${px}px "Avenir Next", "Trebuchet MS", sans-serif`; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y, max); }, cut = ([x, y, w, h], fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(x, y, w, h); g.restore(); };
  for (const [[x, y, w, h], c] of [[LOGO, '154,111,20'], [KINO, '232,24,108'], [KULA, '240,68,74'], ...NAMES.map(([, , c], i) => [SIGN(i), [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)).join()])]) { g.fillStyle = `rgba(${c},.03)`; g.fillRect(x, y, w, h); } // barwa także w przezroczystym tle, żeby pomniejszone litery nie szarzały
  text('Złote', 60, 200, 230, '#9a6f14', 'italic 700', 'left'); text('TARASY', 520, 80, 92, '#25282b', '600', 'left');
  text('MINI', KINO[0] + 20, KINO[1] + 104, 84, '#e8186c', '800', 'left', 220); text('KINO', KINO[0] + 250, KINO[1] + 84, 150, '#e8186c', '800', 'left', 550); text('SOFT ROCK CAFE', KULA[0] + 410, KULA[1] + 84, 104, '#f0444a', '800', 'center', 790); NAMES.forEach(([, s, c], i) => { const [x, y, w, h] = SIGN(i); text(s, x + w / 2, y + h / 2 + 2, 42, c, '700', 'center', w - 24); });
  cut(SCREEN, (x, y, w, h) => { const L = g.createLinearGradient(x, y, x + w, y + h); L.addColorStop(0, '#1b2f6b'); L.addColorStop(0.55, '#c2447c'); L.addColorStop(1, '#f6b35a'); g.fillStyle = L; g.fillRect(x, y, w, h); g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(x + 760, y + 230, 120, 0, 7); g.fill(); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(20,24,64,${0.25 + i * 0.1})`; g.beginPath(); g.ellipse(x + i * 210, y + h + 30, 230, 190 - i * 14, 0, 0, 7); g.fill(); } text('Lato w mieście', x + 56, y + 130, 112, '#ffffff', '800', 'left', 660); text('koncerty na dachach · czerwiec', x + 60, y + 224, 44, '#ffe6c0', '500', 'left'); });
  cut(TEAL, (x, y, w, h) => { g.fillStyle = '#58c6c4'; g.fillRect(x, y, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 256, y + 190, 110, 0, 7); g.fill(); text('EKRAN', x + 256, y + 190, 58, '#1d6f78', '800'); text('XXL', x + 256, y + 380, 120, '#ffffff', '800'); });
  cut(TALL, (x, y, w, h) => { g.fillStyle = '#e9e2d4'; g.fillRect(x, y, w, h); g.fillStyle = '#b4263c'; g.fillRect(x, y + 300, w, 164); g.fillStyle = '#2e4a6b'; g.beginPath(); g.ellipse(x + 150, y + 220, 74, 140, 0, 0, 7); g.fill(); g.fillStyle = '#d9a987'; g.beginPath(); g.arc(x + 150, y + 78, 40, 0, 7); g.fill(); text('Len', x + 150, y + 390, 96, '#ffffff', '800'); });
  cut(ENTRY, (x, y, w, h) => { g.fillStyle = '#1f2529'; g.fillRect(x, y, w, h); text('Wejście', x + w / 2, y + 64, 66, '#f3e6bf', '700'); text('Entrance', x + w / 2, y + 124, 40, '#c8b98a', '500'); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Ściana bryły jako ciąg punktów: wraca funkcja pos(metry od miejsca najbliższego [x, z]) → punkt i normalna na zewnątrz.
function along(id, x, z) {
  const r = WALLS[id]; if (!r) return null; let best = null; const n = r.length, seg = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, L, d: L > 1e-3 ? [(q[0] - p[0]) / L, (q[1] - p[1]) / L] : [1, 0] }; });
  seg.forEach((s, i) => { if (s.L < 0.05) return; const t = Math.max(0, Math.min(s.L, (x - s.p[0]) * s.d[0] + (z - s.p[1]) * s.d[1])), e = Math.hypot(s.p[0] + s.d[0] * t - x, s.p[1] + s.d[1] * t - z); if (!best || e < best.e) best = { e, i, t }; });
  return (m) => { let i = best.i, t = best.t + m, k = 0; while (t < 0 && k++ < n) { i = (i + n - 1) % n; t += seg[i].L; } while (t > seg[i].L && k++ < 2 * n) { t -= seg[i].L; i = (i + 1) % n; } const s = seg[i]; return { x: s.p[0] + s.d[0] * t, z: s.p[1] + s.d[1] * t, n: [s.d[1], -s.d[0]] }; };
}

// Ekran na rogu Emilii Plater i Złotej (docs/referencje-filmy.md): wygięty przed wnęką narożnika, zachodzi na obie ściany. f(0) to środek łuku.
const ROG = { a: [-181.1, 97.9], c: [-175.1, 95.9], b: [-172.8, 102.8], da: [-0.943, 0.333], db: [0.343, 0.939] };
function naRogu() {
  const { a, b, c, da, db } = ROG, N = 24, P = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
  const D = [0]; for (let i = 1; i <= N; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const half = D[N] / 2, at = (p, d) => ({ x: p[0], z: p[1], n: [d[1], -d[0]] });
  return (m) => { const q = m + half; if (q <= 0) return at([a[0] - da[0] * q, a[1] - da[1] * q], [-da[0], -da[1]]); if (q >= D[N]) return at([b[0] + db[0] * (q - D[N]), b[1] + db[1] * (q - D[N])], db); let i = 1; while (D[i] < q) i++; const k = (q - D[i - 1]) / (D[i] - D[i - 1]), L = D[i] - D[i - 1]; return at([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k], [(P[i][0] - P[i - 1][0]) / L, (P[i][1] - P[i - 1][1]) / L]); };
}

export function szyldy({ propMaterial, worldUniforms }) {
  const p = [], nn = [], uv = [], gl = [], ph = [], idx = [], X = new Carver({ as: 'stal' });
  const quad = (A, B, y0, y1, n, cell, s0, s1, glow, F) => { const k = p.length / 3, [x, y, w, h] = cell; for (const [q, s, yy, t] of [[A, s0, y0, 1], [B, s1, y0, 1], [B, s1, y1, 0], [A, s0, y1, 0]]) { p.push(q[0], yy, q[1]); nn.push(n[0], 0, n[1]); uv.push((x + 1 + s * (w - 2)) / W, 1 - (y + 1 + t * (h - 2)) / H); gl.push(glow); ph.push(...(F ? fotoAt(F, s, 1 - t) : NO_FOTO)); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // Szyld idzie po łuku ściany: lewa strona napisu leży dalej w kierunku obiegu, bo obrys biegnie na lewo od patrzącego.
  const sign = (id, at, width, y0, cell, { glow = 0.9, out = 0.25, box = null, high = (width * cell[3]) / cell[2], foto = null } = {}) => { const F = foto && fotoOn(fotoFit(foto, width / high), LOOK.EKRAN, width, y0); const f = typeof id === 'function' ? id : along(id, ...at); if (!f) return; const m = Math.max(1, Math.ceil(width / 1.4)); for (let i = 0; i < m; i++) { const a = f(width / 2 - (width * i) / m), b = f(width / 2 - (width * (i + 1)) / m), A = [a.x + a.n[0] * out, a.z + a.n[1] * out], B = [b.x + b.n[0] * out, b.z + b.n[1] * out], n = [(a.n[0] + b.n[0]) / 2, (a.n[1] + b.n[1]) / 2]; quad(A, B, y0, y0 + high, n, cell, i / m, (i + 1) / m, glow, F);
      if (box !== null) { const o = out - 0.03, e = 0.12, Q = (q, y) => [q.x + q.n[0] * o, y, q.z + q.n[1] * o], K = (q, y) => [q.x, y, q.z]; X.face([Q(a, y0 - e), Q(b, y0 - e), Q(b, y0 + high + e), Q(a, y0 + high + e)], box, [n[0], 0, n[1]]); X.face([K(a, y0 + high + e), K(b, y0 + high + e), Q(b, y0 + high + e), Q(a, y0 + high + e)], box, [0, 1, 0]); X.face([K(a, y0 - e), K(b, y0 - e), Q(b, y0 - e), Q(a, y0 - e)], box, [0, -1, 0]); if (!i || i === m - 1) { const q = i ? b : a; X.face([K(q, y0 - e), Q(q, y0 - e), Q(q, y0 + high + e), K(q, y0 + high + e)], box, [-(q.n[1]) * (i ? -1 : 1), 0, q.n[0] * (i ? -1 : 1)]); } } } };
  // Poziome listwy i gzymsy wokół widocznej części ściany.
  const bands = (id, a, len, ys, c, d = 0.14, h = 0.16) => { const f = along(id, ...a); if (!f) return; const m = Math.ceil(len / 2.2); for (let i = 0; i < m; i++) { const A = f((len * i) / m), B = f((len * (i + 1)) / m), n = [(A.n[0] + B.n[0]) / 2, (A.n[1] + B.n[1]) / 2]; if (Math.hypot(...n) < 0.8) continue; const O = (q, o, y) => [q.x + q.n[0] * o, y, q.z + q.n[1] * o]; for (const y of ys) { X.face([O(A, d, y), O(B, d, y), O(B, d, y + h), O(A, d, y + h)], c, [n[0], 0, n[1]]); X.face([O(A, 0, y + h), O(B, 0, y + h), O(B, d, y + h), O(A, d, y + h)], c, [0, 1, 0]); X.face([O(A, 0, y), O(B, 0, y), O(B, d, y), O(A, d, y)], c, [0, -1, 0]); } } };
  const POD = 'w238317273', TOP = 'w238317271', SAND = 0xb3a274, SHADE = 0x7d6f4c, METAL = 0x8f9598, RED = 0x7c4a3e;
  const shop = (id, at, width, y0, i) => sign(id, at, width, y0, SIGN(i), { box: NAMES[i][3], foto: NAMES[i][0] });
  // Podium od Emilii Plater i placu.
  bands(POD, [-140.2, 191], 82, [5.1, 7.4, 9.7, 12, 14.3], SAND, 0.10, 0.12); bands(POD, [-140.2, 191], 82, [16.5], SHADE, 0.3, 0.5); bands(TOP, [-140, 191.5], 60, [19.4, 21.9, 24.4], METAL, 0.08, 0.1);
  sign(TOP, [-152, 207], 17, 20.2, LOGO, { glow: 0.35, out: 0.35 }); sign(TOP, [-140.2, 199], 11, 21.4, LOGO, { glow: 0.35, out: 0.35 });
  shop(POD, [-138, 216.5], 7, 12.4, 0); shop(POD, [-148.5, 216.3], 8, 12.4, 2); shop(POD, [-159, 214.2], 7.5, 12.4, 4); shop(POD, [-169, 210.2], 7, 12.4, 6);
  shop(POD, [-135.6, 204], 8, 11.6, 1); shop(POD, [-137.6, 198], 5.4, 8.2, 5); sign(POD, [-153.5, 216], 11, 6.1, SCREEN, { glow: 1.0, box: 0x15181b, foto: MIEJSCA.tarasy1 }); sign(POD, [-134.4, 209], 3.4, 5.9, TALL, { glow: 0.9, box: 0x15181b, foto: MIEJSCA.tarasy4 });
  // Skrzydło kina: kamienny dół, turkusowe szkło, nad nim różowy napis.
  bands('w238317278', [-235, 248], 78, [5.1, 7.4, 9.7, 12, 14.3], SAND, 0.10, 0.12); bands('w238317278', [-235, 248], 78, [16.5], SHADE, 0.3, 0.5); bands('w239721518', [-226, 276], 100, [5.1, 7.4, 9.7, 12], SAND, 0.10, 0.12);
  sign('w238711087', [-210.2, 256], 12, 23.4, KINO); sign('w239721519', [-231, 262], 12, 31, KULA, { out: 0.3 }); sign('w239721532', [-247, 287], 18, 29.4, KINO); sign('w238317278', [-212, 256], 12, 5.8, TEAL, { high: 6.2, glow: 1, box: 0x15181b, foto: MIEJSCA.tarasy3 });
  shop('w238317278', [-216, 244.6], 6.4, 11.4, 3); shop('w238317278', [-208, 266.5], 5, 11.4, 7); shop('w1451160863', [-252, 285.5], 8, 9.9, 12); shop('w1451160863', [-275, 286.5], 8, 9.9, 13);
  // Rotunda z zakrzywionym ekranem ku placowi.
  sign('w237541404', [-219.2, 236.5], 17, 16.4, SCREEN, { glow: 1.15, out: 0.45, box: 0x101315, foto: MIEJSCA.tarasy2 }); bands('w237541404', [-245, 235], 82, [13.6, 25.4, 29.4], 0xb9bdbd, 0.2, 0.3);
  // Strona Złotej i al. Jana Pawła II.
  bands('w238317277', [-341, 158], 96, [5.1, 7.4, 9.7, 12, 14.3], RED, 0.08, 0.12); bands('w238317277', [-341, 158], 96, [16.5], 0x5d3a31, 0.3, 0.5); shop('w983268131', [-321.4, 138.3], 9, 12.6, 9); shop('w983268131', [-285.7, 126.9], 8, 12.6, 8);
  bands('w983268131', [-301, 135], 118, [16.5], 0x5d3a31, 0.3, 0.5); sign('w983268131', [-256, 117], 14, 10, LOGO, { glow: 0.7 }); shop('w983268131', [-222, 105], 8, 12.2, 10);
  bands('w983268132', [-172, 104], 82, [16.5], SHADE, 0.3, 0.5); shop('w983268132', [-166, 121], 8, 12.2, 11);
  if (WALLS.w983268132) { const f = naRogu(); sign(f, null, 21.6, 5.7, SCREEN, { high: 9.4, glow: 1.35, out: 0.4, box: 0x101315, foto: 'bn_reversed' }); for (const m of [-8, -2.7, 2.7, 8]) { const q = f(m); hallSpots.push(q.x + q.n[0] * 3, q.z + q.n[1] * 3, ...q.n); } }
  if (!p.length) return [];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(gl, 1)); g.setAttribute('aFoto', new THREE.Float32BufferAttribute(ph, 4)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.MeshLambertMaterial({ map: atlas(), alphaToCoverage: true, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'szyldy-tarasow';
  m.onBeforeCompile = (sh) => { fotoPatch(sh); sh.uniforms.uNight = worldUniforms.uNight; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uNight;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a = clamp((diffuseColor.a - 0.5) / max(fwidth(diffuseColor.a), 0.02) + 0.5, 0., 1.);').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vGlow * mix(0.25, 1.05, uNight); outgoingLight = fotoCap(outgoingLight, uNight);\n#include <opaque_fragment>'); };
  const signs = new THREE.Mesh(g, m), trim = X.mesh(propMaterial, { cast: false }); signs.name = 'szyldy Złotych Tarasów'; trim.name = 'listwy Złotych Tarasów'; for (const o of [signs, trim]) o.userData.lod = { at: o === signs ? 900 : 420, near: o.geometry, far: null };
  return [signs, trim];
}
