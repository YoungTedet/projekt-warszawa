// Wypisuje do src/data/rowerowe-osm.js to, czego o drogach rowerowych nie ma w city.json: kierunek i malowane przejścia dla pieszych.
// node scripts/rowerowe-dane.mjs [data/raw/osm.json]
import { readFile, writeFile } from 'node:fs/promises';
import { AREA } from '../config/area.js';
import { createProjection } from '../src/geo/projection.js';

const read = async (p) => JSON.parse(await readFile(p)), osm = await read(process.argv[2] ?? new URL('../data/raw/osm.json', import.meta.url)), city = await read(new URL('../public/data/city.json', import.meta.url));
const { toLocal } = createProjection(AREA.origin), nodes = new Map(osm.elements.filter((e) => e.type === 'node').sort((a, b) => !!a.tags - !!b.tags).map((n) => [n.id, n])), at = (id) => { const n = nodes.get(id); return n && toLocal(n.lat, n.lon).map((v) => Math.round(v * 100)); };
const ways = osm.elements.filter((e) => e.type === 'way' && e.tags?.highway === 'cycleway'), steps = new Set(); // odcinki dróg jednokierunkowych zgodnie z kierunkiem jazdy
for (const w of ways) if (/^(yes|-1)$/.test(w.tags.oneway ?? '')) { const p = w.nodes.map(at).filter(Boolean); if (w.tags.oneway === '-1') p.reverse(); for (let i = 1; i < p.length; i++) steps.add(`${p[i - 1]},${p[i]}`); }
const one = [];
for (const t of Object.values(city.tiles)) for (const { k, p } of t.paths) if (k === 'c') for (let i = 2; i < p.length; i += 2) {
  const ahead = steps.has(p.slice(i - 2, i + 2).join()), back = steps.has([p[i], p[i + 1], p[i - 2], p[i - 1]].join()); if (ahead || back) { one.push([p[0], p[1], p.at(-2), p.at(-1), ahead ? 1 : -1]); break; }
}
const along = new Set(ways.filter((w) => w.tags.cycleway !== 'crossing').flatMap((w) => w.nodes)), walk = [];
for (const n of nodes.values()) if (n.tags?.highway === 'crossing' && along.has(n.id)) { const k = n.tags['crossing:markings'] ?? n.tags.crossing; walk.push([...at(n.id), /^(no|unmarked)$/.test(k) ? 0 : 1]); }
await writeFile(new URL('../src/data/rowerowe-osm.js', import.meta.url), `// Plik generowany: node scripts/rowerowe-dane.mjs. Źródło: OpenStreetMap (ODbL). Współrzędne w cm, układ centrum.
// JEDEN: drogi rowerowe jednokierunkowe [x, z początku, x, z końca, 1 zgodnie z linią albo −1]; PASY: węzły przejść przez drogę rowerową [x, z, 1 malowane albo 0 bez pasów].
export const JEDEN = ${JSON.stringify(one)};
export const PASY = ${JSON.stringify(walk)};
`);
console.log(`jednokierunkowe: ${one.length}, przejścia z OSM: ${walk.length}, w tym malowane ${walk.filter((p) => p[2]).length}`);
