import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBuildings } from './buildings.js';
import { buildSigns } from './signs.js';
import { buildWires } from './wires.js';
import { buildBalconies } from './balconies.js';
import { buildStuff } from './drobiazgi.js';
import { buildTrees } from './trees.js';
import { propMaterial } from './parts.js';
import { worldUniforms } from './shared.js';
import { buildFurniture, lampMaterial } from './furniture.js';
import { parkedCars } from './cars.js';
import { buildGround, buildBasePlane } from './ground.js';
import { buildStreet } from './street.js';
import { buildFountains } from './fountains.js';

// Buduje kafle od najbliższych gracza. Pierwsze od razu, reszta w porcjach po kilka ms, niezależnie od liczby klatek.
export class World {
  constructor(scene, city, { buildingMaterial, onTile = () => {} }) {
    this.scene = scene; this.city = city; this.material = buildingMaterial; this.onTile = onTile;
    this.queue = Object.keys(city.tiles); this.lods = [];
    scene.add(buildBasePlane(), parkedCars.group, ...buildFountains(city));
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
      for (const o of list) { o.updateMatrixWorld(true); o.traverse((q) => { q.matrixAutoUpdate = false; if (q.userData.lod) { q.boundingSphere ??= q.geometry.boundingSphere; this.lods.push(q); } }); this.scene.add(o); }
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
  // Po zbudowaniu miasta łączy nawierzchnie sąsiednich kafli (n × n) w jedną siatkę na warstwę.
  // Same nawierzchnie to ponad 700 wywołań rysowania; po połączeniu kilka razy mniej, a wygląd bez zmian.
  async joinGround(n = 3) {
    const blocks = new Map();
    for (const group of this.scene.children) {
      const at = /^kafel (-?\d+),(-?\d+)$/.exec(group.name); if (!at) continue;
      for (const m of group.children) {
        if (!m.isMesh || m.isInstancedMesh || m.userData.lod || !(m.renderOrder < 0 || m.renderOrder === 1)) continue;
        const key = `${Math.floor(at[1] / n)},${Math.floor(at[2] / n)}`, layer = `${m.renderOrder}|${m.material.uuid}`;
        if (!blocks.has(key)) blocks.set(key, new Map());
        const layers = blocks.get(key); if (!layers.has(layer)) layers.set(layer, []);
        layers.get(layer).push(m);
      }
    }
    for (const [key, layers] of blocks) {
      const out = new THREE.Group(); out.name = `nawierzchnie ${key}`; const old = [];
      for (const list of layers.values()) {
        const g = list.length > 1 && mergeGeometries(list.map((m) => m.geometry)); if (!g) continue;
        const m = new THREE.Mesh(g, list[0].material); m.name = list[0].name; m.renderOrder = list[0].renderOrder; m.receiveShadow = list[0].receiveShadow; m.matrixAutoUpdate = false;
        out.add(m); old.push(...list);
      }
      if (!old.length) continue;
      out.matrixAutoUpdate = false; this.scene.add(out);
      for (const m of old) { m.removeFromParent(); m.geometry.dispose(); }
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  buildTile(key) {
    const tile = this.city.tiles[key], group = new THREE.Group();
    group.name = `kafel ${key}`;
    group.add(...buildGround(tile));
    const { geometry: g, balconies, signs, stuff } = buildBuildings(tile);
    const more = [...buildSigns(signs, this.city.names ?? []), ...buildWires(tile)];
    if (more.length) group.add(...more);
    if (balconies.length) group.add(...buildBalconies(balconies));
    if (stuff.length) group.add(...buildStuff(stuff));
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
