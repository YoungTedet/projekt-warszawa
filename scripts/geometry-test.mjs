// Szuka powierzchni, które mogłyby migotać (pokrywające się ściany i dachy różnych brył), oraz brył bez podparcia.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { findOverlaps } from '../src/data/overlaps.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))));
const { walls, roofs, floating } = findOverlaps(Object.values(city.tiles).flatMap((t) => t.buildings));
console.log(`nakładające się ściany: ${walls.length}`, walls.slice(0, 12).map((w) => w.s));
console.log(`nakładające się dachy: ${roofs.length}`, roofs.slice(0, 8).map((r) => r.s));
console.log(`bryły bez podparcia: ${floating.length}`, floating.slice(0, 8));
process.exit(walls.length + roofs.length + floating.length ? 1 : 0);
