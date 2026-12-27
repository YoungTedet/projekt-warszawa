// node scripts/modele/spoty-ktx2.mjs <atlas.rgba> <szerokość> <wysokość> <spoty|zamek> <ktx2-encoder/dist/node/index.js> → public/modele/<nazwa>.ktx2
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [, , src, w, h, name, coder] = process.argv, { encodeToKTX2 } = await import(pathToFileURL(coder)), data = new Uint8Array(readFileSync(src)), width = +w, height = +h;
if (data.length !== width * height * 4) throw new Error('zły rozmiar atlasu');
const out = await encodeToKTX2(data, { isUASTC: false, qualityLevel: 200, compressionLevel: 2, generateMipmap: true, isKTX2File: true, isYFlip: false, isPerceptual: true, isSetKTX2SRGBTransferFunc: true, imageDecoder: async () => ({ width, height, data }) });
writeFileSync(new URL(`../../public/modele/${name}.ktx2`, import.meta.url), out); console.log(`${name}.ktx2`, out.length);
