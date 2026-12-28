// Układ gry (metry, x na wschód, z na południe od `origin`) ↔ PL-1992 (EPSG:2180), wspólne dla wysokosci.mjs i dachy.mjs.
export function naUklad(origin) {
  const RM = 6378137, KZ = RM * Math.PI / 180, KX = KZ * Math.cos(origin.lat * Math.PI / 180);
  function pl92(la, lo) {
    const f = 1 / 298.257222101, e2 = 2 * f - f * f, k = 0.9993, p = la * Math.PI / 180, l = (lo - 19) * Math.PI / 180, s = Math.sin(p), co = Math.cos(p), N = RM / Math.sqrt(1 - e2 * s * s), t = Math.tan(p) ** 2, ep = e2 / (1 - e2), c = ep * co * co, A = l * co;
    const M = RM * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p));
    return [k * N * (A + (1 - t + c) * A ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep) * A ** 5 / 120) + 5e5, k * (M + N * Math.tan(p) * (A * A / 2 + (5 - t + 9 * c + 4 * c * c) * A ** 4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * ep) * A ** 6 / 720)) - 5.3e6];
  }
  const naMape = (x, z) => pl92(origin.lat - z / KZ, origin.lon + x / KX), O = naMape(0, 0), ex = naMape(100, 0), ez = naMape(0, 100), J = [(ex[0] - O[0]) / 100, (ez[0] - O[0]) / 100, (ex[1] - O[1]) / 100, (ez[1] - O[1]) / 100], W = J[0] * J[3] - J[1] * J[2];
  const doGry = (e, n) => { let x = 0, z = 0; for (let i = 0; i < 4; i++) { const [a, b] = naMape(x, z), u = e - a, v = n - b; x += (J[3] * u - J[1] * v) / W; z += (J[0] * v - J[2] * u) / W; } return [x, z]; };
  return { naMape, doGry };
}
