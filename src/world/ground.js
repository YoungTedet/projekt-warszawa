import * as THREE from 'three';
import earcut from 'earcut';
import { MeshBuilder, ribbon, plate, polygon } from './geometry.js';
import { surfaceMaterial } from './surface.js';
import { unpack } from '../data/load.js';
import { buildTufts, GRASS_COLOR, markGround } from './grass.js';
import { buildBeds, plantBeds } from './flowers.js';

// Cała nawierzchnia leży na y = 0 i nie zapisuje głębi. O tym, co jest na wierzchu,
// decyduje wyłącznie kolejność rysowania, więc warstwy nie mogą migotać.
const LAYERS = ['parking', 'grass', 'bed', 'plaza', 'path', 'minorCurb', 'minorSeam', 'minor', 'curb', 'seam', 'gutter', 'road', 'cycle', 'water', 'trackBed', 'rail', 'marks', 'zebra'];
const C = Object.fromEntries(Object.entries({
  ground: '#a5a098', grass: GRASS_COLOR, bed: '#4a3c2e', pitch: '#a08a6a', plaza: '#a29b90', parking: '#7d7c7a', path: '#a9a59d', curb: '#c4bfb5', seam: '#4b4945', gutter: '#8b867d',
  road: '#727170', cycle: '#8a6258', water: '#4f7f95', trackBed: '#8b8781', rail: '#3d3e42', mark: '#e2e1da',
}).map(([k, v]) => [k, new THREE.Color(v)]));
const AREA = { grass: ['grass', C.grass], pitch: ['grass', C.pitch], plaza: ['plaza', C.plaza], parking: ['parking', C.parking], water: ['water', C.water] };

const KIND = { parking: 'asphalt', grass: 'grass', bed: 'soil', plaza: 'sett', path: 'slab', minorCurb: 'stone', minorSeam: 'stone', minor: 'asphalt', curb: 'stone', seam: 'stone', gutter: 'gutter', road: 'asphalt', cycle: 'asphalt', water: 'water', trackBed: 'sett', rail: 'stone', marks: 'paint', zebra: 'paint' };
const MATERIAL = Object.fromEntries([...new Set(Object.values(KIND))].map((k) => [k, surfaceMaterial(k)]));
const contactMaterial = new THREE.MeshBasicMaterial({ color: '#000', vertexColors: true, transparent: true, depthWrite: false });

let plants = null;
export function buildGround(tile) {
  const L = Object.fromEntries(LAYERS.map((k) => [k, new MeshBuilder()]));
  const lawns = [], cover = [], lines = [];
  for (const a of tile.areas) { const [k, c] = AREA[a.k], r = a.r.map(unpack); polygon(L[k], earcut, r, 0, c); if (a.k === 'grass') lawns.push(r); else if (k !== 'parking') cover.push(r); }
  const beds = plantBeds(lawns);
  for (const r of beds) polygon(L.bed, earcut, r, 0, C.bed);
  for (const p of tile.paths) lines.push([unpack(p.p), p.w / 100]);
  for (const p of tile.paths) ribbon(L[p.k === 'c' ? 'cycle' : 'path'], unpack(p.p), p.w / 100, p.k === 'c' ? C.cycle : C.path);
  for (const r of tile.roads) {
    const pts = unpack(r.p), w = r.w / 100;
    // Krawężnik widać dzięki warstwom: jasny kamień, ciemna spoina (cień uskoku), ściek z kostki, asfalt.
    ribbon(L[r.m ? 'minorCurb' : 'curb'], pts, w + 0.5, C.curb);
    ribbon(L[r.m ? 'minorSeam' : 'seam'], pts, w + 0.10, C.seam);
    if (!r.m) ribbon(L.gutter, pts, w, C.gutter);
    ribbon(L[r.m ? 'minor' : 'road'], pts, r.m ? w : w - 0.56, C.road);
    lines.push([pts, w + 0.5]);
  }
  for (const r of tile.rails) {
    const pts = unpack(r);
    ribbon(L.trackBed, pts, 2.7, C.trackBed); lines.push([pts, 2.7]);
    for (const s of [-0.7175, 0.7175]) ribbon(L.rail, offset(pts, s), 0.09, C.rail, false);
  }
  for (let i = 0; i < tile.marks.length; i += 3) plate(L.marks, tile.marks[i] / 100, tile.marks[i + 1] / 100, tile.marks[i + 2] / 1000, 3, 0.14, C.mark);
  for (let i = 0; i < tile.zebra.length; i += 3) plate(L.zebra, tile.zebra[i] / 100, tile.zebra[i + 1] / 100, tile.zebra[i + 2] / 1000, 0.5, 4, C.mark);
  for (const b of tile.buildings) if (b.y0 < 200) cover.push(b.r.map(unpack));
  markGround({ grass: lawns, cover, lines, beds });
  const out = plants ? [] : [...(plants = [buildTufts(), ...buildBeds()])]; // kępki i rośliny wokół gracza, jeden zestaw na świat
  LAYERS.forEach((k, i) => {
    const g = L[k].build();
    if (!g) return;
    const m = new THREE.Mesh(g, MATERIAL[KIND[k]]);
    m.renderOrder = -50 + i; m.receiveShadow = true;
    out.push(m);
  });
  const shade = contactShadow(tile);
  if (shade) out.push(shade);
  return out;
}

// Miękkie przyciemnienie ziemi przy ścianach (tanie zastępstwo ambient occlusion).
function contactShadow(tile) {
  const p = [], c = [], idx = [], W = 2.6;
  for (const b of tile.buildings) {
    if (b.k || b.y0 > 50 || b.y1 < 150) continue;
    for (const f of b.r) {
      const r = unpack(f), n = r.length;
      const N = r.map((a, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; return [(q[1] - a[1]) / L, -(q[0] - a[0]) / L]; });
      const first = p.length / 3;
      r.forEach((a, i) => {
        const m = N[(i + n - 1) % n], q = N[i], k = W * Math.min(1.6, 1 / Math.max(0.2, 1 + m[0] * q[0] + m[1] * q[1]));
        p.push(a[0], 0, a[1], a[0] + (m[0] + q[0]) * k, 0, a[1] + (m[1] + q[1]) * k); c.push(0, 0, 0, 0.42, 0, 0, 0, 0);
      });
      for (let i = 0; i < n; i++) { const a = first + 2 * i, d = first + 2 * ((i + 1) % n); idx.push(a, d, a + 1, d, d + 1, a + 1, a, a + 1, d, d, a + 1, d + 1); }
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, contactMaterial); m.renderOrder = 1;
  return m;
}

export function buildBasePlane() {
  const g = new THREE.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, surfaceMaterial('base', { vertexColors: false, color: C.ground }));
  m.renderOrder = -100; m.receiveShadow = true;
  return m;
}

function offset(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - ((b[1] - a[1]) / L) * d, p[1] + ((b[0] - a[0]) / L) * d];
  });
}
