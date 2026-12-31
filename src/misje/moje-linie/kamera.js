// Kamera, którą gracz stawia, gdzie chce: ruch, celowanie, zbliżenie i trzy sposoby prowadzenia. Bez three.js i bez DOM.
// TRYBY: 'wolna' patrzy tam, gdzie ją skierujesz; 'sledzi' stoi, a sama obraca się za skaterem; 'jedzie' trzyma się obok skatera i na niego patrzy.
const { sin, cos, atan2, hypot, exp, min, max, abs, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a)), krzywa = (v) => v * (0.3 + 0.7 * abs(v));
export const TRYBY = ['sledzi', 'jedzie', 'wolna'], NAZWY = { sledzi: 'Kamera: śledzi skatera', jedzie: 'Kamera: jedzie ze skaterem', wolna: 'Kamera: wolna ręka' }, ZOOM = [0.6, 5], NISKO = 0.22, R = 0.22, SZYBKO = 9;
export class Kamera {
  // W: CollisionWorld, żeby kamera nie wchodziła w ściany.
  constructor(W) { this.W = W; this.tryb = 'sledzi'; this.zoom = 1; this.p = { x: 0, y: 1.3, z: 0 }; this.v = [0, 0, 0]; this.yaw = this.pitch = 0; this.bok = [0, 0]; this.byl = null; }
  // Pierwsze miejsce: z boku toru, 5 m od pierwszego triku, po tej stronie, z której nic nie zasłania.
  postaw([x, y, z], dir) {
    let naj = null; for (const d of [5, 3.4, 2.2]) for (const s of [1, -1]) for (const w of [0, 0.5]) { const a = dir + s * (PI / 2) + w * s, X = x - sin(a) * d, Z = z - cos(a) * d, f = max(this.podloga(X, Z, y), y - 0.5), wolne = !this.W.hits(X, Z, f + 0.4, R, 1.2, 0, 0) && this.widac([X, f + 1.3, Z], [x, y + 1, z]); if (wolne && !naj) naj = { x: X, y: f + 1.3, z: Z }; }
    this.p = naj ?? { x: x + sin(dir) * 3, y: y + 1.6, z: z + cos(dir) * 3 }; this.v = [0, 0, 0]; this.bok = [0, 0]; this.byl = null; this.wyceluj([x, y + 0.95, z]);
  }
  podloga(x, z, y) { const f = this.W.floor(x, z, y, 0.3); return Number.isFinite(f) ? f : y; }
  widac(a, b) { const n = Math.ceil(hypot(b[0] - a[0], b[2] - a[2]) / 0.35); for (let i = 1; i < n; i++) { const t = i / n; if (this.W.hits(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, a[1] + (b[1] - a[1]) * t, 0.04, 0.05, 0, 0)) return false; } return true; }
  katy([x, y, z]) { const p = this.p, dx = x - p.x, dz = z - p.z; return [atan2(-dx, -dz), atan2(y - p.y, max(0.3, hypot(dx, dz)))]; }
  wyceluj(c) { [this.yaw, this.pitch] = this.katy(c); }
  nastepny() { this.tryb = TRYBY[(TRYBY.indexOf(this.tryb) + 1) % TRYBY.length]; this.bok = [0, 0]; this.byl = null; }
  przesun(dx, dy, dz) {
    const p = this.p; this.W.move(p, dx, dz, p.y - 0.1, R, 0.2, 0); const pelno = (y) => this.W.hits(p.x, p.z, y - 0.1, R * 0.8, 0.2, 0, 0), y = min(160, max(p.y + dy, this.podloga(p.x, p.z, p.y) + NISKO)); if (!pelno(y)) p.y = y; else if (pelno(p.y)) p.y += 0.1; // utknęła, na przykład na rampie: wyjeżdża górą
  }
  // we: lx, ly ruch, ry, rx celowanie (−1…1), mx, my mysz (rad), pion, zoom (−1…1), srodek. cel: skater { x, y, z }, skok: przejazd właśnie przeskoczył w inne miejsce.
  krok(dt, we, cel, skok = false) {
    const tan = 1 / this.zoom; this.zoom = clamp(this.zoom * exp((we.zoom ?? 0) * dt * 1.2), ...ZOOM); if (this.tryb === 'jedzie' && this.byl) { const d = [cel.x - this.byl[0], cel.y - this.byl[1], cel.z - this.byl[2]]; if (skok) { this.p.x += d[0]; this.p.y += d[1]; this.p.z += d[2]; if (this.W.hits(this.p.x, this.p.z, this.p.y - 0.1, R, 0.2, 0, 0)) this.postaw([cel.x, cel.y, cel.z], cel.dir ?? 0); } /* przy nowym okrążeniu to samo miejsce wypadło w ścianie */ else this.przesun(d[0], d[1] * 0.6, d[2]); } this.byl = [cel.x, cel.y, cel.z];
    const c = cos(this.yaw), s = sin(this.yaw), lx = krzywa(we.lx ?? 0), ly = krzywa(we.ly ?? 0), chce = [(c * lx - s * ly) * SZYBKO, (we.pion ?? 0) * 3.2, (-s * lx - c * ly) * SZYBKO], k = 1 - exp(-dt * 6); for (const i of [0, 1, 2]) this.v[i] += (chce[i] - this.v[i]) * k; this.przesun(this.v[0] * dt, this.v[1] * dt, this.v[2] * dt);
    const dy = -krzywa(we.rx ?? 0) * 2.3 * tan ** 0.7 * dt + (we.mx ?? 0) * tan, dp = krzywa(we.ry ?? 0) * 1.5 * tan ** 0.7 * dt + (we.my ?? 0) * tan;
    if (this.tryb === 'wolna') { this.yaw = wrap(this.yaw + dy); this.pitch = clamp(this.pitch + dp, -1.45, 1.45); if (we.srodek) this.wyceluj([cel.x, cel.y + 0.95, cel.z]); return; }
    if (we.srodek) this.bok = [0, 0]; this.bok[0] = clamp(this.bok[0] + dy, -0.7 * tan, 0.7 * tan); this.bok[1] = clamp(this.bok[1] + dp, -0.5 * tan, 0.5 * tan); // kadr przesunięty względem skatera zostaje
    const [a, b] = this.katy([cel.x, cel.y + 0.95, cel.z]), q = skok ? 1 : 1 - exp(-dt * 9); this.yaw = wrap(this.yaw + wrap(a + this.bok[0] - this.yaw) * q); this.pitch = clamp(this.pitch + (b + this.bok[1] - this.pitch) * q, -1.45, 1.45);
  }
}
