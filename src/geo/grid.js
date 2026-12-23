// Siatki przestrzenne: przyspieszają pytania „co jest w pobliżu punktu” przy budowaniu danych.
// Elementy z prostokątem [minX, minZ, maxX, maxZ]; at(x, z) zwraca te, które mogą leżeć bliżej niż margin.
export function boxGrid(items, bounds, margin = 10, cell = 40) {
  const map = new Map(), none = [];
  for (const it of items) {
    const [a, b, c, d] = bounds(it);
    for (let i = Math.floor((a - margin) / cell); i <= Math.floor((c + margin) / cell); i++) for (let j = Math.floor((b - margin) / cell); j <= Math.floor((d + margin) / cell); j++) { const k = i * 100003 + j; if (!map.has(k)) map.set(k, []); map.get(k).push(it); }
  }
  return { margin, at: (x, z) => map.get(Math.floor(x / cell) * 100003 + Math.floor(z / cell)) ?? none };
}
// Punkty [x, z, …]; near(x, z, d) mówi, czy któryś leży w kwadracie o połowie boku d.
export function pointGrid(points, cell = 8) {
  const map = new Map();
  for (const p of points) { const k = Math.floor(p[0] / cell) * 100003 + Math.floor(p[1] / cell); if (!map.has(k)) map.set(k, []); map.get(k).push(p); }
  return (x, z, d) => {
    for (let i = Math.floor((x - d) / cell); i <= Math.floor((x + d) / cell); i++) for (let j = Math.floor((z - d) / cell); j <= Math.floor((z + d) / cell); j++) if (map.get(i * 100003 + j)?.some((q) => Math.abs(q[0] - x) < d && Math.abs(q[1] - z) < d)) return true;
    return false;
  };
}
