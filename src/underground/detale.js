// Dwie wersje wyposażenia pod ziemią: prosta (dotychczasowa) i dokładna. Dokładna wchodzi z bliska według opcji „Modele przedmiotów”.
// Ulica ma od tego hd() w parts.js i World.fill(); tu potrzebna jest osobna droga, bo materiał stacji nie zna instancji, a hale leżą nad peronami.
// Model to funkcja rysująca do zbioru wierzchołków; parę zgłasza się przez `put(punkt, prosty, dokładny)`. Wymiary i środek obu wersji muszą być te same: kolizje biorą się z planów.
import * as THREE from 'three';
import { Mesh3, K } from './metro-mesh.js';

export const fine = { k: 1 }; // mnożnik zasięgu dokładnych modeli (0 = tylko proste), ustawia graphics-apply.js
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const tint = new THREE.Color(), eye = new THREE.Vector3();

// Klocki we własnym układzie przedmiotu: u i v poziomo, y w górę od podłogi. `U` i `V` to kierunki osi w świecie [x, z].
export class Fit {
  constructor(m, o, U = [1, 0], V = [-U[1], U[0]]) { this.m = m; this.o = o; this.U = U; this.V = V; }
  p(u, y, v) { const { o, U, V } = this; return [o[0] + U[0] * u + V[0] * v, o[1] + y, o[2] + U[1] * u + V[1] * v]; }
  d(u, y, v) { const { U, V } = this; return [U[0] * u + V[0] * v, y, U[1] * u + V[1] * v]; }
  shift(u, y, v) { return new Fit(this.m, this.p(u, y, v), this.U, this.V); }
  // Trójkąt lub czworokąt z osobną normalną w każdym rogu; punkty i normalne w układzie przedmiotu. Kolejność wierzchołków wynika z normalnych.
  face(P, N, c, uv, k = 0, a = 0) {
    const C = c.isColor ? c : tint.set(c), W = P.map((q) => this.p(...q)), M = N.map((q) => this.d(...q)), n = W.length, b = this.m.count;
    W.forEach((q, i) => this.m.vert(q[0], q[1], q[2], M[i], C, uv ? uv[i][0] : P[i][0] + P[i][2], uv ? uv[i][1] : P[i][1], k, a));
    const f = n === 4 ? cross(sub(W[2], W[0]), sub(W[3], W[1])) : cross(sub(W[1], W[0]), sub(W[2], W[0])), s = M.reduce((q, r) => add(q, r), [0, 0, 0]), out = dot(f, s) >= 0;
    for (let i = 1; i < n - 1; i++) this.m.i.push(b, b + (out ? i : i + 1), b + (out ? i + 1 : i));
  }
  // Prostopadłościan ze ściętymi krawędziami; normalne na ścięciu przechodzą płynnie, więc krawędź wygląda na zaokrągloną. 44 trójkąty.
  box(u0, u1, v0, v1, y0, y1, c, { r = 0.008, k = 0, a = 0, bottom = true } = {}) {
    const lo = [u0, y0, v0], hi = [u1, y1, v1], e = Math.min(r, (u1 - u0) / 2.02, (y1 - y0) / 2.02, (v1 - v0) / 2.02), C = new THREE.Color(c);
    const at = (s, n) => [0, 1, 2].map((i) => (s[i] > 0 ? hi[i] : lo[i]) - (i === n ? 0 : s[i] * e)), ax = (i, s) => [0, 1, 2].map((q) => (q === i ? s : 0)), put = (P, N, i) => this.face(P, N, C, P.map((q) => [i === 0 ? q[2] : q[0], i === 1 ? q[2] : q[1]]), k, a);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      const j = (i + 1) % 3, q = (i + 2) % 3, S = (sj, sq) => { const v = [0, 0, 0]; v[i] = s; v[j] = sj; v[q] = sq; return v; };
      if (!(i === 1 && s < 0 && !bottom)) put([S(-1, -1), S(1, -1), S(1, 1), S(-1, 1)].map((v) => at(v, i)), Array(4).fill(ax(i, s)), i);
      for (const t of [-1, 1]) { const A = [0, 0, 0], B = [0, 0, 0]; A[i] = B[i] = s; A[j] = B[j] = t; A[q] = -1; B[q] = 1; put([at(A, i), at(B, i), at(B, j), at(A, j)], [ax(i, s), ax(i, s), ax(j, t), ax(j, t)], i); }
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z]; put([0, 1, 2].map((n) => at(s, n)), [ax(0, x), ax(1, y), ax(2, z)], 0); }
  }
  // Rura przez punkty [u, y, v]; pierwszy i ostatni koniec dostaje denko (caps).
  tube(P, r, c, { k = K.steel, a = 0, n = 10, caps = true } = {}) {
    const C = new THREE.Color(c), rings = []; let up = null, run = 0;
    P.forEach((q, i) => {
      const t = unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); up = up ? unit(sub(up, [t[0] * dot(up, t), t[1] * dot(up, t), t[2] * dot(up, t)])) : unit(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const w = cross(t, up); if (i) run += Math.hypot(...sub(q, P[i - 1])); rings.push({ q, t, run, N: Array.from({ length: n + 1 }, (_, j) => { const b = (j / n) * 6.28318531; return [0, 1, 2].map((e) => up[e] * Math.cos(b) + w[e] * Math.sin(b)); }) });
    });
    const pt = (R, j) => add(R.q, R.N[j], r);
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < n; j++) { const A = rings[i - 1], B = rings[i], v = (j / n) * 6.28 * r, w = ((j + 1) / n) * 6.28 * r; this.face([pt(A, j), pt(B, j), pt(B, j + 1), pt(A, j + 1)], [A.N[j], B.N[j], B.N[j + 1], A.N[j + 1]], C, [[A.run, v], [B.run, v], [B.run, w], [A.run, w]], k, a); }
    if (caps) for (const [R, s] of [[rings[0], -1], [rings.at(-1), 1]]) { const N = R.t.map((v) => v * s); for (let j = 1; j < n - 1; j++) this.face([pt(R, 0), pt(R, j), pt(R, j + 1)], [N, N, N], C, null, k, a); }
  }
  // Łamana z zaokrąglonymi narożnikami o promieniu R.
  static bend(P, R, seg = 4) {
    const out = [P[0]]; for (let i = 1; i < P.length - 1; i++) {
      const a = unit(sub(P[i - 1], P[i])), b = unit(sub(P[i + 1], P[i])), h = Math.min(R, Math.hypot(...sub(P[i - 1], P[i])) / 2.4, Math.hypot(...sub(P[i + 1], P[i])) / 2.4), A = add(P[i], a, h), B = add(P[i], b, h);
      for (let q = 0; q <= seg; q++) { const t = q / seg, s = 1 - t; out.push([0, 1, 2].map((e) => s * s * A[e] + 2 * s * t * P[i][e] + t * t * B[e])); }
    } out.push(P.at(-1)); return out;
  }
  // Bryła obrotowa z profilu [[promień, y], …] wokół pionowej osi. Powtórzony punkt profilu daje ostrą krawędź.
  lathe(u, v, prof, c, { k = 0, a = 0, n = 20 } = {}) {
    const C = new THREE.Color(c), I = Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * 6.28318531), Math.sin((i / n) * 6.28318531)]);
    const slope = (i) => { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], l = Math.hypot(r1 - r0, y1 - y0); return l < 1e-6 ? null : [(y1 - y0) / l, (r0 - r1) / l]; }, S = prof.slice(1).map((_, i) => slope(i)), mix = (p, q) => (p && q && p[0] * q[0] + p[1] * q[1] > 0.6 ? unit([p[0] + q[0], p[1] + q[1], 0]) : p ?? q);
    S.forEach((s, i) => {
      if (!s) return; const A = mix(s, S[i - 1]), B = mix(s, S[i + 1]), [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
      for (let j = 0; j < n; j++) {
        const g = (q, r, y) => [u + I[q][0] * r, y, v + I[q][1] * r], N = (q, w) => [I[q][0] * w[0], w[1], I[q][1] * w[0]], U = (q) => (q / n) * 6.28 * Math.max(r0, r1), P = [], M = [], T = [];
        const push = (q, r, y, w) => { P.push(g(q, r, y)); M.push(N(q, w)); T.push([U(q), Math.abs(s[1]) > 0.8 ? r : y]); };
        push(j, r0, y0, A); if (r0 > 1e-5) push(j + 1, r0, y0, A); if (r1 > 1e-5) push(j + 1, r1, y1, B); push(j, r1, y1, B); if (P.length > 2) this.face(P, M, C, T, k, a);
      }
    });
  }
  // Łeb śruby: płaski walec z wypukłym czołem; n = kierunek [u, y, v], w którym wystaje.
  bolt(q, n, r = 0.009, c = 0x8a8e91, s = 6) {
    const N = unit(n), a = unit(cross(N, Math.abs(N[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(N, a), C = new THREE.Color(c), top = add(q, N, r * 0.75), D = (i) => { const t = (i / s) * 6.28318531; return [0, 1, 2].map((e) => a[e] * Math.cos(t) + b[e] * Math.sin(t)); };
    for (let i = 0; i < s; i++) { const d = D(i), e = D(i + 1), h = add(q, N, r * 0.45); this.face([add(q, d, r), add(q, e, r), add(h, e, r * 0.9), add(h, d, r * 0.9)], [d, e, unit(add(e, N)), unit(add(d, N))], C, null, K.steel); this.face([add(h, d, r * 0.9), add(h, e, r * 0.9), top], [unit(add(d, N, 1.5)), unit(add(e, N, 1.5)), N], C, null, K.steel); }
  }
  // Słup o przekroju z wielokąta wypukłego [[u, v], …] od y0 do y1; `soft` wygładza normalne narożników (przekrój owalny).
  prism(ring, y0, y1, c, { k = 0, a = 0, top = true, bottom = false, soft = false } = {}) {
    const C = new THREE.Color(c), n = ring.length, cu = ring.reduce((s, q) => s + q[0] / n, 0), cv = ring.reduce((s, q) => s + q[1] / n, 0); let run = 0;
    const N = ring.map((q, i) => { const w = ring[(i + 1) % n]; let e = unit([w[1] - q[1], 0, q[0] - w[0]]); if (e[0] * (q[0] + w[0] - 2 * cu) + e[2] * (q[1] + w[1] - 2 * cv) < 0) e = e.map((v) => -v); return e; });
    ring.forEach((q, i) => { const j = (i + 1) % n, w = ring[j], l = Math.hypot(w[0] - q[0], w[1] - q[1]), A = soft ? unit(add(N[i], N[(i + n - 1) % n])) : N[i], B = soft ? unit(add(N[i], N[j])) : N[i]; this.face([[q[0], y0, q[1]], [w[0], y0, w[1]], [w[0], y1, w[1]], [q[0], y1, q[1]]], [A, B, B, A], C, [[run, y0], [run + l, y0], [run + l, y1], [run, y1]], k, a); run += l; });
    for (const [on, y, s] of [[top, y1, 1], [bottom, y0, -1]]) if (on) for (let i = 1; i < n - 1; i++) this.face([ring[0], ring[i], ring[i + 1]].map((q) => [q[0], y, q[1]]), Array(3).fill([0, s, 0]), C, [ring[0], ring[i], ring[i + 1]], k, a);
  }
}
// Obrys prostokąta z zaokrąglonymi rogami do prism(): połówki boków, promień, punkty na róg.
export const round = (hu, hv, r, n = 4) => [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([a, b, q]) => Array.from({ length: n + 1 }, (_, i) => { const t = (q + i / n) * 1.57079633; return [a * (hu - r) + Math.cos(t) * r, b * (hv - r) + Math.sin(t) * r]; }));

// Zbiera pary modeli w grupy: bok komórki `cell` w poziomie, osobno każdy poziom stacji.
// Modele proste trafiają do siatki hali (`join`), więc bez dokładnych liczba obiektów jest taka jak bez tego pliku. Grupa dokładna to osobna siatka: powstaje,
// gdy gracz pierwszy raz podejdzie, a jej proste odpowiedniki znikają wtedy z indeksu hali. Każda siatka hali ma własny Parts.
export class Parts {
  constructor(cell = 24, Kind = Mesh3) { this.cell = cell; this.Kind = Kind; this.map = new Map(); } // Kind: klasa zbioru z własnymi klockami, np. Hall3 dworca
  // q: środek [x, y, z]; more: dalsze punkty, jeśli przedmiot jest długi, a nie ma prostego odpowiednika.
  put(q, low, high, more = []) {
    const key = [Math.floor(q[0] / this.cell), Math.round(q[1] / 3.4), Math.floor(q[2] / this.cell)].join(); let g = this.map.get(key); if (!g) this.map.set(key, (g = { low: new this.Kind(), high: [], box: new THREE.Box3(), mesh: null, on: false })); low(g.low); g.high.push(high); for (const p of [q, ...more]) g.box.expandByPoint(eye.set(...p));
  }
  // Dokleja proste modele do zbioru `base` i zwraca siatkę hali. Grupy dokładne trafią do `group` pod nazwą `name`; `hdAt` = zasięg od brzegu grupy w metrach.
  join(base, material, group, name, hdAt = 14) {
    this.start = base.i.length; this.list = [...this.map.values()]; this.name = name; this.group = group; this.hdAt = hdAt;
    for (const g of this.list) { const l = g.low, b = base.count; for (const k of ['p', 'n', 'c', 'e']) for (const v of l[k]) base[k].push(v); for (let i = 0; i < l.p.length; i += 3) g.box.expandByPoint(eye.set(l.p[i], l.p[i + 1], l.p[i + 2])); g.i = l.i.map((v) => v + b); for (const v of g.i) base.i.push(v); g.low = null; }
    this.mesh = new THREE.Mesh(base.build(), material); return this.mesh;
  }
  // Co klatkę, gdy podziemia są widoczne. Pod ziemią odległość liczymy w trzech wymiarach, bo hale leżą nad peronami. `me` = położenie gracza ze stopami w y.
  choose(me) {
    eye.set(me.x, me.y + 1.6, me.z); let changed = false, end = 0; // modele powstają po kawałku, najwyżej 3 ms na klatkę; do tego czasu stoją proste
    for (const g of this.list) {
      const on = fine.k > 0 && g.box.distanceToPoint(eye) < this.hdAt * fine.k + (g.on ? 2 : 0); if (on === g.on) continue;
      if (on && !g.mesh) { end ||= performance.now() + 3; if (!this.make(g, end)) break; this.group.add(g.mesh); g.mesh.updateMatrixWorld(true); } g.on = g.mesh.visible = on; changed = true;
    }
    if (!changed) return; const ix = this.mesh.geometry.index; let n = this.start; for (const g of this.list) if (!g.on) { ix.array.set(g.i, n); n += g.i.length; }
    ix.addUpdateRange(this.start, n - this.start); ix.needsUpdate = true; this.mesh.geometry.setDrawRange(0, n);
  }
  // Zwraca true, gdy grupa jest gotowa; siatka składa się w osobnym kroku, już po ostatnim modelu.
  make(g, end = Infinity) {
    const w = (g.work ??= { m: new this.Kind(), i: 0 }); while (w.i < g.high.length) { if (performance.now() > end) return false; g.high[w.i++](w.m); } if (performance.now() > end - 1) return false;
    const o = (g.mesh = new THREE.Mesh(w.m.build(), this.mesh.material)); o.name = this.name; o.matrixAutoUpdate = false; o.receiveShadow = this.mesh.receiveShadow; o.userData.place = this.mesh.userData.place; g.work = g.high = null; return true;
  }
}
