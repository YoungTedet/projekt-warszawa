// Pas przejścia na alejkach i chodnikach: tu nie stoją ławki, kosze, donice ani inne meble. Bez three.js; używa go settle() i test geometrii.
import { distToSegment, inPolygon, bounds } from '../geo/polygon.js';

// Miejsca urządzone celowo zostają takie, jakie są: [x, z, kąt w stopniach, połowa długości, połowa szerokości].
const CELOWE = { 'plac Centralny': [170, -46, 0, 70, 54], Zagroda: [127, -258, -18.6, 42, 12], patelnia: [309, 162, -25.62, 52, 48], 'hala dworca': [-194.5, 332.4, -19.2, 37, 26] };
// Meble nagranych rozmów i scenek: trzy ławki (miejsca z `lawka` w glosy/rozmowy.json) i paczkomat (scenka 183).
const ROZMOWY = [[63.2, 112.6], [-71.1, -192.5], [-28.06, -196.6], [330.67, 487.37]];

const STEP = 3, LANE = 1, STRIP = 1.5, ZEBRA = 3; // m: długość kawałka osi, połowa wolnego pasa na chodniku, pas mebli przy brzegu szerokiego deptaka, wolne miejsce wokół wejścia na pasy
export class Przejscia {
  constructor(city) {
    this.cells = new Map(); this.spot = city.skate; const lawns = new Map(), key = (x, z) => Math.floor(x / 10) * 100003 + Math.floor(z / 10), ring = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
    for (const t of Object.values(city.tiles)) for (const a of t.areas) if (a.k === 'grass') { const r = a.r.map(ring), b = bounds(r[0]); for (let x = Math.floor(b[0] / 10); x <= Math.floor(b[2] / 10); x++) for (let z = Math.floor(b[1] / 10); z <= Math.floor(b[3] / 10); z++) { const k = x * 100003 + z; if (!lawns.has(k)) lawns.set(k, []); lawns.get(k).push(r); } }
    const lawn = (x, z) => (lawns.get(key(x, z)) ?? []).some((r) => inPolygon(x, z, r)); this.lawn = lawn; this.pasy(city);
    for (const t of Object.values(city.tiles)) for (const p of t.paths) {
      const l = ring(p.p), h = p.w / 200; for (let i = 1; i < l.length; i++) {
        const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, L = Math.hypot(dx, dz); if (L < 0.05) continue; const ux = dx / L, uz = dz / L, n = Math.ceil(L / STEP);
        for (let k = 0; k < n; k++) { const s = (k / n) * L, e = ((k + 1) / n) * L, x = ax + ux * (s + e) / 2, z = az + uz * (s + e) / 2, side = (k) => { for (let o = h + 0.1; o < h + 1.5; o += 0.2) if (lawn(x - uz * o * k, z + ux * o * k)) return o - 0.1; return 0; }, wl = side(1), wr = side(-1), alley = wl > 0 || wr > 0;
          const L0 = wl || h, R0 = wr || h, H = (L0 + R0) / 2, c = (L0 - R0) / 2, ox = -uz * c, oz = ux * c; // alejka sięga do trawy, choć w danych bywa węższa
          this.add({ s: [ax + ux * s + ox, az + uz * s + oz, ax + ux * e + ox, az + uz * e + oz], u: [ux, uz], h: H, r: alley || p.x || p.k === 'c' ? (h > 2 ? Math.max(2, H - STRIP) : H) : h > 2 ? Math.max(LANE, h - STRIP) : Math.min(h, LANE), alley }); }
      }
    }
  }
  // Wejścia na przejścia: końce ścieżek przez jezdnię, płyty dla niewidomych i pasy zebry (skrajne leżą przy krawężniku).
  pasy(city) {
    this.gates = new Map(); const put = (x, z) => { for (let i = Math.floor((x - 7) / 10); i <= Math.floor((x + 7) / 10); i++) for (let j = Math.floor((z - 7) / 10); j <= Math.floor((z + 7) / 10); j++) { const k = i * 100003 + j; if (!this.gates.has(k)) this.gates.set(k, []); this.gates.get(k).push([x, z]); } };
    for (const t of Object.values(city.tiles)) { for (const p of t.paths) if (p.x) { put(p.p[0] / 100, p.p[1] / 100); put(p.p.at(-2) / 100, p.p.at(-1) / 100); } for (const [l, n] of [[t.zebra, 3], [t.tact, 4]]) for (let i = 0; i < (l?.length ?? 0); i += n) put(l[i] / 100, l[i + 1] / 100); }
  }
  // O ile metrów obrys wchodzi w wolne miejsce przed pasami (0 = wcale).
  wejscie(x, z, ring) {
    if (!this.gates) return 0; let R = 0, deep = 0; for (const [u, v] of ring) R = Math.max(R, Math.hypot(u - x, v - z));
    for (const [a, b] of this.gates.get(Math.floor(x / 10) * 100003 + Math.floor(z / 10)) ?? []) { if (Math.hypot(a - x, b - z) - R > ZEBRA - deep) continue; let d = inPolygon(a, b, [ring]) ? 0 : Infinity; for (let i = 0; i < ring.length; i++) d = Math.min(d, distToSegment(a, b, ...ring[i], ...ring[(i + 1) % ring.length])); deep = Math.max(deep, ZEBRA - d); } return deep;
  }
  add(q) { const m = q.h + 4, [a, b, c, d] = q.s; for (let i = Math.floor((Math.min(a, c) - m) / 10); i <= Math.floor((Math.max(a, c) + m) / 10); i++) for (let j = Math.floor((Math.min(b, d) - m) / 10); j <= Math.floor((Math.max(b, d) + m) / 10); j++) { const k = i * 100003 + j; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(q); } }
  near(x, z) { return this.cells.get(Math.floor(x / 10) * 100003 + Math.floor(z / 10)) ?? []; }
  // Najgłębiej naruszony kawałek przejścia dla obrysu { ring } o środku (x, z); null, gdy droga jest wolna.
  hit(x, z, ring, spare = 0.03) {
    let best = null, deep = spare, R = 0; for (const [u, v] of ring) R = Math.max(R, Math.hypot(u - x, v - z)); for (const q of this.near(x, z)) { let d = distToSegment(x, z, ...q.s); if (d - R > q.r - deep) continue; for (let i = 0; i < ring.length && d > 0; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; for (const [u, v] of [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]) d = Math.min(d, distToSegment(u, v, ...q.s)); d = Math.min(d, distToSegment(q.s[0], q.s[1], ...a, ...b), distToSegment(q.s[2], q.s[3], ...a, ...b)); } if (q.r - d > deep) { deep = q.r - d; best = q; } } return best && { q: best, deep };
  }
  // Nazwa celowego miejsca, w którym leży punkt, albo null.
  celowe(x, z) {
    if (ROZMOWY.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.2)) return 'miejsce rozmowy';
    const S = this.spot, l = S ? [['miejscówka', [S.x, S.z, (S.a * 180) / Math.PI, 26, 9]]] : []; for (const [n, m] of [...l, ...Object.entries(CELOWE)]) { const a = (m[2] * Math.PI) / 180, dx = x - m[0], dz = z - m[1]; if (Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) < m[3] && Math.abs(-dx * Math.sin(a) + dz * Math.cos(a)) < m[4]) return n; }
    return null;
  }
  // Miejsca na ławkę przy krawędzi alejek w promieniu `reach`, od najbliższego: { x, z, a }. Ławka stoi tyłem na zewnątrz, przodem (lokalne +z) do alejki.
  brzeg(x, z, front, reach) {
    const out = [], seen = new Set(); for (const i of [0, -8, 8]) for (const j of [0, -8, 8]) for (const q of this.near(x + i, z + j)) {
      if (seen.has(q)) continue; seen.add(q); const [ux, uz] = q.u, mx = (q.s[0] + q.s[2]) / 2, mz = (q.s[1] + q.s[3]) / 2; if (Math.hypot(mx - x, mz - z) > reach + q.h + 2) continue;
      for (const o of q.alley ? [q.h + 0.12, q.h + 0.45, q.h + 0.9] : [q.h + 0.12, q.h + 0.6, q.h + 1.2, q.r + 0.1]) for (const side of [1, -1]) for (const s of [0, 0.75, -0.75, 1.5]) {
        const d = side * (o + front), X = mx + ux * s - uz * d, Z = mz + uz * s + ux * d, far = Math.hypot(X - x, Z - z); if (far < reach) out.push({ x: X, z: Z, a: Math.atan2(-side * uz, -side * ux), cost: far + (o - q.h) * 0.6 + (o < q.h ? 1.5 : 0) });
      }
    }
    return out.sort((a, b) => a.cost - b.cost);
  }
}
