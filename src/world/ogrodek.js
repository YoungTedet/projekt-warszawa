import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, isFine, pipe, sweep, flat, arc, turned } from './parts.js';
import { mat } from './przedmioty.js';
import { ribPoint, canopyGeometry, OPEN } from './tkaniny.js';

// Ogródek kawiarni: stolik z parasolem i czterema krzesłami. Meble rysuje propMaterial, płótno czaszy (tkaniny.js) cafeMaterial z barwą z instancji.
// STYLE: co stoi razem w jednym ogródku. Miejsca i wysokość siedzisk są wspólne dla wszystkich, bo siedzą na nich goście (people/scenes.js): środek 0,72 m od masztu, siedzisko 0,468 m.
export const STYLE = [
  { chair: 'listwy', canopy: 0, top: mat('gres', 0.60, 0.55, 0.46), pole: mat('drewno', 0.42, 0.30, 0.18), base: 'talerz' },
  { chair: 'wiklina', canopy: 1, top: mat('drewno', 0.30, 0.20, 0.12), pole: mat('ocynk', 0.55, 0.56, 0.57), base: 'plyty' },
  { chair: 'blacha', canopy: 1, top: mat('kamien', 0.62, 0.60, 0.57), pole: mat('lakier', 0.05, 0.052, 0.055), base: 'talerz' },
  { chair: 'listwy', canopy: 2, top: mat('gres', 0.60, 0.55, 0.46), pole: mat('drewno', 0.42, 0.30, 0.18), base: 'talerz' }, // złożone parasole
];
const IRON = mat('lakier', 0.055, 0.057, 0.06), WOOD = mat('drewno', 0.36, 0.235, 0.135), STEEL = mat('stal', 0.5), { PI, sin, cos } = Math;
const seat = 0.4565, S = [-1, 1];

// Krzesła patrzą w stronę stolika (−x), środek siedziska w (0, 0).
const CHAIR = {
  listwy() { // składane: listwy na giętych rurkach
    const f = isFine(), out = [-0.15, -0.05, 0.05, 0.15].map((x) => paint(box(0.084, 0.022, 0.40, x, seat, 0), ...WOOD));
    for (const [i, y] of [0.66, 0.82].entries()) out.push(paint(f ? sweep(arc(-1, 1, 8, (c, s) => [0.207 + i * 0.012 + 0.035 * c - 0.012, y, 0.235 * s]), flat(0.095, 0.017), { up: [0, 1, 0] }) : box(0.018, 0.095, 0.40, 0.21 + i * 0.012, y, 0), ...WOOD));
    if (!f) { for (const z of [-0.18, 0.18]) out.push(paint(box(0.022, 0.445, 0.022, -0.17, 0.2225, z), ...IRON), paint(box(0.022, 0.88, 0.022, 0.20, 0.44, z), ...IRON), paint(box(0.36, 0.02, 0.02, 0.01, 0.436, z), ...IRON)); return out; }
    for (const z of [-0.18, 0.18]) {
      out.push(paint(pipe([[-0.175, 0.012, z], [-0.165, 0.436, z], [0.195, 0.436, z]], 0.0105, 0.05), ...IRON), paint(pipe([[0.235, 0.012, z], [0.19, 0.42, z], [0.232, 0.90, z]], 0.0105, 0.16), ...IRON));
      for (const [x, y] of [[-0.175, 0.01], [0.235, 0.01]]) out.push(paint(cyl(0.014, 0.015, 0.02, 8, x, y, z), ...mat('guma', 0.02)));
      for (const x of [-0.15, -0.05, 0.05, 0.15]) out.push(paint(cyl(0.006, 0.007, 0.004, 8, x, seat + 0.012, z), ...STEEL));
      for (const [i, y] of [0.66, 0.82].entries()) out.push(paint(cyl(0.006, 0.006, 0.006, 8, 0, 0, 0).rotateZ(PI / 2).translate(0.196 + i * 0.011, y, z), ...STEEL));
    }
    out.push(...[[-0.168, 0.14], [0.222, 0.14], [0.10, 0.436], [-0.12, 0.436]].map(([x, y]) => paint(pipe([[x, y, -0.18], [x, y, 0.18]], 0.008), ...IRON)));
    return out;
  },
  wiklina() { // fotelik z technorattanu na aluminiowych nogach, z poduszką
    const f = isFine(), W = mat('wiklina', 0.16, 0.115, 0.08), W2 = mat('wiklina', 0.21, 0.155, 0.11), A = mat('ocynk', 0.42, 0.43, 0.44), T = 2.05, n = f ? 14 : 4;
    const ring = (y, k = 1) => arc(-T, T, n, (c, s) => [0.022 + 0.222 * c * k, y, 0.286 * s * k]), out = [paint(box(0.42, 0.055, 0.48, 0.0, 0.415, 0), ...W)];
    out.push(paint(sweep(arc(-T, T, n, (c, s) => [0.022 + 0.222 * c, 0.61 + 0.085 * Math.max(0, c), 0.286 * s]), flat(0.33, 0.02), { up: [0, 1, 0] }), ...W));
    out.push(...[-0.17, 0.17].flatMap((z) => [paint(pipe([[-0.17, 0, z * 1.12], [-0.165, 0.40, z]], 0.013), ...A), paint(pipe([[0.21, 0, z * 1.05], [0.185, 0.40, z * 0.95]], 0.013), ...A)]));
    out.push(paint(box(0.38, 0.04, 0.44, -0.005, 0.455, 0), ...mat('plotno', 0.55, 0.52, 0.45)));
    if (!f) return out;
    out.push(paint(sweep(arc(-T, T, 18, (c, s) => [0.022 + 0.222 * c, 0.775 + 0.085 * Math.max(0, c), 0.286 * s]), flat(0.028, 0.036, 0.012, 3), { up: [0, 1, 0] }), ...W2), paint(sweep(ring(0.447), flat(0.02, 0.026), { up: [0, 1, 0] }), ...W2));
    for (const z of [-0.15, -0.05, 0.05, 0.15]) out.push(paint(box(0.40, 0.006, 0.012, 0, 0.445, z), ...W2)); // sploty pod poduszką widać od przodu
    out.push(paint(pipe([[-0.166, 0.16, -0.18], [-0.166, 0.16, 0.18]], 0.008), ...A)); return out;
  },
  blacha() { // tłoczone metalowe krzesło z otworem w siedzisku i trzema szprychami oparcia
    const f = isFine(), C = mat('lakier', 0.16, 0.06, 0.045), out = [paint(box(0.36, 0.018, 0.36, -0.005, 0.459, 0), ...C)];
    for (const x of S) for (const z of S) out.push(paint(f ? sweep([[x * 0.205 + 0.005, 0, z * 0.205], [x * 0.155, 0.45, z * 0.155]], flat(0.034, 0.02, 0.007), { up: [z, 0, -x] }) : box(0.026, 0.45, 0.026, x * 0.18, 0.225, z * 0.18), ...C));
    out.push(paint(f ? pipe([[0.178, 0.45, -0.165], [0.250, 0.84, -0.15], [0.250, 0.84, 0.15], [0.178, 0.45, 0.165]], 0.0125, 0.09) : pipe([[0.178, 0.45, -0.165], [0.250, 0.82, -0.14], [0.250, 0.82, 0.14], [0.178, 0.45, 0.165]], 0.0125, 0), ...C));
    out.push(paint(sweep([[0.180, 0.45, 0], [0.236, 0.66, 0], [0.250, 0.835, 0]], flat(0.10, 0.008), { bend: 0.1, up: [0, 0, 1] }), ...C)); if (!f) return out;
    out.push(...[-0.18, 0.18].map((z) => paint(box(0.36, 0.034, 0.012, -0.005, 0.442, z), ...C)), ...[-0.18, 0.17].map((x) => paint(box(0.012, 0.034, 0.36, x, 0.442, 0), ...C)));
    out.push(paint(pipe([[-0.19, 0.15, -0.19], [0.19, 0.17, 0.19]], 0.006), ...C), paint(pipe([[0.19, 0.15, -0.19], [-0.19, 0.17, 0.19]], 0.006), ...C), paint(cyl(0.022, 0.022, 0.0012, 20, 0, 0.4686, 0), ...mat('zwykly', 0.008)));
    for (const x of S) for (const z of S) out.push(paint(box(0.03, 0.014, 0.03, x * 0.203 + 0.005, 0.007, z * 0.203), ...mat('guma', 0.02))); return out;
  },
};

function table(st) {
  const f = isFine(); if (!f) return [paint(cyl(0.38, 0.38, 0.03, 20, 0, 0.74, 0), ...st.top), paint(cyl(0.386, 0.386, 0.014, 20, 0, 0.728, 0), ...IRON)];
  const out = [paint(turned([[0, 0.725], [0.372, 0.725], [0.379, 0.729], [0.381, 0.738], [0.380, 0.749], [0.375, 0.754], [0, 0.755]], 56), ...st.top), paint(turned([[0.355, 0.712], [0.386, 0.712], [0.3875, 0.722], [0.3875, 0.736], [0.383, 0.738]], 56), ...IRON)];
  out.push(...[0, 1, 2].flatMap((k) => { const a = (k * 2 * PI) / 3 + 0.4, P = (r, y) => [cos(a) * r, y, sin(a) * r]; return [paint(pipe([P(0.33, 0.012), P(0.10, 0.30), P(0.06, 0.60), P(0.30, 0.712)], 0.012, 0.16), ...IRON), paint(cyl(0.017, 0.019, 0.018, 10, cos(a) * 0.33, 0.009, sin(a) * 0.33), ...mat('guma', 0.02))]; }), paint(turned([[0.028, 0.40], [0.074, 0.405], [0.076, 0.42], [0.028, 0.425]], 24), ...IRON));
  // Drobiazgi na blacie: karta w stojaku, popielniczka, świecznik, filiżanka ze spodkiem.
  const put = (g, x, z, c, a = 0) => paint(g.rotateY(a).translate(x, 0.755, z), ...c), china = mat('gres', 0.82, 0.81, 0.78);
  out.push(put(box(0.09, 0.012, 0.045, 0, 0.006, 0), 0.10, -0.12, WOOD, 0.5), put(box(0.075, 0.135, 0.0025, 0, 0.078, 0), 0.10, -0.12, mat('papier', 0.78, 0.74, 0.64), 0.5), put(box(0.055, 0.012, 0.0032, 0, 0.115, 0), 0.10, -0.12, mat('papier', 0.42, 0.10, 0.07), 0.5), ...[0.09, 0.075, 0.06, 0.045].map((y) => put(box(0.05, 0.003, 0.0032, 0, y, 0), 0.10, -0.12, mat('papier', 0.2), 0.5)));
  out.push(put(turned([[0, 0.001], [0.038, 0.001], [0.043, 0.012], [0.041, 0.024], [0.033, 0.022], [0.030, 0.008], [0, 0.007]], 24), -0.09, 0.13, mat('gres', 0.10, 0.11, 0.115)));
  out.push(put(turned([[0, 0.001], [0.05, 0.004], [0.066, 0.013], [0.064, 0.015], [0.03, 0.008], [0, 0.007]], 28), 0.17, 0.15, china), put(turned([[0, 0.008], [0.02, 0.009], [0.024, 0.014], [0.037, 0.05], [0.0385, 0.064], [0.0355, 0.064], [0.034, 0.055], [0, 0.054]], 24), 0.17, 0.15, china), put(pipe([[0.035, 0.055, 0], [0.058, 0.052, 0], [0.054, 0.028, 0], [0.028, 0.024, 0]], 0.0032, 0.012), 0.17, 0.15, china, 0.8), put(cyl(0.0335, 0.0335, 0.001, 20, 0, 0.0556, 0), 0.17, 0.15, mat('zwykly', 0.09, 0.045, 0.02)));
  return out;
}

function stand(st) { // maszt z podstawą, a w wersji dokładnej stelaż widoczny od spodu
  const f = isFine(), K = st.canopy, shut = K === 2, out = [paint(cyl(0.024, 0.024, shut ? 2.72 : 2.70, 8, 0, shut ? 1.36 : 1.35, 0), ...st.pole)], M = mat('ocynk', 0.5, 0.51, 0.52);
  if (st.base === 'plyty' && f) {
    out.push(...S.flatMap((x) => S.map((z) => paint(box(0.30, 0.045, 0.30, x * 0.158, 0.047, z * 0.158), ...mat('beton', 0.42, 0.41, 0.39)))), ...[0, PI / 2].map((a) => paint(box(0.66, 0.022, 0.035, 0, 0.011, 0).rotateY(a), ...M)));
  } else if (f) out.push(paint(turned([[0, 0], [0.245, 0], [0.252, 0.006], [0.250, 0.028], [0.236, 0.045], [0.10, 0.062], [0.045, 0.075], [0, 0.075]], 48), ...mat('zeliwo', 0.10, 0.10, 0.105)));
  else out.push(paint(cyl(0.22, 0.25, 0.06, 14, 0, 0.03, 0), ...mat('zeliwo', 0.12)));
  if (!f) return out;
  out.push(paint(turned([[0.026, 0.05], [0.036, 0.05], [0.036, 0.36], [0.033, 0.366], [0.026, 0.366]], 24), ...M), paint(cyl(0.007, 0.007, 0.05, 8, 0, 0, 0).rotateZ(PI / 2).translate(0.055, 0.30, 0), ...STEEL), paint(cyl(0.02, 0.02, 0.018, 12, 0, 0, 0).rotateZ(PI / 2).translate(0.084, 0.30, 0), ...mat('plastik', 0.03)));
  const top = shut ? 2.80 : OPEN[K].top; out.push(paint(turned([[0.0, top - 0.06], [0.032, top - 0.06], [0.034, top + 0.012], [0.020, top + 0.03], [0.013, top + 0.045], [0.026, top + 0.065], [0.030, top + 0.085], [0.022, top + 0.105], [0, top + 0.112]], 20), ...st.pole)); if (shut) return out;
  const run = OPEN[K].rim - 0.17, N = OPEN[K].N; // suwak z pierścieniem, na nim rozpórki do połowy żebra
  out.push(paint(turned([[0.025, run - 0.05], [0.040, run - 0.05], [0.042, run - 0.01], [0.052, run], [0.052, run + 0.022], [0.040, run + 0.03], [0.025, run + 0.03]], 24), ...mat('plastik', 0.035)), paint(turned([[0.025, top - 0.10], [0.05, top - 0.10], [0.05, top - 0.075], [0.025, top - 0.07]], 24), ...mat('plastik', 0.035)));
  for (let i = 0; i < N; i++) {
    const P = (t, d) => { const [x, y, z] = ribPoint(K, i, t); return [x, y - d, z]; }, c = K ? M : WOOD, mid = P(0.52, 0.024), L = Math.hypot(mid[0], mid[2]);
    out.push(paint(sweep([0.02, 0.2, 0.4, 0.6, 0.8, 0.995].map((t) => P(t, 0.012)), flat(0.018, 0.013), { up: [0, 1, 0] }), ...c), paint(sweep([[(mid[0] / L) * 0.05, run + 0.01, (mid[2] / L) * 0.05], mid], flat(0.016, 0.011)), ...c), paint(cyl(0.012, 0.012, 0.02, 10, mid[0], mid[1] + 0.004, mid[2]), ...STEEL), paint(cyl(0.009, 0.007, 0.02, 10, ...P(0.99, 0.008)), ...mat('plastik', 0.03)));
  }
  const y = 1.12; out.push(paint(box(0.075, 0.12, 0.07, 0.012, y, 0), ...mat('plastik', 0.035)), paint(pipe([[0.05, y, 0], [0.085, y, 0], [0.085, y - 0.10, 0], [0.13, y - 0.10, 0]], 0.0055, 0.02), ...STEEL), paint(turned([[0, -0.02], [0.011, -0.018], [0.013, 0], [0.011, 0.018], [0, 0.02]], 14).rotateZ(PI / 2).translate(0.142, y - 0.10, 0), ...mat('plastik', 0.02))); // korbka
  return out;
}

const chairs = (st) => [0, 1, 2, 3].flatMap((q) => CHAIR[st.chair]().map((g) => g.translate(0.72, 0, 0).rotateY((q * PI) / 2 + PI / 4)));
export const cafeTable = (k) => mergeGeometries([...table(STYLE[k]), ...chairs(STYLE[k])]), cafeStand = (k) => mergeGeometries(stand(STYLE[k]));
export const cafeSet = (k) => mergeGeometries([...table(STYLE[k]), ...stand(STYLE[k]), ...chairs(STYLE[k])]);
export const cafeCanopy = (k) => canopyGeometry(STYLE[k].canopy);
