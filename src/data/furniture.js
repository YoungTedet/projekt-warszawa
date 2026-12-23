// Uzupełnia to, czego w OSM nie ma: latarnie wzdłuż ulic i zaparkowane auta. Rozmieszczenie jest wiarygodne, nie dokładne.
import { distToSegment, inPolygon, innerPoint, bounds } from '../geo/polygon.js';

export const CAR = { length: 4.3, width: 1.8, height: 1.45 };

export function placeFurniture({ realLamps = [], obstacles = [], roads, aisles, parkings, zebra, trees, blocked, box }) {
  let seed = 4242;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lamps = [...realLamps], cars = [];
  const inBox = (x, z) => x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ;
  const onRoad = (x, z, m, skip) => roads.some((s) => s !== skip && Math.abs(s[0] - x) < 400 && distToSegment(x, z, s[0], s[1], s[2], s[3]) < s[4] + m);

  // Latarnie co ok. 30 m, naprzemiennie po obu stronach jezdni.
  let side = 1;
  for (const { line, width, minor } of roads.lines) {
    if (minor) continue;
    let carry = 12;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, L = Math.hypot(dx, dz);
      for (; carry < L; carry += 30) {
        side = -side;
        const o = side * (width / 2 + 0.8), x = ax + (dx * carry) / L - (dz / L) * o, z = az + (dz * carry) / L + (dx / L) * o;
        if (!inBox(x, z) || blocked(x, z, 0.6) || onRoad(x, z, 0.3) || lamps.some((l) => Math.hypot(l[0] - x, l[1] - z) < 22)) continue;
        lamps.push([x, z, Math.atan2(-dx * side, dz * side) + Math.PI]); // ramię w stronę jezdni
      }
      carry -= L;
    }
  }

  // Auta. Każde ma wolny prostokąt: bez brył, jezdni, przejść i innych aut.
  const addCar = (x, z, ang) => {
    if (!inBox(x, z) || rand() > 0.72) return;
    const c = Math.cos(ang), s = Math.sin(ang);
    for (const k of [-1, 0, 1]) { const px = x + c * k * 2, pz = z + s * k * 2; if (blocked(px, pz, 1.7) || onRoad(px, pz, 0.35)) return; }
    if (zebra.some((q) => Math.hypot(q[0] - x, q[1] - z) < 4.5) || trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 2) || obstacles.some((t) => Math.hypot(t[0] - x, t[1] - z) < 2.6)) return;
    for (const o of cars) { // odległość w układzie sąsiada
      const dx = o[0] - x, dz = o[1] - z;
      if (Math.abs(dx * c + dz * s) < 4.7 && Math.abs(-dx * s + dz * c) < 2.3) return;
    }
    cars.push([x, z, ang + (rand() < 0.5 ? 0 : Math.PI)]);
  };
  for (const rings of parkings) {
    const r = rings[0];
    let best = 0, ang = 0;
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
    const c = Math.cos(ang), s = Math.sin(ang), loc = r.map(([x, z]) => [x * c + z * s, -x * s + z * c]), [u0, v0, u1, v1] = bounds(loc), depth = v1 - v0;
    if (depth > 9) continue; // duże parkingi obsługują alejki
    const along = depth < 3.6, pitch = along ? 5.6 : 2.6, v = (v0 + v1) / 2;
    for (let u = u0 + pitch / 2; u <= u1 - pitch / 2 + 0.1; u += pitch) {
      const x = u * c - v * s, z = u * s + v * c;
      if (inPolygon(x, z, rings)) addCar(x, z, along ? ang : ang + Math.PI / 2);
    }
  }
  for (const { line, width } of aisles) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, L = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
    for (let t = 3; t < L - 2; t += 2.6) for (const k of [-1, 1]) {
      const o = k * (width / 2 + 2.8), x = ax + (dx * t) / L - (dz / L) * o, z = az + (dz * t) / L + (dx / L) * o;
      if (parkings.some((p) => inPolygon(x, z, p))) addCar(x, z, ang + Math.PI / 2);
    }
  }
  return { lamps, cars };
}

// Obrys auta jako bryła kolizyjna.
export function carSolid(x, z, ang, id) {
  const c = Math.cos(ang), s = Math.sin(ang), a = CAR.length / 2, b = CAR.width / 2;
  return { id, y0: 0, y1: CAR.height, rings: [[[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])] };
}
