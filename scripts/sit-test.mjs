// Tester siedzących: każda osoba z obsady na każdej ławce, krześle, murku i kręgu, policzona z jej własnej siatki (poziom 2 z miasto.dat) i z prawdziwej siatki mebla. Bez przeglądarki.
// Sprawdza: przód mebla, biodra na siedzisku, plecy przy oparciu, stopy na ziemi, przenikanie z meblem i z sąsiadem. `--lista` wypisuje każdy błąd.
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Traffic } from '../src/traffic/traffic.js';
import { planScenes } from '../src/people/scenes.js';
import { bakeClips } from '../src/people/clips.js';
import { Obsada, OSOBY } from '../src/people/obsada.js';
import { person } from '../src/people/wardrobe.js';
import { miasto, spodSiedzenia } from './osoba.mjs';
import { seatLift } from '../src/people/siedziska.js';
import { buildFurniture } from '../src/world/furniture.js';
import { SPOTS, TALKS, layout } from '../src/audio/glosy.js';
import { BENCH_SEATS } from '../src/underground/dworzec-podrozni.js';
import { BENCHES as PERON, toWorld as naDworcu, Y as DWORZEC } from '../src/underground/dworzec-plan.js';
import { HALL } from '../src/landmarks/dworzec-hala.js';
import { STOLY, LAWKA, naStole } from '../src/people/karciarze-scena.js';
import { KRZESLA, kat, zeBaked } from '../src/misje/randka/miejsce.js';
import { LAWKA_MIASTA } from '../src/world/furniture.js';
import { BENCHES as ZAGRODA, CANOPY, DOMES, FRAME, toLocal, toWorld as wZagrodzie } from '../src/skate/zagroda.js';
import { FRAME as PF, DEPTH, toWorld as naPatelni } from '../src/landmarks/patelnia.js';

const TOL = { mebel: 0.035, deska: 0.02, plecionka: 0.03, siedzisko: 0.085, biodra: 0.056, stopy: 0.046, plecy: 0.16, sąsiad: 14 }, LIST = process.argv.includes('--lista'), PHASES = 6;
const read = async () => applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))));
const city = await read(), world = CollisionWorld.fromCity(city), T = new Traffic(city, { blocked: (x, z, y = 0) => world.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => world.hits(x, z, y + 0.4, r, 1) }), plan = planScenes(city, world, T.walkers.board.stops);

// --- Meble jako wypukłe części w układzie świata: { planes, box, back } ---
const hull = (pos, tri) => { const planes = [], seen = new Set(), b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of pos) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], p[i]); b[i + 3] = Math.max(b[i + 3], p[i]); }
  for (const [i, j, k] of tri) { const A = pos[i], B = pos[j], C = pos[k], u = B.map((v, n) => v - A[n]), v = C.map((q, n) => q - A[n]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-9) continue; const q = n.map((w) => w / l), d = q[0] * A[0] + q[1] * A[1] + q[2] * A[2], key = [...q, d].map((w) => Math.round(w * 200)).join(); if (!seen.has(key)) { seen.add(key); planes.push([...q, d]); } }
  // Część wygięta (oparcie fotelika): otoczka wypukła zakryłaby też siedzącego, więc głębokość liczy się od najbliższego trójkąta.
  const bent = pos.some((p) => planes.every((q) => q[3] - q[0] * p[0] - q[1] * p[1] - q[2] * p[2] > 0.02)) || planes.some((q) => pos.some((p) => q[0] * p[0] + q[1] * p[1] + q[2] * p[2] - q[3] > 0.02));
  return { planes, b, faces: bent ? tri.map((t) => new THREE.Triangle(...t.map((i) => new THREE.Vector3(...pos[i])))) : null }; };
const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), P3 = new THREE.Vector3(), P4 = new THREE.Vector3();
const inBent = (faces, p) => { // w środku, gdy suma kątów bryłowych ścian daje pełny kąt; głębokość = odległość od najbliższej ściany
  P0.set(...p); let best = 9, w = 0; for (const f of faces) { f.closestPointToPoint(P0, P1); best = Math.min(best, P1.distanceTo(P0)); const [a, b, c] = [f.a, f.b, f.c].map((q, i) => [P1, P2, P3][i].copy(q).sub(P0)), A = a.length(), B = b.length(), C = c.length(); w += 2 * Math.atan2(a.dot(P4.copy(b).cross(c)), A * B * C + a.dot(b) * C + b.dot(c) * A + c.dot(a) * B); } return Math.abs(w) > 2 * Math.PI ? best : 0; };
const split = (g) => { // siatka scalona z klocków -> osobne klocki (wspólne wierzchołki po położeniu)
  const p = g.attributes.position, idx = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i), up = Array.from({ length: p.count }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; let start = 0; const at = new Map();
  for (let i = 0; i < idx.length; i += 3) { up[find(idx[i + 1])] = find(idx[i]); up[find(idx[i + 2])] = find(idx[i]); }
  const col = g.attributes.color, tag = (i) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`; for (let i = 0; i < p.count; i++) { if (at.has(tag(i)) && Math.abs(i - at.get(tag(i))) < 90) up[find(i)] = find(at.get(tag(i))); at.set(tag(i), i); }
  const parts = new Map(); for (let i = 0; i < idx.length; i += 3) { const k = find(idx[i]); if (!parts.has(k)) parts.set(k, []); parts.get(k).push([idx[i], idx[i + 1], idx[i + 2]]); } return [...parts.values()].map((tri) => { const ids = [...new Set(tri.flat())], n = new Map(ids.map((v, i) => [v, i])); return { pos: ids.map((i) => [p.getX(i), p.getY(i), p.getZ(i)]), tri: tri.map((t) => t.map((v) => n.get(v))) }; }); };
const block = (x0, x1, z0, z1, y0, y1, to) => { const pos = []; for (const y of [y0, y1]) for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { const [X, Z] = to(x, z); pos.push([X, y, Z]); } return hull(pos, [[0, 1, 2], [4, 6, 5], [0, 5, 1], [0, 4, 5], [1, 6, 2], [1, 5, 6], [2, 7, 3], [2, 6, 7], [3, 4, 0], [3, 7, 4]]); };
const goods = []; // { kind, x, z, parts, backs, top, front? }
const M = new THREE.Matrix4(), V = new THREE.Vector3(), cache = new Map();
for (const t of Object.values(city.tiles)) for (const m of buildFurniture(t)) {
  if (!m.isInstancedMesh) continue; const n = m.geometry.attributes.position.count; let c = cache.get(m.geometry); if (c === undefined) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, kind = Math.abs(b.max.x - 0.5) < 0.01 && b.max.y > 0.4 && b.max.y < 0.47 && b.max.z < 0.3 ? 'ławka bez oparcia' : Math.abs(b.max.x - 0.5) < 0.01 && b.max.y > 0.75 && b.max.y < 0.9 && b.min.z < -0.28 && b.max.z < 0.3 ? 'ławka z oparciem' : /^ogródek/.test(m.geometry.name) ? 'krzesło kawiarniane' : null; cache.set(m.geometry, (c = kind && { kind, parts: split(m.geometry) })); } if (!c) continue;
  for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const parts = c.parts.map((q) => { const h = hull(q.pos.map((p) => V.set(...p).applyMatrix4(M).toArray()), q.tri); h.y = [Math.min(...q.pos.map((p) => p[1])), Math.max(...q.pos.map((p) => p[1]))]; const l = q.pos.reduce((s, p) => [s[0] + p[0] / q.pos.length, s[1] + p[2] / q.pos.length], [0, 0]); h.back = c.kind === 'ławka z oparciem' ? h.y[1] > 0.5 && l[1] < -0.2 : c.kind === 'krzesło kawiarniane' ? h.y[0] > 0.44 && h.y[1] < 0.95 && Math.hypot(...l) > 0.85 && Math.hypot(...l) < 1 : false; h.seat = h.y[1] < 0.48 && h.y[0] > 0.38; h.c = V.set(l[0], 0, l[1]).applyMatrix4(M).toArray(); return h; }).filter((h) => h.y[0] < 1.4), e = M.elements; goods.push({ kind: c.kind, x: e[12], z: e[14], y: e[13], top: e[13] + (c.kind === 'krzesło kawiarniane' ? 0.467 : 0.451), ang: Math.atan2(e[10], e[8]), parts }); }
}
LAWKA_MIASTA.near.computeBoundingBox(); { const top = LAWKA_MIASTA.near.boundingBox.max.y; STOLY.forEach((_, nr) => { for (const q of [1, -1]) { const [x, z] = naStole(nr, 0, q * LAWKA.v); goods.push({ kind: 'ławka karciarzy', x, z, y: 0, r: LAWKA.L / 2, top, parts: [Object.assign(block(-LAWKA.L / 2, LAWKA.L / 2, q * LAWKA.v - 0.22, q * LAWKA.v + 0.22, top - 0.05, top, (u, v) => naStole(nr, u, v)), { seat: true })] }); } }); }
// Krzesła w ogródku „Baked” wczytuje dopiero gra (public/modele/baked.glb), więc tu są siedzisko i oparcie o zmierzonych wymiarach.
for (const k of KRZESLA) { const [x, z] = zeBaked(k.u, k.v), a = kat(k.a), to = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v]; goods.push({ kind: 'krzesło w Baked', x, z, y: 0, r: 0.2, top: 0.45, ang: a, parts: [Object.assign(block(-0.2, 0.27, -0.215, 0.215, 0.42, 0.45, to), { seat: true }), Object.assign(block(-0.27, -0.23, -0.2, 0.2, 0.55, 0.95, to), { back: true })] }); }
{ const seat = (h) => Object.assign(h, { seat: true }), a = FRAME.angle * Math.PI / 180; ZAGRODA.forEach(([u0, u1, v0, v1, h]) => { const [x, z] = wZagrodzie((u0 + u1) / 2, (v0 + v1) / 2); goods.push({ kind: 'ława w Zagrodzie', x, z, y: 0, r: Math.hypot(u1 - u0, v1 - v0) / 2, top: h, parts: [seat(block(u0, u1, v0, v1, 0, h, wZagrodzie))] }); });
  const [X, Z] = wZagrodzie(CANOPY.u, CANOPY.v); goods.push({ kind: 'stołek w Zagrodzie', x: X, z: Z, y: 0, r: 1.2, top: 0.45, parts: [block(CANOPY.u - 0.45, CANOPY.u + 0.45, CANOPY.v - 0.45, CANOPY.v + 0.45, 0.69, 0.75, wZagrodzie), block(CANOPY.u - 0.12, CANOPY.u + 0.12, CANOPY.v - 0.12, CANOPY.v + 0.12, 0, 0.69, wZagrodzie), ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([p, q]) => seat(block(CANOPY.u + p * 0.85 - 0.2, CANOPY.u + p * 0.85 + 0.2, CANOPY.v + q * 0.85 - 0.2, CANOPY.v + q * 0.85 + 0.2, 0, 0.45, wZagrodzie)))] });
  for (const [u, v, r] of DOMES) if (r > 1) { const [x, z] = wZagrodzie(u, v); goods.push({ kind: 'kopuła w Zagrodzie', x, z, y: 0, r: r + 0.2, top: 0.45, dome: r, parts: [] }); }
  for (const [u, v] of [[-6, 23], [8, 27]]) { const [x, z] = naPatelni(u, v), ring = (r0, r1, y0, y1) => Array.from({ length: 28 }, (_, i) => { const p = [i, i + 1].map((k) => (k / 28) * 2 * Math.PI), q = [[r0, p[0]], [r1, p[0]], [r1, p[1]], [r0, p[1]]].map(([r, f]) => [x + r * Math.cos(f), z + r * Math.sin(f)]), pos = [y0, y1].flatMap((y) => q.map(([A, B]) => [A, y - DEPTH, B])); return hull(pos, [[0, 1, 2], [4, 6, 5], [0, 5, 1], [0, 4, 5], [1, 6, 2], [1, 5, 6], [2, 7, 3], [2, 6, 7], [3, 4, 0], [3, 7, 4]]); }); goods.push({ kind: 'krąg donicy na patelni', x, z, y: -DEPTH, r: 1.9, top: 0.5 - DEPTH, parts: [...ring(1.1, 1.7, 0.42, 0.5).map(seat), ...ring(0.9, 1.25, 0, 0.42), ...ring(0.9, 1.08, 0.5, 0.75)] }); }
  for (const [u, v] of PERON) { const [x, z] = naDworcu(u, v), P = DWORZEC.platform, b = (a0, a1, b0, b1, y0, y1, k) => Object.assign(block(u + a0, u + a1, v + b0, v + b1, P + y0, P + y1, naDworcu), k); goods.push({ kind: 'ławka na peronie Dworca', x, z, y: P, r: 1.6, top: P + 0.45, parts: [b(-1.45, 1.45, -0.49, -0.05, 0.4, 0.45, { seat: true }), b(-1.45, 1.45, 0.05, 0.49, 0.4, 0.45, { seat: true }), b(-1.45, 1.45, -0.03, 0.03, 0.45, 0.85, { back: true, both: true }), ...[-1.1, 1.1].map((d) => b(d - 0.04, d + 0.04, -0.45, 0.45, 0, 0.4, {}))] }); } }

// --- Siedzący ---
const sitters = plan.spots.filter((s) => /^sit/.test(s.clip)).map((s) => ({ from: 'stałe miejsca', x: s.x, y: s.y, z: s.z, ang: s.ang, clip: s.clip, who: person(s.seed, s.opt) }));
for (const s of plan.seats) for (const seed of [0.21, 0.67]) sitters.push({ from: 'przechodnie', solo: true, x: s.x, y: 0, z: s.z, ang: s.a, clip: 'sit', who: person(seed, { without: ['tote'] }), step: true });
{ const seen = new Set(); for (const r of TALKS) { const p = SPOTS[r.gdzie]; if (!p?.lawka || r.postawa !== 'siedzi' || seen.has(r.gdzie)) continue; seen.add(r.gdzie); layout(r, p).forEach((s, i) => s?.sit && sitters.push({ from: 'rozmowy', x: s.x, y: p.y ?? 0, z: s.z, ang: s.ang, clip: 'sit', who: person(0.3 + i * 0.3, {}) })); } }
{ const B = Math.atan2(HALL.s, HALL.c); for (const [no, l] of Object.entries(BENCH_SEATS)) l.forEach(([u, v, dir], i) => { const [x, z] = naDworcu(u, v); sitters.push({ from: 'perony', x, y: DWORZEC.platform, z, ang: B + dir, clip: i % 3 === 1 ? 'sitPhone' : 'sit', who: person((i * 0.618 + +no * 0.13) % 1, { without: ['tote', 'backpack', 'cross'] }) }); }); }

// --- Ciało w pozie: siatka osoby wybranej z obsady, te same wagi kości co w miasto.js ---
{ const O = new Obsada(); for (const s of sitters) O.obsadz(s.who, { spot: s }); }
const baked = bakeClips(), { cialo, bodies } = await miasto(), spody = new Map(), spod = (nr) => { if (!spody.has(nr)) spody.set(nr, spodSiedzenia(nr, cialo, baked)); return spody.get(nr); };
const CZESC = (b) => (b >= 14 ? 'stopa' : b >= 12 ? 'łydka' : b >= 10 ? 'udo' : b >= 4 ? 'ręka' : 'tułów');
function pose(o, f) {
  const C = baked.CLIPS[o.clip], D = baked.data, R = (C.row + Math.min(C.n, Math.round(f * C.n))) * baked.width * 4, out = [], k = o.who.tall, c = Math.cos(o.ang), s = Math.sin(o.ang), low = seatLift(o.who), dluga = !!OSOBY[o.who.osoba].dluga;
  for (const v of cialo(o.who.osoba)) { const P = [0, 0, 0]; let kto = 0, waga = 0; for (const [b, w, p] of v) { if (w > waga) { waga = w; kto = b; } for (let r = 0; r < 3; r++) { const q = R + b * 12 + r * 4; P[r] += w * (D[q] * p[0] + D[q + 1] * p[1] + D[q + 2] * p[2] + D[q + 3]); } }
    if (kto === 3) continue; const cz = CZESC(kto);
    out.push([o.x + (o.step ? c * 0.4 * (1 - k) : 0) + (P[0] * c - P[2] * s) * k, o.y + low + P[1] * k, o.z + (o.step ? s * 0.4 * (1 - k) : 0) + (P[0] * s + P[2] * c) * k, cz, P[0] * k, P[1] * k + low, dluga && (cz === 'udo' || cz === 'tułów')]);
  } return out;
}
const depth = (h, p) => { const b = h.b; if (p[0] < b[0] || p[0] > b[3] || p[1] < b[1] || p[1] > b[4] || p[2] < b[2] || p[2] > b[5]) return 0; if (h.faces) return inBent(h.faces, p); let d = 9; for (const q of h.planes) { const e = q[3] - q[0] * p[0] - q[1] * p[1] - q[2] * p[2]; if (e <= 0) return 0; if (e < d) d = e; } return d; };
const kinds = {}, bad = [], worst = {}, note = (o, why, v) => { o.bad ??= {}; o.bad[why] = Math.max(o.bad[why] ?? 0, v); };
// `planes` skierowane na zewnątrz: przy odwrotnych trójkątach (lustrzany kawałek) odwracamy raz.
for (const g of goods) for (const h of g.parts) { const c = [0, 1, 2].map((i) => (h.b[i] + h.b[i + 3]) / 2); h.planes = h.planes.map((q) => (q[3] - q[0] * c[0] - q[1] * c[1] - q[2] * c[2] < 0 ? q.map((v) => -v) : q)); }
for (const o of sitters) {
  let best = null, bd = 1.6; for (const g of goods) { if (Math.abs(g.y - o.y) > 1) continue; const d = Math.max(0, Math.hypot(g.x - o.x, g.z - o.z) - (g.r ?? 0)); if (d < bd) { bd = d; best = g; } } o.g = best; if (!best) { o.kind = 'bez mebla'; note(o, 'bez mebla', 1); continue; } o.kind = best.kind;
  const seat = best.dome ? null : best.parts.filter((h) => h.seat), c = Math.cos(o.ang), s = Math.sin(o.ang), P = o.pts = []; const hip = o.y + seatLift(o.who) + spod(o.who.osoba) * o.who.tall - best.top; let foot = 9, back = -9;
  { const backs = best.parts.filter((h) => h.back && Math.hypot((h.b[0] + h.b[3]) / 2 - o.x, (h.b[2] + h.b[5]) / 2 - o.z) < 1.3); if (backs.length) { const near = backs.reduce((a, h) => { const d = Math.hypot(...[0, 2].map((i) => (h.b[i] + h.b[i + 3]) / 2 - [o.x, 0, o.z][i])); return d < a[0] ? [d, h] : a; }, [9, null])[1], bx = (near.b[0] + near.b[3]) / 2 - o.x, bz = (near.b[2] + near.b[5]) / 2 - o.z, front = best.kind === 'ławka z oparciem' ? Math.cos(o.ang - best.ang) : best.kind === 'krzesło kawiarniane' ? -(bx * c + bz * s) / Math.hypot(bx, bz) : near.both ? 1 : 1; if (front < 0.6) note(o, 'tyłem lub bokiem do przodu mebla', front); } o.hasBack = backs.length > 0; }
  for (let i = 0; i < PHASES; i++) { const pts = pose(o, i / PHASES); if (!i) o.pts = pts; for (const p of pts) {
    if (p[3] === 'stopa') foot = Math.min(foot, p[1] - o.y); if (p[3] === 'tułów' && p[5] > 0.55 && p[5] < 0.85) back = Math.max(back, -p[4]);
    if (best.dome) continue; for (const h of best.parts) { if (p[6] && !h.back) continue; /* spódnica układa się na siedzisku */ if (h.faces && p[3] === 'ręka') continue; /* ręce leżą na poręczach fotelika */ const d = depth(h, p); if (d > (h.seat ? TOL.siedzisko : h.faces ? TOL.plecionka : h.back ? TOL.deska : TOL.mebel)) note(o, h.back ? 'ciało w oparciu' : h.seat ? `${p[3]} w siedzisku` : `${p[3]} w nodze lub stole`, d); } } }
  if (!best.dome && Math.abs(hip + 0.015) > TOL.biodra) note(o, hip > 0 ? 'biodra nad siedziskiem' : 'biodra w siedzisku', Math.abs(hip)); const low = o.who.age < 0.2 ? seatLift(o.who) : 0; /* dziecku nogi nie sięgają ziemi */ if (Math.abs(foot - low) > TOL.stopy) note(o, foot > 0 ? 'stopy nad ziemią' : 'stopy w ziemi', Math.abs(foot)); (worst[o.kind] ??= { hip: [], foot: [] }).hip.push(hip); worst[o.kind].foot.push(foot);
  { const X = o.x + c * 0.5, Z = o.z + s * 0.5; if (world.hits(X, Z, o.y + 0.5, 0.08, 0.6)) note(o, 'nogi w ścianie', 1); }
  if (o.hasBack) { let gap = 9; const front = best.parts.filter((h) => h.back); for (const p of o.pts) if (p[3] === 'tułów') for (const h of front) { const b = h.b; if (p[1] < b[1] - 0.03 || p[1] > b[4] + 0.03) continue; /* 3 cm zapasu: oszczędna siatka miewa plecy tylko na wysokości szpary między deskami */ let e = -9; for (const q of h.planes) if (Math.abs(q[1]) < 0.5) e = Math.max(e, q[0] * p[0] + q[1] * p[1] + q[2] * p[2] - q[3]); gap = Math.min(gap, e); } (worst[o.kind].back ??= []).push(gap); if (gap > TOL.plecy) note(o, 'plecy daleko od oparcia', gap); }
}
// Sąsiedzi: wspólne kostki 3 cm powierzchni obu ciał w tej samej chwili.
const vox = (p) => `${Math.floor(p[0] / 0.03)},${Math.floor(p[1] / 0.03)},${Math.floor(p[2] / 0.03)}`; const near = new Map(); for (const o of sitters) if (!o.solo) { const k = `${Math.floor(o.x / 2)},${Math.floor(o.z / 2)}`; if (!near.has(k)) near.set(k, []); near.get(k).push(o); }
let pairs = 0; for (const a of sitters) if (!a.solo && a.pts) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of near.get(`${Math.floor(a.x / 2) + i},${Math.floor(a.z / 2) + j}`) ?? []) { if (b.x < a.x || b === a || !b.pts || Math.hypot(a.x - b.x, a.z - b.z) > 1.3 || Math.abs(a.y - b.y) > 0.6) continue; pairs++; const A = new Set(a.pts.map(vox)), B = new Set(b.pts.map(vox)); let n = 0; for (const k of B) if (A.has(k)) n++; if (n > TOL.sąsiad) { note(a, 'przenika sąsiada', n); note(b, 'przenika sąsiada', n); } }
for (const o of sitters) { const k = (kinds[`${o.kind} | ${o.from}`] ??= { n: 0, bad: 0, why: {} }); k.n++; if (o.bad) { k.bad++; for (const w in o.bad) k.why[w] = (k.why[w] ?? 0) + 1; } }
let all = 0; for (const [k, v] of Object.entries(kinds)) { all += v.bad; console.log(`${k}: ${v.bad} z ${v.n} źle`, Object.entries(v.why).map(([w, n]) => `${w} ${n}`).join(', ')); }
const mid = (l) => { l = [...l].sort((a, b) => a - b); return [0, 0.5, 1].map((q) => (l[Math.min(l.length - 1, Math.floor(q * l.length))] * 100).toFixed(1)).join(' / '); }; for (const k in worst) console.log(`  ${k}: biodra nad siedziskiem ${mid(worst[k].hip)} cm, stopy ${mid(worst[k].foot)} cm${worst[k].back ? `, plecy od oparcia ${mid(worst[k].back)} cm` : ''} (najmniej / środek / najwięcej)`);
if (LIST) for (const o of sitters) if (o.bad) console.log(OSOBY[o.who.osoba].id, o.who.tall.toFixed(2), o.kind, o.from, o.clip, o.x.toFixed(2), o.z.toFixed(2), Object.entries(o.bad).map(([w, v]) => `${w} ${v.toFixed(2)}`).join(', '));
{ const l = [...spody].map(([nr, y]) => [y, OSOBY[nr].id]).sort((a, b) => a[0] - b[0]); console.log(`spód siedzącego (cm): ${l.slice(0, 4).map(([y, id]) => `${id} ${(y * 100).toFixed(1)}`).join(', ')} … ${l.slice(-4).map(([y, id]) => `${id} ${(y * 100).toFixed(1)}`).join(', ')}`); }
console.log(`siedzący: ${sitters.length} (sąsiadujące pary ${pairs}), źle ${all}`); if (all) { console.log('BŁĄD: siedzący'); process.exit(1); } console.log('Wszyscy siedzą dobrze.');
