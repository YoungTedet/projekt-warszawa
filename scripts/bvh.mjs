// Nagrania ruchu → nasz szkielet (src/people/rig.js). Moduł i narzędzie z wiersza poleceń.
//   node scripts/bvh.mjs info <plik>                      kości, liczba klatek, czas
//   node scripts/bvh.mjs klip <plik> <od s> <do s> <wyjście.json> [--petla] [--raz] [--chod] [--n 32] [--siedzi]
//   node scripts/bvh.mjs test                             próba na własnym pliku: nasz ruch → BVH → z powrotem
// Czyta .bvh oraz .glb/.gltf. Klatka wynikowa to poza dla solve() (hip, pelvis, spine, chest, headAbs, footL/R {p, R}, armL/R {to, pole, handM}), więc można ją dalej poprawiać; gra czyta ją przez nagrany() z klipy-wspolne.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { J, solve, add, sub, mul, dot, cross, norm, app, euler } from '../src/people/rig.js';

// Macierze 3×3 jako kolumny, jak w rig.js.
const mm = (A, B) => B.map((c) => app(A, c)), T = (M) => [0, 1, 2].map((c) => [0, 1, 2].map((r) => M[r][c])), I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), D = Math.PI / 180;
const turn = { X: (a) => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; }, Y: (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; }, Z: (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; } };
const frameOf = (z, y) => { z = norm(z); y = norm(sub(y, mul(z, dot(y, z)))); return [cross(y, z), y, z]; }; // z dokładnie, y w przybliżeniu
export const toEuler = (M) => { const a = Math.asin(clamp(M[0][1], -1, 1)), yaw = Math.atan2(-M[0][2], M[0][0]), N = mm(T(mm(turn.Y(yaw), turn.Z(a))), M); return [yaw, -a, Math.atan2(N[1][2], N[1][1])]; };
const half = (M) => { const c = clamp((M[0][0] + M[1][1] + M[2][2] - 1) / 2, -1, 1), a = Math.acos(c); if (a < 1e-5) return I; const k = norm([M[1][2] - M[2][1], M[2][0] - M[0][2], M[0][1] - M[1][0]]), s = Math.sin(a / 2), q = Math.cos(a / 2), v = 1 - q, [x, y, z] = k; return [[q + x * x * v, x * y * v + z * s, x * z * v - y * s], [x * y * v - z * s, q + y * y * v, y * z * v + x * s], [x * z * v + y * s, y * z * v - x * s, q + z * z * v]]; };

// ---------- odczyt ----------
// Wynik obu czytników: { joints: [{ name, parent, end }], rest: [położenia], n, dt, world(i) → [{ p, R }] }. Jednostki pliku; R = obrót względem pozycji spoczynkowej.
export function readBVH(text) {
  const w = text.split(/\s+/).filter(Boolean), joints = [], stack = []; let i = 0, chans = 0;
  for (; i < w.length && w[i] !== 'MOTION'; i++) {
    if (w[i] === 'ROOT' || w[i] === 'JOINT') { joints.push({ name: w[++i], parent: stack.at(-1) ?? -1, offset: [0, 0, 0], ch: [], at: chans }); } else if (w[i] === 'End') { i++; joints.push({ name: `${joints[stack.at(-1)].name}_koniec`, parent: stack.at(-1), offset: [0, 0, 0], ch: [], at: 0, end: true }); }
    else if (w[i] === '{') stack.push(joints.length - 1); else if (w[i] === '}') stack.pop(); else if (w[i] === 'OFFSET') { joints.at(-1).offset = [+w[i + 1], +w[i + 2], +w[i + 3]]; i += 3; } else if (w[i] === 'CHANNELS') { const n = +w[++i]; joints.at(-1).at = chans; joints.at(-1).ch = w.slice(i + 1, i + 1 + n); chans += n; i += n; }
  }
  if (w[i] !== 'MOTION' || w[i + 1] !== 'Frames:') throw new Error('To nie jest plik BVH'); const n = +w[i + 2], dt = +w[i + 5], data = new Float64Array(n * chans); i += 6; if (w.length - i < n * chans) throw new Error('Plik BVH jest ucięty'); for (let k = 0; k < n * chans; k++) data[k] = +w[i + k];
  const rest = []; joints.forEach((j) => rest.push(j.parent < 0 ? [0, 0, 0] : add(rest[j.parent], j.offset)));
  const world = (f) => { const out = []; for (const j of joints) { let R = I, p = [...j.offset], moved = false; j.ch.forEach((c, k) => { const v = data[f * chans + j.at + k]; if (c.endsWith('position')) { if (!moved) { p = j.parent < 0 ? [0, 0, 0] : p; moved = true; } p['XYZ'.indexOf(c[0])] = v; } else R = mm(R, turn[c[0]](v * D)); }); const P = out[j.parent]; out.push(P ? { p: add(P.p, app(P.R, p)), R: mm(P.R, R) } : { p, R }); } return out; };
  return { joints: joints.map(({ name, parent, end, offset }) => ({ name, parent, end: !!end, offset })), rest, n, dt, world };
}
// glTF: jedna animacja z pliku .glb lub .gltf z danymi w środku.
export function gltfClips(buf) { const { g } = openGltf(buf); return (g.animations ?? []).map((a) => a.name); }
function openGltf(buf) {
  let g, bin = null; if (buf.readUInt32LE(0) === 0x46546c67) { let o = 12; while (o < buf.length) { const L = buf.readUInt32LE(o), t = buf.readUInt32LE(o + 4), c = buf.subarray(o + 8, o + 8 + L); if (t === 0x4e4f534a) g = JSON.parse(c.toString()); else if (t === 0x004e4942) bin = c; o += 8 + L; } } else g = JSON.parse(buf.toString());
  const bufs = g.buffers.map((b) => (b.uri ? (b.uri.startsWith('data:') ? Buffer.from(b.uri.split(',')[1], 'base64') : (() => { throw new Error('Bufor poza plikiem'); })()) : bin)), size = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 };
  const read = (k) => { const a = g.accessors[k], v = g.bufferViews[a.bufferView], c = size[a.type], step = v.byteStride ?? c * 4, o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), out = []; if (a.componentType !== 5126) throw new Error('Oczekiwane liczby float'); for (let i = 0; i < a.count; i++) { const r = []; for (let j = 0; j < c; j++) r.push(bufs[v.buffer].readFloatLE(o + i * step + j * 4)); out.push(r); } return out; }; return { g, read };
}
export function readGLTF(buf, name) {
  const { g, read } = openGltf(buf), A = g.animations.find((a) => a.name === name); if (!A) throw new Error(`Brak animacji ${name}`);
  const parent = new Map(); g.nodes.forEach((q, i) => (q.children ?? []).forEach((c) => parent.set(c, i))); const order = [], visit = (i) => { order.push(i); (g.nodes[i].children ?? []).forEach(visit); }; g.nodes.forEach((_, i) => { if (!parent.has(i)) visit(i); });
  const quat = ([x, y, z, w]) => [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
  const tracks = new Map(); let end = 0; for (const c of A.channels) { const s = A.samplers[c.sampler], t = read(s.input).map((v) => v[0]), v = read(s.output); end = Math.max(end, t.at(-1)); tracks.set(`${c.target.node}${c.target.path}`, { t, v: s.interpolation === 'CUBICSPLINE' ? v.filter((_, i) => i % 3 === 1) : v }); }
  const dt = 1 / 60, n = Math.max(2, Math.round(end / dt) + 1), at = (i, path, base, time) => { const k = tracks.get(`${i}${path}`); if (!k) return base; let j = 0; while (j < k.t.length - 2 && k.t[j + 1] < time) j++; if (k.t.length < 2) return k.v[0]; const u = clamp((time - k.t[j]) / (k.t[j + 1] - k.t[j] || 1), 0, 1), a = k.v[j], b = k.v[j + 1], s = path === 'rotation' && a.reduce((q, v, m) => q + v * b[m], 0) < 0 ? -1 : 1, r = a.map((v, m) => v + (s * b[m] - v) * u); if (path !== 'rotation') return r; const L = Math.hypot(...r); return r.map((v) => v / L); };
  const pose = (time) => { const out = []; order.forEach((i) => { const q = g.nodes[i], P = out[order.indexOf(parent.get(i))], t = time === null ? q.translation ?? [0, 0, 0] : at(i, 'translation', q.translation ?? [0, 0, 0], time), r = quat(time === null ? q.rotation ?? [0, 0, 0, 1] : at(i, 'rotation', q.rotation ?? [0, 0, 0, 1], time)), k = q.scale?.[0] ?? 1; out.push(P ? { p: add(P.p, mul(app(P.R, t), P.k)), R: mm(P.R, r), k: P.k * k } : { p: t, R: r, k }); }); return out; };
  const base = pose(null); return { joints: order.map((i) => ({ name: g.nodes[i].name ?? `${i}`, parent: order.indexOf(parent.get(i)), end: !(g.nodes[i].children ?? []).length })), rest: base.map((b) => b.p), n, dt, world: (f) => pose(f * dt).map((b, i) => ({ p: b.p, R: mm(b.R, T(base[i].R)) })) };
}

// ---------- nazwy kości ----------
const SIDE = (l) => (s) => l.map((n) => n.replace('%', s < 0 ? 'left' : 'right').replace('#', s < 0 ? 'l' : 'r')), NAMES = { hip: SIDE(['%upleg', '%upperleg', '%thigh', 'thigh_#', '%hip', '#hip']), knee: SIDE(['%leg', '%lowerleg', '%knee', 'calf_#', 'shin_#', '%shin']), foot: SIDE(['%foot', '%ankle', 'foot_#']), toe: SIDE(['%toebase', '%toe', 'ball_#', 'toe_#', '%foot_koniec', '%ankle_koniec']), shoulder: SIDE(['%arm', '%upperarm', 'upperarm_#', '%shoulder']), elbow: SIDE(['%forearm', '%lowerarm', 'lowerarm_#', '%elbow']), hand: SIDE(['%hand', '%wrist', 'hand_#']), finger: SIDE(['%handindex1', '%fingerbase', '%hand_koniec', '%wrist_koniec', 'middle_01_#', 'index_01_#']), pelvis: () => ['hips', 'pelvis', 'hip'], neck: () => ['neck', 'neck_01'], head: () => ['head'] };
const find = (b, key, s) => { const low = b.joints.map((j) => j.name.toLowerCase().replace(/^.*[:|]/, '')); for (const n of NAMES[key](s)) { const i = low.indexOf(n); if (i >= 0) return i; } return -1; };
export function mapBones(b) { const M = {}; for (const k of ['pelvis', 'neck', 'head']) M[k] = find(b, k); for (const k of ['hip', 'knee', 'foot', 'toe', 'shoulder', 'elbow', 'hand', 'finger']) M[k] = [find(b, k, -1), find(b, k, 1)]; const miss = Object.entries(M).filter(([k, v]) => k !== 'finger' && k !== 'toe' && [v].flat().includes(-1)).map(([k]) => k); if (miss.length) throw new Error(`Nie rozpoznaję kości: ${miss.join(', ')} (w pliku: ${b.joints.map((j) => j.name).join(' ')})`); return M; }

// Skala do metrów naszego człowieka (z długości nóg) i kierunki w pozycji spoczynkowej.
const L1 = J.hipY - J.kneeY, L2 = J.kneeY - J.ankleY, ARM = J.shoulderY - J.wristY;
function setup(b, M) {
  const r = b.rest, len = (i, j) => Math.hypot(...sub(r[i], r[j])), leg = (len(M.hip[0], M.knee[0]) + len(M.knee[0], M.foot[0]) + len(M.hip[1], M.knee[1]) + len(M.knee[1], M.foot[1])) / 2, arm = (len(M.shoulder[0], M.elbow[0]) + len(M.elbow[0], M.hand[0]) + len(M.shoulder[1], M.elbow[1]) + len(M.elbow[1], M.hand[1])) / 2;
  return { k: (L1 + L2) / leg, ka: ARM / arm, B0: frameOf(sub(r[M.hip[1]], r[M.hip[0]]), [0, 1, 0]) };
}
// Położenia stawów klatki f w metrach (skala naszego człowieka), y w górę, układ pliku. { nazwa: [x, y, z] }
export function joints(b, f, k = setup(b, mapBones(b)).k) { const W = b.world(f); return Object.fromEntries(b.joints.map((j, i) => [j.name, mul(W[i].p, k)])); }

// Klatki f0…f1 → pozy. Układ wynikowy: +x przód, +z prawo, początek pod biodrami.
// heading: 'start' (kierunek i miejsce z pierwszej klatki, droga zostaje), 'mean' (średni kierunek, droga zostaje), 'each' (co klatkę na nowo: ruch w miejscu)
// ground: ile dodać do wysokości; bez tego najniższa kostka trafia na wysokość J.ankleY. Stopy nie są przyklejane.
export function retarget(b, f0 = 0, f1 = b.n - 1, { heading = 'start', ground = null, step = 1 } = {}) {
  const M = mapBones(b), { k, ka, B0 } = setup(b, M), raw = []; for (let f = f0; f <= f1; f += step) raw.push(b.world(Math.round(f)));
  const facing = (W) => { const h = sub(W[M.hip[1]].p, W[M.hip[0]].p), s = sub(W[M.shoulder[1]].p, W[M.shoulder[0]].p), z = norm(add(norm([h[0], 0, h[2]]), mul(norm([s[0], 0, s[2]]), 0.35))); return cross([0, 1, 0], z); }, mid = (W) => mul(add(W[M.hip[0]].p, W[M.hip[1]].p), 0.5);
  let low = b.joints[M.neck].parent; while (b.joints[low].parent >= 0 && Math.hypot(...sub(b.rest[M.neck], b.rest[low])) * k < 0.1) low = b.joints[low].parent; // w CMU szyja leży w tym samym punkcie co jej rodzic
  const F = raw.map(facing), mean = norm(F.reduce(add, [0, 0, 0])), ankles = raw.flatMap((W) => [W[M.foot[0]].p[1], W[M.foot[1]].p[1]]).sort((a, c) => a - c), lift = ground ?? J.ankleY - k * ankles[Math.floor(ankles.length * 0.03)];
  const poses = raw.map((W, i) => {
    const X = heading === 'each' ? F[i] : heading === 'mean' ? mean : F[0], Z = cross(X, [0, 1, 0]), o = mid(raw[heading === 'each' ? i : 0]), dir = (v) => [dot(v, X), v[1], dot(v, Z)], place = (p) => { const d = sub(p, [o[0], 0, o[2]]); return add(mul(dir(d), k), [0, lift, 0]); }, turned = (j, base = B0) => mm(W[j].R, base).map(dir); // obrót kości w naszym układzie
    const Rp = turned(M.pelvis), up = sub(W[M.neck].p, mul(add(W[M.shoulder[0]].p, W[M.shoulder[1]].p), 0)), sp = norm(sub(up, W[low].p)); // kierunek górnego kręgosłupa
    const Rc = frameOf(dir(sub(W[M.shoulder[1]].p, W[M.shoulder[0]].p)), dir(sp)), rel = mm(T(Rp), Rc), h = toEuler(half(rel)), P = { hip: place(mid(W)), pelvis: toEuler(Rp), spine: h, chest: h, headAbs: toEuler(turned(M.head)) };
    for (const [s, q, a, f] of [[-1, 0, 'armL', 'footL'], [1, 1, 'armR', 'footR']]) { const hj = add(P.hip, app(Rp, [0, 0, s * J.hipZ])), rel = (n, m, c) => mul(dir(sub(W[n].p, W[m].p)), c), kn = add(hj, rel(M.knee[q], M.hip[q], k)), an = add(hj, rel(M.foot[q], M.hip[q], k)), pole = norm(sub(kn, mul(add(hj, an), 0.5))); P[f] = { p: an, R: turned(M.foot[q]), pole }; P[a] = null; }
    const jt = solve({ ...P, armL: {}, armR: {} }, tmp); for (const [s, q, a] of [[-1, 0, 'armL'], [1, 1, 'armR']]) {
      const sh = add(jt.chest, app(jt.Rc, [0, J.shoulderY - J.chestY, s * J.shoulderZ])), rel = (n) => mul(dir(sub(W[n].p, W[M.shoulder[q]].p)), ka), el = rel(M.elbow[q]), wr = rel(M.hand[q]); P[a] = { to: add(sh, wr), pole: norm(sub(el, mul(wr, 0.5))), handM: hand(b, M, W, q, s, dir, B0) };
    }
    return P;
  });
  poses.lift = lift; poses.k = k; if (heading === 'mean') poses.uklad = { k, X: mean, o: mid(raw[0]) }; return poses;
}
const tmp = new Float32Array(16 * 12);
// Dłoń: palce i wnętrze dłoni z pozycji spoczynkowej (w T-pozie wnętrze w dół, przy opuszczonych rękach do ciała).
function hand(b, M, W, q, s, dir, B0) { const r = b.rest, f0 = norm(M.finger[q] >= 0 && Math.hypot(...sub(r[M.finger[q]], r[M.hand[q]])) > 1e-6 ? sub(r[M.finger[q]], r[M.hand[q]]) : sub(r[M.hand[q]], r[M.elbow[q]])), n0 = f0[1] < -0.75 ? mul(B0[2], -s) : [0, -1, 0], R = W[M.hand[q]].R, f = dir(app(R, f0)), n = dir(app(R, n0)), Y = mul(f, -1), X = norm(cross(Y, mul(n, -s))); return [X, Y, cross(X, Y)]; }

// ---------- klip ----------
const mixP = (a, b, k) => (typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => mixP(v, b[i], k)) : Object.fromEntries(Object.keys(a).map((q) => [q, mixP(a[q], b[q], k)])));
const flat = (P) => [P.hip, P.footL.p, P.footR.p, P.armL.to, P.armR.to].flat().concat(mul(P.headAbs, 0.15), mul(P.pelvis, 0.2));
const round = (a) => (typeof a === 'number' ? Math.round(a * 1e4) / 1e4 : Array.isArray(a) ? a.map(round) : Object.fromEntries(Object.entries(a).map(([k, v]) => [k, round(v)])));
export const sample = (F, x) => { const i = Math.min(F.length - 2, Math.floor(x)); return mixP(F[i], F[i + 1], x - i); };
// Kąty Eulera bez przeskoku o 2π między klatkami.
export const smoothAngles = (F) => { for (let i = 1; i < F.length; i++) for (const n of ['pelvis', 'spine', 'chest', 'headAbs']) for (let j = 0; j < 3; j++) { while (F[i][n][j] - F[i - 1][n][j] > Math.PI) F[i][n][j] -= 2 * Math.PI; while (F[i][n][j] - F[i - 1][n][j] < -Math.PI) F[i][n][j] += 2 * Math.PI; } return F; };
// Najlepsze miejsce zamknięcia pętli: koniec najbardziej podobny do początku (położenie i prędkość).
export function closeLoop(F, share = 0.35, width = 0.12) { const n = F.length, V = F.map(flat), gap = (i) => { let d = 0; for (const o of [0, 3, 6]) for (let j = 0; j < V[0].length; j++) d += (V[i - 6 + o][j] - V[o][j]) ** 2; return d; }; let best = n - 1, low = 1e9; for (let i = Math.max(8, Math.floor(n * (1 - share))); i < n; i++) { const d = gap(i); if (d < low) { low = d; best = i; } } const w = Math.max(2, Math.round(best * width)), out = F.slice(0, best + 1); for (let j = 0; j <= w; j++) { const u = j / w, k = u * u * (3 - 2 * u), i = best - w + j; out[i] = mixP(out[i], { ...mixP(out[i], F[0], 1) }, k); } return { frames: out, gap: Math.sqrt(low / 3 / V[0].length) }; }
export function clip(b, from, to, { n = 32, loop = false, once = false, sits = false } = {}) {
  let F = smoothAngles(retarget(b, Math.round(from / b.dt), Math.min(b.n - 1, Math.round(to / b.dt)), { heading: loop || sits ? 'mean' : 'start' })), gap = 0; if (loop) ({ frames: F, gap } = closeLoop(F)); const dur = (F.length - 1) * b.dt, mean = F.reduce((q, P) => add(q, P.hip), [0, 0, 0]).map((v) => v / F.length), move = [-mean[0], sits ? 0.533 - mean[1] : 0, -mean[2]], shift = (P) => ({ ...P, hip: add(P.hip, move), armL: { ...P.armL, to: add(P.armL.to, move) }, armR: { ...P.armR, to: add(P.armR.to, move) }, footL: { ...P.footL, p: add(P.footL.p, [move[0], 0, move[2]]) }, footR: { ...P.footR, p: add(P.footR.p, [move[0], 0, move[2]]) } }); // siedzący: stopy zostają na ziemi, biodra na siedzisku 45 cm
  return { dur, once, gap, frames: Array.from({ length: n + 1 }, (_, i) => round(shift(sample(F, (i / n) * (F.length - 1))))) };
}
export const open = (path, name) => { const b = readFileSync(path); return /\.gl(b|tf)$/i.test(path) ? readGLTF(b, name) : readBVH(b.toString()); };

// ---------- próba: nasz ruch zapisany jako BVH i odczytany z powrotem ----------
export function writeBVH(poses, dt = 1 / 30, zero = false) { // zero: szyja w tym samym punkcie co jej rodzic, jak w CMU
  const z = (s, v) => s * v, R = [['Hips', -1, [0, J.hipY, 0], 0], ['Spine', 0, [0, J.spineY, 0], 1], ['Spine1', 1, [0, J.chestY, 0], 2], ['Neck', 2, [0, J.neckY, 0], 2], ['Head', 3, [0, J.neckY + 0.08, 0], 3]]; for (const [s, n, i] of [[-1, 'Left', 0], [1, 'Right', 1]]) { const q = R.length; R.push([`${n}Arm`, 2, [0, J.shoulderY, z(s, J.shoulderZ)], 4 + i], [`${n}ForeArm`, q, [0, J.elbowY, z(s, J.shoulderZ)], 6 + i], [`${n}Hand`, q + 1, [0, J.wristY, z(s, J.shoulderZ)], 8 + i], [`${n}UpLeg`, 0, [0, J.hipY, z(s, J.hipZ)], 10 + i], [`${n}Leg`, q + 3, [0, J.kneeY, z(s, J.hipZ)], 12 + i], [`${n}Foot`, q + 4, [0, J.ankleY, z(s, J.hipZ)], 14 + i]); }
  if (zero) { R.push(['Spine2', 2, [0, J.neckY, 0], 2]); R[3][1] = R.length - 1; } // kość zerowej długości
  // Nasz przód to +x, w BVH bywa nim +z: obracamy cały szkielet o 90°, żeby próba sprawdziła też zmianę układu. Jednostki: centymetry.
  const Q = turn.Y(-Math.PI / 2), put = (v) => mul(app(Q, v), 100), kids = R.map((_, i) => R.map((r, j) => (r[1] === i ? j : -1)).filter((j) => j >= 0)), order = [], num = (v) => v.map((x) => x.toFixed(5)).join(' ');
  const text = (i, d) => { order.push(i); const [n, p, at] = R[i], t = '\t'.repeat(d), o = p < 0 ? [0, 0, 0] : put(sub(at, R[p][2])); return `${t}${p < 0 ? 'ROOT' : 'JOINT'} ${n}\n${t}{\n${t}\tOFFSET ${num(o)}\n${t}\tCHANNELS ${p < 0 ? '6 Xposition Yposition Zposition' : '3'} Zrotation Yrotation Xrotation\n${kids[i].map((c) => text(c, d + 1)).join('')}${kids[i].length ? '' : `${t}\tEnd Site\n${t}\t{\n${t}\t\tOFFSET ${num(put(n.endsWith('Foot') ? [0.13, -0.07, 0] : n === 'Head' ? [0, 0.18, 0] : [0, -0.1, 0]))}\n${t}\t}\n`}${t}}\n`; }, tree = text(0, 0), out = new Float32Array(192);
  const rows = poses.map((P) => { solve(P, out); const G = R.map(([, , , b]) => { const k = b * 12; return [0, 1, 2].map((c) => [out[k + c], out[k + 4 + c], out[k + 8 + c]]); }), W = G.map((M) => mm(mm(Q, M), T(Q))), row = []; for (const i of order) { const p = R[i][1], M = p < 0 ? W[i] : mm(T(W[p]), W[i]); if (p < 0) row.push(num(put(P.hip))); const b = Math.asin(clamp(-M[0][2], -1, 1)); row.push(num([Math.atan2(M[0][1], M[0][0]) / D, b / D, Math.atan2(M[1][2], M[2][2]) / D])); } return row.join(' '); });
  return `HIERARCHY\n${tree}MOTION\nFrames: ${poses.length}\nFrame Time: ${dt.toFixed(6)}\n${rows.join('\n')}\n`;
}
async function test() {
  const { DEFS } = await import('../src/people/clips.js'), A = new Float32Array(192), B = new Float32Array(192); let bad = 0;
  for (const zero of [false, true]) for (const k of ['walkM', 'sit', 'sitTalk', 'talk', 'crossed', 'pick']) {
    const src = Array.from({ length: 24 }, (_, i) => DEFS[k].pose(i / 24)), b = readBVH(writeBVH(src, 1 / 30, zero)), got = retarget(b, 0, 23, { heading: 'start' }); let worst = 0, name = ''; const face = src[0], ref = solve(face, A);
    // Porównanie w układzie pierwszej klatki: odległości między stawami nie zależą od obrotu.
    src.forEach((P, i) => { const p = solve(P, A), g = solve(got[i], B), key = ['chest', 'neck', 'handL', 'handR', 'footL', 'footR']; for (const m of key) for (const n of key) { const e = Math.abs(Math.hypot(...sub(p[m], p[n])) - Math.hypot(...sub(g[m], g[n]))); if (e > worst) { worst = e; name = `${m}–${n} klatka ${i}`; } } const ang = (j, q) => dot(j.Rc[q], [0, 1, 0]); for (const q of [0, 1, 2]) worst = Math.max(worst, Math.abs(ang(p, q) - ang(g, q)) * 0.2); });
    console.log(`${worst < 0.03 ? 'OK  ' : 'BŁĄD'} ${k}${zero ? ' (szyja zerowej długości)' : ''}: największa różnica ${(worst * 1000).toFixed(1)} mm ${name}`); if (worst >= 0.03) bad++;
  }
  process.exit(bad ? 1 : 0);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [cmd, file, ...a] = process.argv.slice(2), opt = (n) => a.includes(`--${n}`), val = (n, d) => (opt(n) ? a[a.indexOf(`--${n}`) + 1] : d);
  if (cmd === 'test') await test();
  else if (cmd === 'info') { const buf = readFileSync(file); if (/\.gl(b|tf)$/i.test(file) && !opt('anim')) console.log(gltfClips(buf).join('\n')); else { const b = open(file, val('anim')); console.log(`${b.joints.length} kości, ${b.n} klatek po ${b.dt} s = ${(b.n * b.dt).toFixed(1)} s`); console.log(b.joints.map((j) => j.name).join(' ')); mapBones(b); } }
  else if (cmd === 'klip') { const c = clip(open(file, val('anim')), +a[0], +a[1], { n: +val('n', 32), loop: opt('petla'), once: opt('raz'), sits: opt('siedzi') }); writeFileSync(a[2], JSON.stringify(c)); console.log(`${a[2]}: ${c.dur.toFixed(2)} s, ${c.frames.length} klatek, szew ${(c.gap * 100).toFixed(1)} cm`); }
  else console.log(readFileSync(new URL(import.meta.url)).toString().split('\n').slice(1, 6).join('\n'));
}
