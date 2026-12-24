// Surowe OSM → public/data/city.json (jedyny plik danych czytany przez aplikację).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { AREA } from '../config/area.js';
import { createProjection, bboxToLocal } from '../src/geo/projection.js';
import { normalize } from '../src/data/normalize.js';

const root = new URL('../', import.meta.url);
const { elements } = JSON.parse(await readFile(new URL('data/raw/osm.json', root)));
const { elements: pois } = JSON.parse(await readFile(new URL('data/raw/shops.json', root)));
const projection = createProjection(AREA.origin);
const { city, report } = normalize(elements, { area: AREA, projection, box: bboxToLocal(AREA.bbox, projection), pois });
city.attribution = '© OpenStreetMap contributors (ODbL)';
await mkdir(new URL('public/data/', root), { recursive: true });
const text = JSON.stringify(city);
await writeFile(new URL('public/data/city.json', root), text);
console.log(`public/data/city.json: ${(text.length / 1e6).toFixed(2)} MB (gzip ${(gzipSync(text).length / 1e6).toFixed(2)} MB)`);
console.log(`z OSM: wyposażenie ${report.real}, latarnie parkowe ${report.parkLamps}, płoty ${report.fences}, perony ${report.slabs}, sygnalizatory ${report.signals}, stoliki ${report.cafes}`);
console.log(`bryły ${report.solids}, kafle ${report.tiles}, drzewa ${report.trees}, pasy przejść ${report.bars}, wiaty ${report.canopies}, latarnie ${report.lamps}, auta ${report.cars}, ławki i murki ${report.props}, miejscówka ${report.spot ? `${Math.round(report.spot.x)}, ${Math.round(report.spot.z)}` : 'BRAK'}`);
console.log('poziom ulicy:', report.street);
console.log('lokale:', report.shops);
console.log('elewacje:', JSON.stringify(report.facades));
console.log('źródło wysokości:', report.sources, '| obrysy zastąpione częściami:', report.droppedOutlines, '| ukryte duplikaty:', report.contained, '| rozsunięte powierzchnie:', report.separated);
if (report.partial.length) console.log('częściowo pokryte obrysy:', report.partial.slice(0, 8).join(', '));
if (report.propped.length) console.log(`podparte bryły (${report.propped.length}):`, report.propped.slice(0, 10).join(', '));
