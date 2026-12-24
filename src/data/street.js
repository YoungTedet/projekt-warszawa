// Prawdziwe wyposażenie ulic z OSM: ławki, słupki, przystanki, sygnalizatory, latarnie, płoty, perony.
import { PROP } from './props.js';
import { distToSegment } from '../geo/polygon.js';
import { FENCE, toLocal } from '../skate/zagroda.js';

const NODE = (t) => {
  if (t.amenity === 'bench') return PROP.BENCH; if (t.amenity === 'waste_basket') return PROP.BIN; if (t.amenity === 'bicycle_parking') return PROP.RACK;
  if (t.amenity === 'parcel_locker') return PROP.LOCKER; if (t.amenity === 'post_box') return PROP.POST; if (t.barrier === 'bollard') return PROP.BOLLARD;
  if (t.advertising === 'column') return PROP.COLUMN; if (t.advertising === 'billboard' || t.advertising === 'board') return PROP.BILLBOARD; if (t.shop === 'kiosk') return PROP.KIOSK;
  if (t.amenity === 'bicycle_rental') return PROP.RENTAL;
  if (t.highway === 'bus_stop') return PROP.SHELTER; return null;
};
const LEN = { [PROP.BENCH]: 2, [PROP.BIN]: 0.42, [PROP.RACK]: 0.9, [PROP.LOCKER]: 2.4, [PROP.POST]: 0.5, [PROP.BOLLARD]: 0.14, [PROP.COLUMN]: 1.3, [PROP.BILLBOARD]: 4, [PROP.KIOSK]: 2.8, [PROP.SHELTER]: 4.2, [PROP.RENTAL]: 0.7 };

export function streetEquipment({ elements, nodes, polygons, roads, footways, rails, blocked, canopyNear, box, clip }) {
  const props = [], lamps = [], parkLamps = [], signals = [], fences = [], slabs = [];
  const inBox = ([x, z]) => x > box.minX + 1 && x < box.maxX - 1 && z > box.minZ + 1 && z < box.maxZ - 1;
  const near = (segs, x, z) => { let best = null, bd = Infinity; for (const s of segs) { if (Math.abs(s[0] - x) > 300) continue; const d = distToSegment(x, z, s[0], s[1], s[2], s[3]) - s[4]; if (d < bd) { bd = d; best = s; } } return best && { d: bd, s: best, a: Math.atan2(best[3] - best[1], best[2] - best[0]) }; };
  // Kąt, przy którym lokalna oś +z obiektu patrzy w stronę odcinka.
  const facing = (n, x, z) => { const side = (x - n.s[0]) * -Math.sin(n.a) + (z - n.s[1]) * Math.cos(n.a); return side > 0 ? n.a + Math.PI : n.a; };
  const walk = footways.flatMap(({ line, width }) => line.slice(1).map((q, i) => [...line[i], ...q, width / 2]));
  const push = (type, x, z, a, len = LEN[type]) => props.push([type, x, z, a, len]);

  for (const e of elements) {
    const t = e.tags; if (!t || e.type !== 'node') continue;
    const p = nodes.get(e.id); if (!p || !inBox(p)) continue;
    const [x, z] = p;
    if (t.highway === 'street_lamp') {
      if (blocked(x, z, 0)) continue;
      const n = near(roads, x, z);
      if (n && n.d < 0) continue;
      if (n && n.d < 5) { const a = facing(n, x, z); lamps.push([x, z, a + Math.PI / 2]); } else parkLamps.push([x, z]);
      continue;
    }
    if (t.highway === 'traffic_signals') {
      const lines = roads.lines.filter((l) => !l.minor && l.line.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.5)); // węzeł leży na jezdni
      for (const l of lines) {
        const i = l.line.findIndex((q) => Math.hypot(q[0] - x, q[1] - z) < 0.5), a = l.line[Math.max(0, i - 1)], b = l.line[Math.max(1, i)] ?? l.line[i];
        let ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (t['traffic_signals:direction'] === 'backward') ang += Math.PI;
        if (signals.some((s) => Math.hypot(s[0] - x, s[1] - z) < 1)) continue;
        signals.push([x, z, ang]);
        const px = x - Math.sin(ang) * (l.width / 2 + 0.7), pz = z + Math.cos(ang) * (l.width / 2 + 0.7); // prawa strona jezdni
        if (!blocked(px, pz, 0.2) && !(near(roads, px, pz)?.d < 0.2)) push(PROP.SIGNAL, px, pz, ang, l.width > 8 ? Math.min(6, l.width * 0.5) : 0.2); // szeroka jezdnia: drugi sygnalizator na wysięgniku
      }
      continue;
    }
    const type = NODE(t);
    if (type === null || blocked(x, z, type === PROP.BOLLARD ? 0.05 : 0.3)) continue;
    const n = near(roads, x, z), w = near(walk, x, z);
    if (n && n.d < (type === PROP.BOLLARD ? 0 : 0.2)) continue;
    if (type === PROP.BENCH) { const dir = t.direction && Number(t.direction); push(type, x, z, Number.isFinite(dir) ? (dir * Math.PI) / 180 : w && w.d < 6 ? w.a : 0, Number(t.length) > 0.5 ? Math.min(6, Number(t.length)) : 2); }
    else if (type === PROP.RACK || type === PROP.RENTAL) { const k = type === PROP.RENTAL ? 12 : Math.min(12, Math.max(2, Math.round((Number(t.capacity) || 8) / 2))), a = n && n.d < 15 ? n.a : w?.a ?? 0; for (let i = 0; i < k; i++) { const u = (i - (k - 1) / 2) * 0.9, rx = x + Math.cos(a) * u, rz = z + Math.sin(a) * u; if (!blocked(rx, rz, 0.6) && !(near(roads, rx, rz)?.d < 0.6)) push(type, rx, rz, a + Math.PI / 2); } }
    else if (type === PROP.SHELTER) { if (n && !canopyNear(x, z, 7) && !props.some((q) => q[0] === PROP.SHELTER && Math.hypot(q[1] - x, q[2] - z) < 9)) { const a = facing(n, x, z), k = Math.max(0, 2.4 - n.d), sx = x + Math.sin(a) * k, sz = z - Math.cos(a) * k; if (!blocked(sx, sz, 1)) push(type, sx, sz, a); } }
    else push(type, x, z, n && n.d < 20 ? facing(n, x, z) : 0);
  }
  // Wiaty na peronach tramwajowych oraz same perony (podniesione o 22 cm).
  const railSegs = rails.flatMap((l) => l.slice(1).map((q, i) => [...l[i], ...q, 1.4]));
  for (const e of elements) {
    const t = e.tags; if (!t || e.type === 'node') continue;
    if ((t.railway === 'platform' || (t.public_transport === 'platform' && t.tram === 'yes')) && !(Number(t.layer) < 0) && t.tunnel !== 'yes' && t.location !== 'underground' && !(Number(t.level) < 0)) {
      const pts = e.nodes?.map((id) => nodes.get(id)).filter(Boolean) ?? [], closed = e.nodes && e.nodes[0] === e.nodes.at(-1);
      let rings = null;
      if (closed || e.type === 'relation') rings = polygons(e).map((p) => p.rings[0]);
      else if (pts.length > 1) { const l = [], r = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; l.push([p[0] + nx * 1.3, p[1] + nz * 1.3]); r.unshift([p[0] - nx * 1.3, p[1] - nz * 1.3]); }); rings = [[...l, ...r]]; }
      for (const r of rings ?? []) {
        if (!r.every(inBox) || !near(railSegs, ...r[0]) || near(railSegs, ...r[0]).d > 6) continue;
        slabs.push({ r, h: 0.22 });
        // Dwie wiaty wzdłuż najdłuższego boku.
        let bl = 0, bi = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > bl) { bl = d; bi = i; } });
        if (bl < 18) continue;
        const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cz = r.reduce((s, p) => s + p[1], 0) / r.length, a = Math.atan2(r[(bi + 1) % r.length][1] - r[bi][1], r[(bi + 1) % r.length][0] - r[bi][0]);
        for (const u of [-bl / 5, bl / 5]) { const x = cx + Math.cos(a) * u, z = cz + Math.sin(a) * u, n = near(railSegs, x, z); if (!canopyNear(x, z, 6) && !blocked(x, z, 0.8)) { const f = facing(n, x, z); push(PROP.SHELTER, x + Math.sin(f) * 0.7, z - Math.cos(f) * 0.7, f); } }
      }
    }
    if (/^(fence|hedge|wall|retaining_wall)$/.test(t.barrier) && e.type === 'way' && !(Number(t.layer) < 0)) {
      // Bez podanej wysokości: obrzeża rabat i trawników oraz murki oporowe są niskie (teren jest płaski), zwykły mur ma wysokość siedziska. Poniżej 0,45 m gracz by na nie wchodził (STEP_UP).
      const low = t.landuse === 'grass' || t.leisure === 'garden' || t.natural, usual = t.barrier === 'fence' ? 1.2 : t.barrier === 'hedge' ? 1.0 : low ? 0.45 : t.barrier === 'retaining_wall' ? 0.5 : t.wall === 'gabion' ? 0.9 : 0.55;
      const h = Math.min(3, Math.max(0.45, parseFloat(t.height) || usual)), k = t.barrier === 'fence' ? 'f' : t.barrier === 'hedge' ? 'h' : 'w';
      const taken = (x, z) => { const [u, v] = toLocal(x, z); return Math.abs(v - FENCE.v) < 0.6 && FENCE.spans.some(([p, q]) => u > p - 0.5 && u < q + 0.5); }; // tu stoi już ogrodzenie skateparku
      for (const line of clip(e.nodes.map((id) => nodes.get(id)).filter(Boolean))) {
        let run = [];
        const flush = () => { if (run.length > 1) fences.push({ k, h, p: run }); run = []; };
        for (let i = 1; i < line.length; i++) { // odcinek przecinający jezdnię albo budynek pomijamy
          const a = line[i - 1], b = line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let ok = L > 0.2;
          for (let s = 0; ok && s <= L; s += 1) { const x = a[0] + ((b[0] - a[0]) * s) / L, z = a[1] + ((b[1] - a[1]) * s) / L; if (blocked(x, z, 0) || taken(x, z) || near(roads, x, z)?.d < 0.1 || (footways.length && walk.some((q) => Math.abs(q[0] - x) < 200 && distToSegment(x, z, q[0], q[1], q[2], q[3]) < 0.9))) ok = false; }
          if (ok) { if (!run.length) run.push(a); run.push(b); } else flush();
        }
        flush();
      }
    }
  }
  return { props, lamps, parkLamps, signals, fences, slabs };
}
