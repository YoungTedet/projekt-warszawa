// Gatunki drzew miejskich dla gry: scripts/drzewa/drzewa-miasto.json → src/data/drzewa-gatunki.js. Użycie: node scripts/drzewa/gatunki.mjs
// Źródło, warunki i daty danych: scripts/drzewa/drzewa-miasto.md.
import { readFileSync, writeFileSync } from 'node:fs';

// Rodzaj łaciński → gatunek modelu w src/world/trees.js. Robinia i orzech mają liść pierzasty jak jesion, wiąz koronę jak lipa, jarząb szwedzki i grusza są drobne.
const MODEL = { Tilia: 'lipa', Ulmus: 'lipa', Acer: 'klon', Platanus: 'platan', Fraxinus: 'jesion', Robinia: 'jesion', Juglans: 'jesion', Aesculus: 'kasztan', Quercus: 'dąb', Ginkgo: 'miłorząb', Picea: 'iglak', Sorbus: 'młode', Pyrus: 'młode', Populus: 'topola', Betula: 'topola' };
const EXACT = { 'Acer negundo': 'jesion' }; // klon jesionolistny ma liść złożony
const at = (p) => new URL(p, import.meta.url), d = JSON.parse(readFileSync(at('drzewa-miasto.json'))), by = {};
for (const [x, z, g] of d.drzewa) { const la = d.gatunki[g][1].trim(), k = EXACT[la] ?? MODEL[la.split(/\s+/)[0]]; if (!k) { console.warn('bez modelu:', d.gatunki[g].join(', ')); continue; } (by[k] ??= []).push(`${x.toFixed(1)},${z.toFixed(1)}`); }
const lines = Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `  '${k}': '${v.join(' ')}',`);
writeFileSync(at('../../src/data/drzewa-gatunki.js'), `// Plik generowany: node scripts/drzewa/gatunki.mjs. Gatunki drzew zmierzonych przez miasto w 2013 roku, położenia w metrach gry (x,z).
// Źródło: Miasto Stołeczne Warszawa, http://api.um.warszawa.pl, zbiór „Drzewa”, pozyskano 27.12.2026 (scripts/drzewa/drzewa-miasto.md).
export const MIEJSKIE = {\n${lines.join('\n')}\n};\n`);
console.log(Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length])));
