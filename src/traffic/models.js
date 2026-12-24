import * as THREE from 'three';
import { MAT, part, merge, block, blob, pipe, Shell, Skin, vehicleMaterial } from '../world/vehicle.js';
import { Figure } from '../people/figure.js';

// Tabor warszawski: przegubowy autobus i pięcioczłonowy tramwaj niskopodłogowy w barwach miasta, bez znaków przewoźnika i producenta,
// oraz rower i hulajnoga z jadącą postacią. Wnętrza i pasażerów rysuje shader z vehicle.js.
const { MATTE, GLOSS, PAINT, BODY, BOARD, HEAD } = MAT, BLACK = [0.012, 0.012, 0.013], GREY = [0.16, 0.165, 0.17];
const YELLOW = '#f2b100', RED = '#c4161c', INK = '#08090a', PANE = '#12161a';
const rect = (x0, x1, y0, y1) => [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], front = (z0, z1, y0, y1) => [[0, y0, z0], [0, y0, z1], [0, y1, z1], [0, y1, z0]];
// Okna rzędem; `doors` to środki drzwi dwuskrzydłowych.
function glazing(k, v, x0, x1, y0, y1, step, doors, sill) {
  const free = (a, b) => !doors.some((d) => a < d + 0.72 && b > d - 0.72);
  for (const d of doors) { k.poly(v, rect(d - 0.72, d + 0.72, sill - 0.04, y1 + 0.05), 'dark', INK); for (const s of [-1, 1]) k.poly(v, rect(d + s * 0.36 - 0.29, d + s * 0.36 + 0.29, sill + 0.1, y1 - 0.02), 'glass', PANE, { round: 0.05 }); for (const s of [-1, 1]) k.poly(v, [[d + s * 0.1, 0.95, 0], [d + s * 0.1, 1.75, 0]], 'dark', '#d9a208', { open: true, line: 0.035 }); }
  const edges = [x0, ...doors.flatMap((d) => [d - 0.74, d + 0.74]), x1].sort((a, b) => a - b);
  for (let i = 0; i < edges.length; i += 2) { const a = edges[i], b = edges[i + 1], n = Math.max(1, Math.round((b - a) / step)); if (b - a < 0.3 || !free(a + 0.05, b - 0.05)) continue; for (let j = 0; j < n; j++) { const p = a + ((b - a) * j) / n + 0.03, q = a + ((b - a) * (j + 1)) / n - 0.03; k.poly(v, rect(p, q, y0, y1), 'glass', PANE, { round: 0.06 }); if (j % 2) k.poly(v, [[p + 0.04, y1 - 0.42, 0], [q - 0.04, y1 - 0.42, 0]], 'dark', '#1c1e20', { open: true, line: 0.025 }); } }
}
const wheelSet = (xs, r, z, front) => xs.flatMap((x) => [1, -1].flatMap((s) => { const hub = [x, r, s * (z - 0.15), front?.includes(x) ? 2 : 1], C = (r0, r1, w, d, n = 28) => new THREE.CylinderGeometry(s > 0 ? r1 : r0, s > 0 ? r0 : r1, w, n).rotateX(Math.PI / 2).translate(x, r, s * (z - d));
  return [part(C(r, r, 0.3, 0.17), MATTE, [0.022, 0.022, 0.023], hub), part(C(r * 0.93, r * 0.9, 0.02, 0.012), MATTE, [0.026, 0.026, 0.027], hub), part(C(r * 0.62, r * 0.58, 0.02, -0.002), GLOSS, [0.33, 0.34, 0.35], hub), part(C(r * 0.3, r * 0.22, 0.09, -0.03, 16), GLOSS, [0.2, 0.2, 0.21], hub), ...Array.from({ length: 10 }, (_, i) => blob(0.018, 0.018, 0.02, x + Math.cos(i * 0.628) * r * 0.42, r + Math.sin(i * 0.628) * r * 0.42, s * (z + 0.014), GLOSS, [0.5, 0.5, 0.5], 5)).map((g) => { for (let i = 0; i < g.attributes.aHub.count; i++) g.attributes.aHub.setXYZW(i, ...hub); return g; })]; }));
// Harmonia przegubu: żebra na przemian szersze i węższe.
const bellows = (x, len, W, y0, y1, col = [0.05, 0.052, 0.055]) => Array.from({ length: 9 }, (_, i) => block(len / 9, y1 - y0 - (i % 2) * 0.1, W - (i % 2) * 0.1, x - len / 2 + ((i + 0.5) * len) / 9, (y0 + y1) / 2, 0, MATTE, i % 2 ? col.map((c) => c * 0.4) : col));
const board = (x, y, z, w, h, turn) => part(new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z), BOARD);

// ---------- autobus ----------
export const BUS = { front: 10.7, rear: 6.9, gap: 0.75, axle: 3.75 }; // długości członów, przerwa na przegub, odległość ostatniej osi od przegubu
function busPart(first) {
  const L = first ? BUS.front : BUS.rear, W = 2.55, H = 3.08, h = L / 2, wheels = first ? [-3.25, 2.62] : [-0.35], r = 0.48;
  const nose = first ? [[h - 0.05, 0.3], [h, 0.6], [h - 0.01, 1.05], [h - 0.07, 1.9], [h - 0.16, 2.6], [h - 0.3, 2.92], [h - 0.62, 3.05]] : [[h, 0.3], [h, 1.6], [h, 3.0], [h - 0.03, 3.06]], tail = first ? [[-h, 0.3], [-h, 1.6], [-h, 3.0], [-h + 0.03, 3.06]] : [[-h + 0.05, 0.32], [-h, 0.6], [-h, 1.6], [-h + 0.05, 2.7], [-h + 0.16, 2.98], [-h + 0.4, 3.06]];
  const sh = new Shell({ L, W, H, yb: 0.28, r, arch: 0.58, wheels, flare: 0, lift: 0.02, tumble: 0.035, ledge: 0, edge: 0.17, power: 4, bowF: first ? 0.2 : 0, bowR: first ? 0 : 0.06, prof: [...tail, [0, 3.08], ...nose.reverse()], side: [[0, 0.98], [0.2, 1], [1, 1]],
    plan: first ? [[-h, 1.27], [h - 0.8, 1.275], [h - 0.3, 1.24], [h - 0.08, 1.14], [h, 0.98]] : [[-h, 1.12], [-h + 0.1, 1.23], [-h + 0.5, 1.275], [h, 1.27]], belt: [[-h, 1.0], [h, 1.0]] });
  const k = new Skin({ L, W, H: 3.12, both: true, side: 512, end: 512 });
  const y0 = 1.02, y1 = 2.52, doorsR = first ? [h - 1.35, 0.35, -4.35] : [1.75];
  k.fillAll([0, 0, 0], 0); for (const v of ['S', 'S2', 'F', 'R', 'T']) k.run(v, 'dark', (g, m) => { if (m) { g.fillStyle = '#f00'; g.fillRect(...k.v[v]); return; } const [x, y, w, hh] = k.v[v]; g.fillStyle = YELLOW; g.fillRect(x, y, w, hh); });
  // Barwa miejska jest w rysunku, a „lakier” w masce daje tylko połysk (kolor instancji jest biały).
  for (const v of ['S', 'S2']) {
    const doors = v === 'S' ? doorsR : [];
    k.poly(v, rect(-h, h, 0.2, 0.62), 'paint', RED); k.poly(v, [[-h, 0.62, 0], [h, 0.62, 0]], 'paint', 'rgba(0,0,0,.35)', { open: true, line: 0.012 });
    k.poly(v, rect(-h, h, y0 - 0.06, y1 + 0.07), 'dark', INK); glazing(k, v, -h + 0.1, first ? h - 0.65 : h - 0.1, y0, y1, 1.42, doors, 0.36);
    k.poly(v, rect(-h, h, 0.2, 0.31), 'dark', '#131415'); for (let x = -h + 1.4; x < h; x += 1.42) if (!doors.some((d) => Math.abs(d - x) < 0.8)) k.poly(v, [[x, 0.31, 0], [x, 0.95, 0]], 'paint', 'rgba(0,0,0,.4)', { open: true, line: 0.008 });
    if (first) k.poly(v, [[h - 0.62, y0, 0], [h - 0.05, y0, 0], [h - 0.2, y1 + 0.02, 0], [h - 0.62, y1 + 0.02, 0]], 'glass', PANE);
    if (!first) { for (let i = 0; i < 7; i++) k.poly(v, [[-h + 0.35, 0.6 + i * 0.05, 0], [-h + 1.3, 0.6 + i * 0.05, 0]], 'dark', '#101112', { open: true, line: 0.02 }); }
    for (const x of wheels) k.run(v, 'dark', (g, m) => { const [a, b] = k.px(v, [x, r, 0]); g.fillStyle = m ?? '#0a0a0b'; g.beginPath(); g.ellipse(a, b, 0.64 * k.v[v][2] / L, 0.64 * k.scale(v), 0, 0, 7); g.fill(); });
    for (let x = -h + 0.7; x < h - 0.6; x += 2.1) k.poly(v, rect(x, x + 0.08, 0.72, 0.75), 'light', '#c06008');
  }
  if (first) {
    k.poly('F', front(-1.3, 1.3, 0.2, 0.52), 'paint', RED); k.poly('F', front(-1.2, 1.2, 1.0, 2.86), 'dark', INK, { round: 0.16 }); k.poly('F', front(-1.13, 1.13, 1.08, 2.46), 'glass', PANE, { round: 0.12 }); k.poly('F', front(-0.55, 0.55, 0.34, 0.47), 'dark', '#101112', { round: 0.03 });
    for (const s of [-1, 1]) { k.poly('F', front(s * 0.62, s * 1.14, 0.58, 0.8), 'dark', '#15171a', { round: 0.07 }); for (const z of [0.76, 0.99]) k.poly('F', front(s * (z - 0.07), s * (z + 0.07), 0.62, 0.76), 'light', '#f2f4f2', { round: 0.07 }); k.poly('F', [[0, 1.14, s * 0.1], [0, 1.2, s * 0.98]], 'dark', '#050505', { open: true, line: 0.03 }); }
  } else {
    k.poly('R', front(-1.3, 1.3, 0.2, 0.62), 'paint', RED); k.poly('R', front(-1.0, 1.0, 1.75, 2.62), 'dark', INK, { round: 0.1 }); k.poly('R', front(-0.94, 0.94, 1.81, 2.56), 'glass', PANE, { round: 0.08 }); k.gap('R', front(-0.95, 0.95, 0.68, 1.62)); for (let i = 0; i < 9; i++) k.poly('R', [[0, 0.78 + i * 0.05, -0.7], [0, 0.78 + i * 0.05, 0.7]], 'dark', '#15100a', { open: true, line: 0.018 });
    for (const s of [-1, 1]) for (const [y, c] of [[1.42, '#a80d0a'], [1.18, '#a80d0a'], [0.94, '#b05a08']]) k.poly('R', front(s * 1.02, s * 1.17, y - 0.09, y + 0.09), 'light', c, { round: 0.07 });
  }
  const skin = { ...k.textures(), rects: k.rects(), L, W, H: 3.12 }, parts = [sh.mesh(first ? 30 : 26, 5, 4, 6, BODY), ...wheelSet(wheels, r, 1.24, first ? [2.62] : []), block(L - 0.3, 0.12, 1.5, 0, 0.34, 0, MATTE, BLACK), block(L * 0.52, 0.2, 1.85, first ? -1.1 : 0.2, 3.13, 0, GLOSS, [0.78, 0.44, 0.0])];
  for (const x of wheels) for (const s of [1, -1]) { const g = new THREE.CylinderGeometry(0.575, 0.575, 0.5, 24, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, r, s * 0.99); g.setIndex([...g.index.array].reverse()); parts.push(part(g, MATTE, [0.006, 0.006, 0.006]), block(1.1, 0.6, 0.03, x, r + 0.28, s * 0.74, MATTE, [0.006, 0.006, 0.006])); }
  if (first) { const x = h - 0.1; parts.push(board(h - 0.10, 2.66, 0, 1.75, 0.235, Math.PI / 2), board(h - 2.35, 2.36, 1.262, 1.1, 0.2, 0));
    for (const s of [1, -1]) parts.push(pipe([x - 0.35, 2.75, s * 1.15], [x + 0.18, 2.62, s * 1.36], 0.025, MATTE, BLACK), blob(0.09, 0.24, 0.12, x + 0.18, 2.34, s * 1.38, GLOSS, BLACK, 12)); }
  else parts.push(...bellows(h + BUS.gap / 2, BUS.gap + 0.3, 2.42, 0.42, 2.98), board(-h - 0.012, 2.72, 0, 0.9, 0.17, -Math.PI / 2));
  return { geometry: merge(parts), material: vehicleMaterial({ skin, bus: true, arch: [wheels[0], wheels[1] ?? 99, r, 0.58], top: 0.8, cab: { belt: 1.0, roof: 2.58, front: first ? h - 0.12 : h + 0.4, rear: first ? -h - 0.4 : -h + 0.35, z: 1.2, seats: [first ? h - 1.35 : 99, -0.6, 0], pillar: 0 } }) };
}

// ---------- tramwaj ----------
function tramPart(nose) {
  const L = 6.3 - 0.42, W = 2.4, H = 3.32, h = L / 2, r = 0.3, f = h + (nose ? 0.35 : 0);
  const prof = [[-h, 0.3], [-h, 1.6], [-h, 3.2], [-h + 0.03, 3.29], [0, 3.32], ...(nose ? [[f - 1.55, 3.3], [f - 1.0, 3.18], [f - 0.62, 2.82], [f - 0.32, 2.1], [f - 0.12, 1.4], [f - 0.01, 0.95], [f, 0.7], [f - 0.05, 0.42], [f - 0.12, 0.3]] : [[h - 0.03, 3.29], [h, 3.2], [h, 1.6], [h, 0.3]])];
  const sh = new Shell({ L: nose ? L + 0.7 : L, W, H, yb: 0.27, r, arch: 0.01, wheels: [], flare: 0, lift: 0, tumble: 0.03, ledge: 0, edge: 0.24, power: 3.2, bowF: nose ? 0.42 : 0, bowR: 0, prof, side: [[0, 0.97], [0.15, 1], [1, 1]], plan: nose ? [[-h, 1.2], [f - 2.1, 1.2], [f - 1.2, 1.16], [f - 0.5, 1.03], [f - 0.12, 0.88], [f, 0.72]] : [[-h, 1.2], [h, 1.2]], belt: [[-h, 1.05], [f, 1.05]] });
  const D = { L: 2 * f, W, H: 3.36 }, k = new Skin({ ...D, w: 1536, side: 768, end: 512 }), y0 = 1.06, y1 = 2.62;
  k.run('S', 'dark', (g, m) => { g.fillStyle = m ? '#f00' : YELLOW; g.fillRect(0, 0, k.w, k.h); }); k.m.fillStyle = '#f00'; k.m.fillRect(0, 0, k.w, k.h); k.c.fillStyle = YELLOW; k.c.fillRect(0, 0, k.w, k.h);
  k.run('T', 'paint', (g, m) => { if (m) return; g.fillStyle = RED; g.fillRect(...k.v.T); });
  k.poly('S', rect(-f, f, 2.86, 3.4), 'paint', RED); k.poly('S', rect(-f, f, 0.2, 0.36), 'dark', '#1a1b1c');
  k.poly('S', rect(-f, nose ? f - 1.62 : f, y0 - 0.08, y1 + 0.08), 'dark', INK); glazing(k, 'S', -h + 0.12, nose ? h - 1.45 : h - 0.12, y0, y1, 1.35, nose ? [-0.55] : [0.0], 0.42);
  if (nose) { k.poly('S', [[f - 1.55, y0 - 0.08, 0], [f - 0.55, y0 - 0.02, 0], [f - 0.95, y1 + 0.08, 0], [f - 1.55, y1 + 0.08, 0]], 'dark', INK, { round: 0.08 }); k.poly('S', [[f - 1.5, y0, 0], [f - 0.66, y0 + 0.05, 0], [f - 1.0, y1, 0], [f - 1.5, y1, 0]], 'glass', PANE, { round: 0.08 }); }
  for (let x = -h + 1.1; x < f - 1; x += 1.45) k.poly('S', [[x, 0.36, 0], [x, 0.96, 0]], 'paint', 'rgba(0,0,0,.35)', { open: true, line: 0.008 }); k.poly('S', [[-f, 2.78, 0], [f, 2.78, 0]], 'paint', 'rgba(0,0,0,.25)', { open: true, line: 0.01 });
  if (nose) { // czoło: czarna owalna szyba w żółtej ramie, reflektory i ciemny „uśmiech” zderzaka
    k.poly('F', front(-1.3, 1.3, 2.94, 3.4), 'paint', RED); const oval = (o) => [[0, 1.0 - o * 0.6, 0], [0, 1.02 - o * 0.6, 0.6 + o], [0, 1.16, 0.86 + o], [0, 2.0, 0.92 + o], [0, 2.62, 0.84 + o], [0, 2.84 + o, 0.55], [0, 2.86 + o, 0]], both = (p) => [...p, ...[...p].reverse().map(([a, b, c]) => [a, b, -c])];
    k.poly('F', both(oval(0.03)), 'dark', INK, { round: 0.14 }); k.poly('F', both(oval(-0.05).map(([a, b, c]) => [a, Math.min(b, 2.45), c])), 'glass', PANE, { round: 0.12 }); k.poly('T', [[f - 0.86, 2.9, -0.8], [f, 1, -0.9], [f, 1, 0.9], [f - 0.86, 2.9, 0.8]], 'dark', INK, { round: 0.1 });
    for (const s of [-1, 1]) { k.poly('F', [[0, 0.82, s * 0.46], [0, 0.99, s * 0.92], [0, 0.84, s * 0.95], [0, 0.72, s * 0.6]], 'dark', '#17191b', { round: 0.05 }); for (const z of [0.62, 0.79]) k.poly('F', front(s * (z - 0.055), s * (z + 0.055), 0.79 + (z - 0.62) * 0.35, 0.89 + (z - 0.62) * 0.35), 'light', '#f4f5f2', { round: 0.05 }); k.poly('F', front(s * 0.86, s * 0.95, 0.6, 0.67), 'light', '#a80d0a', { round: 0.03 }); }
    k.poly('F', both([[0, 0.40, 0], [0, 0.43, 0.6], [0, 0.6, 0.82], [0, 0.55, 0.55], [0, 0.51, 0]]), 'dark', '#0c0d0e', { round: 0.03 }); k.poly('F', [[0, 1.12, -0.1], [0, 1.95, 0.42]], 'dark', '#030303', { open: true, line: 0.03 });
  }
  const skin = { ...k.textures(), rects: k.rects(), ...D }, parts = [sh.mesh(nose ? 40 : 10, 5, 4, 7, BODY), block(L * 0.5, 0.26, 1.7, -0.2, 0.2, 0, MATTE, BLACK), ...bellows(-h - 0.21, 0.6, 2.22, 0.45, 3.1, GREY.map((c) => c * 0.5)), block(L * 0.62, 0.2, 1.5, -0.3, 3.39, 0, GLOSS, [0.24, 0.245, 0.25]), block(L * 0.3, 0.16, 1.2, 1.0 - (nose ? 1 : 0), 3.42, 0, MATTE, GREY)];
  for (const x of nose ? [-1.1, 0.8] : [-0.9, 0.9]) for (const s of [1, -1]) parts.push(part(new THREE.CylinderGeometry(r, r, 0.1, 20).rotateX(Math.PI / 2).translate(x, r, s * 0.72), GLOSS, [0.2, 0.19, 0.18]));
  if (nose) { parts.push(board(f - 0.63, 2.6, 0, 1.3, 0.2, Math.PI / 2), board(h - 2.35, 2.46, 1.198, 0.95, 0.17, 0), board(h - 2.35, 2.46, -1.198, 0.95, 0.17, Math.PI)); for (const s of [1, -1]) parts.push(pipe([f - 1.1, 2.5, s * 1.1], [f - 0.85, 2.45, s * 1.38], 0.02, MATTE, BLACK), blob(0.07, 0.22, 0.09, f - 0.85, 2.25, s * 1.4, GLOSS, BLACK, 10)); }
  return { geometry: merge(parts), material: vehicleMaterial({ skin, bus: true, top: 0.75, cab: { belt: 1.04, roof: 2.7, front: nose ? f - 0.35 : h + 0.4, rear: -h - 0.4, z: 1.13, seats: [nose ? f - 1.75 : 99, 0, 0], pillar: 0 } }) };
}
// Pantograf połówkowy sięgający przewodu na 5,5 m.
const panto = () => merge([block(0.9, 0.08, 1.2, 0, 3.62, 0, MATTE, GREY), pipe([0.4, 3.66, 0], [-0.75, 4.55, 0], 0.04, GLOSS, [0.45, 0.05, 0.05]), ...[1, -1].map((s) => pipe([-0.75, 4.55, s * 0.05], [0.25, 5.38, s * 0.45], 0.022, GLOSS, [0.45, 0.05, 0.05])), ...[0.12, 0.4].map((x) => pipe([x, 5.42, -0.75], [x, 5.42, 0.75], 0.022, MATTE, GREY)), ...[1, -1].map((s) => pipe([0.26, 5.42, s * 0.75], [0.26, 5.25, s * 0.95], 0.02, MATTE, GREY))]);

// ---------- rower i hulajnoga ----------
const ring = (R, r, x, y, kind, col, hub) => part(new THREE.TorusGeometry(R, r, 6, 26).translate(x, y, 0), kind, col, hub);
function bike() {
  const A = [-0.46, 0.345, 0], B = [0.60, 0.345, 0], C = [0, 0.29, 0], D = [-0.17, 0.80, 0], E = [0.40, 0.82, 0], F = [0.44, 0.68, 0], w = (P) => { const hub = [P[0], P[1], 0, 1]; return [ring(0.33, 0.017, P[0], P[1], MATTE, [0.02, 0.02, 0.02], hub), ring(0.312, 0.009, P[0], P[1], GLOSS, [0.4, 0.4, 0.42], hub), ...Array.from({ length: 12 }, (_, i) => pipe([P[0], P[1], i % 2 ? 0.025 : -0.025], [P[0] + Math.cos(i * 0.5236) * 0.31, P[1] + Math.sin(i * 0.5236) * 0.31, 0], 0.0016, GLOSS, [0.35, 0.35, 0.36], hub, 3)), pipe([P[0], P[1], -0.05], [P[0], P[1], 0.05], 0.02, GLOSS, [0.3, 0.3, 0.3], hub)]; }, crank = [0, 0.29, 0, 3];
  const arc = (P) => part(new THREE.TorusGeometry(0.37, 0.016, 4, 14, 2.3).scale(1, 1, 1.4).rotateZ(0.35).translate(P[0], P[1], 0), GLOSS, [0.03, 0.03, 0.032]);
  return merge([...w(A), ...w(B), arc(A), arc(B), pipe(C, D, 0.017, PAINT), pipe(C, F, 0.021, PAINT), pipe(D, E, 0.017, PAINT), pipe(E, F, 0.02, PAINT), ...[1, -1].flatMap((s) => [pipe([A[0], A[1], s * 0.06], [0, 0.29, s * 0.04], 0.010, PAINT), pipe([A[0], A[1], s * 0.06], [D[0], 0.76, s * 0.02], 0.009, PAINT), pipe([B[0], B[1], s * 0.055], [0.455, 0.66, s * 0.04], 0.012, PAINT)]), pipe(D, [-0.205, 0.93, 0], 0.013, GLOSS, [0.3, 0.3, 0.3]), blob(0.13, 0.03, 0.075, -0.21, 0.95, 0, MATTE, [0.02, 0.02, 0.02]), pipe(E, [0.40, 0.99, 0], 0.013, GLOSS, [0.3, 0.3, 0.3]), pipe([0.42, 0.99, -0.28], [0.42, 0.99, 0.28], 0.012, GLOSS, [0.05, 0.05, 0.05]), blob(0.03, 0.035, 0.035, 0.5, 0.88, 0, HEAD, [0.95, 0.95, 0.9], 8), blob(0.015, 0.03, 0.03, -0.27, 0.80, 0, MAT.TAIL, [0.8, 0.02, 0.02], 8),
    ring(0.095, 0.006, 0, 0.29, GLOSS, [0.25, 0.25, 0.26], crank), pipe([0, 0.29, -0.09], [0.17, 0.29, -0.09], 0.011, GLOSS, [0.3, 0.3, 0.3], crank), pipe([0, 0.29, 0.09], [-0.17, 0.29, 0.09], 0.011, GLOSS, [0.3, 0.3, 0.3], crank), pipe([0, 0.29, -0.09], [0, 0.29, 0.09], 0.02, GLOSS, [0.3, 0.3, 0.3], crank)]);
}
const scooter = () => merge([...[-0.52, 0.50].flatMap((x) => [part(new THREE.TorusGeometry(0.085, 0.028, 8, 20).translate(x, 0.113, 0), MATTE, [0.02, 0.02, 0.02], [x, 0.113, 0, 1]), part(new THREE.CylinderGeometry(0.065, 0.065, 0.045, 14).rotateX(Math.PI / 2).translate(x, 0.113, 0), GLOSS, [0.2, 0.2, 0.21], [x, 0.113, 0, 1])]), block(0.78, 0.06, 0.18, -0.09, 0.15, 0, GLOSS, [0.05, 0.05, 0.055]), block(0.70, 0.008, 0.16, -0.09, 0.184, 0, MATTE, [0.02, 0.02, 0.02]), blob(0.12, 0.03, 0.05, -0.50, 0.22, 0, PAINT), pipe([0.30, 0.16, 0], [0.45, 0.26, 0], 0.035, PAINT), pipe([0.485, 0.20, 0], [0.385, 1.13, 0], 0.028, PAINT, undefined, undefined, 10), pipe([0.375, 1.15, -0.26], [0.375, 1.15, 0.26], 0.015, MATTE, [0.03, 0.03, 0.03]), blob(0.03, 0.035, 0.04, 0.42, 1.08, 0, HEAD, [0.95, 0.95, 0.9], 8), blob(0.012, 0.025, 0.04, -0.62, 0.22, 0, MAT.TAIL, [0.8, 0.02, 0.02], 8)]);

// Jadące postaci: figura ustawiona w kilkunastu pozach, zapisana w teksturze; shader miesza sąsiednie pozy.
const PHASES = 12, ROWS = PHASES + 2; // obrót korby, hulajnoga, postój z nogą na ziemi
function riderPoses() {
  const fig = new Figure(), V = (x, y, z) => new THREE.Vector3(x, y, z), P = fig.parts, kinds = [P.head, P.torso, P.pelvis, P.footF].map((m) => m?.material), meshes = [], idx = [], tint = []; let n = 0;
  fig.root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const skin = P.neck.material, cap = fig.head.children[1].material, kind = (m) => (m === skin ? 0 : m === kinds[1] ? 1 : m === kinds[2] ? 2 : m === kinds[3] ? 3 : m === cap ? 4 : 0);
  for (const o of meshes) { const g = o.geometry, c = g.attributes.position.count; for (const i of g.index.array) idx.push(i + n); for (let i = 0; i < c; i++) tint.push(kind(o.material)); n += c; }
  const w = 256, rows = Math.ceil(n / w), data = new Float32Array(w * rows * ROWS * 2 * 4), p = new THREE.Vector3(), N = new THREE.Matrix3();
  for (let r = 0; r < ROWS; r++) {
    const a = (r / PHASES) * Math.PI * 2, ped = (s) => V(0.17 * Math.cos(a) * s, 0.27 - 0.17 * Math.sin(a) * s, 0); // zgodnie z obrotem korby w shaderze
    if (r < PHASES) { const f = ped(1), b = ped(-1); fig.pose({ hip: V(-0.17, 1.0, 0), chest: V(0.09, 1.42, 0), footF: f.setZ(-0.1), footB: b.setZ(0.1), handF: V(0.43, 1.03, -0.24), handB: V(0.43, 1.03, 0.24) }); }
    else if (r === PHASES) fig.pose({ hip: V(-0.12, 1.06, 0), chest: V(-0.05, 1.52, 0), footF: V(0.12, 0.16, -0.03), footB: V(-0.24, 0.16, 0.03), handF: V(0.37, 1.18, -0.22), handB: V(0.37, 1.18, 0.22) });
    else fig.pose({ hip: V(-0.1, 0.97, 0.04), chest: V(0.09, 1.42, 0.02), footF: V(0.1, 0.28, -0.1), footB: V(0.05, 0.0, 0.28), handF: V(0.43, 1.03, -0.24), handB: V(0.43, 1.03, 0.24) });
    fig.root.updateMatrixWorld(true); let k = 0;
    for (const o of meshes) { const g = o.geometry; N.getNormalMatrix(o.matrixWorld); for (let i = 0; i < g.attributes.position.count; i++, k++) { const at = (Math.floor(k / w) + r * rows * 2) * w + (k % w); p.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrixWorld).toArray(data, at * 4); p.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(N).normalize().toArray(data, (at + rows * w) * 4); } }
  }
  const tex = new THREE.DataTexture(data, w, rows * ROWS * 2, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(0.5), 3)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 1)); g.setIndex(idx);
  return { g, tex, rows };
}
// iPose = (faza 0…1 albo −1 hulajnoga, −2 postój; ziarno barw)
function riderMaterial(base, { tex, rows }) {
  base.onBeforeCompile = (sh) => {
    sh.uniforms.tPose = { value: tex };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform highp sampler2D tPose; attribute float aTint; attribute vec2 iPose; varying vec3 vCol;
      vec3 poseAt(int r, int k){ return texelFetch(tPose, ivec2(gl_VertexID % 256, gl_VertexID / 256 + (r * 2 + k) * ${rows}), 0).xyz; }
      vec3 posed(int k){ if (iPose.x < -1.5) return poseAt(${PHASES + 1}, k); if (iPose.x < -0.5) return poseAt(${PHASES}, k); float f = iPose.x * ${PHASES}.; int a = int(floor(f)); return mix(poseAt(a % ${PHASES}, k), poseAt((a + 1) % ${PHASES}, k), fract(f)); }
      vec3 pick3(float s, vec3 a, vec3 b, vec3 c, vec3 d){ return s < 0.25 ? a : s < 0.5 ? b : s < 0.75 ? c : d; }`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = posed(1);')
      .replace('#include <begin_vertex>', `vec3 transformed = posed(0); float s = iPose.y; vCol = aTint < 0.5 ? pick3(fract(s * 7.3), vec3(0.62, 0.42, 0.31), vec3(0.55, 0.36, 0.26), vec3(0.66, 0.47, 0.36), vec3(0.3, 0.18, 0.12)) : aTint < 1.5 ? pick3(fract(s * 13.7), vec3(0.75, 0.74, 0.70), vec3(0.05, 0.07, 0.12), vec3(0.32, 0.44, 0.5), vec3(0.45, 0.10, 0.08)) : aTint < 2.5 ? pick3(fract(s * 5.1), vec3(0.03, 0.04, 0.07), vec3(0.025), vec3(0.36, 0.32, 0.24), vec3(0.09, 0.13, 0.2)) : aTint < 3.5 ? vec3(0.55) : pick3(fract(s * 3.7), vec3(0.03), vec3(0.6), vec3(0.09, 0.05, 0.03), vec3(0.1, 0.16, 0.3));`);
    if (sh.fragmentShader.includes('#include <color_fragment>')) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;').replace('#include <color_fragment>', 'diffuseColor.rgb = vCol;');
  };
  return base;
}
export function buildRiders() {
  const p = riderPoses(); return { geometry: p.g, material: riderMaterial(new THREE.MeshLambertMaterial(), p), depth: riderMaterial(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), p) };
}
export const buildBus = () => [busPart(true), busPart(false)];
export const buildTram = () => ({ nose: tramPart(true), mid: tramPart(false), panto: panto() });
export const buildBikes = () => ({ bike: bike(), scooter: scooter(), material: vehicleMaterial({}) });
