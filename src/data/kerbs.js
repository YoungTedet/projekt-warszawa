// Obrys jezdni jako pole odległości: suma dróg, parkingów i poszerzeń, z zalanymi szczelinami węższymi od kafla chodnika.
// Z pola wychodzą dwie rzeczy: gładkie linie krawężników i łaty asfaltu tam, gdzie wstęgi dróg nie sięgają krawężnika.
import { distToSegment, inPolygon, signedArea } from '../geo/polygon.js';

export const G = 0.4;
const FAR = 4, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const toRing = (x, z, rings) => { let d = 1e9; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) d = Math.min(d, distToSegment(x, z, r[j][0], r[j][1], r[i][0], r[i][1])); return inPolygon(x, z, rings) ? -d : d; };
const DIRS = Array.from({ length: 24 }, (_, i) => [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)]);

// `raw(x, z)`: odległość od surowej jezdni (ujemna w środku, najwyżej FAR), `gap(x, z)`: jak szeroką szczelinę (promień) zalać, `keep(x, z)`: odległość od zieleni i peronów, których zalewać nie wolno,
// `hold(x, z)`: miejsce, w którym nawet mała wysepka zostaje (azyl na przejściu, tor).
export function roadField({ box, busy, raw, gap, keep, hold }) {
  const nx = Math.ceil((box.maxX - box.minX) / G) + 1, nz = Math.ceil((box.maxZ - box.minZ) / G) + 1, D = new Float32Array(nx * nz).fill(FAR), F = new Float32Array(nx * nz).fill(FAR);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = box.minX + i * G, z = box.minZ + j * G; if (busy(x, z)) F[j * nx + i] = D[j * nx + i] = raw(x, z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, d = D[k]; if (d <= 0 || d > 1.75) continue; const x = box.minX + i * G, z = box.minZ + j * G, R = gap(x, z); if (d >= R) continue;
    let g = -1e9; for (const [c, s] of DIRS) { g = Math.max(g, raw(x + c * R, z + s * R)); if (g >= R + d - 0.004) break; } g -= R;
    if (g < d) F[k] = Math.min(d, Math.max(g, -keep(x, z)));
  }
  { // resztki chodnika otoczone jezdnią (do 14 m²) znikają, bo to szczeliny między obrysami z OSM, a nie wysepki
    const seen = new Uint8Array(nx * nz); for (let k = 0; k < F.length; k++) {
      if (seen[k] || F[k] < 0) continue; const todo = [k], got = []; let kept = false; seen[k] = 1;
      while (todo.length) { const q = todo.pop(), i = q % nx, j = (q - i) / nx; got.push(q); if (!kept && got.length < 100 && (i < 2 || j < 2 || i > nx - 3 || j > nz - 3 || hold(box.minX + i * G, box.minZ + j * G))) kept = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = q + a + b * nx; if (i + a < 0 || i + a >= nx || j + b < 0 || j + b >= nz || seen[m] || F[m] < 0) continue; seen[m] = 1; todo.push(m); } }
      if (!kept && got.length < 88) for (const q of got) F[q] = -0.25 - F[q];
    }
  }
  const at = (A) => (x, z) => { const u = (x - box.minX) / G, v = (z - box.minZ) / G, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return FAR; const a = u - i, b = v - j, k = j * nx + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + nx] * (1 - a) + A[k + nx + 1] * a) * b; };
  // Izolinie zera; po prawej stronie łamanej leży obszar dodatni.
  const contour = (H) => {
    const seg = new Map(), entered = new Set(), pt = (e) => { const k = e >> 1, i = k % nx, j = (k - i) / nx, x = box.minX + i * G, z = box.minZ + j * G, a = H[k], b = H[e & 1 ? k + nx : k + 1], t = a / (a - b); return e & 1 ? [x, z + G * t] : [x + G * t, z]; };
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const k = j * nx + i, a = H[k] < 0, b = H[k + 1] < 0, c = H[k + nx + 1] < 0, d = H[k + nx] < 0; if (a === b && b === c && c === d) continue;
      const E = [k * 2, (k + 1) * 2 + 1, (k + nx) * 2, k * 2 + 1], v = [a, b, c, d]; // krawędzie ab, bc, cd, da
      for (let q = 0; q < 4; q++) if (!v[q] && v[(q + 1) % 4]) for (let n = 1; n < 4; n++) { const e = (q + n) % 4; if (v[e] && !v[(e + 1) % 4]) { seg.set(E[q], E[e]); entered.add(E[e]); break; } }
    }
    const out = [], seen = new Set(), run = (s) => { const p = []; let e = s; while (e !== undefined && !seen.has(e)) { seen.add(e); p.push(pt(e)); e = seg.get(e); } if (e === s) p.push([...p[0]]); return p; };
    for (const s of seg.keys()) if (!entered.has(s)) out.push(run(s)); for (const s of seg.keys()) if (!seen.has(s)) out.push(run(s));
    return out.filter((p) => p.length > 1);
  };
  const patches = () => { // asfalt, którego nie dają wstęgi dróg: zalane szczeliny
    const H = new Float32Array(nx * nz); for (let k = 0; k < H.length; k++) H[k] = Math.max(0.12 - (D[k] - F[k]), F[k] - 0.1);
    // Klin węższy od oczka siatki rozpadałby się na okruchy, więc łata zachodzi o jedno oczko pod sąsiednie wstęgi.
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (D[k] - F[k] > 0.02) for (const m of [-nx - 1, -nx, -nx + 1, -1, 0, 1, nx - 1, nx, nx + 1]) if (F[k + m] < 0.05) H[k + m] = Math.min(H[k + m], Math.max(-0.2, F[k + m] - 0.1)); }
    return contour(H).map((p) => simplify(p, 0.09).slice(0, -1)).filter((r) => r.length > 2 && signedArea(r) !== 0 && Math.abs(signedArea(r)) > 0.12);
  };
  return { raw: at(D), field: at(F), lines: () => contour(F), patches };
}

// Douglas–Peucker; pierwszy i ostatni punkt zostają.
export function simplify(p, tol) {
  const keep = new Set([0, p.length - 1]), split = (a, b) => { const todo = [[a, b]]; while (todo.length) { const [s, e] = todo.pop(); let k = -1, m = tol; for (let i = s + 1; i < e; i++) { const d = distToSegment(...p[i], ...p[s], ...p[e]); if (d > m) { m = d; k = i; } } if (k > 0) { keep.add(k); todo.push([s, k], [k, e]); } } };
  if (p.length > 3 && dist(p[0], p.at(-1)) < 0.01) { let k = 1; for (let i = 1; i < p.length; i++) if (dist(p[i], p[0]) > dist(p[k], p[0])) k = i; keep.add(k); split(0, k); split(k, p.length - 1); } else split(0, p.length - 1);
  return [...keep].sort((a, b) => a - b).map((i) => p[i]);
}

// Zaokrągla rogi: kilka krótkich odcinków skręcających w tę samą stronę zastępuje jeden łuk styczny do obu prostych.
// Zwraca łamaną i listę łuków { P, arc }, bo między rogiem P a łukiem trzeba dołożyć asfalt.
export function roundCorners(p, radius, fits) {
  const shut = p.length > 3 && dist(p[0], p.at(-1)) < 0.01, arcs = [];
  if (shut) { let k = 1; for (let i = 1; i < p.length; i++) if (dist(p[i], p[i - 1]) > dist(p[k], p[k - 1])) k = i; const m = [(p[k][0] + p[k - 1][0]) / 2, (p[k][1] + p[k - 1][1]) / 2]; p = [m, ...p.slice(k, -1), ...p.slice(0, k), m]; }
  const dir = (i) => { const a = p[i - 1], b = p[i], L = dist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }, turn = (u, v) => Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]), out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const sign = Math.sign(turn(dir(i), dir(i + 1))); let j = i, T = turn(dir(i), dir(i + 1)), len = 0;
    while (j < p.length - 2 && len < 3) { const L = dist(p[j], p[j + 1]), t = turn(dir(j + 1), dir(j + 2)); if (L > 1.2 || t * sign < 0.02) break; T += t; len += L; j++; }
    const u = dir(i), v = dir(j + 1), x = u[0] * v[1] - u[1] * v[0]; let done = false;
    if (Math.abs(T) > 0.5 && Math.abs(T) < 3.02 && Math.abs(x) > 0.1) {
      const A0 = p[i], B0 = p[j], t = ((B0[0] - A0[0]) * v[1] - (B0[1] - A0[1]) * v[0]) / x, P = [A0[0] + u[0] * t, A0[1] + u[1] * t], a = Math.abs(T), k = Math.tan(a / 2), room = Math.min(dist(out.at(-1), P) * 0.95, dist(P, p[j + 1]) * (j + 1 === p.length - 1 ? 0.95 : 0.5));
      if (dist(P, A0) < 9 && room > 0.1) for (let r = Math.min(T > 0 && a < 2.2 ? radius(P) : 0.75, room / k); r > 0.25; r *= 0.75) {
        const A = [P[0] - u[0] * r * k, P[1] - u[1] * r * k], q = sign, O = [A[0] - u[1] * r * q, A[1] + u[0] * r * q], a0 = Math.atan2(A[1] - O[1], A[0] - O[0]), n = Math.max(3, Math.ceil(a / 0.2)), g = r * (1 / Math.cos(a / 2) - 1);
        if (T > 0 && r > 0.8 && !fits(P, [P[0] + ((O[0] - P[0]) / dist(O, P)) * g, P[1] + ((O[1] - P[1]) / dist(O, P)) * g], g)) continue;
        const arc = []; for (let m = 0; m <= n; m++) arc.push([O[0] + Math.cos(a0 + (T * m) / n) * r, O[1] + Math.sin(a0 + (T * m) / n) * r]);
        out.push(...arc); arcs.push({ P, arc }); done = true; break;
      }
    }
    if (!done) for (let m = i; m <= j; m++) out.push(p[m]); i = j;
  }
  out.push(p.at(-1)); return { p: out, arcs, shut };
}
