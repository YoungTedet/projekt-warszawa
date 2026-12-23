// Obiekty na placach: ławki, murki, poręcze, kosze. Zapis w kaflu: [typ, x, z, kąt·1000, długość] (cm).
export const PROP = { BENCH: 0, LEDGE: 1, RAIL: 2, BIN: 3, BOLLARD: 4, COLUMN: 5, SHELTER: 6, SIGNAL: 7, RACK: 8, LOCKER: 9, KIOSK: 10, POST: 11, BILLBOARD: 12, CAFE: 13 };
const SIZE = { 0: { w: 0.5, h: 0.45 }, 1: { w: 0.7, h: 0.42 }, 2: { w: 0.06, h: 0.40 }, 3: { w: 0.42, h: 0.95 },
  4: { w: 0.14, h: 0.95 }, 5: { w: 1.3, h: 3.4 }, 6: { w: 0.14, h: 2.4 }, 7: { w: 0.2, h: 3.2 }, 8: { w: 0.08, h: 0.8 }, 9: { w: 0.7, h: 2.1 }, 10: { w: 2.2, h: 2.7 }, 11: { w: 0.4, h: 1.3 }, 12: { w: 0.3, h: 4.2 }, 13: { w: 0.8, h: 0.76 } };

export function readProps(flat = []) {
  const out = [];
  for (let i = 0; i < flat.length; i += 5) out.push({ type: flat[i], x: flat[i + 1] / 100, z: flat[i + 2] / 100, a: flat[i + 3] / 1000, len: flat[i + 4] / 100, ...SIZE[flat[i]] });
  return out;
}
export function propSolid(p, id = 'mebel') {
  const c = Math.cos(p.a), s = Math.sin(p.a), l = p.len / 2, w = p.w / 2;
  return { id, y0: 0, y1: p.h, rings: [[[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => [p.x + u * c - v * s, p.z + u * s + v * c])] };
}
// Krawędzie, po których można jechać: dwie długie krawędzie murka albo oś poręczy.
export function propEdges(p) {
  if (p.type > PROP.RAIL) return [];
  const c = Math.cos(p.a), s = Math.sin(p.a), l = p.len / 2;
  return (p.type === PROP.RAIL ? [0] : [-p.w / 2, p.w / 2]).map((v) => ({
    ax: p.x - l * c - v * s, az: p.z - l * s + v * c, bx: p.x + l * c - v * s, bz: p.z + l * s + v * c, y: p.h, rail: p.type === PROP.RAIL,
  }));
}

// Peron: { r: pierścień, h } w cm; krawędzie nadają się do ślizgu.
export const readSlabs = (list = []) => list.map((s) => ({ h: s.h / 100, ring: s.r.reduce((o, v, i) => (i % 2 ? o.at(-1).push(v / 100) : o.push([v / 100]), o), []) }));
export const slabEdges = ({ h, ring }) => ring.map((a, i) => [a, ring[(i + 1) % ring.length]]).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 3).map(([a, b]) => ({ ax: a[0], az: a[1], bx: b[0], bz: b[1], y: h, rail: false }));
// Płoty, murki i żywopłoty: linia w cm → cienkie bryły, po jednej na odcinek.
export const FENCE_WIDTH = { f: 0.08, w: 0.25, h: 0.7 };
export function fenceSolids(f) {
  const out = [], w = FENCE_WIDTH[f.k] / 2;
  for (let i = 2; i < f.p.length; i += 2) {
    const a = [f.p[i - 2] / 100, f.p[i - 1] / 100], b = [f.p[i] / 100, f.p[i + 1] / 100], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / L) * w, nz = ((b[0] - a[0]) / L) * w;
    out.push({ id: 'płot', y0: 0, y1: f.h / 100, rings: [[[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]]] });
  }
  return out;
}

export function placeProps({ taken = [], paths, blocked, onRoad, trees, cars, zebra, skate, box }) {
  let seed = 777;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const props = [...taken], near = (l, x, z, d) => l.some((q) => Math.abs(q[0] - x) < d && Math.abs(q[1] - z) < d);
  const free = (x, z, m) => !blocked(x, z, m) && !onRoad(x, z, m) && !near(trees, x, z, m) && !near(cars, x, z, m + 2.2) && !near(zebra, x, z, m + 1.5) && !taken.some((p) => Math.hypot(p[1] - x, p[2] - z) < m + 1);

  // Miejscówka: najbliższy wolny prostokąt o zadanej orientacji.
  let spot = null, best = Infinity;
  const A = (skate.angle * Math.PI) / 180;
  for (let dx = -skate.radius; dx <= skate.radius; dx += 4) for (let dz = -skate.radius; dz <= skate.radius; dz += 4) for (const ang of [A, A + Math.PI / 2]) {
    const x = skate.near[0] + dx, z = skate.near[1] + dz, d = Math.hypot(dx, dz);
    if (d >= best) continue;
    const c = Math.cos(ang), s = Math.sin(ang);
    let ok = true;
    for (let u = -skate.length / 2; ok && u <= skate.length / 2; u += 2.5) for (let v = -skate.width / 2; ok && v <= skate.width / 2; v += 2.5) ok = free(x + u * c - v * s, z + u * s + v * c, 1.3);
    if (ok) { best = d; spot = { x, z, a: ang }; }
  }
  if (spot) {
    const c = Math.cos(spot.a), s = Math.sin(spot.a);
    const put = (type, u, v, len, turn = 0) => props.push([type, spot.x + u * c - v * s, spot.z + u * s + v * c, spot.a + turn, len]);
    put(PROP.LEDGE, -4, 4.2, 9); put(PROP.LEDGE, 13, 4.2, 6); put(PROP.RAIL, -5, -4.2, 7); put(PROP.RAIL, 11, -4.2, 9); put(PROP.BENCH, 3, 0, 2.4);
  }
  const inSpot = (x, z) => { if (!spot) return false; const dx = x - spot.x, dz = z - spot.z, c = Math.cos(spot.a), s = Math.sin(spot.a); return Math.abs(dx * c + dz * s) < skate.length / 2 + 3 && Math.abs(-dx * s + dz * c) < skate.width / 2 + 2; };

  // Ławki i kosze przy alejkach, z dala od przejść.
  let side = 1;
  for (const { line, width } of paths) {
    let carry = 14;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, L = Math.hypot(dx, dz);
      for (; carry < L; carry += 24) {
        if (carry < 2 || carry > L - 2 || rand() < 0.35) continue;
        side = -side;
        const o = side * (width / 2 + 0.7), x = ax + (dx * carry) / L - (dz / L) * o, z = az + (dz * carry) / L + (dx / L) * o;
        if (x < box.minX + 5 || x > box.maxX - 5 || z < box.minZ + 5 || z > box.maxZ - 5 || inSpot(x, z) || !free(x, z, 1.8)) continue;
        if (paths.some((p) => p.line !== line && p.line.some((q, k) => k && segDist(x, z, p.line[k - 1], q) < p.width / 2 + 0.5))) continue;
        if (props.some((p) => Math.hypot(p[1] - x, p[2] - z) < (p[0] === PROP.BENCH ? 70 : 3))) continue;
        const a = Math.atan2(dz, dx);
        props.push([PROP.BENCH, x, z, a, 2.2]);
        if (rand() < 0.5) props.push([PROP.BIN, x + Math.cos(a) * 1.7, z + Math.sin(a) * 1.7, a, 0.42]);
      }
      carry -= L;
    }
  }
  return { props, spot };
}
// Czerwcowe ogródki kawiarniane: stoliki pod parasolami wzdłuż ścian, tam gdzie chodnik jest wolny. Rozmieszczenie wymyślone.
export function placeCafes({ walls, blocked, onRoad, paths, others, box }) {
  let seed = 3131; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, out = [];
  for (const [a, b] of walls) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 14 || rand() > 0.3) continue;
    const ang = Math.atan2(dz, dx), nx = dz / L, nz = -dx / L, start = 3 + rand() * (L - 12), row = [];
    for (let k = 0; k < 4; k++) { const s = start + k * 2.7, x = a[0] + (dx * s) / L + nx * 2.3, z = a[1] + (dz * s) / L + nz * 2.3;
      if (s > L - 2 || x < box.minX + 5 || x > box.maxX - 5 || z < box.minZ + 5 || z > box.maxZ - 5 || blocked(x, z, 1.5) || onRoad(x, z, 2.2) || others.some((o) => Math.abs(o[0] - x) < 1.9 && Math.abs(o[1] - z) < 1.9) || out.some((o) => Math.hypot(o[1] - x, o[2] - z) < 2.4)) break;
      if (paths.some((p) => p.line.some((q, i) => i && segDist(x, z, p.line[i - 1], q) < 1.5))) break;
      row.push([PROP.CAFE, x, z, ang, 0.8]); }
    if (row.length > 1) out.push(...row);
  }
  return out;
}
function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0;
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}
