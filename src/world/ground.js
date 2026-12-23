import * as THREE from 'three';
import earcut from 'earcut';
import { MeshBuilder, ribbon, plate, polygon } from './geometry.js';
import { unpack } from '../data/load.js';

// Cała nawierzchnia leży na y = 0 i nie zapisuje głębi. O tym, co jest na wierzchu,
// decyduje wyłącznie kolejność rysowania, więc warstwy nie mogą migotać.
const LAYERS = ['parking', 'grass', 'plaza', 'path', 'minorCurb', 'minor', 'curb', 'road', 'cycle', 'water', 'trackBed', 'rail', 'marks', 'zebra'];
const C = Object.fromEntries(Object.entries({
  ground: '#a8a49b', grass: '#6f8f4e', pitch: '#8c7a5c', plaza: '#bdb6a8', parking: '#77777a', path: '#c3beb4', curb: '#d0ccc3',
  road: '#4c4e52', cycle: '#94604f', water: '#4f7f95', trackBed: '#8b8781', rail: '#3d3e42', mark: '#e6e6e0',
}).map(([k, v]) => [k, new THREE.Color(v)]));
const AREA = { grass: ['grass', C.grass], pitch: ['grass', C.pitch], plaza: ['plaza', C.plaza], parking: ['parking', C.parking], water: ['water', C.water] };

export const groundMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false });

export function buildGround(tile) {
  const L = Object.fromEntries(LAYERS.map((k) => [k, new MeshBuilder()]));
  for (const a of tile.areas) { const [k, c] = AREA[a.k]; polygon(L[k], earcut, a.r.map(unpack), 0, c); }
  for (const p of tile.paths) ribbon(L[p.k === 'c' ? 'cycle' : 'path'], unpack(p.p), p.w / 100, p.k === 'c' ? C.cycle : C.path);
  for (const r of tile.roads) {
    const pts = unpack(r.p), w = r.w / 100;
    ribbon(L[r.m ? 'minorCurb' : 'curb'], pts, w + 0.5, C.curb);
    ribbon(L[r.m ? 'minor' : 'road'], pts, w, C.road);
  }
  for (const r of tile.rails) {
    const pts = unpack(r);
    ribbon(L.trackBed, pts, 2.7, C.trackBed);
    for (const s of [-0.7175, 0.7175]) ribbon(L.rail, offset(pts, s), 0.09, C.rail, false);
  }
  for (let i = 0; i < tile.marks.length; i += 3) plate(L.marks, tile.marks[i] / 100, tile.marks[i + 1] / 100, tile.marks[i + 2] / 1000, 3, 0.14, C.mark);
  for (let i = 0; i < tile.zebra.length; i += 3) plate(L.zebra, tile.zebra[i] / 100, tile.zebra[i + 1] / 100, tile.zebra[i + 2] / 1000, 0.5, 4, C.mark);
  const out = [];
  LAYERS.forEach((k, i) => {
    const g = L[k].build();
    if (!g) return;
    const m = new THREE.Mesh(g, groundMaterial);
    m.renderOrder = -50 + i; m.receiveShadow = true;
    out.push(m);
  });
  return out;
}

export function buildBasePlane() {
  const g = new THREE.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: C.ground, depthWrite: false }));
  m.renderOrder = -100; m.receiveShadow = true;
  return m;
}

function offset(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - ((b[1] - a[1]) / L) * d, p[1] + ((b[0] - a[0]) / L) * d];
  });
}
