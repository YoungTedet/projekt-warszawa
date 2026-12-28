// Droga dla gracza do celu misji: chodnikami i przejściami, na minimapę i do Map. Bez three.js.
// Sieć, koszty i zagrodzone odcinki są z `Cele` (src/people/cele.js), czyli te same, po których chodzą piesi. Odległości od celu liczą się raz, a potem droga z dowolnego miejsca to schodzenie po coraz mniejszych liczbach.
const { hypot, max, min } = Math, INF = 1e8, OBOK = 60;
export class Trasa {
  constructor(cele) { this.cele = cele; this.D = null; this.klucz = ''; }
  // Odległości od celu; własna kolejka (H, I, n), bo `Cele` może być w połowie swojego liczenia.
  licz(x, z) {
    const C = this.cele, K = Object.create(C, { H: { value: new Float64Array(4096), writable: true }, I: { value: new Int32Array(4096), writable: true }, n: { value: 0, writable: true }, d: { value: 0, writable: true }, q: { value: {}, writable: true } }), D = new Float64Array(C.edges.length).fill(Infinity);
    for (const i of C.close(x, z)) { D[i] = 0; K.push(0, i); }
    while (K.n) { const i = K.pop(), d = K.d; if (d > D[i]) continue; const e = C.edges[i]; if ((e.shut || e.low) && d > 0) continue; const v = d + C.cost(e); for (const p of C.prev[i]) if (v < D[p]) { D[p] = v; K.push(v, p); } }
    this.D = D; this.meta = [x, z];
  }
  // Linia [[x, z], …] od gracza do celu albo null, gdy nie ma jak dojść. `r`: cel jest obszarem i linia kończy się na jego brzegu.
  z(px, pz, cel) {
    const C = this.cele, { x, z, r = 0 } = cel, k = `${x} ${z} ${C.shut}`; if (hypot(px - x, pz - z) < max(r, 12)) return null; if (k !== this.klucz) { this.klucz = k; this.licz(x, z); }
    let best = INF, od = -1, s0 = 0; const E = C.edges, D = this.D, q = {};
    for (let i = 0; i < E.length; i++) { const e = E[i]; if (e.low || e.shut || !(D[i] < INF)) continue; const [mx, mz] = C.mid[i]; if (hypot(mx - px, mz - pz) > OBOK + e.length / 2) continue; for (let s = 0; ; s = min(e.length, s + 2)) { e.point(s, 0, q); const v = hypot(q.x - px, q.z - pz) * 3 + (e.length - s) + D[i]; if (v < best) { best = v; od = i; s0 = s; } if (s >= e.length) break; } }
    if (od < 0) return null; const L = [[px, pz]], put = (p) => { const o = L.at(-1); if (hypot(p[0] - o[0], p[1] - o[1]) > 0.5) L.push(p); }; let e = E[od], i = od, s = s0;
    for (let n = 0; n < 400; n++) {
      const meta = D[i] === 0; let kon = e.length; if (meta) { let b = Infinity; for (let t = s; ; t = min(e.length, t + 1)) { e.point(t, 0, q); const d = hypot(q.x - x, q.z - z); if (d < b) { b = d; kon = t; } if (t >= e.length) break; } }
      e.point(s, 0, q); put([q.x, q.z]); e.at.forEach((a, j) => { if (a > s && a < kon) put(e.p[j]); }); e.point(kon, 0, q); put([q.x, q.z]); if (meta) break;
      let v = Infinity, nast = -1; for (const m of e.next) { const j = C.no.get(m), c = D[j] + C.cost(m); if (m !== e.twin && !m.low && (!m.shut || !D[j]) && c < v) { v = c; nast = j; } } if (nast < 0) return null; i = nast; e = E[i]; s = 0;
    }
    if (!r) put([x, z]); else for (let j = 1; j < L.length; j++) { const [ax, az] = L[j - 1], [bx, bz] = L[j]; if (hypot(bx - x, bz - z) > r) continue; let a = 0, b = 1; for (let n = 0; n < 20; n++) { const m = (a + b) / 2; hypot(ax + (bx - ax) * m - x, az + (bz - az) * m - z) > r ? (a = m) : (b = m); } L.length = j; L.push([ax + (bx - ax) * b, az + (bz - az) * b]); break; }
    return L;
  }
}
