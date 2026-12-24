import * as THREE from 'three';
import { MAT, part, merge, block, blob, pipe, Shell, Skin, vehicleMaterial, pool, glaze, contactPool } from './vehicle.js';
import { carCrew } from '../people/crew.js';

// Samochody: sześć typów nadwozi, wspólnych dla aut zaparkowanych i jadących. Zarysy wymyślone, proporcje jak w prawdziwych klasach aut.
// prof: linia boczna [x, y] od dołu tyłu do dołu przodu; plan: połowa szerokości; belt: dolna krawędź okien.
const { MATTE, GLOSS, PAINT, BODY, FAR, PLATE } = MAT, INK = '#08090a', BLACK = [0.012, 0.012, 0.013], ALLOY = [0.52, 0.53, 0.55];
const TYPES = {
  hatch: { L: 4.05, W: 1.76, H: 1.5, yb: 0.19, r: 0.31, arch: 0.365, wheels: [-1.24, 1.32], tumble: 0.4,
    prof: [[-1.93, 0.27], [-2.0, 0.37], [-2.02, 0.52], [-1.99, 0.72], [-1.93, 0.92], [-1.8, 1.14], [-1.64, 1.33], [-1.5, 1.425], [-1.1, 1.468], [-0.4, 1.48], [0.08, 1.45], [0.4, 1.365], [0.76, 1.165], [1.06, 0.995], [1.2, 0.95], [1.55, 0.89], [1.8, 0.80], [1.94, 0.69], [2.0, 0.54], [2.01, 0.4], [1.96, 0.27]],
    plan: [[-2.02, 0.56], [-1.95, 0.74], [-1.75, 0.82], [-1.2, 0.866], [0, 0.875], [1.0, 0.87], [1.5, 0.845], [1.78, 0.78], [1.93, 0.66], [2.01, 0.46]], belt: [[-2, 0.95], [-1.3, 0.955], [0, 0.915], [1.0, 0.875], [1.6, 0.82], [2, 0.66]],
    glass: { rear: -1.36, lean: 0.34, b: -0.12, c: -0.98, front: 0.98 }, doors: [1.0, -0.12, -0.98], cab: { front: 1.0, rear: -1.75, seats: [-0.02, -0.98, 1.16] },
    head: [[0.42, 0.665], [0.5, 0.735], [0.72, 0.79], [0.80, 0.755], [0.77, 0.66], [0.6, 0.62]], tail: [[0.52, 0.93], [0.82, 1.0], [0.84, 0.78], [0.68, 0.72], [0.55, 0.77]], grille: [[0.44, 0.45], [0.54, 0.28]], slot: [0.655, 0.60, 0.40], back: [1.02, 1.385], hatch: true },
  kombi: { L: 4.62, W: 1.8, H: 1.52, yb: 0.18, r: 0.325, arch: 0.38, wheels: [-1.33, 1.36], tumble: 0.42, rails: true,
    prof: [[-2.22, 0.28], [-2.29, 0.38], [-2.3, 0.56], [-2.27, 0.77], [-2.2, 0.97], [-2.06, 1.2], [-1.92, 1.38], [-1.76, 1.45], [-1.0, 1.488], [-0.3, 1.49], [0.08, 1.46], [0.4, 1.375], [0.78, 1.16], [1.1, 0.985], [1.25, 0.94], [1.7, 0.885], [2.04, 0.79], [2.21, 0.68], [2.285, 0.53], [2.295, 0.39], [2.25, 0.27]],
    plan: [[-2.3, 0.6], [-2.22, 0.77], [-2.0, 0.85], [-1.3, 0.892], [0, 0.898], [1.1, 0.892], [1.7, 0.865], [2.02, 0.79], [2.2, 0.66], [2.29, 0.46]], belt: [[-2.3, 0.97], [-1.4, 0.965], [0, 0.925], [1.1, 0.88], [1.8, 0.82], [2.28, 0.66]],
    glass: { rear: -1.92, lean: 0.3, b: -0.14, c: -1.02, front: 1.02 }, doors: [1.04, -0.14, -1.02], cab: { front: 1.05, rear: -2.02, seats: [-0.02, -1.02, 1.15] },
    head: [[0.40, 0.66], [0.46, 0.72], [0.74, 0.77], [0.82, 0.735], [0.78, 0.665], [0.6, 0.635]], tail: [[0.44, 0.92], [0.84, 0.975], [0.86, 0.80], [0.70, 0.765], [0.46, 0.81]], grille: [[0.5, 0.43], [0.62, 0.27]], slot: [0.695, 0.545, 0.38], back: [1.03, 1.4], hatch: true },
  sedan: { L: 4.68, W: 1.83, H: 1.47, yb: 0.17, r: 0.33, arch: 0.385, wheels: [-1.37, 1.42], tumble: 0.44,
    prof: [[-2.24, 0.28], [-2.31, 0.4], [-2.32, 0.6], [-2.3, 0.8], [-2.25, 0.96], [-2.16, 1.015], [-1.9, 1.03], [-1.68, 1.05], [-1.36, 1.195], [-1.0, 1.345], [-0.62, 1.425], [-0.12, 1.443], [0.2, 1.41], [0.5, 1.315], [0.86, 1.115], [1.15, 0.965], [1.3, 0.925], [1.76, 0.87], [2.08, 0.775], [2.24, 0.665], [2.315, 0.52], [2.32, 0.38], [2.27, 0.26]],
    plan: [[-2.32, 0.58], [-2.24, 0.77], [-2.0, 0.855], [-1.35, 0.908], [0, 0.912], [1.15, 0.905], [1.76, 0.875], [2.06, 0.80], [2.23, 0.67], [2.32, 0.45]], belt: [[-2.3, 0.965], [-1.5, 0.965], [0, 0.915], [1.15, 0.865], [1.8, 0.81], [2.3, 0.64]],
    glass: { rear: -1.5, lean: -0.55, b: -0.12, c: -0.98, front: 1.08 }, doors: [1.08, -0.12, -1.0], cab: { front: 1.1, rear: -1.55, seats: [0, -0.96, 1.12] },
    head: [[0.43, 0.65], [0.50, 0.70], [0.78, 0.76], [0.84, 0.73], [0.80, 0.665], [0.62, 0.635]], tail: [[0.30, 0.86], [0.84, 0.955], [0.88, 0.84], [0.72, 0.775], [0.32, 0.80]], grille: [[0.52, 0.41], [0.66, 0.25]], slot: [0.68, 0.49, 0.36], back: [1.09, 1.385] },
  suv: { L: 4.46, W: 1.86, H: 1.69, yb: 0.27, r: 0.355, arch: 0.42, wheels: [-1.33, 1.36], tumble: 0.34, clad: true, rails: true,
    prof: [[-2.13, 0.36], [-2.2, 0.47], [-2.215, 0.66], [-2.18, 0.88], [-2.12, 1.07], [-1.98, 1.31], [-1.83, 1.52], [-1.62, 1.605], [-1.0, 1.65], [-0.3, 1.655], [0.1, 1.62], [0.42, 1.525], [0.78, 1.315], [1.06, 1.14], [1.2, 1.085], [1.6, 1.045], [1.95, 0.965], [2.11, 0.85], [2.195, 0.67], [2.215, 0.5], [2.16, 0.34]],
    plan: [[-2.21, 0.64], [-2.13, 0.81], [-1.9, 0.885], [-1.3, 0.925], [0, 0.925], [1.0, 0.92], [1.6, 0.905], [1.94, 0.84], [2.11, 0.72], [2.21, 0.52]], belt: [[-2.2, 1.07], [-1.2, 1.075], [0, 1.03], [1, 0.995], [1.6, 0.95], [2.05, 0.82], [2.2, 0.75]],
    glass: { rear: -1.72, lean: 0.4, b: -0.12, c: -0.98, front: 0.98 }, doors: [1.0, -0.12, -1.0], cab: { front: 1.0, rear: -1.95, seats: [-0.02, -0.98, 1.32] },
    head: [[0.46, 0.80], [0.52, 0.86], [0.82, 0.92], [0.88, 0.88], [0.84, 0.81], [0.66, 0.785]], tail: [[0.46, 1.02], [0.87, 1.075], [0.90, 0.90], [0.74, 0.86], [0.48, 0.92]], grille: [[0.56, 0.47], [0.62, 0.34]], slot: [0.835, 0.60, 0.42], back: [1.14, 1.55], hatch: true },
  van: { L: 5.42, W: 2.02, H: 2.34, yb: 0.25, r: 0.345, arch: 0.405, wheels: [-1.66, 1.78], tumble: 0.085, edge: 0.11, ledge: 0.012, bowF: 0.16, bowR: 0.03, van: true,
    prof: [[-2.66, 0.38], [-2.7, 0.5], [-2.705, 1.2], [-2.69, 1.95], [-2.65, 2.2], [-2.52, 2.285], [-2.2, 2.305], [0, 2.315], [0.86, 2.27], [1.16, 2.16], [1.5, 1.87], [1.86, 1.5], [2.1, 1.265], [2.24, 1.18], [2.46, 1.1], [2.61, 0.95], [2.69, 0.7], [2.705, 0.5], [2.65, 0.33]],
    plan: [[-2.7, 0.92], [-2.62, 0.975], [-2.3, 1.0], [0, 1.005], [1.6, 0.995], [2.1, 0.95], [2.42, 0.85], [2.6, 0.7], [2.7, 0.48]], belt: [[-2.7, 1.22], [0.6, 1.2], [1.5, 1.13], [2.1, 1.04], [2.45, 0.93], [2.7, 0.8]],
    glass: { rear: 0.82, lean: 0, b: 0.82, c: 0.82, front: 1.98 }, doors: [2.02, 0.78, -0.55], cab: { front: 2.05, rear: 0.45, seats: [0.9, -8, 1.55] },
    head: [[0.56, 0.80], [0.62, 0.93], [0.82, 1.06], [0.90, 1.02], [0.86, 0.84], [0.74, 0.76]], tail: [[0.84, 1.5], [0.935, 1.5], [0.935, 0.98], [0.84, 0.98]], grille: [[0.58, 0.5], [0.66, 0.36]], slot: [0.80, 0.55, 0.52], back: [1.35, 1.95] },
};
TYPES.taxi = { ...TYPES.sedan, taxi: true };
export const CAR_TYPES = ['hatch', 'kombi', 'sedan', 'suv', 'van', 'taxi'];
// Zatokowe barwy polskich ulic: biel, szarości i czerń, trochę granatu i czerwieni.
export const PAINTS = [['#e9eaea', 21], ['#17181a', 18], ['#5a5e62', 17], ['#a7abae', 15], ['#33373b', 8], ['#1f3354', 7], ['#7d1218', 5], ['#3d6690', 3], ['#8a8577', 3], ['#3c4a3d', 2], ['#9c3a1a', 1]].flatMap(([c, n]) => Array(n).fill(new THREE.Color(c)));

// ---------- rysunek nadwozia ----------
function paintSkin(S, sh) {
  const k = new Skin({ L: S.L, W: S.W, H: S.H }), G = S.glass, ends = { F: 1, R: -1 }, hood = sh.slopeX(1, sh.beltAt(G.front) + 0.06);
  // Wielokąt zadany w rzucie przodu lub tyłu (z, y) trafia też na bok i górę, więc światła zawijają się na narożnik.
  const wrap = (end, pts, mat, col, o = {}, both = true) => { const fine = pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]; return o.open && i === pts.length - 1 ? [p] : [0, 1, 2, 3].map((t) => [p[0] + ((q[0] - p[0]) * t) / 4, p[1] + ((q[1] - p[1]) * t) / 4]); });
    for (const s of both ? [1, -1] : [1]) { const P = fine.map(([z, y]) => [sh.endX(ends[end], z, y), y, z * s]), high = Math.min(...pts.map((p) => p[1])) > (end === 'F' ? S.head[4][1] - 0.06 : S.tail[3][1] - 0.02); for (const v of [end, ...(high && !o.flat ? ['T'] : []), ...(s > 0 ? ['S'] : [])]) k.poly(v, P, mat, col, v === end ? o : { ...o, round: 0 }); } };
  const mirror = (p) => [...p, ...[...p].reverse().map(([z, y]) => [-z, y])], flat = (v, pts, mat, col, o) => k.poly(v, pts.map(([z, y]) => [0, y, z]), mat, col, o), side = (pts, mat, col, o) => k.poly('S', pts.map(([x, y]) => [x, y, 0]), mat, col, o);
  // Cieniowanie: dół boku i zderzaki ciemniejsze.
  for (const v of ['S', 'F', 'R']) k.run(v, 'paint', (g, m) => { if (m) return; const [, y0] = k.px(v, [0, S.yb + 0.45, 0]), [, y1] = k.px(v, [0, S.yb, 0]), q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(20,16,12,.38)'); g.fillStyle = q; g.fillRect(0, y0, k.w, y1 - y0 + 99); });

  // ----- szyby boczne -----
  const shift = (x, y) => { const H = [...sh.line].reduce((a, p) => (Math.abs(p[0] - x) < 0.04 ? Math.max(a, p[1]) : a), 0), s = sh.sec(x, H || S.H); return sh.bow(x, s.z0 + (s.z1 - s.z0) * Math.min(1, Math.max(0, (y - s.ys) / Math.max(0.05, s.g)))); };
  const L = sh.line, topAt = (d) => L.map((p, i) => { const a = L[Math.max(0, i - 8)], b = L[Math.min(L.length - 1, i + 8)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d]; }).filter(([x, y], i) => L[i][1] > 1 && y > sh.beltAt(x) + 0.02 && x < G.front);
  const outline = (d, base, rear) => { const cut = (y) => G.rear + rear + G.lean * Math.max(0, y - sh.beltAt(G.rear)), t = topAt(d).filter(([x, y]) => x > cut(y)), b = []; for (let x = Math.min(G.front - 0.0, t.at(-1)[0] + 0.06); x > cut(1); x -= 0.08) b.push([x, sh.beltAt(x) + base]); b.push([cut(sh.beltAt(G.rear)), sh.beltAt(G.rear) + base]); return [...t, ...b].map(([x, y]) => [shift(x, y), y]); };
  const seal = outline(S.van ? 0.105 : 0.066, 0.008, -0.03), pane = outline(S.van ? 0.125 : 0.088, 0.03, 0);
  side(seal, 'dark', INK, { round: 0.05 }); side(pane, 'glass', '#101316', { round: 0.045 });
  if (!S.van) side(seal.filter((p, i) => i >= topAt(0.066).length * 0 && p[1] < sh.beltAt(p[0]) + 0.03), 'dark', S.rails || S.taxi ? '#b9bcbf' : '#202224', { open: true, line: 0.011 }); // listwa pod szybami
  const post = (x, w, t = 0.03) => side([[x - w, sh.beltAt(x)], [x + w, sh.beltAt(x)], [x + w - t, S.H - 0.09], [x - w - t, S.H - 0.09]], 'dark', INK);
  if (!S.van) { post(G.b, 0.05); if (S.hatch && G.rear < G.c - 0.45) post(G.c - 0.06, 0.035); side([[G.front - 0.2, sh.beltAt(0.8) + 0.02], [G.front - 0.23, S.H]], 'dark', INK, { open: true, line: 0.016 }); }

  // ----- drzwi, klamki, listwy -----
  const [dA, dB, dC] = S.doors, bt = (x) => sh.beltAt(x) - 0.002, sill = S.yb + 0.13, arcR = S.arch + 0.07, rear = S.wheels[0];
  k.gap('S', [[dA + 0.03, bt(dA) + (S.van ? 0 : 0.01)], [dA + 0.045, 0.75], [dA + 0.02, 0.5], [dA - 0.05, sill + 0.03], [dA - 0.1, sill], [dB + 0.06, sill], [dB, sill + 0.05], [dB, S.van ? S.H - 0.2 : bt(dB)]].map(([x, y]) => [x, y, 0]));
  if (S.van) { // drzwi przesuwne z szyną, ściana ładunkowa z przetłoczeniem
    k.gap('S', [[dB, S.H - 0.2], [dC, S.H - 0.2], [dC, sill], [dB, sill]].map(([x, y]) => [x, y, 0])); side([[dC, 1.18], [-2.3, 1.18]], 'dark', INK, { open: true, line: 0.03 });
    for (const [a, b] of [[dB - 0.12, dC + 0.12], [dC - 0.14, -2.5]]) for (const y of [1.36, 2.0]) side([[a, y], [b, y]], 'paint', 'rgba(0,0,0,.16)', { open: true, line: 0.02 }); side([[dC - 0.14, 1.36], [dC - 0.14, 2.0]], 'paint', 'rgba(0,0,0,.14)', { open: true, line: 0.02 });
  } else { const arc = []; for (let a = 0.18; a < 1.25; a += 0.15) arc.push([rear + Math.cos(a) * arcR, S.r + Math.sin(a) * arcR]); k.gap('S', [[dB, sill + 0.05], [dB - 0.05, sill], [rear + arcR + 0.02, sill], ...arc, [dC + 0.02, 0.86], [dC - 0.01, bt(dC)]].map(([x, y]) => [x, y, 0])); }
  k.gap('S', [[S.wheels[1] + S.arch * 0.8, S.r + S.arch * 0.72], [S.wheels[1] + 0.5, S.clad ? 0.72 : 0.62], [S.L / 2 - 0.25, S.head[0][1] - 0.02]].map(([x, y]) => [x, y, 0])); // błotnik i zderzak
  k.gap('S', [[rear - S.arch * 0.75, S.r + S.arch * 0.76], [rear - 0.52, 0.68], [-S.L / 2 + 0.05, 0.7]].map(([x, y]) => [x, y, 0]));
  side([[-S.L / 2, S.yb - 0.1], [S.L / 2, S.yb - 0.1], [S.L / 2, S.yb + 0.055], [-S.L / 2, S.yb + 0.055]], 'dark', '#101112');
  { const y = S.yb + (S.van ? 0.26 : 0.16), a = rear - S.arch, b = S.wheels[1] + S.arch; side([[-S.L / 2, y], [a, S.yb + 0.09], [a, S.yb - 0.1], [-S.L / 2, S.yb - 0.1]], 'dark', '#121314'); side([[S.L / 2, S.yb + 0.09], [b, S.yb + 0.07], [b, S.yb - 0.1], [S.L / 2, S.yb - 0.1]], 'dark', '#121314'); }
  if (S.clad) for (const x of S.wheels) k.run('S', 'dark', (g, m) => { const [a, b] = k.px('S', [x, S.r, 0]); g.fillStyle = m ?? '#17181a'; g.beginPath(); g.ellipse(a, b, (S.arch + 0.055) * k.v.S[2] / S.L, (S.arch + 0.055) * k.scale('S'), 0, 0, 7); g.fill(); });
  if (S.clad) side([[rear, S.yb], [S.wheels[1], S.yb], [S.wheels[1], S.yb + 0.15], [rear, S.yb + 0.15]], 'dark', '#17181a');
  for (const x of [dB + 0.17, ...(S.van ? [dB - 0.16] : [dC + 0.2])]) { const y = (S.van ? 1.02 : sh.beltAt(x) - 0.105); side([[x - 0.12, y - 0.028], [x + 0.12, y - 0.028], [x + 0.12, y + 0.022], [x - 0.12, y + 0.022]], 'paint', 'rgba(0,0,0,.42)', { round: 0.024 }); side([[x - 0.115, y - 0.002], [x + 0.115, y - 0.002], [x + 0.115, y + 0.024], [x - 0.115, y + 0.024]], 'paint', '#fff', { round: 0.012 }); side([[x - 0.11, y - 0.006], [x + 0.11, y - 0.006]], 'dark', '#1a1b1c', { open: true, line: 0.006 }); }
  side([[dA + 0.1, S.clad ? 0.8 : 0.68], [dA + 0.17, S.clad ? 0.81 : 0.69]], 'light', '#c26a10', { open: true, line: 0.018 }); // kierunkowskaz
  for (const x of S.wheels) k.run('S', 'dark', (g, m) => { const [a, b] = k.px('S', [x, S.r, 0]); g.fillStyle = m ?? '#040404'; g.beginPath(); g.ellipse(a, b, S.arch * k.v.S[2] / S.L, S.arch * k.scale('S'), 0, 0, 7); g.fill(); }); // nadkole dla dalekiego modelu

  // ----- szyba przednia, dach, maska (rzut z góry) -----
  const band = (dir, y0, y1, inset, n = 10) => { const row = (y) => { const x = sh.slopeX(dir, y), s = sh.sec(x, y), w = (s.g > 0.12 ? s.z1 : s.w * 0.86) - inset; return [...Array(n + 1).keys()].map((i) => { const z = w * (1 - (2 * i) / n); return [sh.bow(x, z), y, z]; }); }, out = [], a = row(y0), b = row(y1); out.push(...a); for (let t = 1; t < 8; t++) out.push(row(y0 + ((y1 - y0) * t) / 8).at(-1)); out.push(...b.reverse()); for (let t = 7; t > 0; t--) out.push(row(y0 + ((y1 - y0) * t) / 8)[0]); return out; };
  const cowl = sh.beltAt(G.front) + 0.075, roof = S.H - (S.van ? 0.17 : 0.125);
  const wind = (o, mat, col, r) => { const p = band(1, cowl - o, roof + o * 0.7, 0.035 - o); k.poly('T', p, mat, col, { round: r }); k.poly('F', p, mat, col); };
  wind(0.022, 'dark', INK, 0); wind(0, 'glass', '#101316', 0.03);
  for (const [z0, z1] of [[0.55, -0.02], [-0.05, -0.62]]) k.poly('T', [z0, (z0 + z1) / 2, z1].map((z, i) => [sh.bow(sh.slopeX(1, cowl + 0.015 + i * 0.012), z), 1, z]), 'dark', '#060606', { open: true, line: 0.02 }); // wycieraczki
  const hoodEdge = (x) => sh.planAt(x) * 0.87, xs = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => hood + 0.02 + (sh.slopeX(1, S.head[1][1] + 0.045) - hood - 0.02) * t);
  for (const s of [1, -1]) { k.gap('T', xs.map((x) => [sh.bow(x, hoodEdge(x)), 0, s * hoodEdge(x)])); if (!S.van) k.poly('T', xs.map((x, i) => [x - 0.04, 0, s * (0.5 - i * 0.022)]), 'paint', 'rgba(0,0,0,.13)', { open: true, line: 0.03 }); }
  { const x = xs.at(-1), P = [1, 0.7, 0.35, 0, -0.35, -0.7, -1].map((t) => [sh.bow(x, hoodEdge(x) * t), S.head[1][1] + 0.045 - 0.03 * t * t, hoodEdge(x) * t]); k.gap('T', P); k.gap('F', P); }
  if (S.rails || S.van) for (const z of [0.28, -0.28]) k.poly('T', [[-S.L * 0.35, 0, z], [0, 0, z]], 'paint', 'rgba(0,0,0,.10)', { open: true, line: 0.025 });
  if (S.id === 'kombi') { const x0 = -0.95, x1 = 0.05, P = [[x0, 0, 0.42], [x1, 0, 0.45], [x1, 0, -0.45], [x0, 0, -0.42]]; k.poly('T', P, 'glass', '#0c0e10', { round: 0.05 }); } // szklany dach

  // ----- przód -----
  const [gTop, gLow] = S.grille, [sy1, sy0, sw] = S.slot;
  wrap('F', mirror([[sw, sy1], [sw * 0.92, sy0]]).map(([z, y]) => [z, y]), 'dark', '#0b0c0d', { round: 0.03 }, false);
  for (let y = sy0 + 0.022; y < sy1 - 0.01; y += 0.026) flat('F', [[sw * 0.93, y], [-sw * 0.93, y]], 'dark', '#2b2d30', { open: true, line: 0.007 });
  flat('F', mirror([[sw - 0.01, sy1 - 0.004], [sw * 0.92 - 0.01, sy0 + 0.004]]), 'dark', '#8f9397', { line: 0.008, round: 0.03 });
  wrap('F', mirror([[gTop[0], gTop[1]], [gTop[0] + 0.05, (gTop[1] + gLow[1]) / 2], [gLow[0], gLow[1]]]), 'dark', '#0c0d0e', { round: 0.03 }, false);
  for (let y = gLow[1] + 0.03; y < gTop[1] - 0.02; y += 0.03) flat('F', [[gTop[0] - 0.02, y], [0.02 - gTop[0], y]], 'dark', '#26282b', { open: true, line: 0.006 });
  wrap('F', [[0.62, gTop[1] + 0.03], [0.76, gTop[1] + 0.01], [0.74, gLow[1] + 0.07], [0.66, gLow[1] + 0.05]], 'dark', '#0e0f10', { round: 0.03 });
  wrap('F', [[0.655, gTop[1] - 0.035], [0.72, gTop[1] - 0.04]], 'light', '#cfd3d6', { open: true, line: 0.03 });
  wrap('F', mirror([[S.W / 2, S.yb + 0.07], [S.W / 2, S.yb - 0.1]]), 'dark', '#101112', {}, false);
  const c = (P) => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), shrink = (P, t) => { const m = c(P); return P.map((p) => [m[0] + (p[0] - m[0]) * t, m[1] + (p[1] - m[1]) * t]); };
  wrap('F', S.head, 'glass', '#1a1d20', { round: 0.02 }); wrap('F', shrink(S.head, 0.9), 'dark', '#7e858b', { round: 0.02 }); wrap('F', shrink(S.head, 0.78), 'dark', '#33383d', { round: 0.02 });
  { const m = c(S.head), h = Math.min(0.045, (S.head[2][1] - S.head[4][1]) * 0.36); for (const s of [1, -1]) for (const [dz, r] of [[-0.05, h], [0.09, h * 0.92]]) for (const [q, mat, col] of [[1, 'dark', '#0c0d0e'], [0.86, 'dark', '#b9c0c6'], [0.66, 'light', '#f4f6f4']]) k.run('F', mat, (g, mk) => { const [a, b] = k.px('F', [0, m[1] + dz * 0.12, s * (m[0] + dz)]); g.fillStyle = mk ?? col; g.beginPath(); g.ellipse(a, b, r * q * k.v.F[2] / S.W, r * q * k.scale('F'), 0, 0, 7); g.fill(); }); }
  wrap('F', S.head.slice(1, 4).map(([z, y]) => [z, y - 0.013]), 'light', '#eef2f4', { open: true, line: 0.014, flat: true }); // światła dzienne

  // ----- tył -----
  if (!S.van) {
    const back = (o, mat, col) => { const p = band(-1, S.back[0] - o, S.back[1] + o * 0.6, 0.06 - o); k.poly('T', p, mat, col); k.poly('R', p, mat, col, { round: 0.03 }); };
    back(0.022, 'dark', INK); back(0, 'glass', '#0e1113');
    for (let y = S.back[0] + 0.05; y < S.back[1] - 0.03; y += 0.045) flat('R', [[0.5, y], [-0.5, y]], 'glass', '#1d2124', { open: true, line: 0.003, alpha: 0.6 });
    if (S.hatch) { flat('R', [[0.03, S.back[0] + 0.02], [-0.3, S.back[0] + 0.045]], 'dark', INK, { open: true, line: 0.018 }); flat('R', [[0.2, S.back[1] + 0.035], [-0.2, S.back[1] + 0.035]], 'light', '#5a0705', { open: true, line: 0.012 }); }
    const z = S.tail[0][0] - 0.02, y0 = S.hatch ? 0.60 + (S.clad ? 0.14 : 0) : 0.70; for (const s of [1, -1]) flat('R', [[S.hatch ? 0.66 : 0.76, S.hatch ? S.back[1] - 0.05 : 0.985], [S.hatch ? 0.72 : 0.8, S.tail[1][1] + 0.012], [z + 0.24, S.tail[3][1]], [z + 0.2, y0 + 0.03], [z + 0.14, y0]].map(([a, b]) => [a * s, b]), 'dark', INK, { open: true, line: 0.007 });
    flat('R', [[z + 0.14, y0], [-z - 0.14, y0]], 'dark', INK, { open: true, line: 0.007 });
  } else { k.gap('R', [[0, S.yb + 0.25, 0], [0, S.H - 0.12, 0]].map(([a, b]) => [0, b, 0])); for (const s of [1, -1]) { flat('R', [[s * 0.1, 1.42], [s * 0.76, 1.42], [s * 0.73, 2.02], [s * 0.1, 2.02]], 'dark', INK, { round: 0.05 }); flat('R', [[s * 0.13, 1.45], [s * 0.73, 1.45], [s * 0.70, 1.99], [s * 0.13, 1.99]], 'dark', '#15181b', { round: 0.04 }); flat('R', [[s * 0.8, 0.6], [s * 0.8, 2.15], [s * 0.02, 2.2]], 'dark', INK, { open: true, line: 0.008 }); } flat('R', [[0.05, 1.12], [0.2, 1.12]], 'dark', INK, { open: true, line: 0.04 }); }
  // Furgon ma pionowe lampy na płaskim narożniku, więc bok rysujemy wprost; w pozostałych lampa zawija się na błotnik.
  for (const [t, mat, col] of [[1, S.van ? 'dark' : 'light', S.van ? '#2a0504' : '#5a0806'], [S.van ? 0.86 : 0.93, 'light', '#7c0a08'], [0.52, 'light', '#b3120d']]) { if (!S.van) { wrap('R', shrink(S.tail, t), mat, col, { round: 0.02 }); continue; } const P = shrink([[0.83, 1.5], [1.0, 1.5], [1.0, 0.98], [0.83, 0.98]], t); for (const q of [1, -1]) flat('R', P.map(([z, y]) => [z * q, y]), mat, col, { round: 0.02 }); const x = -S.L / 2; side(shrink([[x - 0.1, 1.5], [x + 0.13, 1.5], [x + 0.13, 0.98], [x - 0.1, 0.98]], t), mat, col, { round: 0.02 }); }
  if (!S.van) wrap('R', [[S.tail[4][0] + 0.07, S.tail[4][1] + 0.03], [S.tail[3][0] + 0.02, S.tail[3][1] + 0.03]], 'dark', '#c9b7b0', { open: true, line: 0.026 });
  const low = S.yb + (S.van ? 0.3 : 0.17); wrap('R', mirror([[S.W / 2, low], [S.W / 2, S.yb - 0.1]]), 'dark', '#121314', { round: 0.03 }, false);
  wrap('R', [[0.60, low + 0.045], [0.76, low + 0.05]], 'light', '#6d0a08', { open: true, line: 0.022 });
  if (S.taxi) { for (const [y, col] of [[0.74, '#e8b70c'], [0.705, '#c8161c']]) side([[dB + 0.1, y], [dA - 0.06, y]], 'dark', col, { open: true, line: 0.034 }); side([[dB - 0.15, 0.72], [dC + 0.18, 0.72]], 'dark', '#e8b70c', { open: true, line: 0.05 }); }
  return { ...k.textures(), rects: k.rects(), L: S.L, W: S.W, H: S.H };
}

// ---------- koła i drobiazgi ----------
const lathe = (p, n, x, y, z, s, kind, col, hub) => { const g = new THREE.LatheGeometry(p.map(([r, w]) => new THREE.Vector2(r, w)), n).rotateX(Math.PI / 2); if (s < 0) g.rotateY(Math.PI); return part(g.translate(x, y, z), kind, col, hub); };
function wheel(x, r, z, s, front, spokes, near) { // z: zewnętrzna płaszczyzna opony
  const hub = [x, r, z - s * 0.1, front ? 2 : 1], R = r * 0.70, n = near ? 30 : 12;
  const tire = lathe(near ? [[R * 0.98, -0.2], [r * 0.93, -0.205], [r, -0.175], [r, -0.03], [r * 0.985, -0.012], [r * 0.93, 0], [R * 1.05, -0.004], [R, -0.012]] : [[r, -0.2], [r, -0.01], [R, 0]], n, x, r, z, s, MATTE, [0.022, 0.022, 0.023], hub);
  if (!near) return [tire, lathe([[R, -0.002], [0, 0.004]], 12, x, r, z, s, GLOSS, [0.26, 0.265, 0.275], hub)];
  const out = [tire, lathe([[R, -0.012], [R * 0.95, -0.03], [R * 0.93, -0.16], [0, -0.165]], n, x, r, z, s, GLOSS, [0.09, 0.09, 0.095], hub), lathe([[r * 0.46, -0.10], [r * 0.46, -0.085], [0, -0.085]], 20, x, r, z, s, MATTE, [0.2, 0.19, 0.18], hub), lathe([[R * 0.99, -0.02], [R * 0.97, -0.006], [R * 0.9, -0.03]], n, x, r, z, s, GLOSS, ALLOY, hub), lathe([[r * 0.2, -0.05], [r * 0.18, -0.02], [r * 0.12, -0.016], [0, -0.016]], 14, x, r, z, s, GLOSS, ALLOY, hub)];
  for (let i = 0; i < spokes; i++) for (const t of spokes < 7 ? [-0.13, 0.13] : [0]) { const a = (i / spokes) * Math.PI * 2, g = new THREE.BufferGeometry(), w0 = 0.026, w1 = spokes < 7 ? 0.017 : 0.02, r0 = r * 0.13, r1 = R * 0.96, P = (rr, w, d, tt) => { const b = a + tt; return [x + Math.cos(b) * rr - Math.sin(b) * w, r + Math.sin(b) * rr + Math.cos(b) * w, z + s * d]; };
    const p = [P(r0, w0, -0.05, t * 0.4), P(r0, 0, -0.018, t * 0.4), P(r0, -w0, -0.05, t * 0.4), P(r1, w1, -0.045, t), P(r1, 0, -0.016, t), P(r1, -w1, -0.045, t)], q = s > 0 ? [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4] : [0, 4, 1, 0, 3, 4, 1, 5, 2, 1, 4, 5];
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((j) => p[j]), 3)); g.computeVertexNormals(); out.push(part(g, GLOSS, ALLOY, hub)); }
  return out;
}
// Nic nie schodzi pod jezdnię, bo ziemia nie zasłania.
function floor(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0.01, p.getY(i))); return g; }
function plate(x, y, dir) { const g = new THREE.PlaneGeometry(0.52, 0.114).rotateY((dir * Math.PI) / 2).translate(x, y, 0); return part(g, PLATE); }

export function buildCar(id) {
  const S = { id, ...TYPES[id] }, sh = new Shell(S), skin = paintSkin(S, sh), hub = (x) => sh.zAt(x, S.r + S.arch * 0.9);
  const wheels = (near) => S.wheels.flatMap((x, i) => [1, -1].flatMap((s) => wheel(x, S.r, s * (hub(x) - (near ? 0.022 : 0.0)), s, i === 1, { hatch: 5, kombi: 5, sedan: 10, suv: 5, van: 9, taxi: 9 }[id], near)));
  const under = (z = 0.82) => block(S.L - 0.5, 0.1, S.W * z, 0, S.yb + 0.03, 0, MATTE, BLACK), taxi = S.taxi ? [block(0.13, 0.1, 0.4, -0.15, S.H + 0.035, 0, MATTE, [0.03, 0.03, 0.03]), block(0.14, 0.075, 0.36, -0.15, S.H + 0.045, 0, MAT.HEAD, [0.95, 0.72, 0.12])] : [];
  const extra = [], mx = S.glass.front - (S.van ? 0.12 : 0.2), my = sh.beltAt(mx) + (S.van ? 0.2 : 0.085), mz = sh.zAt(mx, my);
  for (const s of [1, -1]) {
    if (S.van) extra.push(blob(0.07, 0.19, 0.1, mx, my + 0.05, s * (mz + 0.17), GLOSS, BLACK, 14), block(0.05, 0.05, 0.2, mx, my - 0.06, s * (mz + 0.06), MATTE, BLACK));
    else extra.push(blob(0.085, 0.066, 0.115, mx, my + 0.03, s * (mz + 0.14), PAINT, undefined, 16), blob(0.08, 0.05, 0.11, mx, my + 0.005, s * (mz + 0.139), GLOSS, BLACK, 12), block(0.07, 0.03, 0.13, mx + 0.01, my - 0.035, s * (mz + 0.04), MATTE, BLACK));
    extra.push(part(new THREE.CircleGeometry(1, 16).scale(s * 0.088, 0.05, 1).rotateY(-Math.PI / 2).translate(mx - (S.van ? 0.072 : 0.078), my + (S.van ? 0.05 : 0.026), s * (mz + (S.van ? 0.17 : 0.14))), GLOSS, [0.3, 0.32, 0.34]));
    if (S.rails) { const at = (x, up) => { const H = sh.line.reduce((a, p) => (Math.abs(p[0] - x) < 0.02 ? Math.max(a, p[1]) : a), 0), q = sh.point(sh.sec(x, H), 2.24); return [q[0], q[1] + up, s * q[2]]; }, a = -S.L * 0.37, b = 0.02, xs = [0, 0.06, 0.3, 0.6, 0.94, 1].map((t) => a + (b - a) * t), p = xs.map((x, i) => at(x, i === 0 || i === 5 ? -0.005 : 0.04)); for (let i = 0; i < 5; i++) extra.push(pipe(p[i], p[i + 1], 0.013, GLOSS, id === 'kombi' ? ALLOY : BLACK)); }
    for (const x of S.wheels) { // nadkole: ciemny tunel i wywinięta krawędź błotnika
      const n = 22, a0 = -0.28, a1 = Math.PI + 0.28, z = hub(x), pos = [], ix = [], lip = [], li = [];
      for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, cx = x + Math.cos(a) * S.arch, cy = Math.max(S.yb - 0.02, S.r + Math.sin(a) * S.arch), zz = sh.zAt(cx, Math.max(S.yb + 0.01, cy)); pos.push(cx, cy, s * (zz - 0.004), cx, cy, s * (z - 0.42)); const o = (d, q) => lip.push(x + Math.cos(a) * (S.arch + d), Math.max(S.yb, S.r + Math.sin(a) * (S.arch + d)), s * (zz + q)); o(0.022, 0.002); o(0.004, 0.007); o(-0.008, -0.03); if (i) { const p = (i - 1) * 2; ix.push(...(s > 0 ? [p, p + 1, p + 3, p, p + 3, p + 2] : [p, p + 3, p + 1, p, p + 2, p + 3])); const l = (i - 1) * 3; for (const e of [0, 1]) li.push(...(s > 0 ? [l + e, l + e + 3, l + e + 4, l + e, l + e + 4, l + e + 1].reverse() : [l + e, l + e + 3, l + e + 4, l + e, l + e + 4, l + e + 1])); } }
      const mk = (p, q, kind, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); return part(g, kind, col); };
      extra.push(mk(pos, ix, MATTE, [0.006, 0.006, 0.006]), mk(pos, [...ix].reverse(), MATTE, [0.006, 0.006, 0.006]), mk(lip, li, S.clad ? GLOSS : PAINT, S.clad ? BLACK : undefined), part(floor(new THREE.CircleGeometry(S.arch, 20).rotateY(s > 0 ? 0 : Math.PI).translate(x, S.r, s * (z - 0.3))), MATTE, [0.004, 0.004, 0.004]));
    }
  }
  const pf = S.van ? 0.62 : (S.slot[1] + S.grille[0][1]) / 2 + 0.01, pr = S.van ? 0.78 : S.hatch ? (S.clad ? 0.80 : 0.70) : 0.55;
  extra.push(plate(sh.endX(1, 0, pf) + 0.012, pf, 1), block(0.02, 0.13, 0.54, sh.endX(1, 0, pf) + 0.0, pf, 0, MATTE, BLACK), plate(sh.endX(-1, 0, pr) - 0.012, pr, -1), block(0.02, 0.13, 0.54, sh.endX(-1, 0, pr) - 0.0, pr, 0, MATTE, BLACK));
  if (!S.van) { const x = S.van || S.hatch ? -S.L * 0.33 : -0.85, y = sh.line.reduce((a, p) => (Math.abs(p[0] - x) < 0.02 ? Math.max(a, p[1]) : a), 0); extra.push(blob(0.09, 0.045, 0.016, x, y + 0.004, 0, PAINT)); }
  const near = merge([sh.mesh(66, 11, 6, 8, BODY), ...wheels(true), ...extra, under(0.5), ...taxi]);
  const mid = merge([sh.mesh(26, 5, 3, 4, FAR), ...wheels(false), under(), ...taxi, plate(sh.endX(1, 0, pf) + 0.02, pf, 1), plate(sh.endX(-1, 0, pr) - 0.02, pr, -1), ...[1, -1].map((s) => block(0.1, 0.12, 0.2, mx, my + 0.02, s * (mz + 0.13), S.van ? MATTE : PAINT, S.van ? BLACK : undefined))]);
  const far = merge([sh.mesh(12, 2, 2, 2, FAR), ...S.wheels.map((x) => block(S.r * 1.7, S.r * 1.5, S.W * 0.97, x, S.r * 0.78, 0, MATTE, BLACK))]);
  return { S, lods: [near, mid, far], material: vehicleMaterial({ skin, arch: [...S.wheels, S.r, S.arch], cab: { belt: sh.beltAt(-0.3) + 0.02, roof: S.H - 0.05, z: S.W / 2 - 0.12, pillar: S.glass.b, ...S.cab } }) };
}
const cache = {};
export const carModel = (id) => (cache[id] ??= buildCar(id));

// Stado aut z trzema poziomami szczegółów. Jedna siatka na typ i poziom, przydział po odległości od gracza.
const NEAR = 26, MID = 85, GONE = 650;
export class CarFleet {
  // `crew` (Crew) dostają auta w ruchu: z bliska widać w nich prawdziwe postacie za szybami.
  constructor(parent, crew = null) { this.group = parent; this.crew = crew; this.sets = {}; this.cars = []; this.at = [1e9, 0, 0]; this.under = contactPool(500); parent.add(this.under); }
  add(cars) { for (const c of cars) this.cars.push(c); this.dirty = true; }
  // Tworzy pule dla brakujących typów, najwyżej jedną na wywołanie, żeby nie było przestoju.
  prepare() {
    const need = {}; for (const c of this.cars) need[c.type] = (need[c.type] || 0) + 1; let built = false;
    for (const id in need) { const s = this.sets[id]; if (s && s.n >= need[id]) continue; if (!cache[id]) { if (built) continue; built = true; } if (s) for (const m of s.m) { this.group.remove(m); m.dispose(); }
      const M = carModel(id), n = Math.ceil(need[id] * 1.3) + 4; this.sets[id] = { n, m: M.lods.map((g, k) => pool(g, this.crew && !k ? M.material.near : M.material, n, { colors: true })) }; this.sets[id].m.forEach((m) => { m.matrixAutoUpdate = false; this.group.add(m); });
      if (this.crew) { if (s?.glass) this.group.remove(s.glass); this.group.add((this.sets[id].glass = glaze(this.sets[id].m[0], M.material.glass))); for (const c of this.cars) if (c.type === id) c.crew = this.crew.list('car', c.seed, () => carCrew(c.seed, M.S.cab.seats)); } }
  }
  refresh(x, y, z) {
    this.prepare(); const N2 = NEAR * NEAR, M2 = MID * MID, G2 = GONE * GONE; for (const id in this.sets) for (const m of this.sets[id].m) m.count = 0; this.under.count = 0;
    for (const c of this.cars) { const s = this.sets[c.type]; if (!s) continue; const d = (c.x - x) ** 2 + (c.z - z) ** 2 + y * y; if (d > G2 * (c.lit ? 4 : 1) || c.fade >= 1) continue; if (d < M2 && !c.y) this.under.put(c.x, c.z, c.a, TYPES[c.type].L, TYPES[c.type].W); const P = s.m[d < N2 ? 0 : d < M2 ? 1 : 2]; P.put(c.x, c.z, c.a, c.roll || 0, c.steer || 0, c.seed + (c.fade || 0) * 0.98, c.lit || 0, c.color); if (c.y) P.raise(c.y, c.tilt); if (d < N2 && c.crew) this.crew.seat(c.crew, c.x, c.z, c.a, c.steer || 0, 1, c.y, c.tilt); }
    for (const id in this.sets) { for (const m of this.sets[id].m) m.flush(); this.sets[id].glass?.sync(); } this.under.flush();
  }
  // Dla aut stojących: przelicza dopiero po ruchu gracza albo dołożeniu kafla. Zwraca true, gdy coś się zmieniło.
  update(x, y, z) {
    const wait = this.cars.some((c) => !this.sets[c.type]); if (!this.dirty && !wait && Math.hypot(x - this.at[0], y - this.at[1], z - this.at[2]) < 4) return false;
    this.at = [x, y, z]; this.dirty = false; this.refresh(x, y, z); return true;
  }
}
// Auta zaparkowane: kafle dokładają swoje, odświeża je World.updateLod().
const PICK = ['hatch', 'kombi', 'suv', 'sedan', 'hatch', 'suv', 'kombi', 'hatch', 'suv', 'sedan', 'kombi', 'van', 'hatch', 'suv', 'sedan', 'hatch', 'kombi', 'suv', 'taxi'];
export const parkedCars = new CarFleet(new THREE.Group()); parkedCars.group.name = 'zaparkowane auta';
// Drzewo stojące w obrysie odsuwa auto wzdłuż miejsca albo zmienia je na najkrótsze (trees: x, z w centymetrach, jak w kaflu).
export function parkCars(list, trees = []) {
  parkedCars.add(list.map(([x, z, a]) => {
    const h = Math.abs(Math.round(x * 7.3 + z * 13.1)), k = (h * 2654435761) >>> 0, ca = Math.cos(a), sa = Math.sin(a); let type = PICK[(k >>> 8) % PICK.length];
    for (let i = 0; i < trees.length; i += 2) { const dx = trees[i] / 100 - x, dz = trees[i + 1] / 100 - z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue; const u = dx * ca + dz * sa, v = Math.abs(dz * ca - dx * sa); if (v > 1.3) continue; let need = TYPES[type].L / 2 + 0.4 - Math.abs(u); if (need > 0.5) { type = 'hatch'; need = TYPES.hatch.L / 2 + 0.4 - Math.abs(u); } if (need > 0) { const m = -Math.sign(u) * Math.min(need, 0.8); x += ca * m; z += sa * m; } }
    return { x, z, a, type, color: PAINTS[(k >>> 13) % PAINTS.length], seed: (k >>> 5) % 1024, steer: ((k >>> 20) % 9) < 2 ? 0.35 : 0 };
  }));
}
