// Drobne zwieńczenia wież: maszt i krążki Varso, maszt Marriotta, maszt Rondo 1, urządzenia na dachu Warsaw Financial Center.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box } from '../../world/parts.js';

export default function wieze({ propMaterial }) {
  const parts = [], tube = (r0, r1, y0, y1, x, z, c, n = 8) => parts.push(paint(new THREE.CylinderGeometry(r1, r0, y1 - y0, n).translate(x, (y0 + y1) / 2, z), ...c));
  const STEEL = [0.52, 0.54, 0.56], RED = [0.62, 0.09, 0.07], WHITE = [0.80, 0.80, 0.79];
  // Marriott / LIM: biało-czerwona kratownica na dachu, do 170 m.
  const [lx, lz] = [-81, 457];
  parts.push(paint(box(9, 4, 7, lx, 142, lz), 0.30, 0.31, 0.31));
  for (let i = 0; i < 6; i++) tube(0.85 - i * 0.12, 0.85 - (i + 1) * 0.12, 144 + i * 4.4, 144 + (i + 1) * 4.4, lx, lz, i % 2 ? WHITE : RED, 4);
  for (const y of [146, 151, 157]) tube(1.7, 1.7, y, y + 0.35, lx, lz, WHITE, 10);
  // Rondo 1: biało-czerwony maszt do 192 m obok maszynowni w ciemnej blasze.
  parts.push(paint(box(9, 6, 7, -441, 162, -114), 0.17, 0.18, 0.19), paint(box(1.2, 5, 12, -431, 161.5, -106), 0.17, 0.18, 0.19));
  for (let i = 0; i < 9; i++) tube(0.42 - i * 0.03, 0.39 - i * 0.03, 159 + i * 3.67, 159 + (i + 1) * 3.67, -435, -110, i % 2 ? RED : WHITE, 6);
  // Warsaw Financial Center: płaski dach z niskimi stelażami i krótkimi antenami.
  for (let i = 0; i < 6; i++) { const x = -322 + i * 5; parts.push(paint(box(3.4, 1.8, 3, x, 145, -186 + (i % 2) * 5), 0.42, 0.43, 0.43)); tube(0.07, 0.05, 144, 149 + (i % 3), x + 2.2, -180, STEEL, 4); }
  parts.push(paint(box(30, 0.12, 0.12, -309, 146.6, -180), ...STEEL), paint(box(30, 0.12, 0.12, -309, 145.4, -180), ...STEEL));
  // Varso: poprzeczki i drabinka masztu, żeby z bliska nie był gładkim walcem.
  const [vx, vz] = [-398.4, 349.7];
  for (let y = 262; y < 306; y += 2.2) { const r = 0.95 - ((y - 260) / 50) * 0.45; parts.push(paint(new THREE.TorusGeometry(r, 0.05, 4, 10).rotateX(Math.PI / 2).translate(vx, y, vz), ...STEEL)); }
  const m = new THREE.Mesh(mergeGeometries(parts), propMaterial); m.castShadow = m.receiveShadow = true; m.name = 'zwieńczenia wież';
  return [m];
}
