// Składa atlas pędów z pojedynczych liści (zdjęcia ambientCG, CC0; źródła: docs/drzewa.md). Czysty JavaScript bez DOM i three.js, więc działa w wątku i w Node.
// Pole = jeden pęd wyrastający z dołu ku górze, z prześwitami między liśćmi. Dwa pola na gatunek, kolejność jak pierwsze osiem pozycji SPECIES w trees.js.
// Kanały jak w flowers-atlas.js: R jasność, G odcień, B pochylenie liścia, A przezroczystość. Średnia i rozrzut jasności są takie jak w atlasie rysowanym, więc barwa korony nie zmienia się przy przejściu modeli.
export const SETS = ['004', '010', '024'], COLS = 4, ROWS = 4, TILE = 512;
const MEAN = 0.61, SPREAD = 0.165;
// Liście na zdjęciach 1024 px: prostokąt, nasada ogonka i czubek blaszki. Pogryzione liście są pominięte.
const LEAVES = {
  '004': [[105, 38, 355, 500, 240, 495, 215, 45], [378, 40, 640, 508, 515, 503, 508, 45], [655, 58, 932, 484, 791, 480, 808, 62], [420, 550, 648, 982, 549, 978, 522, 553], [686, 557, 928, 980, 778, 975, 809, 560]],
  '010': [[65, 44, 482, 474, 220, 468, 195, 48], [578, 38, 930, 470, 763, 464, 757, 42], [74, 508, 458, 1010, 288, 1003, 195, 513], [608, 505, 932, 996, 726, 990, 732, 510]],
  '024': [[45, 4, 302, 338, 183, 335, 170, 8], [398, 3, 628, 332, 509, 329, 511, 5], [734, 5, 974, 334, 847, 331, 850, 8], [52, 350, 288, 673, 166, 670, 179, 355], [398, 358, 632, 678, 513, 675, 513, 362], [734, 347, 968, 680, 862, 677, 840, 350]],
};
// len: długość liścia z ogonkiem jako ułamek pola, flat: szerokość względem zdjęcia, n: liście na pędzie głównym, side: pędy boczne i liście na każdym.
const KINDS = [
  { set: '004', len: 0.215, flat: 0.98, n: 8, side: [2, 4] },                 // lipa
  { set: '010', len: 0.255, flat: 0.92, n: 7, side: [2, 3] },                 // klon
  { set: '010', len: 0.275, flat: 1.0, n: 6, side: [2, 3] },                  // platan
  { set: '024', len: 0.36, flat: 0.50, n: 5, side: [1, 2], pairs: 4, leaf: 0.135 }, // jesion: liść pierzasty
  { set: '004', len: 0.170, flat: 1.12, n: 11, side: [2, 5] },                // topola
  { set: '024', len: 0.12, flat: 0.52, n: 5, side: [1, 2], palm: 7, leaf: 0.215 },  // kasztan: liść dłoniasty
  { set: '024', len: 0.32, flat: 0.46, n: 6, side: [2, 3], pairs: 8, leaf: 0.062 }, // glediczja
  { set: '024', len: 0.190, flat: 0.86, n: 9, side: [2, 4] },                 // młode
];

// Zdjęcie 1024 px → jasność, odcień i kształt w połowie rozdzielczości.
function shrink(color, shape, n) {
  const h = n >> 1, L = new Float32Array(h * h), H = new Float32Array(h * h), A = new Float32Array(h * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) {
    let r = 0, g = 0, b = 0, a = 0; for (const q of [0, 1, n, n + 1]) { const i = 4 * (2 * y * n + 2 * x + q); r += color[i]; g += color[i + 1]; b += color[i + 2]; a += shape[i]; }
    const i = y * h + x; r /= 1020; g /= 1020; b /= 1020; L[i] = 0.3 * r + 0.59 * g + 0.11 * b; H[i] = (r - 0.55 * g) / (g + 0.05); A[i] = Math.min(1, Math.max(0, (a / 1020) * 1.7 - 0.55));
  }
  return { L, H, A, h };
}
function cut(img, box) {
  const [x0, y0, x1, y1, fx, fy, tx, ty] = box.map((v) => v / 2), { L, H, A, h } = img; let l = 0, u = 0, n = 0;
  for (let y = Math.ceil(y0); y < y1; y++) for (let x = Math.ceil(x0); x < x1; x++) { const i = y * h + x; if (A[i] > 0.95) { l += L[i]; u += H[i]; n++; } }
  return { img, x0, y0, x1: Math.min(x1, h - 2), y1: Math.min(y1, h - 2), fx, fy, ax: tx - fx, ay: ty - fy, l: l / n || 1, u: u / n || 0 };
}

export function rysujPedy(photos, n = 1024) {
  let seed = 4241; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
  const S = TILE * 2, sets = Object.fromEntries(SETS.map((k) => { const img = shrink(photos[k].color, photos[k].shape, n); return [k, LEAVES[k].map((b) => cut(img, b))]; }));
  const W = TILE * COLS, out = new Uint8Array(W * TILE * ROWS * 4), R = new Float32Array(S * S), G = new Float32Array(S * S), B = new Float32Array(S * S), A = new Float32Array(S * S);
  const blend = (i, a, r, g, b) => { R[i] += (r - R[i]) * a; G[i] += (g - G[i]) * a; B[i] += (b - B[i]) * a; A[i] = Math.max(A[i], a); };
  // Liść od nasady (x, y) w kierunku a. Pierwszy przebieg kładzie cień na liściach pod spodem, drugi samą blaszkę.
  const leaf = (src, x, y, a, len, flat, tone, hue, tilt) => {
    const { img, x0, y0, x1, y1, fx, fy, ax, ay } = src, { L, H, A: M, h } = img, c = Math.cos(a) / len, s = Math.sin(a) / len, mir = rnd() < 0.5 ? -1 : 1, reach = len * 1.15;
    const read = (F, u, v) => { const i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, k = j * h + i; return (F[k] * (1 - p) + F[k + 1] * p) * (1 - q) + (F[k + h] * (1 - p) + F[k + h + 1] * p) * q; };
    for (const off of [7, 0]) {
      const X = x + off * 0.6, Y = y - off, i0 = Math.max(6, Math.floor(X - reach)), i1 = Math.min(S - 7, Math.ceil(X + reach)), j0 = Math.max(6, Math.floor(Y - reach)), j1 = Math.min(S - 7, Math.ceil(Y + reach));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = i - X, dy = j - Y, t = dx * c + dy * s; if (t < -0.12 || t > 1.05) continue; const w = ((dy * c - dx * s) / flat) * mir; if (w < -0.66 || w > 0.66) continue;
        const u = fx + ax * t - ay * w, v = fy + ay * t + ax * w; if (u < x0 || v < y0 || u >= x1 || v >= y1) continue; const m = read(M, u, v); if (m < 0.02) continue; const k = j * S + i;
        if (off) { R[k] *= 1 - 0.34 * m; continue; }
        const half = Math.tanh(w * 14) * mir, l = Math.min(1.75, Math.max(0.5, 1 + (read(L, u, v) / src.l - 1) * 1.35));
        blend(k, m, tone * l * (1 + 0.08 * half), Math.min(0.80, Math.max(0.04, hue + 0.45 * (read(H, u, v) - src.u))), Math.min(1, Math.max(0, tilt + 0.14 * half)));
      }
    }
  };
  const twig = (p, w0, w1) => { // zwężająca się gałązka po łamanej
    for (let k = 1; k < p.length; k++) { const [ax, ay] = p[k - 1], [bx, by] = p[k], n = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let q = 0; q <= n; q++) {
      const t = q / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, r = w0 + (w1 - w0) * ((k - 1 + t) / (p.length - 1));
      for (let j = Math.max(6, Math.floor(y - r - 1)); j <= Math.min(S - 7, y + r + 1); j++) for (let i = Math.max(6, Math.floor(x - r - 1)); i <= Math.min(S - 7, x + r + 1); i++) { const m = Math.min(1, Math.max(0, r + 0.5 - Math.hypot(i - x, j - y))); if (m > 0) blend(j * S + i, m, 0.30, 0.62, 0.5); }
    } }
  };
  const line = (x, y, a, len, turn) => { const p = [[x, y]]; for (let k = 0; k < 10; k++) { a += turn / 10 + rr(-0.05, 0.05); x += (Math.cos(a) * len) / 10; y += (Math.sin(a) * len) / 10; p.push([x, y]); } return p; };
  const at = (p, t) => { const q = Math.min(9.999, t * 10), k = Math.floor(q), f = q - k, [a, b] = [p[k], p[k + 1]]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; };

  for (let tile = 0; tile < COLS * ROWS; tile++) {
    const K = KINDS[tile >> 1], src = sets[K.set], pick = () => src[Math.floor(rnd() * src.length)]; seed = 5003 + tile * 911;
    R.fill(0.5); G.fill(0.45); B.fill(0.5); A.fill(0);
    const put = (x, y, a) => {
      const tone = rr(0.40, 0.78), hue = rr(0.16, 0.70), tilt = rr(0.14, 0.86), len = K.len * S * rr(0.80, 1.12);
      if (K.pairs) { const c = line(x, y, a, len, rr(-0.35, 0.35)); twig(c, 2.4, 1.4); for (let k = 1; k <= K.pairs; k++) for (const q of [-1, 1]) { const [u, v, d] = at(c, 0.16 + (0.80 * k) / K.pairs); leaf(pick(), u, v, d + q * rr(0.80, 1.15), K.leaf * S * rr(0.85, 1.1), K.flat, tone * rr(0.9, 1.1), hue, tilt + q * 0.1); } const [u, v, d] = at(c, 1); leaf(pick(), u, v, d, K.leaf * S, K.flat, tone, hue, tilt); }
      else if (K.palm) { const c = line(x, y, a, len, rr(-0.3, 0.3)), [u, v, d] = at(c, 1); twig(c, 2.8, 2.2); for (const q of [-1.95, 1.95, -1.25, 1.25, -0.62, 0.62, 0]) leaf(pick(), u, v, d + q * rr(0.8, 0.95), K.leaf * S * (1 - 0.17 * Math.abs(q)), K.flat, tone * rr(0.9, 1.1), hue, tilt + 0.08 * q); }
      else leaf(pick(), x, y, a, len, K.flat * rr(0.72, 1), tone, hue, tilt);
    };
    const stem = line(S / 2, 8, Math.PI / 2, S * rr(0.60, 0.68), rr(-0.4, 0.4)), side = [];
    for (let k = 0; k < K.side[0]; k++) { const q = (k + tile) % 2 ? 1 : -1, [x, y, d] = at(stem, 0.20 + 0.24 * k + rr(0, 0.08)); side.push(line(x, y, d + q * rr(0.65, 0.95), S * rr(0.27, 0.36), -q * rr(0.2, 0.6))); }
    for (const p of side) twig(p, 3.6, 1.6); twig(stem, 6.5, 2.2);
    for (const [p, count, from] of [...side.map((p) => [p, K.side[1], 0.35]), [stem, K.n, 0.16]]) {
      for (let k = 0; k < count; k++) { const t = from + ((0.94 - from) * (k + rr(-0.2, 0.2))) / count, [x, y, d] = at(p, Math.max(0.05, t)), q = k % 2 ? 1 : -1; put(x, y, d + q * rr(0.75, 1.30) * (1.08 - 0.45 * t)); }
      const [x, y, d] = at(p, 1); put(x, y, d + rr(-0.25, 0.25));
    }
    let m = 0, v = 0, c = 0; for (let i = 0; i < R.length; i++) if (A[i] > 0.5) { m += R[i]; v += R[i] * R[i]; c++; } m /= c; const k = SPREAD / Math.sqrt(Math.max(1e-6, v / c - m * m)), ox = (tile % COLS) * TILE, oy = Math.floor(tile / COLS) * TILE;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      let r = 0, g = 0, b = 0, a = 0; for (const q of [0, 1, S, S + 1]) { const i = 2 * y * S + 2 * x + q; r += R[i]; g += G[i]; b += B[i]; a += A[i]; }
      const o = 4 * ((oy + y) * W + ox + x); out[o] = 255 * Math.min(1, Math.max(0.03, (r / 4 - m) * k + MEAN)); out[o + 1] = 63.75 * g; out[o + 2] = 63.75 * b; out[o + 3] = 63.75 * a;
    }
  }
  return out;
}

// Mipmapy z zachowaniem pokrycia w każdym polu, inaczej liście giną z odległością (ta sama zasada co w flowers-atlas.js).
export function mipmapy(px, w = TILE * COLS, h = TILE * ROWS) {
  const mips = [px], hist = new Uint32Array(256), count = (p, cw, x0, y0, t) => { hist.fill(0); for (let y = y0; y < y0 + t; y++) for (let i = 4 * (y * cw + x0) + 3, e = i + 4 * t; i < e; i += 4) hist[p[i]]++; };
  const goal = Array.from({ length: COLS * ROWS }, (_, k) => { count(px, w, (k % COLS) * TILE, Math.floor(k / COLS) * TILE, TILE); let s = 0; for (let v = 128; v < 256; v++) s += hist[v]; return s / (TILE * TILE); });
  while (w > 1 || h > 1) {
    const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), q = new Uint8Array(nw * nh * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? 4 * w : 0;
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { const o = 4 * (y * nw + x), i = 4 * ((h > 1 ? 2 * y : 0) * w + (w > 1 ? 2 * x : 0)); for (let c = 0; c < 4; c++) q[o + c] = (px[i + c] + px[i + dx + c] + px[i + dy + c] + px[i + dx + dy + c] + 2) >> 2; }
    px = q; w = nw; h = nh; const out = q.slice(), t = Math.floor(h / ROWS);
    if (t >= 4) for (let k = 0; k < COLS * ROWS; k++) {
      const x0 = (k % COLS) * t, y0 = Math.floor(k / COLS) * t; count(q, w, x0, y0, t); let v = 255, s = hist[255]; while (v > 24 && s < goal[k] * t * t) s += hist[--v];
      const up = Math.max(0.6, 128 / v); for (let y = y0; y < y0 + t; y++) for (let i = 4 * (y * w + x0) + 3, e = i + 4 * t; i < e; i += 4) out[i] = Math.min(255, q[i] * up);
    }
    mips.push(out);
  }
  return mips;
}
