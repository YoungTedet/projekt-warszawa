// Fontanny z OSM jako baseny z cembrowiną: jeden opis dla kolizji i rysowania.
// Placem Centralnym zajmuje się landmark, a duże stawy zostają płaskie.
import { MGLA } from '../landmarks/zlota.js'; // to lustro ma mgłę między głazami zamiast strumieni
export const RIM = 0.5, WATER = 0.34, COPING = 0.42;
const SKIP = [[155.8, -88.2, 30], [38.6, -33.8, 8], [318.4, -101.9, 20], [389.7, -126.3, 14], [645.8, -55.4, 5]]; // wodotryski i lustra wody bez cembrowiny
// Wodotryski w poziomie posadzki, bez cembrowiny i bez kolizji. Pasaż Wiecha ma w OSM fountain=splash_pad; fontannie na trawniku przy (390, -126) OSM nie podaje rodzaju, więc wygląd jest założony.
const PADS = [[318.4, -101.9], [389.7, -126.3], [645.8, -55.4]], CICHE = [[645.8, -55.4]]; // sadzawka na placu Pięciu Rogów: sama woda w zagłębieniu płyty
export const pads = (city) => Object.values(city.tiles).flatMap((t) => t.areas ?? []).filter((a) => a.k === 'water').map((a) => {
  const f = a.r[0], ring = []; for (let i = 0; i < f.length; i += 2) { const p = [f[i] / 100, f[i + 1] / 100], q = ring.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) ring.push(p); }
  let area = 0, x = 0, z = 0, L = 0, angle = 0; // dysze i płyty układają się wzdłuż najdłuższego boku
  ring.forEach(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length], c = ax * bz - bx * az, l = Math.hypot(bx - ax, bz - az); area += c / 2; x += (ax + bx) * c; z += (az + bz) * c; if (l > L) { L = l; angle = Math.atan2(bz - az, bx - ax); } });
  return { mgla: Math.hypot(x / (6 * area) - MGLA.x, z / (6 * area) - MGLA.z) < 4, cicha: CICHE.some((p) => Math.hypot(x / (6 * area) - p[0], z / (6 * area) - p[1]) < 4), x: x / (6 * area), z: z / (6 * area), angle, ring: area > 0 ? ring : ring.reverse() };
}).filter((f) => PADS.some((p) => Math.hypot(p[0] - f.x, p[1] - f.z) < 4));
// Cztery fontanny przy narożach Pałacu Kultury: żeliwna czasza na figurach pośrodku kamiennego basenu.
const BOWL = [[132, 137], [6.3, 183.4], [-108.2, -129.8], [17.2, -176.4]];
export const BOWL_BASE = 1.35, BOWL_TOP = 1.1; // połowa boku cokołu i jego wysokość
let last, list;
export function fountains(city) {
  if (last === city) return list;
  last = city; list = [];
  for (const t of Object.values(city.tiles)) for (const a of t.areas ?? []) {
    if (a.k !== 'water') continue;
    const f = a.r[0], ring = []; for (let i = 0; i < f.length; i += 2) ring.push([f[i] / 100, f[i + 1] / 100]);
    let area = 0, x = 0, z = 0;
    ring.forEach(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length], c = ax * bz - bx * az; area += c / 2; x += (ax + bx) * c; z += (az + bz) * c; });
    if (Math.abs(area) < 3) continue;
    x /= 6 * area; z /= 6 * area;
    const r = Math.max(...ring.map((p) => Math.hypot(p[0] - x, p[1] - z)));
    if (r > 14 || SKIP.some((s) => Math.hypot(s[0] - x, s[1] - z) < s[2])) continue;
    // Obrys z OSM bywa wielokątem o kilkunastu bokach; prawie okrągły zastępuje gładki okrąg, który zakrywa płaską taflę z ground.js.
    const mean = Math.sqrt(Math.abs(area) / Math.PI), round = ring.every((p) => Math.abs(Math.hypot(p[0] - x, p[1] - z) - mean) < mean * 0.09);
    if (round) { const n = mean > 6 ? 64 : 40, q = r + 0.06; list.push({ x, z, r: q, ring: Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }) }); continue; }
    list.push({ x, z, r, ring: area > 0 ? ring : ring.reverse() });
  }
  for (const f of list) f.bowl = BOWL.some((b) => Math.hypot(b[0] - f.x, b[1] - f.z) < 3);
  return list;
}
// Środek wygiętego basenu: co 1,5 m wzdłuż najdłuższej cięciwy połowa szerokości lustra. Zwraca [x, z, pół szerokości], tylko tam, gdzie do brzegu jest co najmniej 0,9 m.
export function midline(ring, step = 1.5) {
  let L = 0, A, B; for (const a of ring) for (const b of ring) { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > L) { L = l; A = a; B = b; } }
  if (!L) return [];
  const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, P = ring.map(([x, z]) => [(x - A[0]) * ux + (z - A[1]) * uz, (z - A[1]) * ux - (x - A[0]) * uz]), out = [];
  for (let k = Math.ceil((-L / 2) / step); k * step < L / 2; k++) {
    const u = L / 2 + k * step, cut = []; P.forEach(([a, v], i) => { const [b, w] = P[(i + 1) % P.length]; if (a > u !== b > u) cut.push(v + ((w - v) * (u - a)) / (b - a)); });
    if (cut.length !== 2) continue;
    const v = (cut[0] + cut[1]) / 2, half = Math.abs(cut[0] - cut[1]) / 2; if (half > 0.9) out.push([A[0] + u * ux - v * uz, A[1] + u * uz + v * ux, half]);
  }
  return out;
}
export const fountainSolids = (city) => fountains(city).flatMap((f) => {
  const out = [{ id: 'fontanna', rings: [f.ring], y0: 0, y1: RIM }], octagon = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [f.x + Math.cos(a) * r, f.z + Math.sin(a) * r]; });
  if (f.bowl) out.push({ id: 'fontanna', rings: [octagon(BOWL_BASE)], y0: 0, y1: 2.6 });
  return out;
});
