// Składa całą postać (ubranie, włosy, dodatki, torbę, rower) w jedną siatkę i jeden materiał: 10–38 rysowań zamienia się w jedno.
// Obrazy trafiają do tablicy tekstur (warstwa na obraz, więc powtarzane tkaniny dalej się powtarzają), kolory do wierzchołków, a sztywne części dostają własną „kość”, czyli swój obiekt.
// Dla postaci od 12 m wzwyż: bez mapy normalnych, mimiki i szkieł okularów.
import * as THREE from 'three';

const BOK = 256, vis = (o, root) => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return false; return true; };
let plotno = null;
function piksele(t) {
  const c = (plotno ??= Object.assign(document.createElement('canvas'), { width: BOK, height: BOK })), g = c.getContext('2d', { willReadFrequently: true }), i = t.image; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, BOK, BOK); let src = i;
  if (i.data) { src = document.createElement('canvas'); src.width = i.width; src.height = i.height; const d = new Uint8ClampedArray(i.width * i.height * 4), n = i.data.length / (i.width * i.height); if (n === 4) d.set(i.data); else for (let k = 0; k < i.width * i.height; k++) { for (let q = 0; q < 3; q++) d[k * 4 + q] = i.data[k * n + (n > 2 ? q : 0)]; d[k * 4 + 3] = 255; } src.getContext('2d').putImageData(new ImageData(d, i.width, i.height), 0, 0); }
  if (t.flipY && !i.data) { g.translate(0, BOK); g.scale(1, -1); } g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, BOK, BOK); return g.getImageData(0, 0, BOK, BOK).data;
}
function material(tex) {
  const m = new THREE.MeshPhongMaterial({ name: 'postać scalona', vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.34, shininess: 10 }); m.specular.setScalar(0.006);
  m.customProgramCacheKey = () => 'postac-scalona'; m.onBeforeCompile = (s) => {
    s.uniforms.uObrazy = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float warstwa; attribute vec2 obraz; varying vec3 vObraz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObraz = vec3(obraz, warstwa);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uObrazy; varying vec3 vObraz;').replace('#include <map_fragment>', 'if (vObraz.z > -0.5) diffuseColor *= texture(uObrazy, vec3(vObraz.xy, floor(vObraz.z + 0.5)));');
  }; m.addEventListener('dispose', () => tex.dispose()); return m;
}
export async function scal(A, oddech = () => null) {
  const { root } = A, parts = []; root.updateMatrixWorld(true);
  root.traverse((o) => { if (!o.isMesh || !vis(o, root) || !o.geometry.attributes.position) return; const m = [].concat(o.material)[0]; if (m.transparent && m.opacity < 0.5) return; parts.push(o); });
  let n = 0, ni = 0; for (const o of parts) { n += o.geometry.attributes.position.count; ni += o.geometry.index?.count ?? o.geometry.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2), W = new Float32Array(n), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), I = new Uint32Array(ni), v = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Vector4(), M3 = new THREE.Matrix3(), T3 = new THREE.Matrix3(), uv = new THREE.Vector3(), col = new THREE.Color();
  const bones = [], inv = [], nr = new Map(), layers = [], byImg = new Map(), E = new THREE.Matrix4(); let at = 0, ai = 0;
  const kosc = (b, m) => { const k = b.uuid + m.elements[0].toFixed(5) + m.elements[12].toFixed(5) + m.elements[13].toFixed(5); if (!nr.has(k)) { nr.set(k, bones.length); bones.push(b); inv.push(m.clone()); } return nr.get(k); };
  for (const o of parts) {
    const g = o.geometry, a = g.attributes, m = [].concat(o.material)[0], cnt = a.position.count, sk = o.isSkinnedMesh, B = sk ? o.bindMatrix : E; M3.getNormalMatrix(B); let lay = -1;
    if (m.map?.image) { const t = m.map, k = t.source.uuid + t.flipY; if (!byImg.has(k)) { byImg.set(k, layers.length); layers.push(piksele(t).slice()); await oddech(); } lay = byImg.get(k); t.updateMatrix(); T3.copy(t.matrix); }
    const map = sk ? o.skeleton.bones.map((b, i) => kosc(b, o.skeleton.boneInverses[i])) : null, own = sk ? 0 : kosc(o, E), mp = g.morphAttributes.position, wg = o.morphTargetInfluences, uvs = m.map?.channel ? a['uv' + m.map.channel] : a.uv;
    for (let i = 0; i < cnt; i++) {
      const j = at + i; v.fromBufferAttribute(a.position, i); if (mp && wg) for (let k = 0; k < mp.length; k++) if (wg[k]) { d.fromBufferAttribute(mp[k], i); if (!g.morphTargetsRelative) d.sub(uv.fromBufferAttribute(a.position, i)); v.addScaledVector(d, wg[k]); }
      v.applyMatrix4(B); P.set([v.x, v.y, v.z], j * 3); if (a.normal) { v.fromBufferAttribute(a.normal, i).applyMatrix3(M3).normalize(); N.set([v.x, v.y, v.z], j * 3); }
      col.copy(m.color); if (m.vertexColors && a.color) { col.r *= a.color.getX(i); col.g *= a.color.getY(i); col.b *= a.color.getZ(i); } C.set([col.r, col.g, col.b], j * 3); W[j] = lay;
      if (lay >= 0 && uvs) { uv.set(uvs.getX(i), uvs.getY(i), 1).applyMatrix3(T3); U[j * 2] = uv.x; U[j * 2 + 1] = uv.y; }
      if (sk) { q.fromBufferAttribute(a.skinWeight, i); const s = q.x + q.y + q.z + q.w || 1; SW.set([q.x / s, q.y / s, q.z / s, q.w / s], j * 4); for (let k = 0; k < 4; k++) SI[j * 4 + k] = map[a.skinIndex.getComponent(i, k)]; } else { SW[j * 4] = 1; SI[j * 4] = own; }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[ai++] = at + g.index.getX(i); else for (let i = 0; i < cnt; i++) I[ai++] = at + i; at += cnt; await oddech();
  }
  const G = new THREE.BufferGeometry(); for (const [k, arr, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['obraz', U, 2], ['warstwa', W, 1], ['skinIndex', SI, 4], ['skinWeight', SW, 4]]) G.setAttribute(k, new THREE.BufferAttribute(arr, s)); G.setIndex(new THREE.BufferAttribute(I, 1));
  const data = new Uint8Array(BOK * BOK * 4 * Math.max(1, layers.length)).fill(255); layers.forEach((l, i) => data.set(l, i * BOK * BOK * 4)); const tex = new THREE.DataArrayTexture(data, BOK, BOK, Math.max(1, layers.length)); Object.assign(tex, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true });
  const X = new THREE.SkinnedMesh(G, material(tex)); X.name = 'postać scalona'; X.frustumCulled = false; X.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); root.traverse((o) => { if (o.isMesh) o.layers.disableAll(); }); root.add(X); A.scalona = X; return X;
}
