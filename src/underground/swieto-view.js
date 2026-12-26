// Składanie stacji Świętokrzyska w scenę. Podłącza się przez underground.add({ group, update, near }).
import * as THREE from 'three';
import { buildSwieto } from './swieto-build.js';
import { stationMaterial } from './metro-mesh.js';
import { print } from './metro-print.js';
import { machines, steps } from './metro-view.js';
import { Boards } from './metro-print.js';
import { Trains } from './metro-trains.js';
import { buildM1 } from './swieto-m1.js';
import { MetroSim } from './metro-sim.js';
import { M1, M2, Y, M1P, M1RUNS, LINE1, LINE2 } from './swieto-plan.js';

export function createSwieto() {
  const group = new THREE.Group(); group.name = 'metro Świętokrzyska'; const put = (o, name) => { o.name = `swieto ${name}`; o.matrixAutoUpdate = false; group.add(o); return o; };
  const { solid, glass, prints, shops } = buildSwieto(), sims = [new MetroSim(LINE1), new MetroSim(LINE2)];
  put(new THREE.Mesh(solid.build(), stationMaterial(M2)), 'antresola');
  put(new THREE.Mesh(glass.build(), new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, shininess: 60, specular: 0x333333 })), 'szkło').renderOrder = 4;
  prints.forEach((p, i) => put(p.mesh(print().t, 'druk'), `druk ${i + 1}`)); put(shops.mesh(), 'witryny');
  const ticks = sims.map((s) => machines(s, put)), small = group.children.filter((o) => !/antresola/.test(o.name)); // z ulicy drobiazgi pod ziemią widać tylko tuż przy zejściach
  // Peron M1: osobna grupa, z antresoli i z ulicy niewidoczna poza okolicą schodów.
  const deep = new THREE.Group(); deep.name = 'swieto peron M1'; group.add(deep); const into = (o, name) => { o.name = `swieto M1 ${name}`; o.matrixAutoUpdate = false; deep.add(o); return o; }, m1 = buildM1(), table = new Boards();
  into(new THREE.Mesh(m1.solid.build(), stationMaterial(M1)), 'peron'); into(m1.prints.mesh(print().t, 'druk'), 'druk'); const tb = into(m1.boards.mesh(table.t, 'tablice'), 'tablice'); tb.material.customProgramCacheKey = () => 'metro druk';
  const esc = steps(M1RUNS); into(esc, 'schody ruchome'); const trains = new Trains(deep, { frame: M1, rail: M1P.rail });
  const shown = (me) => { if (me.y > -4) return false; const [s, t] = M1.ST(me.x, me.z); return me.y < Y.hall - 0.5 || (Math.abs(t) < 12 && (Math.abs(s + 47) < 14 || Math.abs(s - 50) < 14)); };
  group.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  return { group, sims, near: (me) => me.z < -230 && me.x > -40, update(dt, me) { sims.forEach((s, i) => { s.update(dt, me); ticks[i](); }); esc.userData.time.value = (esc.userData.time.value + dt) % 3600; deep.visible = shown(me); if (deep.visible) { trains.update(sims[0]); table.update(sims[0], LINE1.tracks); } for (const o of small) o.visible = me.y < 4; } };
}
