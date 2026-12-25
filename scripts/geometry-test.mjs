// Szuka powierzchni, które mogłyby migotać (pokrywające się ściany i dachy różnych brył), brył bez podparcia oraz przedmiotów stojących w złym miejscu.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { findOverlaps } from '../src/data/overlaps.js';
import { clashes, blocked } from '../src/data/placement.js';
import { strayPlants, PLANTS } from '../src/data/rabaty.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))));
const { walls, roofs, floating } = findOverlaps(Object.values(city.tiles).flatMap((t) => t.buildings));
console.log(`nakładające się ściany: ${walls.length}`, walls.slice(0, 12).map((w) => w.s));
console.log(`nakładające się dachy: ${roofs.length}`, roofs.slice(0, 8).map((r) => r.s));
console.log(`bryły bez podparcia: ${floating.length}`, floating.slice(0, 8));
const wrong = clashes(city); // przedmioty na jezdni, torze, w bryle, murku albo w innym przedmiocie
console.log(`przedmioty w złym miejscu: ${wrong.length}`, wrong.slice(0, 12).map((w) => `${w.what} × ${w.why} (${w.x}, ${w.z})`));
const lanes = blocked(city); // meble na środku alejki lub chodnika i ławki jedna za drugą; wyjątki to miejsca urządzone ręcznie (CELOWE w przejscia.js)
console.log(`meble w przejściu: ${lanes.zle.length}`, lanes.zle.slice(0, 12).map((w) => `${w.what}: ${w.why} (${w.x}, ${w.z})`), `| wyjątki: ${lanes.celowe.length}`);
const stray = strayPlants(city), plants = PLANTS.reduce((n, l) => n + l.length / 6, 0); // rośliny poza rabatą, za jej brzegiem albo w meblach
console.log(`rośliny w złym miejscu: ${stray.length} z ${plants}`, stray.slice(0, 12).map((w) => `${w.why} (${w.x}, ${w.z})`));
process.exit(walls.length + roofs.length + floating.length + wrong.length + lanes.zle.length + stray.length || plants < 1000 ? 1 : 0);
