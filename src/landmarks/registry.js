// Rejestr landmarków. Ręczny model = jeden plik + jeden wpis w MODELS; zastępuje wskazane grupy z OSM.
import palacKultury from './palac-kultury.js';
import zlota44 from './zlota-44.js';
import intercontinental from './intercontinental.js';

export const MODELS = [palacKultury, zlota44, intercontinental];

// Budynki, których bryła z OSM jest dobra i wymaga tylko materiału. s: 0 szkło, 1 tynk, 2 kamień, 3 handel, −1 gładka.
export const RESTYLE = {
  w30621990: { s: 0, c: 0x9fc0cf }, // Rondo 1
  w30621656: { s: 0, c: 0x7e979b }, // Warsaw Financial Center
  w944207076: (b) => ({ c: 0xe9e9e4, rc: 0xd8d8d2, s: b.y0 >= 500 ? -1 : b.y1 - b.y0 === 500 && b.r[0].length > 8 ? 0 : -1 }), // Muzeum Sztuki Nowoczesnej
  w30611687: (b) => (b.rs === 'd' || b.c === 0x336699 ? { s: 0, c: 0x9db9c6, rc: 0x9db9c6 } : b.c === 0xffe1a6 ? { s: 3, c: 0xd8c39a } : {}), // Złote Tarasy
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
  return city;
}
