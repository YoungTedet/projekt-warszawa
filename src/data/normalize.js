// OSM → zwarty opis miasta w metrach, podzielony na kafle. Czyste funkcje, bez I/O.
import { streetEquipment } from './street.js';
import { boxGrid } from '../geo/grid.js';
import { placeShops, ROWS } from './shops.js';
import { INNA_NAZWA } from './sieci.js';
import { streetscape } from './streetscape.js';
import { markings } from './markings.js';
import { isDeckRoad } from '../landmarks/wiadukt.js';
import { placeProps, placeCafes } from './props.js';
import { describeFacades, znanaWysokosc } from './facades.js';
import { zeSkanu } from './skan.js';
import { SKATE } from '../../config/skate.js';
import { placeFurniture } from './furniture.js';
import { separate } from './overlaps.js';
import { signedArea, inPolygon, innerPoint, bounds, distToSegment } from '../geo/polygon.js';

export const LEVEL_HEIGHT = 3.2;
export const STYLE = { GLASS: 0, PLASTER: 1, STONE: 2, RETAIL: 3 };

const DEFAULT_HEIGHT = {
  apartments: 18, residential: 16, office: 22, commercial: 14, retail: 6, hotel: 25, public: 14, government: 16,
  school: 11, hospital: 14, church: 18, synagogue: 14, train_station: 12, transportation: 4, service: 3.5, garage: 3,
  garages: 3, shed: 3, outbuilding: 3, kiosk: 3, guardhouse: 3, container: 2.8, wall: 3, yes: 9,
};
const SKIP_BUILDING = new Set(['no', 'demolished', 'construction', 'proposed']);
const ROAD_WIDTH = {
  primary: 10.5, secondary: 10.5, tertiary: 8, residential: 6.5, unclassified: 6.5, living_street: 5.5, service: 4,
  primary_link: 5, secondary_link: 5, tertiary_link: 5,
};
const LANE_WIDTH = 3.2;

const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : undefined; };
const underground = (t) => num(t.layer) < 0 && t.location !== 'surface' || ['underground', 'indoor'].includes(t.location)
  || (t.tunnel && t.tunnel !== 'no') || (t.indoor && t.indoor !== 'no') || Math.max(...String(t.level ?? '0').split(';').map((v) => num(v) ?? 0)) < 0;

export function buildingHeights(t, isPart) {
  const type = t.building && t.building !== 'yes' ? t.building : isPart ? 'yes' : t.building;
  let top = num(t.height), source = 'height';
  if (top === undefined && num(t['building:levels']) > 0) { top = num(t['building:levels']) * LEVEL_HEIGHT; source = 'levels'; }
  if (top === undefined) { top = DEFAULT_HEIGHT[type] ?? DEFAULT_HEIGHT.yes; source = 'default'; }
  let base = num(t.min_height);
  if (base === undefined) base = (num(t['building:min_level']) ?? 0) * LEVEL_HEIGHT;
  return { top, base: base < top ? base : 0, source };
}

function styleOf(t, top) {
  const k = t.building, m = t['building:material'] || t['building:facade:material'] || '';
  if (/glass/.test(m)) return STYLE.GLASS;
  if (/stone|sandstone|granite|marble/.test(m)) return STYLE.STONE;
  if (k === 'retail' || k === 'kiosk' || k === 'cinema' || k === 'transportation' || k === 'train_station') return STYLE.RETAIL;
  if (/^(church|synagogue|public|government|school|civic|hospital|university|museum)$/.test(k)) return STYLE.STONE;
  if (top > 70 || ((k === 'office' || k === 'commercial' || k === 'hotel') && top > 32)) return STYLE.GLASS;
  if (k === 'office' || k === 'commercial') return STYLE.STONE;
  return STYLE.PLASTER;
}
const colorOf = (t, k = 'building:colour') => (/^#[0-9a-f]{6}$/i.test(t[k] || '') ? parseInt(t[k].slice(1), 16) : undefined);

// Łączy odcinki granicy relacji w zamknięte pierścienie (listy id węzłów).
function joinRings(segments) {
  const rest = segments.map((s) => [...s]), rings = [];
  while (rest.length) {
    const ring = rest.pop();
    for (let guard = 0; ring[0] !== ring.at(-1) && guard < 1000; guard++) {
      const i = rest.findIndex((s) => s[0] === ring.at(-1) || s.at(-1) === ring.at(-1));
      if (i < 0) break;
      const s = rest.splice(i, 1)[0];
      if (s[0] !== ring.at(-1)) s.reverse();
      ring.push(...s.slice(1));
    }
    if (ring[0] === ring.at(-1) && ring.length > 3) rings.push(ring);
  }
  return rings;
}

function clipLine(pts, b) { // Liang–Barsky odcinek po odcinku; zwraca listę łamanych
  const out = [];
  let cur = null;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az;
    let t0 = 0, t1 = 1, ok = true;
    for (const [p, q] of [[-dx, ax - b.minX], [dx, b.maxX - ax], [-dz, az - b.minZ], [dz, b.maxZ - az]]) {
      if (p === 0) { if (q < 0) ok = false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); }
    }
    if (!ok || t0 >= t1) { cur = null; continue; }
    if (!cur || t0 > 0) out.push((cur = [[ax + dx * t0, az + dz * t0]]));
    cur.push([ax + dx * t1, az + dz * t1]);
    if (t1 < 1) cur = null;
  }
  return out;
}

export function normalize(elements, { area, projection, box, pois = [], skan }) {
  const nodes = new Map(), ways = new Map();
  for (const e of elements) {
    if (e.type === 'node') nodes.set(e.id, projection.toLocal(e.lat, e.lon));
    else if (e.type === 'way') ways.set(e.id, e);
  }
  const cm = (v) => Math.round(v * 100);
  const flat = (r) => r.flatMap(([x, z]) => [cm(x), cm(z)]);
  const report = { sources: {}, droppedOutlines: 0, partial: [], contained: 0, propped: [], canopies: 0 };

  // Wielokąty elementu: [{ rings: [[x,z]…][], ids }]; zewnętrzny pierścień ma zawsze dodatnie pole, dziury ujemne.
  const orient = (ids, positive) => {
    ids = ids.slice(0, -1).filter((id, i, a) => nodes.has(id) && id !== a[(i + 1) % a.length]);
    const pts = ids.map((id) => nodes.get(id));
    if (pts.length < 3) return null;
    const a = signedArea(pts);
    if (Math.abs(a) < 0.2) return null;
    if (a > 0 !== positive) { ids.reverse(); pts.reverse(); }
    return { ids, pts };
  };
  function polygons(e) {
    let outer, inner = [];
    if (e.type === 'way') outer = e.nodes[0] === e.nodes.at(-1) ? [e.nodes] : [];
    else {
      const seg = (inn) => e.members.filter((m) => m.type === 'way' && ways.has(m.ref) && (inn ? m.role === 'inner' : m.role === 'outer' || m.role === '')).map((m) => ways.get(m.ref).nodes);
      outer = joinRings(seg(false)); inner = joinRings(seg(true));
    }
    const holes = inner.map((r) => orient(r, false)).filter(Boolean);
    return outer.map((r) => orient(r, true)).filter(Boolean).map((o) => {
      const mine = holes.filter((h) => inPolygon(...innerPoint([[...h.pts].reverse()]), [o.pts]));
      return { rings: [o.pts, ...mine.map((h) => h.pts)], ids: [o.ids, ...mine.map((h) => h.ids)] };
    });
  }

  // ---------- budynki ----------
  const outlines = [], parts = [];
  for (const e of elements) {
    const t = e.tags;
    if (!t || e.type === 'node') continue;
    const isPart = !!t['building:part'] && t['building:part'] !== 'no', isB = !!t.building;
    if ((!isPart && !isB) || SKIP_BUILDING.has(t.building) || underground(t)) continue;
    if (e.type === 'relation' && t.type !== 'multipolygon') continue; // type=building tylko grupuje obrys i części
    for (const p of polygons(e)) {
      const h = buildingHeights(t, isPart);
      const canopy = t.building === 'roof' || t['building:part'] === 'roof' || t.building === 'bridge';
      if (canopy) {
        if (h.source === 'default') h.top = 4;
        if (!h.base) h.base = Math.max(h.top - 0.5, h.top * 0.8);
        if (h.top - h.base > 1.6) h.base = h.top - 0.6; // dach wiaty to płyta, nie skrzynia
      }
      const s = { id: e.type[0] + e.id, t, ...p, ...h, canopy, bb: bounds(p.rings[0]), pt: innerPoint(p.rings), area: Math.abs(signedArea(p.rings[0])) };
      if (isB) outlines.push(s); else parts.push(s);
      if (!isPart) report.sources[h.source] = (report.sources[h.source] || 0) + 1;
    }
  }
  const inside = (x, z, s) => x >= s.bb[0] && x <= s.bb[2] && z >= s.bb[1] && z <= s.bb[3] && inPolygon(x, z, s.rings);
  for (const o of outlines) o.group = o.id;
  const byArea = [...outlines].sort((a, b) => a.area - b.area);
  for (const p of parts) p.owner = byArea.find((o) => inside(p.pt[0], p.pt[1], o) && o.area > p.area * 0.8);
  const kept = [];
  for (const o of outlines) {
    const mine = parts.filter((p) => p.owner === o);
    for (const p of mine) { p.group = o.id; }
    if (mine.length) {
      let hit = 0, all = 0;
      const step = Math.max(1, Math.sqrt(o.area) / 25);
      for (let x = o.bb[0] + step / 2; x < o.bb[2]; x += step) for (let z = o.bb[1] + step / 2; z < o.bb[3]; z += step) {
        if (!inside(x, z, o)) continue;
        all++; if (mine.some((p) => inside(x, z, p))) hit++;
      }
      const cover = all ? hit / all : 1;
      if (cover > 0.6) { report.droppedOutlines++; if (cover < 0.9) report.partial.push(`${o.t.name || o.id} ${Math.round(cover * 100)}%`); continue; }
      // Części nie wypełniają obrysu: obrys zostaje, a jego wysokość nie może połknąć niższych części z min_height.
    }
    kept.push(o);
  }
  for (const p of parts) if (!p.group) p.group = p.id;
  let solids = [...kept, ...parts];

  // Bryły w całości schowane w innej bryle (duplikaty) dają migotanie, więc wypadają.
  const shrunk = (s) => s.rings[0].map(([x, z]) => [x + (s.pt[0] - x) * 0.01, z + (s.pt[1] - z) * 0.01]);
  const dead = new Set();
  solids.forEach((a, i) => solids.forEach((b, j) => {
    if (i === j || dead.has(b) || dead.has(a) || a.canopy !== b.canopy || a.area > b.area * 1.001) return;
    if (a.base < b.base || a.top > b.top || a.bb[0] < b.bb[0] - 0.1 || a.bb[2] > b.bb[2] + 0.1 || a.bb[1] < b.bb[1] - 0.1 || a.bb[3] > b.bb[3] + 0.1) return;
    if (shrunk(a).every(([x, z]) => inPolygon(x, z, b.rings))) dead.add(a);
  }));
  report.contained = dead.size;
  solids = solids.filter((s) => !dead.has(s));
  for (const s of solids) s.has = (x, z) => inPolygon(x, z, s.rings);
  report.skan = skan ? zeSkanu(solids, skan, znanaWysokosc) : [];

  // Podparcie: bryła zaczynająca się w powietrzu musi mieć coś pod sobą.
  for (const s of [...solids].sort((a, b) => a.base - b.base)) {
    if (s.canopy) { report.canopies++; continue; }
    if (s.base <= 0) continue;
    const probes = [s.pt, ...shrunk(s)];
    const below = solids.filter((o) => o !== s && !o.canopy && o.base < s.base && probes.some(([x, z]) => inside(x, z, o)));
    const support = Math.max(0, ...below.map((o) => Math.min(o.top, s.base)));
    if (s.base - support < 0.05) continue;
    if (support === 0 && s.base <= 8) continue; // nadwieszenie albo przejście pod budynkiem
    report.propped.push(`${s.id} ${s.base}→${support.toFixed(1)}`);
    s.base = support;
  }

  // Wspólne krawędzie brył tej samej grupy: usuwamy pokrywające się fragmenty ścian.
  const edges = new Map();
  for (const s of solids) s.ids.forEach((ids, r) => ids.forEach((a, i) => {
    const b = ids[(i + 1) % ids.length], k = `${s.group}|${a}|${b}`;
    if (!edges.has(k)) edges.set(k, []);
    edges.get(k).push({ s, r, i });
  }));
  const wallTop = (s) => s.top - (s.roofH || 0);
  const subtract = (iv, a, b) => iv.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([m, n]) => n - m > 0.01)));
  for (const s of solids) {
    const shape = s.t['roof:shape'];
    if (/^(pyramidal|dome|onion|cone|gabled|hipped|mansard|round|pitched)$/.test(shape) && s.rings.length === 1 && !s.canopy) {
      const rh = s.okap !== undefined ? s.top - s.okap : num(s.t['roof:height']) ?? Math.min(/^(g|h|m|r|pit)/.test(shape) ? 5 : 1e9, Math.sqrt(s.area) * 0.5, (s.top - s.base) * 0.6);
      // building:levels w OSM nie liczy dachu, więc wysokość z pięter kończy się na okapie i dach dochodzi nad nią. Wcześniej zabierał miejsce piętrom.
      if (s.source === 'levels') s.top += rh;
      s.roofH = Math.min(rh, s.top - s.base); s.roof = /^(gabled|hipped|mansard|round|pitched)$/.test(shape) ? (shape === 'gabled' || shape === 'round' ? 'g' : 'h') : shape === 'dome' || shape === 'onion' ? 'd' : 'p';
      // Cienka, wysoka część z tagiem „dome” to w rzeczywistości iglica na kopule, a nie zaokrąglony słup.
      { const r = s.rings[0], xs = r.map((q) => q[0]), zs = r.map((q) => q[1]), w = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)); if (s.roof === 'd' && w < 3 && s.top - s.base > 2.5 * w) { s.roof = 'p'; s.roofH = s.top - s.base; } }
    }
  }
  for (const [k, list] of edges) {
    const [g, a, b] = k.split('|');
    const facing = edges.get(`${g}|${b}|${a}`) || [];
    const done = [];
    for (const { s, r, i } of list) {
      let iv = [[s.base, wallTop(s)]];
      for (const [p, q] of done) iv = subtract(iv, p, q);
      for (const f of facing) if (f.s !== s) iv = subtract(iv, f.s.base, wallTop(f.s));
      done.push([s.base, wallTop(s)]);
      if (iv.length !== 1 || iv[0][0] !== s.base || iv[0][1] !== wallTop(s)) (s.walls ||= {})[`${r}:${i}`] = iv.flat().map(cm);
    }
  }
  const groupTop = new Map(), ownerTags = new Map(outlines.map((o) => [o.id, o.t]));
  for (const s of solids) groupTop.set(s.group, Math.max(groupTop.get(s.group) || 0, s.przed ?? s.top)); // styl zostaje taki jak przed skanem

  // ---------- kafle ----------
  const tiles = new Map(), T = area.tileSize;
  const tile = (x, z) => {
    const k = `${Math.floor(x / T)},${Math.floor(z / T)}`;
    if (!tiles.has(k)) tiles.set(k, { buildings: [], roads: [], paths: [], areas: [], rails: [], zebra: [], marks: [], paint: [], arrows: [], stops: [], trees: [], squares: [], lamps: [], cars: [], props: [], parkLamps: [], fences: [], slabs: [] });
    return tiles.get(k);
  };
  for (const s of solids) {
    const ot = { ...ownerTags.get(s.group), ...s.t, building: ownerTags.get(s.group)?.building ?? s.t.building };
    const b = { id: s.id, g: s.group, s: styleOf(ot, groupTop.get(s.group)), y0: cm(s.base), y1: cm(s.top), r: s.rings.map(flat) };
    if (ot.name) b.n = INNA_NAZWA[ot.name] ?? ot.name;
    const c = colorOf(s.t) ?? colorOf(ot); if (c !== undefined) b.c = c;
    const rc = colorOf(s.t, 'roof:colour'); if (rc !== undefined) b.rc = rc;
    if (s.canopy) b.k = 1;
    if (s.roof) { b.rs = s.roof; b.rh = cm(s.roofH); }
    if (s.walls) b.w = s.walls;
    tile(...s.pt).buildings.push(b);
  }

  report.separated = separate([...tiles.values()].flatMap((t) => t.buildings));

  // ---------- linie: ulice, chodniki, tory ----------
  const grow = { minX: box.minX - 40, minZ: box.minZ - 40, maxX: box.maxX + 40, maxZ: box.maxZ + 40 };
  const roadSegs = [], crossings = [], trees = [], marked = [], parkings = [], aisles = [], footways = [], parks = [], alleys = [];
  roadSegs.lines = [];
  for (const e of elements) {
    const t = e.tags;
    if (!t || e.type === 'node' || underground(t)) continue;
    const isArea = t.area === 'yes' || e.type === 'relation' || (t.highway === 'platform' && e.nodes[0] === e.nodes.at(-1));
    if (t.leisure === 'park') for (const p of polygons(e)) parks.push(p.rings);
    if ((t.place === 'square' || t.leisure === 'park') && t.name) for (const p of polygons(e)) tile(...innerPoint(p.rings)).squares.push({ n: t.name, r: flat(p.rings[0]) });
    const surface = areaKind(t, isArea);
    if (surface) {
      for (const p of polygons(e)) {
        const [x, z] = p.rings.length ? innerPoint(p.rings) : [0, 0];
        if (surface === 'parking') parkings.push(p.rings);
        tile(x, z).areas.push({ k: surface, r: p.rings.map(flat), ...(t.highway && t.name ? { n: t.name } : {}) });
      }
      continue;
    }
    if (e.type !== 'way' || (!t.highway && !t.railway && t.natural !== 'tree_row')) continue;
    const pts = e.nodes.map((id) => nodes.get(id)).filter(Boolean);
    if (t.natural === 'tree_row') { scatterRow(pts, (x, z) => trees.push([x, z])); continue; }
    if (t.footway === 'crossing' || t.cycleway === 'crossing' && t.highway === 'footway') { crossings.push(pts); }
    for (const line of clipLine(pts, grow)) {
      const m = line[line.length >> 1], tl = tile((line[0][0] + m[0]) / 2, (line[0][1] + m[1]) / 2);
      if (t.railway === 'tram') { tl.rails.push(flat(line)); continue; }
      if (t.railway) continue;
      const w = ROAD_WIDTH[t.highway];
      if (w) {
        const lanes = num(t.lanes), width = Math.min(18, num(t.width) ?? (lanes ? Math.max(lanes * LANE_WIDTH, t.highway === 'service' ? 3 : 4) : t.oneway === 'yes' ? Math.min(w, 7) : w));
        const minor = t.highway === 'service';
        const road = { w: cm(width), p: flat(line), ...(minor ? { m: 1 } : {}), ...(lanes > 1 ? { l: lanes } : {}), ...(t.oneway === 'yes' ? { o: 1 } : {}), ...(t.name ? { n: t.name } : {}) }; tl.roads.push(road);
        if (!minor) marked.push({ p: line, h: width / 2, l: lanes || 1, o: t.oneway === 'yes', n: t.name, t, up: isDeckRoad(road.p), out: road });
        roadSegs.lines.push({ line, width, minor });
        if (t.service === 'parking_aisle') aisles.push({ line, width });
        for (let i = 1; i < line.length; i++) roadSegs.push([...line[i - 1], ...line[i], width / 2, t.name || e.id]);
      } else if (/^(footway|path|pedestrian|steps|cycleway|platform)$/.test(t.highway)) {
        const k = t.highway === 'cycleway' ? 'c' : 'f';
        const width = num(t.width) ?? (t.highway === 'pedestrian' ? 6 : k === 'c' ? 2.2 : 3);
        if (k === 'f' && !/^(steps|platform)$/.test(t.highway) && t.footway !== 'crossing') footways.push({ line, width: Math.min(width, 12) });
        const mid = line[line.length >> 1], s = t.surface === 'asphalt' ? 'a' : /^(ground|dirt|earth|grass)$/.test(t.surface) ? 'g' : /^(paving_stones|sett|cobblestone)$/.test(t.surface) ? 'k' : null, path = { k, w: cm(Math.min(width, 12)), p: flat(line), ...(t.footway === 'crossing' || t.cycleway === 'crossing' ? { x: 1 } : {}), ...(t.name ? { n: t.name } : {}) };
        if (area.zero && t.highway === 'steps' && t.tunnel !== 'yes' && t.indoor !== 'yes') (tl.steps ??= []).push({ w: path.w, p: path.p, n: +t.step_count || 0, h: t.handrail === 'no' ? 0 : 1 }); // schody na zboczu: tylko obszary z terenem
        tl.paths.push(path); if (k === 'f' && s) alleys.push([path, mid, s]);
      }
    }
  }

  // Pasy zebry: tylko tam, gdzie przejście faktycznie leży na jezdni.
  const onRoad = (x, z) => roadSegs.some((s) => Math.abs(s[0] - x) < 400 && distToSegment(x, z, s[0], s[1], s[2], s[3]) < s[4] - 0.15);
  const trackSegs = [...tiles.values()].flatMap((t) => t.rails).flatMap((f) => { const o = []; for (let i = 2; i < f.length; i += 2) o.push([f[i - 2] / 100, f[i - 1] / 100, f[i] / 100, f[i + 1] / 100]); return o; }), onTrack = (x, z) => trackSegs.some((s) => Math.abs(s[0] - x) < 200 && distToSegment(x, z, ...s) < 1.3); // pasy biegną też przez torowisko
  let bars = 0;
  for (const pts of crossings) {
    let carry = 0.5;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, L = Math.hypot(dx, dz);
      for (; carry < L; carry += 1) {
        const x = ax + (dx * carry) / L, z = az + (dz * carry) / L;
        if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ || !onRoad(x, z) && !onTrack(x, z)) continue;
        tile(x, z).zebra.push(cm(x), cm(z), Math.round(Math.atan2(dz, dx) * 1000)); bars++;
      }
      carry -= L;
    }
  }

  const zebraPts = [...tiles.values()].flatMap((t) => { const o = []; for (let i = 0; i < t.zebra.length; i += 3) o.push([t.zebra[i] / 100, t.zebra[i + 1] / 100]); return o; });

  // ---------- drzewa ----------
  for (const e of elements) if (e.type === 'node' && e.tags?.natural === 'tree') trees.push(nodes.get(e.id));
  let planted = 0;
  const standing = [];
  for (const [x, z] of trees) {
    if (x < grow.minX || x > grow.maxX || z < grow.minZ || z > grow.maxZ || solids.some((s) => inside(x, z, s))) continue;
    if (roadSegs.some((s) => Math.abs(s[0] - x) < 400 && distToSegment(x, z, s[0], s[1], s[2], s[3]) < s[4] * 0.8)) continue;
    tile(x, z).trees.push(cm(x), cm(z)); standing.push([x, z]); planted++;
  }

  // ---------- latarnie i auta ----------
  const ground = solids.filter((s) => s.base < 2.5);
  const groundGrid = boxGrid(ground, (o) => o.bb), roadGrid = boxGrid(roadSegs, (o) => [Math.min(o[0], o[2]) - o[4], Math.min(o[1], o[3]) - o[4], Math.max(o[0], o[2]) + o[4], Math.max(o[1], o[3]) + o[4]]);
  const blocked = (x, z, m) => (m > groundGrid.margin ? ground : groundGrid.at(x, z)).some((s) => x > s.bb[0] - m && x < s.bb[2] + m && z > s.bb[1] - m && z < s.bb[3] + m && (inside(x, z, s)
    || s.rings.some((r) => r.some((p, i) => { const q = r[(i + 1) % r.length]; return distToSegment(x, z, p[0], p[1], q[0], q[1]) < m; }))));
  const across = [...tiles.values()].flatMap((t) => t.paths.filter((p) => p.x)).map((p) => ({ x: 1, k: p.k, h: p.w / 200, p: p.p.reduce((o, v, i) => (i % 2 ? o.at(-1).push(v / 100) : o.push([v / 100]), o), []) }));
  const wiaty = solids.filter((o) => o.canopy);
  const canopyNear = (x, z, m) => wiaty.some((o) => x > o.bb[0] - m && x < o.bb[2] + m && z > o.bb[1] - m && z < o.bb[3] + m);
  const railLines = [...tiles.values()].flatMap((q) => q.rails).map((f) => f.reduce((o, v, i) => (i % 2 ? o.at(-1).push(v / 100) : o.push([v / 100]), o), []));
  const eq = streetEquipment({ elements, nodes, polygons, roads: roadSegs, footways, rails: railLines, blocked, canopyNear, box, clip: (pts) => clipLine(pts, box), crossings: across.map((p) => ({ line: p.p, half: p.k === 'c' ? p.h + 0.5 : 2 })) });
  // Oznakowanie poziome (linie, strzałki, linie zatrzymania) i ślady hamowania przed światłami.
  const paint = markings({ roads: marked, paths: across, signals: eq.signals, onTrack: (x, z) => trackSegs.some((s) => Math.abs(s[0] - x) < 200 && distToSegment(x, z, ...s) < 1.45), inBox: (x, z, m) => x > box.minX + m && x < box.maxX - m && z > box.minZ + m && z < box.maxZ - m });
  for (const l of paint.lines) tile(...l.p[l.p.length >> 1]).paint.push([l.k, ...flat(l.p)]);
  for (const a of paint.arrows) tile(a.x, a.z).arrows.push(cm(a.x), cm(a.z), Math.round(a.a * 1000), a.k);
  for (const l of paint.stops) tile(l.x, l.z).stops.push(cm(l.x), cm(l.z), Math.round(l.a * 1000), cm(l.w));
  for (const [r, list] of paint.wear) r.out.wr = list.flat();
  report.paint = { lines: paint.lines.length, arrows: paint.arrows.length, stops: paint.stops.length };
  if (area.zero) for (const e of elements) if (e.type === 'way' && e.tags?.barrier === 'city_wall') { const p = e.nodes.map((n) => nodes.get(n)).filter(Boolean); if (p.length > 1) (tile(...p[p.length >> 1]).mury ??= []).push({ h: cm(Math.min(9, parseFloat(e.tags.height) || 4.5)), p: flat(p) }); } // mury obronne: tylko okolice Zamku
  for (const f of eq.fences) { const m = f.p[f.p.length >> 1]; tile(...m).fences.push({ k: f.k, h: cm(f.h), p: flat(f.p) }); }
  for (const q of eq.slabs) tile(...innerPoint([q.r])).slabs.push({ h: cm(q.h), r: flat(q.r), ...(q.e.length ? { e: q.e } : {}) });
  for (const [x, z] of eq.parkLamps) tile(x, z).parkLamps.push(cm(x), cm(z), 0);
  const fencePts = eq.fences.flatMap((f) => f.p.slice(1).flatMap((q, i) => { const a = f.p[i], n = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 2), o = []; for (let k = 0; k <= n; k++) o.push([a[0] + ((q[0] - a[0]) * k) / n, a[1] + ((q[1] - a[1]) * k) / n]); return o; }));
  const { lamps, cars } = placeFurniture({ realLamps: eq.lamps, obstacles: [...eq.props.map((p) => [p[1], p[2]]), ...eq.parkLamps, ...fencePts], roads: roadSegs, aisles, parkings, zebra: zebraPts, trees: standing, blocked, box });
  for (const [x, z, a] of lamps) tile(x, z).lamps.push(cm(x), cm(z), Math.round(a * 1000));
  for (const [x, z, a] of cars) tile(x, z).cars.push(cm(x), cm(z), Math.round(a * 1000));
  const nearRoad = (x, z, m) => (m > roadGrid.margin ? roadSegs : roadGrid.at(x, z)).some((s) => Math.abs(s[0] - x) < 400 && distToSegment(x, z, s[0], s[1], s[2], s[3]) < s[4] + m);
  const { props, spot } = placeProps({ taken: eq.props, paths: footways, blocked, onRoad: nearRoad, trees: [...standing, ...lamps, ...eq.parkLamps, ...fencePts], cars, zebra: zebraPts, skate: SKATE, box });
  for (const o of ground) o.hit = (x, z) => inside(x, z, o);
  const { shops, names, tables, stats } = placeShops({ pois, project: (lat, lon) => projection.toLocal(lat, lon), solids: ground, onRoad: nearRoad, box });
  const byId = new Map([...tiles.values()].flatMap((t) => t.buildings.map((b) => [b.id, b])));
  for (const s of shops) { const b = byId.get(s.s.id); (b.sh ??= []).push(cm(s.x), cm(s.z), Math.round(s.a * 1000), s.name); if (ROWS[b.g]?.h) b.row = ROWS[b.g].h; } // row: wysokość ciągu witryn
  // Nawierzchnia alejek parkowych według tagu surface: asfalt, kostka, ziemia. Chodniki przy ulicach zostają z płyt.
  for (const [path, mid, kind] of alleys) if (parks.some((r) => inPolygon(...mid, r))) path.s = kind;
  const walks = [...tiles.values()].flatMap((t) => t.paths.filter((p) => p.n && p.k === 'f' && !p.x)).map((p) => ({ width: p.w / 100, line: p.p.reduce((o, v, i) => (i % 2 ? o.at(-1).push(v / 100) : o.push([v / 100]), o), []) }));
  report.facades = describeFacades({ solids, out: byId, ownerTags, roads: roadSegs.lines, walks });
  report.shops = { ...stats, placed: shops.length, names: names.length };
  const inSkate = (x, z) => spot && Math.hypot(x - spot.x, z - spot.z) < 26;
  const cafes = placeCafes({ spots: tables, blocked, onRoad: nearRoad, paths: footways, others: [...standing, ...lamps, ...eq.parkLamps, ...fencePts, ...cars, ...props.map((p) => [p[1], p[2]])], box }).filter((c) => !inSkate(c[1], c[2]));
  props.push(...cafes); report.cafes = cafes.length;
  for (const [k, x, z, a, len] of props) tile(x, z).props.push(k, cm(x), cm(z), Math.round(a * 1000), cm(len));
  Object.assign(report, { lamps: lamps.length, cars: cars.length, props: props.length, spot, real: eq.props.length, parkLamps: eq.parkLamps.length, fences: eq.fences.length, slabs: eq.slabs.length, signals: eq.signals.length });
  const scape = streetscape({ tiles, elements, nodes, blocked, box }); report.street = scape.report;
  Object.assign(report, { solids: solids.length, tiles: tiles.size, bars, trees: planted });
  return { city: { version: 1, bounds: box, tileSize: T, skate: report.spot, names, streets: scape.streets, signals: eq.signals.map(([x, z, a]) => [cm(x), cm(z), Math.round(a * 1000)]), tiles: Object.fromEntries(tiles) }, report };
}

function scatterRow(pts, add) {
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, L = Math.hypot(dx, dz);
    for (; carry < L; carry += 8) add(ax + (dx * carry) / L, az + (dz * carry) / L);
    carry -= L;
  }
}
function areaKind(t, isArea) {
  if (/^(water)$/.test(t.natural) || t.amenity === 'fountain') return 'water';
  if (/^(wood|scrub|shrubbery)$/.test(t.natural)) return 'grass';
  if (/^(park|garden)$/.test(t.leisure) || /^(grass|flowerbed|forest|recreation_ground|village_green)$/.test(t.landuse)) return 'grass';
  if (/^(pitch|playground)$/.test(t.leisure)) return 'pitch';
  if (t.amenity === 'parking' && !(t.parking && !/^(surface|street_side|lane)$/.test(t.parking))) return 'parking';
  if (isArea && /^(pedestrian|footway|platform|path)$/.test(t.highway)) return 'plaza';
  return null;
}
