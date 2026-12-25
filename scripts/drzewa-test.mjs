// Drzewa z bliska: ta sama geometria co w shaderze (konary.js, trees.js), policzona w Node. Pilnuje, żeby żadna gałązka nie zmieniła się w „drut”:
// najdłuższa krawędź i odległość od pnia (także po przycięciu nad chodnikiem i jezdnią), gałązki kończące się w liściach i równe wypełnienie korony.
import { models } from '../src/world/trees.js';
const { GROWN, HERO, SPECIES, VARS, CARDS, TRUNK } = models;
let bad = 0; const ok = (name, pass, info = '') => { console.log(`${pass ? 'ok  ' : 'BŁĄD'} ${name} (${info})`); if (!pass) bad++; };
const mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
// shaped() z trees.js bez kołysania; ph = faza egzemplarza.
const shaped = ([x, y, z], r, ph) => { const a = ph * 6.2832, k = step(0.16, 0.5, y), qx = x / r, qz = z / r, m = qx * Math.cos(a * 7) + qz * Math.sin(a * 7), f = 1 + k * Math.min(0.26, Math.max(-0.26, 0.17 * (qx * Math.cos(a) + qz * Math.sin(a)) + 0.14 * (2 * m * m - qx * qx - qz * qz))); return [x * f + Math.sin(a * 7) * 0.05 * y * y, y + k * 0.05 * (qx * Math.sin(a * 7) + qz * Math.cos(a * 7)), z * f + Math.cos(a * 7) * 0.05 * y * y]; };
const raised = (y, lim) => (y < lim ? Math.max(lim - (lim - y) * 0.12, lim - 0.22) : y);
const T = HERO.tex.image.data, rec = (i) => T.subarray(i * 4, i * 4 + 4), I = HERO.geometry.index.array, woodAt = HERO.cards * 6;
const worst = { twig: 0, limb: 0, far: 0, lane: 9, walk: 9 }; let nan = 0, bare = 0, ends = 0; const fill = [];
SPECIES.forEach((S, k) => { if (S.conifer) return; let E = [0, ''], F = [0, ''], W = [0, ''];
  for (let v = 0; v < VARS; v++) {
    const mk = k * VARS + v, first = mk * HERO.block, wood = first + HERO.cards * 4;
    for (const [h, wide, road, ph] of [[S.h[0], 1.18, 0.8, 0.13], [S.h[1], 1.18, 1e3, 0.47], [S.h[1], 1, 0.8, 0.81]]) {
      const w = h * wide, what = `odm. ${v}, h ${h}, jezdnia ${road < 9 ? 'obok' : 'daleko'}`;
      const place = (p, flex, id) => { const [x, y, z] = shaped(p, S.r, ph), X = x * w, Z = z * w, Y = y * h, away = Math.sqrt(X * X + Z * Z), lim = mix(2.75, 4.78, step(-1.5, -0.1, X - road)), held = step(0.35, 1.6, away); return { p: [X, mix(Y, flex === undefined ? raised(Y, lim) : Math.min(Y + 1.15, raised(Y, lim) + Math.min(1, Math.max(0, (lim - Y) / 0.5)) * Math.min(1, flex * 6) * (0.17 + 0.17 * Math.sin(Math.sqrt(flex) * 8 + id * 40))), held), Z], cut: step(lim - 1.1, lim - 0.7, mix(lim, Y, held)) }; };
      const lowest = (p, r) => { if (r > 0.004 && Math.hypot(p[0], p[2]) > 1.7) { const lane = p[0] > road; worst[lane ? 'lane' : 'walk'] = Math.min(worst[lane ? 'lane' : 'walk'], p[1] - r); } }; const P = []; for (let q = 0; q < HERO.verts - woodAt; q++) { const a = rec(wood + q * 3), n = rec(wood + q * 3 + 1), { p, cut } = place(a, rec(wood + q * 3 + 2)[2], n[3]), r = a[3] * h * cut; P.push([p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r, r]); lowest(p, r); }
      for (const p of P) { if (!p.every(Number.isFinite)) nan++; const d = Math.hypot(p[0], p[2]) / (w * S.r); if (p[3] > 1e-4 && d > F[0]) F = [d, what]; }
      for (let i = HERO.cards * 12; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const A = P[I[i + e] - woodAt], B = P[I[i + (e + 1) % 3] - woodAt]; if (Math.max(A[3], B[3]) < 1e-4) continue; const L = dist(A, B); if (L > E[0]) E = [L, what]; }
      const G = GROWN[mk].data, N = GROWN[0].index.near, Q = Array.from({ length: G.length / 12 }, (_, n) => place([G[n * 12], G[n * 12 + 1], G[n * 12 + 2]]).p); for (let i = 0; i < N.length; i += 3) for (let e = 0; e < 3; e++) { const A = N[i + e], B = N[i + (e + 1) % 3]; if (Math.min(A, B) < CARDS * 4 + TRUNK) continue; const L = dist(Q[A], Q[B]); if (L > W[0]) W = [L, what]; }
    }
    // Pędy, które zostają przy najmniejszej gęstości (0,72): odległość końca gałązki od najbliższego z nich, w metrach przy średnim drzewie.
    const h = (S.h[0] + S.h[1]) / 2, cards = []; for (let c = 0; c < HERO.cards; c++) { const a = rec(first + c * 4), n = rec(first + c * 4 + 2); if (n[3] < 0.72) cards.push([a[0] * h, a[1] * h, a[2] * h]); }
    const { twigs, SEG, SIDES } = HERO; for (let t = 0; t < twigs; t++) { const a = rec(wood + (t * SEG + SEG - 1) * (SIDES + 1) * 3), p = [a[0] * h, a[1] * h, a[2] * h]; ends++; if (!cards.some((c) => dist(c, p) < 0.25)) bare++; }
    // Wypełnienie: korona podzielona na 8 pięter; najrzadsze piętro względem średniej (liczba pędów na objętość) i udział pędów w wewnętrznej połowie promienia.
    const { bones } = GROWN[mk], H = 1 - bones.S.t0, n = new Array(8).fill(0), vol = new Array(8).fill(0); let inside = 0;
    for (const c of cards) { const t = (c[1] / h - bones.S.t0) / H; n[Math.min(7, Math.max(0, Math.floor(t * 8)))]++; const r = Math.hypot(c[0], c[2]) / h / (bones.S.r * Math.max(0.12, bones.S.prof(Math.min(1, Math.max(0, t))))); if (r < 0.5) inside++; }
    for (let i = 0; i < 8; i++) vol[i] = Math.max(0.12, bones.S.prof((i + 0.5) / 8)) ** 2; const sum = vol.reduce((a, b) => a + b), dens = n.map((q, i) => (q / cards.length) / (vol[i] / sum)); fill.push([`${S.name} ${v}`, Math.min(...dens.slice(0, 7)), inside / cards.length, dens.map((d) => d.toFixed(1)).join(' ')]);
  }
  console.log(`${S.name.padEnd(10)} gałązka ${E[0].toFixed(2)} m (${E[1]}), od pnia ${F[0].toFixed(2)} promienia, konar ${W[0].toFixed(2)} m (${W[1]})`); worst.twig = Math.max(worst.twig, E[0]); worst.limb = Math.max(worst.limb, W[0]); worst.far = Math.max(worst.far, F[0]);
});
if (process.argv.includes('--pietra')) for (const f of fill) console.log(f[0].padEnd(12), 'środek', f[2].toFixed(2), 'piętra', f[3]);
ok('same liczby', !nan, `złych ${nan}`); ok('odcinek gałązki krótszy niż 1,8 m', worst.twig < 1.8, `${worst.twig.toFixed(2)} m`); ok('odcinek konaru krótszy niż 2,3 m', worst.limb < 2.3, `${worst.limb.toFixed(2)} m`);
ok('gałązki w obrębie korony', worst.far < 1.8, `${worst.far.toFixed(2)} promienia`); ok('skrajnia', worst.walk > 2.3 && worst.lane > 4.3, `chodnik ${worst.walk.toFixed(2)} m, jezdnia ${worst.lane.toFixed(2)} m`); ok('gałązki kończą się w liściach', bare / ends < 0.02, `gołych ${bare} z ${ends}`);
const low = fill.reduce((a, b) => (b[1] < a[1] ? b : a)), core = fill.reduce((a, b) => (b[2] < a[2] ? b : a)); ok('żadne piętro korony nie jest puste', low[1] > 0.45, `${low[0]}: ${low[1].toFixed(2)} średniej`); ok('liście także w środku korony', core[2] > 0.14, `${core[0]}: ${(core[2] * 100).toFixed(0)}%`);
console.log(`wierzchołki: dodatek na drzewo ${HERO.verts}, trójkąty ${I.length / 3}, zwykły model ${CARDS * 4 + new Set(GROWN[0].index.near).size}`);
process.exit(bad ? 1 : 0);
