// Okolica placu Grzybowskiego: pomarańczowe pasy i stalowe słupy Atelier Residence, okapy i ceglane ściany pawilonów przy Bagno, donice z rdzewiejącej stali. Dane: ../okolica-grzybowski.js.
import { Carver } from './rzezbiarz.js';
import { Wall } from './sciana.js';
import { matColor } from '../../world/przedmioty.js';
import { ATELIER, SLUPY, PAWILONY, DONICE_TWARDA } from '../okolica-grzybowski.js';

const range = (n) => Array.from({ length: n }, (_, i) => i), BETON = 0x9b9a94, CEGLA = 0x7d3a2c, ZIELEN = 0x4c7a4a, POMARANCZ = 0xd2592b, los = (i) => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
function atelier(C) {
  const { a, b, y0, floor, bay, top } = ATELIER, W = new Wall(C, a, b, -1), L = W.L, n = Math.floor((top - y0) / floor); if (W.nv < 0) { W.nu *= -1; W.nv *= -1; }
  for (const f of range(n)) for (const i of range(Math.floor(L / bay))) { const y = y0 + f * floor, t = (i + 0.5) * bay; if (i % 4 === 1) W.block(t - 0.42, t + 0.42, y + 0.34, y + floor * 0.86, 0.05, 0.13, POMARANCZ); else if (i % 4 === 3 && f % 2) W.block(t - 1.25, t - 0.5, y + 0.34, y + floor * 0.86, 0.05, 0.12, 0x2c3f66); }
  for (const f of range(n + 1)) W.block(0, L, y0 + f * floor - 0.16, y0 + f * floor + 0.16, 0.05, f ? 0.2 : 0.42, 0xeeeeec);
}
function pawilon(C, o) {
  const cx = o.r.reduce((s, p) => s + p[0], 0) / o.r.length, cz = o.r.reduce((s, p) => s + p[1], 0) / o.r.length, W = new Wall(C, o.a, o.b, 1); if ((cx - o.a[0]) * W.nu + (cz - o.a[1]) * W.nv > 0) { W.nu *= -1; W.nv *= -1; }
  const L = W.L; W.block(-0.5, L + 0.6, 3.02, 3.42, -3.6, 1.15, BETON, 0x77776f); W.block(-0.5, L + 0.6, 3.36, 3.46, -3.6, 1.2, 0x6f706c); W.block(0, L, 0, 0.45, 0, 0.08, 0x85837b);
  if (!o.cegla) { W.quad(0, L, 0.45, 3.02, 0.03, 0xd3d6a9); W.block(0.6, 1.7, 0.1, 2.3, 0, 0.08, 0x6d7468); for (const t of [3.4, 5.6]) W.window(t, 1.2, 1.3, 2.3, { frame: 0xe4e4de }); return; }
  const k = L * 0.36; W.quad(0, k, 0.45, 3.02, 0.03, 0xb9cfa4); // zielony tynk, dalej cegła z oknami
  const h = 0.077; for (const i of range(Math.floor((3.02 - 0.05) / h))) W.block(k, L, 0.05 + i * h, 0.05 + (i + 1) * h - 0.009, 0, 0.09 + 0.004 * los(i), [CEGLA, 0x86402f, 0x733527][Math.floor(los(i + 40) * 3)]);
  W.block(k + 0.3, k + 1.3, 0.1, 2.55, 0.05, 0.13, ZIELEN); W.quad(k + 0.45, k + 1.15, 1.2, 2.4, 0.14, 0x4b565c);
  for (const t of [k + 2.4, L - 1.1]) { W.window(t, 1.5, 1.05, 2.55, { frame: ZIELEN, nx: 2, ny: 2, d: 0.11, rim: 0.11 }); W.block(t - 0.85, t + 0.85, 0.95, 1.05, 0.05, 0.2, BETON); }
}
function slupy(C) { const S = matColor('stal', 0.42, 0.42, 0.41), D = matColor('stal', 0.2, 0.2, 0.2); for (const [x, z] of SLUPY) C.lathe(x, z, [[ATELIER.r + 0.05, 0], [ATELIER.r + 0.05, 0.12], [ATELIER.r, 0.14], [ATELIER.r, ATELIER.h]], 20, S), C.lathe(x, z, [[ATELIER.r + 0.012, 3.1], [ATELIER.r + 0.012, 3.13]], 20, D); }
// Skrzynia z kortenu z wywiniętym rantem, ziemia i kępa bylin.
function donice(C) {
  const { a, h, lista } = DONICE_TWARDA, R = [0.155, 0.058, 0.03], r = matColor('stal', ...R), c = matColor('stal', R[0] * 0.7, R[1] * 0.7, R[2] * 0.7);
  for (const [j, o] of lista.entries()) {
    const K = new Carver({ x: o.x, z: o.z, angle: -25.5 }); K.mb = C.mb; K.box(-a, a, -a, a, 0.04, h - 0.05, r); K.box(-a + 0.05, a - 0.05, -a + 0.05, a - 0.05, 0, 0.05, c);
    for (const s of [-1, 1]) { K.box(-a - 0.03, a + 0.03, s * a - (s > 0 ? 0.06 : 0.03), s * a + (s > 0 ? 0.03 : 0.06), h - 0.06, h, c); K.box(s * a - (s > 0 ? 0.06 : 0.03), s * a + (s > 0 ? 0.03 : 0.06), -a, a, h - 0.06, h, c); K.box(s * a * 0.98 - 0.015, s * a * 0.98 + 0.015, -a - 0.012, a + 0.012, 0.04, h - 0.06, c); }
    for (const i of range(150)) { const q = los(i + j * 200), w = los(i * 3 + j * 91 + 7), t = q * 6.28, d = Math.sqrt(w) * a * 0.86, u = Math.cos(t) * d, v = Math.sin(t) * d, H = 0.3 + 0.42 * los(i * 7 + j), b = los(i * 5 + 3) * 6.28, e = 0.1 + 0.16 * los(i + 77), g = [[0.10, 0.17, 0.045], [0.15, 0.20, 0.07], [0.20, 0.19, 0.075], [0.17, 0.075, 0.12]][i % 9 === 0 ? 3 : i % 3], p = 0.035; const x = Math.cos(b), z = Math.sin(b);
      K.face([[u - z * p, h - 0.1, v + x * p], [u + z * p, h - 0.1, v - x * p], [u + x * e + z * p * 1.6, h - 0.1 + H * 0.6, v + z * e - x * p * 1.6], [u + x * e * 1.9, h - 0.1 + H, v + z * e * 1.9], [u + x * e - z * p * 1.6, h - 0.1 + H * 0.6, v + z * e + x * p * 1.6]], matColor('lakier', ...g), [x, 0.4, z]); K.face([[u - z * p, h - 0.1, v + x * p], [u + z * p, h - 0.1, v - x * p], [u + x * e + z * p * 1.6, h - 0.1 + H * 0.6, v + z * e - x * p * 1.6], [u + x * e * 1.9, h - 0.1 + H, v + z * e * 1.9], [u + x * e - z * p * 1.6, h - 0.1 + H * 0.6, v + z * e + x * p * 1.6]], matColor('lakier', ...g), [-x, 0.2, -z]); }
  }
}
export default function okolicaGrzybowski({ facadeMaterial, propMaterial }) {
  const siatka = (nazwa, at, mat, ...f) => { const C = new Carver(); for (const g of f) g(C); const m = C.mesh(mat); m.name = `okolica placu Grzybowskiego: ${nazwa}`; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; return m; };
  return [siatka('elewacje', 700, facadeMaterial, atelier, (C) => PAWILONY.forEach((p) => pawilon(C, p))), siatka('przedmioty', 180, propMaterial, slupy, donice)];
}
