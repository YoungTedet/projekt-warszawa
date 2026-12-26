// Zbiera scripts/auta/wymiary/*.json w src/data/auta.js, z którego korzystają ruch (Node) i rysowanie.   node scripts/auta/spis.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('./wymiary/', import.meta.url), ids = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
writeFileSync(new URL('../../src/data/auta.js', import.meta.url), `// Wymiary aut z gotowych modeli (metry, układ auta: przód +x). Plik generowany: scripts/auta/spis.mjs.\nexport const AUTA = {\n${ids.map((f) => `  ${f.slice(0, -5)}: ${readFileSync(new URL(f, dir), 'utf8').trim()},`).join('\n')}\n};\n`);
console.log(ids.length, 'aut');
