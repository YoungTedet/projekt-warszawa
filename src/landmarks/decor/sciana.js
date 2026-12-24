// Rysowanie na jednej ścianie: t = metry wzdłuż, y = wysokość, d = odsunięcie na zewnątrz. Pisze do siatki Carvera (rzezbiarz.js).
// Szyby dostają atrybut okna, więc w siatce z facadeMaterial odbijają niebo i świecą nocą.
export class Wall {
  // a, b – końce ściany [u, v] w układzie Carvera; side = 1, gdy na zewnątrz jest po prawej stronie kierunku a → b, −1 po lewej.
  constructor(C, a, b, side = 1) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; this.C = C; this.L = L; this.a = a; this.tu = (b[0] - a[0]) / L; this.tv = (b[1] - a[1]) / L; this.nu = this.tv * side; this.nv = -this.tu * side;
  }
  at(t, y, d) { return [this.a[0] + this.tu * t + this.nu * d, y, this.a[1] + this.tv * t + this.nv * d]; }
  quad(t0, t1, y0, y1, d, c, wall) { this.C.face([this.at(t0, y0, d), this.at(t1, y0, d), this.at(t1, y1, d), this.at(t0, y1, d)], c, [this.nu, 0, this.nv], wall); }
  poly(pts, d, c, wall) { this.C.face(pts.map(([t, y]) => this.at(t, y, d)), c, [this.nu, 0, this.nv], wall); }
  // Występ: front, boki, góra i spód.
  block(t0, t1, y0, y1, d0, d1, c, top = c) {
    this.quad(t0, t1, y0, y1, d1, c); const s = [this.tu, 0, this.tv], m = [-this.tu, 0, -this.tv];
    this.C.face([this.at(t0, y0, d0), this.at(t0, y0, d1), this.at(t0, y1, d1), this.at(t0, y1, d0)], c, m); this.C.face([this.at(t1, y0, d0), this.at(t1, y0, d1), this.at(t1, y1, d1), this.at(t1, y1, d0)], c, s);
    this.C.face([this.at(t0, y1, d0), this.at(t1, y1, d0), this.at(t1, y1, d1), this.at(t0, y1, d1)], top, [0, 1, 0]); this.C.face([this.at(t0, y0, d0), this.at(t1, y0, d0), this.at(t1, y0, d1), this.at(t0, y0, d1)], c, [0, -1, 0]);
  }
  glow(t0, t1, y0, y1, d, c) { const g = [0, 0, -2, 0.4]; this.quad(t0, t1, y0, y1, d, c, [g, g, g, g]); }
  cell() { const C = this.C, k = (C.k = (C.k * 31 + 17) % 4093); return { a: k, f: k % 61, S: 0.137 + (k % 7) * 0.09 }; }
  // Okno prostokątne: szyba, rama i szczebliny (nx × ny kwater).
  window(t, w, y0, y1, { frame = 0xd9d9d4, glass = 0x66727a, nx = 2, ny = 2, d = 0.03, bar = 0.05, rim = 0.09 } = {}) {
    const { a, f, S } = this.cell(), l = t - w / 2, r = t + w / 2, W = [[a + 0.06, f + 0.21, 0, S], [a + 0.94, f + 0.21, 0, S], [a + 0.94, f + 0.96, 0, S], [a + 0.06, f + 0.96, 0, S]];
    this.quad(l, r, y0, y1, d, glass, W); const e = d + 0.06;
    this.block(l, l + rim, y0, y1, d, e, frame); this.block(r - rim, r, y0, y1, d, e, frame); this.block(l, r, y0, y0 + rim, d, e, frame); this.block(l, r, y1 - rim, y1, d, e, frame);
    for (let i = 1; i < nx; i++) this.quad(l + (w * i) / nx - bar / 2, l + (w * i) / nx + bar / 2, y0, y1, e - 0.01, frame);
    for (let i = 1; i < ny; i++) this.quad(l, r, y0 + ((y1 - y0) * i) / ny - bar / 2, y0 + ((y1 - y0) * i) / ny + bar / 2, e - 0.01, frame);
  }
  // Łuk: pierścień o promieniach r0–r1 z frontem i podniebieniem; rise spłaszcza łuk (1 = półkole).
  ring(t, y, r0, r1, d0, d1, c, n = 10, rise = 1) {
    for (let i = 0; i < n; i++) {
      const A = (Math.PI * i) / n, B = (Math.PI * (i + 1)) / n, p = (r, q) => [t + Math.cos(q) * r, y + Math.sin(q) * r * rise], m = (A + B) / 2, out = [this.tu * Math.cos(m), Math.sin(m), this.tv * Math.cos(m)];
      this.poly([p(r0, A), p(r1, A), p(r1, B), p(r0, B)], d1, c); const f = (r, s) => this.C.face([this.at(...p(r, A), d0), this.at(...p(r, B), d0), this.at(...p(r, B), d1), this.at(...p(r, A), d1)], c, out.map((v) => v * s)); f(r1, 1); f(r0, -1);
    }
  }
  half(t, y, r, d, c, wall, n = 10, rise = 1) { const pts = Array.from({ length: n + 1 }, (_, i) => [t + Math.cos((Math.PI * i) / n) * r, y + Math.sin((Math.PI * i) / n) * r * rise]); this.poly(pts, d, c, wall && pts.map(wall)); }
  // Okno zamknięte półkolem: ys = wysokość, od której zaczyna się łuk.
  archWindow(t, w, y0, ys, { frame = 0xd9d9d4, glass = 0x66727a, nx = 3, ny = 4, d = 0.03, bar = 0.05, stone, rim = 0.32 } = {}) {
    const { a, f, S } = this.cell(), r = w / 2, H = ys - y0 + r, uv = ([x, y]) => [a + 0.06 + ((x - t + r) / w) * 0.88, f + 0.21 + ((y - y0) / H) * 0.75, 0, S];
    this.poly([[t - r, y0], [t + r, y0], [t + r, ys], [t - r, ys]], d, glass, [[t - r, y0], [t + r, y0], [t + r, ys], [t - r, ys]].map(uv)); this.half(t, ys, r, d, glass, uv);
    const e = d + 0.05; for (let i = 0; i <= nx; i++) { const x = -r + (w * i) / nx, edge = i % nx === 0, h = edge ? ys : ys + Math.sqrt(Math.max(0, r * r - x * x)); this.quad(t + x - (edge && i ? bar : edge ? 0 : bar / 2), t + x + (edge && i ? 0 : edge ? bar : bar / 2), y0, h, e, frame); }
    for (let i = 0; i <= ny; i++) this.quad(t - r, t + r, y0 + ((ys - y0) * i) / ny - (i === ny ? 0.07 : 0), y0 + ((ys - y0) * i) / ny + 0.06, e, frame);
    this.ring(t, ys, r - 0.08, r, d, e, frame);
    if (stone !== undefined) { this.ring(t, ys, r, r + rim, 0, 0.12, stone); this.block(t - r - rim, t - r, y0, ys, 0, 0.12, stone); this.block(t + r, t + r + rim, y0, ys, 0, 0.12, stone); this.block(t - r - rim - 0.1, t + r + rim + 0.1, y0 - 0.2, y0, 0, 0.24, stone); }
  }
  // Boniowanie: poziome pasy z rowkami.
  courses(t0, t1, y0, y1, h, d, c, gap = 0.05) { const n = Math.max(1, Math.round((y1 - y0) / h)); for (let i = 0; i < n; i++) this.block(t0, t1, y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n - gap, 0, d, c); }
  rail(t0, t1, y, h, d, c, step = 0.14) { this.block(t0, t1, y + h - 0.05, y + h, d - 0.03, d + 0.02, c); this.block(t0, t1, y + 0.08, y + 0.11, d - 0.02, d + 0.01, c); const n = Math.max(1, Math.round((t1 - t0) / step)); for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; this.quad(t - 0.011, t + 0.011, y + 0.08, y + h, d, c); } }
}
