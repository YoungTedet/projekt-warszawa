// Tekstury 2048 px i mapy wypukłości 1024 px dla setki zestawów (opcja „Postacie z bliska: ultra”), z pełnych modeli GLB tych samych pięciu postaci.
// Użycie: node scripts/setka-ultra.mjs <folder z 01.glb … 21.glb> <ktx2-encoder/dist/node/index.js> [która część] [z ilu]
// Lista: numer warstwy z setka.dat → [plik GLB, numer obrazu koloru, numer obrazu wypukłości]. Dobrana przez porównanie obrazów (średnia różnica poniżej 1/255); układ UV jest ten sam.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
import { ULTRA } from '../src/people/setka-ultra.js';
const [IN, KODER, CZ = 0, ILE = 1] = process.argv.slice(2), OUT = new URL('../public/postacie/', import.meta.url).pathname, { encodeToKTX2 } = await import(pathToFileURL(path.resolve(KODER))), glb = {}; let sum = 0;
const obraz = (f, i) => { const g = (glb[f] ??= (() => { const d = fs.readFileSync(`${IN}/${f}.glb`), n = d.readUInt32LE(12); return { d, j: JSON.parse(d.subarray(20, 20 + n)), o: 28 + n }; })()), v = g.j.bufferViews[g.j.images[i].bufferView], o = g.o + (v.byteOffset ?? 0); return g.d.subarray(o, o + v.byteLength); };
for (const [k, [, f, c, n]] of ULTRA.entries()) { if (k % +ILE !== +CZ) continue; for (const [nazwa, i, px, rzezba] of [[`u${k}`, c, 2048, false], [`u${k}-n`, n, 1024, true]]) {
  const b = obraz(f, i), raw = new Uint8Array(execFileSync('ffmpeg', ['-loglevel', 'error', '-i', 'pipe:0', '-vf', `scale=${px}:${px}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'], { input: b, maxBuffer: 1 << 27 }));
  const o = await encodeToKTX2(new Uint8Array(b), { isUASTC: false, qualityLevel: rzezba ? 200 : 170, compressionLevel: 1, generateMipmap: true, isKTX2File: true, isYFlip: false, isNormalMap: rzezba, isPerceptual: !rzezba, isSetKTX2SRGBTransferFunc: !rzezba, imageDecoder: async () => ({ data: raw, width: px, height: px }) }); fs.writeFileSync(`${OUT}${nazwa}.ktx2`, o); sum += o.length; } }
console.log('MB', (sum / 1e6).toFixed(2));
