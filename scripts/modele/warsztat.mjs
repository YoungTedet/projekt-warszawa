// node scripts/modele/warsztat.mjs <folder z klonami polyhaven-models-*> <folder z obrazami od warsztat.py> [plan | scenografia | baked | hotel | zaplecze] → public/modele/warsztat.glb, plan.glb, scenografia.glb (sprzęt i scenografia filmu, src/misje/statysta) albo baked.glb (śniadaniownia, src/landmarks/baked.js)
// Wyposażenie sklepu z częściami (src/misje/auto/sklep.js) i narzędzia, wszystko CC0 z polyhaven.com; autorzy: docs/modele.md. Jeden plik, każdy model to osobna siatka z własnym materiałem.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { clean, simplify, tris, joined } from '../auta/narzedzia.mjs';

const [, , M, I, PLIK = 'warsztat'] = process.argv;
// bok: obraz w pikselach, cel: trójkąty, wez: tylko części o takich nazwach, k: skala, bez: pomijany drugi materiał (szkło, klosz), z: folder z modelem i obrazami, gdy nazwa jest inna, jako: nazwa w pliku, m: numer materiału (gdy model ma ich kilka; razem z `z` i własnym `bok`), części jednego modelu mają wspólny środek: ten z części, która jest na liście pierwsza
const LISTY = { warsztat: {
  steel_frame_shelves_01: { bok: 512, cel: 2200, k: 0.1 },
  worn_metal_rack: { bok: 512, cel: 2200 },
  CashRegister_01: { bok: 512, cel: 3400 },
  metal_toolbox: { bok: 512, cel: 2200 },
  metal_tool_chest: { bok: 512, cel: 3200 },
  oil_tin: { bok: 512, cel: 1100 },
  lubricant_spray: { bok: 256, cel: 1300 },
  plastic_jerrycan: { bok: 512, cel: 1900 },
  small_oil_can_01: { bok: 256, cel: 2200 },
  rusted_wheel_rim_01: { bok: 512, cel: 2800 },
  rusted_wheel_rim_02: { bok: 512, cel: 2800 },
  bench_vice_01: { bok: 512, cel: 2000 },
  mounted_fluorescent_lights: { bok: 256, cel: 1700 },
  combination_wrench: { bok: 512, cel: 1300 },
  adjustable_wrench: { bok: 256, cel: 1500 },
  boombox: { bok: 512, cel: 3400 },
  industrial_storage_cart: { bok: 512, cel: 3800 },
  metal_office_desk: { bok: 512, cel: 3600 },
  metal_stool_02: { bok: 256, cel: 1800 },
  plastic_crate_01: { bok: 256, cel: 2600 },
  tire_pump: { bok: 256, cel: 1700 },
}, plan: {
  Megaphone_01: { bok: 512, cel: 2600 },
  vintage_video_camera: { bok: 512, cel: 4200 },
  folding_wooden_stool: { bok: 256, cel: 1400 },
  portable_searchlight: { bok: 512, cel: 2200 },
}, scenografia: {
  vintage_electric_kettle: { bok: 512, cel: 2600 },
  ArmChair_01: { bok: 512, cel: 3200 },
  Television_01: { bok: 512, cel: 1900 },
  hand_truck: { bok: 512, cel: 2400 },
  WetFloorSign_01: { bok: 256, cel: 400 },
  portable_generator: { bok: 512, cel: 3400 },
  flood_lights: { bok: 512, cel: 4200, wez: /standing_double_a/ },
  croissant: { bok: 256, cel: 700 },
  plastic_thermos: { bok: 256, cel: 1400 },
  strawberry_chocolate_cake: { bok: 256, cel: 1500 },
  tea_set_01: { bok: 256, cel: 900, wez: /cup_small_01/ },
  clipboard: { bok: 256, cel: 1200 },
  vintage_suitcase: { bok: 512, cel: 2400 },
  wooden_crate_02: { bok: 512, cel: 1500 },
  painted_wooden_table: { bok: 512, cel: 700 },
  ornate_mirror_01: { bok: 512, cel: 2600 },
}, baked: {
  painted_wooden_chair_01: { bok: 512, cel: 1500 },
  croissant: { bok: 512, cel: 1500 },
  carrot_cake: { bok: 512, cel: 1700 },
  jug_01: { bok: 256, cel: 900 },
  ceramic_vase_01: { bok: 256, cel: 700 },
  wooden_cutting_board: { bok: 512, cel: 500 },
  lemon: { bok: 256, cel: 350 },
  tea_set_01: { bok: 512, cel: 900, wez: /cup_small_01$/, jako: 'filizanka' },
  talerz: { z: 'tea_set_01', cel: 700, k: 1.35, wez: /plate_large_circular_03$/ },
  spodek: { z: 'tea_set_01', cel: 400, wez: /saucer_circular_03$/ },
}, hotel: {
  sofa_02: { bok: 512, cel: 2700 },
  mid_century_lounge_chair: { bok: 512, cel: 3400 },
  coffee_table_round_01: { bok: 512, cel: 1500 },
  side_table_tall_01: { bok: 256, cel: 1500 },
  ClassicConsole_01: { bok: 512, cel: 3200 },
  ClassicNightstand_01: { bok: 512, cel: 1500 },
  modern_wooden_cabinet: { bok: 512, cel: 2600 },
  dining_chair_02: { bok: 512, cel: 2400 },
  Chandelier_01: { bok: 512, cel: 9000 },
  zyrandol_klosze: { bok: 256, z: 'Chandelier_01', m: 1, cel: 2600 },
  hanging_industrial_lamp: { bok: 512, cel: 2600 },
  industrial_wall_lamp: { bok: 256, cel: 2400 },
  brass_vase_01: { bok: 256, cel: 1500 },
  brass_vase_03: { bok: 256, cel: 1200 },
  obraz1_rama: { bok: 256, z: 'fancy_picture_frame_01', cel: 900 },
  obraz1: { bok: 512, z: 'fancy_picture_frame_01', m: 1, cel: 50 },
  obraz2_rama: { bok: 256, z: 'hanging_picture_frame_02', m: 1, cel: 1000 },
  obraz2: { bok: 512, z: 'hanging_picture_frame_02', cel: 50 },
  throw_pillows_01: { bok: 512, cel: 1400 },
  television_02: { bok: 512, cel: 2300 },
  electric_stove: { bok: 512, cel: 4200 },
  brass_pot_01: { bok: 256, cel: 1400 },
  pot_enamel_01: { bok: 256, cel: 1400 },
  long_life_food: { bok: 512, cel: 1800 },
  metal_trash_can: { bok: 512, cel: 2600, wez: /^metal_trash_can(_lid|_handle_\w+)?$/ },
  industrial_pastic_container: { bok: 512, cel: 2200 },
  power_box_01: { bok: 512, cel: 4200 },
  utility_box_01: { bok: 512, cel: 1800 },
  rura_zawor: { bok: 512, z: 'modular_industrial_pipes_01', cel: 2600 },
  rura_prosta: { bok: 512, z: 'modular_industrial_pipes_01', m: 1, cel: 1800 },
  fire_alarm: { bok: 256, cel: 900 },
  all_purpose_cleaner: { bok: 256, cel: 1000 },
  multi_cleaner_5_litre: { bok: 256, cel: 1000 },
  binder_notebook: { bok: 256, cel: 1500 },
  retro_multimeter: { bok: 512, cel: 3000 },
  radio_wojskowe: { bok: 512, z: 'vintage_radio_transceiver', cel: 5200, wez: /transceiver(_dial)?$/ },
  mikrofon: { bok: 512, z: 'vintage_radio_transceiver', m: 1, cel: 2600, wez: /microphone$/ },
  CoffeeCart_01: { bok: 512, cel: 3600 },
  wozek_kawa: { bok: 512, z: 'CoffeeCart_01', m: 1, cel: 5200 },
  marble_bust_01: { bok: 256, cel: 2200 },
  roslina2_donica: { bok: 256, z: 'potted_plant_02', cel: 1800 },
}, zaplecze: {
  latarka: { bok: 256, z: 'small_plastic_torch', m: 0, cel: 1500 },
  metal_tool_chest: { bok: 512, cel: 3200 },
  old_military_compressor: { bok: 512, cel: 5200 },
  drill_press_01: { bok: 512, cel: 4600 },
  ladder_sectioned_01: { bok: 256, cel: 2600 },
  pipe_wrench: { bok: 256, cel: 1100 },
  caged_hanging_light: { bok: 256, cel: 3200 },
  security_camera_02: { bok: 256, cel: 1800 },
  utility_box_02: { bok: 512, cel: 1800 },
  Barrel_01: { bok: 512, cel: 1400 },
  Barrel_02: { bok: 512, cel: 1800 },
  barrel_03: { bok: 512, cel: 1400 },
  cement_bag: { bok: 512, cel: 1200 },
  metal_jerrycan: { bok: 512, cel: 1800 },
  trashbag: { bok: 512, cel: 2200 },
  tool_cart: { bok: 512, cel: 3200 },
  worn_metal_rack: { bok: 512, cel: 2200 },
  bench_vice_01: { bok: 512, cel: 2000 },
  drawer_cabinet: { bok: 512, cel: 1900 },
  rubber_boots: { bok: 256, cel: 1500 },
  hand_truck: { bok: 512, cel: 2400 },
  vintage_electric_kettle: { bok: 256, cel: 2200 },
  metal_office_desk: { bok: 512, cel: 3200 },
} }, LISTA = LISTY[PLIK];
const ROZMIAR = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, TAB = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
function wczytaj(nazwa, wez, mat = 0) {
  const dom = readdirSync(M).map((d) => `${M}/${d}/${nazwa}/1k`).find(existsSync), J = JSON.parse(readFileSync(`${dom}/${readdirSync(dom).find((f) => f.endsWith('.gltf'))}`)), B = J.buffers.map((b) => readFileSync(`${dom}/${b.uri}`));
  const tab = (i) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = TAB[a.componentType], n = ROZMIAR[a.type], b = B[v.buffer], o = b.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), krok = v.byteStride ?? n * T.BYTES_PER_ELEMENT, out = new T(n * a.count); for (let k = 0; k < a.count; k++) out.set(new T(b.buffer.slice(o + k * krok, o + k * krok + n * T.BYTES_PER_ELEMENT)), k * n); return out; };
  const l = [], idz = (nr, m0) => { const n = J.nodes[nr], m = n.matrix ? new THREE.Matrix4().fromArray(n.matrix) : new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1]))); m.premultiply(m0);
    if (n.mesh !== undefined && (!wez || wez.test(n.name))) for (const p of J.meshes[n.mesh].primitives) { if ((p.material ?? 0) !== mat) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(tab(p.attributes.POSITION), 3)); g.setAttribute('normal', new THREE.BufferAttribute(tab(p.attributes.NORMAL), 3)); g.setAttribute('uv', new THREE.BufferAttribute(tab(p.attributes.TEXCOORD_0), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(tab(p.indices)), 1)); l.push(clean(g, true).applyMatrix4(m)); }
    for (const k of n.children ?? []) idz(k, m); };
  for (const n of J.scenes[J.scene ?? 0].nodes) idz(n, new THREE.Matrix4()); return l.length > 1 ? joined(l) : l[0];
}
const SRODEK = {}, MAT = {}, czesci = [], widoki = [], dostep = [], siatki = [], wezly = [], obrazy = [], faktury = [], materialy = []; let at = 0;
const widok = (buf, target) => { const p = (4 - (buf.length % 4)) % 4; czesci.push(buf, Buffer.alloc(p)); widoki.push({ buffer: 0, byteOffset: at, byteLength: buf.length, ...(target ? { target } : {}) }); at += buf.length + p; return widoki.length - 1; };
const dane = (T, tab, typ, extra = {}) => { const a = T.from(tab), ct = { Int16Array: 5122, Int8Array: 5120, Uint16Array: 5123, Uint32Array: 5125, Float32Array: 5126 }[T.name], n = ROZMIAR[typ]; dostep.push({ bufferView: widok(Buffer.from(a.buffer), typ === 'SCALAR' ? 34963 : 34962), componentType: ct, count: a.length / n, type: typ, ...extra }); return dostep.length - 1; };
for (const [nazwa, o] of Object.entries(LISTA)) {
  const full = wczytaj(o.z ?? nazwa, o.wez, o.m); if (o.k) full.scale(o.k, o.k, o.k); let q = Math.min(1, o.cel / tris(full)), g = full; for (let i = 0; i < 12 && q < 1; i++) { g = simplify(full.clone(), q, 0.04, { lock: false }); if (tris(g) < o.cel * 1.15) break; q *= 0.85; }
  g.computeBoundingBox(); const wsp = o.z && o.m !== undefined || Object.values(LISTA).some((q) => q.z === nazwa && q.m), b = wsp || (o.z && o.bok) ? (SRODEK[o.z ?? nazwa] ??= g.boundingBox.clone()) : g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.computeBoundingBox();
  const P = g.attributes.position.array, max = P.reduce((m, v) => Math.max(m, Math.abs(v)), 0), N = g.attributes.normal.array, n = P.length / 3, B = g.boundingBox, n4 = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) n4[i * 4 + k] = Math.round(N[i * 3 + k] * 127); // bajt zapasu, bo wiersze muszą być podzielne przez cztery
  const p4 = new Int16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p4[i * 4 + k] = Math.round((P[i * 3 + k] / max) * 32767);
  const przeplot = (buf, krok) => { const v = widok(Buffer.from(buf.buffer), 34962); widoki[v].byteStride = krok; return v; }, q15 = (v) => Math.round((v / max) * 32767);
  dostep.push({ bufferView: przeplot(p4, 8), componentType: 5122, normalized: true, count: n, type: 'VEC3', min: B.min.toArray().map(q15), max: B.max.toArray().map(q15) }); const pos = dostep.length - 1; dostep.push({ bufferView: przeplot(n4, 4), componentType: 5120, normalized: true, count: n, type: 'VEC3' }); const nor = dostep.length - 1;
  const uv = dane(Float32Array, g.attributes.uv.array, 'VEC2'), ix = dane(n < 65535 ? Uint16Array : Uint32Array, g.index.array, 'SCALAR'), nr = (!o.z || o.bok) && ['b', 'n', 'a'].map((k) => { obrazy.push({ mimeType: 'image/webp', bufferView: widok(readFileSync(`${I}/${nazwa}-${k}.webp`)) }); faktury.push({ sampler: 0, extensions: { EXT_texture_webp: { source: obrazy.length - 1 } } }); return faktury.length - 1; });
  if (nr) MAT[nazwa] = materialy.length; if (nr) materialy.push({ name: nazwa, pbrMetallicRoughness: { baseColorTexture: { index: nr[0] }, metallicRoughnessTexture: { index: nr[2] } }, normalTexture: { index: nr[1] }, occlusionTexture: { index: nr[2] } });
  siatki.push({ name: o.jako ?? nazwa, primitives: [{ attributes: { POSITION: pos, NORMAL: nor, TEXCOORD_0: uv }, indices: ix, material: MAT[nr ? nazwa : o.z] }] }); wezly.push({ name: o.jako ?? nazwa, mesh: siatki.length - 1, scale: [max, max, max] });
  console.log(nazwa, tris(full), '→', tris(g), B.max.clone().sub(B.min).toArray().map((v) => v.toFixed(2)).join(' × '));
}
const J = { asset: { version: '2.0', generator: `warszawa3d/${PLIK}`, copyright: 'CC0, Poly Haven' }, extensionsUsed: ['EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired: ['EXT_texture_webp', 'KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: wezly.map((_, i) => i) }], nodes: wezly, meshes: siatki, materials: materialy, textures: faktury, samplers: [{ magFilter: 9729, minFilter: 9987 }], images: obrazy, accessors: dostep, bufferViews: widoki, buffers: [{ byteLength: at }] };
let j = Buffer.from(JSON.stringify(J)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]); const bin = Buffer.concat(czesci), h = Buffer.alloc(20), h2 = Buffer.alloc(8); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + bin.length, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4);
writeFileSync(new URL(`../../public/modele/${PLIK}.glb`, import.meta.url), Buffer.concat([h, j, h2, bin])); console.log(`${PLIK}.glb`, 28 + j.length + bin.length);
