// FBX z nagraniem ruchu → BVH dla scripts/ruch.mjs. Czyta FBXLoader z three.js, więc nie ma tu własnego czytnika formatu.
//   node scripts/fbx.mjs <katalog wyjściowy> <plik.fbx…>
// Korzeniem są biodra, bo to one niosą drogę ciała; Rokoko powtarza niektóre kości pod tą samą nazwą, kopie pomijamy.
// Obroty zapisujemy względem pozy spoczynkowej, bo tak liczy je readBVH: kość dziecka = rodzic + R rodzica · przesunięcie.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename } from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

globalThis.window ??= globalThis; globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) };
const [out, ...files] = process.argv.slice(2), FPS = 60, D = 180 / Math.PI, r = (v) => +v.toFixed(4); mkdirSync(out, { recursive: true });
for (const f of files) {
  const b = readFileSync(f), root = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''), clip = root.animations[0], bones = [];
  const top = root.getObjectsByProperty('isBone', true).find((o) => /^(Hips|pelvis)$/.test(o.name)); (function visit(o, parent) { if (!o.isBone || o.name === o.parent.name) return; const i = bones.push({ o, parent }) - 1; o.children.forEach((c) => visit(c, i)); })(top, -1);
  const pose = () => { root.updateMatrixWorld(true); return bones.map(({ o }) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); o.matrixWorld.decompose(p, q, new THREE.Vector3()); return { p, q }; }); };
  const rest = pose(), mixer = new THREE.AnimationMixer(root); mixer.clipAction(clip).play(); const n = Math.max(2, Math.floor(clip.duration * FPS)), rows = [], e = new THREE.Euler();
  for (let k = 0; k < n; k++) { mixer.setTime(k / FPS); const P = pose(), W = P.map((v, i) => v.q.clone().multiply(rest[i].q.clone().invert())), row = [P[0].p.x, P[0].p.y, P[0].p.z]; bones.forEach(({ parent }, i) => { const q = parent < 0 ? W[i] : W[parent].clone().invert().multiply(W[i]); e.setFromQuaternion(q, 'ZXY'); row.push(e.z * D, e.x * D, e.y * D); }); rows.push(row.map(r).join(' ')); }
  const L = [], write = (i, t) => { const o = i ? rest[i].p.clone().sub(rest[bones[i].parent].p) : new THREE.Vector3(), kids = bones.map((_, k) => k).filter((k) => bones[k].parent === i); L.push(`${t}${i ? 'JOINT' : 'ROOT'} ${bones[i].o.name.replace(/\s/g, '_')}`, `${t}{`, `${t} OFFSET ${r(o.x)} ${r(o.y)} ${r(o.z)}`, `${t} CHANNELS ${i ? 3 : 6} ${i ? '' : 'Xposition Yposition Zposition '}Zrotation Xrotation Yrotation`); kids.forEach((k) => write(k, `${t} `)); if (!kids.length) L.push(`${t} End Site`, `${t} {`, `${t}  OFFSET 0 0 0`, `${t} }`); L.push(`${t}}`); };
  write(0, ''); const name = basename(f).replace(/\.fbx$/i, ''); writeFileSync(`${out}/${name}.bvh`, `HIERARCHY\n${L.join('\n')}\nMOTION\nFrames: ${n}\nFrame Time: ${1 / FPS}\n${rows.join('\n')}\n`); console.log(`${name} ${clip.duration.toFixed(1)} s, kości ${bones.length}`);
}
