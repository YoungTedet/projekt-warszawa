// Rozpakowuje atlas liści poza głównym wątkiem: cztery szare obrazy jeden pod drugim (jasność, odcień, pochylenie, przezroczystość) → RGBA.
// Mipmapy liczone ręcznie: w każdym polu zostaje to samo pokrycie, inaczej korony przerzedzają się z odległością (tak samo w flowers-atlas.js).
onmessage = async ({ data: { url, cols, n } }) => {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const W = cols * n, bitmap = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), g = new OffscreenCanvas(W, 4 * n).getContext('2d', { willReadFrequently: true });
    if (bitmap.width !== W || bitmap.height !== 4 * n) throw new Error('zły rozmiar atlasu liści');
    g.drawImage(bitmap, 0, 0); bitmap.close(); const src = g.getImageData(0, 0, W, 4 * n).data, N = W * n, hist = new Uint32Array(256); let px = new Uint8Array(N * 4), w = W, h = n;
    for (let i = 0; i < N; i++) for (let c = 0; c < 4; c++) px[i * 4 + c] = src[(i + c * N) * 4];
    const count = (p, cw, x0, tw) => { hist.fill(0); for (let y = 0; y < tw; y++) for (let i = 4 * (y * cw + x0) + 3, e = i + 4 * tw; i < e; i += 4) hist[p[i]]++; };
    const mips = [px], goal = Array.from({ length: cols }, (_, k) => { count(px, W, k * n, n); let s = 0; for (let v = 128; v < 256; v++) s += hist[v]; return s / (n * n); });
    while (w > 1 || h > 1) {
      const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), q = new Uint8Array(nw * nh * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? 4 * w : 0;
      for (let y = 0; y < nh; y++) for (let x = 0, o = 4 * y * nw, i = 4 * (h > 1 ? 2 * y * w : 0); x < nw; x++, o += 4, i += 2 * dx) for (let c = 0; c < 4; c++) q[o + c] = (px[i + c] + px[i + dx + c] + px[i + dy + c] + px[i + dx + dy + c] + 2) >> 2;
      px = q; w = nw; h = nh; const out = q.slice();
      if (h >= 4) for (let k = 0; k < cols; k++) {
        count(q, w, k * h, h); let v = 255, s = hist[255]; while (v > 24 && s < goal[k] * h * h) s += hist[--v];
        const up = Math.max(0.6, 128 / v); for (let y = 0; y < h; y++) for (let i = 4 * (y * w + k * h) + 3, e = i + 4 * h; i < e; i += 4) out[i] = Math.min(255, q[i] * up);
      }
      mips.push(out);
    }
    postMessage({ mips, w: W, h: n }, mips.map((m) => m.buffer));
  } catch (e) { postMessage({ error: String(e.message ?? e) }); }
};
