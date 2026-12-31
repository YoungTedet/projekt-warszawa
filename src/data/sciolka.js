// Ściółka ulicy: gdzie leżą liście, piach, chwasty i drobne śmieci. Rozmieszczenie wymyślone, powtarzalne, bez three.js i bez sieci.
// Nic nie jest rozsiane równo: każda rzecz pochodzi od źródła (drzewo, krawężnik, ściana, studzienka, kosz, wiata, ławka, rabata),
// a wiatr i deszcz zbierają liście z sąsiednich drzew w pasma przy krawężnikach i w kąty ścian. Pola 8 m liczą się dopiero, gdy gracz jest blisko.
// Rysuje i porusza src/world/sciolka.js; tekstury i licencje: docs/tekstury.md.
import { unpack } from './load.js';
import { PROP } from './props.js';
import { PLANTS } from './rabaty.js';
import { inQuarter } from './podworka.js';
import { distToSegment, inPolygon } from '../geo/polygon.js';
import { toLocal, HALL } from '../landmarks/dworzec-hala.js';

export const POLE = 8, ILE = 8; // bok pola w metrach; liczb na jedną rzecz: x, z, obrót, wielkość (m), obrazek, wysokość, barwa, kolejność 0–1 (niższa zostaje przy małej gęstości)
export const CO = { LIPA: 0, KLON: 2, OWAL: 4, PLAMISTY: 6, WASKI: 7, SUCHY: 8, JESIEN: 16, PET: 24, PARAGON: 25, ULOTKA: 26, KAPSEL: 27, KARTON: 28, PLATEK: 29, GALAZKA: 30, SERWETKA: 31 }; // pola atlasu tex/sciolka.webp (8 × 4)
export const lekkie = (k) => k < 24 || k === CO.PARAGON || k === CO.ULOTKA || k === CO.PLATEK || k === CO.SERWETKA; // co porywa podmuch
// Pora roku: 0 lato (mało liści, zielone i suche), 1 jesień. Jesień jest przygotowana, ale nigdzie jej nie włączamy.
export const SEZON = { jesien: 0 };
const MORE = 5; // ile razy więcej liści jesienią

// Barwy świeżych liści jak `tint` w SPECIES (world/trees.js), jesienne uzgodnione z drzewami. Obrazek i wielkość liścia według gatunku; ,5 = zwężony listek.
const KIND = { lipa: ['#5a7a33', '#c9a227', CO.LIPA, 0.115], klon: ['#4d7030', '#d0741f', CO.KLON, 0.14], platan: ['#6b8240', '#b58a2e', CO.KLON, 0.165], jesion: ['#527238', '#d8b83a', CO.OWAL + 0.5, 0.085], topola: ['#57733d', '#d4b030', CO.LIPA, 0.085], kasztan: ['#43672a', '#a8692a', CO.OWAL + 0.5, 0.15], glediczja: ['#7f9f45', '#dcc046', CO.OWAL + 0.5, 0.05], młode: ['#67883a', '#c2602a', CO.OWAL, 0.09] };
const lin = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
for (const k in KIND) { KIND[k][0] = lin(KIND[k][0]); KIND[k][1] = lin(KIND[k][1]); }
// Trzy składowe liniowe 0–2 w jednej liczbie; rozpakowuje je shader.
export const barwa = (r, g, b) => { const q = (v) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v / 2)))); return q(r) + 256 * q(g) + 65536 * q(b); };
const GRAY = 1.41; // obrazki świeżych liści niosą samą jasność podzieloną przez tyle
const PETALS = [[0.80, 0.50, 0.62], [0.92, 0.90, 0.86], [0.55, 0.42, 0.78], [0.90, 0.72, 0.22]];

const rng = (x, z, salt) => { let s = (Math.imul(Math.round(x * 100), 374761393) ^ Math.imul(Math.round(z * 100), 668265263) ^ Math.imul(salt, 1274126177)) | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const some = (r, mean) => { const n = Math.floor(mean); return n + (r() < mean - n ? 1 : 0); };
const cell = (i, j) => i * 100003 + j, at = (v) => Math.floor(v / POLE), clamp = (v) => Math.min(1, Math.max(0, v));
// Skupiska co kilka metrów: pasma liści mają przerwy.
const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const patch = (x, z, d) => { const u = x / d, v = z / d, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
const STREETS = new Set(['Złota', 'Chmielna', 'Zielna']);
const TOP = 0.17, SLOPE = 0.62; // przekrój krawężnika jak w skate/kerbs.js

export class Sciolka {
  // wolne(x, z, r) – nic tam nie stoi i to poziom ulicy; tor(x, z), jezdnia(x, z) – torowisko i pas ruchu; trawa(x, z); drzewo(x, z) – opis drzewa z world/trees.js albo null
  constructor(city, { wolne, tor, jezdnia, trawa = () => false, drzewo = () => null }) {
    Object.assign(this, { city, wolne, tor, jezdnia, trawa, drzewo }); this.src = new Map(); this.ready = false;
    this.trees = new Map(); this.water = city.staw ? [[city.staw.ring]] : []; this.lines = [];
  }
  put(x, z, ...rest) { const k = cell(at(x), at(z)); let c = this.src.get(k); if (!c) this.src.set(k, (c = { kerb: [], wall: [], spot: [] })); return (what) => c[what].push(x, z, ...rest); }
  // Spis źródeł w polach, po jednym kaflu na krok.
  *index() {
    for (const t of Object.values(this.city.tiles)) {
      for (let i = 0; i < (t.trees?.length ?? 0); i += 2) { const x = t.trees[i] / 100, z = t.trees[i + 1] / 100, k = cell(at(x), at(z)); if (!this.trees.has(k)) this.trees.set(k, []); this.trees.get(k).push([x, z]); }
      for (const a of t.areas ?? []) if (a.k === 'water') this.water.push(a.r.map(unpack));
      for (const r of t.roads ?? []) if (STREETS.has(r.n)) { const p = unpack(r.p); for (let i = 1; i < p.length; i++) this.lines.push([...p[i - 1], ...p[i]]); }
      // Krawężnik: punkt co 1,6 m; chodnik po prawej, czyli w stronę (−uz, ux).
      for (const f of t.kerbs ?? []) {
        let X = 0, Z = 0, left = 0.8, last = null;
        for (let i = 1; i < f.length; i += 4) {
          X += f[i]; Z += f[i + 1]; const p = [X / 100, Z / 100, f[i + 2] / 100];
          if (last) { const L = Math.hypot(p[0] - last[0], p[1] - last[1]); if (L > 1e-3) { const ux = (p[0] - last[0]) / L, uz = (p[1] - last[1]) / L; let s = left; for (; s < L; s += 1.6) this.put(last[0] + ux * s, last[1] + uz * s, ux, uz, last[2] + ((p[2] - last[2]) * s) / L)('kerb'); left = s - L; } }
          last = p;
        }
      }
      // Ściana: punkt co 2 m i każdy kąt wklęsły. Zewnętrzny pierścień ma dodatnie pole, więc na zewnątrz jest (dz, −dx).
      for (const b of t.buildings) {
        if (b.k || b.y0 > 30 || b.y1 - b.y0 < 200) continue;
        for (const flat of b.r) { const r = unpack(flat), n = r.length; let left = 1; for (let i = 0; i < n; i++) {
          const a = r[i], q = r[(i + 1) % n], w = r[(i + 2) % n], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < 0.05) continue; const ux = (q[0] - a[0]) / L, uz = (q[1] - a[1]) / L; let s = left;
          for (; s < L; s += 2) this.put(a[0] + ux * s, a[1] + uz * s, uz, -ux, 0)('wall'); left = s - L;
          const M = Math.hypot(w[0] - q[0], w[1] - q[1]); if (M < 0.6 || L < 0.6) continue; const vx = (w[0] - q[0]) / M, vz = (w[1] - q[1]) / M;
          if (ux * vz - uz * vx < -0.5) { const nx = uz + vz, nz = -ux - vx, d = Math.hypot(nx, nz) || 1; this.put(q[0], q[1], nx / d, nz / d, 1)('wall'); }
        } }
      }
      for (let i = 0; i < (t.covers?.length ?? 0); i += 4) if (t.covers[i] === 0 || t.covers[i] === 6) this.put(t.covers[i + 1] / 100, t.covers[i + 2] / 100, -1, t.covers[i + 3] / 1000, 0)('spot');
      for (let i = 0; i < (t.props?.length ?? 0); i += 5) { const k = t.props[i]; if (k === PROP.BIN || k === PROP.SHELTER || k === PROP.BENCH || k === PROP.KIOSK || k === PROP.CAFE) this.put(t.props[i + 1] / 100, t.props[i + 2] / 100, k, t.props[i + 3] / 1000, t.props[i + 4] / 100)('spot'); }
      yield;
    }
    for (const l of PLANTS) for (let i = 0; i < l.length; i += 6) if (l[i + 5] < 0.01 && l !== PLANTS[2] && l[i + 3] < 0.3) this.put(l[i], l[i + 1], -2, l[i + 2], l[i + 3])('spot'); // rabaty; bez donic i trybuny
    this.ready = true;
  }
  // Ile liści przynosi okolica: 0 bez drzew, ok. 1 pod koroną, więcej w szpalerze.
  shade(x, z) { let s = 0; const a = at(x), b = at(z); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const t of this.trees.get(cell(i, j)) ?? []) s += Math.exp(-((t[0] - x) ** 2 + (t[1] - z) ** 2) / 64); return Math.min(2.2, s); }
  nearTree(x, z) { let best = 196, o = null; const a = at(x), b = at(z); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const t of this.trees.get(cell(i, j)) ?? []) { const d = (t[0] - x) ** 2 + (t[1] - z) ** 2; if (d < best) { best = d; o = t; } } return o; }
  // Wysokość krawężnika i skosu za nim (rysuje je ground.js); 0 na jezdni i dalej na chodniku.
  height(x, z) {
    let h = 0; for (let i = at(x - 1); i <= at(x + 1); i++) for (let j = at(z - 1); j <= at(z + 1); j++) { const l = this.src.get(cell(i, j))?.kerb; if (l) for (let k = 0; k < l.length; k += 5) {
      const dx = x - l[k], dz = z - l[k + 1], t = dx * l[k + 2] + dz * l[k + 3]; if (t < -0.85 || t > 0.85) continue; const d = dz * l[k + 2] - dx * l[k + 3]; if (d < 0 || d > SLOPE) continue; h = Math.max(h, d <= TOP ? l[k + 4] : (l[k + 4] * (SLOPE - d)) / (SLOPE - TOP)); } }
    return h;
  }
  free(x, z, r = 0.05) { const [u, v] = toLocal(x, z); return !(Math.abs(u) < HALL.U && Math.abs(v) < HALL.V) && this.wolne(x, z, r) && !this.water.some((w) => inPolygon(x, z, w)); } // hala dworca nie ma w kolizjach dachu
  leaf(r, x, z) {
    const near = this.nearTree(x, z), o = near && this.drzewo(near[0], near[1]), name = KIND[o?.name] ? o.name : 'lipa', [green, gold, tile, size] = KIND[name], fall = SEZON.jesien, q = r(), g = 0.78 + 0.44 * r(), two = r() < 0.5 ? 0 : 1; // iglak nie zrzuca liści, bierzemy sąsiedztwo
    const c = o?.tint && !fall ? [o.tint.r, o.tint.g, o.tint.b] : fall ? gold : green, s = size * (0.72 + 0.5 * r());
    if (q < (fall ? 0.5 : 0.24)) return [s, tile + two, barwa(c[0] * GRAY * g, c[1] * GRAY * g, c[2] * GRAY * g)];
    if (fall && q < 0.78) return [s, CO.JESIEN + Math.floor(r() * 8), barwa(g, g, g)];
    if (!fall && q < 0.44) return [s * 0.85, CO.PLAMISTY + two, barwa(g * 0.9, g * 0.86, g * 0.7)];
    return [s * 0.92, CO.SUCHY + (name === 'klon' || name === 'platan' ? (r() < 0.6 ? 5 : 3) : [2, 3, 4, 6, 4, 6, 2, 0][Math.floor(r() * 8)]), barwa(g, g * 0.97, g * 0.92)];
  }
  // Zawartość pola: drobne (po ILE liczb), piach [x, z, obrót, długość, szerokość, siła], chwasty [x, z, obrót, skala, wysokość], kubki [x, z, obrót, barwa 0–1].
  make(i, j) {
    const out = { d: [], piach: [], chwasty: [], kubki: [] }, src = this.src.get(cell(i, j)), trees = this.trees.get(cell(i, j)), D = out.d, fall = SEZON.jesien ? MORE : 1, cx = (i + 0.5) * POLE, cz = (j + 0.5) * POLE;
    if (!src && !trees) return out;
    const yard = inQuarter(cx, cz), rich = yard || this.lines.some((l) => distToSegment(cx, cz, ...l) < 18) ? 1.55 : 1;
    const add = (r, x, z, s, tile, tint, y) => D.push(x, z, r() * 6.2832, s, tile, y ?? this.height(x, z), tint, r());
    const drop = (r, x, z, y) => add(r, x, z, ...this.leaf(r, x, z), y);
    const thing = (r, x, z, k, y) => { const g = 0.72 + 0.4 * r(); add(r, x, z, { [CO.PET]: 0.045, [CO.PARAGON]: 0.15, [CO.ULOTKA]: 0.20, [CO.KAPSEL]: 0.034, [CO.KARTON]: 0.13, [CO.GALAZKA]: 0.10 + 0.16 * r(), [CO.SERWETKA]: 0.11, [CO.PLATEK]: 0.03 }[k], k, barwa(g, g, g * 0.96), y); };
    // Pod drzewem: gęściej bliżej pnia i po jednej stronie, dokąd zwiewa.
    for (const [x, z] of trees ?? []) {
      const o = this.drzewo(x, z); if (o?.name === 'iglak') continue; const r = rng(x, z, 1), R = Math.min(6.5, (o?.crown ?? 3.2) * 1.15), n = some(r, 21 * rich * fall * (0.5 + r()) * Math.min(1.5, R / 3.6));
      for (let k = 0; k < n; k++) { const a = r() * 6.2832, d = 0.3 + R * r() ** 0.8, px = x + Math.cos(a) * d + 0.6, pz = z + Math.sin(a) * d + 0.35; if (this.trawa(px, pz) && r() < 0.35) continue; if (this.tor(px, pz) || (this.jezdnia(px, pz) && r() > 0.07) || !this.free(px, pz)) continue; drop(r, px, pz, this.trawa(px, pz) ? 0.035 : undefined); if (r() < 0.05) thing(r, px, pz, CO.GALAZKA); }
    }
    // Pasmo przy krawężniku: większość tuż przy licu od strony jezdni, trochę na kamieniu i za nim.
    const K = src?.kerb ?? [];
    for (let q = 0; q < K.length; q += 5) {
      const x = K[q], z = K[q + 1], ux = K[q + 2], uz = K[q + 3], h = K[q + 4], r = rng(x, z, 2), T = this.shade(x, z), P = clamp((patch(x, z, 4.5) - 0.34) * 2.6), low = h < 0.03 ? 0.4 : 1, spot = (d, s) => [x + ux * s - uz * d, z + uz * s + ux * d], open = (p) => !this.tor(...p) && this.free(...p);
      for (let k = some(r, (0.28 + 3.6 * T * P) * rich * fall * low); k > 0; k--) { const back = r() < 0.2, d = back ? 0.03 + 0.7 * r() : -(0.035 + 0.42 * r() ** 2.4), p = spot(d, (r() - 0.5) * 1.7); if (open(p)) drop(r, ...p, back ? undefined : 0); }
      if (r() < 0.62 * low) { const L = 1.5 + 1.6 * r(), w = 0.16 + 0.34 * P * r() + 0.08 * r(), p = spot(-w * 0.55, 0); if (open(p)) out.piach.push(...p, Math.atan2(uz, ux), L, w * 2, (0.34 + 0.5 * P) * (rich > 1 ? 1.15 : 0.9)); }
      if (r() < 0.085 * rich) { const p = spot(-0.05 - 0.22 * r(), r() - 0.5); if (open(p)) thing(r, ...p, CO.PET, 0); }
      if (r() < 0.012 * rich) { const p = spot(-0.08 - 0.2 * r(), r() - 0.5); if (open(p)) thing(r, ...p, [CO.PARAGON, CO.SERWETKA, CO.ULOTKA, CO.KAPSEL, CO.KARTON][Math.floor(r() * 5)], 0); }
      if (h > 0.05 && r() < (yard ? 0.13 : 0.045 * rich)) { const p = spot(r() < 0.6 ? -0.012 : 0.19, r() - 0.5); if (open(p)) out.chwasty.push(...p, r() * 6.28, 0.45 + 0.6 * r(), p && this.height(...p)); }
    }
    // Przy ścianie, a najwięcej w kącie, z którego wiatr nie wywiewa.
    const W = src?.wall ?? [];
    for (let q = 0; q < W.length; q += 5) {
      const x = W[q], z = W[q + 1], nx = W[q + 2], nz = W[q + 3], nook = W[q + 4], r = rng(x, z, 3), T = this.shade(x, z), P = nook ? 1 : clamp((patch(x + 40, z, 5) - 0.42) * 2.4), spot = (d, s) => [x + nx * d - nz * s, z + nz * d + nx * s];
      if (!this.free(...spot(0.22, 0), 0.12)) continue; const ok = (p) => !this.jezdnia(...p) && !this.tor(...p) && this.free(...p, 0.035);
      for (let k = some(r, (nook ? 2.5 + 9 * T : (0.05 + 1.5 * T) * P) * rich * fall); k > 0; k--) { const d = 0.06 + (nook ? 0.75 : 0.4) * r() ** 1.9, p = spot(d, (r() - 0.5) * (nook ? 1.1 * d + 0.1 : 2)); if (ok(p)) drop(r, ...p); }
      if (r() < (nook ? 0.9 : 0.22 * rich)) { const w = 0.14 + 0.2 * r(), p = spot(w * 0.7, 0); if (ok(p)) out.piach.push(...p, Math.atan2(nx, -nz), nook ? 1 : 1.4 + r(), w * 2, nook ? 0.6 : 0.4); }
      if (r() < (yard ? 0.17 : 0.03 * rich)) { const p = spot(0.045, (r() - 0.5) * (nook ? 0 : 1.6)); if (ok(p)) out.chwasty.push(...p, r() * 6.28, 0.5 + 0.75 * r(), 0); }
      if (r() < (nook ? 0.22 : 0.022) * rich) { const p = spot(0.12 + 0.25 * r(), 0); if (ok(p)) thing(r, ...p, [CO.PARAGON, CO.SERWETKA, CO.ULOTKA, CO.KARTON, CO.PET, CO.PET][Math.floor(r() * 6)]); }
    }
    const S = src?.spot ?? [];
    for (let q = 0; q < S.length; q += 5) {
      const x = S[q], z = S[q + 1], k = S[q + 2], a = S[q + 3], len = S[q + 4], r = rng(x, z, 4 + k), ring = (lo, hi) => { const t = r() * 6.2832, d = lo + (hi - lo) * r() ** 1.5; return [x + Math.cos(t) * d, z + Math.sin(t) * d]; }, ok = (p) => !this.jezdnia(...p) && !this.tor(...p) && this.free(...p);
      const few = (mean, lo, hi, what) => { for (let n = some(r, mean); n > 0; n--) { const p = ring(lo, hi); if (ok(p)) thing(r, ...p, what); } };
      const cup = (chance, lo, hi) => { if (r() < chance) { const p = ring(lo, hi); if (ok(p) && this.free(...p, 0.09)) out.kubki.push(...p, r() * 6.28, r()); } };
      if (k === -1) { const T = this.shade(x, z); for (let n = some(r, (1 + 3 * T) * fall); n > 0; n--) { const p = ring(0.18, 0.5); if (!this.tor(...p) && this.free(...p)) drop(r, ...p); } out.piach.push(x, z, a, 1.1, 0.8, 0.45); }
      else if (k === -2) { const n = some(r, 0.28); for (let m = 0; m < n; m++) { const p = ring(0.3, 1.1); if (this.trawa(...p) || !ok(p)) continue; const c = PETALS[a % 4]; add(r, ...p, 0.026 + 0.014 * r(), CO.PLATEK, barwa(...c)); } }
      else if (k === PROP.BIN) { few(3.2 * rich, 0.3, 0.95, CO.PET); few(0.5 * rich, 0.35, 1.2, CO.PARAGON); few(0.35, 0.35, 1.1, CO.SERWETKA); few(0.5, 0.3, 1, CO.KAPSEL); cup(0.22 * rich, 0.34, 0.6); }
      else if (k === PROP.SHELTER) { const hw = Math.max(1, len / 2); few(6, 0.4, hw + 0.9, CO.PET); few(0.9, 0.5, hw + 0.6, CO.PARAGON); few(0.4, 0.5, hw, CO.ULOTKA); few(0.5, 0.4, hw, CO.KAPSEL); cup(0.35, 0.6, hw); }
      else if (k === PROP.BENCH) { few(1.3 * rich, 0.4, 1.1, CO.PET); few(0.4, 0.4, 1, CO.KAPSEL); few(0.12, 0.5, 1.1, CO.SERWETKA); cup(0.07, 0.45, 0.8); }
      else if (k === PROP.KIOSK) { few(3, 1.4, 2.4, CO.PET); few(1.2, 1.4, 2.4, CO.PARAGON); few(0.5, 1.4, 2.2, CO.ULOTKA); }
      else if (k === PROP.CAFE) { few(0.6, 0.5, 1.4, CO.PET); few(0.22, 0.5, 1.4, CO.SERWETKA); }
    }
    return out;
  }
}

// Pytania o podłoże z kolizji i mapy jezdni (`ground` = Ground.of(city) z people/podloze.js). Pas ruchu zaczyna się 0,45 m od krawędzi jezdni.
const TRACK = 3;
export function podloze(collision, ground) {
  const low = (x, z) => { for (const s of collision.near(x, z)?.solids ?? []) if (s.y0 > 1 && !s.off && x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && inPolygon(x, z, s.rings)) return true; return false; }; // pod dachem, w podcieniu i w bramie
  return {
    wolne: (x, z, r) => !collision.hits(x, z, 0, r, 0.6, 0, 0.05) && Math.abs(collision.floor(x, z, 0, 0.05)) < 0.02 && !low(x, z) && !collision.water(x, z),
    tor: (x, z) => ground.at(x, z, 0, false) === TRACK, jezdnia: (x, z) => { const k = ground.at(x, z, -0.45, false); return k === 1 || k === 2; },
  };
}
