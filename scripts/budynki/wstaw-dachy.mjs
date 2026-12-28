// Wstawia prawdziwe dachy do gotowego public/data/city.json, gdy nie ma pod ręką surowych danych OSM. To samo robi ostatni krok `npm run data:build`.
import { readFileSync, writeFileSync } from 'node:fs';
import { prawdziweDachy } from '../../src/data/dachy.js';
const plik = new URL('../../public/data/city.json', import.meta.url), D = JSON.parse(readFileSync(new URL('dachy-gugik.json', import.meta.url))), city = JSON.parse(readFileSync(plik));
for (const t of Object.values(city.tiles)) if (t.buildings.some((b) => b.da)) { console.log('city.json ma już prawdziwe dachy; przywróć wersję bez nich (git checkout) albo zbuduj dane od nowa'); process.exit(1); }
const ile = prawdziweDachy(city, D), text = JSON.stringify(city); writeFileSync(plik, text); console.log(`dachy wstawione: ${ile.length} z ${Object.keys(D.dachy).length}, city.json ${(text.length / 1e6).toFixed(2)} MB`);
