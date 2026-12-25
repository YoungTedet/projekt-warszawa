// Wypieka postacie Microsoft Rocketbox (MIT, docs/postacie-zrodla.md) do public/postacie: siatki na naszym szkielecie 16 kości, trzy dokładności, kształty twarzy i tekstury KTX2.
// Użycie: node scripts/postacie.mjs <folder z plikami NAZWA.mid.glb i NAZWA.low.glb> <ścieżka do ktx2-encoder/dist/node/index.js> [wszystko | siatki | tekstury | brakujace] [folder tekstur z postacie-starsze.py]
// Koder: npm i ktx2-encoder (MIT) poza projektem. Potrzebny ffmpeg (czyta WebP).
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { BONE as B, J } from '../src/people/rig.js';
import { MODELE, KSZTALTY } from '../src/people/postacie-spis.js';

const [SRC, KODER, CO = 'wszystko', STARSZE] = process.argv.slice(2), OUT = process.env.WYNIK ?? path.join(import.meta.dirname, '..', 'public', 'postacie'); fs.mkdirSync(OUT, { recursive: true });
globalThis.self ??= globalThis; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), key = (n) => n.replace(/^Bip0[12][ _]?/, '').replace(/[ _]/g, '').toLowerCase();

// Plik GLB bez obrazów (czyta je osobno ffmpeg).
function glb(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(28 + n), images = Object.fromEntries((j.images ?? []).map((i) => { const v = j.bufferViews[i.bufferView]; return [i.name.replace(/^[^_]+_/, ''), bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)]; }));
  for (const m of j.materials) { delete m.normalTexture; delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; } delete j.images; delete j.textures; delete j.samplers; j.extensionsUsed = j.extensionsUsed?.filter((e) => !/webp/.test(e)); j.extensionsRequired = j.extensionsRequired?.filter((e) => !/webp/.test(e));
  let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const h = Buffer.alloc(20); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + t.length + bin.length, 8); h.writeUInt32LE(t.length, 12); h.write('JSON', 16); const c = Buffer.alloc(8); c.writeUInt32LE(bin.length, 0); c.write('BIN\0', 4);
  const all = Buffer.concat([h, t, c, bin]); return { data: all.buffer.slice(all.byteOffset, all.byteOffset + all.length), images };
}
const raw = (buf, size) => new Uint8Array(execFileSync('ffmpeg', ['-loglevel', 'error', '-i', 'pipe:0', '-vf', `scale=${size}:${size}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'], { input: buf, maxBuffer: 1 << 26 }));

function ours(name) {
  const k = key(name); if (!k) return { t: 'pelvis' }; if (/^pelvis/.test(k)) return { t: 'pelvis' }; if (k === 'spine') return { t: 'spine' }; if (/^spine|clavicle/.test(k)) return { t: 'chest' }; if (/^neck/.test(k)) return { t: 'neck' }; const s = k[0] === 'l' ? 'L' : 'R';
  if (/^[lr]upperarm/.test(k)) return { t: 'uarm' + s }; if (/^[lr]forearm/.test(k)) return { t: 'farm' + s }; if (/^[lr](hand|finger)/.test(k)) return { t: 'hand' + s, finger: /finger/.test(k) }; if (/^[lr]thigh/.test(k)) return { t: 'thigh' + s }; if (/^[lr]calf/.test(k)) return { t: 'shin' + s }; if (/^[lr](foot|toe)/.test(k)) return { t: 'foot' + s }; return { t: 'head' };
}
const about = (p, ax, a) => M4().makeTranslation(p.x, p.y, p.z).multiply(M4().makeRotationAxis(ax, a)).multiply(M4().makeTranslation(-p.x, -p.y, -p.z));

// Postać w pozycji wyjściowej naszego szkieletu: tułów rozciągnięty w pionie, kończyny ułożone odcinkami, palce lekko zgięte, wzrost 1,76 m.
async function pose(file, zgiecie = [0.3, 0.3]) { // zgięcie palców: [wskazujący, pozostałe]
  const { data, images } = glb(file), gltf = await new Promise((ok, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(data, '', ok, no)), root = gltf.scene, turn = M4().set(0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1); root.updateMatrixWorld(true);
  const skins = [], at = {}, all = new Map(), box = new THREE.Box3(), v = V(); root.traverse((o) => { if (o.isSkinnedMesh) skins.push(o); else if (o.isMesh) throw new Error(`${file}: siatka bez kości ${o.name}`); });
  for (const m of skins) for (const b of m.skeleton.bones) { const o = ours(b.name), p = V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(turn), k = key(b.name); all.set(b, { ...o, p }); if (o.finger) { if (/finger2$/.test(k)) at['mid' + o.t.at(-1)] ??= p; } else if (!/toe|clavicle/.test(k) && !(o.t === 'head' && k !== 'head')) { if (o.t === 'chest') { if (!at.chest || p.y < at.chest.y) at.chest = p; } else at[o.t] ??= p; } }
  for (const m of skins) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { m.getVertexPosition(i, v); box.expandByPoint(v.applyMatrix4(m.matrixWorld).applyMatrix4(turn)); } }
  const S = 1.76 / (box.max.y - box.min.y), base = M4().makeScale(S, S, S).multiply(M4().makeTranslation(0, -box.min.y, 0)).multiply(turn), fix = (p) => V(p.x, p.y - box.min.y, p.z).multiplyScalar(S); for (const k in at) at[k] = fix(at[k]); for (const e of all.values()) e.p = fix(e.p);
  const hip = at.thighL.clone().add(at.thighR).multiplyScalar(0.5), sh = at.uarmL.clone().add(at.uarmR).multiplyScalar(0.5), M = {};
  const knots = [[hip.y, J.hipY], [Math.max(hip.y + 0.05, at.spine.y), J.spineY], [Math.max(at.spine.y + 0.06, at.chest.y), J.chestY], [sh.y, J.shoulderY]].filter((q, i, a) => !i || q[0] > a[i - 1][0] + 0.03), up = (y) => { if (y <= knots[0][0]) return y + knots[0][1] - knots[0][0]; for (let i = 1; i < knots.length; i++) if (y <= knots[i][0]) { const [a, A] = knots[i - 1], [b, C] = knots[i]; return A + ((y - a) * (C - A)) / (b - a); } const l = knots.at(-1); return y + l[1] - l[0]; };
  const limb = (from, to, A, C) => { const d = to.clone().sub(from), D = C.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(d.clone().normalize(), D.clone().normalize()), k = D.length() / d.length() - 1, n = d.normalize(), s = M4().set(1 + k * n.x * n.x, k * n.x * n.y, k * n.x * n.z, 0, k * n.y * n.x, 1 + k * n.y * n.y, k * n.y * n.z, 0, k * n.z * n.x, k * n.z * n.y, 1 + k * n.z * n.z, 0, 0, 0, 0, 1); return M4().makeTranslation(A.x, A.y, A.z).multiply(M4().makeRotationFromQuaternion(q)).multiply(s).multiply(M4().makeTranslation(-from.x, -from.y, -from.z)); };
  for (const [s, z] of [['L', -1], ['R', 1]]) {
    const E = V(0, J.elbowY, z * J.shoulderZ), W = V(0, J.wristY, z * J.shoulderZ), K = V(0, J.kneeY, z * J.hipZ), F = V(0, J.ankleY, z * J.hipZ), H = W.clone().add(V(0, -at['mid' + s].distanceTo(at['hand' + s]), 0)), f = at['foot' + s];
    M['uarm' + s] = limb(at['uarm' + s], at['farm' + s], V(0, J.shoulderY, z * J.shoulderZ), E); M['farm' + s] = limb(at['farm' + s], at['hand' + s], E, W); M['hand' + s] = limb(at['hand' + s], at['mid' + s], W, H); M['thigh' + s] = limb(at['thigh' + s], at['shin' + s], V(0, J.hipY, z * J.hipZ), K); M['shin' + s] = limb(at['shin' + s], f, K, F); M['foot' + s] = M4().makeTranslation(-f.x, 0, z * J.hipZ - f.z).multiply(M4().makeScale(1, J.ankleY / f.y, 1));
  }
  const bend = new Map(); for (const [b, e] of all) if (e.finger) { const s = e.t.at(-1), d = at['mid' + s].clone().sub(at['hand' + s]).normalize(), n = V(0, -1, 0).addScaledVector(d, d.y).normalize(), ax = d.clone().cross(n), chain = [], m = M4(); for (let o = b; o && all.get(o)?.finger; o = o.parent) chain.unshift(o); const kc = chain[0], kon = chain.at(-1), bok = all.get(kon).p.clone().sub(all.get(kc).p), os = bok.addScaledVector(d, -bok.dot(d)).normalize().cross(n).normalize(), zam = Math.max(0, zgiecie[1] - 0.3) / 1.05; for (const o of chain) { const k = key(o.name), curl = zgiecie[/finger1/.test(k) ? 0 : 1]; if (/finger0/.test(k)) m.multiply(about(all.get(o).p, ax, 0.09)).multiply(about(all.get(o).p, os, zam * (/finger0$/.test(k) ? 0.75 : 0.7))); else m.multiply(about(all.get(o).p, ax, curl * (/finger[1-4]$/.test(k) ? 0.8 : 1.1))); } bend.set(b, m); }
  const parts = [], q = V(), r = V(), nn = V(), acc = V(), an = V(), I3 = new THREE.Matrix3();
  for (const m of skins) {
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count, kind = /opacity/.test(m.material.name) ? 2 : /head/.test(m.material.name) ? 0 : 1, names = Object.keys(m.morphTargetDictionary ?? {}).map((s) => s.replace(/^A[AK]_(VI_)?\d+_/, '').toLowerCase()), morphs = g.morphAttributes.position ?? [];
    const bones = m.skeleton.bones.map((b, i) => ({ ...all.get(b), m: M4().multiplyMatrices(base, M4().multiplyMatrices(b.matrixWorld, m.skeleton.boneInverses[i])).multiply(m.bindMatrix), bend: bend.get(b) })), used = KSZTALTY.map((s) => Object.entries(s).map(([k, w]) => [names.indexOf(k), w]).filter(([i]) => i >= 0));
    const o = { kind, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), si: new Uint8Array(n * 4), sw: new Float32Array(n * 4), idx: Uint32Array.from(g.index.array), face: KSZTALTY.map(() => new Float32Array(n * 3)), n };
    for (let i = 0; i < n; i++) {
      acc.set(0, 0, 0); an.set(0, 0, 0); const W = {}, dm = KSZTALTY.map(() => V()); let sum = 0;
      for (let k = 0; k < 4; k++) { const w = g.attributes.skinWeight.getComponent(i, k); if (w < 1e-4) continue; sum += w; const e = bones[g.attributes.skinIndex.getComponent(i, k)]; q.fromBufferAttribute(P, i).applyMatrix4(e.m); nn.fromBufferAttribute(N, i).applyMatrix3(I3.getNormalMatrix(e.m)).normalize(); if (e.bend) { q.applyMatrix4(e.bend); nn.transformDirection(e.bend); }
        if (M[e.t]) { r.copy(q).applyMatrix4(M[e.t]); nn.transformDirection(M[e.t]); } else r.set(q.x - hip.x, up(q.y), q.z); acc.addScaledVector(r, w); an.addScaledVector(nn, w);
        if (morphs.length) { I3.setFromMatrix4(e.m); used.forEach((l, j) => { for (const [a, s] of l) { r.fromBufferAttribute(morphs[a], i); if (r.x || r.y || r.z) dm[j].addScaledVector(r.applyMatrix3(I3), w * s); } }); }
        if (e.t === 'neck') { W.chest = (W.chest ?? 0) + w * 0.45; W.head = (W.head ?? 0) + w * 0.55; } else W[e.t] = (W[e.t] ?? 0) + w; }
      acc.multiplyScalar(1 / sum).toArray(o.pos, i * 3); an.normalize().toArray(o.nor, i * 3); dm.forEach((d, j) => d.multiplyScalar(1 / sum).toArray(o.face[j], i * 3)); o.uv[i * 2] = U.getX(i); o.uv[i * 2 + 1] = U.getY(i); Object.entries(W).sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([t, w], k, a) => { o.si[i * 4 + k] = B[t]; o.sw[i * 4 + k] = w / a.reduce((s, x) => s + x[1], 0); });
    }
    parts.push(o);
  }
  return { parts: parts.sort((a, b) => (a.kind === 1) - (b.kind === 1)), images }; // głowa i włosy na początku, bo ich wierzchołki mają kształty twarzy
}
// Prosty model na daleko z wersji lekkiej.
const thin = (part, tris) => { const [idx] = MeshoptSimplifier.simplify(part.idx, part.pos, 3, Math.min(part.idx.length, tris * 3), part.kind === 2 ? 0.25 : 0.06, part.kind === 2 ? ['Prune'] : []); return { ...part, idx }; };
// Scala części w jedną siatkę bez nieużywanych wierzchołków i zapisuje liczbami całkowitymi. `aMeta`: warstwa tekstury, rodzaj (0 skóra, 1 ubranie, 2 włosy), numer modelu.
function pack(parts, no, layers, face, blob) {
  const P = [], N = [], T = [], Bn = [], W = [], Mt = [], I = [], F = KSZTALTY.map(() => []), u16 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535); let n = 0, D0 = 0, DL = null, DP = null;
  for (const p of parts) { const map = new Map(), first = []; if (face && p.dlon) { const used = new Set(p.idx); for (let i = 0; i < p.n; i++) if (used.has(i) && p.dlon.some((d) => Math.hypot(d.pos[i * 3], d.pos[i * 3 + 1], d.pos[i * 3 + 2]) > 5e-4)) first.push(i); D0 = n; DL = first; DP = p; }
    for (const [at, i] of [...first, ...p.idx].entries()) { let k = map.get(i); if (k === undefined) { map.set(i, (k = n++)); for (let c = 0; c < 3; c++) { P.push(Math.round((p.pos[i * 3 + c] / 2) * 32767)); N.push(Math.round(p.nor[i * 3 + c] * 127)); } P.push(0); N.push(0); T.push(u16(p.uv[i * 2]), u16(p.uv[i * 2 + 1])); const w = [0, 1, 2, 3].map((c) => Math.round(p.sw[i * 4 + c] * 255)); w[0] += 255 - w.reduce((a, b) => a + b); W.push(...w); Bn.push(...p.si.subarray(i * 4, i * 4 + 4)); Mt.push(layers[p.kind], p.kind, no, 0); if (face && p.kind !== 1) p.face.forEach((d, j) => F[j].push(d[i * 3], d[i * 3 + 1], d[i * 3 + 2])); } if (at >= first.length) I.push(k); } }
  const o = { v: n, i: I.length, pos: blob(Int16Array.from(P)), nor: blob(Int8Array.from(N)), uv: blob(Uint16Array.from(T)), bone: blob(Uint8Array.from(Bn)), w: blob(Uint8Array.from(W)), meta: blob(Uint8Array.from(Mt)), idx: blob(Uint16Array.from(I)) };
  if (face) { o.fv = F[0].length / 3; o.face = F.map((d) => { const s = Math.max(1e-6, ...d.map(Math.abs)); return [blob(Int8Array.from(d, (x) => Math.round((x / s) * 127))), +s.toFixed(6)]; }); if (DL) { o.dv = DL.length; if (D0 !== o.fv) throw new Error('dłonie nie stoją zaraz za twarzą'); o.dlon = DP.dlon.flatMap((d) => ['pos', 'nor'].map((k) => { const l = DL.flatMap((i) => [d[k][i * 3], d[k][i * 3 + 1], d[k][i * 3 + 2]]), s = Math.max(1e-6, ...l.map(Math.abs)); return [blob(Int8Array.from(l, (x) => Math.round((x / s) * 127))), +s.toFixed(6)]; })); } } return o;
}
// Barwa skóry (środkowa z dłoni) i średnia jasność góry oraz dołu ubrania, liniowo: wzorzec do przebarwień w shaderze.
function sample(part, img, hem) {
  const N = 1024, lin = (v) => (v / 255) ** 2.2, at = (i) => { const k = (Math.min(N - 1, Math.floor(part.uv[i * 2 + 1] * N)) * N + Math.min(N - 1, Math.floor(part.uv[i * 2] * N))) * 4; return [lin(img[k]), lin(img[k + 1]), lin(img[k + 2])]; }, share = (i, f) => { let s = 0; for (let k = 0; k < 4; k++) if (f(part.si[i * 4 + k])) s += part.sw[i * 4 + k]; return s; }, hand = [], lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; for (let i = 0; i < part.n; i++) if (share(i, (b) => b === B.handL || b === B.handR) > 0.9) hand.push(at(i)); hand.sort((a, b) => a[1] - b[1]); const skin = hand[hand.length >> 1], hue = (c) => { const s = c[0] + c[1] + c[2] + 1e-4; return [c[0] / s, c[1] / s, c[2] / s]; }, H = hue(skin), sum = [[0, 0], [0, 0]];
  for (let i = 0; i < part.n; i++) { if (share(i, (b) => b === B.handL || b === B.handR || b === B.footL || b === B.footR || b === B.head) > 0.3) continue; const c = at(i), h = hue(c); if (Math.hypot(h[0] - H[0], h[1] - H[1], h[2] - H[2]) < 0.08) continue; const k = share(i, (b) => b >= 4 && b <= 7) > 0.5 || part.pos[i * 3 + 1] > hem ? 0 : 1; sum[k][0] += lum(c); sum[k][1]++; }
  return { skin: skin.map((v) => +v.toFixed(4)), mean: sum.map(([s, n]) => +(s / Math.max(1, n) || 0.15).toFixed(4)) };
}

const list = [], chunks = []; let size = 0; const blob = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = size; chunks.push(b); size += b.length; const r = (4 - (size % 4)) % 4; if (r) { chunks.push(Buffer.alloc(r)); size += r; } return o; };
let layer = 0; const jobs = [], body = new Map(); // warstwa ubrania z tekstury użytej już przez inną postać (`cialo`)
for (const [no, m] of MODELE.entries()) {
  const only = CO === 'brakujace', mid = only ? glb(path.join(SRC, `${m.plik}.mid.glb`)) : await pose(path.join(SRC, `${m.plik}.mid.glb`)), low = only ? null : await pose(path.join(SRC, `${m.plik}.low.glb`)), hair = !!mid.images.opacity_color, layers = [layer++, m.cialo ? body.get(m.cialo) : layer++, hair ? layer++ : 0]; body.set(m.id, layers[1]); if (m.starsza) for (const k of ['head_color', 'head_normal', 'opacity_color']) { const f = path.join(STARSZE, m.plik, `${k}.png`); if (mid.images[k]) mid.images[k] = fs.readFileSync(f); } 
  if (!only) { { const b = mid.parts.find((p) => p.kind === 1); b.dlon = []; for (const z of [[0.8, 0.8], [1.35, 1.35], [0.05, 1.35]]) { const o = (await pose(path.join(SRC, `${m.plik}.mid.glb`), z)).parts.find((p) => p.kind === 1); b.dlon.push({ pos: o.pos.map((v, i) => v - b.pos[i]), nor: o.nor.map((v, i) => v - b.nor[i]) }); } }
  const big = mid.parts.find((p) => p.kind === 1), S = sample(big, raw(mid.images.body_color, 1024), m.kraj), q = low.parts.map((p) => p.idx.length / 3), solid = low.parts.reduce((s, p, i) => s + (p.kind === 2 ? 0 : q[i]), 0), far = low.parts.map((p, i) => thin(p, p.kind === 2 ? 220 : Math.round((1300 * q[i]) / solid)));
  list.push({ ...S, w: layers, lod: [pack(mid.parts, no, layers, true, blob), pack(low.parts, no, layers, false, blob), pack(far, no, layers, false, blob)] });
  console.log(m.plik, list.at(-1).lod.map((l) => `${l.i / 3} tr. ${l.v} w.`).join(' | '), 'twarz', list.at(-1).lod[0].fv, 'dłonie', list.at(-1).lod[0].dv, 'skóra', S.skin.join(' '), 'jasność', S.mean.join(' '));
  }
  jobs.push([`${m.id}-0`, mid.images.head_color, 1024, 0], [`${m.id}-n0`, mid.images.head_normal, 512, 1]); if (!m.cialo) jobs.push([`${m.id}-1`, mid.images.body_color, 1024, 0], [`${m.id}-n1`, mid.images.body_normal, 512, 1]); if (hair) jobs.push([`${m.id}-2`, mid.images.opacity_color, 1024, 0]);
}
// Siatki są spakowane gzipem (rozpakowuje je postacie.js); rozszerzenie .dat, żeby serwer nie rozpakował ich sam.
if (CO !== 'tekstury' && CO !== 'brakujace') { let h = Buffer.from(JSON.stringify({ warstwy: layer, modele: list })); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length); const z = gzipSync(Buffer.concat([l, h, ...chunks]), { level: 9 }); fs.writeFileSync(path.join(OUT, 'siatki.dat'), z); console.log('siatki.dat', (z.length / 1e6).toFixed(2), 'MB, po rozpakowaniu', ((4 + h.length + size) / 1e6).toFixed(2)); }
if (CO !== 'siatki') {
  const [CZESC, CZESCI] = (process.env.CZESC ?? '0/1').split('/').map(Number); const { encodeToKTX2 } = await import(pathToFileURL(path.resolve(KODER))); let sum = 0;
  for (const [name, buf, px, normal] of jobs.filter((_, i) => i % CZESCI === CZESC)) { const f = path.join(OUT, `${name}.ktx2`); if (CO === 'brakujace' && fs.existsSync(f)) { sum += fs.statSync(f).size; continue; } const out = await encodeToKTX2(buf, { isUASTC: false, qualityLevel: normal ? 200 : 170, compressionLevel: 2, generateMipmap: true, isKTX2File: true, isYFlip: false, isNormalMap: !!normal, isPerceptual: !normal, isSetKTX2SRGBTransferFunc: !normal, imageDecoder: async (b) => ({ data: raw(b, px), width: px, height: px }) }); fs.writeFileSync(f, out); sum += out.length; }
  console.log('tekstury', jobs.length, (sum / 1e6).toFixed(2), 'MB');
}
