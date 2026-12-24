import * as THREE from 'three';

// Wspólny atlas zieleni rysowany w kodzie: kępy liści, źdźbła, byliny. 4 × 2 pola po 256 px.
// R jasność liścia, G przesunięcie odcienia (w polu bylin maska kwiatu), B wolne, A przezroczystość.
export const TILE = { lipa: 0, klon: 1, platan: 2, mlode: 3, swierk: 4, trawa: 5, byliny: 6, krzew: 7 };
const T = 256, COLS = 4, ROWS = 2, W = T * COLS, H = T * ROWS;

// Prostokąt pola w uv, z marginesem przeciw przeciekaniu sąsiadów.
export function tileUV(k) {
  const m = 3 / T, c = k % COLS, r = Math.floor(k / COLS);
  return [(c + m) / COLS, (r + m) / ROWS, (c + 1 - m) / COLS, (r + 1 - m) / ROWS];
}

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();

// Odległość od brzegu liścia (dodatnia w środku) w długościach liścia; u wzdłuż nerwu 0…1, v w poprzek.
const SHAPE = {
  lipa: (u, v) => (u <= 0 || u >= 1 ? -Math.min(Math.abs(u), Math.abs(1 - u)) : 0.80 * u ** 0.36 * (1 - u) ** 0.8 - Math.abs(v)),
  owal: (u, v) => (u <= 0 || u >= 1 ? -Math.min(Math.abs(u), Math.abs(1 - u)) : 0.25 * Math.sin(Math.PI * u) ** 0.8 - Math.abs(v)),
  klon: (u, v) => { const a = u - 0.42, t = Math.atan2(v, a), c = Math.cos(2.5 * t); return 0.17 + 0.40 * (c * c) ** 1.4 * (1 - 0.13 * Math.abs(t)) - Math.hypot(a, v); },
  plat: (u, v) => { const a = u - 0.42, t = Math.atan2(v, a), c = Math.cos(2.5 * t); return 0.27 + 0.26 * (c * c) * (1 - 0.13 * Math.abs(t)) - Math.hypot(a, v); },
};
function leaf(px, k, cx, cy, ang, len, shape, z, hue) {
  const ox = (k % COLS) * T, oy = Math.floor(k / COLS) * T, c = Math.cos(ang), s = Math.sin(ang), R = len * 1.05, f = SHAPE[shape];
  const x0 = Math.max(4, Math.floor(cx + (c * len) / 2 - R)), x1 = Math.min(T - 5, Math.ceil(cx + (c * len) / 2 + R));
  const y0 = Math.max(4, Math.floor(cy + (s * len) / 2 - R)), y1 = Math.min(T - 5, Math.ceil(cy + (s * len) / 2 + R));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = (x - cx) / len, dy = (y - cy) / len, u = dx * c + dy * s, v = dy * c - dx * s, d = f(u, v) * len;
    if (d < -5) continue;
    const i = 4 * ((oy + y) * W + ox + x);
    if (d < 0) px[i] *= 1 - 0.3 * (1 + d / 5); // cień liścia na liściach niżej
    const a = Math.min(1, Math.max(0, d + 0.5));
    if (!a) continue;
    const rib = Math.abs(v) < 0.018 ? 0.14 : 0, side = 0.035 * Math.sin(u * 42 - Math.abs(v) * 34);
    const b = (0.34 + 0.46 * z) * (v > 0 ? 1.12 : 0.92) + rib + side + 0.06 * u;
    px[i] += (255 * Math.min(1, b) - px[i]) * a; px[i + 1] += (255 * hue - px[i + 1]) * a; px[i + 3] = Math.max(px[i + 3], 255 * a);
  }
}
function cluster(px, k, n, shape, l0, l1, spread) {
  for (let i = 0; i < n; i++) {
    const t = rnd() * 6.283, r = Math.sqrt(rnd()) * spread * T * (0.80 + 0.22 * Math.sin(3 * t + k * 2) + 0.16 * Math.sin(7 * t + k)), // brzeg kępy nieregularny, nie kółko
      z = i / n, len = rr(l0, l1) * T, a = t + rr(-1.1, 1.1);
    leaf(px, k, T / 2 + Math.cos(t) * r - Math.cos(a) * len * 0.35, T / 2 + Math.sin(t) * r - Math.sin(a) * len * 0.35, a, len, shape, z * 0.75 + 0.25 * rnd(), rr(0.2, 0.8));
  }
}
// Zwężająca się łodyga lub źdźbło od dołu pola; zwraca wierzchołek.
function stem(px, k, x, h, lean, w, b0, b1, hue, y0 = 4) {
  const ox = (k % COLS) * T, oy = Math.floor(k / COLS) * T;
  for (let y = y0; y < y0 + h && y < T - 4; y++) {
    const t = (y - y0) / h, cx = x + lean * t * t, hw = Math.max(0.55, w * (1 - t ** 1.6));
    for (let q = Math.floor(cx - hw - 1); q <= cx + hw + 1; q++) {
      if (q < 3 || q > T - 4) continue;
      const a = Math.min(1, Math.max(0, hw - Math.abs(q - cx) + 0.5)), i = 4 * ((oy + y) * W + ox + q);
      if (!a) continue;
      const b = b0 + (b1 - b0) * t + (q > cx ? 0.05 : -0.04);
      px[i] += (255 * b - px[i]) * a; px[i + 1] += (255 * hue - px[i + 1]) * a; px[i + 3] = Math.max(px[i + 3], 255 * a);
    }
  }
  return [x + lean, y0 + h];
}

function paint() {
  const px = new Float32Array(W * H * 4);
  for (let i = 0; i < px.length; i += 4) { px[i] = 120; px[i + 1] = 128; }
  cluster(px, TILE.lipa, 118, 'lipa', 0.09, 0.14, 0.42);
  cluster(px, TILE.klon, 84, 'klon', 0.13, 0.19, 0.40);
  cluster(px, TILE.platan, 66, 'plat', 0.14, 0.20, 0.39);
  cluster(px, TILE.mlode, 105, 'owal', 0.10, 0.15, 0.42);
  cluster(px, TILE.krzew, 210, 'owal', 0.08, 0.12, 0.43);
  for (let i = 0; i < 26; i++) { // świerk: gałązki z igłami opadające od środka
    const a = rnd() * 6.283, L = rr(0.3, 0.46) * T, z = i / 26, c = Math.cos(a), s = Math.sin(a);
    for (let j = 0; j < 26; j++) for (const q of [-1, 1]) leaf(px, TILE.swierk, T / 2 + (c * L * j) / 26, T / 2 + (s * L * j) / 26, a + q * rr(0.5, 0.9), rr(0.055, 0.085) * T * (1.15 - j / 34), 'owal', z, rr(0.3, 0.7));
  }
  for (let i = 0; i < 46; i++) stem(px, TILE.trawa, rr(12, T - 12), rr(0.35, 0.95) * T, rr(-46, 46), rr(3, 6.5), 0.22, rr(0.6, 0.95), rr(0.1, 0.9));
  for (let i = 0; i < 40; i++) stem(px, TILE.byliny, rr(20, T - 20), rr(0.2, 0.55) * T, rr(-40, 40), rr(4, 9), 0.2, rr(0.45, 0.7), rr(0, 0.25));
  for (let i = 0; i < 17; i++) { // kłosy kwiatów na łodygach
    const [x, y] = stem(px, TILE.byliny, rr(28, T - 28), rr(0.45, 0.82) * T, rr(-20, 20), 2, 0.25, 0.5, 0.1), n = 9;
    for (let j = 0; j < n; j++) for (const q of [-1, 0, 1]) leaf(px, TILE.byliny, x + q * 5 * (1 - j / n), y - 26 + j * 4.6, 1.57 + q * 0.9, rr(11, 17) * (1.1 - (0.6 * j) / n), 'owal', 0.55 + 0.45 * rnd(), 1);
  }
  return px;
}

// Mipmapy liczone ręcznie: w każdym polu zachowują pokrycie, inaczej dalekie korony robią się przezroczyste.
function build() {
  let px = paint(), w = W, h = H;
  // Próg przezroczystości, powyżej którego zostaje ułamek `part` pikseli pola (z histogramu).
  const hist = new Uint32Array(256), count = (p, cw, x0, y0, tw) => { hist.fill(0); for (let y = y0; y < y0 + tw; y++) for (let x = x0; x < x0 + tw; x++) hist[Math.min(255, p[4 * (y * cw + x) + 3]) | 0]++; };
  const goal = Array.from({ length: COLS * ROWS }, (_, k) => { count(px, W, (k % COLS) * T, Math.floor(k / COLS) * T, T); let n = 0; for (let v = 128; v < 256; v++) n += hist[v]; return n / (T * T); });
  const mipmaps = [{ data: Uint8Array.from(px), width: w, height: h }];
  while (h > 1) {
    const nw = w >> 1, nh = h >> 1, q = new Float32Array(nw * nh * 4);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let c = 0; c < 4; c++) { const i = 4 * (2 * y * w + 2 * x) + c, r = 4 * w; q[4 * (y * nw + x) + c] = (px[i] + px[i + 4] + px[i + r] + px[i + r + 4]) / 4; }
    px = q; w = nw; h = nh;
    const out = Uint8Array.from(q), tw = h / ROWS;
    if (tw >= 4) for (let k = 0; k < COLS * ROWS; k++) {
      const x0 = (k % COLS) * tw, y0 = Math.floor(k / COLS) * tw;
      count(q, w, x0, y0, tw);
      let v = 255, n = hist[255]; while (v > 24 && n < goal[k] * tw * tw) n += hist[--v];
      const hi = Math.max(0.6, 128 / v);
      for (let y = y0; y < y0 + tw; y++) for (let x = x0; x < x0 + tw; x++) { const i = 4 * (y * w + x) + 3; out[i] = Math.min(255, q[i] * hi); }
    }
    mipmaps.push({ data: out, width: w, height: h });
  }
  while (w > 1) { w >>= 1; mipmaps.push({ data: new Uint8Array(w * 4).fill(128), width: w, height: 1 }); }
  return mipmaps;
}

let texture;
export function foliageAtlas() {
  if (texture) return texture;
  const mips = build();
  texture = new THREE.DataTexture(mips[0].data, W, H);
  texture.mipmaps = mips; texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter; texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
