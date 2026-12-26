// Pobrany model autobusu (docs/modele-aut.md) → public/modele/pojazdy/autobus.dat: cała bryła z bliska i z daleka,
// w barwach Warszawy, bez znaków i napisów producenta. Koła, tył wnęk drzwi i tablicę rejestracyjną dokłada gra.
// Użycie: node scripts/pojazdy/autobus.mjs <autobus.glb>
import * as THREE from 'three';
import { fileURLToPath } from 'node:url';
import { readGlb, clean, box, tris, weld, simplify, joined, islands, treeOf, hit, save, MATTE, GLOSS, PAINT, LAMP, CABIN } from '../auta/narzedzia.mjs';
import { cut, outward, wall, solve } from './wspolne.mjs';
import { AUTOBUS as BUS } from '../../src/data/autobus.js';

const BOARD = 6, DECAL = 9, lin = (hex) => new THREE.Color(hex).toArray();
const YELLOW = [...lin('#f2b800'), PAINT], RED = [...lin('#c40f16'), PAINT], INK = [0.01, 0.0105, 0.011, GLOSS], BLACK = [0.012, 0.012, 0.013, MATTE], ROOF = [0.5, 0.51, 0.52, GLOSS], GREY = [0.16, 0.165, 0.17, MATTE], GLASS = [0, 0, 0, CABIN];
const WHITE = [0.95, 0.96, 0.93, LAMP], TAIL = [0.42, 0.008, 0.006, LAMP], AMBER = [0.6, 0.16, 0.01, LAMP], SKIN = 'poszycie';
// Materiały modelu; `null` = nie bierzemy (koła, znaki, napisy, tablica rejestracyjna, klosze). Czego tu nie ma, to wnętrze.
const OF = { Base_Color: SKIN, Black_Paint_Inside: SKIN, Material: GLASS, 'Material.017': GREY, Door_Border: BLACK, Spilter: BLACK, 'Material.014': INK, 'Material.009': BLACK, 'Material.016': ROOF, 'Material.002': BLACK, 'Material.001': TAIL, 'Material.031': TAIL, 'Material.081': TAIL,
  'Material.004': INK, 'Material.003': INK, 'Material.019': INK, 'Material.020': WHITE, 'Material.005': WHITE, 'Material.022': AMBER, 'Material.027': AMBER, 'Material.012': BLACK, 'Material.013': YELLOW, 'Material.029': INK, 'Material.026': BLACK, 'Material.021': GREY, 'Material.045': BLACK, 'Material.076': GREY };
const { BAND, SILL, HEAD, TOP } = BUS.model, { DOOR } = BUS, KX = 3.565, KY = 3.6, KZ = 3.66;
// Oś z modelu to przód, −x to prawa burta; środek długości trafia w zero.
const M = new THREE.Matrix4().set(0, 0, KX, 1.255, 0, KY, 0, -KY, -KZ, 0, 0, 0, 0, 0, 0, 1);
let parts = [];
for (const s of readGlb(process.argv[2])) {
  const m = OF[s.mat]; if (!m) continue; const g = clean(s.g); g.applyMatrix4(M); const b = box(g); if (b.min.y > 4 || b.max.y < 0) continue; // śmieci daleko od autobusu
  parts.push({ g, m, mat: s.mat });
}
const tree0 = treeOf([...parts.map((p) => p.g), wall(12, 0.02, 2.4, 0, 0.2, 0)]);
parts = parts.map((p) => ({ ...p, g: outward(p.g, tree0, true) })).filter((p) => p.g);

// Trójkąty spełniające warunek i pozostałe; `f` dostaje środek i kierunek.
function sift(g, f) {
  const p = g.attributes.position, I = g.index.array, yes = [], no = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(p, I[i]); b.fromBufferAttribute(p, I[i + 1]); c.fromBufferAttribute(p, I[i + 2]); n.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); const m = a.clone().add(b).add(c).divideScalar(3); (f(m, n) ? yes : no).push(I[i], I[i + 1], I[i + 2]); }
  return [yes, no].map((l) => { const o = g.clone(); o.setIndex(l); return l.length ? weld(o, 0.9) : null; });
}
const body = [], add = (g, m, hub) => { if (g?.index.count) body.push({ g, m, hub }); };
// Poszycie: czerwony dół, żółty pas pod oknami i nad nimi, czarny pas okien, szary dach. Wnęki kół i spód są czarne.
function paint(g, mat, hub) {
  if (hub) { add(g, INK, hub); return; }
  const [low, up] = cut(g, 1, BAND), [mid, over] = cut(up, 1, SILL), [band, head] = cut(over, 1, HEAD), [rim, top] = cut(head, 1, TOP);
  const out = (m, n) => (Math.abs(m.z) > 1.17 && Math.abs(n.z) > 0.35) || (m.x > 5.3 && n.x > 0.1) || (m.x < -5.75 && n.x < -0.1), ring = (m) => mat !== 'Base_Color' && BUS.wheels.some((x) => Math.hypot(m.x - x, m.y - BUS.r) < 0.64), badge = (m) => m.x > 5.5 && Math.abs(m.z) < 0.14 && m.y > 0.82; // znaczek producenta był na czarnej tabliczce w szczelinie
  for (const [q, c] of [[low, RED], [mid, YELLOW]]) { if (!q.index.count) continue; const [y, n] = sift(q, (m, k) => out(m, k) && !ring(m) && !badge(m) && k.y > -0.8); add(y, c); add(n, BLACK); }
  if (band.index.count) { if (mat === 'Base_Color') add(band, YELLOW); else { const [a, b] = cut(band, 1, 1.62), [y, n] = sift(a, (m, k) => m.x < -5.6 && k.x < -0.5) ; add(y, YELLOW); add(n, INK); add(b, INK); } }
  if (rim.index.count) { const [y, n] = cut(rim, 0, 5.05); add(y, YELLOW); add(n, mat === 'Base_Color' ? YELLOW : INK); }
  if (top.index.count) { if (mat === 'Base_Color') add(top, YELLOW); else { const [y, n] = cut(top, 0, 5.05); add(n, INK); add(y, ROOF); } }
}
for (const p of parts) {
  let rest = [p.g];
  // Drzwi: wszystko w ich obrysie na prawej burcie staje się skrzydłami, które gra odsuwa (4,25 w aHub.w: skrzydło widać też zamknięte).
  // Lakierowane skrawki przy krawędziach drzwi należą do burty, więc zostają na miejscu.
  if (p.mat !== 'Base_Color') for (const d of BUS.doors) rest = rest.flatMap((g) => { const [lo, a] = cut(g, 0, d - DOOR.w), [mid, hi] = cut(a, 0, d + DOOR.w), [low, b] = cut(mid, 1, DOOR.y[0]), [door, top] = cut(b, 1, DOOR.y[1]), [far, side] = cut(door, 2, 1.0);
    for (const q of [-1, 1]) { const w = cut(side, 0, d)[q > 0 ? 1 : 0]; if (w.index.count) { if (p.m === SKIN) paint(w, p.mat, [q, 0, 1, 4.25]); else add(w, p.m, [q, 0, 1, 4.25]); } } return [lo, hi, low, top, far]; });
  for (const g of rest) if (g.index.count) { if (p.m === SKIN) paint(g, p.mat); else if (p.mat === 'Material') { const [lamp, pane] = sift(g, (m) => m.y < 0.95 && m.x > 5); add(pane, GLASS); } else add(g, p.m); }
}
// Tablice i numery: płaty dopasowane do blachy (najmniejsze kwadraty), leżące tuż przed nią.
const tree = treeOf(parts.map((p) => p.g));
function plate(way, [a0, a1], [y0, y1], n, kind, up, short = 1) { // way: 'F' czoło, 'R' tył (oś poprzeczna z), 'S' prawa i 'L' lewa burta (oś x)
  const s = way === 'F' || way === 'S' ? 1 : -1, face = way === 'F' || way === 'R', row = (a, y) => [1, a, a * a, y - y0], pts = []; for (let i = 0; i <= 24; i++) for (let j = 0; j <= 8; j++) { const a = a0 + ((a1 - a0) * i) / 24, y = y0 + ((y1 - y0) * j) / 8, h = face ? hit(tree, [s * 9, y, a], [-s, 0, 0]) : hit(tree, [a, y, s * 9], [0, 0, -s]); if (h) pts.push([row(a, y), face ? h.p.x : h.p.z]); }
  const c = solve(pts), g = new THREE.PlaneGeometry(1, 1, n, 1), P = g.attributes.position, turn = way === 'F' || way === 'L' ? -1 : 1; for (let i = 0; i < P.count; i++) { const a = (a0 + a1) / 2 + turn * P.getX(i) * (a1 - a0), y = y0 + (P.getY(i) + 0.5) * (y1 - y0), d = row(a, y).reduce((t, v, k) => t + v * c[k], 0) + s * up; if (face) P.setXYZ(i, d, y, a); else P.setXYZ(i, a, y, d); }
  g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * short); body.push({ g, m: [kind === DECAL ? 1 : 0, 0, 0, kind] });
}
plate('F', [-0.94, 0.94], [2.5, 2.715], 8, BOARD, 0.012); plate('S', [1.55, 2.95], [2.235, 2.395], 2, BOARD, 0.01); plate('R', [-0.96, -0.42], [2.1, 2.32], 1, BOARD, 0.01, 0.228); // z tyłu sam numer linii
plate('F', [-0.2, 0.2], [0.7, 0.8], 2, DECAL, 0.01); plate('R', [-0.2, 0.2], [1.3, 1.4], 1, DECAL, 0.01);

// `least`: kawałki o krótszej przekątnej (śruby, klamki, listwy) z daleka pomijamy.
const by = (err, share, o, least = 0) => { const K = new Map(); for (const p of body) { const k = JSON.stringify([p.m, p.hub, !!p.g.attributes.uv]); if (!K.has(k)) K.set(k, { ...p, l: [] }); K.get(k).l.push(p.g); } return [...K.values()].flatMap(({ l, m, hub }) => { if (l[0].attributes.uv) return [{ g: joined(l), m, hub }]; let g = joined(l); if (least) { const big = islands(g).filter((q) => { const b = box(q); return b.max.distanceTo(b.min) > least; }); if (!big.length) return []; g = joined(big); } return [{ g: simplify(g, share, err, o), m, hub }]; }); };
const near = by(0.004, 0.05, { lock: false, soft: false }), rough = by(0.02, 0.01, { lock: false, soft: false }, 0.12), all = box(joined(body.map((p) => { const g = p.g.clone(); g.deleteAttribute('uv'); return g; })));
// Uproszczenie potrafi odwrócić wąski trójkąt, więc daleką wersję sprawdzamy promieniami jeszcze raz.
const treeF = treeOf([...rough.map((p) => { const g = p.g.clone(); g.deleteAttribute('uv'); return g; }), wall(12, 0.02, 2.4, 0, 0.2, 0)]), far = rough.flatMap((p) => { if (p.g.attributes.uv) return [p]; const g = outward(p.g, treeF, true); return g ? [{ ...p, g }] : []; });
console.log('źródło', parts.reduce((s, p) => s + tris(p.g), 0), 'wymiary', all.min.toArray().map((v) => +v.toFixed(2)), all.max.toArray().map((v) => +v.toFixed(2)));
if (process.argv[3]) (await import('node:fs')).writeFileSync(process.argv[3], JSON.stringify([near, far].map((L) => L.map((p) => ({ m: p.m, P: [...p.g.attributes.position.array].map((v) => +v.toFixed(4)), I: [...p.g.index.array], hub: p.hub })))));
save(fileURLToPath(new URL('../../public/modele/pojazdy/autobus.dat', import.meta.url)), [near, far], { id: 'autobus', metr: 5000 });
