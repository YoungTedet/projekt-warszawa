// Rejestr landmarków. Ręczny model = jeden plik + jeden wpis w MODELS; zastępuje wskazane grupy z OSM.
import palacKultury from './palac-kultury.js';
import muzeumSztuki from './muzeum-sztuki.js';
import { rotunda, cepelia, EAST } from './marszalkowska.js';
import zlota44 from './zlota-44.js';
import intercontinental from './intercontinental.js';
import zloteTarasy from './zlote-tarasy.js';
import dworzecCentralny from './dworzec-centralny.js';
import { WEST } from './skorki.js';

import { hasZagroda, LAMPS, toWorld, toLocal } from '../skate/zagroda.js';
import { CANDELABRA } from './muzeum-sztuki.js';

export const MODELS = [palacKultury, muzeumSztuki, rotunda, cepelia, zlota44, intercontinental, zloteTarasy, dworzecCentralny];

// Budynki, których bryła z OSM jest dobra i wymaga tylko materiału. s: 0 szkło, 1 tynk, 2 kamień, 3 handel, −1 gładka.
export const RESTYLE = {
  ...EAST, // Marszałkowska: marszalkowska.js
  ...WEST, // wieże na zachód od Pałacu: skorki.js
};

// Podmienia w danych miasta bryły z OSM na modele. Wywoływane raz, przed kolizjami i siatkami.
export function applyLandmarks(city) {
  const T = city.tileSize, byGroup = new Map();
  for (const t of Object.values(city.tiles)) for (const b of t.buildings) {
    if (!byGroup.has(b.g)) byGroup.set(b.g, []);
    byGroup.get(b.g).push(b);
    const r = RESTYLE[b.g];
    if (r) Object.assign(b, typeof r === 'function' ? r(b) : r);
  }
  for (const m of MODELS) {
    const old = m.osm.flatMap((g) => byGroup.get(g) ?? []);
    if (!old.length) continue; // landmark poza pobranym obszarem
    const solids = m.build(old), gone = new Set(m.osm);
    for (const t of Object.values(city.tiles)) t.buildings = t.buildings.filter((b) => !gone.has(b.g));
    const [x, z] = solids[0].r[0], key = `${Math.floor(x / 100 / T)},${Math.floor(z / 100 / T)}`;
    (city.tiles[key] ||= { buildings: [], roads: [], paths: [], areas: [], rails: [], zebra: [], marks: [], trees: [], squares: [], lamps: [], cars: [], props: [], parkLamps: [], fences: [], slabs: [] }).buildings.push(...solids);
  }
  dress(city);
  return city;
}

// Drobiazgi wokół ręcznych modeli: bez latarni z OSM tam, gdzie stoją kandelabry; latarnie i czysty plac w Zagrodzie.
function dress(city) {
  const T = city.tileSize, zag = hasZagroda(city.bounds);
  const inside = (x, z) => { const [u, v] = toLocal(x, z); return zag && Math.abs(u) < 40 && v > -10.5 && v < 8.8; };
  const keep = (list, bad) => { const out = []; for (let i = 0; i < (list?.length ?? 0); i += 3) if (!bad(list[i] / 100, list[i + 1] / 100)) out.push(list[i], list[i + 1], list[i + 2]); return out; };
  for (const t of Object.values(city.tiles)) t.parkLamps = keep(t.parkLamps, (x, z) => inside(x, z) || CANDELABRA.some(([a, b]) => Math.hypot(a - x, b - z) < 3));
  // Parking na południu placu Defilad jest dziś prawie pusty (zdjęcie z tarasu PKiN, lipiec 2025): zostaje co siódme auto.
  let n = 0;
  for (const t of Object.values(city.tiles)) t.cars = keep(t.cars, (x, z) => x > 195 && x < 300 && z > 5 && z < 135 && x * 0.342 + z * 0.94 < 200 && n++ % 7 !== 0);
  // Murek z OSM biegnie dokładnie tam, gdzie stoi drewniany płot skateparku.
  if (zag) for (const t of Object.values(city.tiles)) t.fences = (t.fences ?? []).filter((f) => { for (let i = 0; i < f.p.length; i += 2) { const [u, v] = toLocal(f.p[i] / 100, f.p[i + 1] / 100); if (Math.abs(u) > 42 || v < 7 || v > 10) return true; } return false; });
  if (zag) for (const [u, v] of LAMPS) { const [x, z] = toWorld(u, v); city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`]?.parkLamps.push(Math.round(x * 100), Math.round(z * 100), 0); }
}
