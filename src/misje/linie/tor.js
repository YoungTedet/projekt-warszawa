// Tor wyzwania w świecie gry (wybór Tadeusza): cienka linia pokazuje cały przejazd, a kropki miejsca na triki. Barwa mówi o trudności: zielona łatwe, żółta średnie, czerwona trudne (TRUD w skate/spots.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const GRUBOSC = 0.022, KROPKA = 0.15, NAD = 0.03, { hypot } = Math;
// Rurka o czterech bokach wzdłuż punktów: na ziemi czyta się jak kreska, a w locie jak łuk.
function kreska(p) {
  const n = p.length, V = [], I = []; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], L = hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / L, nz = (b[0] - a[0]) / L, [x, y, z] = p[i]; V.push(x + nx * GRUBOSC, y + NAD, z + nz * GRUBOSC, x, y + NAD + GRUBOSC, z, x - nx * GRUBOSC, y + NAD, z - nz * GRUBOSC, x, y + NAD - GRUBOSC, z); if (i) for (let k = 0; k < 4; k++) { const q = (i - 1) * 4, r = i * 4, l = (k + 1) % 4; I.push(q + k, r + k, q + l, q + l, r + k, r + l); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); return g;
}
export function siatkaToru({ p, kropki }, trud, nazwa, TRUD) {
  const czyste = (g) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g; }, g = mergeGeometries([kreska(p), ...kropki.map(([x, y, z]) => czyste(new THREE.CircleGeometry(KROPKA, 20).rotateX(-Math.PI / 2)).translate(x, y + NAD + 0.012, z))]);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: TRUD[trud].barwa, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.name = `tor: ${nazwa}`; m.renderOrder = 2; m.visible = false; return m;
}
