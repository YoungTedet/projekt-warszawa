// Otwarte zejścia do przejścia pod Marszałkowską przy Muzeum Sztuki Nowoczesnej. Położenie, kierunek i liczba stopni ze schodów w OSM, murki też z OSM.
// Cztery zejścia przy muzeum (MUZEUM) są prawdziwe: bryły i siatki daje stacja metra (underground/metro-plan.js).
// Zejście w hali dworca też jest prawdziwe (underground/dworzec-plan.js). Inny wpis dodany do WELLS byłby złudzeniem: głębię liczy shader (decor/schody.js), a kolizja nie wpuszcza do środka.
export const WELLS = [ // góra schodów, dół, szerokość w świetle murków, liczba stopni
  { a: [303.82, -74.93], b: [306.1, -66.0], w: 4.1, n: 23 }, { a: [263.92, -67.5], b: [267.28, -58.4], w: 4.1, n: 25 },
  { a: [312.71, -47.71], b: [309.45, -56.42], w: 4.3, n: 24 }, { a: [278.27, -28.14], b: [275.06, -37.04], w: 4.1, n: 23 },
].map((s) => { const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); return { ...s, L, ux: (s.b[0] - s.a[0]) / L, uz: (s.b[1] - s.a[1]) / L }; });
export const MUZEUM = WELLS.slice(); // tylko te cztery; WELLS bywa uzupełniane przez inne landmarki
export const FAKE = () => WELLS.filter((s) => !MUZEUM.includes(s));
export const wellAt = (s, u, v) => [s.a[0] + s.ux * u - s.uz * v, s.a[1] + s.uz * u + s.ux * v];

export function digStairs(city) {
  const tiles = Object.values(city.tiles), b = city.bounds; if (b && (b.maxX < 320 || b.minX > 260)) return;
  const inside = (x, z) => WELLS.some((s) => { const dx = x - s.a[0], dz = z - s.a[1], u = dx * s.ux + dz * s.uz, v = -dx * s.uz + dz * s.ux; return u > 0.6 && u < s.L + 0.3 && Math.abs(v) < s.w / 2; });
  // Chodnik narysowany wzdłuż schodów prowadziłby pieszych w powietrzu nad stopniami.
  for (const t of tiles) t.paths = t.paths.filter((p) => { const q = p.p, n = q.length; return !(n === 4 && inside((q[0] + q[2]) / 200, (q[1] + q[3]) / 200)); });
  for (const s of FAKE()) (city.solids ??= []).push({ id: 'schody', y0: 0, y1: 1.05, rings: [[wellAt(s, 0.35, -s.w / 2), wellAt(s, s.L, -s.w / 2), wellAt(s, s.L, s.w / 2), wellAt(s, 0.35, s.w / 2)]] });
}
