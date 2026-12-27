// Prawdziwa siatka postaci policzona w Node: czy skóra ręki nie wchodzi w tułów ani nie wychodzi przez koszulkę i czy szyja oraz barki się nie rozciągają.
// Liczy to samo co wierzchołki w src/people/miasto.js.
import { opusc } from '../src/people/miasto.js';

// Obrót kości względem kości niżej: skręt wokół osi ciała i przechył, w stopniach.
export function angles(D) {
  const col = (k, c) => [D[k * 12 + c], D[k * 12 + 4 + c], D[k * 12 + 8 + c]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], rel = (a, b) => { const Q = [0, 1, 2].map((i) => [0, 1, 2].map((j) => dot(col(a, i), col(b, j)))), w = Q[0][0] + Q[2][2], v = Q[0][2] - Q[2][0]; return [Math.abs(Math.atan2(v, w)) * 57.3, Math.acos(Math.min(1, Math.max(-1, Q[1][1]))) * 57.3]; };
  const [n, nt] = rel(2, 3), [c, ct] = rel(1, 2), [s, st] = rel(0, 1); return { głowa: n, kark: nt, klatka: c, pas: s, zgięcie: Math.max(ct, st) };
}

export function skinCheck(geometry) {
  const { position: p, aMeta: M, aBone: B, aWeight: Wt } = geometry.attributes, idx = geometry.index.array.subarray(0, geometry.drawRange?.count < Infinity ? geometry.drawRange.count : undefined), V = [], at = new Map();
  // Siatka z miasto.js: do czterech kości na wierzchołek, ręce odwiedzione o KAT, więc dla kości rąk punkt wyjściowy jest inny (`a`). Czwarta liczba aMeta to część: 0 góra, 1 dół, 2 skóra.
  // Ręka = skóra dłoni i przedramienia oraz walec łokcia i przedramienia ukryty w rękawie.
  for (let i = 0; i < p.count; i++) {
    const g = M.getW(i), k = [0, 1, 2, 3].map((j) => [B.getComponent(i, j), Wt.getComponent(i, j)]).filter((q) => q[1] > 0.004), arm = k.reduce((q, [b, w]) => q + (b >= 4 && b <= 9 ? w : 0), 0), P0 = [p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2]; if (g !== 0 && g !== 2) continue;
    const A = opusc(P0), skora = g === 2; if (k.some(([b, w]) => b >= 10 && w > 0.1) || (skora && (k[0][0] === 3 || (arm < 0.5 && P0[1] > 1.56)))) continue; const [x, y, z] = arm > 0.5 ? A : P0;
    at.set(i, V.length); V.push({ x, y, z, y0: y, k, t: P0, a: A, kind: skora ? (arm > 0.5 ? 'ręka' : 'szyja') : arm > 0.5 ? 'rękaw' : 'tułów', side: z });
  }
  for (const [sd, o] of [[-1, 0], [1, 1]]) for (const [y, r, w] of [[1.17, 0.047, 0.5], [1.13, 0.045, 1], [1.08, 0.043, 1], [1.02, 0.039, 1], [0.96, 0.034, 1], [0.9, 0.03, 1]]) for (let a = 0; a < 12; a++) { const q = [r * Math.cos(a * Math.PI / 6), y, sd * 0.172 + r * Math.sin(a * Math.PI / 6)]; V.push({ x: q[0], y, z: q[2], y0: y, k: [[6 + o, w], [4 + o, 1 - w]], t: q, a: q, kind: 'ręka', side: sd }); }
  const edges = []; const seen = new Set(); for (let i = 0; i < idx.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const u = at.get(idx[i + a]), v = at.get(idx[i + b]); if (u === undefined || v === undefined || V[u].kind !== V[v].kind || V[u].kind === 'ręka') continue; const k = u < v ? u * 1e5 + v : v * 1e5 + u; if (seen.has(k)) continue; seen.add(k); const L = Math.hypot(...V[u].t.map((q, j) => q - V[v].t[j])); if (L > 0.008 && Math.min(V[u].y0, V[v].y0) > 1.02) edges.push([u, v, L]); }
  // Tułów jako poziome plastry w układzie kości: pół szerokości z przodu, z tyłu i na boki.
  const rings = []; for (let y = 0.9; y < 1.42; y += 0.04) { const l = V.filter((v) => v.kind === 'tułów' && Math.abs(v.y - y) < 0.03); if (l.length) rings.push({ y, f: Math.max(...l.map((v) => v.x)), b: -Math.min(...l.map((v) => v.x)), w: Math.max(...l.map((v) => Math.abs(v.z))) }); }
  const P = new Float64Array(V.length * 3);
  return (D) => { // D: 16 macierzy 3×4 z solve()
    V.forEach((v, i) => { for (let r = 0; r < 3; r++) { let q = 0; for (const [k, w] of v.k) { const o = k * 12 + r * 4, c = k >= 4 && k <= 9 ? v.a : v.t; q += w * (D[o] * c[0] + D[o + 1] * c[1] + D[o + 2] * c[2] + D[o + 3]); } P[i * 3 + r] = q; } });
    const out = { wejście: 0, szyja: 0, rękaw: 0, tułów: 0, ...angles(D) };
    for (const [u, v, L] of edges) { const e = Math.hypot(P[u * 3] - P[v * 3], P[u * 3 + 1] - P[v * 3 + 1], P[u * 3 + 2] - P[v * 3 + 2]) / L, k = V[u].kind; if (e > out[k]) out[k] = e; }
    // Łokieć, przedramię i dłoń (skóra poniżej rękawa) cofnięte do układu miednicy, kręgosłupa i klatki: głębokość pod powierzchnią koszulki.
    V.forEach((v, i) => { if (v.kind !== 'ręka' || v.y0 > 1.2) return; for (const [bone, lo, hi] of [[1, 1.03, 1.2], [2, 1.16, 1.4]]) { const o = bone * 12, d = [0, 1, 2].map((r) => P[i * 3 + r] - D[o + r * 4 + 3]), q = [0, 1, 2].map((c) => D[o + c] * d[0] + D[o + 4 + c] * d[1] + D[o + 8 + c] * d[2]); if (q[1] < lo || q[1] > hi) continue; const g = rings.reduce((a, b) => (Math.abs(b.y - q[1]) < Math.abs(a.y - q[1]) ? b : a)), h = q[0] > 0 ? g.f : g.b, k = (Math.abs(q[0] / h) ** 2.4 + Math.abs(q[2] / g.w) ** 2.4) ** (1 / 2.4), deep = (1 - k) * Math.min(h, g.w); if (deep > out.wejście) out.wejście = deep; } });
    return out;
  };
}
