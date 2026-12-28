// Składanie stacji Świętokrzyska w scenę. Podłącza się przez underground.add({ group, update, near }).
import * as THREE from 'three';
import { buildSwieto } from './swieto-build.js';
import { stationMaterial } from './metro-mesh.js';
import { furnish, m1Places, hallPlaces } from './metro-modele.js';
import { print } from './metro-print.js';
import { machines, steps } from './metro-view.js';
import { Boards } from './metro-print.js';
import { Trains } from './metro-trains.js';
import { szybaPod } from '../world/tworzywo.js';
import { buildM1 } from './swieto-m1.js';
import { buildM2, buildLink } from './swieto-m2.js';
import { MetroSim, current } from './metro-sim.js';
import { Passengers } from './metro-people.js';
import { ROUTES1, ROUTES2 } from './swieto-routes.js';
import { M1, M2, Y, M1P, M2P, M1RUNS, BANKS, HOLES, LINE1, LINE2 } from './swieto-plan.js';

export function createSwieto(scene) {
  const group = new THREE.Group(); group.name = 'metro Świętokrzyska'; const put = (o, name) => { o.name = `swieto ${name}`; o.matrixAutoUpdate = false; group.add(o); return o; };
  const { solid, glass, prints, shops } = buildSwieto(), sims = [new MetroSim(LINE1), new MetroSim(LINE2)], folk = scene ? [ROUTES1, ROUTES2].map((q, i) => new Passengers(scene, sims[i], q)) : [];
  current.more = sims; put(new THREE.Mesh(solid.build(), stationMaterial(M2)), 'antresola'); for (const F of [M1, M2]) put(furnish(F, hallPlaces(F)), 'wyposażenie');
  put(new THREE.Mesh(glass.build(), szybaPod({ vertexColors: true, opacity: 0.16, side: THREE.DoubleSide })), 'szkło').renderOrder = 4;
  prints.forEach((p, i) => put(p.mesh(print().t, 'druk'), `druk ${i + 1}`)); put(shops.mesh(), 'witryny');
  const ticks = sims.map((s) => machines(s, put)), small = group.children.filter((o) => !/antresola/.test(o.name)); // z ulicy drobiazgi pod ziemią widać tylko tuż przy zejściach
  // Każdy peron i łącznik to osobna grupa: z antresoli i z ulicy widać je tylko tuż przy schodach.
  const part = (name, frame) => { const g = new THREE.Group(); g.name = `swieto ${name}`; group.add(g); return { g, frame, into: (o, n) => { o.name = `swieto ${name} ${n}`; o.matrixAutoUpdate = false; g.add(o); return o; } }; };
  const platform = (q, built, runs, rail, sim, line) => {
    const { solid, prints: p, boards } = built, table = new Boards(); q.into(new THREE.Mesh(solid.build(), stationMaterial(q.frame)), 'peron'); q.into(p.mesh(print().t, 'druk'), 'druk'); q.into(boards.mesh(table.t, 'tablice'), 'tablice').material.customProgramCacheKey = () => 'metro druk';
    const esc = q.into(steps(runs), 'schody ruchome'), trains = new Trains(q.g, { frame: q.frame, rail, kierunki: [1, -1].map((d) => line.tracks.find((t) => t.dir === d).to) }); return (dt) => { esc.userData.time.value = (esc.userData.time.value + dt) % 3600; if (q.g.visible) { trains.update(sim); table.update(sim, line.tracks); } };
  };
  const one = part('peron M1', M1), two = part('peron M2', M2), link = part('łącznik', M1), _ = one.into(furnish(M1, m1Places()), 'wyposażenie'), run1 = platform(one, buildM1(), M1RUNS, M1P.rail, sims[0], LINE1), run2 = platform(two, buildM2(), BANKS.filter((b) => b.F === M2).flatMap((b) => b.runs), M2P.rail, sims[1], LINE2);
  { const l = buildLink(); link.into(new THREE.Mesh(l.solids[0].build(), stationMaterial(M1)), 'ściany'); link.into(new THREE.Mesh(l.solids[1].build(), stationMaterial(M2)), 'ściany M2'); l.prints.forEach((p, i) => link.into(p.mesh(print().t, 'druk'), `druk ${i + 1}`)); }
  const slide = link.into(steps(BANKS.filter((b) => b.F === M1).flatMap((b) => b.runs)), 'schody ruchome');
  function look(me) { // co widać z miejsca gracza
    const [s, t] = M1.ST(me.x, me.z), [u, v] = M2.ST(me.x, me.z), deep = me.y < Y.hall - 0.5, hall = me.y < -4 && !deep, on1 = deep && Math.abs(t) < 12 && s < 92, on2 = deep && u > -88 && v < 5.5 && v > -14;
    one.g.visible = (on1 && me.y > Y.link - 1) || (hall && Math.abs(t) < 12 && (Math.abs(s + 47) < 14 || Math.abs(s - 50) < 14)); two.g.visible = on2 || (hall && HOLES.some(([a, b, c, d]) => u > a - 14 && u < b + 9 && v > c - 9 && v < d + 9)); link.g.visible = on1 || (on2 && u < 30);
  }
  group.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  return { group, sims, folk, near: (me) => me.z < -230 && me.x > -40, update(dt, me) { sims.forEach((s, i) => { s.update(dt, me); ticks[i](); }); for (const f of folk) f.update(me); look(me); run1(dt); run2(dt); slide.userData.time.value = (slide.userData.time.value + dt) % 3600; for (const o of small) o.visible = me.y < 4; } };
}
