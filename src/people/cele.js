// Dokąd idą piesi: przystanki, metro, dworzec, sklepy i ulice prowadzące dalej w miasto. Bez three.js.
// Do każdego celu liczona jest raz odległość ze wszystkich odcinków chodnika (Dijkstra od celu, po kawałku w każdej klatce), więc wybór drogi na skrzyżowaniu to tylko porównanie liczb.
import { PLACES } from '../../config/places.js';
import { AREA } from '../../config/area.js';

const NEAR = 90, FAR = 420, INF = 1e9; // cel bliższy niż NEAR nie wchodzi w grę; FAR = jak szybko z odległością spada chęć, żeby tam iść
export class Cele {
  constructor(W, city) {
    this.W = W; const E = (this.edges = [...W.edges]); this.no = new Map(E.map((e, i) => [e, i])); for (let i = 0; i < E.length; i++) for (const n of [...E[i].next, E[i].twin]) if (n && !this.no.has(n)) { this.no.set(n, E.length); E.push(n); } this.prev = E.map(() => []); E.forEach((e, i) => { for (const n of e.next) if (n !== e.twin) this.prev[this.no.get(n)].push(i); });
    this.mid = E.map((e) => { const q = e.point(e.length / 2); return [q.x, q.z]; }); this.ready = false; this.shut = 0; this.wer = 1; this.tick = 0;
    this.list = []; const add = (x, z, w, co, m = 30) => { for (const c of this.list) if (Math.hypot(c.x - x, c.z - z) < m) { c.w += w * 0.3; if (co === 'sklep' && c.co === 'sklep') c.w = Math.min(c.w, 2.4); return; } const at = this.close(x, z); if (at.length) this.list.push({ x, z, w, co, at, D: null, wer: 0 }); };
    for (const s of W.board?.stops ?? []) add(s.cx, s.cz, 2.2, 'przystanek', 45); for (const p of PLACES) if (!(p.y > 3)) add(p.x, p.z, 1.6, 'miejsce', 60);
    const cb = city?.bounds, ile = cb ? Math.round(Math.max(34, (34 * (cb.maxX - cb.minX) * (cb.maxZ - cb.minZ)) / 1.586e6)) : 34; /* skupiska sklepów: tyle samo na hektar, co na mapie, do której to strojono */
    const S = new Map(); for (const l of W.shops.values()) for (const s of l) { const k = `${Math.round(s.x / 70)},${Math.round(s.z / 70)}`; if (!S.has(k)) S.set(k, []); S.get(k).push(s); } for (const l of [...S.values()].sort((a, b) => b.length - a.length).slice(0, ile)) { const s = l[l.length >> 1]; add(s.x + Math.cos(s.a) * 1.2, s.z + Math.sin(s.a) * 1.2, Math.min(2.2, 0.5 + l.length * 0.22), 'sklep', 40); }
    const B = this.mid.reduce((b, [x, z]) => [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], z), Math.max(b[3], z)], [INF, -INF, INF, -INF]); this.mid.forEach(([x, z], i) => { if (E[i].main && !E[i].crossing && Math.min(x - B[0], B[1] - x, z - B[2], B[3] - z) < 60) add(x, z, 1.1, 'dalej', 220); }); // skraj miasta: ulice, które prowadzą dalej
    this.job = null; this.H = new Float64Array(4096); this.I = new Int32Array(4096); this.n = 0;
  }
  // Odcinki przy samym celu (najbliższy i równie bliskie).
  close(x, z) { const l = []; for (let i = 0; i < this.edges.length; i++) { const e = this.edges[i]; if (e.crossing || e.low) continue; const [mx, mz] = this.mid[i]; if (Math.hypot(mx - x, mz - z) > 30 + e.length / 2) continue; let b = INF; for (let s = 0; s <= e.length; s += 2) { const q = e.point(s, 0, (this.q ??= {})); b = Math.min(b, Math.hypot(q.x - x, q.z - z)); } if (b < 28) l.push([b, i]); } if (!l.length) return l; const m = Math.min(...l.map((q) => q[0])) + 2.5; return l.filter((q) => q[0] <= m).map((q) => q[1]); }
  cost(e) { return e.length * (e.main ? 0.92 : 1.05) + (e.crossing ? 7 : 0) + 0.6; }
  push(d, i) { let k = this.n++; if (k >= this.H.length) { const H = new Float64Array(k * 2), I = new Int32Array(k * 2); H.set(this.H); I.set(this.I); this.H = H; this.I = I; } const H = this.H, I = this.I; while (k) { const u = (k - 1) >> 1; if (H[u] <= d) break; H[k] = H[u]; I[k] = I[u]; k = u; } H[k] = d; I[k] = i; }
  pop() { const H = this.H, I = this.I, i = I[0], n = --this.n, d = H[n], j = I[n]; this.d = H[0]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && H[c + 1] < H[c]) c++; if (H[c] >= d) break; H[k] = H[c]; I[k] = I[c]; k = c; } H[k] = d; I[k] = j; return i; }
  // Raz na klatkę: kawałek pracy. Gdy okaże się, że któryś odcinek jest zagrodzony, odległości liczą się powoli od nowa, a do tego czasu działają stare.
  update(P) {
    if (++this.tick % 240 === 0 && !this.W.ahead?.list.length) { let n = 0; for (const e of this.edges) if (e.shut) n++; if (n !== this.shut) { this.shut = n; this.wer++; } }
    let J = this.job; if (!J) { let c = null, b = INF; for (const q of this.list) { if (q.wer === this.wer) continue; const d = Math.hypot(q.x - P.x, q.z - P.z) + (q.D ? 1e6 : 0); if (d < b) { b = d; c = q; } } if (!c) return; J = this.job = { c, D: new Float32Array(this.edges.length).fill(INF), wer: this.wer }; this.n = 0; for (const i of c.at) { J.D[i] = 0; this.push(0, i); } }
    for (let left = J.c.D ? 250 : 600; left > 0 && this.n; left--) { const i = this.pop(), d = this.d; if (d > J.D[i]) continue; const e = this.edges[i]; if (e.shut && d > 0) continue; const v = Math.fround(d + this.cost(e)); /* tablica ma pojedynczą precyzję */ for (const p of this.prev[i]) if (v < J.D[p]) { J.D[p] = v; this.push(v, p); } }
    if (!this.n) { J.c.D = J.D; J.c.wer = J.wer; this.job = null; this.ready = this.list.filter((c) => c.D).length > 12; }
  }
  // Nowy cel dla osoby na odcinku `e`: ważne miejsca częściej, dalekie rzadziej; `not` = cel, od którego właśnie odchodzi.
  pick(e, not = null) { const i = this.no.get(e), t = e.twin ? this.no.get(e.twin) : i, [x, z] = this.mid[i], L = this.list, hx = Math.cos(e.headOut), hz = Math.sin(e.headOut); let sum = 0; const w = (this.w ??= new Float64Array(L.length)); for (let k = 0; k < L.length; k++) { const c = L[k], d = c === not || !c.D || Math.min(c.D[i], c.D[t]) > 1e8 ? 0 : Math.hypot(c.x - x, c.z - z); sum += w[k] = d < NEAR ? 0 : c.w * Math.exp(-d / FAR) * (c.D[i] > c.D[t] + this.edges[i].length || (c.x - x) * hx + (c.z - z) * hz < -0.25 * d ? 0.06 : 1); } /* za plecami: rzadko, bo kto idzie, ten idzie dalej */ if (!sum) return null; let r = this.W.sim.rand() * sum; for (let k = 0; k < L.length; k++) if (w[k] && (r -= w[k]) <= 0) return L[k]; return null; }
  left(c, e) { return c.D[this.no.get(e)]; } // ile metrów zostaje do celu z końca odcinka
}

// Kawałki chodników odciete od reszty miasta (w OSM kończą się np. schodami pod ziemię): im mniejszy kawałek, tym rzadziej ktoś się na nim pojawia, bo mógłby chodzić tylko tam i z powrotem. Zwraca Map: odcinek → 0,02…1.
export function odciete(edges) {
  const U = new Map(), top = (e) => { let r = e; while (U.get(r) !== r) r = U.get(r); while (U.get(e) !== r) { const n = U.get(e); U.set(e, r); e = n; } return r; }; for (const e of edges) U.set(e, e);
  for (const e of edges) for (const n of [...e.next, e.twin]) if (n && U.has(n)) { const a = top(e), b = top(n); if (a !== b) U.set(a, b); }
  const L = new Map(); for (const e of edges) { const r = top(e); L.set(r, (L.get(r) ?? 0) + e.length / (e.twin ? 2 : 1)); } return new Map(edges.map((e) => [e, Math.max(0.02, Math.min(1, (L.get(top(e)) / 500) ** 2))]));
}
