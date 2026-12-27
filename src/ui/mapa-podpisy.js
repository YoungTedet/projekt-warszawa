import { unpack } from '../data/load.js';
// Podpisy ulic: najdłuższe proste odcinki, co około 330 m, z kątem czytanym od lewej do prawej.
export function podpisy(city) {
  const wg = new Map(); for (const t of Object.values(city.tiles)) for (const r of t.roads) { if (!r.n || /^(Rondo|Parkingowa)/.test(r.n)) continue; const p = unpack(r.p); for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az); if (L > 14) (wg.get(r.n) ?? wg.set(r.n, []).get(r.n)).push({ x: (ax + bx) / 2, z: (az + bz) / 2, L, w: r.w / 100, a: Math.atan2(bz - az, bx - ax) }); } }
  const out = []; for (const [n, l] of wg) { l.sort((a, b) => b.L - a.L); const mam = []; for (const q of l) { if (mam.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 330)) continue; let a = q.a; if (a > Math.PI / 2) a -= Math.PI; else if (a <= -Math.PI / 2) a += Math.PI; mam.push(q); out.push({ n, x: q.x, z: q.z, a, w: Math.max(...l.map((o) => o.w)) }); } }
  return out.sort((a, b) => b.w - a.w);
}
