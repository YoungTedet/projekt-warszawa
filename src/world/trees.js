import * as THREE from 'three';
import { NEW_LOOK } from '../look.js';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { TEX, TEX_GLSL, texUniforms } from './textures.js';
import { foliageAtlas, tileUV, TILE, COLS, ROWS } from './flowers-atlas.js';
import { trample, GRASS_UNIFORMS } from './grass.js';
import { leafUniforms, loadLeaves, FOTO, LCOLS, LROWS } from './leaves.js';
import { unpack } from '../data/load.js';
import { PROP } from '../data/props.js';
import { MIEJSKIE } from '../data/drzewa-gatunki.js';
import { wysokoscDrzewa } from '../data/drzewa.js';
import { zamek } from '../obszar.js';
import { wOgrodzie } from '../landmarks/zlota.js';

// Drzewa: pień z konarami i korona z kart z gałązkami (atlas rysowany w kodzie).
// Wszystkie gatunki mają tę samą liczbę wierzchołków i leżą w jednej teksturze (wiersze = gatunek), a wierzchołek sam odczytuje swoje dane.
// Dzięki temu kafel rysuje swoje drzewa jednym wywołaniem, niezależnie od liczby gatunków.
// Karty są ułożone według ważności: z odległością ubywa ich po jednej, a pozostałe rosną, więc korona rzednie płynnie.
// Model bliski, daleki i najdalszy to początek tej samej listy, dlatego podmiana siatki niczego nie zmienia na ekranie.
const NEAR = 62, CARDS = 540, FAR = 104, DIST = 40, DIST_AT = 230;

// Generator modeli jest powtarzalny. Wysokość modelu = 1, wymiary w ułamkach wysokości.
let seed = 1;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rand();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dome = (lo, pow) => (t) => Math.sin(Math.PI * Math.min(1, lo + (0.97 - lo) * t)) ** pow;

// h wysokość (m), t0 początek korony, r promień, prof(t) obrys od dołu do góry, up wzniesienie konarów, k wielkość kęp, s bok karty (m), dens ułamek kart.
// bark: 0 spękana, 1 platan (łuszcząca się), 2 gładka młoda, 3 iglak. tint to barwa liścia latem, tile pole atlasu rysowanego (z daleka), foto pole liści ze zdjęć (z bliska).
// Połowa września: fall = [udział drzew wyraźnie przebarwionych, barwa pierwszych liści, barwa ostatnich (końce gałęzi)].
const BLAZE = ['#d6861c', '#bb4a18']; // mocno pomarańczowe drzewa: od złotego pomarańczu po rdzawą czerwień
const SPECIES = [
  { name: 'lipa', tile: TILE.lipa, foto: FOTO.lipa, h: [10, 17], t0: 0.20, r: 0.30, prof: (t) => Math.sin(Math.PI * Math.min(1, 0.15 + 0.85 * t) ** 0.72) ** 0.62, up: 0.9, k: 0.36, s: 1.45, dens: 1, trunk: 0.0165, tint: '#5a7a33', bark: ['#676159', 0], fall: [0.27, '#a8902a', '#9c7a22'] },
  { name: 'klon', tile: TILE.klon, foto: FOTO.klon, h: [10, 17], t0: 0.21, r: 0.32, prof: dome(0.13, 0.6), up: 0.7, k: 0.36, s: 1.5, dens: 1, trunk: 0.016, tint: '#4d7030', bark: ['#6b655c', 0], fall: [0.18, '#a88228', '#96481a'] },
  { name: 'platan', tile: TILE.platan, foto: FOTO.klon, h: [13, 20], t0: 0.24, r: 0.35, prof: dome(0.14, 0.72), up: 0.8, k: 0.32, s: 1.75, dens: 0.92, trunk: 0.019, tint: '#6b8240', bark: ['#a59c85', 1], fall: [0.04, '#b79a45', '#96672f'] },
  { name: 'jesion', tile: TILE.jesion, foto: FOTO.jesion, h: [14, 21], t0: 0.29, r: 0.27, prof: dome(0.12, 0.7), up: 1.3, k: 0.36, s: 1.7, dens: 0.95, trunk: 0.0145, tint: '#527238', bark: ['#6d675c', 0], fall: [0.16, '#b39c34', '#98782c'] },
  { name: 'topola', tile: TILE.topola, foto: FOTO.okragly, h: [18, 26], t0: 0.22, r: 0.22, prof: dome(0.16, 0.6), up: 1.7, k: 0.40, s: 1.6, dens: 1, trunk: 0.017, tint: '#57733d', bark: ['#6d685f', 0], fall: [0.16, '#bd9a2a', '#a37a24'] },
  { name: 'kasztan', tile: TILE.kasztan, foto: FOTO.kasztan, h: [11, 17], t0: 0.18, r: 0.34, prof: (t) => Math.sin(Math.PI * Math.min(1, 0.17 + 0.83 * t) ** 0.85) ** 0.5, up: 0.7, k: 0.34, s: 1.7, dens: 1, trunk: 0.019, tint: '#43672a', bark: ['#625b53', 0], fall: [0.28, '#8a6c26', '#70401c'] },
  { name: 'glediczja', prosty: 0.26, tile: TILE.jesion, foto: FOTO.jesion, h: [6.5, 9], t0: 0.30, r: 0.30, prof: dome(0.20, 0.8), up: 0.8, k: 0.36, s: 1.35, dens: 0.40, trunk: 0.0095, tint: '#7f9f45', bark: ['#6a6157', 2], fall: [0.34, '#c6a62c', '#b48a26'] },
  { name: 'młode', prosty: 0.26, tile: TILE.mlode, foto: FOTO.mlode, h: [6, 9.5], t0: 0.30, r: 0.19, prof: dome(0.14, 0.8), up: 1.4, k: 0.42, s: 1.0, dens: 0.55, trunk: 0.0085, tint: '#67883a', bark: ['#7b7264', 2], fall: [0.16, '#b78f2c', '#a35722'] },
  { name: 'iglak', tile: TILE.swierk, foto: FOTO.swierk, h: [6, 11], t0: 0.02, r: 0.23, prof: (t) => 1.02 - t, conifer: true, up: 0, k: 0, s: 1.5, dens: 1, trunk: 0.015, tint: '#3f5c3c', bark: ['#5a4738', 3], fall: [0, '#6a7a40', '#7a6a40'] },
  { name: 'dąb', tile: TILE.platan, foto: FOTO.dab, h: [12, 18], t0: 0.20, r: 0.36, prof: dome(0.16, 0.55), up: 0.5, k: 0.36, s: 1.7, dens: 1, trunk: 0.020, tint: '#4b6a2c', bark: ['#5f594f', 0], fall: [0.04, '#a98b3a', '#94502a'] },
  { name: 'miłorząb', tile: TILE.topola, foto: FOTO.okragly, h: [9, 14], t0: 0.24, r: 0.23, prof: dome(0.10, 0.9), up: 1.0, k: 0.32, s: 1.25, dens: 0.72, trunk: 0.013, tint: '#7d9438', bark: ['#75695b', 0], fall: [0.55, '#bfa82c', '#bd9a2a'] },
];
const K = Object.fromEntries(SPECIES.map((s, i) => [s.name, i]));

// ---------- modele ----------
// Trzy teksele na wierzchołek: [położenie, cień], [normalna, odcień + numer kępy], [przesunięcie rogu karty w metrach, ważność karty].
// W korze trzeci teksel to [kąt, wysokość, 0, −1], a w bryle rzucającej cień [0, 0, 0, −2].
// Nabiegi korzeniowe: nierówne garby wokół podstawy pnia (−0,4…1), gasnące ku górze według lobe.
const nabieg = (t) => 0.42 * Math.cos(3 * t + 0.6) + 0.33 * Math.cos(5 * t + 2.1) + 0.25 * Math.cos(2 * t + 4.0), lobe = [1, 0.62, 0.34, 0.12, 0, 0, 0, 0, 0];
const LIMBS = 12, LOBES = 36, PER = CARDS / LOBES, BODIES = 10;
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

// Osłonięcie liści: kępy korony jako miękkie kule, przez które patrzymy w 14 stron. Zwraca udział odsłoniętego nieba i średni kierunek, z którego
// dochodzi światło. Dzięki temu wierzch każdej kępy jest jasny, spód i szczeliny między kępami ciemne, a w grze nic to nie kosztuje.
const LOOK = []; for (const y of [-1, 0, 1]) for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const n = Math.abs(x) + Math.abs(y) + Math.abs(z); if (n === 1 || n === 3) LOOK.push({ d: V(x, y, z).normalize(), w: 0.30 + 0.70 * Math.max(0, y / Math.sqrt(n)) + 0.15 * (y === 0) }); }
const LOOK_SUM = LOOK.reduce((q, { w }) => q + w, 0);
function openness(p, lobes, dens) {
  let sum = 0; const dir = V(0, 0, 0);
  for (const { d, w } of LOOK) {
    let depth = 0; for (const { c, R } of lobes) { const x = c.x - p.x, y = c.y - p.y, z = c.z - p.z, t = x * d.x + y * d.y + z * d.z; if (t < -R) continue; const off = (x * x + y * y + z * z - t * t) / (R * R); if (off < 2.5) depth += Math.exp(-off * 1.2) * Math.min(1, 0.5 + (0.5 * t) / R); }
    const see = w * Math.exp(-1.7 * dens * depth); sum += see; dir.addScaledVector(d, see);
  }
  return { ao: sum / LOOK_SUM, dir };
}
function grow(S, order) {
  seed = 4000 + order * 77;
  const H = 1 - S.t0, m = new Model(), index = {}, bend = V(rr(-0.03, 0.03), rr(0, 6), rr(-0.03, 0.03)), kink = S.conifer ? 0 : 0.010; // pień nie jest prosty: łuk i drobne załamania
  const sad = S.prosty ? (y) => Math.min(1, Math.max(0, (y - S.prosty) / 0.3)) : () => 1; // młode drzewo ze szkółki ma dół pnia prosty, bo jest przywiązane i owinięte matą
  const axis = (y) => V((bend.x * Math.sin(y * 3) + kink * Math.sin(y * 9 + bend.y) * Math.min(1, y * 3)) * sad(y), y, (bend.z * Math.sin(y * 3) + kink * Math.cos(y * 7.4 + bend.y * 1.7) * Math.min(1, y * 3)) * sad(y));
  const env = (p) => { const t = Math.min(1, Math.max(0, (p.y - S.t0) / H)); return Math.hypot(p.x, p.z) / (S.r * Math.max(0.12, S.prof(t))); }; // 1 = na obrysie korony
  const limbs = [], lobes = [], top = S.conifer ? 0.97 : S.t0 + H * 0.66, R = S.trunk;
  for (let i = 0; i < LIMBS; i++) {
    const t = Math.min(0.96, (i + rr(0.15, 0.85)) / LIMBS), a = i * 2.399 + rr(-0.45, 0.45), reach = S.r * S.prof(t) * rr(0.56, 0.90), y1 = S.t0 + H * (0.05 + 0.88 * t);
    const end = axis(y1).add(V(Math.cos(a) * reach, 0, Math.sin(a) * reach)), y0 = Math.max(S.t0 * 0.80 + 0.02 * i, Math.min(top * 0.96, y1 - reach * S.up - 0.02)), from = axis(y0), mid = from.clone().lerp(end, 0.5); mid.y += (S.up > 1 ? -0.10 : 0.10) * reach;
    const side = V(-Math.sin(a), 0, Math.cos(a)), w1 = rr(2.6, 4.6), w2 = rr(4, 7), a1 = rr(0.05, 0.10) * (rand() < 0.5 ? -1 : 1), a2 = rr(0.02, 0.05); // konar wije się lekko na boki i w pionie
    const at = (u) => from.clone().multiplyScalar((1 - u) ** 2).addScaledVector(mid, 2 * u * (1 - u)).addScaledVector(end, u * u).addScaledVector(side, Math.sin(u * w1) * a1 * reach).add(V(0, Math.sin(u * w2) * a2 * reach, 0));
    limbs.push({ at, r: R * (0.62 - 0.30 * t) });
    const size = S.r * S.k * (0.75 + 0.35 * S.prof(t));
    lobes.push({ c: at(1), R: size * rr(0.80, 1.30), twig: null });
    for (const q of [-1, 1]) { const u = rr(0.46, 0.80), p = at(u), c = p.clone().addScaledVector(side, q * reach * rr(0.40, 0.76)); c.y += rr(-0.03, 0.06) * (S.up > 1 ? 1.6 : 1); lobes.push({ c, R: size * rr(0.62, 1.18), twig: at(u - 0.12), from: () => at(u - 0.12), limb: i }); }
  }
  const inner = (y) => { const t = Math.max(0, (y - S.t0) / H); return S.r * Math.max(0.12, S.prof(Math.min(1, t))) * 0.52 * (1 - THREE.MathUtils.smoothstep(t, 0.40, 0.80)); }; // promień pustego wnętrza korony
  for (const { c } of lobes) { const e = env(c), low = inner(c.y) * 1.25, d = Math.hypot(c.x, c.z) || 1e-3; if (e > 0.82) { const k = rr(0.66, 0.98) / e; c.x *= k; c.z *= k; } else if (d < low) { c.x *= low / d; c.z *= low / d; } c.y = Math.max(c.y, S.t0 + 0.05 + H * 0.13 * (1 - Math.min(1, Math.hypot(c.x, c.z) / (S.r * 0.85)))); }
  for (const l of lobes) if (l.from) l.twig = l.from(); // konary sięgają przesuniętych kęp
  // Karty: w każdej kępie rozłożone po kuli, gęściej u góry, bo od spodu liściom brakuje światła; ważność przeplata kępy, żeby korona rzedła równomiernie.
  const cards = [], solid = S.conifer ? [] : lobes;
  for (let L = 0; L < LOBES; L++) for (let j = 0; j < PER; j++) {
    const i = L * PER + j, y = 1 - (1.78 * (((j * 0.7549 + L * 0.31) % 1) + 0.02)) / 1.04, a = 6.2832 * ((j * 0.5698 + L * 0.77) % 1), s = Math.sqrt(1 - y * y), dir = V(Math.cos(a) * s, y, Math.sin(a) * s); let p, plane, n, ao, light = dir;
    if (S.conifer) {
      const t = 1 - Math.sqrt(1 - ((i * 0.6180) % 1) * 0.985), w = S.r * (1.02 - t), u = Math.sqrt(rr(0.25, 1.05)); dir.set(Math.cos(a), 0, Math.sin(a)); p = axis(S.t0 + H * t * 0.97).addScaledVector(dir, w * u); p.y -= w * u * 0.18;
      plane = V(dir.x * 0.5 + rr(-0.3, 0.3), 0.8, dir.z * 0.5 + rr(-0.3, 0.3)); n = V(dir.x, 0.5, dir.z); ao = 0.18 + 0.82 * u ** 2;
    } else {
      const lobe = lobes[L]; p = lobe.c.clone().addScaledVector(dir, lobe.R * rr(0.45, 1.10)); p.y = lobe.c.y + (p.y - lobe.c.y) * 0.84 - lobe.R * 0.06; const lo = S.t0 + 0.02; if (p.y < lo) p.y = lo + (lo - p.y) * 0.3;
      { const over = env(p), rim = 0.80 + 0.40 * ((L * 0.618) % 1); if (over > rim) { const f = (rim + (over - rim) * 0.35) / over; p.x *= f; p.z *= f; } if (p.y > 0.985) p.y = 0.985; } // pojedyncze karty nie odstają od korony, ale kępy sięgają różnie daleko
      { // przy pniu i od spodu korona jest pusta: liście rosną na obrzeżu, więc z dołu widać konary
        const hollow = inner(p.y), rad = Math.hypot(p.x, p.z) || 1e-3;
        if (rad < hollow) { const f = (hollow * (0.80 + 0.30 * (rad / hollow))) / rad; p.x *= f; p.z *= f; }
        const arch = S.t0 + 0.02 + H * 0.13 * (1 - Math.min(1, Math.hypot(p.x, p.z) / (S.r * 0.85))); if (p.y < arch) p.y = arch + (arch - p.y) * 0.3;
      }
      const o = openness(p, solid, 0.55 + 0.45 * S.dens); ao = o.ao; light = o.dir.normalize();
      plane = dir.clone().multiplyScalar(0.7).add(V(rr(-0.7, 0.7), rr(-0.35, 0.95), rr(-0.7, 0.7))); // gałązki układają się raczej płasko
      n = light.clone().multiplyScalar(0.72).addScaledVector(dir, 0.55).add(V(rr(-0.14, 0.14), 0.08, rr(-0.14, 0.14)));
    }
    cards.push({ p, plane: plane.normalize(), n: n.normalize(), ao, light, L, key: ((j * 0.6180 + L * 0.3819) % 1) + rand() * 0.02, size: rr(0.82, 1.2), roll: rand() * 6.283 });
  }
  if (!S.conifer) { const v = cards.map((c) => c.ao).sort((a, b) => a - b), hi = v[Math.floor(v.length * 0.90)]; for (const c of cards) c.ao = 0.08 + 0.92 * Math.min(1, c.ao / hi) ** 0.85; }
  const grade = S.conifer ? 0 : (0.30 * 2) / (S.h[0] + S.h[1]) / (S.r * S.k); // cień rośnie w głąb kępy także w obrębie jednej karty
  cards.sort((a, b) => a.key - b.key).forEach((c, rank) => {
    const x = V(0, 1, 0).cross(c.plane); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); const y = V().crossVectors(c.plane, x), hue = rand() * 0.98, on = rank < CARDS * S.dens, co = Math.cos(c.roll) * c.size * S.s * 0.5, si = Math.sin(c.roll) * c.size * S.s * 0.5;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = x.clone().multiplyScalar(i * co - j * si).addScaledVector(y, i * si + j * co); m.vert(c.p, Math.min(1, Math.max(0.05, c.ao + grade * q.dot(c.light))), c.n, hue + c.L, q, on ? rank / S.dens : 1e6); }
  });
  // Drewno bliskie, dalekie i bryły cienia. Każdy model ma ten sam zestaw rur, więc wspólny indeks pasuje do wszystkich.
  const ys = [0, 0.008, 0.02, 0.042, S.t0 * 0.6], rs = [1.72, 1.36, 1.15, 1.04, 0.95], up = [S.t0 * 0.58, S.t0, S.t0 + (top - S.t0) * 0.35, S.t0 + (top - S.t0) * 0.7, top];
  m.tube(ys.map(axis), rs.map((r) => r * R), 18, S.conifer || R < 0.01 ? 0.10 : 0.42); // odziomek gęściej niż reszta pnia, bo stoi na wysokości oczu
  m.tube(up.map(axis), [0.945, 0.88, 0.64, 0.38, 0.12].map((r) => r * R), 9);
  for (const l of limbs) m.tube([0, 0.16, 0.36, 0.58, 0.82, 1.08].map((u) => (S.conifer ? axis(0.1) : l.at(u))), [1.06, 0.82, 0.62, 0.42, 0.22, 0.04].map((r) => (S.conifer ? 0 : r * l.r)), 5);
  for (const l of lobes) if (l.twig) { const a = S.conifer ? axis(0.1) : l.twig, b = S.conifer ? a : l.c, d = b.clone().sub(a), off = V(-d.z, 0.35 * d.length(), d.x).multiplyScalar(rr(0.08, 0.20) * (rand() < 0.5 ? -1 : 1)), q = (t, k) => a.clone().lerp(b, t).addScaledVector(off, k); m.tube([a, q(0.33, 0.8), q(0.68, 0.7), b], [0.31, 0.22, 0.13, 0.04].map((r) => (S.conifer ? 0 : r * R)), 3); }
  for (const l of lobes) { const y = rr(0.2, 0.9), a = rr(0, 6.283), s = Math.sqrt(1 - y * y), d = V(Math.cos(a) * s, y, Math.sin(a) * s).multiplyScalar(l.R * 0.78), bok = V(-d.z, 0.3 * d.length(), d.x).multiplyScalar(0.16); m.tube(S.conifer ? [axis(0.1), axis(0.1), axis(0.1)] : [l.c, l.c.clone().addScaledVector(d, 0.5).add(bok), l.c.clone().add(d)], [0.055, 0.035, 0.008].map((r) => (S.conifer ? 0 : r * R)), 3); } // cienkie pędy wyrastają z końca gałązki: przeciągnięte na drugą stronę wisiały w rzadkich koronach jak kije
  index.near = m.i; m.i = [];
  m.tube([axis(0), axis(S.t0), axis(top * 0.85)], [R * 1.12, R * 0.9, R * 0.35], 4); for (let i = 0; i < LIMBS; i += 2) m.tube([limbs[i].at(0), limbs[i].at(0.8)], S.conifer ? [0, 0] : [limbs[i].r * 0.9, limbs[i].r * 0.12], 2);
  index.wood = m.i; m.i = []; const body = m.n; m.tube([axis(0), axis(top * 0.9)], [R * 0.9, R * 0.3], 4);
  for (let i = 0; i < BODIES; i++) {
    const l = lobes[Math.floor((i * LOBES) / BODIES)], t = (i + 0.5) / BODIES, c = S.conifer ? axis(S.t0 + H * t * 0.9) : l.c.clone().lerp(axis(S.t0 + H * 0.45), 0.16), r = S.conifer ? S.r * (1.05 - t) * 0.8 : l.R * 1.42, first = m.n;
    for (const q of icoP) m.vert(c.clone().add(V(q.x * r, q.y * (S.conifer ? 0.05 : r * 0.85), q.z * r)), 1, q, 0, V(0, 0, 0), -2); for (const k of icoI) m.i.push(first + k);
  }
  for (let i = body; i < m.n; i++) m.d[i * 12 + 11] = -2;
  index.body = m.i;
  return { data: m.d, index };
}
const GROWN = SPECIES.map(grow), VERTS = GROWN[0].data.length / 12;
const modelTexture = (() => {
  const w = VERTS, h = 3 * SPECIES.length, d = new Float32Array(w * h * 4);
  GROWN.forEach(({ data }, k) => { for (let v = 0; v < VERTS; v++) for (let q = 0; q < 3; q++) for (let c = 0; c < 4; c++) d[((3 * k + q) * w + v) * 4 + c] = data[v * 12 + q * 4 + c]; });
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
})();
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
  vec4 model(int k, int row){ return texelFetch(tModel, ivec2(gl_VertexID, 3 * k + row), 0); }
  // Każdy egzemplarz ma trochę inny kształt: wybrzuszenia korony, pochylenie, kołysanie.
  vec3 shaped(vec3 p, float r, float ph, vec2 o){
    float a = ph * 6.2832, k = smoothstep(0.16, 0.5, p.y), sw = sin(uTime * 0.9 + a * 5.) + 0.5 * sin(uTime * 2.1 + a * 9.); vec2 q = p.xz / r, d = vec2(cos(a), sin(a)), e = vec2(cos(a * 7.), sin(a * 7.)); float m = dot(q, e);
    p.xz *= 1. + k * clamp(0.17 * dot(q, d) + 0.14 * (2. * m * m - dot(q, q)), -0.26, 0.26); p.y += k * 0.05 * dot(q, e.yx); p.xz += e.yx * 0.05 * p.y * p.y + vec2(0.75, 0.6) * sw * 0.0042 * p.y * p.y; return p; }`;
const HEAD = 'int kind = int(instanceColor.x * 0.25); vec3 org = instanceMatrix[3].xyz; float ph = fract(dot(org.xz, vec2(0.1371, 0.2193)));';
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
function makeMaterial(far) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, shadowSide: THREE.BackSide, alphaTest: 0.5, alphaToCoverage: true });
  m.customProgramCacheKey = () => `tree-${far}-jesien-6`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms, far ? {} : leafUniforms, { uTime: worldUniforms.uTime, uTreeLod, uTreeK, tFoliage: { value: foliageAtlas() }, tModel: { value: modelTexture } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        ${READ} varying vec3 tTint; varying vec4 tLeaf; varying vec2 tUv; varying vec3 tPos; varying float tFine; varying vec4 tFall; ${far ? '' : `varying vec3 tLie; varying vec2 tFoto; uniform float uLeafIn; ${arr('vec2', ['S_FOTO', (s) => `vec2(${s.foto % LCOLS}., ${Math.floor(s.foto / LCOLS)}.)`])}`}
        ${arr('vec3', ['S_TINT', (s) => lin(s.tint)])} ${arr('vec3', ['S_BARK', (s) => lin(s.bark[0])])} ${arr('vec4', ['S_UV', (s) => `vec4(${tileUV(s.tile).map((v) => v.toFixed(5)).join(', ')})`])} ${arr('float', ['S_KIND', (s) => `${s.bark[1]}.`])} ${arr('float', ['S_T0', (s) => s.t0.toFixed(3)])} ${arr('vec3', ['S_FALL', (s) => lin(s.fall[1])])} ${arr('vec3', ['S_RUST', (s) => lin(s.fall[2])])}`)
      .replace('#include <beginnormal_vertex>', `${HEAD}
        vec4 q2 = model(kind, 2), q0 = vec4(0.), q1 = vec4(0., 1., 0., 0.); float D = distance(org, cameraPosition) * uTreeK, grow = 0.; vec4 mid = viewMatrix * vec4(org + vec3(0., 0.55 * length(instanceMatrix[1].xyz), 0.), 1.); float rad = 0.62 * length(instanceMatrix[1].xyz) + 1.; vec2 lens = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
        bool gone = ${far ? 'distance(org, uTreeLod.xyz) < uTreeLod.w || ' : ''}mid.z > rad || any(greaterThan(abs(mid.xy) * lens, vec2(max(-mid.z, 0.)) + rad * sqrt(1. + lens * lens))), card = q2.w > -0.5;
        if (card && !gone) { // ile kart zostaje w tej odległości i o ile rosną
          float n = ${CARDS}. * pow(${(FAR / CARDS).toFixed(4)}, clamp((D - 21.) / ${(NEAR - 8 - 21).toFixed(1)}, 0., 1.)) * pow(${(DIST / FAR).toFixed(4)}, clamp((D - 105.) / ${(DIST_AT - 8 - 105).toFixed(1)}, 0., 1.));
          grow = clamp((n - q2.w) / (0.14 * n), 0., 1.) * pow(${CARDS}. / n, 0.45); gone = gone || grow <= 0.;
        }
        if (!gone) { q0 = model(kind, 0); q1 = model(kind, 1); if (card && tHash(vec2(floor(q1.w), floor(ph * 911.))) < 0.03 + 0.13 * fract(ph * 37.)) gone = true; } // brakujące kępy: jedne korony pełne, inne z prześwitami
        vec3 objectNormal = q1.xyz;`)
      .replace('#include <begin_vertex>', `
        vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), transformed = shaped(q0.xyz, S_R[kind], ph, org.xz); float hue = fract(q1.w), fall = floor(instanceColor.y * 0.25); vec3 mine = vec3(instanceColor.x - 4. * float(kind), instanceColor.y - 4. * fall, instanceColor.z); fall /= 63.; // stopień jesieni drzewa jest zapisany w zielonej składowej (buildTrees)
        tTint = S_BARK[kind] * (0.85 + 0.3 * ph); tFall = vec4(0.); tUv = vec2(q2.x, q2.y * size.y);${far ? '' : ' tLie = vec3(0.);'}
        if (card && !gone) { // niewidocznych kart nie liczymy: z daleka to większość wierzchołków
          float who = floor(ph * 911.), tuft = floor(q1.w); int c = gl_VertexID & 3; vec4 r = S_UV[kind]; tUv = vec2(c == 0 || c == 3 ? r.x : r.z, c < 2 ? r.y : r.w);
          vec3 odd = fract(sin(vec3(tuft * 22.081 + who * 78.233 + 234.7, tuft * 9.093 + who * 78.233 + 2333.6, tuft * 16.887 + who * 78.233 + 4015.9)) * 43758.5453); // trzy losy kępy: barwa, jasność, jesień
          tTint = S_TINT[kind] * mine * mix(vec3(1.), vec3(1.30, 1.08, 0.82), fall) * mix(vec3(0.74, 0.86, 0.96), vec3(1.34, 1.17, 0.84), odd.x) * (0.88 + 0.26 * smoothstep(0.35, 0.95, q0.y)); // każda gałąź ma własny odcień: od chłodnego i ciemnego po żółtawy, wierzchołek jaśniejszy
          ${NEW_LOOK ? `{ float own = fract(ph * 911.); tTint = mix(vec3(dot(tTint, vec3(0.30, 0.60, 0.10))), tTint, 0.80); // drzewa nie są z jednej farby: każde ma własny odcień, od szarozielonego po oliwkowy i przyżółcony, a kępy w koronie różnią się między sobą
            tTint *= mix(mix(vec3(0.86, 0.93, 1.06), vec3(1.0), smoothstep(0., 0.5, own)), vec3(1.24, 1.03, 0.76), smoothstep(0.5, 1., own)) * mix(0.72, 1.22, odd.y); }` : ''}
          float w = sin(uTime * (2.2 + hue * 1.5) + hue * 40. + ph * 9.);
          transformed += (q2.xyz * grow * sqrt(size.y / 12.) + vec3(0.7, 1., -0.6) * w * 0.022 + vec3(0.5, 0.3, 0.4) * sin(uTime * 5. + float(c) * 1.6 + hue * 50.) * 0.010) / size;
          float foot = transformed.y * size.y, low = 2.6 + 1.1 * fract(odd.x * 7.3); if (kind != ${K.iglak} && foot < low) transformed.y = (low - (low - foot) * 0.20) / size.y; // skrajnia nad chodnikiem, każda kępa na trochę innej wysokości
          { // jesień idzie całymi stronami korony (mob), od wierzchołka i końców gałęzi; z daleka pojedyncza żółta karta wyglądałaby jak naklejka, więc los kępy prawie się tam nie liczy
            float outer = smoothstep(0.25, 0.95, q0.w), high = smoothstep(S_T0[kind], 1., q0.y), mob = mix(0.5 + 0.5 * sin(dot(q0.xyz, vec3(11., 8., 13.)) + ph * 40.), odd.z, ${far ? '0.12' : 'mix(0.5, 0.12, smoothstep(12., 45., D))'}), turned = fall * (0.34 + 0.50 * outer + 0.32 * high) * mix(0.30, 1.55, mob)${far ? '' : ' + step(0.92, odd.z) * 0.14 * outer * min(1., fall * 12.) * (1. - smoothstep(15., 40., D))'};
            float mix1 = clamp(outer * ${far ? '0.5' : 'fract(odd.z * 13.7)'} + 0.4 * fall - 0.2, 0., 1.), blaze = smoothstep(0.70, 0.78, fall); vec3 warm = mix(${lin(BLAZE[0])}, ${lin(BLAZE[1])}, clamp(0.9 * fract(ph * 517.) + 0.5 * mix1 - 0.2, 0., 1.)); // drzewa „w ogniu”: od złotopomarańczowych po rdzawoczerwone
            tFall = vec4(mix(mix(S_FALL[kind], S_RUST[kind], mix1), warm, blaze), min(1., turned)); }
          ${far ? '' : 'tLie = vec3(sin(hue * 6.2832), cos(hue * 6.2832), mix(0.09, 0.5, smoothstep(12., 56., D))); // kierunek pochylenia liści karty i rozmycie granicy między zielonym a żółtym'}
        }
        tLeaf = vec4(q0.w, hue, S_KIND[kind], card ? 1. : 0.); tFine = step(fract(hue * 57.), max(${far ? '0.6' : 'uLeafIn > 0.5 ? 0.3 : 0.6'}, (D - 20.) / 28.)); // urosłe karty kolejno przechodzą na drobniejszy wzór, więc liść nie rośnie razem z kartą`)
      .replace('#include <project_vertex>', `#include <project_vertex>\ntPos = (instanceMatrix * vec4(transformed, 1.)).xyz; ${far ? '' : 'tFoto = uLeafIn < 0.5 ? vec2(-2.) : S_FOTO[kind];'} if (gone) gl_Position = vec4(2., 2., 2., 1.);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D tFoliage; varying vec3 tTint; varying vec4 tLeaf; varying vec2 tUv; varying vec3 tPos; varying float tFine; varying vec4 tFall; ${NOISE}${far ? '' : `${TEX_GLSL} varying vec3 tLie; varying vec2 tFoto; uniform sampler2D tLeaves;`}`)
      .replace('#include <color_fragment>', `
        bool leaf = tLeaf.w > 0.5; float ao = tLeaf.x, bump = 0.; vec2 knot = vec2(0.); vec3 eye = vec3(0.); vec2 au = tUv * vec2(${COLS}., ${ROWS}.), ac = floor(au), as = au - ac;
        if (tFine > 0.5) as = clamp(abs(mod(as * 2., 2.) - 1.), 0.012, 0.988); // odbicie lustrzane 2 × 2, bez szwów
        vec4 lf; ${far ? '' : 'bool foto = tFoto.x > -0.5; if (foto) { lf = texture2D(tLeaves, (floor(tFoto + 0.5) + as) / vec2(${LCOLS}., ${LROWS}.)); } else'.replace('${LCOLS}', LCOLS).replace('${LROWS}', LROWS)} // z bliska liście ze zdjęć (leaves.js)
          lf = texture2D(tFoliage, (ac + as) / vec2(${COLS}., ${ROWS}.));
        if (leaf) {
          float away = length(vViewPosition); eye = vViewPosition / away; ${far ? '' : 'lf.a *= smoothstep(0.7, 1.8, away); // karty tuż przy oku znikają'}
          vec3 fn = cross(dFdx(vViewPosition), dFdy(vViewPosition)); // karta widziana z boku zanika, zamiast rysować smugę
          lf.a *= smoothstep(0.16, 0.46, abs(dot(normalize(fn), eye))); if (lf.a < 0.02) discard;
          float los = clamp((lf.g - 0.18) / 0.58, 0., 1.), turn = clamp(${far ? 'los - 0.6 + 1.2 * tFall.a' : '(los - 1.1 + 1.2 * tFall.a) / (2. * tLie.z) + 0.5'}, 0., 1.); // z bliska żółkną pojedyncze liście, z daleka cała kępa po trochu
          vec3 green = tTint * mix(vec3(0.84, 0.95, 1.12), vec3(1.08, 1.02, 0.88), lf.g * 0.5 + tLeaf.y * 0.5), gold = tFall.rgb * ${far ? 'vec3(0.91, 0.87, 0.82)' : 'mix(vec3(0.70, 0.60, 0.60), vec3(1.12, 1.14, 1.05), fract(los * 5.3 + tLeaf.y))'}; // liście chłodniejsze i żółtsze
          vec3 lime = green * vec3(1.95, 1.38, 0.70); // liść najpierw robi się limonkowy, dopiero potem żółty
          diffuseColor = vec4((turn < 0.5 ? mix(green, lime, turn * 2.) : mix(lime, gold, turn * 2. - 1.)) * (0.27 + 1.14 * lf.r), lf.a);
          ${far ? '' : 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.25, 0.12) * lf.r, smoothstep(0.86, 0.95, lf.g) * 0.75); // suche podsadki lipy'}
        } else {
          float near = 1. - smoothstep(0.010, 0.045, length(fwidth(tPos))${far ? '' : ' * 0.5'}), y = tUv.y; diffuseColor.rgb = tTint * mix(0.62, 1., smoothstep(0., 0.45, y)); diffuseColor.a = 1.; // u podstawy ciemniej i wilgotno
          ${far ? '' : `if (near > 0.) { // faktura kory tylko tam, gdzie ją widać
            float a = tUv.x * 6.2832, tone = 1.; vec2 c = vec2(cos(a), sin(a)); vec3 col = vec3(1.); float big = nVal3(vec3(c * 0.9, y * 0.8 + ao * 3.));
            bool photo = (tLeaf.z < 0.5 || (tLeaf.z > 1.5 && tLeaf.z < 2.5)) && uTexIn > 0. && uTex > 0.; // spękana kora z tekstury: jeden kafel na obwód pnia
            if (photo) {
              vec2 dx = dFdx(tUv), dy = dFdy(tUv); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); vec4 t = texUnpack(textureGrad(tMat, vec3(vec2(tUv.x + ao * 3., -y * TEX_M[${TEX.kora}]), ${TEX.kora}.), vec2(dx.x, -dx.y * TEX_M[${TEX.kora}]), vec2(dy.x, -dy.y * TEX_M[${TEX.kora}])));
              float deep = tLeaf.z > 0.5 ? 0.35 : 1.15; tone = max(0.2, mix(1., t.x, deep)) * (0.84 + 0.32 * big); knot = t.yz * vec2(1., -1.) * min(1., 1.1 * deep) * near; // nachylenie z tekstury zamiast z pochodnych, bo te dawały kwadraciki
              if (tLeaf.z < 0.5) col = mix(col, vec3(0.80, 1.02, 0.66), 0.45 * smoothstep(0.50, 0.80, big) * smoothstep(2.6, 0.2, y)); } // u dołu trochę glonów
            else if (tLeaf.z < 0.5) { // drobne, poprzerywane bruzdy; szara kora, u dołu trochę glonów
              float w = nVal3(vec3(c * 3., y * 3.)) * 1.6, f = nVal3(vec3(c * 8.5 + w, y * 3.4 + w * 1.3)) * 0.68 + nVal3(vec3(c * 19., y * 11. + w)) * 0.32; bump = smoothstep(0.42, 0.98, 1. - abs(f * 2. - 1.));
              tone = (1.12 - 0.40 * bump) * (0.84 + 0.32 * big) * (0.93 + 0.14 * nVal3(vec3(c * 34., y * 30.))); bump *= -0.007; col = mix(col, vec3(0.80, 1.02, 0.66), 0.45 * smoothstep(0.50, 0.80, big) * smoothstep(2.6, 0.2, y)); } // podłużne bruzdy i glony
            else if (tLeaf.z < 1.5) { float f = nVal3(vec3(c * 1.8, y * 2.4)) * 0.65 + nVal3(vec3(c * 4., y * 5.)) * 0.35; col = f > 0.56 ? vec3(1.18, 1.15, 0.98) : f > 0.43 ? vec3(0.80, 0.83, 0.70) : vec3(0.50, 0.49, 0.42); bump = floor(f * 7.) * 0.0012; } // łaty platana
            else if (tLeaf.z < 2.5) tone = 0.82 + 0.30 * big + 0.14 * nVal3(vec3(c * 1.5, y * 26.));
            else { float f = nVal3(vec3(c * 3.4, y * 9.)); tone = 0.62 + 0.75 * f; bump = f * 0.010; }
            diffuseColor.rgb *= mix(vec3(0.94), col * tone, near);
          }`}
        }`)
      // Normalna korony (z której strony dochodzi światło) nie odwraca się na tylnej stronie karty, inaczej korona migocze. Na niej każdy liść i każda jego połowa są pochylone po swojemu.
      .replace('#include <normal_fragment_begin>', `vec3 normal = normalize(vNormal), crown = normal, sky = viewMatrix[1].xyz; float belly = 0.;
        ${far ? 'if (leaf) normal = normalize(crown * 0.80 + sky * 0.30 + (lf.b - 0.5) * 1.5 * vec3(tLeaf.y - 0.5, 0.75, 0.5 - tLeaf.y));' : `if (leaf) {
          vec3 ax = cross(crown, vec3(tLie.x, 0.4, tLie.y));
          normal = normalize(crown * 0.80 + sky * 0.30 + ax * (lf.b - 0.5) * 2.5 + cross(crown, ax) * (lf.g - 0.47) * 2.0);
          belly = 1. - smoothstep(-0.35, 0.25, dot(normal, eye) * sign(dot(normal, sky) + 0.2)); // spód liścia: bledszy i matowy
          diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)) * vec3(1.02, 1.16, 0.80), 0.30 * belly); }`}
        ${far ? '' : 'else' } ${far ? '' : `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1), l = (1. - smoothstep(0.01, 0.04, length(sx) + length(sy))) * (1. - smoothstep(0.05, 0.16, length(fwidth(vec2(cos(tUv.x * 6.2832), sin(tUv.x * 6.2832)))))) * smoothstep(0.15, 0.50, abs(dot(normal, normalize(vViewPosition)))); normal = normalize(abs(det) * normal - sign(det) * (dFdx(bump) * r1 + dFdy(bump) * r2) * l);
          vec2 ux = dFdx(tUv), uy = dFdy(tUv); ux.x -= floor(ux.x + 0.5); uy.x -= floor(uy.x + 0.5); vec3 tu = (r1 * ux.x + r2 * uy.x) * sign(det), tv = (r1 * ux.y + r2 * uy.y) * sign(det); if (dot(knot, knot) > 1e-5) normal = normalize(normal + 1.1 * l * (knot.x * tu / max(length(tu), 1e-6) + knot.y * tv / max(length(tv), 1e-6))); }`}
        vec3 nonPerturbedNormal = normal;`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${LEAF_SUN}`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('kwLit = kwSun(kwN)', 'kwLit = leaf ? leafSun() : kwSun(kwN)').replace('= kwAmbient(kwP, kwN)', '= leaf ? kwFoliage(kwP) * vec3(1.04, 1.07, 0.90) * (1. + (1. - kwSunDir.w) * (0.75 * (1. - smoothstep(2.5, 11., kwP.y)) + 0.7 * (1. - kwSunDir.y) * (1. - kwSunDir.y))) : kwAmbient(kwP, kwN)'))
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= leaf ? 0.30 + 0.86 * ao : ao;
        if (leaf) { // liść jest cienki: słońce po stronie widza odbija się, po przeciwnej prześwieca żółtozielono
          vec3 L = directLight.direction; float nl = dot(normal, L), same = smoothstep(-0.10, 0.10, nl * dot(normal, geometryViewDir)), back = saturate(dot(-geometryViewDir, L));
          float inside = smoothstep(-0.80, 0.60, dot(crown, L)) * mix(0.35, 1., ao); // im głębiej w koronie i dalej od słońca, tym mniej promieni
          reflectedLight.directDiffuse = directLight.color * BRDF_Lambert(diffuseColor.rgb) * inside * (0.14 + 1.15 * abs(nl) * same + (0.75 * abs(nl) * (1. - same) + 0.55 * back * back * back * back) * vec3(1.20, 1.25, 0.42));
          ${far ? '' : 'float shine = saturate(dot(normal, normalize(L + geometryViewDir))); shine *= shine; shine *= shine; shine *= shine; shine *= shine; reflectedLight.directDiffuse += directLight.color * shine * 0.022 * lf.r * ao * same * (1. - belly); // połysk blaszek'}
          float under = smoothstep(0.05, 0.75, normalize(tPos - cameraPosition).y); // patrząc w górę widać światło nieba przechodzące przez blaszki
          reflectedLight.indirectDiffuse *= 0.80 + 0.34 * dot(normal, sky);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * (kwSkyLight.rgb * vec3(0.85, 1., 0.42) * (0.10 + under * (0.10 + 0.34 * ao)) * (0.35 + 0.9 * lf.r) + directLight.color * vec3(0.9, 1., 0.35) * 0.045 * (1. - ao)); // światło rozproszone między liśćmi: wnętrze nie jest czarne
        }`);
  };
  return m;
}
const nearMaterial = makeMaterial(false), farMaterial = makeMaterial(true);
// Do mapy cieni trafiają tylko bryły cienia, z dziurami między liśćmi: stąd plamy światła na chodniku.
const depthMaterial = new THREE.MeshDepthMaterial();
depthMaterial.customProgramCacheKey = () => 'tree-shadow';
depthMaterial.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, { uTime: worldUniforms.uTime, uTreeLod, uTreeK, tModel: { value: modelTexture }, tGrain: GRASS_UNIFORMS.tGrain });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${READ} varying vec4 dPos;`)
    .replace('#include <begin_vertex>', `${HEAD} float type = model(kind, 2).w; bool gone = type > -1.5; vec4 q0 = vec4(0.); if (!gone) q0 = model(kind, 0); vec3 transformed = shaped(q0.xyz, S_R[kind], ph, org.xz);`)
    .replace('#include <project_vertex>', '#include <project_vertex>\ndPos = vec4((instanceMatrix * vec4(transformed, 1.)).xyz, q0.w); if (gone) gl_Position = vec4(2., 2., 2., 1.);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 dPos; uniform sampler2D tGrain;`)
    .replace('void main() {', 'void main() {\nif (dPos.w > 0.999 && textureLod(tGrain, (dPos.xz + dPos.y * vec2(0.62, 0.38)) * 0.030, 0.).r * 0.6 + textureLod(tGrain, (dPos.zx - dPos.y * vec2(0.41, 0.57)) * 0.085, 0.).r * 0.4 > 0.52) discard;');
};

// ---------- egzemplarze ----------
// Pełne modele wokół kamery. Zbiór wybieramy po przejściu paru metrów; liczba i strefa zmieniają się klatkę później,
// razem z buforem na karcie graficznej, dlatego podmiana modelu bliskiego na daleki jest niewidoczna.
const all = { m: [], c: [] };
let nearMesh = null, dirty = true, pending = null;
const last = new THREE.Vector3(1e9, 0, 0);
function refill(camera) {
  if (pending) { nearMesh.count = pending.n; uTreeLod.value.copy(pending.zone); pending = null; }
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
  M.clearUpdateRanges(); C.clearUpdateRanges(); M.addUpdateRange(0, n * 16); C.addUpdateRange(0, n * 3); M.needsUpdate = C.needsUpdate = true;
  loadLeaves(reach >= 1); pending = { n, zone: new THREE.Vector4(x, 0, z, Math.sqrt(Math.max(0, R * R - y * y))) };
}
function makeNear() {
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
// Gatunek z pomiaru miasta (2013), jeśli zmierzone drzewo stało najwyżej 3 m stąd. Plac Centralny pomijamy, bo po pomiarze powstał od nowa.
const measured = new Map(); for (const [name, pts] of Object.entries(MIEJSKIE)) for (const [x, z] of list(pts)) { const k = `${Math.floor(x / 4)},${Math.floor(z / 4)}`; if (!measured.has(k)) measured.set(k, []); measured.get(k).push([x, z, K[name]]); }
function cityKind(x, z) {
  if (known.has(`${Math.round(x)},${Math.round(z)}`) || Math.hypot(x - YOUNG.x, z - YOUNG.z) < YOUNG.all) return undefined; let near = 3, k; const a = Math.floor(x / 4), b = Math.floor(z / 4);
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const [px, pz, q] of measured.get(`${i},${j}`) ?? []) { const d = Math.hypot(px - x, pz - z); if (d < near) { near = d; k = q; } }
  return k;
}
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
// Stopień jesieni drzewa, 0–1: część drzew gatunku wyraźnie żółknie (skupiskami, bo to zależy od gleby i suszy), reszta prawie wcale.
// Od 0,78 w górę drzewo jest całe pomarańczowe (BLAZE): Tadeusz chciał, żeby część drzew była mocno pomarańczowa. To mniej więcej co ósme drzewo.
export function fallOf(k, x, z) {
  const share = SPECIES[k].fall[0], patch = hash(Math.floor(x / 70) + 0.5, Math.floor(z / 70) + 4), one = hash(x + 3.1, z - 7.7), two = hash(x - 1.3, z + 9.2);
  const turned = share * (0.55 + 0.9 * patch), lit = share > 0 ? 0.035 + 0.45 * turned : 0;
  return one < lit ? 0.80 + 0.20 * two : one < lit + turned ? 0.29 + 0.37 * two : Math.min(1, share * 8) * (0.02 + 0.11 * two * two);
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

// Drzewa dla liści na ziemi (opadle.js): miejsce, promień korony, wysokość, stopień jesieni i liść gatunku (pola atlasu listek.webp, długość w m).
const LITTER = { lipa: { tiles: [0, 1], size: 0.095 }, klon: { tiles: [2, 3], size: 0.13, rust: true }, platan: { tiles: [2, 3], size: 0.17 }, jesion: { tiles: [4], size: 0.075, litter: 0.8 }, topola: { tiles: [5, 0], size: 0.085 }, kasztan: { tiles: [4], size: 0.15, rust: true, litter: 1.3 }, glediczja: { tiles: [5], size: 0.05 },
  młode: { tiles: [4, 5], size: 0.08, rust: true, litter: 0.8 }, iglak: { tiles: [4], size: 0.05, litter: 0 }, dąb: { tiles: [6], size: 0.13, rust: true, litter: 0.8 }, miłorząb: { tiles: [7], size: 0.08 } };
for (const k in LITTER) LITTER[k].litter ??= 1;
export const treeCount = () => all.m.length / 16;
// Drzewo stojące najbliżej punktu (w promieniu r): korona, wysokość i gatunek dla liści spadających w sciolka.js.
export function treeAt(x, z, r) {
  const { m, c } = all; let best = r * r, i = -1; for (let j = 0; j < m.length; j += 16) { const d = (m[j + 12] - x) ** 2 + (m[j + 14] - z) ** 2; if (d < best) { best = d; i = j; } }
  if (i < 0) return null; const S = SPECIES[Math.floor(c[(i / 16) * 3] / 4)]; return { crown: Math.hypot(m[i], m[i + 1], m[i + 2]) * S.r, h: Math.hypot(m[i + 4], m[i + 5], m[i + 6]), name: S.name };
}
export function fallenFrom() {
  const { m, c } = all, out = [];
  for (let i = 0; i < m.length; i += 16) { if (m[i + 13] > 0.5) continue; const q = (i / 16) * 3, k = Math.floor(c[q] / 4), S = SPECIES[k], w = Math.hypot(m[i], m[i + 1], m[i + 2]); out.push({ x: m[i + 12], z: m[i + 14], r: w * S.r, h: Math.hypot(m[i + 4], m[i + 5], m[i + 6]), fall: Math.floor(c[q + 1] / 4) / 63, k: LITTER[S.name] }); }
  return out;
}

export function buildTrees(tile, key) {
  for (let i = 0, p = tile.props ?? []; i < p.length; i += 5) if (p[i] === PROP.BENCH) trample(p[i + 1] / 100, p[i + 2] / 100, 1.35, 0.80); // wydeptane przed ławkami
  const wDonicach = tile.drzewka ?? [], n = tile.trees.length / 2, razem = n + wDonicach.length; // drzewka: [x, z, wysokość ziemi, wysokość] w metrach
  if (!razem) return null;
  seed = [...key].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;
  const walls = [], pts = [], group = new THREE.Group(), m = new THREE.InstancedMesh(GEOMETRY[1], farMaterial, razem), box = new THREE.Box3();
  for (const b of tile.buildings) if (b.y0 < 900) { const r = unpack(b.r[0]); r.forEach((a, i) => walls.push([...a, ...r[(i + 1) % r.length]])); }
  for (let i = 0; i < n; i++) pts.push([tile.trees[2 * i] / 100, tile.trees[2 * i + 1] / 100]);
  const o = new THREE.Object3D(), c = new THREE.Color();
  pts.forEach(([x, z], i) => {
    let k = pickSpecies(x, z); k = !zamek && wOgrodzie(x, z) ? (hash(x, z) < 0.3 ? K.glediczja : K.młode) : cityKind(x, z) ?? k; /* losowanie wyżej zostaje, żeby sąsiednie drzewa się nie zmieniły */ const cherry = k < 0, skan = cherry || zamek ? 0 : wysokoscDrzewa(x, z); if (skan > 12 && k === K.młode) k = K.lipa; if (cherry) k = K.młode; const S = SPECIES[k];
    // Wiek: wspólny dla miejsca, z rozrzutem; ciasno rosnące drzewa mają węższe korony.
    const old = Math.min(1, Math.max(0, 0.5 * hash(Math.floor(x / 60), Math.floor(z / 60) + 9) + 0.62 * rand() ** 1.2 - 0.06)), room = clearance(x, z, walls), mate = pts.reduce((d, q, j) => (j === i ? d : Math.min(d, Math.hypot(q[0] - x, q[1] - z))), 30);
    let h = cherry ? rr(3.6, 4.6) : S.h[0] + (S.h[1] - S.h[0]) * old, w = h * rr(0.88, 1.18) * (cherry ? 1.5 : 1); const most = Math.min(room + 0.4, Math.max(1.6, mate * 0.92)) / (S.r * 1.15);
    const smukle = skan ? 2.2 : 1.5; if (skan) { const s = Math.min(S.h[1] * 1.3, Math.max(S.h[0] * 0.55, skan)) / h; h *= s; w *= s; } // wysokość ze skanu GUGiK; takie drzewo może być smuklejsze
    if (w > most) { w = Math.max(3.5, most, h * (skan ? 0.45 : 0.56)); h = Math.min(h, w * smukle); if (w * S.r > room + 0.8) { w = Math.max(3.5, (room + 0.4) / (S.r * 1.15)); h = Math.min(h, w * smukle); } }
    o.position.set(x, 0, z); o.rotation.y = rand() * 6.283; o.scale.set(w, h, w * rr(0.92, 1.08)); o.updateMatrix(); box.expandByPoint(o.position.clone().setY(h)).expandByPoint(o.position);
    const l = rr(0.84, 1.14) * (0.94 + 0.12 * hash(Math.floor(x / 46), Math.floor(z / 46) + 3)); c.setRGB(rr(0.90, 1.12) * l, l, rr(0.84, 1.1) * l);
    if (k === K.klon && rand() < 0.035) c.setRGB(0.62 * l, 0.17 * l, 0.72 * l); // pojedyncze klony purpurowe: w czerwcu ciemnobordowe, nie rude
    c.r += 4 * k + 0.001; c.g += 4 * Math.round(63 * fallOf(k, x, z)); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); all.m.push(...o.matrix.elements); all.c.push(c.r, c.g, c.b);
    trample(x, z, Math.min(2.2, 0.35 + h * 0.075), 0.95); if (w * S.r > 3) trample(x, z, w * S.r * 0.9, 0.34); // goła ziemia przy pniu, rzadsza trawa w cieniu
  });
  wDonicach.forEach(([x, z, y, h], i) => { // glediczje w donicach trybuny: stoją wyżej niż ziemia
    const k = K.glediczja, w = h * 1.05, l = 0.94 + 0.12 * hash(x, z); o.position.set(x, y, z); o.rotation.y = hash(z, x) * 6.283; o.scale.set(w, h, w); o.updateMatrix(); box.expandByPoint(o.position.clone().setY(y + h)); c.setRGB(l, l, l);
    c.r += 4 * k + 0.001; c.g += 4 * Math.round(63 * fallOf(k, x, z)); m.setMatrixAt(n + i, o.matrix); m.setColorAt(n + i, c); all.m.push(...o.matrix.elements); all.c.push(c.r, c.g, c.b);
  });
  m.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); m.boundingSphere.radius += 7;
  m.customDepthMaterial = depthMaterial; m.castShadow = m.receiveShadow = true; m.name = 'drzewa';
  m.onBeforeShadow = (r, q, cam, light, g) => g.setDrawRange(0, BODY); m.onAfterShadow = (r, q, cam, light, g) => g.setDrawRange(BODY, Infinity);
  m.userData.lod = { get at() { return DIST_AT * reach; }, own: true, near: GEOMETRY[1], far: GEOMETRY[2] };
  group.add(m); dirty = true;
  if (!nearMesh) group.add(makeNear());
  return group;
}
