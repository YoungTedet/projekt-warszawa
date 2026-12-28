// Kamera map w telefonie: krąży wokół punktu na ziemi i patrzy na miasto z lotu ptaka. Bez DOM i three.js, więc sprawdza ją scripts/mapa-test.mjs.
// Widok v: { x, y, z } punkt na ziemi (y względem `poziomu` odniesienia terenu), d odległość kamery, el uniesienie nad horyzont, az kierunek (0 = północ u góry), bok przesunięcie środka w pikselach (lista miejsc zasłania lewą stronę).
export const FOV = 45, PI = Math.PI, OCZY = 1.55, BLISKO = 0.5, RAD = PI / 180;
export const gladko = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const miedzy = (a, b, k) => a + (b - a) * k;
export const kat = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };

export class Oko {
  constructor() { Object.assign(this, { W: 1, H: 1, f: 1, x: 0, y: 0, z: 0, el: 1, az: 0, R: [1, 0, 0], U: [0, 0, -1], N: [0, 1, 0] }); }
  ekran(W, H) { this.W = W; this.H = H; }
  // Ustawia kamerę według widoku. Przesunięcie `bok` robi krok kamery w bok, więc punkt (x, z) leży dokładnie na środku wolnej części ekranu.
  ustaw(v, fov = FOV) {
    const f = (this.f = this.H / (2 * Math.tan((fov * RAD) / 2))), ce = Math.cos(v.el), se = Math.sin(v.el), ca = Math.cos(v.az), sa = Math.sin(v.az), q = ((v.bok || 0) * v.d) / f;
    this.R[0] = ca; this.R[2] = -sa; this.U[0] = -sa * se; this.U[1] = ce; this.U[2] = -ca * se; this.N[0] = sa * ce; this.N[1] = se; this.N[2] = ca * ce;
    this.x = v.x + this.N[0] * v.d - ca * q; this.y = (v.y || 0) + se * v.d; this.z = v.z + this.N[2] * v.d + sa * q; this.el = v.el; this.az = v.az; this.fov = fov; return this;
  }
  // Punkt świata na ekranie: [x, y, odległość wzdłuż spojrzenia]; odległość ≤ 0 oznacza punkt za kamerą.
  rzut(x, y, z) { const a = x - this.x, b = y - this.y, c = z - this.z, { R, U, N, f } = this, w = -(a * N[0] + b * N[1] + c * N[2]), k = f / (w > 0.01 ? w : 0.01); return [this.W / 2 + (a * R[0] + c * R[2]) * k, this.H / 2 - (a * U[0] + b * U[1] + c * U[2]) * k, w]; }
  // Kierunek od kamery przez piksel ekranu.
  promien(px, py) { const { R, U, N, f } = this, a = (px - this.W / 2) / f, b = (this.H / 2 - py) / f; return [R[0] * a + U[0] * b - N[0], U[1] * b - N[1], R[2] * a + U[2] * b - N[2]]; }
  // Miejsce na ziemi pod pikselem; nad horyzontem daje punkt bardzo daleko.
  ziemia(px, py, y = 0) { const p = this.promien(px, py), t = (y - this.y) / Math.min(-0.03, p[1]); return [this.x + p[0] * t, this.z + p[2] * t]; }
}
// Ile pikseli ma metr na ziemi w środku widoku, i odwrotnie.
export const skala = (H, d, fov = FOV) => H / (2 * d * Math.tan((fov * RAD) / 2)), odleglosc = (H, s, fov = FOV) => H / (2 * s * Math.tan((fov * RAD) / 2));
// Kąt widzenia, przy którym obraz gry pokrywa się ze zdjęciem 2:1 zrobionym pod kątem FOV, wypełniającym ekran i powiększonym `s` razy.
export const katKadru = (W, H, s = 1) => (2 * Math.atan(Math.tan((FOV * RAD) / 2) / (s * Math.max(1, W / H / 2)))) / RAD;
// Z daleka kamera patrzy bardziej z góry, z bliska bardziej z ukosa.
export const pochylenie = (s, najdalej) => miedzy(58, 40, gladko(Math.log(najdalej), Math.log(4), Math.log(s))) * RAD;

// Widok, w którym mieszczą się wszystkie granice mapy B; ramka: marginesy ekranu [lewo, góra, prawo, dół].
export function caleMiasto(W, H, B, [l, g, p, d], y = 0) {
  const o = new Oko(); o.ekran(W, H); const v = { x: (B.minX + B.maxX) / 2, y, z: (B.minZ + B.maxZ) / 2, d: 0, el: 58 * RAD, az: 0, bok: (l - p) / 2 }; let s = W / 3000;
  for (let i = 0; i < 24; i++) {
    v.d = odleglosc(H, s); o.ustaw(v); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const x of [B.minX, B.maxX]) for (const z of [B.minZ, B.maxZ]) { const [a, b] = o.rzut(x, y, z); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    v.x += ((x0 + x1) / 2 - (l + W - p) / 2) / s; v.z += ((y0 + y1) / 2 - (g + H - d) / 2) / (s * Math.sin(v.el)); s *= Math.min((W - l - p) / (x1 - x0), (H - g - d) / (y1 - y0)) ** 0.8;
  }
  v.s = s; v.d = odleglosc(H, s); return v;
}
// Lot między widokiem mapy (u = 0) a plecami gracza (u = 1): najpierw przesuwa się nad miastem, potem schodzi po torze sprawdzonym przez `tor()`.
// Odległość zmienia się wykładniczo, więc zbliżanie ma równe tempo. szczyt = jak wysoko kamera przelatuje między odległymi miejscami.
const NAD = Math.log(1300 / BLISKO);
export function droga(u, od, cel, { nisko, stromo }, szczyt, out) {
  const l0 = Math.log(od.d), l1 = Math.log(BLISKO), t = Math.max(0, (u - 0.26) / 0.74), g = 1 - (1 - t * t) ** 1.2, l = miedzy(miedzy(l0, Math.log(szczyt), gladko(0, 0.5, u)), l1, g), K = (l - l1) / NAD, w = gladko(0, 0.55, u), p = gladko(0, 0.52, u);
  out.d = Math.exp(l); out.x = miedzy(od.x, cel.x, p); out.y = miedzy(od.y, cel.y + OCZY, p); out.z = miedzy(od.z, cel.z, p); out.bok = od.bok * (1 - w); out.poziom = miedzy(od.poziom ?? 0, cel.poziom ?? 0, p);
  out.el = miedzy(od.el, miedzy(nisko, stromo, gladko(0.12, 0.6, K)), w); out.az = kat(od.az, kat(cel.yaw, od.az, gladko(0.26, 0.74, K)), w); return out;
}
// Tor nad głową gracza, na którym kamera nie wchodzi w ściany: im ciaśniej za plecami, tym bardziej stromo. null = nad głową jest strop.
export function tor(cel, od, wolne, o, szczyt) {
  if (cel.y < -0.6) return null; const v = {};
  for (const stromo of [1.32, 1.5]) for (const nisko of [0.12, 0.45, 0.85, 1.25, 1.5]) { const T = { nisko, stromo }; let ok = true; for (let u = 0.985; u > 0.5 && ok; u -= 0.006) { o.ustaw(droga(u, od, cel, T, szczyt, v)); if (!wolne(o.x, o.y, o.z)) ok = false; } if (ok) return T; }
  return null;
}
