// Wysokość terenu. Centrum jest płaskie (y = 0), okolice Zamku mają siatkę z NMT GUGiK (scripts/zamek/teren.py). Działa też w Node.
// Oczko siatki dzielą dwa trójkąty po przekątnej (i, j)–(i+1, j+1). Tak samo dzielą je nawierzchnie, więc fizyka i obraz mają tę samą powierzchnię.
export class Teren {
  constructor(buf) { const h = new Int32Array(buf, 0, 6); [this.x0, this.z0, this.krok, this.nx, this.nz] = h; this.zero = h[5] / 100; const q = new Uint16Array(buf, 24, this.nx * this.nz); this.h = Float32Array.from(q, (v) => v / 100); this.x1 = this.x0 + (this.nx - 1) * this.krok; this.z1 = this.z0 + (this.nz - 1) * this.krok; }
  // Wysokość w punkcie; poza siatką wartość z najbliższego brzegu.
  y(x, z) {
    const u = Math.max(0, Math.min(this.nx - 1.000001, (x - this.x0) / this.krok)), v = Math.max(0, Math.min(this.nz - 1.000001, (z - this.z0) / this.krok)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * this.nx + i, h = this.h, p = h[k], r = h[k + this.nx + 1];
    return a > b ? p + (h[k + 1] - p) * a + (r - h[k + 1]) * b : p + (r - h[k + this.nx]) * a + (h[k + this.nx] - p) * b;
  }
  // Nachylenie: [dy/dx, dy/dz] trójkąta pod punktem.
  spad(x, z, out = [0, 0]) {
    const u = Math.max(0, Math.min(this.nx - 1.000001, (x - this.x0) / this.krok)), v = Math.max(0, Math.min(this.nz - 1.000001, (z - this.z0) / this.krok)), i = u | 0, j = v | 0, k = j * this.nx + i, h = this.h, p = h[k], r = h[k + this.nx + 1], q = 1 / this.krok;
    if (u - i > v - j) { out[0] = (h[k + 1] - p) * q; out[1] = (r - h[k + 1]) * q; } else { out[0] = (r - h[k + this.nx]) * q; out[1] = (h[k + this.nx] - p) * q; } return out;
  }
  // Najniższy i najwyższy punkt pod obrysem (pierścienie [[x, z], …] w metrach).
  zakres(ring, out = [0, 0]) { let a = Infinity, b = -Infinity; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / this.krok)); for (let t = 0; t < n; t++) { const y = this.y(p[0] + ((q[0] - p[0]) * t) / n, p[1] + ((q[1] - p[1]) * t) / n); if (y < a) a = y; if (y > b) b = y; } } out[0] = a; out[1] = b; return out; }
}
// Teren płaski: zwykłe centrum.
export const PLASKO = { y: () => 0, spad: (x, z, out = [0, 0]) => { out[0] = out[1] = 0; return out; }, zakres: (r, out = [0, 0]) => { out[0] = out[1] = 0; return out; }, plasko: true };
