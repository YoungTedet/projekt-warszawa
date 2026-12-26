// Ferrati: nadwozie, wnętrze i koła z modelu „Car Concept” (docs/modele-aut.md), przerobione na nasze: układ dwóch foteli, okrągłe lampy, napis, tarcza z gołębiem.
//   node scripts/auta/ferrati.mjs <CarConcept.glb>   (z https://github.com/KhronosGroup/glTF-Sample-Assets, Models/CarConcept/glTF-Binary)
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { readGlb, box, clean, islands, simplify, joined, shade, treeOf, hit, stick, patch, save, tris } from './narzedzia.mjs';
const MATTE = 0, GLOSS = 1, PAINT = 2, HEAD = 7, PANE = 10, METAL = 11, LAMP = 12;
const src = readGlb(process.argv[2]), SX = 1.03, SY = 1.02, SZ = 0.875, MID = 0.24, DROP = 0.018, WHEEL = 0.965, R = 0.385 * WHEEL, WX = [(-1.315 - MID) * SX, (1.49 - MID) * SX], OUT = 0.962;
// Układ gry: przód +x, góra +y, prawy bok +z. Model jest szeroki na 2,24 m, więc go zwężamy.
const body = (g) => { const m = new THREE.Matrix4().set(0, 0, SX, -MID * SX, 0, SY, 0, -DROP, -SZ, 0, 0, 0, 0, 0, 0, 1); return clean(g.clone()).applyMatrix4(m); };
const CARBON = [0.022, 0.023, 0.025, GLOSS], BLACK = [0.008, 0.008, 0.009, MATTE], RUBBER = [0.02, 0.02, 0.021, MATTE], LEATHER = [0.34, 0.135, 0.05, MATTE], DARK = [0.022, 0.022, 0.024, MATTE], ALU = [0.62, 0.63, 0.65, METAL];
// [nazwa części, materiał albo null, wzór materiału gry, ile trójkątów zostaje, dopuszczalny błąd w metrach, czy widać z daleka]
const RULES = [
  [/^License/, null], [/Wipers/, null], [/^Interior.*Handle|Pedal.*Arm|Emblem/, null, ALU, 0.5, 0.002],
  [/^Interior/, /Interior 3/, LEATHER, 0.45, 0.002], [/^Interior/, /Dashboard/, [0.5, 0.2, 0.04, HEAD], 1, 0], [/^InteriorSteeringWheel|^InteriorSeatsColor2/, null, DARK, 0.45, 0.002], [/^InteriorFloor$|^InteriorRearPanels/, null, BLACK, 0.5, 0.004, 1], [/^Interior/, null, DARK, 0.4, 0.003],
  [/^Body/, /^Glass/, [0, 0, 0, PANE], 0.35, 0.0012, 1], [/^Body/, /Headlight/, [0.9, 0.93, 0.96, LAMP], 1, 0, 1], [/^Body/, /Brakelight/, [0.62, 0.012, 0.01, LAMP], 1, 0, 1], [/^Body/, /Signallight/, [0.5, 0.17, 0.02, LAMP], 1, 0], [/^Body/, /^Mirror/, [0.8, 0.82, 0.84, METAL], 0.4, 0.001],
  [/^Body/, /Paint 1/, [1, 1, 1, PAINT], 0.62, 0.0007, 1], [/^Body/, /Paint 2/, CARBON, 0.5, 0.0009, 1], [/Gasket|Taillights|Handle01/, null, [0.01, 0.01, 0.011, GLOSS], 0.5, 0.0015, 1], [/^Body|^Engine|^Axles/, null, BLACK, 0.45, 0.003, 1]];
// Wersje z bliska: ultra, wysoka, średnia, niska. k: mnożnik zostających trójkątów, e: mnożnik dopuszczalnego błędu, n: podział brył obrotowych.
const Q = [{ k: 0.055, e: 18, n: 0.32 }, { k: 0.1, e: 11, n: 0.45 }, { k: 0.46, e: 3, n: 0.75 }, { k: 1, e: 1, n: 1 }];
const seat = (g) => { const b = box(g), c = b.getCenter(new THREE.Vector3()); return Math.abs(c.x) < 0.3 && b.max.z > 0.05; }, base = [], full = [], wheel = [];
for (const { name, mat, g } of src) {
  if (/^WheelRearL/.test(name) || (!name && box(g).min.x > 0.7 && box(g).max.z < 0)) { wheel.push({ name, mat, g }); continue; } if (/^Wheel/.test(name) || !name) continue;
  const rule = RULES.find((r) => r[0].test(name) && (!r[1] || r[1].test(mat))); if (!rule?.[2]) continue; const [, , m, k, err, wide] = rule; let G = body(g);
  if (/^InteriorSeats/.test(name)) { // zostaje fotel kierowcy, po jednym z każdej strony
    const own = joined(islands(clean(g.clone())).filter(seat)); if (!own.index.count) continue; G = joined([-0.37, 0.37].map((z) => body(own).translate(-0.06, 0, z)));
  } else if (/^InteriorSteering|^InteriorPedal/.test(name)) G.translate(-0.06, 0, -0.37); else if (/^InteriorFloormats/.test(name)) continue;
  if (wide) full.push({ g: G, m }); base.push({ g: G, k, err, m, name });
}
// Szyby mają przepuszczać światło do wnętrza, więc nie liczą się do zacienienia.
const glass = treeOf(base.filter((p) => p.m[3] === PANE).map((p) => p.g));
const thin = (q) => base.filter((p) => q.k > 0.15 || !/Pedal|Handle|Emblem|HoodUnder/.test(p.name)).map((p) => ({ m: p.m, name: p.name, g: simplify(p.g, Math.min(1, p.k * q.k), p.err * q.e, { lock: q.k > 0.4, soft: q.k < 0.4 }) }));
const skin = treeOf(base.filter((p) => p.m[3] === PAINT || p.m === CARBON).map((p) => p.g));
const font = new Font(JSON.parse(readFileSync(new URL('./litery.json', import.meta.url))).droid_serif_bold);
// Dodatki: q.n to gęstość podziału.
const extras = (q) => { const out = [], N = (n) => Math.max(8, Math.round(n * q.n));
// Tylne lampy: po dwie okrągłe z każdej strony, w metalowych pierścieniach, ustawione prawie prostopadle do blachy.
const lathe = (pts, n = N(36)) => clean(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), n)), aim = (g, p, n, k) => g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0).lerp(n, k).normalize())).translate(p.x, p.y, p.z);
const LY = 0.655; for (const z of [0.43, 0.645]) for (const s of [1, -1]) { const h = hit(skin, [-4, LY, z * s], [1, 0, 0]), put = (pts, m) => out.push({ g: aim(lathe(pts), h.p, h.n, 0.75), m });
  put([[0.09, -0.05], [0.09, 0.006], [0.086, 0.011], [0.08, 0.011], [0.077, 0.004], [0.077, -0.03]].reverse().map((q) => q).reverse(), [0.05, 0.05, 0.055, METAL]); put([[0.078, 0.002], [0.066, 0.009], [0.045, 0.013], [0.044, 0.005]].reverse(), [0.95, 0.02, 0.014, LAMP]); put([[0.044, 0.005], [0.036, 0.004], [0.034, 0.010], [0, 0.013]].reverse(), [0.4, 0.012, 0.01, LAMP]); }
// Napis i tarcze.
{ const size = 0.075, sh = font.generateShapes('Ferrati', size), w = box(new THREE.ShapeGeometry(sh)), c = (w.min.x + w.max.x) / 2; out.push({ g: stick(skin, sh, (u, v) => [-4, LY - 0.028 + v, u - c], [1, 0, 0], 0.001, 0.006, q.n < 0.4 ? 1 : q.n < 0.6 ? 2 : 4), m: [0.75, 0.76, 0.78, METAL] }); }
const shield = (k) => { const q = new THREE.Shape(); q.moveTo(-k, k * 1.2); q.lineTo(k, k * 1.2); q.lineTo(k, -k * 0.3); q.quadraticCurveTo(k * 0.8, -k * 1.1, 0, -k * 1.5); q.quadraticCurveTo(-k * 0.8, -k * 1.1, -k, -k * 0.3); return q; };
const bird = (k) => { const e = (x, y, a, b, t) => { const q = new THREE.Shape(); q.absellipse(x * k, y * k, a * k, b * k, 0, Math.PI * 2, false, t); return q; }, tail = new THREE.Shape(), beak = new THREE.Shape(), legs = [-0.12, 0.14].map((x) => { const q = new THREE.Shape(); q.moveTo(x * k, -0.45 * k); q.lineTo((x + 0.09) * k, -0.45 * k); q.lineTo((x + 0.09) * k, -0.95 * k); q.lineTo((x - 0.06) * k, -0.95 * k); return q; }); tail.moveTo(0.3 * k, 0.05 * k); tail.lineTo(0.88 * k, -0.35 * k); tail.lineTo(0.7 * k, -0.55 * k); tail.lineTo(0.1 * k, -0.4 * k); beak.moveTo(-0.55 * k, 0.6 * k); beak.lineTo(-0.85 * k, 0.45 * k); beak.lineTo(-0.52 * k, 0.4 * k); return [e(0, -0.1, 0.58, 0.36, -0.45), e(-0.4, 0.5, 0.23, 0.22, 0), tail, beak, ...legs]; };
const badge = (at, dir, k) => { const Y = [0.82, 0.55, 0.02, GLOSS]; out.push({ g: stick(skin, shield(k * 1.12), at, dir, 0.0015), m: ALU }, { g: stick(skin, shield(k), at, dir, 0.003), m: Y }, { g: stick(skin, bird(k), at, dir, 0.0045), m: [0.01, 0.01, 0.01, GLOSS] }); };
badge((u, v) => [0.86 + u, 0.655 + v, 4], [0, 0, -1], 0.036); badge((u, v) => [0.86 - u, 0.655 + v, -4], [0, 0, 1], 0.036); badge((u, v) => [2.0 + v, 4, u], [0, -1, 0], 0.036);
// Wlot chłodnicy z żebrami i skośne wloty przed tylnymi kołami.
{ const front = (v) => (u, w) => [4, v + w, u], quad = (h, w0, w1) => (s, t) => [(w0 + (w1 - w0) * t) * (s * 2 - 1), h * t], M = [0.004, 0.004, 0.005, GLOSS];
  out.push({ g: patch(skin, quad(0.17, 0.4, 0.5), front(0.2), [-1, 0, 0], 0.003, N(36), 6), m: M }); for (let i = 0; i < 4; i++) { const y = 0.225 + i * 0.037, w = 0.405 + (y - 0.2) * 0.58; out.push({ g: patch(skin, quad(0.008, w, w + 0.004), front(y), [-1, 0, 0], 0.009, N(36), 1), m: [0.1, 0.1, 0.105, METAL] }); }
  for (const s of [1, -1]) out.push({ g: patch(skin, (a, t) => [-0.86 + 0.13 * t + (0.2 - 0.06 * t) * (s > 0 ? a : 1 - a), 0.5 + 0.27 * t], (u, w) => [u, w, 4 * s], [0, 0, -s], 0.003, 8, 12), m: M }); }
// Wycieraczki: w oryginale 24 tys. trójkątów, tu ramię i pióro leżące na szybie.
{ const on = (x, z) => { const h = hit(glass, [x, 4, z], [0, -1, 0]); return h && h.p.addScaledVector(h.n, 0.016); }, arm = (a, b, rad) => { const l = []; for (let i = 0; i <= 8; i++) { const q = on(a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8); if (q) l.push(q); } if (l.length > 2) out.push({ g: clean(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), N(10), rad, 5)), m: BLACK, keep: true }); };
  for (const [z, x] of [[-0.62, 1.02], [0.02, 1.17]]) { arm([x, z], [x + 0.03, z + 0.55], 0.008); arm([x + 0.14, z + 0.3], [x + 0.02, z + 0.3], 0.007); } }
// Wydech: trzy rury w dyfuzorze i pionowe lotki.
const tube = (x, y, z, r, len, m) => out.push({ g: clean(new THREE.LatheGeometry([[r * 0.86, 0], [r * 0.86, len], [r, len + 0.004], [r, 0]].map((v) => new THREE.Vector2(...v)).reverse(), N(28))).rotateZ(Math.PI / 2).translate(x, y, z), m }), low = hit(skin, [-4, 0.3, 0.02], [1, 0, 0]).p.x;
for (const z of [-0.115, 0, 0.115]) { tube(low + 0.05, 0.235, z, 0.048, 0.075, [0.45, 0.44, 0.43, METAL]); out.push({ g: clean(new THREE.CircleGeometry(0.042, N(20))).rotateY(-Math.PI / 2).translate(low + 0.01, 0.235, z), m: [0.002, 0.002, 0.002, MATTE] }); }
for (const z of [-0.56, -0.34, 0.34, 0.56]) out.push({ g: clean(new THREE.BoxGeometry(0.2, 0.15, 0.014)).rotateZ(-0.25).translate(low + 0.07, 0.17, z), m: CARBON });
// Orientacja siatek obrotowych: normalne na zewnątrz.
for (const p of out) if (!p.keep) p.g.computeVertexNormals();
return out; };
// Koła: tylne lewe z modelu, odbite na drugą stronę i powtórzone z przodu. Opona własna, z rowkami bieżnika.
const mirror = (g) => { const q = g.clone(); q.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1)); const a = q.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; return q; };
const own = (g) => clean(g.clone()).applyMatrix4(new THREE.Matrix4().set(0, 0, WHEEL, 1.315 * WHEEL, 0, WHEEL, 0, -0.385 * WHEEL, -0.86, 0, 0, 1.12 * 0.86, 0, 0, 0, 1)); // lewe koło: lico opony na z = 0, w głąb +z
const RIM = R * 0.775, g0 = 0.968, prof = [[RIM * 0.99, 0.235], [R * 0.93, 0.243], [R * 0.985, 0.232], [R, 0.212], [R, 0.168], [R * g0, 0.165], [R * g0, 0.153], [R, 0.15], [R, 0.094], [R * g0, 0.091], [R * g0, 0.079], [R, 0.076], [R, 0.032], [R * 0.985, 0.012], [R * 0.95, -0.001], [R * 0.9, -0.005], [R * 0.875, -0.002], [RIM * 1.03, 0.0], [RIM, 0.012]];
const tire = (n, q = prof) => { const t = clean(new THREE.LatheGeometry(q.map(([r, z]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2)); t.computeVertexNormals(); const N = t.attributes.normal, P = t.attributes.position; let s = 0; for (let i = 0; i < P.count; i++) s += N.getX(i) * P.getX(i) + N.getY(i) * P.getY(i); if (s < 0) { const a = t.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; t.computeVertexNormals(); } return t; };
const parts = (k, err, n) => [{ g: tire(n, n < 17 ? [[RIM, 0.23], [R, 0.21], [R, 0.02], [RIM, 0]] : prof), m: RUBBER }, ...wheel.filter((w) => w.name && !/^Tire/.test(w.mat)).map(({ name, mat, g }) => ({ g: simplify(own(g), /Pad/.test(name) ? k * 0.4 : /Disc/.test(name) ? 1 : k, /Pad/.test(name) ? err * 2 : err, { lock: false, soft: n < 20 }), m: /Pad/.test(name) ? [0.62, 0.4, 0.01, GLOSS] : /Disc/.test(name) ? [0.36, 0.35, 0.34, METAL] : mat === 'Rim2' ? [0.8, 0.81, 0.83, METAL] : [0.34, 0.345, 0.36, METAL], fixed: /Pad/.test(name) }))];
const place = (list) => WX.flatMap((x, i) => [-1, 1].flatMap((s) => list.map((p) => { const g = (s < 0 ? p.g.clone() : mirror(p.g)).translate(x, R, s * OUT); return { g, m: p.m, wheel: `${i}${s}`, hub: [x, R, s * (OUT - 0.12), (i ? 2 : 1) + (p.fixed ? 0.25 : 0)], ao: p.ao }; })));
const wheels = (q) => { const l = parts(0.3 * q.k, 0.0022 * q.e, Math.round(44 * q.n)), up = (g) => g.clone().translate(0, 5, 0), t = treeOf(l.map((p) => up(p.g))); for (const p of l) p.ao = shade(up(p.g), t, 24, 0.25); return place(l); }; // koło podniesione, żeby jezdnia nie liczyła się do cienia
const versions = Q.map((q) => [...thin(q), ...extras(q), ...wheels(q)]), solid = treeOf(versions[3].filter((p) => p.m[3] !== PANE).map((p) => p.g)), out = extras(Q[1]);
// Zacienienie: wszystko poza szybami, dla każdej wersji względem najdokładniejszej.
if (!process.env.SZYBKO) for (const l of versions) for (const p of l) if (!p.ao && p.m[3] !== PANE && p.m[3] !== LAMP) p.ao = shade(p.g, solid, 32);
// Dalsze poziomy: to samo nadwozie, coraz prostsze.
const group = (l) => { const by = new Map(); for (const p of l) { const k = JSON.stringify(p.m); if (!by.has(k)) by.set(k, { m: p.m, l: [] }); by.get(k).l.push(p.g); } return [...by.values()].map((q) => ({ m: q.m, g: joined(q.l) })); };
const midParts = [...full.map((p) => ({ m: p.m, g: simplify(p.g, 0.06, 0.03, { lock: false, soft: true }) })), ...out.filter((p) => p.m[3] === LAMP || tris(p.g) < 60).map((p) => ({ m: p.m, g: simplify(p.g, 0.2, 0.01, { lock: false, soft: true }) })), ...place(parts(0.04, 0.03, 14))];
{ const t = treeOf(midParts.filter((p) => p.m[3] !== PANE).map((p) => p.g)); for (const p of midParts) if (p.m[3] !== PANE && p.m[3] !== LAMP) p.ao = shade(p.g, t, 24); }
const rough = (k, e) => [...group(full.filter((p) => p.m[3] !== LAMP && p.m !== BLACK).map((p) => (p.m[3] === GLOSS ? { ...p, m: CARBON } : p))).map((p) => ({ m: p.m, g: simplify(p.g, k, e, { sloppy: true }) })).map((p) => { p.g.computeVertexNormals(); return p; }), ...[1, -1].flatMap((s) => WX.map((x) => ({ m: RUBBER, g: clean(new THREE.CylinderGeometry(R, R, 0.24, k > 0.01 ? 12 : 6)).rotateX(Math.PI / 2).translate(x, R, s * (OUT - 0.12)) })))].filter((p) => p.g.index.count);
const ends = (y, d) => { const h = hit(skin, [d * 4, y, 0.0], [-d, 0, 0]); return [h.p.x + d * 0.012, y, d]; }, B = box(joined(versions[3].map((p) => p.g)));
if (process.env.SPIS) for (const p of versions[+process.env.SPIS]) console.log(String(tris(p.g)).padStart(7), p.name ?? p.wheel ?? 'nasze', p.m.join());
console.log('wymiary', ['x', 'y', 'z'].map((k) => `${B.min[k].toFixed(3)}…${B.max[k].toFixed(3)}`).join('  '), 'koła', WX.map((x) => x.toFixed(3)), R.toFixed(3));
const at = (n) => new URL(`../../public/modele/auta/${n}.dat`, import.meta.url).pathname;
save(at('ferrati'), [midParts, rough(0.02, 0.1), rough(0.004, 0.4)], { plates: [ends(0.3, 1), ends(0.49, -1)] }); versions.forEach((l, i) => save(at(`ferrati-${i}`), [l], {}));
