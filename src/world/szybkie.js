// Nadwozia trzech szybkich aut (traffic/szybkie.js): stary sedan po przejściach, nowe szerokie coupé i czerwony klin z silnikiem z tyłu.
// Marki to parodie (BWM, Ferrati), znaczki własne. Pola jak w TYPES (cars.js); draw() dorysowuje na płótnie nadwozia, more() dokłada części.
import * as THREE from 'three';
import { MAT, part, block, pipe } from './vehicle.js';
const { MATTE, GLOSS, PAINT } = MAT, BLACK = [0.012, 0.012, 0.013], STEEL = [0.5, 0.5, 0.51];
const SIDE = [[0, 0.9], [0.1, 0.955], [0.3, 0.982], [0.55, 0.986], [0.69, 0.99], [0.755, 1.002], [0.80, 0.984], [0.9, 0.967], [1, 0.945]];
// Kółko lub inny znak rysowany wprost na płótnie; r w metrach.
const mark = (k, v, at, fn) => k.run(v, 'dark', (g, m) => { const [x, y] = k.px(v, at), r = k.v[v], sx = (v === 'T' || v === 'S' ? r[2] / k.L : r[2] / k.W), sy = v === 'T' ? r[3] / k.W : r[3] / k.H; g.translate(x, y); g.scale(sx, sy); fn(g, m); });
const roundel = (k, v, at, r = 0.04) => mark(k, v, at, (g, m) => { const c = (q, col) => { g.fillStyle = m ?? col; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); }; c(r, '#c9ccd0'); c(r * 0.9, '#101113'); c(r * 0.55, '#e8eaec'); for (const a of [0, Math.PI]) { g.fillStyle = m ?? '#c8501e'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 0.55, a, a + Math.PI / 2); g.fill(); } }); // pomarańczowe ćwiartki zamiast niebieskich
// Rdza z szumu: `field(x, y)` mówi, gdzie blacha gnije (0…1), a szum robi postrzępione brzegi i zacieki w dół. Środek ciemnobrązowy, brzeg pomarańczowy.
const cell = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const grain = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (cell(i, j) * (1 - a) + cell(i + 1, j) * a) * (1 - b) + (cell(i, j + 1) * (1 - a) + cell(i + 1, j + 1) * a) * b; };
const rough = (x, y) => grain(x * 11, y * 11) * 0.5 + grain(x * 27, y * 27) * 0.28 + grain(x * 70, y * 70) * 0.22;
function rust(k, v, field) {
  const w = v === 'S' ? 1024 : v === 'T' ? 512 : 300, box = k.v[v], h = Math.round((w * box[3]) / box[2]), W = v === 'S' || v === 'T' ? k.L : k.W, H = v === 'T' ? k.W : k.H, cv = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }), g = cv.map((c) => c.getContext('2d')), D = g.map((q) => q.createImageData(w, h));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i / w - 0.5) * W, y = v === 'T' ? (j / h - 0.5) * H : (1 - j / h) * H, f = field(x, y); if (f <= 0) continue; const n = rough(x + 40, y + 9), a = f * 1.15 + n - 0.98, o = (j * w + i) * 4; const run = v === 'T' ? 0 : Math.max(0, field(x, y + 0.07) * grain(x * 60 + 5, y * 3) - 0.42) * 0.9, q = Math.max(a, 0), m = Math.min(1, q * 9 + run); if (m <= 0) continue;
    const s = Math.min(1, q * 3.2), e = 0.8 + 0.4 * grain(x * 120, y * 120); D[0].data.set([(104 - 66 * s) * e, (46 - 27 * s) * e, (15 - 6 * s) * e, m * 255], o); D[1].data.set([0, 0, 0, m * 255], o);
  }
  g.forEach((q, i) => q.putImageData(D[i], 0, 0)); k.run(v, 'dark', (q, mask) => q.drawImage(cv[mask ? 1 : 0], ...box));
}
const near = (x, y, l) => l.reduce((m, [a, b, r]) => Math.max(m, 1 - Math.hypot(x - a, y - b) / r), 0);
// Dwie nerki: x to połowa szerokości, y0…y1 wysokość.
const kidneys = (k, z0, z1, y0, y1, bars) => { for (const s of [1, -1]) { const P = [[z0, y1], [z1, y1 - 0.012], [z1 - 0.012, y0 + 0.02], [z0 + 0.012, y0]].map(([z, y]) => [0, y, z * s]); k.poly('F', P, 'dark', '#b9bdc2', { round: 0.035 }); const c = P.reduce((a, p) => [0, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]); k.poly('F', P.map((p) => [0, c[1] + (p[1] - c[1]) * 0.86, c[2] + (p[2] - c[2]) * 0.84]), 'dark', '#070808', { round: 0.03 }); for (let i = 1; i < bars; i++) { const z = s * (z0 + ((z1 - z0) * i) / bars); k.poly('F', [[0, y0 + 0.035, z], [0, y1 - 0.03, z]], 'dark', '#3b3e42', { open: true, line: 0.005 }); } } };
const pipes = (sh, zs, y, r, col = STEEL) => zs.flatMap((z) => { const x = sh.endX(-1, z, y + 0.06) + 0.12; return [pipe([x, y, z], [x - 0.2, y, z], r, GLOSS, col, undefined, 12), part(new THREE.CircleGeometry(r * 0.86, 12).rotateY(-Math.PI / 2).translate(x - 0.203, y, z), MATTE, [0.004, 0.004, 0.004])]; });
const slab = (w, h, d, x, y, z, tilt, kind, col) => part(new THREE.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z), kind, col);

export const SPORT = {
  gruchot: { L: 4.43, W: 1.72, H: 1.385, yb: 0.165, r: 0.315, arch: 0.365, wheels: [-1.32, 1.38], tumble: 0.42, spokes: 5, color: '#5b6670', scoop: 0.018, flare: 0.012, side: SIDE,
    prof: [[-2.1, 0.27], [-2.17, 0.38], [-2.19, 0.58], [-2.19, 0.78], [-2.16, 0.94], [-2.08, 0.99], [-1.8, 1.005], [-1.6, 1.015], [-1.3, 1.17], [-1.02, 1.3], [-0.66, 1.362], [-0.15, 1.385], [0.16, 1.352], [0.44, 1.24], [0.72, 1.08], [0.92, 0.965], [1.08, 0.935], [1.6, 0.895], [1.98, 0.83], [2.12, 0.755], [2.17, 0.6], [2.2, 0.42], [2.15, 0.26]],
    plan: [[-2.19, 0.6], [-2.12, 0.745], [-1.9, 0.815], [-1.3, 0.852], [0, 0.858], [1.1, 0.85], [1.65, 0.825], [1.95, 0.765], [2.11, 0.655], [2.2, 0.47]], belt: [[-2.19, 0.945], [-1.5, 0.95], [0, 0.915], [1.0, 0.885], [1.8, 0.825], [2.2, 0.66]],
    glass: { rear: -1.42, lean: -0.5, b: -0.16, c: -0.98, front: 0.92 }, doors: [0.9, -0.16, -1.02], cab: { front: 0.92, rear: -1.5, seats: [-0.05, -8, 1.06] },
    head: [[0.31, 0.645], [0.32, 0.765], [0.66, 0.775], [0.77, 0.74], [0.75, 0.66], [0.55, 0.64]], tail: [[0.42, 0.9], [0.78, 0.92], [0.82, 0.78], [0.7, 0.73], [0.44, 0.74]], grille: [[0.5, 0.41], [0.6, 0.27]], slot: [0.755, 0.655, 0.2], back: [1.045, 1.32],
    draw(k, S) {
      kidneys(k, 0.018, 0.15, 0.645, 0.775, 6); roundel(k, 'T', [2.02, 1, 0]); roundel(k, 'R', [0, 0.93, 0], 0.036);
      // Lewe-tylne i prawe-tylne drzwi z innego auta, spłowiała maska, rdza przy progach i nadkolach, wgniecenia, zderzak na taśmie.
      const D = S.doors, arc = []; for (let a = 0.18; a < 1.25; a += 0.15) arc.push([S.wheels[0] + Math.cos(a) * (S.arch + 0.07), S.r + Math.sin(a) * (S.arch + 0.07), 0]);
      k.poly('S', [[D[1] - 0.012, 0.9, 0], [D[1] - 0.012, 0.34, 0], [D[1] - 0.06, 0.305, 0], [S.wheels[0] + S.arch + 0.09, 0.305, 0], ...arc, [D[2] + 0.03, 0.86, 0], [D[2] + 0.01, 0.925, 0], [D[1] - 0.012, 0.9, 0]], 'dark', '#5c1710');
      k.poly('S', [[D[1] - 0.09, 0.78, 0], [D[1] - 0.27, 0.78, 0], [D[1] - 0.27, 0.805, 0], [D[1] - 0.09, 0.805, 0]], 'dark', '#1a0c0a', { round: 0.01 }); k.poly('S', [[D[1] - 0.02, 0.68, 0], [D[2] + 0.12, 0.69, 0]], 'dark', '#3f0f0a', { open: true, line: 0.008 });
      k.poly('T', [[1.02, 0, 0.66], [1.95, 0, 0.6], [2.02, 0, 0], [1.95, 0, -0.6], [1.02, 0, -0.66]], 'paint', '#d8d2c4', { alpha: 0.45, blur: 0.05 });
      const spots = [[-1.6, 0.66, 0.15], [1.75, 0.72, 0.17], [0.55, 0.52, 0.13], [-1.92, 0.5, 0.18], [0.22, 0.84, 0.1]];
      rust(k, 'S', (x, y) => { const arc = Math.max(...S.wheels.map((w) => 1 - Math.abs(Math.hypot(x - w, y - S.r) - S.arch - 0.02) / 0.115)), sill = x > S.wheels[0] + S.arch - 0.05 && x < S.wheels[1] - S.arch + 0.05 ? 1 - Math.max(0, y - 0.24) / 0.15 : 0; return y > 0.94 ? 0 : Math.max(0, arc * 0.92, sill * 0.95, near(x, y, spots) * 0.85); });
      for (const [x, y, rx, ry] of [[0.42, 0.63, 0.24, 0.1], [1.62, 0.6, 0.13, 0.08], [-1.75, 0.68, 0.17, 0.1]]) { const e = (d, q) => Array.from({ length: 14 }, (_, i) => [x + Math.cos(i * 0.449) * rx * q, y + d + Math.sin(i * 0.449) * ry * q, 0]); k.poly('S', e(0.018, 1), 'paint', 'rgba(8,10,12,.3)', { blur: 0.02 }); k.poly('S', e(-0.03, 0.72), 'paint', 'rgba(255,255,255,.35)', { blur: 0.02 }); }
      rust(k, 'T', (x, z) => near(x, z, [[1.35, 0.42, 0.22], [1.72, -0.4, 0.18], [-0.4, 0.32, 0.2], [-1.95, -0.3, 0.22], [-0.2, -0.47, 0.13]]) * 0.85); rust(k, 'R', (z, y) => Math.max(near(z, y, [[-0.3, 0.6, 0.16], [0.35, 0.86, 0.14], [0.6, 0.45, 0.2]]) * 0.85, y < 0.42 ? 0.55 : 0));
      for (const [z, a] of [[0.5, 0.05], [0.42, -0.03], [-0.62, 0.04]]) { k.poly('F', [[0, 0.6, z], [0, 0.6, z - 0.055], [0, 0.3, z - 0.055 + a], [0, 0.3, z + a]], 'dark', '#a9acae'); k.poly('F', [[0, 0.59, z - 0.02], [0, 0.31, z - 0.02 + a]], 'dark', '#8b8f91', { open: true, line: 0.004 }); }
      k.poly('S', [[2.02, 0.56, 0], [1.68, 0.6, 0], [1.68, 0.545, 0], [2.02, 0.505, 0]], 'dark', '#a9acae');
      k.poly('F', [[0, 0.755, -0.42], [0, 0.7, -0.56], [0, 0.735, -0.6], [0, 0.66, -0.5]], 'dark', '#dfe3e6', { open: true, line: 0.006 }); // pęknięty klosz
    },
    more: (sh) => [...pipes(sh, [0.5], 0.235, 0.05, [0.16, 0.12, 0.1]), ...pipes(sh, [0.62], 0.23, 0.05, [0.16, 0.12, 0.1]), // wielki tłumik z bazaru i krzywe skrzydełko na klapie
      slab(0.2, 0.022, 1.36, -2.04, 1.13, 0, -0.1, MATTE, [0.03, 0.03, 0.032]), ...[0.42, -0.42].map((z) => block(0.09, 0.13, 0.03, -2.02, 1.055, z, MATTE, BLACK)), slab(0.05, 0.045, 1.2, 2.13, 0.235, 0.02, 0.1, MATTE, BLACK)] },

  bawaria: { L: 4.8, W: 1.95, pf: 0.205, H: 1.345, yb: 0.125, r: 0.355, arch: 0.4, wheels: [-1.42, 1.44], tumble: 0.47, spokes: 10, coupe: true, clean: true, color: '#0a35a0', scoop: 0.05, flare: 0.045, side: SIDE,
    prof: [[-2.24, 0.25], [-2.34, 0.4], [-2.37, 0.6], [-2.38, 0.82], [-2.35, 0.98], [-2.24, 1.03], [-2.0, 1.04], [-1.72, 1.09], [-1.3, 1.205], [-0.9, 1.29], [-0.45, 1.34], [-0.1, 1.342], [0.2, 1.3], [0.55, 1.175], [0.9, 1.015], [1.08, 0.945], [1.3, 0.92], [1.8, 0.875], [2.14, 0.8], [2.3, 0.7], [2.37, 0.5], [2.4, 0.32], [2.36, 0.2]],
    plan: [[-2.38, 0.66], [-2.28, 0.84], [-2.0, 0.935], [-1.42, 0.972], [-0.6, 0.955], [0.4, 0.945], [1.44, 0.965], [1.9, 0.92], [2.16, 0.83], [2.32, 0.69], [2.4, 0.5]], belt: [[-2.38, 0.99], [-1.5, 0.99], [-0.4, 0.93], [0.6, 0.9], [1.2, 0.875], [1.9, 0.82], [2.4, 0.62]],
    glass: { rear: -1.35, lean: -0.75, b: -0.42, c: -0.42, front: 1.02 }, doors: [1.0, -0.44, -1.0], cab: { front: 1.04, rear: -1.3, seats: [-0.12, -8, 1.0] },
    head: [[0.42, 0.665], [0.46, 0.72], [0.76, 0.765], [0.88, 0.745], [0.86, 0.695], [0.62, 0.655]], tail: [[0.34, 0.9], [0.86, 0.945], [0.93, 0.86], [0.74, 0.825], [0.36, 0.845]], grille: [[0.4, 0.33], [0.5, 0.22]], slot: [0.6, 0.55, 0.3], back: [1.09, 1.29],
    draw(k, S) {
      kidneys(k, 0.025, 0.225, 0.29, 0.74, 3); for (let y = 0.35; y < 0.72; y += 0.05) for (const s of [1, -1]) k.poly('F', [[0, y, 0.05 * s], [0, y, 0.2 * s]], 'dark', '#24272a', { open: true, line: 0.008 }); roundel(k, 'T', [2.2, 1, 0], 0.045); roundel(k, 'R', [0, 0.95, 0], 0.045);
      for (const s of [1, -1]) k.poly('F', [[0, 0.52, 0.55 * s], [0, 0.55, 0.86 * s], [0, 0.26, 0.84 * s], [0, 0.24, 0.5 * s]], 'dark', '#0b0c0d', { round: 0.04 });
      k.poly('S', [[S.wheels[1] - 0.47, 0.71, 0], [S.wheels[1] - 0.6, 0.69, 0], [S.wheels[1] - 0.56, 0.45, 0], [S.wheels[1] - 0.47, 0.5, 0]], 'dark', '#0a0b0c', { round: 0.02 }); k.poly('S', [[-0.96, 0.24, 0], [1.0, 0.24, 0], [1.0, 0.13, 0], [-0.96, 0.13, 0]], 'dark', '#0c0d0e');
      k.poly('T', [[0.42, 0, 0.6], [-1.2, 0, 0.56], [-1.2, 0, -0.56], [0.42, 0, -0.6]], 'dark', '#0d0e10', { round: 0.06 }); // dach z włókna węglowego
      for (const s of [1, -1]) k.poly('T', [[1.2, 0, 0.24 * s], [2.15, 0, 0.17 * s]], 'paint', 'rgba(0,0,0,.5)', { open: true, line: 0.045, blur: 0.012 });
      k.poly('R', [[0, 0.42, 0.72], [0, 0.42, -0.72], [0, 0.17, -0.66], [0, 0.17, 0.66]], 'dark', '#0b0c0d', { round: 0.04 }); for (const z of [-0.2, 0, 0.2]) k.poly('R', [[0, 0.38, z], [0, 0.2, z]], 'dark', '#2a2d30', { open: true, line: 0.014 });
    },
    more: (sh) => [...pipes(sh, [0.36, 0.5, -0.36, -0.5], 0.25, 0.052), slab(0.34, 0.03, 1.66, -2.16, 1.385, 0, 0.12, GLOSS, BLACK), ...[0.83, -0.83].map((z) => slab(0.22, 0.085, 0.012, -2.16, 1.385, z, 0, GLOSS, BLACK)), ...[0.45, -0.45].map((z) => slab(0.05, 0.36, 0.03, -2.1, 1.2, z, -0.25, GLOSS, BLACK)), // skrzydło na słupkach
      slab(0.2, 0.025, 1.3, 2.24, 0.13, 0, 0, GLOSS, BLACK), ...[0.94, -0.94].map((z) => block(1.95, 0.03, 0.09, 0.02, 0.13, z, GLOSS, BLACK))] },

  ferrati: { L: 4.55, W: 1.96, H: 1.175, yb: 0.115, r: 0.335, arch: 0.37, wheels: [-1.32, 1.33], tumble: 0.5, spokes: 5, coupe: true, clean: true, mid: true, color: '#8f0202', scoop: 0.07, flare: 0.04, side: SIDE,
    prof: [[-2.1, 0.26], [-2.2, 0.42], [-2.24, 0.62], [-2.26, 0.8], [-2.24, 0.93], [-2.12, 0.955], [-1.8, 0.945], [-1.4, 0.98], [-0.95, 1.07], [-0.5, 1.15], [-0.1, 1.173], [0.2, 1.155], [0.5, 1.07], [0.85, 0.94], [1.12, 0.835], [1.4, 0.8], [1.72, 0.725], [2.04, 0.59], [2.2, 0.47], [2.26, 0.35], [2.27, 0.24], [2.22, 0.17]],
    plan: [[-2.26, 0.74], [-2.18, 0.86], [-1.9, 0.95], [-1.32, 0.976], [-0.7, 0.95], [0.3, 0.915], [1.0, 0.94], [1.4, 0.955], [1.8, 0.9], [2.06, 0.78], [2.2, 0.62], [2.27, 0.42]], belt: [[-2.26, 0.88], [-1.5, 0.89], [-0.6, 0.85], [0.4, 0.785], [1.1, 0.775], [1.5, 0.755], [1.9, 0.63], [2.27, 0.36]],
    glass: { rear: -0.98, lean: -1.1, b: -0.46, c: -0.46, front: 1.16 }, doors: [1.02, -0.4, -0.7], cab: { front: 1.16, rear: -0.72, seats: [0.02, -8, 0.86] },
    head: [[0.5, 0.505], [0.56, 0.575], [0.78, 0.66], [0.85, 0.65], [0.8, 0.57], [0.66, 0.51]], tail: [[0.56, 0.84], [0.8, 0.84], [0.8, 0.7], [0.68, 0.68], [0.56, 0.7]], grille: [[0.5, 0.33], [0.56, 0.19]], slot: [0.3, 0.235, 0.4], back: [0.975, 1.12],
    draw(k, S) {
      // Wlot powietrza za drzwiami, czarne progi, żebra na pokrywie silnika, okrągłe lampy z tyłu, żółta tarcza z gołębiem.
      k.poly('S', [[-0.44, 0.7, 0], [-0.86, 0.74, 0], [-0.9, 0.44, 0], [-0.6, 0.4, 0]], 'dark', '#070808', { round: 0.05 }); k.poly('S', [[0.86, 0.46, 0], [-0.46, 0.56, 0]], 'paint', 'rgba(0,0,0,.35)', { open: true, line: 0.03, blur: 0.012 }); k.poly('S', [[-0.9, 0.22, 0], [0.9, 0.22, 0], [0.9, 0.11, 0], [-0.9, 0.11, 0]], 'dark', '#0b0c0d');
      for (let x = -1.25; x > -1.75; x -= 0.085) k.poly('T', [[x, 0, 0.42], [x, 0, -0.42]], 'dark', '#0a0b0c', { open: true, line: 0.036 });
      for (const s of [1, -1]) { k.poly('F', [[0, 0.36, 0.34 * s], [0, 0.38, 0.84 * s], [0, 0.2, 0.8 * s], [0, 0.17, 0.36 * s]], 'dark', '#080909', { round: 0.04 }); k.poly('T', [[1.42, 0, 0.2 * s], [1.74, 0, 0.3 * s], [1.74, 0, 0.16 * s]], 'dark', '#0c0d0e', { round: 0.04 }); }
      k.poly('R', [[0, 0.87, 0.9], [0, 0.87, -0.9], [0, 0.66, -0.84], [0, 0.66, 0.84]], 'dark', '#0c0d0e', { round: 0.05 }); for (const z of [0.7, 0.5, -0.5, -0.7]) k.run('R', 'light', (g, m) => { const [x, y] = k.px('R', [0, 0.765, z]), q = k.scale('R'); for (const [r, c] of [[0.082, '#4a0605'], [0.07, '#c4120c'], [0.036, '#5a0806']]) { g.fillStyle = m ?? c; g.beginPath(); g.arc(x, y, r * q, 0, 7); g.fill(); } });
      k.poly('R', [[0, 0.4, 0.8], [0, 0.4, -0.8], [0, 0.14, -0.7], [0, 0.14, 0.7]], 'dark', '#0b0c0d', { round: 0.04 }); for (const z of [-0.45, -0.27, -0.09, 0.09, 0.27, 0.45]) k.poly('R', [[0, 0.36, z], [0, 0.15, z]], 'dark', '#2b2e31', { open: true, line: 0.014 });
      const shield = (v, at, s) => mark(k, v, at, (g, m) => { g.scale(s, s); g.fillStyle = m ?? '#f0c31a'; g.beginPath(); g.moveTo(-1, -1.2); g.lineTo(1, -1.2); g.lineTo(1, 0.3); g.quadraticCurveTo(0.8, 1.1, 0, 1.5); g.quadraticCurveTo(-0.8, 1.1, -1, 0.3); g.fill(); g.fillStyle = m ?? '#111'; g.beginPath(); g.ellipse(0, 0.25, 0.6, 0.34, 0.4, 0, 7); g.fill(); g.beginPath(); g.arc(-0.42, -0.35, 0.22, 0, 7); g.fill(); g.fillRect(-0.12, 0.5, 0.08, 0.5); g.fillRect(0.12, 0.5, 0.08, 0.5); });
      shield('S', [0.84, 0.6, 0], 0.04); shield('T', [2.02, 1, 0], 0.045);
      k.run('R', 'dark', (g, m) => { const [x, y] = k.px('R', [0, 0.765, 0]), q = k.scale('R'); g.fillStyle = m ?? '#d7dadd'; g.font = `italic 700 ${0.085 * q}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ferrati', x, y); });
    },
    more: (sh) => [...pipes(sh, [0.13, 0, -0.13], 0.47, 0.05), slab(0.17, 0.02, 1.5, -2.18, 0.985, 0, 0.32, PAINT), slab(0.16, 0.022, 1.15, 2.13, 0.125, 0, 0, GLOSS, BLACK), ...[0.92, -0.92].map((z) => block(1.75, 0.03, 0.08, 0, 0.12, z, GLOSS, BLACK))] },
};
