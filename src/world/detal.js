// Prawdziwe detale ścian od ulicy, do ok. 8 m nad ziemią: opaski i gzymsy nad oknami, parapety, naczółki, zworniki, boniowanie parteru, gzymsy międzypiętrowe, lizeny i okienka piwnic.
// Miejsca i wymiary są te same co w shaderze (cityWall w facade.js), więc z daleka siatka znika, a namalowany wzór zostaje w tym samym miejscu; po zmianie okna popraw oba pliki.
// Nic nie wystaje dalej niż OUT i nic nie ma kolizji.
import * as THREE from 'three';
import { ERA } from '../data/facades.js';
import { zamek } from '../obszar.js';

export const DETAIL_AT = 80, OUT = 0.12; // zasięg siatki i największe wysunięcie w metrach
const TOP = 8, PALE = new THREE.Color('#e6e0d2'), DARK = new THREE.Color(0x141415), IRON = new THREE.Color(0x3a3b3c), PANE = new THREE.Color(0x23292d), METAL = new THREE.Color(0x868b8d), PLAIN = [0, 0, 0, 0], frac = (v) => v - Math.floor(v);

// Okno w przęśle: W szerokość, S i H dół i góra jako ułamek kondygnacji. null = kształt losuje shader, więc siatka by do niego nie trafiła.
export function opening(era, look, bw, fh, ground, last, balcony) {
  let W = 1.16, S = 0.24, H = 0.80;
  if (era === ERA.TENEMENT) { if (zamek) { S = 0.19; H = 0.82 - (last ? 0.10 : 0); if (bw > 3.3) { W = 1.7; S = 0.22; H -= 0.06; } } else if (last) H -= 0.07; } else if (era === ERA.MDM) { W = 1.44; S = 0.25; H = 0.77; } else if (era === ERA.BLOCK) { W = bw * (look >= 0.4 ? 0.74 : 0.56); S = 0.29; } else if (era === ERA.OFFICE) { W = bw * 0.74; S = 0.20; H = 0.86; } else return null;
  if (balcony && !ground) S = 0.035; if (ground) S = Math.max(S, 0.31);
  W = Math.min(W, bw - 0.36); return bw < 1 || W < 0.5 ? null : { a: W / 2, y0: S * fh, y1: H * fh };
}

// Rysowanie na ścianie: t metry wzdłuż, y wysokość, o wysunięcie. `wall` = rodzaj przęsła, gdy lico ma dostać ten sam tynk i brud co ściana.
export function tools(mb, w, { p, q, L, tx, tz, nx, nz, flat }) {
  const { ua, bw, fh, seed, y0, style = 1 } = w;
  const quad = (pts, n, col, e) => { // wprost do tablic: przy 400 tys. trójkątów wywołania vert() z rozwijaniem list wydłużały wczytywanie o sekundę
    const { p: P, n: N, c: C, e: E, f: G, i: I } = mb, v = P.length / 3, m = mb.face;
    for (let i = 0; i < 4; i++) { const [t, y, o] = pts[i], q = e ? e[i] : flat; P.push(p[0] + tx * t + nx * o, y, p[1] + tz * t + nz * o); N.push(n[0], n[1], n[2]); C.push(col.r, col.g, col.b); E.push(q[0], q[1], q[2], q[3]); G.push(m[0], m[1], m[2], m[3]); }
    I.push(v, v + 1, v + 2, v, v + 2, v + 3);
  };
  const F = [nx, 0, nz], A = [-tx, 0, -tz], B = [tx, 0, tz], box = (t0, t1, a, b, o, col, { from = 0, ends = true, wall = null, under = true, over = true } = {}) => {
    if (t1 - t0 < 0.02 || b - a < 0.01) return;
    if (wall !== null) { mb.face = wall < 0 ? PLAIN : w.face(wall); const e = (t, y) => [ua + t / bw, (y - y0) / fh, style, seed]; quad([[t0, a, o], [t0, b, o], [t1, b, o], [t1, a, o]], F, w.col, [e(t0, a), e(t0, b), e(t1, b), e(t1, a)]); mb.face = PLAIN; } else quad([[t0, a, o], [t0, b, o], [t1, b, o], [t1, a, o]], F, col);
    if (over) quad([[t0, b, o], [t0, b, from], [t1, b, from], [t1, b, o]], [0, 1, 0], col); if (under) quad([[t0, a, from], [t0, a, o], [t1, a, o], [t1, a, from]], [0, -1, 0], col);
    if (ends) { quad([[t0, a, from], [t0, b, from], [t0, b, o], [t0, a, o]], A, col); quad([[t1, a, o], [t1, b, o], [t1, b, from], [t1, a, from]], B, col); }
  };
  return { quad, box, F, A, B };
}

// Budynki bez epoki (style 1–3 w facade.js): wysunięte filary i pasy między oknami oraz parapety, w podziale z shadera.
const HOLES = { 1: [0.27, 0.73, 0.30, 0.78], 2: [0.30, 0.70, 0.20, 0.84], 3: [0.06, 0.94, 0.16, 0.80] };
function plainWall(mb, w) {
  const { p, q, ua, ub, bw, fh, seed, y0, iv, style } = w, L = Math.hypot(q[0] - p[0], q[1] - p[1]), r = HOLES[style]; if (!r || L < 3 || ub - ua < 0.8 || bw < 1) return;
  const tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L, { box } = tools(mb, w, { p, q, L, tx, tz, nx: tz, nz: -tx, flat: [0, y0, -1, seed] }), free = (lo, hi) => { for (let k = 0; k < iv.length; k += 2) if (iv[k] <= lo + 0.01 && iv[k + 1] >= hi - 0.01) return true; return false; };
  mb.face = PLAIN; const T = (u) => (u - ua) * bw, dim = w.col.clone().multiplyScalar(0.7), first = Math.ceil(ua - 0.01), last = Math.floor(ub + 0.01) - 1;
  for (let f = 0; f < w.floors && y0 + f * fh + 1 < TOP; f++) { const y = y0 + f * fh, lo = y + r[2] * fh, hi = y + r[3] * fh; if (!free(y + 0.1, y + fh - 0.1)) continue;
    for (let k = first; k <= last + 1; k++) box(Math.max(0, T(k - 1 + r[1]) + 0.03), Math.min(L, T(k + r[0]) - 0.03), f ? y : y + 0.02, y + fh, 0.07, dim, { wall: -1, over: false, under: false }); // filary
    for (let k = first; k <= last; k++) box(T(k + r[0]) - 0.02, T(k + r[1]) + 0.02, lo - 0.06, lo, 0.11, METAL); }
}

// w: { p, q końce ściany, ua, ub numery przęseł, bw, fh, floors, era, seed, finish, col, y0, iv odsłonięte przedziały, mark rodzaje przęseł, face(g) atrybut ściany }
export function detail(mb, w, from = 0, to = TOP) { // from, to: zakres wysokości; część powyżej TOP dokłada przyziemie.js
  if (!w.era) { plainWall(mb, w); return; }
  const { p, q, ua, ub, bw, fh, era, seed, y0, iv, mark, finish } = w, L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1.2 || ub - ua < 0.8 || finish > 4.5) return;
  const tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L, nx = tz, nz = -tx, look = frac(seed * 23.7), floors = w.floors, flat = [0, y0, -1, seed];
  const light = w.col.clone().lerp(PALE, 0.22), trim = w.col.clone().lerp(PALE, 0.10), dim = w.col.clone().multiplyScalar(0.62);
  const free = (lo, hi) => { for (let k = 0; k < iv.length; k += 2) if (iv[k] <= lo + 0.01 && iv[k + 1] >= hi - 0.01) return true; return false; };
  const { quad, box, F } = tools(mb, w, { p, q, L, tx, tz, nx, nz, flat });
  mb.face = PLAIN;
  const first = Math.ceil(ua - 0.01), last = Math.floor(ub + 0.01) - 1, T = (k) => (k - ua) * bw, kind = (k) => mark?.get(k) ?? 0, holes = mark?.holes ?? [];
  const tenement = era === ERA.TENEMENT, rich = tenement && look >= 0.60, framed = tenement ? zamek || look > 0.28 : era === ERA.MDM || era === ERA.OFFICE;

  // --- okna ---
  for (let f = 0; f < floors && y0 + f * fh + 1 < to; f++) for (let k = first; k <= last && y0 + f * fh + 1 >= from; k++) {
    const g = kind(k), ground = f === 0; if (ground && g > 0.5 && g < 3.5) continue;
    const o = opening(era, look, bw, fh, ground, f > floors - 1.5, g === 4); if (!o) continue;
    const t = T(k + 0.5), y = y0 + f * fh, lo = y + o.y0, hi = y + o.y1, a = o.a; if (!free(lo - 0.1, Math.min(hi + 0.4, y + fh))) continue;
    if (o.y0 > 0.3) { box(t - a - 0.10, t + a + 0.10, lo - 0.08, lo, OUT, era === ERA.BLOCK || era === ERA.OFFICE ? METAL : light); if (tenement && !ground) for (const s of [-1, 1]) box(t + s * (a - 0.04) - 0.06, t + s * (a - 0.04) + 0.06, lo - 0.26, lo - 0.08, 0.07, trim, { over: false }); }
    if (ground && tenement) { // zwornik nad oknem parteru i okienko piwnicy pod nim
      box(t - 0.13, t + 0.13, hi - 0.02, Math.min(hi + 0.42, y + fh - 0.2), 0.10, trim);
      const h = frac(Math.sin(seed * 971 + k * 12.98) * 437.5), every = 2 + Math.floor(frac(seed * 57.3) * 3); // piwnice nie pod każdym oknem: co 2–4 przęsła, z przerwami, część zamurowana albo ze szkłem
      if (y0 < 0.1 && frac(seed * 91.7) > 0.3 && (k + Math.floor(seed * 40)) % every === 0 && h > 0.22) {
        const c = a * (0.42 + 0.25 * frac(seed * 13.3)), y1 = 0.30 + 0.12 * frac(seed * 29.1), x0 = t + (frac(h * 17) - 0.5) * 0.3, shut = h > 0.8, glass = h < 0.45;
        quad([[x0 - c, 0.12, 0.054], [x0 - c, y1, 0.054], [x0 + c, y1, 0.054], [x0 + c, 0.12, 0.054]], F, shut ? dim : glass ? PANE : DARK); box(x0 - c - 0.05, x0 + c + 0.05, y1, y1 + 0.05, 0.085, dim); for (const s of [-1, 1]) box(x0 + s * (c + 0.02) - 0.02, x0 + s * (c + 0.02) + 0.02, 0.08, y1, 0.07, dim, { over: false, under: false });
        if (!shut) for (let i = 1; i < 6; i++) { const x = x0 - c + (i * 2 * c) / 6; box(x - 0.008, x + 0.008, 0.12, y1, 0.068, IRON, { ends: false, under: false, over: false }); }
      }
    }
    if (!framed || ground) continue;
    const office = era === ERA.OFFICE, b = tenement ? 0.17 : office ? 0.07 : 0.15, d = tenement ? 0.055 : 0.075, foot = o.y0 > 0.3 ? lo : lo + 0.02; // opaska: dwa boki i nadproże
    for (const s of [-1, 1]) box(Math.min(t + s * a, t + s * (a + b)), Math.max(t + s * a, t + s * (a + b)), foot, hi + b, d, office ? METAL : trim, { over: false });
    box(t - a, t + a, hi, hi + b, d, office ? METAL : trim, { ends: false, over: false });
    if (!tenement) continue;
    const c = hi + 0.30, h = a + 0.30; box(t - h, t + h, c - 0.075, c + 0.02, 0.095, light); box(t - h - 0.02, t + h + 0.02, c + 0.02, c + 0.075, OUT, light);
    if (rich) for (const s of [-1, 1]) box(t + s * (a + 0.13) - 0.055, t + s * (a + 0.13) + 0.055, c - 0.36, c - 0.075, 0.085, trim, { over: false }); // konsole
    if (rich && f === 1 && o.y1 + 0.85 < fh + 0.12) { // naczółek trójkątny albo odcinkowy
      const tri = frac(look * 7) > 0.5, n = tri ? 2 : 8, y1 = c + 0.075, Y = (x) => y1 + 0.02 + 0.34 * (tri ? 1 - Math.abs(x) : Math.sqrt(Math.max(0, 1 - x * x)));
      for (let i = 0; i < n; i++) { const x0 = -1 + (2 * i) / n, x1 = x0 + 2 / n, l = Y(x0), r = Y(x1), t0 = t + x0 * h, t1 = t + x1 * h, m = Math.hypot(t1 - t0, r - l), s = -(r - l) / m, u = (t1 - t0) / m;
        quad([[t0, y1, 0.05], [t0, l, 0.05], [t1, r, 0.05], [t1, y1, 0.05]], F, trim); quad([[t0, l - 0.02, OUT], [t0, l + 0.06, OUT], [t1, r + 0.06, OUT], [t1, r - 0.02, OUT]], F, light);
        quad([[t0, l + 0.06, OUT], [t0, l + 0.06, 0], [t1, r + 0.06, 0], [t1, r + 0.06, OUT]], [tx * s, u, tz * s], light); quad([[t0, l - 0.02, 0], [t0, l - 0.02, OUT], [t1, r - 0.02, OUT], [t1, r - 0.02, 0]], [-tx * s, -u, -tz * s], trim); }
    }
  }

  // --- pasy przez całą ścianę ---
  if (tenement && look > 0.45) for (let f = 2; f < floors && y0 + f * fh < to; f++) if (y0 + f * fh >= from && free(y0 + f * fh, y0 + f * fh + 0.3)) box(0, L, y0 + f * fh + 0.10, y0 + f * fh + 0.20, 0.09, light); // gzyms kordonowy
  if (from) return;
  if (era === ERA.MDM && look > 0.5) for (let k = first; k <= last + 1; k++) { const hi = Math.min(TOP, y0 + floors * fh - 1.1); if (hi > y0 + fh + 0.6 && free(y0 + fh, hi)) box(Math.max(0, T(k) - 0.18), Math.min(L, T(k) + 0.18), y0 + fh + 0.14, hi, 0.05, w.col, { wall: 0, over: false }); } // lizeny
  if (tenement && y0 < 0.1 && (finish < 0.5 || finish === 4)) { // boniowanie: kolejne warstwy kamienia wysunięte o 3 cm, w przerwach między oknami, drzwiami i lokalami
    const cuts = holes.map(([a, b]) => [a - 0.32, b + 0.32, -1, 99]); for (let k = first; k <= last; k++) { const g = kind(k); if (g > 0.5 && g < 3.5) { if (g < 2.5) cuts.push([T(k), T(k + 1), -1, 99]); continue; } const o = opening(era, look, bw, fh, true, floors < 2, false); if (o) cuts.push([T(k + 0.5) - o.a - 0.02, T(k + 0.5) + o.a + 0.02, y0 + o.y0 - 0.1, y0 + o.y1]); }
    cuts.sort((a, b) => a[0] - b[0]);
    for (let r = 0; ; r++) { const lo = 0.5 + r * 0.4 + 0.034, hi = 0.5 + (r + 1) * 0.4; if (hi > Math.min(fh - 0.2, 4.2)) break; if (!free(lo, hi) || lo < 0.55) continue;
      let t = 0; const put = (a, b) => { if (b - a > 0.12) box(a, b, lo, hi, 0.03, dim, { wall: 0, over: hi < 1.7, under: lo > 1.5 }); }; for (const [a, b, y, z] of cuts) if (y < hi && z > lo) { put(t, Math.min(a, L)); t = Math.max(t, b); } put(t, L); }
  }
}

export function detailMesh(geometry, material) {
  const m = new THREE.Mesh(geometry, material); m.name = 'detale ścian'; m.castShadow = m.receiveShadow = true; m.boundingSphere = geometry.boundingSphere; m.userData.lod = { at: DETAIL_AT, near: geometry, far: null }; return m;
}
