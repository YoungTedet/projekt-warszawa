// Rozpakowuje atlas liści poza głównym wątkiem: cztery szare obrazy jeden pod drugim (jasność, odcień, pochylenie, przezroczystość) → RGBA.
// Mipmapy liczone ręcznie: w każdym polu zostaje to samo pokrycie, inaczej korony przerzedzają się z odległością (tak samo w flowers-atlas.js).
onmessage = async ({ data: { url, cols, rows, n } }) => {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const W = cols * n, H = rows * n, bitmap = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), g = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }), k = bitmap.width / W;
    if (k < 1 || bitmap.height !== 4 * H * k) throw new Error('zły rozmiar atlasu liści');
    const N = W * H, hist = new Uint32Array(256); let px = new Uint8Array(N * 4), w = W, h = H;
    g.imageSmoothingQuality = 'high'; // kanały po kolei, żeby nie trzymać w pamięci czterech naraz
    for (let c = 0; c < 4; c++) { g.drawImage(bitmap, 0, c * H * k, W * k, H * k, 0, 0, W, H); const src = g.getImageData(0, 0, W, H).data; for (let i = 0; i < N; i++) px[i * 4 + c] = src[i * 4]; }
    bitmap.close();
    const count = (p, cw, x0, y0, tw) => { hist.fill(0); for (let y = y0; y < y0 + tw; y++) for (let i = 4 * (y * cw + x0) + 3, e = i + 4 * tw; i < e; i += 4) hist[p[i]]++; };
    const mips = [px], goal = Array.from({ length: cols * rows }, (_, q) => { count(px, W, (q % cols) * n, Math.floor(q / cols) * n, n); let s = 0; for (let v = 128; v < 256; v++) s += hist[v]; return s / (n * n); });
    while (w > 1 || h > 1) {
      const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), q = new Uint8Array(nw * nh * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? 4 * w : 0;
      for (let y = 0; y < nh; y++) for (let x = 0, o = 4 * y * nw, i = 4 * (h > 1 ? 2 * y * w : 0); x < nw; x++, o += 4, i += 2 * dx) for (let c = 0; c < 4; c++) q[o + c] = (px[i + c] + px[i + dx + c] + px[i + dy + c] + px[i + dx + dy + c] + 2) >> 2;
      px = q; w = nw; h = nh; const out = q.slice(), t = Math.floor(h / rows);
      if (t >= 4) for (let f = 0; f < cols * rows; f++) {
        const x0 = (f % cols) * t, y0 = Math.floor(f / cols) * t; count(q, w, x0, y0, t); let v = 255, s = hist[255]; while (v > 24 && s < goal[f] * t * t) s += hist[--v];
        const up = Math.max(0.6, 128 / v); for (let y = y0; y < y0 + t; y++) for (let i = 4 * (y * w + x0) + 3, e = i + 4 * t; i < e; i += 4) out[i] = Math.min(255, q[i] * up);
      }
      mips.push(out);
    }
    postMessage({ mips, w: W, h: H }, mips.map((m) => m.buffer));
  } catch (e) { postMessage({ error: String(e.message ?? e) }); }
};
