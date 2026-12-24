// Drobne funkcje geometryczne 2D. Pierścień = tablica [x, z] bez powtórzonego końca.
export function signedArea(r) {
  let s = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return s / 2;
}
export function inRing(x, z, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j], zi = a[1], zj = b[1]; // bez rozpakowywania tablic: to najczęściej wołana funkcja przy wczytywaniu
    if (zi > z !== zj > z && x < ((b[0] - a[0]) * (z - zi)) / (zj - zi) + a[0]) c = !c;
  }
  return c;
}
export const inPolygon = (x, z, rings) => inRing(x, z, rings[0]) && !rings.slice(1).some((h) => inRing(x, z, h));
export function centroid(r) {
  let a = 0, cx = 0, cz = 0;
  const [ox, oz] = r[0];
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const x0 = r[j][0] - ox, z0 = r[j][1] - oz, x1 = r[i][0] - ox, z1 = r[i][1] - oz;
    const k = x0 * z1 - x1 * z0;
    a += k; cx += (x0 + x1) * k; cz += (z0 + z1) * k;
  }
  if (Math.abs(a) < 1e-9) return [ox, oz];
  return [ox + cx / (3 * a), oz + cz / (3 * a)];
}
export function bounds(r) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, z] of r) { if (x < a) a = x; if (z < b) b = z; if (x > c) c = x; if (z > d) d = z; }
  return [a, b, c, d];
}
// Punkt na pewno leżący wewnątrz wielokąta (centroid albo środek najszerszego przekroju).
export function innerPoint(rings) {
  const c = centroid(rings[0]);
  if (inPolygon(c[0], c[1], rings)) return c;
  const [, z0, , z1] = bounds(rings[0]);
  let best = c, w = 0;
  for (let k = 1; k < 12; k++) {
    const z = z0 + ((z1 - z0) * k) / 12, xs = [];
    for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, zi] = r[i], [xj, zj] = r[j];
      if (zi > z !== zj > z) xs.push(((xj - xi) * (z - zi)) / (zj - zi) + xi);
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > w) { w = xs[i + 1] - xs[i]; best = [(xs[i] + xs[i + 1]) / 2, z]; }
  }
  return best;
}
export function distToSegment(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}
