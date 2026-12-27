// Upraszcza części złożonej postaci (pliki .bin z scripts/miasto/s01/pakuj.py) do podanej liczby trójkątów: node scripts/miasto/lzej.mjs <folder> <poziom>
import fs from 'node:fs'; import { MeshoptSimplifier as M } from 'three/addons/libs/meshopt_simplifier.module.js';
await M.ready; const [, , D, P] = process.argv, spis = JSON.parse(fs.readFileSync(`${D}/spis.json`));
for (const q of spis) {
  const b = fs.readFileSync(`${D}/${q.plik}.bin`), n = q.v, f = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + n * 32)), idx = new Uint32Array(b.buffer.slice(b.byteOffset + n * 32, b.byteOffset + n * 32 + q.t * 12)), pos = new Float32Array(n * 3), a = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = f[i * 8 + k]; a[i * 5 + k] = f[i * 8 + 3 + k]; } a[i * 5 + 3] = f[i * 8 + 6]; a[i * 5 + 4] = f[i * 8 + 7]; }
  const cel = q.cel[P] * 3; let o = idx, blad = 0; if (idx.length > cel) [o, blad] = M.simplifyWithAttributes(idx, pos, 3, a, 5, q.wagi, null, cel, 0.05, ['ErrorAbsolute', 'Permissive', 'Prune']);
  fs.writeFileSync(`${D}/${q.plik}.${P}.idx`, Buffer.from(o.buffer, o.byteOffset, o.byteLength)); console.log(q.plik, idx.length / 3, '→', o.length / 3, 'błąd mm', (blad * 1000).toFixed(2));
}
