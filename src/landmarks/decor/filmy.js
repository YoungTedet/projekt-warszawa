// Rysunek rzeczy z ../filmy.js.
import { Carver } from './rzezbiarz.js';
import { MeshBuilder } from '../../world/geometry.js';
import { markGround } from '../../world/grass.js';
import { glaz } from './palac-plac.js';
import { GLAZY } from '../filmy.js';

const BEZ = [[0.44, 0.38, 0.30], [0.47, 0.44, 0.39], [0.40, 0.33, 0.25]]; // jasnobrązowe i szare
export function filmy({ propMaterial }) {
  const q = new MeshBuilder(true); GLAZY.forEach((g, i) => glaz(q, g, 0, g, g.ziarno, false, BEZ[i % 3], 0.35)); const c = new Carver(); c.mb = q; const m = c.mesh(propMaterial);
  m.name = 'głazy w rabatach'; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at: 140, near: m.geometry, far: null }; markGround({ grass: [], lines: [], beds: [], cover: GLAZY.map((g) => [g.ring.map(([u, v]) => g.w(u, v))]) }); return [m];
}
