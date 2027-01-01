// Surowe OSM → public/data/city.json (jedyny plik danych czytany przez aplikację).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { AREA as CENTRUM } from '../config/area.js';
import { ZAMEK } from '../config/zamek.js';
import { createProjection, bboxToLocal } from '../src/geo/projection.js';
import { normalize } from '../src/data/normalize.js';
import { prawdziweDachy } from '../src/data/dachy.js';
import { G as RASTER } from '../src/data/kerbs.js';
import { scal } from '../src/data/scal.js';

// `node scripts/build-data.mjs zamek` buduje okolice Zamku (public/data/zamek.json), bez argumentu centrum.
const zamek = process.argv[2] === 'zamek', AREA = zamek ? ZAMEK : CENTRUM, NAZWA = zamek ? 'zamek' : 'city', SUROWE = zamek ? 'zamek-' : '';
const root = new URL('../', import.meta.url);
const { elements } = JSON.parse(await readFile(new URL(`data/raw/${SUROWE}osm.json`, root)));
const { elements: pois } = JSON.parse(await readFile(new URL(`data/raw/${SUROWE}shops.json`, root)));
const projection = createProjection(AREA.origin);
const skan = zamek ? undefined : JSON.parse(await readFile(new URL('scripts/budynki/wysokosci-gugik.json', root))); // wysokości ze skanu GUGiK
const pelne = bboxToLocal(AREA.bbox, projection);
if (AREA.rdzen) { const r = bboxToLocal(AREA.rdzen, projection); for (const k in r) pelne[k] = r[k] + Math.round((pelne[k] - r[k]) / RASTER) * RASTER; } // ta sama siatka krawężników co dawniej, więc w głębi mapy nie drgną
let { city, report } = normalize(elements, { skan, area: AREA, projection, box: pelne, pois });
if (AREA.rdzen) { // dawna część mapy powstaje z samych dawnych danych (osm-rdzen.json) i zostaje co do centymetra
  const surowe = async (n) => JSON.parse(await readFile(new URL(`data/raw/${n}-rdzen.json`, root))).elements, box = bboxToLocal(AREA.rdzen, projection);
  const dawne = normalize(await surowe('osm'), { skan, area: { ...AREA, bbox: AREA.rdzen }, projection, box, pois: await surowe('shops') }), { city: razem, raport } = scal(dawne.city, city, box);
  city = razem; console.log('dawna część i nowy pas [zostaje, doszło]:', JSON.stringify(raport));
}
const dachy = zamek ? [] : prawdziweDachy(city, JSON.parse(await readFile(new URL('scripts/budynki/dachy-gugik.json', root)))); // kształty dachów z LoD2 GUGiK, zawsze jako ostatni krok
city.attribution = '© OpenStreetMap contributors (ODbL)';
await mkdir(new URL('public/data/', root), { recursive: true });
const text = JSON.stringify(city);
await writeFile(new URL(`public/data/${NAZWA}.json`, root), text);
console.log(`public/data/${NAZWA}.json: ${(text.length / 1e6).toFixed(2)} MB (gzip ${(gzipSync(text).length / 1e6).toFixed(2)} MB)`);
console.log(`z OSM: wyposażenie ${report.real}, latarnie parkowe ${report.parkLamps}, płoty ${report.fences}, perony ${report.slabs}, sygnalizatory ${report.signals}, stoliki ${report.cafes}`);
console.log(`bryły ${report.solids}, kafle ${report.tiles}, drzewa ${report.trees}, pasy przejść ${report.bars}, wiaty ${report.canopies}, latarnie ${report.lamps}, auta ${report.cars}, ławki i murki ${report.props}, miejscówka ${report.spot ? `${Math.round(report.spot.x)}, ${Math.round(report.spot.z)}` : 'BRAK'}`);
if (!zamek) console.log(`prawdziwe dachy: ${dachy.length}`);
console.log('poziom ulicy:', report.street);
console.log('lokale:', report.shops);
console.log('elewacje:', JSON.stringify(report.facades));
console.log('źródło wysokości:', report.sources, '| zmienione według skanu:', report.skan.length, '| obrysy zastąpione częściami:', report.droppedOutlines, '| ukryte duplikaty:', report.contained, '| rozsunięte powierzchnie:', report.separated);
if (report.partial.length) console.log('częściowo pokryte obrysy:', report.partial.slice(0, 8).join(', '));
if (report.propped.length) console.log(`podparte bryły (${report.propped.length}):`, report.propped.slice(0, 10).join(', '));
