// Fontanny z OSM jako baseny z cembrowiną: jeden opis dla kolizji i rysowania.
// Placem Centralnym zajmuje się landmark, a duże stawy zostają płaskie.
export const RIM = 0.5, WATER = 0.34, COPING = 0.42;
const SKIP = [[155.8, -88.2, 30], [38.6, -33.8, 8], [318.4, -101.9, 20], [389.7, -126.3, 14]]; // wodotryski i lustra wody bez cembrowiny
// Wodotryski w poziomie posadzki, bez cembrowiny i bez kolizji. Pasaż Wiecha ma w OSM fountain=splash_pad; fontannie na trawniku przy (390, -126) OSM nie podaje rodzaju, więc wygląd jest założony.
const PADS = [[318.4, -101.9], [389.7, -126.3]];
export const pads = (city) => Object.values(city.tiles).flatMap((t) => t.areas ?? []).filter((a) => a.k === 'water').map((a) => {
  const f = a.r[0], ring = []; for (let i = 0; i < f.length; i += 2) { const p = [f[i] / 100, f[i + 1] / 100], q = ring.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) ring.push(p); }
  let area = 0, x = 0, z = 0, L = 0, angle = 0; // dysze i płyty układają się wzdłuż najdłuższego boku
  ring.forEach(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length], c = ax * bz - bx * az, l = Math.hypot(bx - ax, bz - az); area += c / 2; x += (ax + bx) * c; z += (az + bz) * c; if (l > L) { L = l; angle = Math.atan2(bz - az, bx - ax); } });
  return { x: x / (6 * area), z: z / (6 * area), angle, ring: area > 0 ? ring : ring.reverse() };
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
export const fountainSolids = (city) => fountains(city).flatMap((f) => {
  const out = [{ id: 'fontanna', rings: [f.ring], y0: 0, y1: RIM }], octagon = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [f.x + Math.cos(a) * r, f.z + Math.sin(a) * r]; });
  if (f.bowl) out.push({ id: 'fontanna', rings: [octagon(BOWL_BASE)], y0: 0, y1: 2.6 });
  return out;
});
