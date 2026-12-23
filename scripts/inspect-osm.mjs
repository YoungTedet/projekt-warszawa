// Krótkie podsumowanie surowych danych: kontrola bboxa, wysokości, landmarków.
import { readFile } from 'node:fs/promises';
import { AREA } from '../config/area.js';
import { createProjection, bboxToLocal } from '../src/geo/projection.js';
const { elements } = JSON.parse(await readFile(new URL('../data/raw/osm.json', import.meta.url)));
const proj = createProjection(AREA.origin), box = bboxToLocal(AREA.bbox, proj);
const nodes = new Map(elements.filter((e) => e.type === 'node').map((n) => [n.id, n]));
const ways = new Map(elements.filter((e) => e.type === 'way').map((n) => [n.id, n]));
const f = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(' ');
const tally = (list, fn) => { const o = {}; for (const e of list) { const k = fn(e); if (k !== undefined) o[k] = (o[k] || 0) + 1; } return f(o); };
const T = elements.filter((e) => e.tags);
console.log('box m', Object.values(box).map(Math.round).join(' '));
for (const s of AREA.boundaryStreets) {
  const pts = T.filter((e) => e.type === 'way' && e.tags.highway && e.tags.name === s).flatMap((w) => w.nodes.map((n) => nodes.get(n))).map((n) => proj.toLocal(n.lat, n.lon)).filter(([x, z]) => x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ);
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  console.log(s, pts.length, 'x', Math.round(Math.min(...xs)), Math.round(Math.max(...xs)), 'z', Math.round(Math.min(...zs)), Math.round(Math.max(...zs)));
}
const b = T.filter((e) => e.tags.building), p = T.filter((e) => e.tags['building:part']);
console.log('buildings', b.length, 'rel', b.filter((e) => e.type === 'relation').length, 'parts', p.length, 'rel', p.filter((e) => e.type === 'relation').length);
for (const [n, l] of [['b', b], ['p', p]]) console.log(n, 'height', l.filter((e) => e.tags.height).length, 'levels', l.filter((e) => e.tags['building:levels']).length, 'none', l.filter((e) => !e.tags.height && !e.tags['building:levels']).length, 'min', l.filter((e) => e.tags.min_height || e.tags['building:min_level']).length);
console.log('types', tally(b, (e) => e.tags.building));
console.log('parts', tally(p, (e) => e.tags['building:part']));
console.log('roof', tally([...b, ...p], (e) => e.tags['roof:shape']));
console.log('layer', tally([...b, ...p], (e) => (e.tags.layer || e.tags.location) && `${e.tags.layer}/${e.tags.location}`));
console.log('highway', tally(T, (e) => e.type !== 'node' ? e.tags.highway : undefined));
console.log('tunnel', tally(T, (e) => e.tags.highway && e.type !== 'node' && (e.tags.tunnel || (e.tags.layer && 'L' + e.tags.layer) || (e.tags.indoor && 'indoor'+e.tags.indoor)) || undefined));
console.log('rail', tally(T, (e) => e.tags.railway && `${e.tags.railway}/${e.tags.tunnel}/${e.tags.layer}`));
console.log('green', tally(T, (e) => e.type !== 'node' ? (e.tags.leisure || e.tags.landuse || e.tags.natural || e.tags.amenity) : e.tags.natural));
console.log('area hw', tally(T, (e) => e.tags.area === 'yes' ? e.tags.highway : undefined), '| roads w/ width', T.filter((e) => e.tags.highway && e.tags.width).length, 'lanes', T.filter((e) => e.tags.highway && e.tags.lanes).length);
const center = (e) => { const w = e.type === 'way' ? e : ways.get(e.members?.find((m) => m.type === 'way' && m.role !== 'inner')?.ref); if (!w) return '?'; const q = w.nodes.map((i) => nodes.get(i)).filter(Boolean); const a = q.reduce((s, n) => [s[0] + n.lat / q.length, s[1] + n.lon / q.length], [0, 0]); return proj.toLocal(...a).map(Math.round).join(','); };
console.log('--- najwyższe / landmarki');
const h = (e) => parseFloat(e.tags.height) || (parseFloat(e.tags['building:levels']) || 0) * 3.2;
for (const e of [...b, ...p].filter((e) => h(e) >= 85 || /Pałac Kult|Złota 44|Rondo 1|Rondo ONZ|InterCont|Financial|Złote Tar|Centraln|Sztuki Now|Varso|Marriott|Novotel|Centrum LIM/i.test(e.tags.name || '')).sort((a, c) => h(c) - h(a)).slice(0, 60)) console.log(e.type[0] + e.id, e.tags.building ? 'B' : 'P', e.tags.name || '-', 'h', e.tags.height, 'min', e.tags.min_height, 'lv', e.tags['building:levels'], '@', center(e));
