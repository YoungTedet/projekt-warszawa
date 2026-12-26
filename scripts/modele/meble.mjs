// Meble uliczne z modeli pobranych przez Tadeusza (CC BY, docs/modele.md): node scripts/modele/meble.mjs <folder z GLB> → public/modele/meble.dat
// Bez tekstur: barwa siedzi w wierzchołkach (pierwiastek z barwy liniowej, 8 bitów). Każdy model: [niska i średnia (null = zostaje nasz prosty), wysoka, ultra]. Osie i wymiary jak w furniture.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { readGlb, clean, weld, simplify, joined, islands, pack, tris } from '../auta/narzedzia.mjs';
const R = process.argv[2], FRAME = [0.045, 0.048, 0.052], ROOF = [0.032, 0.035, 0.038], WOOD = [0.40, 0.255, 0.14];

const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const size = (g) => { g.computeBoundingBox(); return g.boundingBox; };
const block = (b) => { const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); return clean(new THREE.BoxGeometry(s.x, s.y, s.z).translate(c.x, c.y, c.z)); };
// Bez dużych płaskich trójkątów: to szyby, które gra rysuje osobno.
function noGlass(g, most) { const P = g.attributes.position, I = g.index.array, k = [], [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()); for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); if (b.cross(c).length() / 2 < most) k.push(I[i], I[i + 1], I[i + 2]); } g.setIndex(k); return g; }

// Wiata: tył w osi x, dach w stronę +z, gablota po stronie +x (w pliku po przeciwnej, stąd obrót osi x razem z kolejnością wierzchołków). Śruby, mapy i rozkład odpadają, deski siedziska i cokół to proste bryły.
function shelter() {
  const out = [], raw = readGlb(`${R}/modern_bus_stop_shelter.glb`), all = raw.flatMap((m) => islands(weld(clean(m.g))));
  for (const g of all) {
    const n = tris(g), b = size(g).clone(), s = b.getSize(new THREE.Vector3()), x = b.min.x, slat = n === 108, bench = slat || (b.max.y < 0.9 && s.x > 1.5);
    if (n === 188 || n === 60 || n === 16 || n === 58 || n === 44) continue;
    const roof = s.x > 3, foot = n === 366, m = slat || foot ? block(b) : roof ? g : noGlass(g, 0.12);
    if (x < -1.3 && s.x < 0.2 && s.z > 0.6) m.translate(1.335, 0, 0).scale(2.4, 1, 1).translate(-1.335, 0, 0); // gablota grubsza, bo plakaty z obu stron stoją 6 cm od osi
    m.translate(0, 0, 0.435).scale(roof ? -2.2 / 1.695 : -2 / 1.335, bench ? 1.08 : 2.43 / 2.04, 1.36); if (bench) m.translate(-0.4, 0, 0.03); // siedzisko na 0,5 m
    const I = m.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; m.computeVertexNormals();
    out.push(paint(m, slat ? WOOD : roof ? ROOF : FRAME));
  }
  return mergeGeometries(out);
}

// Barwa z tekstury: obraz materiału zmniejszony do 64 × 64 (napisy i znaki giną), próbka w każdym wierzchołku. `tint(r, g, b)` poprawia barwę.
function images(file) { const b = readFileSync(`${R}/${file}`), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), out = {}; for (const m of j.materials) { const t = m.pbrMetallicRoughness?.baseColorTexture; if (!t) continue; const v = j.bufferViews[j.images[j.textures[t.index].source].bufferView]; out[m.name] = execFileSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-vf', 'scale=64:64:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { input: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength) }); } return out; }
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
function sampled(g, img, tint = (...c) => c) { const t = g.attributes.uv, n = t.count, a = new Float32Array(n * 3), w = (v) => Math.min(63, Math.floor((v - Math.floor(v)) * 64)); for (let i = 0; i < n; i++) { const k = (w(t.getY(i)) * 64 + w(t.getX(i))) * 3; a.set(tint(lin(img[k]), lin(img[k + 1]), lin(img[k + 2])).map((v) => Math.min(1, v)), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
const few = (g, goal, err, soft = true) => { if (tris(g) <= goal) return g; let q = goal / tris(g), o; for (let i = 0; i < 9; i++) { o = simplify(g.clone(), q, err, { lock: false, soft }); if (tris(o) < goal * 1.1) break; q *= 0.8; } return o; };
// Dopasowanie do pudełka [x0, x1, y0, y1, z0, z1].
const fit = (g, [x0, x1, y0, y1, z0, z1]) => { const b = size(g), s = b.getSize(new THREE.Vector3()); return g.translate(-b.min.x, -b.min.y, -b.min.z).scale((x1 - x0) / s.x, (y1 - y0) / s.y, (z1 - z0) / s.z).translate(x0, y0, z0); };
const parts0 = (file) => readGlb(`${R}/${file}`);

function hydrant() { const I = images('fire_hydrant.glb'), g = weld(clean(parts0('fire_hydrant.glb').find((m) => m.mat === 'FireHydrant').g, true)); fit(g, [-0.19, 0.13, 0, 0.96, -0.13, 0.13]); return [900, 1500].map((n) => sampled(few(g.clone(), n, 0.004), I.FireHydrant, (r, g, b) => { const l = (r + g + b) / 3, red = r > g * 1.5; return red ? [0.30 + r * 0.25, g * 0.12, b * 0.1] : [l * 0.6, l * 0.6, l * 0.6]; })); }
function cabinet() { const I = images('electrical_box_-_free.glb'), g = weld(clean(parts0('electrical_box_-_free.glb')[0].g, true)); fit(g, [-0.55, 0.55, 0, 1.29, -0.215, 0.215]); return [500, 1400].map((n) => sampled(few(g.clone(), n, 0.004), Object.values(I)[0])); }
// Latarnia parkowa: słup jest bryłą obrotową, więc z 17 tysięcy trójkątów zostaje jego profil (największy promień na każdej wysokości). Świecący klosz jest nasz (`base` w furniture.js).
function lamp() {
  const H = new Map(); for (const m of parts0('spherical_street_lamp.glb')) if (!/_Lamp_M_/.test(m.name)) { const p = m.g.attributes.position; for (let i = 0; i < p.count; i++) { const y = Math.round(p.getY(i) * 100) / 100; H.set(y, Math.max(H.get(y) ?? 0, Math.hypot(p.getX(i), p.getZ(i)))); } }
  const L = [...H].sort((a, b) => a[0] - b[0]).map(([y, r]) => new THREE.Vector2(r * 1.35, Math.max(0, y) * (3.64 / 2.33))), thin = (e) => { const o = [L[0]]; for (let i = 1, k = 0; i < L.length; i++) { const a = L[k], b = L[i + 1]; if (b && L.slice(k + 1, i + 1).every((q) => Math.abs(q.x - (a.x + ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y || 1))) < e)) continue; o.push(L[i]); k = i; } return o; };
  return [[0.012, 8], [0.005, 12]].map(([e, n]) => paint(clean(new THREE.LatheGeometry(thin(e), n)), [0.055, 0.065, 0.068]));
}
// Kubeł 120 l: z 85 tysięcy trójkątów, bez znaku i numerów z tekstury.
function wheelie() { const l = parts0('garbage_bin.glb'), pick = (r) => weld(clean(l.find((m) => r.test(m.name)).g)), all = [[/Body/, 1, [0.03, 0.032, 0.034]], [/Cap/, 0.45, [0.045, 0.047, 0.05]], [/Wheels/, 0.3, [0.02, 0.02, 0.021]]]; const move = (g) => g.translate(6.21, 0, 0.495); return [600, 1100].map((n) => mergeGeometries(all.map(([r, k, c]) => paint(few(move(pick(r)), Math.round((n * k) / 1.75), 0.012), c)))); }
function works(name, box, goals, turn = 0) { const I = images('barrier__traffic_cone_pack.glb'), m = parts0('barrier__traffic_cone_pack.glb').find((q) => q.name === name), g = weld(clean(m.g, true)); g.rotateY(turn); fit(g, box); return goals.map((n) => sampled(few(g.clone(), n, 0.004), I[m.mat], (r, g, b) => (b > r * 1.3 ? [0.42, 0.03, 0.02] : [r, g, b]))); } // zapora w Polsce jest czerwono-biała z obu stron

// Rower: jeden z trzech w paczce, 131 osobnych części. Stoi pochylony o 10° i przodem w −x, więc go prostujemy i obracamy. Biel bierze barwę z instancji.
// Opony, szprychy i łańcuch to nasze proste bryły w miejscu oryginalnych, bo tam siedziała połowa z 72 tysięcy trójkątów.
function bike() {
  const L = islands(weld(clean(parts0('bicycle_collection_free.glb').find((m) => m.name === 'Object_10').g), 0.5)).map((g) => [tris(g), g]).sort((a, b) => b[0] - a[0]).map((q) => q[1]);
  const T = [0.02, 0.02, 0.022], ST = [0.42, 0.42, 0.43], W = [1, 1, 1], put = (g) => g.translate(-46.6, 0, 17.58).rotateX(0.1734).rotateY(Math.PI).scale(0.1, 0.1, 0.1).translate(0, 0.325, 0);
  const use = [[[0, 1, 4, 9, 12, 13, 63, 70, 71], W, 1], [[8], [0.05, 0.03, 0.02], 1], [[7], ST, 1], [[60, 61, 62, 69], ST, 0.5], [[66, 67, 68], ST, 0.4]];
  const rod = (x0, y0, x1, y1, r, z, c, n = 3) => paint(clean(new THREE.CylinderGeometry(r, r, Math.hypot(x1 - x0, y1 - y0), n, 1, true).rotateZ(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2).translate((x0 + x1) / 2, (y0 + y1) / 2, z)), c);
  return [[0.012, 60, 18, 10], [0.006, 130, 28, 16]].map(([err, n, seg, spokes]) => mergeGeometries([
    ...use.flatMap(([l, c, k]) => l.map((i) => paint(few(put(L[i].clone()), Math.max(24, Math.round(n * k)), err), c))),
    ...[0.56, -0.56].flatMap((x) => [paint(clean(new THREE.TorusGeometry(0.305, 0.02, 5, seg).translate(x, 0.325, 0)), T), paint(clean(new THREE.CylinderGeometry(0.285, 0.285, 0.022, seg, 1, true).translate(0, 0, 0).rotateX(Math.PI / 2).translate(x, 0.325, 0)), ST), paint(clean(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 8).rotateX(Math.PI / 2).translate(x, 0.325, 0)), ST),
      ...Array.from({ length: spokes }, (_, i) => { const a = (i / spokes) * Math.PI * 2 + 0.2, s = i % 2 ? 0.012 : -0.012; return rod(x, 0.325, x + Math.cos(a) * 0.29, 0.325 + Math.sin(a) * 0.29, 0.0025, s, ST); })]),
    rod(-0.58, 0.36, -0.08, 0.345, 0.006, 0.035, T), rod(-0.58, 0.29, -0.08, 0.2, 0.006, 0.035, T)]));
}
// Hulajnoga: przód w pliku w −x; turkusowe części stają się białe i biorą barwę wypożyczalni.
function scooter() { 
  const I = images('electric_scooter_low-poly_game-ready.glb').lambert1, isTeal = (r, g) => g > r * 1.4 && g > 0.08;
  const teal = (g) => { const C = sampled(g.clone(), I).attributes.color, X = g.index.array, A = [], B = []; for (let i = 0; i < X.length; i += 3) { const n = [0, 1, 2].filter((k) => isTeal(C.getX(X[i + k]), C.getY(X[i + k]))).length; (n > 1 ? A : B).push(X[i], X[i + 1], X[i + 2]); } return [A, B].filter((l) => l.length).map((l) => pack(g, l)); };
  const L = parts0('electric_scooter_low-poly_game-ready.glb').flatMap((m) => teal(clean(m.g, true))).flatMap(islands).map((g) => { // jedna barwa na część (mediana z tekstury), bo szwy tekstury nie dają się upraszczać
    const c = sampled(g.clone(), I).attributes.color, mid = [0, 1, 2].map((k) => Array.from({ length: c.count }, (_, i) => c.array[i * 3 + k]).sort((a, b) => a - b)[c.count >> 1]); return [weld(clean(g).rotateY(Math.PI).translate(-0.83, 0, 0).scale(0.184, 0.184, 0.184), 0.5), isTeal(...mid) ? [1, 1, 1] : mid]; }).filter(([g]) => size(g).getSize(new THREE.Vector3()).length() > 0.04 && g.boundingBox.min.y < 1.07);
  const D = [0.02, 0.021, 0.023], bar = [[0.018, 0.4, 0, D], [0.024, 0.13, 0.19, D], [0.024, 0.13, -0.19, D]].map(([r, l, z, c]) => paint(clean(new THREE.CylinderGeometry(r, r, l, 8).rotateX(Math.PI / 2).translate(0.2, 1.135, z)), c)).concat(paint(clean(new THREE.BoxGeometry(0.09, 0.045, 0.075).rotateZ(-0.35).translate(0.205, 1.145, 0)), D), ...[-1, 1].map((s) => paint(clean(new THREE.CylinderGeometry(0.005, 0.005, 0.13, 5).rotateX(Math.PI / 2 + s * 0.18).translate(0.25, 1.125, s * 0.175)), D))); // drobiazgi kierownicy po uproszczeniu zostawiały kolce
  return [[1100, 0.007], [1900, 0.004]].map(([n, err]) => { const all = L.reduce((a, [g]) => a + tris(g), 0); return mergeGeometries([...bar.map((g) => g.clone()), ...L.map(([g, c]) => paint(few(g.clone(), Math.max(20, Math.round((tris(g) / all) * n)), err), c))]); });
}

// Brama kamienicy: dwa skrzydła z płycinami, 2,2 × 1 (wysokość daje gra). Biel bierze barwę z instancji, zawiasy i zamki ciemne z tekstury; na zewnątrz jest −z.
function gate() { const I = images('old_door_blue.glb').lambert11, g = weld(clean(parts0('old_door_blue.glb')[0].g, true)); g.rotateY(Math.PI); fit(g, [-1.1, 1.1, 0, 1, -0.085, -0.004]); return [600, 824].map((n) => sampled(few(g.clone(), n, 0.003, false), I, (r, g, b) => { const l = b > r * 1.25 ? 0.72 + Math.min(0.28, b * 0.6) : 0.35; return [l, l, l]; })); }
// Antena dachowa: maszt i dwa rzędy prętów; talerz satelitarny bez znaku, na naszym maszcie (`base` w balconies.js).
function aerial() { const L = parts0('antenna_roof_tv_-_5mb.glb').flatMap((m) => islands(weld(clean(m.g), 0.5))); return [[300, 0.004], [650, 0.002]].map(([n, err]) => { const all = L.reduce((a, g) => a + tris(g), 0); return mergeGeometries(L.map((g) => paint(few(g.clone(), Math.max(8, Math.round((tris(g) / all) * n)), err).scale(1.62, 1.62, 1.62), [0.36, 0.37, 0.38]))); }); }
function dish() { const L = parts0('satellite_dish.glb'); return [[420, 0.004], [800, 0.002]].map(([n, err]) => mergeGeometries(L.map((m) => { const plate = /^Dish_/.test(m.name); return paint(few(weld(clean(m.g), 0.5), Math.round(n * (plate ? 0.5 : 0.25)), err).rotateY(Math.PI).scale(2, 2, 2).translate(0, 0.38, 0), plate ? [0.62, 0.62, 0.60] : [0.3, 0.31, 0.32]); }))); }

const S = shelter(), two = ([a, b]) => [null, a, b], MODELS = { shelter: [null, S, S], hydrant: two(hydrant()), cabinet: two(cabinet()), parklamp: two(lamp()), wheelie: two(wheelie()), bike: two(bike()), scooter: two(scooter()), gate: two(gate()), mast: two(aerial()), dish: two(dish()), barrier: two(works('Object_19', [-0.6, 0.6, 0, 1.13, -0.28, 0.28], [500, 1032], 0.63)) };

const head = {}, parts = [], done = new Map(); let at = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = at, pad = (4 - (b.length % 4)) % 4; parts.push(b, Buffer.alloc(pad)); at += b.length + pad; return o; };
for (const [name, l] of Object.entries(MODELS)) head[name] = l.map((g) => {
  if (!g) return null; if (done.has(g)) return done.get(g); const A = (k) => g.attributes[k].array, b = size(g); console.log(name, tris(g), 'trójkątów', A('position').length / 3, 'wierzchołków', b.min.toArray().map((v) => v.toFixed(2)).join(' '), '→', b.max.toArray().map((v) => v.toFixed(2)).join(' '));
  const d = Math.max(b.max.y, b.max.x, -b.min.x) > 3.2 ? 5e3 : 1e4, h = { v: A('position').length / 3, i: g.index.count, d, p: put(Int16Array.from(A('position'), (v) => Math.round(v * d))), n: put(Int8Array.from(A('normal'), (v) => Math.round(v * 127))), k: put(Uint8Array.from(A('color'), (v) => Math.round(Math.sqrt(v) * 255))), x: put(Uint16Array.from(g.index.array)) }; done.set(g, h); return h;
});
const h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (h.length % 4)) % 4, 32), n = Buffer.alloc(4); n.writeUInt32LE(h.length + pad.length);
const out = gzipSync(Buffer.concat([n, h, pad, ...parts]), { level: 9 }); writeFileSync(new URL('../../public/modele/meble.dat', import.meta.url), out); console.log('plik', Math.round(out.length / 1024), 'KB');
