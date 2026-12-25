import * as THREE from 'three';
import { proba } from './proby.js';
import { NEW_LOOK } from '../look.js';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { TEX, TEX_GLSL, texUniforms } from './textures.js';
import { foliageAtlas, tileUV, TILE, COLS, ROWS } from './flowers-atlas.js';
import { trample, GRASS_UNIFORMS } from './grass.js';
import { leafUniforms, loadLeaves, LEAVES_GLSL } from './leaves.js';
import { unpack } from '../data/load.js';
import { PROP } from '../data/props.js';
import { isBed, isLawn } from './grass.js';
import { heroModels, heroGLSL, uHero, season, CLEAR, SHARE, AUTUMN, FALL, MOST, REACH } from './konary.js';
import { sprigUniforms, sprigs, loadSprigs } from './pedy.js';
import { pitMesh, PIT } from './misy.js';

// Drzewa: pień z konarami i korona z kart z gałązkami (atlas rysowany w kodzie).
// Wszystkie gatunki mają tę samą liczbę wierzchołków i leżą w jednej teksturze (wiersze = gatunek), a wierzchołek sam odczytuje swoje dane.
// Dzięki temu kafel rysuje swoje drzewa jednym wywołaniem, niezależnie od liczby gatunków.
// Karty są ułożone według ważności: z odległością ubywa ich po jednej, a pozostałe rosną, więc korona rzednie płynnie.
// Do ok. 38 m karty bliskiego modelu ustępują pędom i gałązkom z konary.js. Każdy gatunek ma trzy odmiany kształtu (VARS), wspólne dla wszystkich odległości.
// Model bliski, daleki i najdalszy to początek tej samej listy, dlatego podmiana siatki niczego nie zmienia na ekranie.
const NEAR = 62, CARDS = 540, FAR = 104, DIST = 40, DIST_AT = 230, VARS = 3;

// Generator modeli jest powtarzalny. Wysokość modelu = 1, wymiary w ułamkach wysokości.
let seed = 1;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rand();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dome = (lo, pow) => (t) => Math.sin(Math.PI * Math.min(1, lo + (0.97 - lo) * t)) ** pow;

// h wysokość (m), t0 początek korony, r promień, prof(t) obrys od dołu do góry, up wzniesienie konarów, k wielkość kęp, s bok karty (m), dens ułamek kart.
// bark: 0 spękana, 1 platan (łuszcząca się), 2 gładka młoda, 3 iglak. tint to barwa liścia w czerwcu.
const SPECIES = [
  { name: 'lipa', tile: TILE.lipa, h: [10, 17], t0: 0.20, r: 0.30, prof: (t) => Math.sin(Math.PI * Math.min(1, 0.15 + 0.85 * t) ** 0.72) ** 0.62, up: 0.9, k: 0.36, s: 1.45, dens: 1, trunk: 0.0165, tint: '#5a7a33', bark: ['#676159', 0] },
  { name: 'klon', tile: TILE.klon, h: [10, 17], t0: 0.21, r: 0.32, prof: dome(0.13, 0.6), up: 0.7, k: 0.36, s: 1.5, dens: 1, trunk: 0.016, tint: '#4d7030', bark: ['#6b655c', 0] },
  { name: 'platan', tile: TILE.platan, h: [13, 20], t0: 0.24, r: 0.35, prof: dome(0.14, 0.72), up: 0.8, k: 0.32, s: 1.55, dens: 0.92, trunk: 0.019, tint: '#6b8240', bark: ['#a59c85', 1] },
  { name: 'jesion', tile: TILE.jesion, h: [14, 21], t0: 0.29, r: 0.27, prof: dome(0.12, 0.7), up: 1.3, k: 0.36, s: 1.7, dens: 0.95, trunk: 0.0145, tint: '#527238', bark: ['#6d675c', 0] },
  { name: 'topola', tile: TILE.topola, h: [18, 26], t0: 0.22, r: 0.22, prof: dome(0.16, 0.6), up: 1.7, k: 0.40, s: 1.6, dens: 1, trunk: 0.017, tint: '#57733d', bark: ['#6d685f', 0] },
  { name: 'kasztan', tile: TILE.kasztan, h: [11, 17], t0: 0.18, r: 0.34, prof: (t) => Math.sin(Math.PI * Math.min(1, 0.17 + 0.83 * t) ** 0.85) ** 0.5, up: 0.7, k: 0.34, s: 1.7, dens: 1, trunk: 0.019, tint: '#43672a', bark: ['#625b53', 0] },
  { name: 'glediczja', tile: TILE.jesion, h: [6.5, 9], t0: 0.30, r: 0.30, prof: dome(0.20, 0.8), up: 0.8, k: 0.36, s: 1.35, dens: 0.40, trunk: 0.0095, tint: '#7f9f45', bark: ['#6a6157', 2] },
  { name: 'młode', tile: TILE.mlode, h: [6, 9.5], t0: 0.30, r: 0.19, prof: dome(0.14, 0.8), up: 1.4, k: 0.42, s: 1.0, dens: 0.55, trunk: 0.0085, tint: '#67883a', bark: ['#7b7264', 2] },
  { name: 'iglak', tile: TILE.swierk, h: [6, 11], t0: 0.02, r: 0.23, prof: (t) => 1.02 - t, conifer: true, up: 0, k: 0, s: 1.5, dens: 1, trunk: 0.015, tint: '#3f5c3c', bark: ['#5a4738', 3] },
];
const K = Object.fromEntries(SPECIES.map((s, i) => [s.name, i]));

// ---------- modele ----------
// Trzy teksele na wierzchołek: [położenie, cień], [normalna, odcień + numer kępy], [przesunięcie rogu karty w metrach, ważność karty].
// W korze trzeci teksel to [kąt, wysokość, 0, −1], a w bryle rzucającej cień [0, 0, 0, −2].
// Nabiegi korzeniowe: nierówne garby wokół podstawy pnia (−0,4…1), gasnące ku górze według lobe.
const nabieg = (t) => 0.42 * Math.cos(3 * t + 0.6) + 0.33 * Math.cos(5 * t + 2.1) + 0.25 * Math.cos(2 * t + 4.0), lobe = [1, 0.62, 0.34, 0.12, 0, 0, 0, 0, 0];
const TRUNK = 19 * 5 + 10 * 5, LIMBS = 12, LOBES = 36, PER = CARDS / LOBES, BODIES = 10;
class Model {
  constructor() { this.d = []; this.i = []; }
  get n() { return this.d.length / 12; }
  vert(p, ao, n, hue, q, kind) { this.d.push(p.x, p.y, p.z, ao, n.x, n.y, n.z, hue, q.x, q.y, q.z, kind); return this.n - 1; }
  tube(pts, radii, sides, flare = 0) {
    const first = this.n; let a = V(1, 0, 0), run = 0;
    pts.forEach((p, i) => {
      const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(); if (d.lengthSq() < 0.5) d.set(0, 1, 0);
      a = a.clone().addScaledVector(d, -a.dot(d)); if (a.lengthSq() < 1e-4) a.set(0, 0, 1); a.normalize(); const b = V().crossVectors(d, a);
      if (i) run += p.distanceTo(pts[i - 1]);
      for (let k = 0; k <= sides; k++) { const t = (k / sides) * 6.2832, n = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)), f = flare * lobe[i], root = 1 + f * nabieg(t), q = n.clone(); if (f) { const o = a.clone().multiplyScalar(-Math.sin(t)).addScaledVector(b, Math.cos(t)); q.addScaledVector(o, (-f * (nabieg(t + 0.05) - nabieg(t - 0.05))) / 0.1 / root).addScaledVector(d, Math.min(0.9, f * 1.6)).normalize(); } this.vert(p.clone().addScaledVector(n, radii[i] * root), 0.30 + 0.70 * Math.min(1, 1.5 - 1.7 * p.y), q, 0, V(k / sides, run + pts[0].y, 0), -1); }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) { const q = first + i * (sides + 1) + k, w = q + sides + 1; this.i.push(q, w, q + 1, q + 1, w, w + 1); }
  }
}
const ICO = new THREE.IcosahedronGeometry(1, 0), icoP = [], icoI = [];
for (let i = 0; i < 60; i++) { const v = V().fromBufferAttribute(ICO.attributes.position, i); let k = icoP.findIndex((q) => q.distanceTo(v) < 1e-3); if (k < 0) k = icoP.push(v) - 1; icoI.push(k); }

// Odmiany: ta sama lipa raz jest szersza u dołu, raz ma wyżej osadzoną i węższą koronę.
const variety = (S, v) => (v ? { ...S, t0: S.t0 * [1, 1.14, 0.92][v], r: S.r * [1, 0.92, 1.04][v], prof: (t) => S.prof(Math.max(0, t) ** [1, 0.80, 1.22][v]), up: S.up * [1, 1.25, 0.85][v] } : S);
function grow(S, order, v) {
  seed = 4000 + order * 77 + v * 1009;
  const H = 1 - S.t0, m = new Model(), index = {}, bend = V(rr(-0.03, 0.03), 0, rr(-0.03, 0.03)), axis = (y) => V(bend.x * Math.sin(y * 3), y, bend.z * Math.sin(y * 3));
  const env = (p) => { const t = Math.min(1, Math.max(0, (p.y - S.t0) / H)); return Math.hypot(p.x, p.z) / (S.r * Math.max(0.12, S.prof(t))); }; // 1 = na obrysie korony
  const limbs = [], lobes = [], top = S.conifer ? 0.97 : S.t0 + H * 0.66, R = S.trunk;
  for (let i = 0; i < LIMBS; i++) {
    const t = Math.min(0.96, (i + rr(0.25, 0.75)) / LIMBS), a = i * 2.399 + rr(-0.3, 0.3), reach = S.r * S.prof(t) * rr(0.62, 0.86), y1 = S.t0 + H * (0.05 + 0.88 * t);
    const end = axis(y1).add(V(Math.cos(a) * reach, 0, Math.sin(a) * reach)), y0 = Math.max(S.t0 * 0.80 + 0.02 * i, Math.min(top * 0.96, y1 - reach * S.up - 0.02)), from = axis(y0), mid = from.clone().lerp(end, 0.5); mid.y += (S.up > 1 ? -0.10 : 0.10) * reach;
    const across = V(-Math.sin(a), 0, Math.cos(a)), kink = reach * (0.05 + 0.03 * Math.sin(i * 5.1 + v)), at = (u) => { const p = from.clone().multiplyScalar((1 - u) ** 2).addScaledVector(mid, 2 * u * (1 - u)).addScaledVector(end, u * u), q = Math.sin(Math.min(1, u) * 6.2832) * kink; p.addScaledVector(across, i % 2 ? q : -q); p.y += Math.sin(Math.min(1, u) * 9.4248) * kink * 0.45; return p; }; // konar nie jest równym łukiem
    limbs.push({ at, r: R * (0.62 - 0.30 * t) });
    const size = S.r * S.k * (0.75 + 0.35 * S.prof(t)), side = V(-Math.sin(a), 0, Math.cos(a));
    lobes.push({ c: end, R: size * rr(0.88, 1.2), twig: null });
    for (const q of [-1, 1]) { const u = rr(0.50, 0.78), p = at(u), c = p.clone().addScaledVector(side, q * reach * rr(0.42, 0.72)); c.y += rr(-0.02, 0.05) * (S.up > 1 ? 1.6 : 1); lobes.push({ c, R: size * rr(0.72, 1.12), twig: at(u - 0.12), from: () => at(u - 0.12), limb: i }); }
  }
  const inner = (y) => { const t = Math.max(0, (y - S.t0) / H); return S.r * Math.max(0.12, S.prof(Math.min(1, t))) * 0.52 * (1 - THREE.MathUtils.smoothstep(t, 0.40, 0.80)); }; // promień pustego wnętrza korony
  for (const { c } of lobes) { const e = env(c), low = inner(c.y) * 1.25, d = Math.hypot(c.x, c.z) || 1e-3; if (e > 0.82) { const k = rr(0.66, 0.98) / e; c.x *= k; c.z *= k; } else if (d < low) { c.x *= low / d; c.z *= low / d; } c.y = Math.max(c.y, S.t0 + 0.05 + H * 0.13 * (1 - Math.min(1, Math.hypot(c.x, c.z) / (S.r * 0.85)))); }
  for (const l of lobes) if (l.from) l.twig = l.from(); // konary sięgają przesuniętych kęp
  // Karty: w każdej kępie rozłożone po kuli; ważność przeplata kępy, żeby korona rzedła równomiernie.
  const cards = [], shade = (p, dir) => { // kierunek i zacienienie liścia według głębokości w koronie
    const q = p.clone().sub(axis(S.t0 + H * 0.42)); q.set(q.x / S.r, q.y / (H * 0.56), q.z / S.r); const depth = Math.min(1.1, Math.max(env(p) * 0.9, q.length()));
    return { n: q.normalize().multiplyScalar(0.62).addScaledVector(dir, 0.62).add(V(0, 0.10, 0)).normalize(), ao: (0.10 + 0.90 * THREE.MathUtils.smoothstep(depth, 0.30, 1.05)) * (0.66 + 0.34 * (0.5 + 0.5 * dir.y)) };
  };
  for (let L = 0; L < LOBES; L++) for (let j = 0; j < PER; j++) {
    const i = L * PER + j, y = 1 - (2 * (((j * 0.7549 + L * 0.31) % 1) + 0.02)) / 1.04, a = 6.2832 * ((j * 0.5698 + L * 0.77) % 1), s = Math.sqrt(1 - y * y), dir = V(Math.cos(a) * s, y, Math.sin(a) * s); let p, plane, n, ao;
    if (S.conifer) {
      const t = 1 - Math.sqrt(1 - ((i * 0.6180) % 1) * 0.985), w = S.r * (1.02 - t), u = Math.sqrt(rr(0.25, 1.05)); dir.set(Math.cos(a), 0, Math.sin(a)); p = axis(S.t0 + H * t * 0.97).addScaledVector(dir, w * u); p.y -= w * u * 0.18;
      plane = V(dir.x * 0.5 + rr(-0.3, 0.3), 0.8, dir.z * 0.5 + rr(-0.3, 0.3)); n = V(dir.x, 0.5, dir.z); ao = 0.18 + 0.82 * u ** 2;
    } else {
      const lobe = lobes[L]; p = lobe.c.clone().addScaledVector(dir, lobe.R * rr(0.45, 1.05)); p.y -= lobe.R * 0.10; const lo = S.t0 + 0.02; if (p.y < lo) p.y = lo + (lo - p.y) * 0.3;
      { const over = env(p), rim = 0.86 + 0.30 * ((L * 0.618) % 1); if (over > rim) { const f = (rim + (over - rim) * 0.3) / over; p.x *= f; p.z *= f; } if (p.y > 0.985) p.y = 0.985; } // pojedyncze karty nie odstają od korony
      { // przy pniu i od spodu korona jest pusta: liście rosną na obrzeżu, więc z dołu widać konary
        const hollow = inner(p.y), rad = Math.hypot(p.x, p.z) || 1e-3;
        if (rad < hollow) { const f = (hollow * (0.80 + 0.30 * (rad / hollow))) / rad; p.x *= f; p.z *= f; }
        const arch = S.t0 + 0.02 + H * 0.13 * (1 - Math.min(1, Math.hypot(p.x, p.z) / (S.r * 0.85))); if (p.y < arch) p.y = arch + (arch - p.y) * 0.3;
      }
      const e = env(p), q = p.clone().sub(axis(S.t0 + H * 0.42)); q.set(q.x / S.r, q.y / (H * 0.56), q.z / S.r); const depth = Math.min(1.1, Math.max(e * 0.9, q.length()));
      plane = dir.clone().multiplyScalar(0.7).add(V(rr(-0.7, 0.7), rr(-0.35, 0.95), rr(-0.7, 0.7))); // gałązki układają się raczej płasko
      n = q.normalize().multiplyScalar(0.62).addScaledVector(dir, 0.62).add(V(rr(-0.14, 0.14), 0.10, rr(-0.14, 0.14)));
      ao = (0.10 + 0.90 * THREE.MathUtils.smoothstep(depth, 0.30, 1.05)) * (0.66 + 0.34 * (0.5 + 0.5 * dir.y));
    }
    cards.push({ p, plane: plane.normalize(), n: n.normalize(), ao, L, key: ((j * 0.6180 + L * 0.3819) % 1) + rand() * 0.02, size: rr(0.82, 1.2), roll: rand() * 6.283 });
  }
  cards.sort((a, b) => a.key - b.key).forEach((c, rank) => {
    const x = V(0, 1, 0).cross(c.plane); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); const y = V().crossVectors(c.plane, x), hue = rand() * 0.98, on = rank < CARDS * S.dens, co = Math.cos(c.roll) * c.size * S.s * 0.5, si = Math.sin(c.roll) * c.size * S.s * 0.5;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.vert(c.p, c.ao, c.n, hue + c.L, x.clone().multiplyScalar(i * co - j * si).addScaledVector(y, i * si + j * co), on ? rank / S.dens : 1e6);
  });
  // Drewno bliskie, dalekie i bryły cienia. Każdy model ma ten sam zestaw rur, więc wspólny indeks pasuje do wszystkich.
  const ys = [0, 0.008, 0.02, 0.042, S.t0 * 0.6], rs = [1.72, 1.36, 1.15, 1.04, 0.95], up = [S.t0 * 0.58, S.t0, S.t0 + (top - S.t0) * 0.35, S.t0 + (top - S.t0) * 0.7, top];
  m.tube(ys.map(axis), rs.map((r) => r * R), 18, S.conifer || R < 0.01 ? 0.10 : 0.42); // odziomek gęściej niż reszta pnia, bo stoi na wysokości oczu
  m.tube(up.map(axis), [0.945, 0.88, 0.64, 0.38, 0.12].map((r) => r * R), 9);
  for (const l of limbs) m.tube([0, 0.17, 0.34, 0.5, 0.67, 0.84, 1].map((u) => (S.conifer ? axis(0.1) : l.at(u))), [1, 0.84, 0.70, 0.56, 0.40, 0.22, 0].map((r) => (S.conifer ? 0 : r * l.r)), 5); // konar kończy się w kępie liści
  for (const l of lobes) if (l.twig) { const a = S.conifer ? axis(0.1) : l.twig, b = S.conifer ? a : l.c, d = b.clone().sub(a), L = d.length(), s = V(-d.z, 0, d.x).multiplyScalar(l.limb % 2 ? 0.16 : -0.16), on = (t, k) => a.clone().addScaledVector(d, t).addScaledVector(s, k).add(V(0, L * 0.12 * k, 0)); m.tube([a, on(0.34, 0.8), on(0.70, 0.8), b], [0.33, 0.24, 0.13, 0].map((r) => (S.conifer ? 0 : r * R)), 3); }
  index.near = m.i; m.i = [];
  m.tube([axis(0), axis(S.t0), axis(top * 0.85)], [R * 1.12, R * 0.9, R * 0.35], 4); for (let i = 0; i < LIMBS; i += 2) m.tube([limbs[i].at(0), limbs[i].at(0.6)], S.conifer ? [0, 0] : [limbs[i].r * 0.9, limbs[i].r * 0.4], 2);
  index.wood = m.i; m.i = []; const body = m.n; m.tube([axis(0), axis(top * 0.9)], [R * 0.9, R * 0.3], 4);
  for (let i = 0; i < BODIES; i++) {
    const l = lobes[Math.floor((i * LOBES) / BODIES)], t = (i + 0.5) / BODIES, c = S.conifer ? axis(S.t0 + H * t * 0.9) : l.c.clone().lerp(axis(S.t0 + H * 0.45), 0.16), r = S.conifer ? S.r * (1.05 - t) * 0.8 : l.R * 1.42, first = m.n;
    for (const q of icoP) m.vert(c.clone().add(V(q.x * r, q.y * (S.conifer ? 0.05 : r * 0.85), q.z * r)), 1, q, 0, V(0, 0, 0), -2); for (const k of icoI) m.i.push(first + k);
  }
  for (let i = body; i < m.n; i++) m.d[i * 12 + 11] = -2;
  index.body = m.i;
  return { data: m.d, index, bones: { limbs, lobes, axis, env, shade, S } };
}
const GROWN = SPECIES.flatMap((S, k) => Array.from({ length: VARS }, (_, v) => grow(variety(S, v), k, v))), HERO = heroModels(GROWN.map((g) => g.bones)), VERTS = GROWN[0].data.length / 12;
const modelTexture = (() => {
  const w = VERTS, h = 3 * GROWN.length, d = new Float32Array(w * h * 4);
  GROWN.forEach(({ data }, k) => { for (let v = 0; v < VERTS; v++) for (let q = 0; q < 3; q++) for (let c = 0; c < 4; c++) d[((3 * k + q) * w + v) * 4 + c] = data[v * 12 + q * 4 + c]; });
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
})();
export const models = { GROWN, HERO, SPECIES, VARS, CARDS, TRUNK }; // dla scripts/drzewa-test.mjs
const BODY = GROWN[0].index.body.length; // na początku indeksu bryły cienia; kolor ich nie rysuje, a mapa cieni rysuje tylko je
const GEOMETRY = (() => { // [bliski, daleki, najdalszy]
  const I = GROWN[0].index;
  const blank = new THREE.BufferAttribute(new Uint8Array(VERTS * 3), 3), quads = (n) => { const i = []; for (let k = 0; k < n; k++) i.push(4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3); return i; };
  return [[...quads(CARDS), ...I.near], [...I.body, ...quads(FAR), ...I.wood], [...I.body, ...quads(DIST), ...I.wood]].map((i, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', blank); g.setAttribute('normal', blank); g.setIndex(i); if (k) g.setDrawRange(BODY, Infinity); g.boundingSphere = new THREE.Sphere(V(0, 0.5, 0), 0.8); return g; });
})();

// ---------- materiały ----------
const uTreeLod = { value: new THREE.Vector4(0, 0, 0, -1) }; // środek i promień strefy pełnych modeli
let reach = 1; const uTreeK = { value: 1 }; // mnożnik wszystkich zasięgów drzew (opcje graficzne) i jego odwrotność w shaderze
export function setTrees(k) { reach = k; uTreeK.value = 1 / k; dirty = true; }
const lin = (c) => { const q = new THREE.Color(c); return `vec3(${q.r.toFixed(4)}, ${q.g.toFixed(4)}, ${q.b.toFixed(4)})`; }, N = SPECIES.length, arr = (type, f) => `const ${type} ${f[0]}[${N}] = ${type}[${N}](${SPECIES.map(f[1]).join(', ')});`;
const READ = `
  uniform highp sampler2D tModel; uniform float uTime, uTreeK; uniform vec4 uTreeLod;
  ${arr('float', ['S_R', (s) => s.r.toFixed(3)])}
  float tHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // k = numer modelu: gatunek razy liczba odmian plus odmiana (mk z HEAD)
  vec4 model(int k, int row){ return texelFetch(tModel, ivec2(gl_VertexID, 3 * k + row), 0); }
  // Każdy egzemplarz ma trochę inny kształt: wybrzuszenia korony, pochylenie, kołysanie.
  vec3 shaped(vec3 p, float r, float ph, vec2 o){
    float a = ph * 6.2832, k = smoothstep(0.16, 0.5, p.y), sw = sin(uTime * 0.9 + a * 5.) + 0.5 * sin(uTime * 2.1 + a * 9.); vec2 q = p.xz / r, d = vec2(cos(a), sin(a)), e = vec2(cos(a * 7.), sin(a * 7.)); float m = dot(q, e);
    p.xz *= 1. + k * clamp(0.17 * dot(q, d) + 0.14 * (2. * m * m - dot(q, q)), -0.26, 0.26); p.y += k * 0.05 * dot(q, e.yx); p.xz += e.yx * 0.05 * p.y * p.y + vec2(0.75, 0.6) * sw * 0.0042 * p.y * p.y; return p; }`;
const HEAD = `int kind = int(instanceColor.x * 0.25); vec3 org = instanceMatrix[3].xyz; float ph = fract(dot(org.xz, vec2(0.1371, 0.2193))); int mk = kind * ${VARS} + min(int(fract(ph * 91.7) * ${VARS}.), ${VARS - 1});`;
// Cień na liściach: dwie próbki zamiast kilkunastu z light.js (krawędź i tak ginie między liśćmi). Liść odwrócony od słońca też dostaje
// cień, bo prześwieca. Kod światła bierzemy dopiero przy kompilacji, gdy light.js podmienił już fragmenty three.js.
const LEAF_SUN = `
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1 && defined(SHADOWMAP_TYPE_PCF)
    float leafSun(){
      if (kwSunDir.w > 0.5 || kwShade.y < -0.5) return 1.; // nocą i przy wyłączonych cieniach map nie ma
      vec2 d = vec2(0.80, 0.60); vec3 a = vDirectionalShadowCoord[0].xyz, b = vDirectionalShadowCoord[1].xyz; vec2 q = abs(b.xy - 0.5);
      if (kwShade.y > 0.5 && max(q.x, q.y) < 0.48) return 0.5 * (kwTap(directionalShadowMap[1], b, d * 0.30, kwRight.w, vec2(0.), 0.7) + kwTap(directionalShadowMap[1], b, -d * 0.12, kwRight.w, vec2(0.), 0.7));
      if (min(min(a.x, a.y), min(1. - a.x, 1. - a.y)) < 0.) return 1.;
      return 0.5 * (kwTap(directionalShadowMap[0], a, d * 0.60, kwUp.w, vec2(0.), 0.7) + kwTap(directionalShadowMap[0], a, -d * 0.25, kwUp.w, vec2(0.), 0.7));
    }
  #endif`;
const FALLEN = AUTUMN(N, SPECIES.map((s) => (FALL[s.name] ? lin(FALL[s.name]) : 'vec3(-1.)'))), HG = heroGLSL(HERO, SPECIES.map((s) => s.name));
// mode: 'far' z daleka, 'near' do ok. 62 m, 'hero' = same pędy i gałązki tuż przy graczu; wszystkie trzy mają wspólne światło i barwy.
function makeMaterial(mode) {
  const far = mode === 'far', hero = mode === 'hero';
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, shadowSide: THREE.BackSide, alphaTest: 0.5, alphaToCoverage: true });
  m.customProgramCacheKey = () => `tree-${mode}-10`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms, season, far ? {} : { uHero, ...(hero ? { ...sprigUniforms, tHero: { value: HERO.tex } } : leafUniforms) }, { uTime: worldUniforms.uTime, uTreeLod, uTreeK, tFoliage: { value: foliageAtlas() }, tModel: { value: modelTexture } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        ${READ} varying vec3 tTint; varying vec4 tLeaf; varying vec2 tUv; varying vec3 tPos; varying float tFine; ${FALLEN} ${far ? '' : `${CLEAR} ${SHARE} varying vec2 tFoto; ${hero ? HG.common : `uniform float uLeafIn; ${LEAVES_GLSL}`}`}
        ${arr('vec3', ['S_TINT', (s) => lin(s.tint)])} ${arr('vec3', ['S_BARK', (s) => lin(s.bark[0])])} ${arr('vec4', ['S_UV', (s) => `vec4(${tileUV(s.tile).map((v) => v.toFixed(5)).join(', ')})`])} ${arr('float', ['S_KIND', (s) => `${s.bark[1]}.`])}`)
      .replace('#include <beginnormal_vertex>', hero ? HEAD + HG.normal : `${HEAD}
        vec4 q2 = model(mk, 2), q0 = vec4(0.), q1 = vec4(0., 1., 0., 0.); float D = distance(org, cameraPosition) * uTreeK, grow = 0.; vec4 mid = viewMatrix * vec4(org + vec3(0., 0.55 * length(instanceMatrix[1].xyz), 0.), 1.); float rad = 0.62 * length(instanceMatrix[1].xyz) + 1.; vec2 lens = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
        bool gone = ${far ? 'distance(org, uTreeLod.xyz) < uTreeLod.w || ' : ''}mid.z > rad || any(greaterThan(abs(mid.xy) * lens, vec2(max(-mid.z, 0.)) + rad * sqrt(1. + lens * lens))), card = q2.w > -0.5;
        if (card && !gone) { // ile kart zostaje w tej odległości i o ile rosną
          float n = ${CARDS}. * pow(${(FAR / CARDS).toFixed(4)}, clamp((D - 21.) / ${(NEAR - 8 - 21).toFixed(1)}, 0., 1.)) * pow(${(DIST / FAR).toFixed(4)}, clamp((D - 105.) / ${(DIST_AT - 8 - 105).toFixed(1)}, 0., 1.));
          grow = clamp((n - q2.w) / (0.14 * n), 0., 1.) * pow(${CARDS}. / n, 0.45); ${far ? '' : `if (kind != ${K.iglak}) grow *= clamp(((1. - sprigs(D)) * 1.15 - q2.w / n) / 0.15, 0., 1.);`} gone = gone || grow <= 0. || q2.w > ${CARDS}. * (1. - 0.38 * uAutumn); // blisko karty ustępują pędom
        }
        if (!gone) { q0 = model(mk, 0); q1 = model(mk, 1); if (card && tHash(vec2(floor(q1.w), floor(ph * 911.))) < 0.07) gone = true; } // brakujące kępy
        vec3 objectNormal = q1.xyz;`)
      .replace('#include <begin_vertex>', `${hero ? `${HG.position} vec4 q0 = h0, q1 = h1;` : `
        vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), transformed = shaped(q0.xyz, S_R[kind], ph, org.xz); float hue = fract(q1.w);
        float bough = tHash(vec2(floor(q1.w) * 1.7, floor(ph * 911.) + 3.));`} // każda gałąź ma własny odcień: od chłodnego i ciemnego po żółtawy, wierzchołek jaśniejszy
        tTint = card ? S_TINT[kind] * vec3(instanceColor.x - 4. * float(kind), instanceColor.yz) * mix(vec3(0.74, 0.86, 0.96), vec3(1.34, 1.17, 0.84), bough) * (0.88 + 0.26 * smoothstep(0.35, 0.95, q0.y)) : S_BARK[kind] * (0.85 + 0.3 * ph);
        ${hero ? 'if (!card) tTint *= 0.82;' : `if (card) {
          int c = gl_VertexID & 3; vec4 r = S_UV[kind]; tUv = vec2(c == 0 || c == 3 ? r.x : r.z, c < 2 ? r.y : r.w); float w = sin(uTime * (2.2 + hue * 1.5) + hue * 40. + ph * 9.);
          transformed += (q2.xyz * grow * sqrt(size.y / 12.) + vec3(0.7, 1., -0.6) * w * 0.022 + vec3(0.5, 0.3, 0.4) * sin(uTime * 5. + float(c) * 1.6 + hue * 50.) * 0.010) / size;
          float foot = transformed.y * size.y, lim = 2.7; ${far ? '' : 'lim = mix(clearAt((mat3(instanceMatrix) * vec3(transformed.x, 0., transformed.z)).xz), lim, smoothstep(48., 60., D));'} if (kind != ${K.iglak} && foot < lim) transformed.y = (lim - (lim - foot) * 0.12) / size.y; // skrajnia nad chodnikiem i jezdnią
        } else { tUv = vec2(q2.x, q2.y * size.y);
          ${far ? '' : `if (gl_VertexID >= ${CARDS * 4 + TRUNK} && kind != ${K.iglak} && D < 60.) { vec2 away = (mat3(instanceMatrix) * vec3(transformed.x, 0., transformed.z)).xz; float foot = transformed.y * size.y; transformed.y = mix(foot, raised(foot, clearAt(away)), smoothstep(0.35, 1.6, length(away)) * (1. - smoothstep(48., 60., D))) / size.y; }`}
        }`}
        ${NEW_LOOK ? `if (card) { // drzewa nie są z jednej farby: każde ma własny odcień, od szarozielonego po oliwkowy i przyżółcony, a kępy w koronie różnią się między sobą
          float self = tHash(vec2(floor(ph * 911.), 17.)), clump = tHash(vec2(floor(${hero ? 'id * 511.' : 'q1.w'}) * 0.7 + 5., floor(ph * 911.) + 29.)); tTint = mix(vec3(dot(tTint, vec3(0.30, 0.60, 0.10))), tTint, 0.80);
          tTint *= mix(mix(vec3(0.86, 0.93, 1.06), vec3(1.0), smoothstep(0., 0.5, self)), vec3(1.24, 1.03, 0.76), smoothstep(0.5, 1., self)) * mix(0.72, 1.22, clump); }` : ''}
        if (card) tTint = fallen(tTint, kind, tHash(vec2(floor(ph * 911.), 17.)), bough);
        tLeaf = vec4(${hero ? 'card ? h0.w : h2.w' : 'q0.w'}, hue, S_KIND[kind], card ? 1. : 0.); tFine = step(fract(hue * 57.), max(0.6, (D - 20.) / 28.)); // urosłe karty kolejno przechodzą na drobniejszy wzór, więc liść nie rośnie razem z kartą`)
      .replace('#include <project_vertex>', `#include <project_vertex>\ntPos = (instanceMatrix * vec4(transformed, 1.)).xyz; ${far ? '' : hero ? 'tFoto = vec2(card ? 0. : -2., smoothstep(0.05, 0.6, share));' : `{ float pole = kind == ${K.iglak} ? -1. : kind == ${K.lipa} || kind == ${K.topola} ? 0. : kind == ${K.klon} || kind == ${K.platan} || kind == ${K.kasztan} ? 1. : 2.; tFoto = vec2(uLeafIn < 0.5 || leafZone(org.xz) < 0.5 ? -2. : pole, 1. - smoothstep(30., 56., D)); if (tFoto.x > -0.5) tFine = step(fract(hue * 57.), max(0.3, (D - 20.) / 28.)); }`} if (gone) gl_Position = vec4(2., 2., 2., 1.);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D tFoliage; varying vec3 tTint; varying vec4 tLeaf; varying vec2 tUv; varying vec3 tPos; varying float tFine; ${NOISE}${far ? '' : `${TEX_GLSL} varying vec2 tFoto; uniform sampler2D ${hero ? 'tSprig' : 'tLeaves'};`}`)
      .replace('#include <color_fragment>', `
        bool leaf = tLeaf.w > 0.5; float ao = tLeaf.x, bump = 0.; vec2 grain = vec2(0.); vec2 au = tUv * vec2(${COLS}., ${ROWS}.), ac = floor(au), as = au - ac;
        if (tFine > 0.5) as = clamp(abs(mod(as * 2., 2.) - 1.), 0.012, 0.988); // odbicie lustrzane 2 × 2, bez szwów
        vec4 lf; ${hero ? 'bool foto = leaf; if (leaf) lf = texture2D(tSprig, tUv, -0.35); else' : far ? '' : 'bool foto = tFoto.x > -0.5; if (foto) { vec2 fu = vec2((tFoto.x + as.x) / 3., as.y); lf = texture2D(tLeaves, fu, 0.6); } else'} // przy wzorcowym odcinku liście ze zdjęć (leaves.js)
          lf = texture2D(tFoliage, (ac + as) / vec2(${COLS}., ${ROWS}.));
        if (leaf) {
          ${far ? '' : `lf.a *= smoothstep(${hero ? '0.30, 0.85' : '0.7, 1.8'}, distance(tPos, cameraPosition)); // karty tuż przy oku znikają`}
          vec3 fn = cross(dFdx(vViewPosition), dFdy(vViewPosition)); // karta widziana z boku zanika, zamiast rysować smugę
          lf.a *= smoothstep(${hero ? '0.05, 0.20' : '0.16, 0.46'}, abs(dot(normalize(fn), normalize(vViewPosition)))); if (lf.a < 0.02) discard;
          diffuseColor = vec4(tTint * (0.27 + 1.14 * lf.r), lf.a); float pale = smoothstep(0.86, 0.95, lf.g);
          diffuseColor.rgb *= mix(vec3(0.84, 0.95, 1.12), vec3(1.08, 1.02, 0.88), lf.g * 0.5 + tLeaf.y * 0.5); // liście chłodniejsze i żółtsze
${proba('liscie') ? '          diffuseColor.rgb *= mix(vec3(0.78, 0.88, 0.96), vec3(1.34, 1.16, 0.70), smoothstep(0.15, 0.85, lf.b * 0.6 + tLeaf.y * 0.4)); // każdy liść ma własny odcień, od ciemnej zieleni po żółtawą\n' : ''}          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.31, 0.13) * lf.r, pale * 0.75); // kwiaty lipy
        } else {
          float near = 1. - smoothstep(0.010, 0.045, length(fwidth(tPos))${far ? '' : ' * (tFoto.x > -1.5 ? 0.5 : 1.)'}), y = tUv.y; diffuseColor.rgb = tTint * mix(0.62, 1., smoothstep(0., 0.45, y))${far ? '' : ' * (tFoto.x > -1.5 ? mix(1., 0.84, tFoto.y) : 1.)'}; diffuseColor.a = 1.; // u podstawy ciemniej i wilgotno
          ${far ? '' : `if (near > 0.) { // faktura kory tylko tam, gdzie ją widać
            float a = tUv.x * 6.2832, tone = 1.; vec2 c = vec2(cos(a), sin(a)); vec3 col = vec3(1.); float big = nVal3(vec3(c * 0.9, y * 0.8 + ao * 3.));
            if (tLeaf.z < 0.5) { // drobne, poprzerywane bruzdy; szara kora, u dołu trochę glonów
              float w = nVal3(vec3(c * 3., y * 3.)) * 1.6, f = nVal3(vec3(c * 8.5 + w, y * 3.4 + w * 1.3)) * 0.68 + nVal3(vec3(c * 19., y * 11. + w)) * 0.32; bump = smoothstep(0.42, 0.98, 1. - abs(f * 2. - 1.));
              tone = (1.12 - 0.40 * bump) * (0.84 + 0.32 * big) * (0.93 + 0.14 * nVal3(vec3(c * 34., y * 30.))); bump *= -0.007; col = mix(col, vec3(0.80, 1.02, 0.66), 0.45 * smoothstep(0.50, 0.80, big) * smoothstep(2.6, 0.2, y)); } // podłużne bruzdy i glony
            else if (tLeaf.z < 1.5) { float f = nVal3(vec3(c * 1.8, y * 2.4)) * 0.65 + nVal3(vec3(c * 4., y * 5.)) * 0.35; col = f > 0.56 ? vec3(1.18, 1.15, 0.98) : f > 0.43 ? vec3(0.80, 0.83, 0.70) : vec3(0.50, 0.49, 0.42); bump = floor(f * 7.) * 0.0012; } // łaty platana
            else if (tLeaf.z < 2.5) tone = 0.82 + 0.30 * big + 0.14 * nVal3(vec3(c * 1.5, y * 26.));
            else { float f = nVal3(vec3(c * 3.4, y * 9.)); tone = 0.62 + 0.75 * f; bump = f * 0.010; }
            if ((tLeaf.z < 0.5 || (tFoto.x > -1.5 && tLeaf.z > 1.5 && tLeaf.z < 2.5)) && uTexIn > 0. && uTex > 0.) { // spękana kora z tekstury: jeden kafel na obwód pnia
              vec2 dx = dFdx(tUv), dy = dFdy(tUv); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); vec2 gx = vec2(dx.x, -dx.y * TEX_M[${TEX.kora}]), gy = vec2(dy.x, -dy.y * TEX_M[${TEX.kora}]);
              // Zmienność co 0,5–1 m: bruzdy skręcają, w plamach przechodzą w inny fragment kory, raz są głębsze, raz prawie gładkie.
              float wob = nVal3(vec3(c * 0.7 + 3., y * 1.7)) - 0.5, spot = nVal3(vec3(c * 0.9 + 9., y * 1.15)), wear = nVal3(vec3(c * 1.3 + 21., y * 2.1)); vec2 at = vec2(tUv.x + ao * 3. + wob * 0.24, -y * TEX_M[${TEX.kora}] + wob * 0.18);
              vec4 t = texUnpack(mix(textureGrad(tMat, vec3(at, ${TEX.kora}.), gx, gy), textureGrad(tMat, vec3(at * vec2(1., 0.62) + vec2(0.41, 0.27), ${TEX.kora}.), gx, gy), smoothstep(0.40, 0.60, spot)));
              float deep = (tLeaf.z > 0.5 ? 0.35 : tFoto.x > -1.5 ? 1.15 : 0.8) * mix(0.50, 1.25, smoothstep(0.25, 0.75, wear)); tone = mix(tone, max(0.2, mix(1., t.x, deep)) * (0.84 + 0.32 * big) * mix(0.86, 1.12, spot), texOn()); bump *= 1. - texOn(); vec2 q = vec2(1.2, -1.); grain = -vec2(dot(t.yz, dx * q), dot(t.yz, dy * q)) * 0.7 * deep * texOn(); } // rzeźba z normalnej tekstury: różnice jasności między pikselami dawały kratkę 2 × 2
            diffuseColor.rgb *= mix(vec3(0.94), col * tone, near);
          }`}
        }`)
      // Normalne kuliste: bez odwracania na tylnej stronie karty, inaczej korona migocze jasnym i ciemnym. Każdy liść jest odrobinę inaczej pochylony (B w atlasie).
      .replace('#include <normal_fragment_begin>', `vec3 normal = normalize(vNormal);
        if (leaf) normal = normalize(normal + (lf.b - 0.5) * 1.5 * vec3(tLeaf.y - 0.5, 0.75, 0.5 - tLeaf.y));
        ${far ? '' : 'else' } ${far ? '' : `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1), l = (1. - smoothstep(0.01, 0.04, length(sx) + length(sy))) * (1. - smoothstep(0.05, 0.16, length(fwidth(vec2(cos(tUv.x * 6.2832), sin(tUv.x * 6.2832)))))) * smoothstep(0.15, 0.50, abs(dot(normal, normalize(vViewPosition)))); normal = normalize(abs(det) * normal - sign(det) * ((dFdx(bump) + grain.x) * r1 + (dFdy(bump) + grain.y) * r2) * l); }`}
        vec3 nonPerturbedNormal = normal;`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${LEAF_SUN}`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('kwLit = kwSun(kwN)', 'kwLit = leaf ? leafSun() : kwSun(kwN)').replace('= kwAmbient(kwP, kwN)', '= leaf ? kwFoliage(kwP) * vec3(1.04, 1.07, 0.90) : kwAmbient(kwP, kwN)'))
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= leaf ? 0.34 + 0.86 * ao : ao;
        ${far ? '' : `if (leaf && foto) { // cień jaśniejszy i niejednolity: światło nieba przechodzi przez blaszki, a gałązki mają własny odcień
          reflectedLight.indirectDiffuse *= mix(vec3(1.), mix(vec3(0.98, 1.08, 1.08), vec3(1.46, 1.34, 0.80), tLeaf.y) * (1.12 + 0.38 * (1. - ao)) * (0.42 + 0.95 * lf.r), tFoto.y);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * kwSkyLight.rgb * vec3(0.95, 1., 0.35) * (0.10 + 0.14 * ao) * lf.r * tFoto.y; }`}
        if (leaf) {
          float nl = dot(normal, directLight.direction), soft = saturate((nl + 0.45) / 1.45) - saturate(nl), back = saturate(dot(-geometryViewDir, directLight.direction));
          float thru = 0.30 * saturate(0.7 - nl) + 0.55 * pow(back, 3.) + 0.9 * pow(back, 14.); // słońce prześwitujące przez liście
${proba('liscie') ? `          { // prześwit zależny od nachylenia liścia i jego grubości (pomysł: SubsurfaceScatteringShader z three.js, MIT, i model podpowierzchniowy Filamentu, Apache 2.0)
            float thin = 0.45 + 1.05 * lf.r, through = saturate(dot(-geometryViewDir, normalize(directLight.direction + normal * 0.45))); thru += thin * (0.60 * through * through * through + 0.30 * saturate(-nl)); }
` : ''}          float under = smoothstep(0.05, 0.75, normalize(tPos - cameraPosition).y); // patrząc w górę widać światło nieba i słońca przechodzące przez blaszki
          reflectedLight.indirectDiffuse += diffuseColor.rgb * kwSkyLight.rgb * vec3(0.85, 1., 0.42) * under * (0.05 + 0.30 * ao) * (0.35 + 0.9 * lf.r);
          reflectedLight.directDiffuse *= mix(1., ao, 0.6);
          thru += 0.30 * under; ${far ? '' : 'if (foto) thru *= mix(1., 0.55 + 1.15 * lf.r, tFoto.y); // jasne nerwy i ciemniejsza blaszka pod słońce'}
          reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb) * ao * (soft * 0.5 + thru * vec3(1.15, 1.25, 0.42));
          reflectedLight.directDiffuse += directLight.color * pow(saturate(dot(normal, normalize(directLight.direction + geometryViewDir))), 18.) * 0.020 * lf.r * ao; // połysk blaszek
          ${hero ? `{ // każda blaszka oświetlona z osobna: strona od słońca jasna, pod światło żółtozielona z ciemniejszymi brzegami
            vec3 gf = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); gf *= sign(dot(gf, geometryViewDir) + 1e-5); gf = normalize(gf + (lf.b - 0.5) * 0.9 * normal); float s = dot(gf, directLight.direction);
            vec3 lit = vec3(0.95 * max(s, 0.)) + vec3(1.10, 1.30, 0.34) * max(-s, 0.) * (0.45 + 0.75 * lf.r) * (1. + 0.9 * back * back);
            reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, directLight.color * BRDF_Lambert(diffuseColor.rgb) * lit * mix(0.45, 1., ao), 0.62 * tFoto.y); }` : ''}
        }`);
  };
  return m;
}
const nearMaterial = makeMaterial('near'), farMaterial = makeMaterial('far'), heroMaterial = makeMaterial('hero');
// Do mapy cieni trafiają tylko bryły cienia, z dziurami między liśćmi: stąd plamy światła na chodniku.
const depthMaterial = new THREE.MeshDepthMaterial();
depthMaterial.customProgramCacheKey = () => 'tree-shadow';
depthMaterial.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, { uTime: worldUniforms.uTime, uTreeLod, uTreeK, tModel: { value: modelTexture }, tGrain: GRASS_UNIFORMS.tGrain });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${READ} varying vec4 dPos;`)
    .replace('#include <begin_vertex>', `${HEAD} float type = model(mk, 2).w; bool gone = type > -1.5; vec4 q0 = vec4(0.); if (!gone) q0 = model(mk, 0); vec3 transformed = shaped(q0.xyz, S_R[kind], ph, org.xz);`)
    .replace('#include <project_vertex>', '#include <project_vertex>\ndPos = vec4((instanceMatrix * vec4(transformed, 1.)).xyz, q0.w); if (gone) gl_Position = vec4(2., 2., 2., 1.);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 dPos; uniform sampler2D tGrain;`)
    .replace('void main() {', 'void main() {\nif (dPos.w > 0.999 && textureLod(tGrain, (dPos.xz + dPos.y * vec2(0.62, 0.38)) * 0.030, 0.).r * 0.6 + textureLod(tGrain, (dPos.zx - dPos.y * vec2(0.41, 0.57)) * 0.085, 0.).r * 0.4 > 0.52) discard;');
};

// ---------- egzemplarze ----------
// Pełne modele wokół kamery. Zbiór wybieramy po przejściu paru metrów; liczba i strefa zmieniają się klatkę później,
// razem z buforem na karcie graficznej, dlatego podmiana modelu bliskiego na daleki jest niewidoczna.
const all = { m: [], c: [] };
let nearMesh = null, heroMesh = null, pits = null, dirty = true, pending = null, reachNow = REACH;
const last = new THREE.Vector3(1e9, 0, 0);
function refill(camera) {
  if (pending) { nearMesh.count = pending.n; heroMesh.count = pending.h; pits.count = pending.p; reachNow = pending.reach; uTreeLod.value.copy(pending.zone); pending = null; }
  const U = uHero.value, on = sprigs.ready && reach >= 0.5 ? 1 : 0; U.y += Math.max(-0.02, Math.min(0.02, on - U.y)); U.x += (reachNow - U.x) * 0.12; // pędy pojawiają się i zmieniają zasięg płynnie; w ustawieniu „proste” ich nie ma
  const e = camera.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
  if (!dirty && Math.hypot(x - last.x, y - last.y, z - last.z) < 5) return;
  dirty = false; last.set(x, y, z);
  const { m, c } = all, M = nearMesh.instanceMatrix, C = nearMesh.instanceColor, cap = M.count, near = [], R = NEAR * reach; let n = 0;
  for (let i = 0; i < m.length; i += 16) { const d = Math.hypot(m[i + 12] - x, y, m[i + 14] - z); if (d < R) near.push([d, i]); }
  near.sort((a, b) => a[0] - b[0]); // od najbliższych: zasłonięte liście odpadają na teście głębi
  for (const [, i] of near) { if (n >= cap) break; const t = (i / 16) * 3;
    for (let q = 0; q < 16; q++) M.array[n * 16 + q] = m[i + q];
    for (let q = 0; q < 3; q++) C.array[n * 3 + q] = c[t + q];
    n++;
  }
  // Pędy dla najbliższych drzew. Gdy w parku jest ich więcej niż MOST, zasięg maleje tak, by żadne pominięte się w nim nie znalazło.
  const HM = heroMesh.instanceMatrix, HC = heroMesh.instanceColor, wide = REACH * reach + 6; let h = 0, p = 0;
  for (const [d, i] of near) { if (h >= MOST || d > wide || reach < 0.5) break; if (Math.floor(c[(i / 16) * 3] / 4) === K.iglak) continue; for (let q = 0; q < 16; q++) HM.array[h * 16 + q] = m[i + q]; for (let q = 0; q < 3; q++) HC.array[h * 3 + q] = c[(i / 16) * 3 + q]; roomAt(i / 16, heroRoom.array, h * 4); h++; }
  const rest = h >= MOST ? near.filter(([, i]) => Math.floor(c[(i / 16) * 3] / 4) !== K.iglak)[MOST]?.[0] ?? 1e3 : 1e3, target = Math.max(8, Math.min(REACH, (rest - 10.5) / reach));
  for (let k = 0; k < n; k++) roomAt(near[k][1] / 16, nearRoom.array, k * 4);
  for (const [d, i] of near) { if (p >= PITS || d > 58) break; if (pitAt(i / 16, pits.instanceMatrix.array, p * 16)) p++; }
  for (const [a, size] of [[HM, h * 16], [HC, h * 3], [heroRoom, h * 4], [nearRoom, n * 4], [pits.instanceMatrix, p * 16]]) { a.clearUpdateRanges(); a.addUpdateRange(0, size); a.needsUpdate = true; }
  M.clearUpdateRanges(); C.clearUpdateRanges(); M.addUpdateRange(0, n * 16); C.addUpdateRange(0, n * 3); M.needsUpdate = C.needsUpdate = true;
  loadLeaves(); loadSprigs(); pending = { n, h, p, reach: target, zone: new THREE.Vector4(x, 0, z, Math.sqrt(Math.max(0, R * R - y * y))) };
}
// Miejsce wokół pnia: krawędzie jezdni i torów z kafli, które już powstały. Wynik pamiętamy, dopóki nie przybędzie kafli.
const PITS = 160, heroRoom = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), nearRoom = new THREE.InstancedBufferAttribute(new Float32Array(3600), 4), streets = new Map(), rooms = new Map();
const cellOf = (i, j) => i * 100003 + j;
function addStreets(tile) {
  const add = (flat, half) => { const p = unpack(flat); for (let k = 1; k < p.length; k++) {
    const [ax, az] = p[k - 1], [bx, bz] = p[k], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6)); // krótkie odcinki, więc każdy leży w jednym polu 8 m
    for (let q = 0; q < n; q++) { const s = [ax + ((bx - ax) * q) / n, az + ((bz - az) * q) / n, ax + ((bx - ax) * (q + 1)) / n, az + ((bz - az) * (q + 1)) / n, half], key = cellOf(Math.floor((s[0] + s[2]) / 16), Math.floor((s[1] + s[3]) / 16)); if (!streets.has(key)) streets.set(key, []); streets.get(key).push(s); }
  } };
  for (const r of tile.roads ?? []) if (!r.up) add(r.p, r.w / 200); for (const r of tile.rails ?? []) add(r, 1.4); rooms.clear();
}
function roomOf(t) {
  let e = rooms.get(t); if (e) return e; const x = all.m[t * 16 + 12], z = all.m[t * 16 + 14], i = Math.floor(x / 8), j = Math.floor(z / 8), found = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const [ax, az, bx, bz, half] of streets.get(cellOf(i + a, j + b)) ?? []) {
    const ux = bx - ax, uz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), dx = ax + ux * k - x, dz = az + uz * k - z, L = Math.hypot(dx, dz); if (L - half < 11) found.push([L - half, Math.atan2(dz, dx)]);
  }
  found.sort((a, b) => a[0] - b[0]); const one = found[0], two = one && found.find((f) => Math.cos(f[1] - one[1]) < 0.3); // druga jezdnia po przeciwnej stronie, np. na pasie rozdziału
  e = [one?.[1] ?? 0, one?.[0] ?? 1e3, two?.[1] ?? 0, two?.[0] ?? 1e3]; e.pit = null; rooms.set(t, e); return e;
}
function roomAt(t, out, o) { const e = roomOf(t); for (let q = 0; q < 4; q++) out[o + q] = e[q]; }
// Misa ziemi: tylko w bruku, poza jezdnią i poza placem Centralnym, gdzie drzewa mają własne kręgi i skrzynie.
function pitAt(t, out, o) {
  const e = roomOf(t), x = all.m[t * 16 + 12], z = all.m[t * 16 + 14];
  if (e.pit === null) { const soft = (a, b) => isLawn(x + a, z + b) || isBed(x + a, z + b); e.pit = Math.min(e[1], e[3]) > PIT * 0.9 && Math.hypot(x - YOUNG.x, z - YOUNG.z) > YOUNG.all && !soft(0, 0) && !soft(1, 1) && !soft(-1, 1) && !soft(1, -1) && !soft(-1, -1); }
  if (!e.pit) return false; const k = PIT * (all.m[t * 16 + 5] > 13 ? 1.2 : 1), a = e[1] < 1e2 ? e[0] : 0, s = Math.min(k, Math.min(e[1], e[3]) - 0.05), q = [Math.cos(a) * s, 0, Math.sin(a) * s, 0, 0, 1, 0, 0, -Math.sin(a) * s, 0, Math.cos(a) * s, 0, x, 0, z, 1]; for (let i = 0; i < 16; i++) out[o + i] = q[i]; return true;
}
// Drzewo rosnące najbliżej punktu, z kafli już zbudowanych: null albo { name, kind, x, z, h, crown, tint }; h i crown (promień) w metrach, tint liniowo razem z odcieniem egzemplarza.
const places = new Map(); let placed = 0;
export function treeAt(x, z, r = 6) {
  for (; placed < all.m.length / 16; placed++) { const k = cellOf(Math.floor(all.m[placed * 16 + 12] / 8), Math.floor(all.m[placed * 16 + 14] / 8)); if (!places.has(k)) places.set(k, []); places.get(k).push(placed); }
  let best = -1, d = r; const n = Math.ceil(r / 8), i = Math.floor(x / 8), j = Math.floor(z / 8);
  for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const t of places.get(cellOf(i + a, j + b)) ?? []) { const q = Math.hypot(all.m[t * 16 + 12] - x, all.m[t * 16 + 14] - z); if (q < d) { d = q; best = t; } }
  if (best < 0) return null; const m = best * 16, [cr, cg, cb] = all.c.slice(best * 3, best * 3 + 3), kind = Math.floor(cr / 4), S = SPECIES[kind], tint = new THREE.Color(S.tint); tint.r *= cr - 4 * kind; tint.g *= cg; tint.b *= cb;
  return { name: S.name, kind, x: all.m[m + 12], z: all.m[m + 14], h: all.m[m + 5], crown: Math.hypot(all.m[m], all.m[m + 2]) * S.r, tint };
}
function makeHero() {
  const m = heroMesh = new THREE.InstancedMesh(HERO.geometry, heroMaterial, MOST); m.geometry.setAttribute('aDrzewo', heroRoom); heroRoom.setUsage(THREE.DynamicDrawUsage);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.name = 'drzewa tuż'; return m;
}
function makeNear() {
  GEOMETRY[0].setAttribute('aDrzewo', nearRoom); nearRoom.setUsage(THREE.DynamicDrawUsage); pits = pitMesh(PITS);
  const m = nearMesh = new THREE.InstancedMesh(GEOMETRY[0], nearMaterial, 900);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(2700), 3);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.name = 'drzewa blisko';
  m.onBeforeRender = (r, s, camera) => refill(camera);
  return m;
}

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
// Gatunki znane z OSM (© OpenStreetMap contributors), współrzędne w metrach: glediczje przy placu Centralnym, wiśnie, drzewa iglaste.
const list = (s) => s.split(' ').map((p) => p.split(',').map(Number));
const KNOWN = [
  [K.glediczja, list('32,-207 91,-180 98,-183 112,-188 119,-191 126,-193 133,-196 140,-198 84,-178 102,-195 109,-197 116,-199 123,-202 130,-205 137,-207 144,-210 154,-204 161,-206 168,-209 175,-211 182,-214 189,-216 151,-212 158,-215 165,-217 172,-220 179,-222 186,-225 32,-214 33,-222 37,-229 41,-234 47,-239 55,-241 62,-242 69,-242 77,-239 83,-235 88,-229 91,-223 105,-186 94,-216 96,-209 99,-202')],
  [-1, list('59,-196 62,-197 60,-192 64,-194 71,-196 70,-200 73,-201 75,-198')],
  [K.iglak, list('-28,-387 -284,645 -621,360 -544,283 -544,282 -545,281 -546,279 -546,278 -547,277 -547,276 -635,165 -636,167 -638,166 -637,168 -639,168 -642,168 -632,161 -633,159 -634,158 -634,156 -635,155 -635,153 -639,142 -639,140 -640,139 -641,137 -641,134 -644,128 -641,127 -639,127 -640,124 -651,119 -652,118 -654,119 -658,120 -661,121 -662,121 -59,-378 -62,-375 -59,-375 -89,-405 -86,-402 -89,-402 -31,-390 -32,-386 -75,-419 -62,-362 311,502 -56,-108 -55,-104 -54,-100 -51,-94 -50,-90 -9,-127 -7,-123 -6,-119 -4,-116 -2,-109 -1,-106 1,-101')],
];
const known = new Map(KNOWN.flatMap(([k, pts]) => pts.map((p) => [`${p[0]},${p[1]}`, k])));
const YOUNG = { x: 215, z: -65, all: 95, r: 150 }; // nowe nasadzenia placu Centralnego i okolic muzeum: na samym placu wyłącznie młode, dalej przewaga
const pick = (one, ...table) => { for (const [k, p] of table) if ((one -= p) < 0) return K[k]; return K[table[0][0]]; };
// Dobór gatunku: ulice kwartału mają szpalery jednego lub dwóch gatunków, park starodrzew, reszta miasta skupiska po ok. 46 m.
// Al. Jana Pawła II: platany i klony według opisu przebudowy; pozostałe szpalery przyjęte (docs/referencje-zielen.md).
function pickSpecies(x, z) {
  const hit = known.get(`${Math.round(x)},${Math.round(z)}`); if (hit !== undefined) return hit;
  const u = x * 0.9455 - z * 0.3256, v = x * 0.3256 + z * 0.9455, one = rand(), g = hash(Math.floor(x / 46), Math.floor(z / 46)), inU = u > -430 && u < 290, inV = v > -345 && v < 405;
  const young = Math.hypot(x - YOUNG.x, z - YOUNG.z); if (young < YOUNG.all || (young < YOUNG.r && one < 0.7)) return K.młode;
  if (inV && Math.abs(u + 391) < 36) return pick(one, [g < 0.55 ? 'platan' : 'klon', 0.72], ['młode', 0.2], ['klon', 0.08]);
  if (inV && Math.abs(u - 247) < 36) return pick(one, ['lipa', 0.68], ['młode', 0.24], ['klon', 0.08]);
  if (inU && Math.abs(v + 309) < 30) return pick(one, ['lipa', 0.62], ['klon', 0.18], ['młode', 0.2]);
  if (inU && Math.abs(v - 362) < 36) return pick(one, [g < 0.5 ? 'lipa' : 'klon', 0.7], ['młode', 0.2], ['jesion', 0.1]);
  if (inU && v > -285 && v < -120) return g < 0.24 ? pick(one, ['kasztan', 0.6], ['lipa', 0.25], ['klon', 0.15]) : g < 0.52 ? pick(one, ['lipa', 0.6], ['klon', 0.25], ['jesion', 0.15]) : g < 0.78 ? pick(one, ['klon', 0.55], ['jesion', 0.25], ['lipa', 0.2]) : pick(one, ['jesion', 0.5], ['topola', 0.22], ['klon', 0.28]);
  if (one < 0.2) return pick(rand(), ['klon', 0.3], ['lipa', 0.25], ['jesion', 0.2], ['młode', 0.15], ['topola', 0.05], ['kasztan', 0.05]);
  return K[g < 0.36 ? 'lipa' : g < 0.62 ? 'klon' : g < 0.72 ? 'jesion' : g < 0.80 ? 'kasztan' : g < 0.86 ? 'platan' : g < 0.90 ? 'topola' : 'młode'];
}
// Odległość do najbliższej ściany, żeby korona nie wchodziła w budynek.
function clearance(x, z, walls) {
  let best = 1e9;
  for (const [a, b, c, d] of walls) {
    const ux = c - a, uz = d - b, t = Math.max(0, Math.min(1, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz || 1)));
    best = Math.min(best, Math.hypot(a + ux * t - x, b + uz * t - z));
  }
  return best;
}

export function buildTrees(tile, key) {
  for (let i = 0, p = tile.props ?? []; i < p.length; i += 5) if (p[i] === PROP.BENCH) trample(p[i + 1] / 100, p[i + 2] / 100, 1.35, 0.80); // wydeptane przed ławkami
  addStreets(tile); dirty = true;
  const n = tile.trees.length / 2;
  if (!n) return null;
  seed = [...key].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;
  const walls = [], pts = [], group = new THREE.Group(), m = new THREE.InstancedMesh(GEOMETRY[1], farMaterial, n), box = new THREE.Box3();
  for (const b of tile.buildings) if (b.y0 < 900) { const r = unpack(b.r[0]); r.forEach((a, i) => walls.push([...a, ...r[(i + 1) % r.length]])); }
  for (let i = 0; i < n; i++) pts.push([tile.trees[2 * i] / 100, tile.trees[2 * i + 1] / 100]);
  const o = new THREE.Object3D(), c = new THREE.Color();
  pts.forEach(([x, z], i) => {
    let k = pickSpecies(x, z); const cherry = k < 0; if (cherry) k = K.młode; const S = SPECIES[k];
    // Wiek: wspólny dla miejsca, z rozrzutem; ciasno rosnące drzewa mają węższe korony.
    const old = Math.min(1, Math.max(0, 0.5 * hash(Math.floor(x / 60), Math.floor(z / 60) + 9) + 0.62 * rand() ** 1.2 - 0.06)), room = clearance(x, z, walls), mate = pts.reduce((d, q, j) => (j === i ? d : Math.min(d, Math.hypot(q[0] - x, q[1] - z))), 30);
    let h = cherry ? rr(3.6, 4.6) : S.h[0] + (S.h[1] - S.h[0]) * old, w = h * rr(0.88, 1.18) * (cherry ? 1.5 : 1); const most = Math.min(room + 0.4, Math.max(1.6, mate * 0.92)) / (S.r * 1.15);
    if (w > most) { w = Math.max(3.5, most, h * 0.56); h = Math.min(h, w * 1.5); if (w * S.r > room + 0.8) { w = Math.max(3.5, (room + 0.4) / (S.r * 1.15)); h = Math.min(h, w * 1.45); } }
    o.position.set(x, 0, z); o.rotation.y = rand() * 6.283; o.scale.set(w, h, w * rr(0.92, 1.08)); o.updateMatrix(); box.expandByPoint(o.position.clone().setY(h)).expandByPoint(o.position);
    const l = rr(0.84, 1.14) * (0.94 + 0.12 * hash(Math.floor(x / 46), Math.floor(z / 46) + 3)); c.setRGB(rr(0.90, 1.12) * l, l, rr(0.84, 1.1) * l);
    if (k === K.klon && rand() < 0.035) c.setRGB(0.62 * l, 0.17 * l, 0.72 * l); // pojedyncze klony purpurowe: w czerwcu ciemnobordowe, nie rude
    c.r += 4 * k + 0.001; m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); all.m.push(...o.matrix.elements); all.c.push(c.r, c.g, c.b);
    trample(x, z, Math.min(2.2, 0.35 + h * 0.075), 0.95); if (w * S.r > 3) trample(x, z, w * S.r * 0.9, 0.34); // goła ziemia przy pniu, rzadsza trawa w cieniu
  });
  m.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); m.boundingSphere.radius += 7;
  m.customDepthMaterial = depthMaterial; m.castShadow = m.receiveShadow = true; m.name = 'drzewa';
  m.onBeforeShadow = (r, q, cam, light, g) => g.setDrawRange(0, BODY); m.onAfterShadow = (r, q, cam, light, g) => g.setDrawRange(BODY, Infinity);
  m.userData.lod = { get at() { return DIST_AT * reach; }, own: true, near: GEOMETRY[1], far: GEOMETRY[2] };
  group.add(m); dirty = true;
  if (!nearMesh) group.add(makeHero(), makeNear(), pits);
  return group;
}
