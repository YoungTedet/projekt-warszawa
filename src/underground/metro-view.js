// Składanie stacji Centrum w scenę: siatki, ruchome stopnie, skrzydełka bramek, windy, pociągi i tablice. Podłącza się przez underground.add({ group, update }).
import * as THREE from 'three';
import { buildStation } from './metro-build.js';
import { stationMaterial } from './metro-mesh.js';
import { choose } from './detale.js';
import { print, Boards } from './metro-print.js';
import { MetroSim, TRACKS, current } from './metro-sim.js';
import { Passengers } from './metro-people.js';
import { Trains, belowMaterial } from './metro-trains.js';
import { NOISE } from '../world/noise.js';
import { MALE, TEX_GLSL, MALE_GLSL, texUniforms, maleUniforms } from '../world/textures.js';
import { paint } from '../world/parts.js';
import { P, ST, along, across } from './metro-frame.js';
import { RUNS, FLAPS, LIFTS } from './metro-plan.js';

const STEP = 0.4; // głębokość stopnia schodów ruchomych

export function steps(runs = RUNS) { // jedna siatka instancji na wszystkie schody ruchome (też dworca); przesuwa je shader
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0.5, -0.5, 0), list = runs.filter((r) => r.dir), mats = [], move = [], m = new THREE.Matrix4();
  for (const r of list) {
    const n = Math.ceil(r.L / STEP), ux = (r.b[0] - r.a[0]) / r.L, uz = (r.b[1] - r.a[1]) / r.L, rise = (r.y1 - r.y0) / n, d = r.L / n;
    for (let i = 0; i < n; i++) { m.set(ux * d, 0, -uz * (r.w - 0.02), r.a[0] + ux * d * i, 0, rise + 0.1, 0, r.y0 + rise * (i + 0.5), uz * d, 0, ux * (r.w - 0.02), r.a[1] + uz * d * i, 0, 0, 0, 1); mats.push(m.clone()); move.push(ux * d, rise, uz * d, (r.dir * 0.55) / d); }
  }
  const o = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color: 0x6d6f71 }), mats.length); mats.forEach((q, i) => o.setMatrixAt(i, q)); box.setAttribute('aMove', new THREE.InstancedBufferAttribute(new Float32Array(move), 4));
  const time = { value: 0 }; o.material.onBeforeCompile = (sh) => {
    sh.uniforms.uRun = time; Object.assign(sh.uniforms, texUniforms, maleUniforms); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMove; uniform float uRun; varying vec3 vStep;').replace('#include <project_vertex>', `vStep = vec3(position.x, position.z, normal.y);
      vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); mvPosition.xyz += aMove.xyz * fract(uRun * aMove.w); mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
    sh.vertexShader = sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vStep;\n${NOISE}\n${TEX_GLSL}\n${MALE_GLSL}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vStep.yx * vec2(1., .4), dx = dFdx(p), dy = dFdy(p); diffuseColor.rgb *= maleSkin(${MALE.stal}, p, dx, dy, true, 1.3, 0.).x; // szlif wzdłuż jazdy
        float f = 1. - smoothstep(.3, .9, fwidth(vStep.y * 60.)); diffuseColor.rgb *= mix(.8, .62 + .5 * step(.5, fract(vStep.y * 60.)), f); if (vStep.z > .5 && (vStep.x < .1 || abs(vStep.y) > .465)) diffuseColor.rgb = vec3(.62, .45, .05); }`);
  };
  o.material.customProgramCacheKey = () => 'metro stopnie2'; o.computeBoundingSphere(); o.name = 'metro schody ruchome'; o.userData.time = time; return o;
}

export function createStation(scene) {
  const group = new THREE.Group(); group.name = 'metro Centrum'; group.userData.place = 'below';
  const { solid, glass, prints, boards, shops, parts } = buildStation(), sim = new MetroSim(), put = (o, name) => { o.name = name; o.matrixAutoUpdate = false; group.add(o); return o; };
  const stone = stationMaterial(), fit = parts.meshes(stone, 'metro wyposażenie'); put(new THREE.Mesh(solid.build(), stone), 'metro hala'); group.add(...fit);
  const pane = new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, shininess: 60, specular: 0x333333 }); put(new THREE.Mesh(glass.build(), pane), 'metro szkło').renderOrder = 4;
  put(prints.mesh(print().t, 'metro druk'), 'metro druk'); put(shops.mesh(), 'metro witryny'); const table = new Boards(), tb = put(boards.mesh(table.t, 'metro tablice'), 'metro tablice'); tb.material.customProgramCacheKey = () => 'metro druk';
  const esc = steps(); put(esc, esc.name); const deepOnly = new THREE.Group(); group.add(deepOnly); const trains = new Trains(deepOnly), M = new THREE.Matrix4();
  // Skrzydełka bramek: po dwa na przejście, chowają się w korpusy.
  const leaf = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.66, shininess: 60 }), FLAPS.length * 2); put(leaf, 'metro skrzydełka').renderOrder = 5; leaf.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const glassy = (f) => f.y < -5; // w tubach poziome ramiona kołowrotów, na antresoli czerwone szyby
  FLAPS.forEach((f, i) => { for (const k of [0, 1]) leaf.setColorAt(i * 2 + k, new THREE.Color(glassy(f) ? 0xd84a3e : 0x9da1a4)); });
  const flap = (f, i) => { const h = glassy(f) ? 0.62 : 0.045, yy = glassy(f) ? 0.62 : 0.92, u = f.axis === 's' ? along(f.s) : across(f.s), v = f.axis === 's' ? across(f.s) : along(f.s), w = f.w / 2; for (const k of [0, 1]) { const d = (k ? 1 : -1) * (w / 2 + f.open * w * 0.94); M.set(u[0] * 0.035, 0, v[0] * (w - 0.015), f.x + v[0] * d, 0, h, 0, f.y + yy, u[1] * 0.035, 0, v[1] * (w - 0.015), f.z + v[1] * d, 0, 0, 0, 1); leaf.setMatrixAt(i * 2 + k, M); } };
  FLAPS.forEach(flap); leaf.computeBoundingSphere(); const wasFlap = FLAPS.map((f) => f.open);
  // Windy: kabiny (podłoga i sufit ze światłem) oraz skrzydła drzwi.
  const cab = new THREE.InstancedMesh(paint(new THREE.BoxGeometry(1, 1, 1), ...new THREE.Color(0x8d9093).toArray()), belowMaterial(), LIFTS.length * 3), stops = LIFTS.flatMap((l) => l.stops.map((q) => ({ l, q }))), door = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhongMaterial({ color: 0xa9b4b6, transparent: true, opacity: 0.5, shininess: 60 }), stops.length * 2);
  put(cab, 'metro windy'); put(door, 'metro drzwi wind').renderOrder = 5; cab.frustumCulled = door.frustumCulled = false; for (const o of [cab, door]) o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const place = (o, i, s, t, y, ds, h, dt) => { const [x, z] = P(s, t), u = along(s), v = across(s); M.set(u[0] * ds, 0, v[0] * dt, x, 0, h, 0, y, u[1] * ds, 0, v[1] * dt, z, 0, 0, 0, 1); o.setMatrixAt(i, M); };
  const lifts = () => {
    sim.lifts.forEach((q, i) => { const { l } = q, ds = l.s[1] - l.s[0] - 0.2, dt = l.t[1] - l.t[0] - 0.2, [s, t] = l.mid; place(cab, i * 3, s, t, q.y - 0.06, ds, 0.12, dt); place(cab, i * 3 + 1, s, t, q.y + 2.45, ds, 0.1, dt); place(cab, i * 3 + 2, s, l.t[0] + 0.14, q.y + 0.95, ds, 0.06, 0.05); });
    stops.forEach(({ l, q }, i) => { for (const k of [-1, 1]) place(door, i * 2 + (k + 1) / 2, q.s, l.mid[1] + k * (0.3 + (q.open ?? 0) * 0.56), q.y + 1.1, 0.04, 2.18, 0.59); }); cab.instanceMatrix.needsUpdate = door.instanceMatrix.needsUpdate = true;
  }; lifts();
  const small = group.children.filter((o) => /szkło|druk|witryny|tablice|ruchome|skrzydełka|wind/.test(o.name)); // z ulicy widać je tylko tuż przy zejściach
  let deep = false, y0 = ''; const folk = scene && new Passengers(scene, sim); current.sim = sim;
  const update = (dt, me) => { // rusza także na powierzchni, żeby tablice i pociągi były zgodne po zejściu; siatki tylko gdy je widać
    sim.update(dt, me); esc.userData.time.value = (esc.userData.time.value + dt) % 3600; deep = me.y < -0.3 || group.visible; if (!deep) return; choose(fit, me); folk?.update(me); deepOnly.visible = me.y < -5; { const s = me.y < -0.5 ? 125 : ST(me.x, me.z)[0], near = Math.min(Math.abs(s - 125), Math.abs(s + 45), Math.abs(s - 40)) < 32; for (const o of small) o.visible = near; } // z ulicy i patelni peronu nie widać
    trains.update(sim); table.update(sim, TRACKS); let moved = false; FLAPS.forEach((f, i) => { if (Math.abs(f.open - wasFlap[i]) > 1e-3) { wasFlap[i] = f.open; flap(f, i); moved = true; } }); if (moved) leaf.instanceMatrix.needsUpdate = true;
    const key = sim.lifts.map((q) => q.y.toFixed(3) + q.door.toFixed(2)).join(); if (key !== y0) { y0 = key; lifts(); }
  };
  group.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  return { group, sim, update };
}
