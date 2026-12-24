import * as THREE from 'three';

// Wspólny atlas zieleni rysowany w kodzie na płótnie: gałązki z liśćmi, źdźbła, byliny. 4 × 3 pola po 512 px.
// R jasność liścia, G przesunięcie odcienia (w polu bylin maska kwiatu), B pochylenie liścia (0,5 = płasko), A przezroczystość.
export const TILE = { lipa: 0, klon: 1, platan: 2, jesion: 3, topola: 4, kasztan: 5, swierk: 6, krzew: 7, trawa: 8, byliny: 9, lan: 10, mlode: 11 };
export const COLS = 4, ROWS = 3;
const T = 512, W = T * COLS, H = T * ROWS;

// Prostokąt pola w uv, z marginesem przeciw przeciekaniu sąsiadów.
export function tileUV(k) {
  const m = 4 / T, c = k % COLS, r = Math.floor(k / COLS);
  return [(c + m) / COLS, (r + m) / ROWS, (c + 1 - m) / COLS, (r + 1 - m) / ROWS];
}

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();

// Obrysy liści w jednostkach długości: ogonek w (0, 0), czubek w (1, 0). Zwracają punkty jednej strony, od nasady do czubka.
const HALF = {
  lipa: [[0.03, 0.10], [-0.03, 0.24], [0.06, 0.38], [0.24, 0.44], [0.46, 0.39], [0.66, 0.26], [0.82, 0.11], [0.90, 0.04]],
  topola: [[0.02, 0.14], [0.08, 0.34], [0.22, 0.43], [0.42, 0.34], [0.62, 0.20], [0.82, 0.07]],
  owal: [[0.10, 0.10], [0.28, 0.21], [0.50, 0.25], [0.72, 0.19], [0.90, 0.07]],
  waski: [[0.12, 0.08], [0.35, 0.15], [0.60, 0.14], [0.85, 0.06]],
  palec: [[0.20, 0.05], [0.50, 0.14], [0.74, 0.20], [0.88, 0.14], [0.97, 0.04]], // listek kasztanowca, najszerszy przy końcu
  klon: [[0.02, 0.10], [-0.10, 0.22], [0.10, 0.27], [0.06, 0.52], [0.24, 0.44], [0.33, 0.60], [0.42, 0.42], [0.62, 0.50], [0.55, 0.24], [0.74, 0.26], [0.76, 0.11]],
  platan: [[0.02, 0.14], [-0.04, 0.30], [0.12, 0.36], [0.16, 0.58], [0.34, 0.52], [0.40, 0.34], [0.60, 0.42], [0.66, 0.20], [0.82, 0.13]],
};
const outline = (half, both) => { const p = new Path2D(); p.moveTo(0, 0); for (const [x, y] of half) p.lineTo(x, y); p.lineTo(1, 0); if (both) for (let i = half.length - 1; i >= 0; i--) p.lineTo(half[i][0], -half[i][1]); p.closePath(); return p; };

// Dwa płótna: barwa na pełnym tle (bez ciemnych obwódek przy zmniejszaniu) i sama przezroczystość.
class Paint {
  constructor() {
    this.k = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); });
    this.k[0].fillStyle = 'rgb(105,128,128)'; this.k[0].fillRect(0, 0, W, H); this.shape = {}; for (const n in HALF) this.shape[n] = [outline(HALF[n], true), outline(HALF[n], false)];
  }
  tile(k) { for (const c of this.k) { c.restore(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect((k % COLS) * T + 3, Math.floor(k / COLS) * T + 3, T - 6, T - 6); c.clip(); } this.ox = (k % COLS) * T; this.oy = Math.floor(k / COLS) * T; }
  at(x, y, a, sx, sy) { const c = Math.cos(a), s = Math.sin(a); for (const g of this.k) g.setTransform(c * sx, s * sx, -s * sy, c * sy, this.ox + x, this.oy + y); }
  fill(path, r, g, b) { this.k[0].fillStyle = `rgb(${255 * Math.min(1, Math.max(0, r)) | 0},${255 * g | 0},${255 * b | 0})`; this.k[0].fill(path); this.k[1].fillStyle = '#fff'; this.k[1].fill(path); }
  // Liść: blaszka, jaśniejsza połowa i nerw; `flat` ściska go w poprzek, bo rzadko widać go na wprost.
  leaf(x, y, a, len, shape, r, g, b, flat = rr(0.6, 1)) {
    const [all, half] = this.shape[shape], s = rnd() < 0.5 ? -1 : 1; this.at(x, y, a, len, len * flat * s);
    this.fill(all, r * 0.90, g, b); this.k[0].fillStyle = `rgb(${255 * Math.min(1, r * 1.12) | 0},${255 * g | 0},${255 * b | 0})`; this.k[0].fill(half);
    if (len > 20) { this.k[0].fillStyle = `rgb(${255 * Math.min(1, r * 1.35) | 0},${255 * g | 0},${255 * b | 0})`; this.k[0].fillRect(0, -0.012, 0.92, 0.024); }
  }
  line(pts, w0, w1, r, g, b = 0.5) { // zwężająca się łodyga po łamanej
    for (const c of this.k) c.setTransform(1, 0, 0, 1, this.ox, this.oy);
    const p = new Path2D(), n = pts.length, L = [], R = [];
    pts.forEach(([x, y], i) => { const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n - 1, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1, w = (w0 + (w1 - w0) * (i / (n - 1))) / 2; L.push([x - ((by - ay) / d) * w, y + ((bx - ax) / d) * w]); R.unshift([x + ((by - ay) / d) * w, y - ((bx - ax) / d) * w]); });
    [...L, ...R].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); this.fill(p, r, g, b);
  }
}

// Kępa gałązek: krótkie pędy rozrzucone po kole i skierowane na zewnątrz, liście siedzą wzdłuż nich, między pędami zostają prześwity.
// Od spodu ciemne, na wierzchu jasne. `put` rysuje jeden liść (albo liść złożony) w punkcie.
function sprays(P, k, { twigs, leaves, spread = 0.47, put, wood = true }) {
  P.tile(k);
  for (let i = 0; i < twigs; i++) {
    const z = i / twigs, b = 6.283 * ((i * 0.5698) % 1) + rr(-0.3, 0.3), from = Math.sqrt((i * 0.7549) % 1) * 0.35 * T, a = b + rr(-1.1, 1.1), len = Math.min(rr(0.20, 0.34) * T, spread * T * rr(0.88, 1) - from * 0.8), turn = rr(-0.7, 0.7), pts = [];
    let x = T / 2 + Math.cos(b) * from, y = T / 2 + Math.sin(b) * from, dir = a; const step = len / 8;
    for (let j = 0; j <= 8; j++) { pts.push([x, y]); dir += turn / 8; x += Math.cos(dir) * step; y += Math.sin(dir) * step; }
    if (wood) P.line(pts, 3.4, 1.2, 0.16 + 0.12 * z, 0.62);
    for (let j = 0; j < leaves; j++) {
      const t = (j + 0.6 * rnd()) / leaves, q = Math.min(7.999, t * 8), m = Math.floor(q), f = q - m, px = pts[m][0] + (pts[m + 1][0] - pts[m][0]) * f, py = pts[m][1] + (pts[m + 1][1] - pts[m][1]) * f;
      const side = j % 2 ? 1 : -1, out = Math.atan2(pts[m + 1][1] - pts[m][1], pts[m + 1][0] - pts[m][0]) + side * rr(0.5, 1.35) * (1 - 0.6 * t);
      put(P, px, py, out, 0.26 + 0.40 * z + 0.16 * rnd() + 0.10 * t, rr(0.2, 0.8), rr(0.12, 0.88), z);
    }
  }
}
const simple = (shape, l0, l1) => (P, x, y, a, r, g, b) => P.leaf(x, y, a, rr(l0, l1), shape, r, g, b);
function paint() {
  const P = new Paint(), lime = simple('lipa', 25, 40);
  sprays(P, TILE.lipa, { twigs: 52, leaves: 7, put: (p, x, y, a, r, g, b, z) => { lime(p, x, y, a, r, g, b); if (z > 0.45 && rnd() < 0.09) { p.leaf(x, y, a + rr(-0.6, 0.6), rr(24, 32), 'waski', 0.86, 0.98, 0.5, 0.8); for (let i = 0; i < 4; i++) p.leaf(x + rr(-9, 9), y + rr(-9, 9), rr(0, 6), 8, 'owal', 0.98, 0.98, 0.5, 1.6); } } }); // czerwcowe kwiatostany z jasną podsadką
  sprays(P, TILE.klon, { twigs: 52, leaves: 6, put: simple('klon', 27, 44) });
  sprays(P, TILE.platan, { twigs: 46, leaves: 6, put: simple('platan', 30, 49) });
  sprays(P, TILE.topola, { twigs: 58, leaves: 8, put: simple('topola', 21, 33) });
  sprays(P, TILE.mlode, { twigs: 48, leaves: 7, put: simple('owal', 30, 44) });
  sprays(P, TILE.krzew, { twigs: 84, leaves: 9, spread: 0.48, put: simple('owal', 24, 38) });
  const pinnate = (n, L, l) => (p, x, y, a, r, g, b) => { // liść pierzasty: pary listków na osadce
    const c = Math.cos(a), s = Math.sin(a), len = L * rr(0.8, 1.15); p.line([[x, y], [x + c * len, y + s * len]], 2, 1, r * 0.9, g);
    for (let i = 1; i <= n; i++) for (const q of [-1, 1]) { const t = len * (0.12 + (0.84 * i) / n); p.leaf(x + c * t, y + s * t, a + q * rr(0.75, 1.1), l * rr(0.85, 1.1) * (1.1 - 0.3 * (i / n)), 'waski', r * rr(0.9, 1.1), g, b, 1.25); }
    p.leaf(x + c * len, y + s * len, a, l, 'waski', r, g, b, 1.25);
  };
  sprays(P, TILE.jesion, { twigs: 32, leaves: 3, spread: 0.42, put: pinnate(4, 62, 23) });
  sprays(P, TILE.kasztan, { twigs: 42, leaves: 3, spread: 0.43, put: (p, x, y, a, r, g, b) => { const L = rr(31, 46), f = rr(0.65, 1); for (const q of [-1.9, -1.15, 1.9, 1.15, -0.55, 0.55, 0]) p.leaf(x, y, a + q * f, L * (1 - 0.15 * Math.abs(q)), 'palec', r * rr(0.92, 1.08), g, b, 1); } });
  P.tile(TILE.swierk);
  for (let i = 0; i < 34; i++) { // iglak: spłaszczone gałązki z krótkimi igłami
    const z = i / 34, a = rnd() * 6.283, L = rr(0.28, 0.46) * T, c = Math.cos(a), s = Math.sin(a); P.line([[T / 2, T / 2], [T / 2 + c * L, T / 2 + s * L]], 4, 1.5, 0.2, 0.6);
    for (let j = 2; j < 44; j++) for (const q of [-1, 1]) { const t = (L * j) / 44, l = rr(20, 32) * (1.15 - j / 60); P.leaf(T / 2 + c * t, T / 2 + s * t, a + q * rr(0.45, 0.85), l, 'waski', 0.22 + 0.5 * z + 0.1 * rnd() + 0.004 * j, rr(0.3, 0.7), 0.5 + q * 0.2, 0.42); }
  }
  const blade = (x, h, lean, w, r0, r1, g) => { for (let j = 0; j < 5; j++) { const p = (t) => [x + lean * t * t, 4 + h * t], a = j / 5, b = (j + 1) / 5, m = (a + b) / 2; P.line([p(a), p(m), p(b + 0.02)], w * (1 - a ** 1.6), Math.max(0.7, w * (1 - b ** 1.6)), r0 + (r1 - r0) * m, g); } return [x + lean, 4 + h]; };
  P.tile(TILE.trawa); for (let i = 0; i < 80; i++) blade(rr(24, T - 24), rr(0.30, 0.92) * T, rr(-85, 85), rr(5, 10), 0.22, rr(0.6, 0.95), rr(0.1, 0.9));
  P.tile(TILE.lan); // wyższa trawa z wiechami: brzegi alejek, łąka i trawy ozdobne
  for (let i = 0; i < 80; i++) blade(rr(60, T - 60), rr(0.25, 0.68) * T, rr(-110, 110), rr(4, 7), 0.22, rr(0.5, 0.85), rr(0.1, 0.6));
  for (let i = 0; i < 20; i++) { const [x, y] = blade(rr(80, T - 80), rr(0.6, 0.86) * T, rr(-80, 80), 3, 0.3, 0.7, 0.95); for (let j = 0; j < 10; j++) P.leaf(x + rr(-3, 3), y - 44 + j * 5.4, 1.57 + rr(-0.7, 0.7), rr(10, 17), 'waski', rr(0.7, 1), 0.98, 0.5, 1); }
  P.tile(TILE.byliny);
  for (let i = 0; i < 90; i++) { const x = rr(40, T - 40), y = rr(4, 0.42 * T); P.leaf(x, y, 1.57 + rr(-1.1, 1.1), rr(40, 78), i % 3 ? 'waski' : 'owal', 0.2 + 0.45 * (i / 90) + 0.1 * rnd(), rr(0, 0.35), rr(0.2, 0.8), 1); }
  for (let i = 0; i < 26; i++) { // kłosy kwiatów na łodygach
    const [x, y] = blade(rr(56, T - 56), rr(0.45, 0.86) * T, rr(-40, 40), 4, 0.25, 0.5, 0.1), n = 13;
    for (let j = 0; j < n; j++) for (const q of [-1, 0, 1]) P.leaf(x + q * 8 * (1 - j / n), y - 62 + j * 6.4, 1.57 + q * 0.9, rr(15, 25) * (1.1 - (0.6 * j) / n), 'owal', 0.5 + 0.5 * rnd(), 1, 0.5, 1);
  }
  for (const c of P.k) c.restore();
  const [rgb, a] = P.k.map((c) => c.getImageData(0, 0, W, H).data); for (let i = 3; i < rgb.length; i += 4) rgb[i] = a[i];
  return rgb;
}

// Mipmapy liczone ręcznie: w każdym polu zachowują pokrycie, inaczej dalekie korony robią się przezroczyste.
function build() {
  let px = paint(), w = W, h = H; const hist = new Uint32Array(256), mipmaps = [{ data: new Uint8Array(px.buffer), width: w, height: h }];
  const count = (p, cw, x0, y0, tw) => { hist.fill(0); for (let y = y0; y < y0 + tw; y++) for (let i = 4 * (y * cw + x0) + 3, e = i + 4 * tw; i < e; i += 4) hist[p[i]]++; };
  const goal = Array.from({ length: COLS * ROWS }, (_, k) => { count(px, W, (k % COLS) * T, Math.floor(k / COLS) * T, T); let n = 0; for (let v = 128; v < 256; v++) n += hist[v]; return n / (T * T); });
  while (w > 1 || h > 1) {
    const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), q = new Uint8Array(nw * nh * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? 4 * w : 0;
    for (let y = 0; y < nh; y++) for (let x = 0, o = 4 * y * nw, i = 4 * (h > 1 ? 2 * y * w : 0); x < nw; x++, o += 4, i += 2 * dx) for (let c = 0; c < 4; c++) q[o + c] = (px[i + c] + px[i + dx + c] + px[i + dy + c] + px[i + dx + dy + c] + 2) >> 2;
    px = q; w = nw; h = nh;
    const out = q.slice(), tw = Math.floor(h / ROWS);
    if (tw >= 4) for (let k = 0; k < COLS * ROWS; k++) {
      const x0 = (k % COLS) * tw, y0 = Math.floor(k / COLS) * tw; count(q, w, x0, y0, tw);
      let v = 255, n = hist[255]; while (v > 24 && n < goal[k] * tw * tw) n += hist[--v]; // próg, powyżej którego zostaje ten sam ułamek pola
      const hi = Math.max(0.6, 128 / v); for (let y = y0; y < y0 + tw; y++) for (let i = 4 * (y * w + x0) + 3, e = i + 4 * tw; i < e; i += 4) out[i] = Math.min(255, q[i] * hi);
    }
    mipmaps.push({ data: out, width: w, height: h });
  }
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
