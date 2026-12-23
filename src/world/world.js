import * as THREE from 'three';
import { buildBuildings } from './buildings.js';
import { buildGround, buildBasePlane } from './ground.js';

// Buduje kafle od najbliższych gracza. Pierwsze od razu, reszta w porcjach po kilka ms, niezależnie od liczby klatek.
export class World {
  constructor(scene, city, { skipGroups = new Set(), buildingMaterial }) {
    this.scene = scene; this.city = city; this.skip = skipGroups; this.material = buildingMaterial;
    this.queue = Object.keys(city.tiles);
    scene.add(buildBasePlane());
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
    const g = buildBuildings(tile, this.skip);
    if (g) { const m = new THREE.Mesh(g, this.material); m.castShadow = m.receiveShadow = true; group.add(m); }
    group.traverse((o) => { o.matrixAutoUpdate = false; });
    this.scene.add(group);
  }
}
