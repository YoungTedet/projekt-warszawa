// Plac przed Pałacem od wschodu: długi murek z szerokim blatem i okrągła ławka przy górnym placu, głaz-ława na trawniku, granitowy murek z barierką,
// ława ze skośną krawędzią na placu Defilad oraz głaz i betonowy klocek przy narożu. Jeden opis dla kolizji, deski i rysunku (decor/palac-plac.js); bez three.js.
// Kształty i wymiary z filmów (na oko), miejsca wybrane przez nas: docs/referencje-palac.md.
import { PROP, benchBack } from '../data/props.js';
import { MEBLE } from './plac-meble.js';

export const os = (x, z, angle) => { const A = (angle * Math.PI) / 180, c = Math.cos(A), s = Math.sin(A); return { x, z, angle, a: A, w: (u, v) => [x + u * c - v * s, z + u * s + v * c], l: (X, Z) => [(X - x) * c + (Z - z) * s, (Z - z) * c - (X - x) * s] }; };
// Osie: u wzdłuż przedmiotu, v w poprzek. MUREK: v dodatnie to chodnik, ujemne trawnik.
export const MUREK = { ...os(106.63, -57.76, -17.96), u0: -12.5, u1: 7, v0: -0.7, v1: 0.55, h: 0.45, blat: 0.13, wciecie: 0.09, plyta: 1.95, plyty: [[-15.6, -12.5], [7, 12.2]].map(([u0, u1]) => ({ u0, u1, v0: -0.75, v1: 0.6 })) }; // plyty: przedłużenie na trawie za oboma końcami, żeby po manualu nie zjeżdżać w trawnik
export const LAWKI = [[-1.4, 4.75], [3.1, 4.75]], KOSZE = [[0.9, 4.75], [9.4, 4.9]]; // w osiach murka: oparciem do placu, przodem do trawnika
export const KRAG = { drzewo: [118.91, -50.9], r0: 0.72, r1: 1.38, h: 0.45 };
// Głaz-ława: płaski wierzch o tym obrysie, boki surowe. v dodatnie to chodnik; płyty leżą na trawie wokół i po obu stronach, żeby był rozbieg i zeskok.
export const LAWA_GLAZ = { ...os(155.5, -10, 71.2), v: -1.1, h: 0.58, ring: [[-1.4, -0.25], [-1.05, -0.68], [0.85, -0.75], [1.3, -0.45], [1.42, 0.2], [0.98, 0.7], [-0.92, 0.74], [-1.32, 0.4]], plyty: { u0: -5.2, u1: 5.2, v0: -1.95, v1: 0.12 } };
export const GRANIT = { ...os(165.63, 29.77, 70.15), u0: -8, u1: 0, v0: -0.2, v1: 0.3, h: 0.65, rura: { v: 0.8, h: 1.05, n: 5 } }; // v ujemne to chodnik
export const LAWA = { ...os(186, 4, -20), L: 2.5, W: 0.5, h: 0.55, skos: 0.1 }; // skośna krawędź po stronie v dodatniego
export const GLAZ = { ...os(80.9, 40.6, 25), h: 1.25, ring: [[-0.72, -0.2], [-0.45, -0.58], [0.2, -0.66], [0.66, -0.35], [0.74, 0.2], [0.35, 0.6], [-0.3, 0.62], [-0.68, 0.3]] };
export const KLOCEK = { x: 82.7, z: 43.25, r: 0.75, h: 0.9 };

// ---------- kamień: siatka z ziarna, więc za każdym razem taka sama ----------
const los = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function szum(x, y, z) { // gładki szum 0…1
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), m = (p, q, t) => p + (q - p) * t;
  const r = (dk) => m(m(los(i, j, k + dk), los(i + 1, j, k + dk), a), m(los(i, j + 1, k + dk), los(i + 1, j + 1, k + dk), a), b); return m(r(0), r(1), c);
}
const fbm = (x, y, z) => szum(x, y, z) * 0.55 + szum(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.3 + szum(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.15;
const gladko = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Wiersze punktów [u, y, v] od ziemi w górę. plaski: ostatni wiersz to dokładnie obrys wierzchu na wysokości h, z podcięciem niżej; inaczej kopuła z odłupanymi płaszczyznami.
export function kamien({ ring, h }, ziarno, plaski, krok = 0.055) {
  const P = []; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / krok)); for (let k = 0; k < n; k++) P.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  const M = Math.max(6, Math.round((plaski ? h : h * 1.5) / krok)), R = Math.max(...ring.map((q) => Math.hypot(...q))), ciecia = Array.from({ length: plaski ? 13 : 17 }, (_, i) => { const t = (i + los(i, ziarno, 1)) * 2.4, y = plaski ? -0.35 + los(i, ziarno, 2) * 0.5 : -0.2 + los(i, ziarno, 2) * 0.95, c = Math.sqrt(1 - y * y); return [Math.cos(t) * c, y, Math.sin(t) * c]; });
  const wiersze = []; for (let j = 0; j <= M; j++) { const t = j / M, w = []; let y = h * t, k = 1;
    if (plaski) k = 0.87 + 0.19 * gladko(0, 0.55, t) - 0.06 * gladko(0.6, 1, t); else { const f = t * Math.PI / 2; y = h * Math.sin(f) ** 0.9; k = Math.cos(f) ** 0.62 * (0.88 + 0.12 * gladko(0, 0.3, t)); if (j === M) k = 0; }
    for (const [u, v] of P) { let p = [u * k, y, v * k]; const L = Math.hypot(u, v) || 1, s = plaski ? Math.min(1, (1 - t) * 2.2) : Math.min(1, k * 1.7), kk = plaski ? 1 : k, q = [u * kk * 1.9 + ziarno, y * 2.3, v * kk * 1.9]; // kopuła: nierówność maleje ku środkowi i zależy od miejsca, a nie od kierunku, inaczej wierzch marszczy się jak pieróg
      const d = ((fbm(...q) - 0.5) * (plaski ? 0.16 : 0.2) + (0.5 - Math.abs(szum(q[0] * 2.7, q[1] * 2.7, q[2] * 2.7) - 0.5)) * 0.07 + (szum(q[0] * 9, q[1] * 9, q[2] * 9) - 0.5) * 0.03 - 0.03) * s; p[0] += (u / L) * d; p[2] += (v / L) * d; if (!plaski) p[0] += 0.12 * y * (1 - t);
      if (j > 0 && j < M) p[1] += (szum(q[0] * 3, q[1] * 3 + 9, q[2] * 3) - 0.5) * 0.05;
      for (const [i, n] of ciecia.entries()) { const S = plaski ? 0.88 * Math.hypot(ring[i % ring.length][0], ring[i % ring.length][1]) + 0.1 : R * (0.70 + 0.16 * los(i, ziarno, 3)), e = p[0] * n[0] + (y - h * 0.42) * n[1] + p[2] * n[2] - S; if (e > 0) p = p.map((a, m) => (m === 1 && (j === 0 || j === M) ? a : a - n[m] * e * 0.92 * s)); }
      p[1] = j === 0 ? 0 : Math.max(0.005, Math.min(plaski && j < M ? h - 0.012 : h * 1.02, p[1])); w.push(p); }
    wiersze.push(w); }
  if (plaski) wiersze[M] = P.map(([u, v], i) => { const k = 1 - 0.022 * szum(i * 0.45, ziarno, 1) - 0.03 * Math.max(0, szum(i * 0.8, ziarno, 7) - 0.72); return [u * k, h, v * k]; }); return wiersze; // u góry drobne wyszczerbienia krawędzi
}

const prost = (o, u0, u1, v0, v1) => [o.w(u0, v0), o.w(u1, v0), o.w(u1, v1), o.w(u0, v1)];
export const naPlacu = (B) => B.minX < 60 && B.maxX > 200 && B.minZ < -80 && B.maxZ > 60;
export function placSolids() {
  const M = MUREK, G = GRANIT, L = LAWA, D = LAWA_GLAZ, R = G.rura, K = KRAG, kolo = (r, n, s = 1) => Array.from({ length: n }, (_, i) => { const t = (s * i / n) * Math.PI * 2; return [K.drzewo[0] + Math.cos(t) * r, K.drzewo[1] + Math.sin(t) * r]; }), b = (id, h, ring, ...dziury) => ({ id, y0: 0, y1: h, rings: [ring, ...dziury] });
  return [b('plac: murek', M.h, prost(M, M.u0, M.u1, M.v0, M.v1)), b('plac: głaz-ława', D.h, D.ring.map(([u, v]) => D.w(u, v + D.v))), b('plac: granit', G.h, prost(G, G.u0, G.u1, G.v0, G.v1)), b('plac: barierka', R.h, prost(G, G.u0, G.u1, R.v - 0.04, R.v + 0.04)),
    b('plac: ława', L.h, prost(L, -L.L, L.L, -L.W, L.W - L.skos / 2)), b('plac: krąg', K.h, kolo(K.r1, 16), kolo(K.r0, 16, -1)),
    b('plac: głaz', GLAZ.h, GLAZ.ring.map(([u, v]) => GLAZ.w(u, v))), b('plac: klocek', KLOCEK.h, Array.from({ length: 16 }, (_, i) => [KLOCEK.x + Math.cos((i / 8) * Math.PI) * KLOCEK.r, KLOCEK.z + Math.sin((i / 8) * Math.PI) * KLOCEK.r]))];
}
export const PLYTY = [[LAWA_GLAZ, LAWA_GLAZ.plyty], ...MUREK.plyty.map((p) => [MUREK, p])]; // kamienne płyty ułożone na trawie
// Miejsca na przedmiot, rozbieg i zeskok: [osie, u0, u1, v0, v1].
export const STREFY = [[MUREK, MUREK.u0 - 6.2, MUREK.u1 + 6.2, -2.3, 2.3], [LAWA_GLAZ, -6, 6, -2.1, 1.6], [GRANIT, GRANIT.u0 - 6.2, GRANIT.u1 + 6.2, -1.9, 1.9], [LAWA, -8.7, 8.7, -2.6, 2.6], [{ l: (x, z) => [x - KRAG.drzewo[0], z - KRAG.drzewo[1]] }, -2, 2, -2, 2]];
const wolne = (x, z, m = 0) => STREFY.some(([o, a, b, c, d]) => { const [u, v] = o.l(x, z); return u > a - m && u < b + m && v > c - m && v < d + m; });

// Po furnishPlac() i przed settle(): meble ustępują miejsca, dochodzą bryły, płyty na trawie, ławki i kosze.
export function furnishPalacPlac(city) {
  if (!naPlacu(city.bounds)) return; const T = city.tileSize, solids = (city.solids ??= []);
  for (const t of Object.values(city.tiles)) if (t.props?.length) { const o = []; for (let i = 0; i < t.props.length; i += 5) if (!wolne(t.props[i + 1] / 100, t.props[i + 2] / 100, 0.3)) o.push(...t.props.slice(i, i + 5)); if (o.length < t.props.length) t.props = o; }
  for (const t of Object.values(city.tiles)) for (let i = 0; i < (t.parkLamps?.length ?? 0); i += 3) { const [u, v] = MUREK.l(t.parkLamps[i] / 100, t.parkLamps[i + 1] / 100); if (u > MUREK.u0 - 6.2 && u < MUREK.u1 + 6.2 && v > -1.3 && v < 2.3) { const [x, z] = MUREK.w(u, -1.3); t.parkLamps[i] = Math.round(x * 100); t.parkLamps[i + 1] = Math.round(z * 100); } } // latarnia za murek, na trawnik
  for (const k of ['chairs', 'deck']) { const l = MEBLE[k].filter(([x, z]) => !wolne(x, z, 0.4)); MEBLE[k].splice(0, MEBLE[k].length, ...l); }
  { const r = []; for (const pts of MEBLE.ropes) { let run = []; for (const p of [...pts, null]) { const q = run.at(-1); if (p && !wolne(...p, 0.2) && !(q && wolne((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.2))) run.push(p); else { if (run.length > 1) r.push(run); run = p && !wolne(...p, 0.2) ? [p] : []; } } } MEBLE.ropes.splice(0, MEBLE.ropes.length, ...r); }
  city.solids = solids.filter((s) => { if (s.id !== 'fotel' && s.id !== 'leżak') return true; const r = s.rings[0]; return !wolne((r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2, 0.4); }); city.solids.push(...placSolids());
  for (const [D, { u0, u1, v0, v1 }] of PLYTY) { const [x, z] = D.w((u0 + u1) / 2, (v0 + v1) / 2); (city.deski ??= []).push({ x, z, a: D.a, len: u1 - u0, w: v1 - v0, co: 'plyty' }); }
  const mebel = (typ, x, z, a, len) => city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`]?.props.push(typ, Math.round(x * 100), Math.round(z * 100), Math.round(a * 1000), len);
  for (const [u, v] of LAWKI) for (let k = 0; k < 12; k++) { const [x, z] = MUREK.w(u + k * 0.06, v), X = Math.round(x * 100) / 100, Z = Math.round(z * 100) / 100; if (!benchBack(X, Z, 2)) continue; mebel(PROP.BENCH, X, Z, MUREK.a + Math.PI, 200); break; } // tylko z oparciem
  for (const [u, v] of KOSZE) mebel(PROP.BIN, ...MUREK.w(u, v), MUREK.a, 42);
}
