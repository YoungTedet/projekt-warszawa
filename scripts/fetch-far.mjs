// Pobiera z Overpass dane dalekiego tła (uproszczone miasto za granicą mapy) do data/raw/far/.
// Zapytania idą pojedynczo, kafel po kaflu, z przerwami. Gotowe kafle zostają na dysku, więc przerwane
// pobieranie można wznowić; `node scripts/fetch-far.mjs --nowe` pobiera wszystko od nowa.
import { writeFile, mkdir, stat } from 'node:fs/promises';
import { AREA } from '../config/area.js';
import { FAR } from '../config/far.js';
import { createProjection } from '../src/geo/projection.js';

const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const PAUSE = 2500, MAX_AGE = 60 * 864e5;
const dir = new URL('../data/raw/far/', import.meta.url), fresh = process.argv.includes('--nowe');
const proj = createProjection(AREA.origin), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const bbox = (x0, z0, x1, z1) => { const a = proj.toGeo(x0, z1), b = proj.toGeo(x1, z0); return [a.lat, a.lon, b.lat, b.lon].map((v) => v.toFixed(6)).join(','); };

const BUILDINGS = 'wr["building"]["building"!~"^(garage|garages|shed|kiosk|roof|container|no|construction|demolished|proposed)$"]; wr["building:part"]["building:part"!="no"];';
const LAND = `way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|pedestrian)(_link)?$"];
  way["railway"~"^(rail|light_rail|tram)$"]["service"!~"yard|spur|siding"]; way["bridge"]["railway"]; wr["man_made"="bridge"];
  wr["leisure"~"^(park|garden|pitch|golf_course|nature_reserve|stadium)$"];
  wr["landuse"~"^(grass|forest|meadow|recreation_ground|village_green|cemetery|allotments|orchard|residential|industrial|commercial|retail|railway|construction)$"];
  wr["natural"~"^(water|wood|scrub|grassland|heath|sand|beach|wetland)$"]; wr["waterway"="riverbank"];`;
const TREES = 'node["natural"="tree"]; way["natural"="tree_row"];';

async function ask(query) {
  for (let attempt = 0; attempt < 9; attempt++) {
    const url = SERVERS[attempt % SERVERS.length];
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'User-Agent': 'osm-city-sim/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(200_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (/error/i.test(json.remark ?? '')) throw new Error(json.remark.slice(0, 120));
      return json.elements;
    } catch (e) {
      console.warn(`  ${new URL(url).host}: ${e.message}`);
      await wait(4000 + 4000 * attempt);
    }
  }
  console.error('Żaden serwer Overpass nie odpowiedział. Uruchom skrypt ponownie za kilka minut: pobrane kafle zostają.');
  process.exit(1);
}

const R = FAR.radius + 200, T = FAR.fetchTile, jobs = [];
for (const [name, body, step] of [['budynki', BUILDINGS, T], ['teren', LAND, T * 2.6], ['drzewa', TREES, T * 2.6]]) {
  for (let x = -R; x < R; x += step) for (let z = -R; z < R; z += step) {
    const x1 = Math.min(R, x + step), z1 = Math.min(R, z + step);
    if (Math.hypot(Math.max(x, -x1, 0), Math.max(z, -z1, 0)) > R) continue; // narożniki poza zasięgiem
    jobs.push([`${name}_${Math.round(x)}_${Math.round(z)}.json`, `[out:json][timeout:180][maxsize:536870912][bbox:${bbox(x, z, x1, z1)}];(${body});out ${name === 'drzewa' ? 'skel ' : ''}geom qt;`]);
  }
}
await mkdir(dir, { recursive: true });
let bytes = 0;
for (const [i, [file, query]] of jobs.entries()) {
  const url = new URL(file, dir), old = await stat(url).catch(() => null);
  if (old && !fresh && Date.now() - old.mtimeMs < MAX_AGE) { bytes += old.size; continue; }
  const text = JSON.stringify(await ask(query));
  await writeFile(url, text); bytes += text.length;
  console.log(`${i + 1}/${jobs.length} ${file}: ${(text.length / 1e6).toFixed(1)} MB`);
  await wait(PAUSE);
}
console.log(`data/raw/far: ${jobs.length} plików, ${(bytes / 1e6).toFixed(0)} MB`);
