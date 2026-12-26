import * as THREE from 'three';
import { MAT, part, merge, block, blob, pipe, Shell, Skin, vehicleMaterial } from '../world/vehicle.js';
import { DOORS } from './doors.js';
import { crewRow } from '../people/crew.js';
import { unpack } from '../world/nadwozia.js';
import { TRAM } from '../data/tramwaj.js';
import { AUTOBUS } from '../data/autobus.js';

// Tabor warszawski: autobus przegubowy i krótki elektryczny, dwa pięcioczłonowe tramwaje niskopodłogowe i wysokopodłogowy skład dwuwagonowy,
// w barwach miasta, bez znaków przewoźnika i producenta,
// oraz rower i hulajnoga. Wnętrza i dalekich pasażerów rysuje shader z vehicle.js, bliskich i rowerzystów src/people/crew.js.
const { MATTE, GLOSS, PAINT, BODY, FAR, BOARD, HEAD, DECAL } = MAT, BLACK = [0.012, 0.012, 0.013], GREY = [0.16, 0.165, 0.17];
const YELLOW = '#f0a200', LEMON = '#f2b800', RED = '#c40f16', INK = '#08090a', PANE = '#12161a';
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
// Tablica kierunkowa; `short` pokazuje sam numer linii (lewa część komórki atlasu).
const board = (x, y, z, w, h, turn, short = false) => { const g = new THREE.PlaneGeometry(w, h); if (short) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 0.228); } return part(g.rotateY(turn).translate(x, y, z), BOARD); };
// Tablica nad przednią szybą, wygięta tak jak czoło bryły.
const brow = (sh, y, w, h) => { const g = new THREE.PlaneGeometry(w, h, 6, 1).rotateY(Math.PI / 2).translate(0, y, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, sh.bow(sh.slopeX(1, p.getY(i)), p.getZ(i)) + 0.02); g.computeVertexNormals(); return part(g, BOARD); };
const number = (x, y, z, w, turn) => part(new THREE.PlaneGeometry(w, w / 4).rotateY(turn).translate(x, y, z), DECAL, [1, 0, 0]);
// Skrzydła drzwi: leżą tuż pod poszyciem, a po otwarciu wysuwają się i odjeżdżają (kod 4 w aHub). Rysunek biorą z tego samego miejsca burty.
const leaves = (doors, hw, y0, y1, both) => doors.flatMap((d) => (both ? [1, -1] : [1]).flatMap((s) => [-1, 1].map((q) => part(new THREE.PlaneGeometry(0.64, y1 - y0).rotateY(s > 0 ? 0 : Math.PI).translate(d + q * 0.32, (y0 + y1) / 2, s * (hw - 0.012)), FAR, [1, 1, 1], [q, 0, s, 4]))));
// Obudowa na dachu ze ściętymi bokami i czołem.
function hood(L, w, y0, y1, x, col) { const g = new THREE.BoxGeometry(L, y1 - y0, w).translate(x, (y0 + y1) / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > (y0 + y1) / 2) { p.setZ(i, p.getZ(i) * 0.82); p.setX(i, x + (p.getX(i) - x) * (1 - 0.7 / L)); } g.computeVertexNormals(); return part(g, GLOSS, col); }

// ---------- autobus ----------
export const BUS = { front: 10.7, rear: 6.9, gap: 0.75, axle: 3.75, solo: 12 }; // długości członów, przerwa na przegub, odległość ostatniej osi od przegubu
// `solo`: krótki autobus elektryczny (przód i tył w jednej bryle, baterie na dachu, zielone tablice).
function busPart(first, solo = false) {
  const last = !first || solo, L = solo ? BUS.solo : first ? BUS.front : BUS.rear, W = 2.55, H = 3.08, h = L / 2, wheels = solo ? AUTOBUS.wheels : first ? [-3.25, 2.62] : [-0.35], r = 0.48, YELLOW = LEMON;
  const nose = first ? [[h - 0.05, 0.3], [h, 0.6], [h - 0.01, 1.05], [h - 0.07, 1.9], [h - 0.16, 2.6], [h - 0.3, 2.92], [h - 0.62, 3.05]] : [[h, 0.3], [h, 1.6], [h, 3.0], [h - 0.03, 3.06]], tail = !last ? [[-h, 0.3], [-h, 1.6], [-h, 3.0], [-h + 0.03, 3.06]] : [[-h + 0.05, 0.32], [-h, 0.6], [-h, 1.6], [-h + 0.05, 2.7], [-h + 0.16, 2.98], [-h + 0.4, 3.06]];
  const sh = new Shell({ L, W, H, yb: 0.28, r, arch: 0.58, wheels, flare: 0, lift: 0.02, tumble: 0.035, ledge: 0, edge: 0.17, power: 4, bowF: first ? 0.2 : 0, bowR: last ? 0.06 : 0, prof: [...tail, [0, 3.08], ...nose.reverse()], side: [[0, 0.98], [0.2, 1], [1, 1]],
    plan: [...(last ? [[-h, 1.12], [-h + 0.1, 1.23], [-h + 0.5, 1.275]] : [[-h, 1.27]]), ...(first ? [[h - 0.8, 1.275], [h - 0.3, 1.24], [h - 0.08, 1.14], [h, 0.98]] : [[h, 1.27]])], belt: [[-h, 1.0], [h, 1.0]] });
  const k = new Skin({ L, W, H: 3.12, both: true, side: 512, end: 512 });
  const y0 = 1.02, y1 = 2.52, doorsR = solo ? DOORS.solo.units[0] : DOORS.bus.units[first ? 0 : 1];
  k.fillAll([0, 0, 0], 0); for (const v of ['S', 'S2', 'F', 'R', 'T']) k.run(v, 'dark', (g, m) => { if (m) { g.fillStyle = '#f00'; g.fillRect(...k.v[v]); return; } const [x, y, w, hh] = k.v[v]; g.fillStyle = YELLOW; g.fillRect(x, y, w, hh); });
  // Barwa miejska jest w rysunku, a „lakier” w masce daje tylko połysk (kolor instancji jest biały).
  for (const v of ['S', 'S2']) {
    const doors = v === 'S' ? doorsR : [];
    k.poly(v, rect(-h, h, 0.2, 0.62), 'paint', RED); k.poly(v, [[-h, 0.62, 0], [h, 0.62, 0]], 'paint', 'rgba(0,0,0,.35)', { open: true, line: 0.012 });
    k.poly(v, rect(-h, h, y0 - 0.06, y1 + 0.07), 'dark', INK); glazing(k, v, -h + 0.1, first ? h - 0.65 : h - 0.1, y0, y1, 1.42, doors, 0.36);
    k.poly(v, rect(-h, h, 0.2, 0.31), 'dark', '#131415'); for (let x = -h + 1.4; x < h; x += 1.42) if (!doors.some((d) => Math.abs(d - x) < 0.8)) k.poly(v, [[x, 0.31, 0], [x, 0.95, 0]], 'paint', 'rgba(0,0,0,.4)', { open: true, line: 0.008 });
    if (first) k.poly(v, [[h - 0.62, y0, 0], [h - 0.05, y0, 0], [h - 0.2, y1 + 0.02, 0], [h - 0.62, y1 + 0.02, 0]], 'glass', PANE);
    if (last) { for (let i = 0; i < 7; i++) k.poly(v, [[-h + 0.35, 0.6 + i * 0.05, 0], [-h + 1.3, 0.6 + i * 0.05, 0]], 'dark', '#101112', { open: true, line: 0.02 }); }
    for (const x of wheels) k.run(v, 'dark', (g, m) => { const [a, b] = k.px(v, [x, r, 0]); g.fillStyle = m ?? '#0a0a0b'; g.beginPath(); g.ellipse(a, b, 0.64 * k.v[v][2] / L, 0.64 * k.scale(v), 0, 0, 7); g.fill(); });
    if (solo) for (const x of wheels) k.poly(v, Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI; return [x + Math.cos(a) * 0.78, r + Math.sin(a) * 0.78, 0]; }), 'paint', LEMON, { open: true, line: 0.24 }); // żółte łuki nad kołami
    for (let x = -h + 0.7; x < h - 0.6; x += 2.1) k.poly(v, rect(x, x + 0.08, 0.72, 0.75), 'light', '#c06008');
  }
  if (first) {
    k.poly('F', front(-1.3, 1.3, 0.2, 0.52), 'paint', RED); k.poly('F', front(-1.2, 1.2, 1.0, 2.86), 'dark', INK, { round: 0.16 }); k.poly('F', front(-1.13, 1.13, 1.08, 2.46), 'glass', PANE, { round: 0.12 }); k.poly('F', front(-0.55, 0.55, 0.34, 0.47), 'dark', '#101112', { round: 0.03 });
    for (const s of [-1, 1]) { k.poly('F', front(s * 0.62, s * 1.14, 0.58, 0.8), 'dark', '#15171a', { round: 0.07 }); for (const z of [0.76, 0.99]) k.poly('F', front(s * (z - 0.07), s * (z + 0.07), 0.62, 0.76), 'light', '#f2f4f2', { round: 0.07 }); k.poly('F', [[0, 1.14, s * 0.1], [0, 1.2, s * 0.98]], 'dark', '#050505', { open: true, line: 0.03 }); }
  }
  if (last) {
    k.poly('R', front(-1.3, 1.3, 0.2, 0.62), 'paint', RED); k.poly('R', front(-1.0, 1.0, 1.75, 2.62), 'dark', INK, { round: 0.1 }); k.poly('R', front(-0.94, 0.94, 1.81, 2.56), 'glass', PANE, { round: 0.08 }); k.gap('R', front(-0.95, 0.95, 0.68, 1.62)); for (let i = 0; i < 9; i++) k.poly('R', [[0, 0.78 + i * 0.05, -0.7], [0, 0.78 + i * 0.05, 0.7]], 'dark', '#15100a', { open: true, line: 0.018 });
    for (const s of [-1, 1]) for (const [y, c] of [[1.42, '#a80d0a'], [1.18, '#a80d0a'], [0.94, '#b05a08']]) k.poly('R', front(s * 1.02, s * 1.17, y - 0.09, y + 0.09), 'light', c, { round: 0.07 });
  }
  const skin = { ...k.textures(), rects: k.rects(), L, W, H: 3.12 }, parts = [sh.mesh(first ? 30 : 26, 5, 4, 6, BODY), ...leaves(doorsR, 1.275, 0.33, 2.57), ...wheelSet(wheels, r, 1.24, first ? [wheels[1]] : []), block(L - 0.3, 0.12, 1.5, 0, 0.34, 0, MATTE, BLACK), solo ? hood(L * 0.8, 2.3, 3.0, 3.32, -0.5, [0.82, 0.44, 0.0]) : hood(L * 0.52, 1.95, 3.02, 3.26, first ? -1.1 : 0.2, [0.82, 0.44, 0.0])];
  for (const x of wheels) for (const s of [1, -1]) { const g = new THREE.CylinderGeometry(0.575, 0.575, 0.5, 24, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, r, s * 0.99); g.setIndex([...g.index.array].reverse()); parts.push(part(g, MATTE, [0.006, 0.006, 0.006]), block(1.1, 0.6, 0.03, x, r + 0.28, s * 0.74, MATTE, [0.006, 0.006, 0.006])); }
  if (first) { const x = h - 0.1; parts.push(board(h - 0.10, 2.66, 0, 1.9, 0.215, Math.PI / 2), board(h - 2.75, 2.38, 1.279, 1.25, 0.14, 0), number(h + 0.008, 0.9, 0.86, 0.36, Math.PI / 2), part(new THREE.PlaneGeometry(0.52, 0.114).rotateY(Math.PI / 2).translate(h + 0.02, 0.42, 0), MAT.PLATE));
    for (const s of [1, -1]) parts.push(pipe([x - 0.35, 2.75, s * 1.15], [x + 0.18, 2.62, s * 1.36], 0.025, MATTE, BLACK), blob(0.09, 0.24, 0.12, x + 0.18, 2.34, s * 1.38, GLOSS, BLACK, 12)); }
  if (!first) parts.push(...bellows(h + BUS.gap / 2, BUS.gap + 0.3, 2.42, 0.42, 2.98));
  if (last) parts.push(board(-h + 0.04, 2.76, 0, 0.5, 0.205, -Math.PI / 2, true), part(new THREE.PlaneGeometry(0.52, 0.114).rotateY(-Math.PI / 2).translate(-h - 0.012, 0.52, 0), MAT.PLATE));
  const cab = { belt: 1.0, roof: 2.58, front: solo ? AUTOBUS.cab : first ? h - 0.12 : h + 0.4, rear: last ? -h + 0.35 : -h - 0.4, z: 1.2, seats: [first ? h - 1.3 : 99, -0.55, 1.12], pillar: 0, doors: doorsR, doorY: [0.34, 2.56] };
  return { geometry: merge(parts), L, cab: { ...cab, driver: first ? cab.seats : null }, material: vehicleMaterial({ skin, bus: true, green: solo ? 1 : -1, crew: crewRow.bus, arch: [wheels[0], wheels[1] ?? 99, r, 0.58], top: 0.8, cab }) };
}

// ---------- tramwaj ----------
// Skład o ostro ściętym, spiczastym czole i z czarną listwą zderzaka.
function tramPart(nose) {
  const L = 6.3 - 0.42, W = 2.4, H = 3.32, h = L / 2, r = 0.3, f = h + (nose ? 0.35 : 0);
  const prof = [[-h, 0.3], [-h, 1.6], [-h, 3.2], [-h + 0.03, 3.29], [0, 3.32], ...(nose ? [[f - 2.0, 3.3], [f - 1.5, 3.16], [f - 1.1, 2.75], [f - 0.72, 2.12], [f - 0.36, 1.45], [f - 0.08, 0.98], [f, 0.78], [f - 0.02, 0.6], [f - 0.14, 0.4], [f - 0.2, 0.3]] : [[h - 0.03, 3.29], [h, 3.2], [h, 1.6], [h, 0.3]])];
  const sh = new Shell({ L: nose ? L + 0.7 : L, W, H, yb: 0.27, r, arch: 0.01, wheels: [], flare: 0, lift: 0, tumble: 0.03, ledge: 0, edge: 0.24, power: 3.2, bowF: nose ? 0.62 : 0, bowR: 0, prof, side: [[0, 0.97], [0.15, 1], [1, 1]], plan: nose ? [[-h, 1.2], [f - 2.1, 1.2], [f - 1.2, 1.16], [f - 0.5, 1.03], [f - 0.12, 0.88], [f, 0.72]] : [[-h, 1.2], [h, 1.2]], belt: [[-h, 1.05], [f, 1.05]] });
  const D = { L: 2 * f, W, H: 3.36 }, k = new Skin({ ...D, w: 1536, side: 768, end: 512 }), y0 = 1.06, y1 = 2.62;
  k.run('S', 'dark', (g, m) => { g.fillStyle = m ? '#f00' : YELLOW; g.fillRect(0, 0, k.w, k.h); }); k.m.fillStyle = '#f00'; k.m.fillRect(0, 0, k.w, k.h); k.c.fillStyle = YELLOW; k.c.fillRect(0, 0, k.w, k.h);
  k.run('T', 'paint', (g, m) => { if (m) return; g.fillStyle = RED; g.fillRect(...k.v.T); });
  k.poly('S', rect(-f, f, 2.86, 3.4), 'paint', RED); k.poly('S', rect(-f, f, 0.2, 0.36), 'dark', '#1a1b1c');
  k.poly('S', rect(-f, nose ? f - 1.62 : f, y0 - 0.08, y1 + 0.08), 'dark', INK); glazing(k, 'S', -h + 0.12, nose ? h - 1.45 : h - 0.12, y0, y1, 1.35, nose ? [-0.55] : [0.0], 0.42);
  if (nose) { k.poly('S', [[f - 1.55, y0 - 0.08, 0], [f - 0.55, y0 - 0.02, 0], [f - 0.95, y1 + 0.08, 0], [f - 1.55, y1 + 0.08, 0]], 'dark', INK, { round: 0.08 }); k.poly('S', [[f - 1.5, y0, 0], [f - 0.66, y0 + 0.05, 0], [f - 1.0, y1, 0], [f - 1.5, y1, 0]], 'glass', PANE, { round: 0.08 }); }
  for (let x = -h + 1.1; x < f - 1; x += 1.45) k.poly('S', [[x, 0.36, 0], [x, 0.96, 0]], 'paint', 'rgba(0,0,0,.35)', { open: true, line: 0.008 }); k.poly('S', [[-f, 2.78, 0], [f, 2.78, 0]], 'paint', 'rgba(0,0,0,.25)', { open: true, line: 0.01 });
  if (nose) { // czoło: wielka szyba zwężająca się ku górze, żółta maska z ukośnymi reflektorami i czarna listwa
    const both = (p) => [...p, ...[...p].reverse().map(([a, b, c]) => [a, b, -c])], pane = (o) => both([[0, 1.12 - o, 0], [0, 1.16 - o, 0.78 + o], [0, 1.42, 1.0 + o], [0, 2.5, 0.92 + o], [0, 2.98 + o, 0.7], [0, 3.0 + o, 0]]);
    k.poly('F', front(-1.3, 1.3, 3.08, 3.4), 'paint', RED); k.poly('F', pane(0.03), 'dark', INK, { round: 0.1 }); k.poly('F', pane(-0.05).map(([a, b, c]) => [a, Math.min(b, 2.5), c]), 'glass', PANE, { round: 0.08 }); k.poly('T', [[f - 1.4, 3, -0.8], [f, 1, -0.95], [f, 1, 0.95], [f - 1.4, 3, 0.8]], 'dark', INK, { round: 0.1 });
    for (const s of [-1, 1]) { k.poly('F', [[0, 0.80, s * 0.52], [0, 0.98, s * 1.0], [0, 0.86, s * 1.04], [0, 0.72, s * 0.6]], 'dark', '#1b1e20', { round: 0.04 }); for (const z of [0.66, 0.84]) k.poly('F', front(s * (z - 0.06), s * (z + 0.06), 0.77 + (z - 0.6) * 0.33, 0.87 + (z - 0.6) * 0.33), 'light', '#f4f5f2', { round: 0.05 }); k.poly('F', front(s * 0.94, s * 1.02, 0.7, 0.8), 'light', '#a80d0a', { round: 0.03 }); k.poly('F', front(s * 0.83, s * 0.92, 0.7, 0.77), 'light', '#c26a10', { round: 0.03 }); }
    k.poly('F', front(-1.05, 1.05, 0.5, 0.62), 'dark', '#0c0d0e', { round: 0.04 }); k.poly('S', [[f - 0.75, 0.5, 0], [f, 0.5, 0], [f, 0.62, 0], [f - 0.75, 0.6, 0]], 'dark', '#0c0d0e'); k.poly('F', [[0, 1.2, 0.1], [0, 2.2, -0.35]], 'dark', '#030303', { open: true, line: 0.03 });
  }
  const skin = { ...k.textures(), rects: k.rects(), ...D }, parts = [sh.mesh(nose ? 40 : 10, 5, 4, 7, BODY), ...leaves([nose ? -0.55 : 0], 1.2, 0.4, 2.65, true), block(L * 0.5, 0.26, 1.7, -0.2, 0.2, 0, MATTE, BLACK), ...bellows(-h - 0.21, 0.6, 2.22, 0.45, 3.1, GREY.map((c) => c * 0.5)), block(L * 0.62, 0.2, 1.5, -0.3, 3.39, 0, GLOSS, [0.24, 0.245, 0.25]), block(L * 0.3, 0.16, 1.2, 1.0 - (nose ? 1 : 0), 3.42, 0, MATTE, GREY)];
  for (const x of nose ? [-1.1, 0.8] : [-0.9, 0.9]) for (const s of [1, -1]) parts.push(part(new THREE.CylinderGeometry(r, r, 0.1, 20).rotateX(Math.PI / 2).translate(x, r, s * 0.72), GLOSS, [0.2, 0.19, 0.18]));
  if (nose) { parts.push(brow(sh, 2.62, 1.3, 0.17), board(h - 2.35, 2.48, 1.204, 1.1, 0.125, 0), board(h - 2.35, 2.48, -1.204, 1.1, 0.125, Math.PI), number(f + 0.005, 0.93, 0, 0.34, Math.PI / 2)); for (const s of [1, -1]) parts.push(pipe([f - 1.1, 2.5, s * 1.1], [f - 0.85, 2.45, s * 1.38], 0.02, MATTE, BLACK), blob(0.07, 0.22, 0.09, f - 0.85, 2.25, s * 1.4, GLOSS, BLACK, 10)); }
  const cab = { belt: 1.04, roof: 2.7, front: nose ? f - 0.35 : h + 0.4, rear: -h - 0.4, z: 1.13, seats: [nose ? f - 1.75 : 99, 0, 1.15], pillar: 0, doors: [nose ? -0.55 : 0], doorY: [0.4, 2.64] };
  return { geometry: merge(parts), L: 6.2, cab: { ...cab, both: true, driver: nose ? cab.seats : null }, material: vehicleMaterial({ skin, bus: true, crew: crewRow.tram, top: 0.75, cab }) };
}
// Skład z pobranego modelu (docs/modele-aut.md): czoło, człon z drzwiami i człon środkowy, każdy z bliska i z daleka. Podwozie, przeguby i wnętrze za drzwiami dokładamy tutaj.
const files = {}, load = (id) => (files[id] ??= fetch(`${import.meta.env.BASE_URL}modele/pojazdy/${id}.dat`).then(async (r) => { if (!r.ok) throw new Error(r.status); return unpack(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); }));
export const loadTram = () => load('tramwaj'), loadSolo = () => load('autobus');
// Otwór drzwi pokazuje samo wnętrze (cała skórka to szyba), a za zamkniętymi skrzydłami go nie ma (kod 4 w aHub).
function paneSkin() { const D = { L: 4, W: 2.4, H: 3.4 }, k = new Skin({ ...D, w: 64, side: 32, end: 32 }); k.m.fillStyle = '#0f0'; k.m.fillRect(0, 0, k.w, k.h); k.c.fillStyle = PANE; k.c.fillRect(0, 0, k.w, k.h); return { ...k.textures(), rects: k.rects(), ...D }; }
const opening = (d, DOOR, z, s) => part(new THREE.PlaneGeometry(DOOR.w * 2 - 0.06, DOOR.y[1] - DOOR.y[0]).rotateY(s > 0 ? 0 : Math.PI).translate(d, (DOOR.y[0] + DOOR.y[1]) / 2, s * z), BODY, [1, 1, 1], [0, 0, s, 4]);
export function buildTram({ lods }) {
  const skin = paneSkin(), { DOOR } = TRAM.model;
  return [0, 1, 2].map((i) => {
    const L = TRAM.len[i], h = L / 2, doors = TRAM.doors[i], r = 0.3, bogie = i === 1 ? [] : i ? [0] : [-1.9], hole = doors.flatMap((d) => [1, -1].map((s) => opening(d, DOOR, 1.085, s)));
    const under = [block(L * 0.94, 0.26, 1.7, i ? 0 : -0.25, 0.24, 0, MATTE, BLACK), ...bogie.flatMap((b) => [-0.9, 0.9].flatMap((x) => [1, -1].map((s) => part(new THREE.CylinderGeometry(r, r, 0.1, 20).rotateX(Math.PI / 2).translate(b + x, r, s * 0.72), GLOSS, [0.2, 0.19, 0.18], [b + x, r, 0, 1])))), ...(i === 1 ? [hood(3.6, 1.7, 3.26, 3.5, 0, [0.13, 0.134, 0.14])] : i ? [] : [hood(3.4, 1.7, 3.26, 3.5, -1.2, [0.13, 0.134, 0.14])])];
    const joint = [-1, 1].flatMap((s) => (i || s < 0 ? bellows(s * h, TRAM.gap + 0.08, 2.24, 0.32, 3.2, GREY.map((c) => c * 0.5)) : [])), cab = { belt: 1.2, roof: 2.72, front: i ? h + 0.4 : h - 0.9, last: i ? undefined : 0.9, rear: -h - 0.4, z: 1.13, seats: [i ? 99 : h - 2.3, 0, 1.15], pillar: 0, doors, doorY: DOOR.y };
    const build = (g) => merge([...hole, g, ...under, ...joint]);
    return { geometry: build(lods[i]), far: build(lods[i + 3]), L, cab: { ...cab, both: true, driver: i ? null : cab.seats }, material: vehicleMaterial({ skin, bus: true, crew: crewRow.tram, top: 0.75, cab }) };
  });
}
// Wysokopodłogowy wagon z lat 80. (13,5 m, dwa wózki, czworo drzwi po prawej); w składzie jadą dwa takie same.
function carPart() {
  const L = 13.5, W = 2.4, H = 3.06, h = L / 2, y0 = 1.5, y1 = 2.66, doors = DOORS.old.units[0], r = 0.33, floor = DOORS.old.y;
  const end = [[h - 0.16, 0.34], [h - 0.02, 0.62], [h, 0.95], [h - 0.02, 1.38], [h - 0.16, 1.95], [h - 0.34, 2.68], [h - 0.44, 2.9], [h - 0.72, 3.03]];
  const sh = new Shell({ L, W, H, yb: 0.36, r, arch: 0.01, wheels: [], flare: 0, lift: 0, tumble: 0.05, ledge: 0, edge: 0.14, power: 4, bowF: 0.07, bowR: 0.07, prof: [...end.map(([x, y]) => [-x, y]), [0, H], ...end.reverse()], side: [[0, 0.99], [0.2, 1], [1, 1]], plan: [[-h, 0.98], [-h + 0.45, 1.12], [-h + 1.2, 1.2], [h - 1.2, 1.2], [h - 0.45, 1.12], [h, 0.98]], belt: [[-h, 1.42], [h, 1.42]] });
  const k = new Skin({ L, W, H: 3.1, both: true, side: 512, end: 512 });
  for (const v of ['S', 'S2', 'F', 'R', 'T']) k.run(v, 'dark', (g, m) => { g.fillStyle = m ? '#f00' : v === 'T' ? '#4a4c4e' : YELLOW; g.fillRect(...k.v[v]); });
  for (const v of ['S', 'S2']) {
    const D = v === 'S' ? doors : []; k.poly(v, rect(-h, h, y0 - 0.1, 3.1), 'dark', INK); k.poly(v, rect(-h, h, 0.3, 0.74), 'paint', RED); k.poly(v, rect(-h, h, 2.86, 3.1), 'dark', '#1d1e20');
    // Okna między drzwiami, każde z dzieloną lufką u góry.
    const cut = [-h + 0.95, ...D.flatMap((d) => [d - 0.72, d + 0.72]).sort((a, b) => a - b), h - 0.95]; for (let i = 0; i < cut.length; i += 2) { const a = cut[i], b = cut[i + 1], n = Math.round((b - a) / 1.35); if (b - a < 0.5) continue; for (let j = 0; j < n; j++) { const p = a + ((b - a) * j) / n + 0.05, q = a + ((b - a) * (j + 1)) / n - 0.05; k.poly(v, rect(p, q, y0, y1), 'glass', PANE, { round: 0.07 }); if (v === 'S' ? j % 2 === 0 : j % 3 === 1) k.poly(v, [[p, y1 - 0.36, 0], [q, y1 - 0.36, 0]], 'dark', '#8d9092', { open: true, line: 0.03 }); } }
    for (const d of D) { k.poly(v, rect(d - 0.7, d + 0.7, 0.44, 2.78), 'paint', YELLOW, { round: 0.04 }); for (const q of [-1, 1]) for (const [a, b] of [[0.62, 1.42], [1.52, 2.6]]) k.poly(v, rect(d + q * 0.33 - 0.24, d + q * 0.33 + 0.24, a, b), 'glass', PANE, { round: 0.07 }); k.gap(v, [[d, 0.46, 0], [d, 2.76, 0]], 0.02); }
    for (const q of [-1, 1]) k.poly(v, [[q * (h - 0.88), y0, 0], [q * (h - 0.2), y0, 0], [q * (h - 0.42), y1, 0], [q * (h - 0.88), y1, 0]], 'glass', PANE, { round: 0.06 });
    for (const x of [-3, 3]) for (const q of [-1, 1]) k.gap(v, [[x + q * 1.15, 0.36, 0], [x + q * 1.15, 0.74, 0]]); k.gap(v, [[-h, 0.74, 0], [h, 0.74, 0]]); if (v === 'S2') for (let i = 0; i < 6; i++) k.poly(v, [[-4.6, 0.92 + i * 0.05, 0], [-3.5, 0.92 + i * 0.05, 0]], 'dark', '#8a6200', { open: true, line: 0.015 });
  }
  for (const v of ['F', 'R']) { k.poly(v, front(-1.3, 1.3, 2.84, 3.1), 'dark', '#1d1e20'); k.poly(v, front(-1.14, 1.14, y0 - 0.08, 2.82), 'dark', INK, { round: 0.12 }); k.poly(v, front(-1.02, 1.02, y0, 2.74), 'glass', PANE, { round: 0.12 }); k.poly(v, front(-1.3, 1.3, 0.2, 0.5), 'paint', RED); k.poly(v, front(-0.35, 0.35, 0.36, 0.6), 'dark', '#0c0c0d'); k.poly(v, [[0, y0 + 0.02, 0.25], [0, y0 + 0.75, -0.1]], 'dark', '#050505', { open: true, line: 0.03 }); }
  for (const s of [-1, 1]) {
    for (const z of [0.66, 0.86]) { k.poly('F', front(s * z - 0.085, s * z + 0.085, 0.88, 1.05), 'dark', '#15171a', { round: 0.04 }); k.poly('F', front(s * z - 0.068, s * z + 0.068, 0.897, 1.033), 'light', '#f4f2e6', { round: 0.06 }); } k.poly('F', front(s * 0.68, s * 0.84, 1.14, 1.2), 'light', '#c26a10', { round: 0.02 });
    k.poly('R', front(s * 0.88, s * 1.0, 0.82, 1.22), 'dark', '#121315', { round: 0.03 }); k.poly('R', front(s * 0.895, s * 0.985, 0.95, 1.2), 'light', '#b3120d'); k.poly('R', front(s * 0.895, s * 0.985, 0.84, 0.94), 'light', '#b05a08');
  }
  const skin = { ...k.textures(), rects: k.rects(), L, W, H: 3.1 }, hub = (x) => [x, r, 0, 1], parts = [sh.mesh(34, 5, 4, 6, BODY), ...leaves(doors, 1.2, 0.44, 2.78), block(L - 0.8, 0.3, 1.5, 0, 0.55, 0, MATTE, BLACK), hood(2.0, 1.5, H - 0.03, H + 0.24, 4.6, [0.055, 0.057, 0.06]), hood(3.4, 1.3, H - 0.03, H + 0.17, -2.2, [0.16, 0.165, 0.17]), number(h + 0.006, 1.2, 0, 0.42, Math.PI / 2), number(-h - 0.006, 1.2, 0, 0.42, -Math.PI / 2), number(h - 0.72, 1.14, 1.19, 0.34, 0)];
  for (const b of [-3, 3]) { parts.push(block(2.5, 0.2, 1.75, b, 0.42, 0, MATTE, [0.02, 0.02, 0.021])); for (const x of [-0.95, 0.95]) for (const s of [1, -1]) parts.push(part(new THREE.CylinderGeometry(r, r, 0.12, 18).rotateX(Math.PI / 2).translate(b + x, r, s * 0.76), GLOSS, [0.17, 0.16, 0.15], hub(b + x))); }
  for (const s of [1, -1]) parts.push(block(0.5, 0.14, 0.24, s * (h + 0.02), 0.52, 0, MATTE, BLACK), block(0.16, 0.14, 1.7, s * (h + 0.02), 0.68, 0, MATTE, BLACK)); // sprzęg i zderzak
  parts.push(board(h - 0.235, 2.52, 0, 1.3, 0.15, Math.PI / 2), board(-h + 0.235, 2.5, 0.45, 0.5, 0.2, -Math.PI / 2, true), board(3.6, 2.57, 1.206, 1.05, 0.12, 0)); for (const s of [1, -1]) parts.push(pipe([h - 0.5, 2.35, s * 1.12], [h - 0.28, 2.3, s * 1.42], 0.018, MATTE, BLACK, undefined, 4), blob(0.05, 0.19, 0.09, h - 0.28, 2.1, s * 1.44, GLOSS, BLACK, 8));
  const cab = { belt: y0 - 0.02, roof: 2.8, front: h - 0.35, rear: -h + 0.35, z: 1.13, seats: [h - 1.35, 0, 1.15], pillar: 0, doors, doorY: [0.46, 2.76], floor };
  return { geometry: merge(parts), L, cab: { ...cab, driver: [h - 1.35, 0, 1.15] }, material: vehicleMaterial({ skin, bus: true, crew: crewRow.tram, top: 0.75, cab }) };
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

export const buildBus = () => [busPart(true), busPart(false)];
export const buildSolo = () => busPart(true, true);
// Krótki autobus z pobranego modelu (docs/modele-aut.md): z bliska i z daleka. Koła, spód, wnętrze za drzwiami i tablice rejestracyjne dokładamy tutaj.
export function buildSoloModel({ lods }) {
  const { L, wheels, r, doors, DOOR, plates } = AUTOBUS, h = L / 2, cab = { belt: 1.0, roof: 2.58, front: AUTOBUS.cab, rear: -h + 0.35, z: 1.2, seats: [h - 1.3, -0.55, 1.12], pillar: 0, doors, doorY: DOOR.y };
  const own = [...doors.map((d) => opening(d, DOOR, 1.2, 1)), ...wheelSet(wheels, r, 1.24, [wheels[1]]), block(L - 0.8, 0.12, 1.5, 0, 0.34, 0, MATTE, BLACK), ...plates.map(([x, y]) => part(new THREE.PlaneGeometry(0.52, 0.114).rotateY((Math.sign(x) * Math.PI) / 2).translate(x, y, 0), MAT.PLATE))];
  return { geometry: merge([...own, lods[0]]), far: merge([...own, lods[1]]), L, cab: { ...cab, driver: cab.seats }, material: vehicleMaterial({ skin: paneSkin(), bus: true, green: -1, crew: crewRow.bus, arch: [...wheels, r, 0.58], top: 0.8, cab }) };
}
export const buildSwing = () => ({ nose: tramPart(true), mid: tramPart(false), panto: panto() });
export const buildOld = () => carPart();
export const buildBikes = () => ({ bike: bike(), scooter: scooter(), material: vehicleMaterial({}) });
