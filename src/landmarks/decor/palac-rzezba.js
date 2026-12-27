// Rzeźba i drobna architektura Pałacu: przekroje wyciągane wzdłuż osi, posągi w niszach, kandelabry, gzymsy łukowe, konsole.
// Wszystko pisze do jednego Carvera. Czwarta liczba aWall to znacznik dla shadera w decor/palac-kultury.js (TAG).
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';

// Znaczniki: kamień ze spoinami i zabrudzeniami, rzecz gładka (metal, rzeźba, płot), wnętrze portyku (nocą ciepłe światło), loggia wieży (nocą jasna), klosz.
export const TAG = { STONE: 0.31, PLAIN: 2.25, PORCH: 2.5, LOGGIA: 2.75, GLOBE: 3 }; // bryły mają tu 0…1, więc znaczniki się z nimi nie mylą
export const tagged = (c, tag, make) => { const e = c.mb.e, from = e.length; make(); for (let i = from; i < e.length; i += 4) if (e[i + 2] === -1) e[i + 3] = tag; };
export const plain = (c, make) => tagged(c, TAG.PLAIN, make);

// Drugi Carver w obróconym układzie, który dopisuje do tej samej siatki.
export const turned = (c, frame) => { const k = new Carver(frame); k.mb = c.mb; k.k = c.mb.count % 4093; return k; };

// pierścień: [u, y, v, ru, rv, nachylenie osi w stronę v, siła fałd]
export function sweeper(c) {
  const sweep = (rings, col, n = 22, fold = 0, waves = 9) => {
    const C = new THREE.Color(col), P = rings.map(([u, y, v, ru, rv, tilt = 0, f = 1], k) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, w = 1 + fold * f * Math.cos(a * waves + k * 0.35), x = Math.cos(a) * ru * w, z = Math.sin(a) * rv * w; return [u + x, y + z * Math.sin(tilt), v + z * Math.cos(tilt)]; }));
    const at = (k, i) => P[Math.max(0, Math.min(P.length - 1, k))][(i + n) % n], first = c.mb.count, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((x, j) => x - b[j]);
    P.forEach((row, k) => row.forEach((q, i) => {
      let N = cross(sub(at(k, i + 1), at(k, i - 1)), sub(at(k + 1, i), at(k - 1, i))); const m = rings[k], o = sub(q, m); if (N[0] * o[0] + N[1] * o[1] + N[2] * o[2] < 0) N = N.map((x) => -x);
      const L = Math.hypot(...N) || 1, [x, z] = c.world(q[0], q[2]); c.mb.vert(x, q[1], z, (N[0] * c.c - N[2] * c.s) / L, N[1] / L, (N[0] * c.s + N[2] * c.c) / L, C, 0, 0, -1, TAG.PLAIN);
    }));
    const a = at(0, 0), N = cross(sub(at(0, 1), a), sub(at(1, 0), a)), o = sub(a, rings[0]), cr = N[0] * o[0] + N[1] * o[1] + N[2] * o[2];
    for (let k = 0; k < P.length - 1; k++) for (let i = 0; i < n; i++) { const p = first + k * n + i, q = first + k * n + ((i + 1) % n), d = p + n, e = q + n; if (cr > 0) { c.mb.tri(p, q, d); c.mb.tri(q, e, d); } else { c.mb.tri(p, d, q); c.mb.tri(q, d, e); } }
  };
  const limb = (a, b, r0, r1, col) => sweep([0, 0.02, 0.5, 0.98, 1].map((t, i) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, i % 4 ? r0 + (r1 - r0) * t : 0.02, i % 4 ? r0 + (r1 - r0) * t : 0.02, Math.abs(b[1] - a[1]) > 0.7 * Math.hypot(b[0] - a[0], b[2] - a[2]) ? 0 : 1.2]), col, 10);
  return { sweep, limb };
}

// Stojący posąg twarzą w stronę +v; wysokość ok. 2,45 m. kind: 0 robotnik z młotem, 1 kobieta ze snopem, 2 uczony z księgą, 3 sportsmenka z piłką.
export function figure(c, u, y, v, kind, col = 0xc9bc9e) {
  const { sweep, limb } = sweeper(c), skirt = kind === 1 || kind === 2, lean = kind % 2 ? 0.05 : -0.05, k = kind % 2 ? 1 : -1;
  c.box(u - 0.5, u + 0.5, v - 0.36, v + 0.36, y, y + 0.16, col); y += 0.16;
  if (skirt) sweep([[u, y, v, 0.33, 0.27], [u, y + 0.5, v, 0.31, 0.25], [u + lean, y + 0.95, v + 0.01, 0.29, 0.22], [u + lean, y + 1.25, v, 0.23, 0.17]], col, 20, 0.08, 8);
  else { for (const s of [-1, 1]) { const fwd = s === k ? 0.1 : 0; sweep([[u + s * 0.17, y, v + fwd, 0.1, 0.17], [u + s * 0.17, y + 0.1, v + fwd * 0.9, 0.09, 0.11], [u + s * 0.16, y + 0.6, v + fwd * 0.7, 0.115, 0.12], [u + s * 0.12 + lean, y + 1.2, v, 0.155, 0.16]], col, 10, 0.04, 5); } }
  sweep([[u + lean, y + 1.12, v, 0.24, 0.17], [u + lean, y + 1.32, v, 0.21, 0.15], [u + lean * 0.5, y + 1.62, v + 0.02, 0.28, 0.19], [u, y + 1.84, v, 0.3, 0.16], [u, y + 1.93, v, 0.19, 0.11], [u, y + 1.98, v, 0.075, 0.08], [u, y + 2.08, v + 0.01, 0.07, 0.08]], col, 18, 0.03, 7);
  sweep([[0, 0.02], [0.03, 0.07], [0.12, 0.105], [0.21, 0.115], [0.29, 0.085], [0.33, 0.01]].map(([h, q]) => [u + lean * 0.4, y + 2.03 + h, v + 0.03, q * 0.88, q]), col, 12);
  if (kind % 2) sweep([[0, 0.02], [0.04, 0.12], [0.14, 0.135], [0.24, 0.1], [0.28, 0.02]].map(([h, q]) => [u + lean * 0.4, y + 2.12 + h, v - 0.03, q, q * 0.95]), col, 12, 0.05, 6);
  const hand = (s, ex, ey, ez, hx, hy, hz) => { limb([u + s * 0.3, y + 1.78, v], [u + s * ex, y + ey, v + ez], 0.085, 0.07, col); limb([u + s * ex, y + ey, v + ez], [u + s * hx, y + hy, v + hz], 0.07, 0.05, col); };
  if (kind === 0) { hand(1, 0.4, 1.36, 0.03, 0.42, 1.02, 0.14); hand(-1, 0.42, 1.4, 0.04, 0.14, 1.3, 0.26); limb([u + 0.42, y + 0.1, v + 0.17], [u + 0.42, y + 1.12, v + 0.15], 0.035, 0.035, col); c.box(u + 0.3, u + 0.54, v + 0.08, v + 0.26, y, y + 0.17, col); }
  else if (kind === 1) { hand(1, 0.38, 1.4, 0.06, 0.12, 1.36, 0.26); hand(-1, 0.38, 1.38, 0.03, 0.4, 1.02, 0.08); sweep([[u + 0.2, y + 0.92, v + 0.22, 0.07, 0.07], [u + 0.22, y + 1.35, v + 0.24, 0.09, 0.09], [u + 0.28, y + 1.85, v + 0.22, 0.17, 0.13], [u + 0.29, y + 1.95, v + 0.22, 0.03, 0.03]], col, 12, 0.16, 6); }
  else if (kind === 2) { hand(1, 0.38, 1.38, 0.08, 0.08, 1.3, 0.28); hand(-1, 0.4, 1.4, 0, 0.38, 1.04, 0.1); c.box(u - 0.12, u + 0.16, v + 0.24, v + 0.32, y + 1.22, y + 1.6, col); }
  else { hand(1, 0.44, 1.46, 0.02, 0.3, 1.12, 0.2); hand(-1, 0.4, 1.4, 0, 0.44, 1.05, 0.05); sweep([[0, 0.02], [0.05, 0.1], [0.14, 0.14], [0.23, 0.1], [0.28, 0.02]].map(([h, q]) => [u + 0.3, y + 0.95 + h, v + 0.24, q, q]), col, 12); }
}

// Żeliwny kandelabr z sześcioma kloszami, wysokość ok. 4,4 m.
export function candelabrum(c, u, y, v) {
  const IRON = 0x1c211f, GLASS = 0xe9e6da;
  plain(c, () => {
    c.lathe(u, v, [[0.52, y], [0.52, y + 0.14], [0.36, y + 0.24], [0.3, y + 0.55], [0.36, y + 0.72], [0.2, y + 0.9], [0.13, y + 1.05], [0.1, y + 2.55], [0.17, y + 2.62], [0.1, y + 2.75], [0.07, y + 3.4]], 10, IRON);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 + 0.3, x = Math.cos(a), z = Math.sin(a); c.bar([u + x * 0.08, y + 2.6, v + z * 0.08], [u + x * 0.4, y + 2.52, v + z * 0.4], 0.06, IRON); c.bar([u + x * 0.4, y + 2.52, v + z * 0.4], [u + x * 0.62, y + 2.85, v + z * 0.62], 0.055, IRON); }
  });
  tagged(c, TAG.GLOBE, () => { const globe = (x, z, h) => c.lathe(x, z, [[0.07, h], [0.2, h + 0.18], [0.2, h + 0.32], [0.1, h + 0.52], [0, h + 0.62]], 9, GLASS); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 + 0.3; globe(u + Math.cos(a) * 0.62, v + Math.sin(a) * 0.62, y + 2.85); } globe(u, v, y + 3.4); });
}

// Kolumna toskańska: baza, trzon z lekkim zwężeniem i głowica z płytą; `leaf` dodaje koronę liści (skrzydło z kinem).
// base = [promień, wysokość, barwa]: okrągła baza zamiast kwadratowej płyty.
export function column(c, u, v, r, y0, y1, col, leaf = false, base = null) {
  if (base) { const [R, h, b] = base; c.lathe(u, v, [[R, y0], [R, y0 + h - 0.05], [R - 0.05, y0 + h], [r, y0 + h]], 24, b); } else c.box(u - r * 1.32, u + r * 1.32, v - r * 1.32, v + r * 1.32, y0, y0 + 0.24, col);
  const cap = leaf ? r * 2.1 : r * 0.72, H = y1 - y0 - cap;
  c.lathe(u, v, [[r * 1.28, y0 + 0.24], [r * 1.3, y0 + 0.36], [r * 1.12, y0 + 0.46], [r * 1.05, y0 + 0.6], [r + 0.02, y0 + 0.72], [r + 0.02, y0 + H * 0.4], [r * 0.95 + 0.01, y0 + H * 0.75], [r * 0.9, y0 + H - 0.16], [r * 1.0, y0 + H - 0.12], [r * 1.0, y0 + H], ...(leaf ? [[r * 0.92, y0 + H + 0.02], [r * 0.96, y0 + H + cap * 0.7]] : [[r * 0.92, y0 + H + 0.03], [r * 1.2, y1 - r * 0.32]])], 24, col);
  if (leaf) for (const [n, h, out, off] of [[8, 0.42, 1.28, 0], [8, 0.72, 1.4, 0.39]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + off, x = Math.cos(a), z = Math.sin(a), w = 0.27 * r, y = y0 + H, P = (q, s, h2) => [u + x * q * r - z * s, y + h2, v + z * q * r + x * s]; c.face([P(0.98, -w, 0), P(0.98, w, 0), P(1.08, w, cap * h * 0.7), P(1.08, -w, cap * h * 0.7)], col, [x, 0, z]); c.face([P(1.08, -w, cap * h * 0.7), P(1.08, w, cap * h * 0.7), P(out, w * 0.5, cap * h), P(out, -w * 0.5, cap * h)], col, [x, -0.6, z]); c.face([P(1.08, -w, cap * h * 0.7), P(1.08, w, cap * h * 0.7), P(out, w * 0.5, cap * h), P(out, -w * 0.5, cap * h)], col, [-x, 0.6, -z]); }
  const q = leaf ? 1.34 : 1.26; c.box(u - r * q, u + r * q, v - r * q, v + r * q, y1 - r * 0.32, y1, col, { bottom: true });
}

// Profil [[promień, y], …] obracany wokół (u, v) w granicach kątów od osi +v ku +u (stopnie). Profil idzie od dołu do góry.
export function arcBand(c, u, v, profile, a0, a1, step, col, tag = TAG.STONE) {
  const C = new THREE.Color(col), n = Math.max(1, Math.round((a1 - a0) / step)), R = Math.PI / 180;
  for (let j = 1; j < profile.length; j++) {
    const [r0, y0] = profile[j - 1], [r1, y1] = profile[j], L = Math.hypot(r1 - r0, y1 - y0); if (L < 1e-4) continue; const nr = (y1 - y0) / L, ny = (r0 - r1) / L, first = c.mb.count;
    for (let i = 0; i <= n; i++) { const a = (a0 + ((a1 - a0) * i) / n) * R, x = Math.sin(a), z = Math.cos(a), N = [(x * c.c - z * c.s) * nr, ny, (x * c.s + z * c.c) * nr]; for (const [r, y] of [[r0, y0], [r1, y1]]) { const [X, Z] = c.world(u + x * r, v + z * r); c.mb.vert(X, y, Z, ...N, C, 0, 0, -1, tag); } }
    for (let i = 0; i < n; i++) { const a = first + i * 2; c.mb.tri(a, a + 2, a + 1); c.mb.tri(a + 1, a + 2, a + 3); }
  }
}

// Konsola gzymsu w kształcie litery S, na ścianie patrzącej na +v: t wzdłuż ściany, n = lico, y = spód płyty.
export function console(c, t, n, y, h, out, w, col) {
  c.box(t - w / 2, t + w / 2, n - 0.1, n + out, y - h * 0.36, y, col, { bottom: true });
  const P = (x, yy, o) => [t + x, yy, n + o], a = w / 2, y0 = y - h, y1 = y - h * 0.36;
  c.face([P(-a, y0, out * 0.28), P(a, y0, out * 0.28), P(a, y1, out * 0.86), P(-a, y1, out * 0.86)], col, [0, -0.4, 1]);
  for (const s of [-1, 1]) c.face([P(s * a, y0, 0), P(s * a, y0, out * 0.28), P(s * a, y1, out * 0.86), P(s * a, y1, 0)], col, [s, 0, 0]);
  c.face([P(-a, y0, 0), P(a, y0, 0), P(a, y0, out * 0.28), P(-a, y0, out * 0.28)], col, [0, -1, 0]);
}

// Kartusz z girlandą i datą (napis dokłada palac-napisy.js): układ jak konsola, środek (t, y).
export function cartouche(c, t, n, y, s, col) {
  const { sweep } = sweeper(c), P = (x, yy, o) => [t + x * s, y + yy * s, n + o * s];
  const shape = [[-0.75, -1.5], [0.75, -1.5], [1.05, -0.9], [1.0, -0.2], [1.45, 0.05], [1.45, 1.25], [0.75, 1.55], [0.5, 2.1], [-0.5, 2.1], [-0.75, 1.55], [-1.45, 1.25], [-1.45, 0.05], [-1.0, -0.2], [-1.05, -0.9]];
  plain(c, () => {
    c.face([P(0, 0.4, 0.5), ...shape.map(([a, b]) => P(a, b, 0.42)), P(...shape[0], 0.42)], col, [0, 0, 1]);
    shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length]; c.face([P(...a, 0), P(...b, 0), P(...b, 0.42), P(...a, 0.42)], col, [a[0] + b[0], a[1] + b[1] - 0.6, 0]); });
    const roll = (x, yy, r) => sweep([[-0.05, 0.02], [0, r], [0.6, r], [0.66, 0.02]].map(([o, q]) => [t + x * s, y + yy * s, n + o * s, q * s, q * s, Math.PI / 2]), col, 12);
    for (const k of [-1, 1]) { roll(k * 0.42, 1.95, 0.32); roll(k * 0.4, -1.42, 0.26); roll(k * 2.35, -0.05, 0.36); c.box(t + k * 1.4 * s, t + k * 2.3 * s, n, n + 0.36 * s, y - 0.3 * s, y + 0.1 * s, col, { bottom: true }); }
    for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8), x = -Math.cos(a) * 0.95, yy = 0.55 - Math.sin(a) * 0.95; roll(x, yy, 0.15); } // girlanda
  });
}
