// Łączy świeże dane OSM z dawnymi: przedmioty, które gra już zna, zostają w dawnej wersji, dochodzą tylko nowe.
// node scripts/mapa/polacz.mjs <folder z osm.json i shops.json>   (zapisuje data/raw/osm.json i shops.json; dawne leżą w osm-rdzen.json i shops-rdzen.json)
import { readFileSync, writeFileSync } from 'node:fs';
const F = process.argv[2].replace(/\/?$/, '/'), R = new URL('../../data/raw/', import.meta.url), czytaj = (p) => JSON.parse(readFileSync(p)).elements, id = (e) => e.type + e.id;
for (const n of ['osm', 'shops']) {
  const a = czytaj(new URL(`${n}-rdzen.json`, R)), znane = new Map(); for (const e of a) znane.set(id(e), znane.get(id(e)) || !!e.tags);
  const nowe = czytaj(`${F}${n}.json`).filter((e) => !znane.has(id(e)) || e.tags && !znane.get(id(e))); // węzeł znany dotąd tylko jako punkt linii dostaje opis
  writeFileSync(new URL(`${n}.json`, R), JSON.stringify({ elements: [...a, ...nowe] })); console.log(`${n}: dawnych ${a.length}, nowych ${nowe.length}`);
}
