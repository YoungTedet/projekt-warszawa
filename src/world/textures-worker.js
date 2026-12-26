// Rozpakowuje jedną teksturę poza głównym wątkiem: szary obraz n × 4n (jasność, normalna x, normalna y, czwarty kanał) → RGBA.
onmessage = async ({ data: { url, layer, n } }) => {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const bitmap = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), g = new OffscreenCanvas(n, 4 * n).getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; g.drawImage(bitmap, 0, 0, n, 4 * n); bitmap.close(); const px = g.getImageData(0, 0, n, 4 * n).data, N = n * n, out = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) for (let c = 0; c < 4; c++) out[i * 4 + c] = px[(i + c * N) * 4];
    postMessage({ layer, out }, [out.buffer]);
  } catch (e) { postMessage({ layer, error: String(e.message ?? e) }); }
};
