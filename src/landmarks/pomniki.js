// Pionowe znaki placu Defilad: dwa obeliski przed Pałacem, kamień milowy przy rondzie, neon „Warszawa”, brązowa głowa i tablica w posadzce.
// Położenie i obrysy: © współtwórcy OpenStreetMap (w350942771, w350942772, w334125802, n12888514668, n13309323085, n5235882556). Rysuje je decor/pomniki.js.
export const OBELISKS = [[188.75, 136], [61.4, -211.85]];
// Stopnie cokołu z filmów o spotach: [pół boku, wysokość wierzchu]; na każdy wskakuje się osobnym ollie (skala z kadrów: 0,45–0,53 m każdy).
export const STOPNIE = [[4.2, 0.5], [2.85, 1.0]], BLOK = 1.86; // BLOK: pół boku pionowego cokołu nad stopniami
export const MILESTONE = [339.1, 197.95], NEON = [126, -42.6], HEAD = [120.5, 6.9], PLAQUE = [154.4, -35];
// Neon stał tu latem 2025 r.; na zdjęciach z 12.04.2026 go nie ma, choć OSM wciąż go podaje. true = pokaż.
export const SHOW_NEON = false;
export const AXIS = 70; // kierunek osi placu, jak w trybunie

export function pomnikiSolids(city) {
  const b = city.bounds, c = Math.cos((AXIS * Math.PI) / 180), s = Math.sin((AXIS * Math.PI) / 180), out = [];
  const box = (id, [x, z], y0, y1, u, v = u, du = 0) => { if (b && (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)) return; out.push({ id, y0, y1, rings: [[[-u, -v], [u, -v], [u, v], [-u, v]].map(([p, q]) => [x + (p + du) * c - q * s, z + (p + du) * s + q * c])] }); };
  for (const o of OBELISKS) { box('obelisk', o, 0, STOPNIE[0][1], STOPNIE[0][0]); box('obelisk', o, STOPNIE[0][1], STOPNIE[1][1], STOPNIE[1][0]); box('obelisk', o, STOPNIE[1][1], 21.4, BLOK); }
  box('kamień milowy', MILESTONE, 0, 3, 0.68); box('rzeźba', HEAD, 0, 4, 1.25); if (SHOW_NEON) for (const u of [-3.4, 0, 3.4]) box('neon', NEON, 0, 2.4, 0.12, 0.65, u);
  return out;
}
