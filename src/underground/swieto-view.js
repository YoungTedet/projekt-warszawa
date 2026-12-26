// Składanie stacji Świętokrzyska w scenę. Podłącza się przez underground.add({ group, update, near }).
import * as THREE from 'three';
import { buildSwieto } from './swieto-build.js';
import { stationMaterial } from './metro-mesh.js';
import { print } from './metro-print.js';
import { machines } from './metro-view.js';
import { MetroSim } from './metro-sim.js';
import { M2, LINE1, LINE2 } from './swieto-plan.js';

export function createSwieto() {
  const group = new THREE.Group(); group.name = 'metro Świętokrzyska'; const put = (o, name) => { o.name = `swieto ${name}`; o.matrixAutoUpdate = false; group.add(o); return o; };
  const { solid, glass, prints, shops } = buildSwieto(), sims = [new MetroSim(LINE1), new MetroSim(LINE2)];
  put(new THREE.Mesh(solid.build(), stationMaterial(M2)), 'antresola');
  put(new THREE.Mesh(glass.build(), new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, shininess: 60, specular: 0x333333 })), 'szkło').renderOrder = 4;
  prints.forEach((p, i) => put(p.mesh(print().t, 'druk'), `druk ${i + 1}`)); put(shops.mesh(), 'witryny');
  const ticks = sims.map((s) => machines(s, put)), small = group.children.filter((o) => !/antresola/.test(o.name)); // z ulicy drobiazgi pod ziemią widać tylko tuż przy zejściach
  group.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  return { group, sims, near: (me) => me.z < -230 && me.x > -40, update(dt, me) { sims.forEach((s, i) => { s.update(dt, me); ticks[i](); }); for (const o of small) o.visible = me.y < 4; } };
}
