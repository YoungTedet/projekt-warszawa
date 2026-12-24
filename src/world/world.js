import * as THREE from 'three';
import { buildBuildings } from './buildings.js';
import { buildSigns } from './signs.js';
import { buildWires } from './wires.js';
import { buildBalconies } from './balconies.js';
import { buildTrees } from './trees.js';
import { propMaterial } from './parts.js';
import { worldUniforms } from './shared.js';
import { buildFurniture, lampMaterial } from './furniture.js';
import { parkedCars } from './cars.js';
import { buildGround, buildBasePlane } from './ground.js';
import { buildStreet } from './street.js';

// Buduje kafle od najbliższych gracza. Pierwsze od razu, reszta w porcjach po kilka ms, niezależnie od liczby klatek.
export class World {
  constructor(scene, city, { buildingMaterial, onTile = () => {} }) {
    this.scene = scene; this.city = city; this.material = buildingMaterial; this.onTile = onTile;
    this.queue = Object.keys(city.tiles); this.lods = [];
    scene.add(buildBasePlane(), parkedCars.group);
  }
  sortFrom(x, z) {
    const T = this.city.tileSize;
    const d = (k) => { const [i, j] = k.split(',').map(Number); return Math.hypot((i + 0.5) * T - x, (j + 0.5) * T - z); };
    this.queue.sort((a, b) => d(a) - d(b));
  }
  step(n = 1) {
    while (n-- > 0 && this.queue.length) this.buildTile(this.queue.shift());
    return this.queue.length === 0;
  }
  // Daleki plan: uproszczone drzewa, ukryte auta. Zwraca true, gdy coś się zmieniło.
  updateLod(x, y, z) {
    let changed = parkedCars.update(x, y, z);
    for (const o of this.lods) {
      const { at, near, far, gone } = o.userData.lod, s = o.boundingSphere, d = Math.hypot(s.center.x - x, y, s.center.z - z) - s.radius;
      const close = d < at, g = close ? near : gone && d > gone ? null : far;
      if (o.visible !== !!g || (g && o.geometry !== g)) { o.visible = !!g; if (g) o.geometry = g; changed = true; }
    }
    return changed;
  }
  // Detale landmarków dochodzą po kaflach, każdy osobno, żeby nie blokować ruchu.
  async decorate() {
    const { DECOR } = await import('../landmarks/decor/index.js');
    for (const make of DECOR) {
      const list = make({ facadeMaterial: this.material, propMaterial, lampMaterial, worldUniforms });
      for (const o of list) { o.updateMatrixWorld(true); o.traverse((q) => { q.matrixAutoUpdate = false; }); this.scene.add(o); }
      this.onTile();
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  // Dobudowuje resztę w tle, nie zajmując wątku dłużej niż `budget` ms naraz.
  stream(budget = 6) {
    return new Promise((done) => {
      const run = () => {
        const t0 = performance.now();
        while (performance.now() - t0 < budget) if (this.step(1)) return done();
        setTimeout(run, 4);
      };
      run();
    });
  }
  buildTile(key) {
    const tile = this.city.tiles[key], group = new THREE.Group();
    group.name = `kafel ${key}`;
    group.add(...buildGround(tile));
    const { geometry: g, balconies, signs } = buildBuildings(tile);
    const more = [...buildSigns(signs, this.city.names ?? []), ...buildWires(tile)];
    if (more.length) group.add(...more);
    if (balconies.length) group.add(...buildBalconies(balconies));
    if (g) { const m = new THREE.Mesh(g, this.material); m.castShadow = m.receiveShadow = true; group.add(m); }
    const extras = [...buildFurniture(tile), ...buildStreet(tile, this.city.streets)];
    if (extras.length) group.add(...extras);
    const trees = buildTrees(tile, key);
    if (trees) group.add(trees);
    group.traverse((o) => { o.matrixAutoUpdate = false; });
    group.traverse((o) => { if (o.userData.lod) this.lods.push(o); });
    this.scene.add(group);
    this.onTile(group);
  }
}
