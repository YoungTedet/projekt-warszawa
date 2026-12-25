import { SETS, rysujPedy, mipmapy } from './pedy-rysuj.js';
// Czyta zdjęcia liści i składa z nich atlas pędów poza głównym wątkiem.
const N = 1024;
async function pixels(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status}: ${url}`);
  const bitmap = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }); if (bitmap.width !== N || bitmap.height !== N) throw new Error(`zły rozmiar: ${url}`);
  const g = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true }); g.drawImage(bitmap, 0, 0); bitmap.close(); return g.getImageData(0, 0, N, N).data;
}
onmessage = async ({ data: { base } }) => {
  try {
    const photos = {}; await Promise.all(SETS.map(async (k) => { const [color, shape] = await Promise.all([pixels(`${base}${k}-barwa.jpg`), pixels(`${base}${k}-ksztalt.jpg`)]); photos[k] = { color, shape }; }));
    const mips = mipmapy(rysujPedy(photos, N)); postMessage({ mips }, mips.map((m) => m.buffer));
  } catch (e) { postMessage({ error: String(e.message ?? e) }); }
};
