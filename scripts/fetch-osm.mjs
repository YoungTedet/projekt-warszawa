// Pobiera dane OSM przez Overpass API i zapisuje surowy plik. Uruchamiane ręcznie (npm run data).
import { writeFile, mkdir } from 'node:fs/promises';
import { AREA as CENTRUM } from '../config/area.js';
import { ZAMEK } from '../config/zamek.js';
// `zamek` jako argument pobiera okolice Zamku do osobnych plików, z murami obronnymi i pomnikami.
const zamek = process.argv.includes('zamek'), AREA = zamek ? ZAMEK : CENTRUM, SUROWE = zamek ? 'zamek-' : '';

const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const { south, west, north, east } = AREA.bbox;
const query = `[out:json][timeout:90][bbox:${south},${west},${north},${east}];
(
  wr["building"]; wr["building:part"];
  way["highway"]; relation["highway"]["type"="multipolygon"];
  way["railway"~"^(tram|rail|light_rail)$"];
  wr["leisure"~"^(park|garden|pitch|playground)$"];
  wr["landuse"~"^(grass|flowerbed|forest|recreation_ground|village_green)$"];
  wr["natural"~"^(water|wood|scrub|tree_row|shrubbery)$"];
  wr["amenity"~"^(fountain|parking)$"];
  wr["place"="square"];
  node["natural"="tree"]; node["highway"~"^(crossing|street_lamp|traffic_signals|bus_stop)$"];
  node["railway"="tram_stop"]; node["amenity"~"^(bench|waste_basket|bicycle_parking|bicycle_rental|parcel_locker|post_box)$"]; node["advertising"]; node["barrier"="bollard"]; node["shop"="kiosk"];
  way["railway"="platform"]; way["public_transport"="platform"]; way["barrier"~"^(fence|hedge|wall|retaining_wall)$"];${zamek ? '\n  wr["barrier"="city_wall"]; nwr["historic"]; nwr["tourism"="artwork"]; way["barrier"="handrail"];' : ''}
);
out body; >; out skel qt;`;
// Sklepy i lokale: potrzebne tylko miejsce i branża. Nazwy na szyldach są zmyślone (src/data/shops.js).
const shopQuery = `[out:json][timeout:60][bbox:${south},${west},${north},${east}];
(
  nwr["shop"];
  nwr["amenity"~"^(cafe|restaurant|fast_food|bar|pub|pharmacy|bank|ice_cream|post_office|bureau_de_change|dentist|clinic|cinema|theatre)$"];
);
out center tags;`;

async function fetchFrom(url, query) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'User-Agent': 'osm-city-sim/1.0', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ data: query }),
    signal: AbortSignal.timeout(100_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.remark?.includes('error')) throw new Error(json.remark);
  if (!json.elements?.length) throw new Error('pusta odpowiedź');
  return json;
}

async function download(query, file) {
  let data;
  for (let attempt = 0; attempt < 2 && !data; attempt++) {
    for (const url of SERVERS) {
      try {
        console.log(`Overpass: ${new URL(url).host}…`);
        data = await fetchFrom(url, query);
        break;
      } catch (e) {
        console.warn(`  nie udało się: ${e.message}`);
      }
    }
    if (!data && attempt === 0) await new Promise((r) => setTimeout(r, 8000));
  }
  if (!data) {
    console.error('Żaden serwer Overpass nie odpowiedział. Spróbuj ponownie za kilka minut.');
    process.exit(1);
  }
  const dir = new URL('../data/raw/', import.meta.url), text = JSON.stringify(data);
  await mkdir(dir, { recursive: true });
  await writeFile(new URL(SUROWE + file, dir), text);
  console.log(`Zapisano data/raw/${SUROWE}${file}: ${data.elements.length} elementów, ${(text.length / 1e6).toFixed(1)} MB`);
}
// `node scripts/fetch-osm.mjs shops` odświeża same lokale.
if (!process.argv.includes('shops')) await download(query, 'osm.json');
await download(shopQuery, 'shops.json');
